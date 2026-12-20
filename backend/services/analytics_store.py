"""
运营分析事件存储 —— 本地 JSONL（默认）与飞书多维表格（生产多实例共享）双后端。

设计目标：
- 本地零依赖：事件按天写入 backend/data/analytics/events-YYYY-MM-DD.jsonl，直接可读可删；
- 生产可切换：ANALYTICS_BACKEND=feishu 时，事件批量写入飞书多维表格，多实例共享；
- 读多写少：读取结果做短 TTL 缓存，后台一次请求聚合 30 天数据不反复打平台接口；
- 隐私边界：事件只存邮箱、姓名、角色、团队、片区与行为字段，不存飞书 token / 头像 URL。
"""
from __future__ import annotations

import json
import os
import threading
import time
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import httpx

from config import get_settings

settings = get_settings()

TZ = timezone(timedelta(hours=8))
_LOCK = threading.RLock()

# 事件字段（顺序即飞书多维表格建议字段顺序）
EVENT_FIELDS = [
    "id",
    "ts",
    "day",
    "type",
    "user_email",
    "user_name",
    "role",
    "team",
    "zone",
    "route",
    "module",
    "page_title",
    "target",
    "target_type",
    "action",
    "session",
    "device",
    "referrer",
    "duration_ms",
    "demo",
    "meta",
]


class AnalyticsStoreError(Exception):
    """存储层异常，带面向管理后台的中文提示。"""

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


def _now_ms() -> int:
    return int(time.time() * 1000)


def _day_of(ts_ms: int) -> str:
    return datetime.fromtimestamp(ts_ms / 1000, TZ).strftime("%Y-%m-%d")


def _day_num(ts_ms: int) -> int:
    return int(datetime.fromtimestamp(ts_ms / 1000, TZ).strftime("%Y%m%d"))


def _resolve_local_dir() -> Tuple[Path, str]:
    """优先 ANALYTICS_DIR → backend/data/analytics → /tmp，返回 (可用目录, 降级说明)。"""
    candidates: List[Path] = []
    if settings.ANALYTICS_DIR.strip():
        candidates.append(Path(settings.ANALYTICS_DIR).expanduser())
    candidates.append(Path(__file__).resolve().parent.parent / "data" / "analytics")
    candidates.append(Path("/tmp/zzb-analytics"))

    last_error = ""
    for directory in candidates:
        try:
            directory.mkdir(parents=True, exist_ok=True)
            probe = directory / ".write_probe"
            probe.write_text("ok", encoding="utf-8")
            probe.unlink(missing_ok=True)
            warning = ""
            if directory == Path("/tmp/zzb-analytics"):
                warning = "当前目录为容器临时盘，多实例之间不共享，重启后可能丢失"
            return directory, warning
        except Exception as exc:  # noqa: BLE001 - 目录探测需要兜底
            last_error = str(exc)
    raise AnalyticsStoreError(f"事件目录不可写：{last_error}")


class AnalyticsStore:
    """统一事件仓库。file 后端无外部依赖，feishu 后端用于生产持久化。"""

    def __init__(self) -> None:
        self.backend = (settings.ANALYTICS_BACKEND or "file").strip().lower()
        if self.backend not in ("file", "feishu"):
            self.backend = "file"
            self.backend_warning = f"未知 ANALYTICS_BACKEND={settings.ANALYTICS_BACKEND!r}，已回退 file"
        else:
            self.backend_warning = ""

        # FaaS 多实例下本地事件库不共享，必须在后台明确警告，避免误把“部分实例数据”当全量
        if self.backend == "file" and os.environ.get("_BYTEFAAS_RUNTIME_PORT"):
            self.backend_warning = (
                "当前是 FaaS 容器本地事件库，多实例之间不共享；"
                "生产请把 ANALYTICS_BACKEND 切到 feishu 并配置多维表格"
            )

        self.local_dir: Optional[Path] = None
        self.local_warning = ""
        if self.backend == "file":
            self.local_dir, self.local_warning = _resolve_local_dir()

        self.version = 1
        self._status_cache: Tuple[float, Dict[str, Any]] = (0.0, {})
        self._feishu_events_cache: Tuple[float, List[Dict[str, Any]]] = (0.0, [])
        self._feishu_token: Tuple[str, float] = ("", 0.0)

    # ============ 写入 ============

    def append(self, events: List[Dict[str, Any]]) -> int:
        if not events:
            return 0
        if self.backend == "feishu":
            self._append_feishu(events)
        else:
            self._append_file(events)
        self.version += 1
        self._status_cache = (0.0, {})
        self._feishu_events_cache = (0.0, [])
        return len(events)

    def _append_file(self, events: List[Dict[str, Any]]) -> None:
        assert self.local_dir is not None
        groups: Dict[str, List[Dict[str, Any]]] = {}
        for event in events:
            groups.setdefault(_day_of(int(event["ts"])), []).append(event)

        with _LOCK:
            for day, items in groups.items():
                path = self.local_dir / f"events-{day}.jsonl"
                with open(path, "a", encoding="utf-8") as handle:
                    try:
                        import fcntl

                        fcntl.flock(handle.fileno(), fcntl.LOCK_EX)
                    except Exception:  # noqa: BLE001 - Windows / 只读环境兜底
                        pass
                    for item in items:
                        handle.write(
                            json.dumps(item, ensure_ascii=False, separators=(",", ":")) + "\n"
                        )
                    handle.flush()
                    try:
                        os.fsync(handle.fileno())
                    except OSError:
                        pass
                    try:
                        import fcntl

                        fcntl.flock(handle.fileno(), fcntl.LOCK_UN)
                    except Exception:  # noqa: BLE001
                        pass

    # ============ 读取 ============

    def read(self, start_ms: int, end_ms: int) -> List[Dict[str, Any]]:
        if self.backend == "feishu":
            events = self._read_feishu_all()
        else:
            events = self._read_file(start_ms, end_ms)
        return [event for event in events if start_ms <= int(event.get("ts") or 0) <= end_ms]

    def _read_file(self, start_ms: int, end_ms: int) -> List[Dict[str, Any]]:
        assert self.local_dir is not None
        start_day = _day_of(start_ms)
        end_day = _day_of(end_ms)
        events: List[Dict[str, Any]] = []
        for path in sorted(self.local_dir.glob("events-*.jsonl")):
            day = path.stem.replace("events-", "")
            if day < start_day or day > end_day:
                continue
            try:
                with open(path, encoding="utf-8") as handle:
                    for line in handle:
                        line = line.strip()
                        if not line:
                            continue
                        try:
                            event = json.loads(line)
                        except json.JSONDecodeError:
                            continue
                        ts = int(event.get("ts") or 0)
                        if start_ms <= ts <= end_ms:
                            events.append(event)
            except OSError:
                continue
        events.sort(key=lambda item: int(item.get("ts") or 0))
        return events

    # ============ 状态 ============

    def status(self) -> Dict[str, Any]:
        cached_at, cached = self._status_cache
        if cached and time.time() - cached_at < 30:
            return cached

        if self.backend == "feishu":
            result = self._status_feishu()
        else:
            result = self._status_file()

        result.update(
            {
                "backend": self.backend,
                "backend_label": "飞书多维表格" if self.backend == "feishu" else "本地事件库",
                "warning": "；".join(
                    item for item in (self.backend_warning, self.local_warning) if item
                ),
                "admin_emails_configured": bool(_admin_emails()),
                "bitable_app_token_configured": bool(settings.ANALYTICS_BITABLE_APP_TOKEN.strip()),
                "bitable_table_id_configured": bool(settings.ANALYTICS_BITABLE_TABLE_ID.strip()),
                "checked_at": datetime.now(TZ).strftime("%Y-%m-%d %H:%M:%S"),
            }
        )
        self._status_cache = (time.time(), result)
        return result

    def _status_file(self) -> Dict[str, Any]:
        assert self.local_dir is not None
        total = 0
        first_ts: Optional[int] = None
        last_ts: Optional[int] = None
        for path in sorted(self.local_dir.glob("events-*.jsonl")):
            try:
                with open(path, encoding="utf-8") as handle:
                    for line in handle:
                        line = line.strip()
                        if not line:
                            continue
                        try:
                            event = json.loads(line)
                        except json.JSONDecodeError:
                            continue
                        ts = int(event.get("ts") or 0)
                        if not ts:
                            continue
                        total += 1
                        first_ts = ts if first_ts is None else min(first_ts, ts)
                        last_ts = ts if last_ts is None else max(last_ts, ts)
            except OSError:
                continue
        return {
            "connected": True,
            "total_events": total,
            "first_ts": first_ts,
            "last_ts": last_ts,
            "storage_path": str(self.local_dir),
        }

    # ============ 飞书多维表格 ============

    def _tenant_token(self) -> str:
        token, expire_at = self._feishu_token
        if token and expire_at > time.time() + 60:
            return token
        if not (settings.LARK_APP_ID and settings.LARK_APP_SECRET):
            raise AnalyticsStoreError("飞书应用凭证未配置，无法写入多维表格")
        try:
            resp = httpx.post(
                f"{settings.LARK_BASE_URL}/open-apis/auth/v3/tenant_access_token/internal",
                json={
                    "app_id": settings.LARK_APP_ID,
                    "app_secret": settings.LARK_APP_SECRET,
                },
                timeout=10,
            )
            payload = resp.json()
        except Exception as exc:  # noqa: BLE001
            raise AnalyticsStoreError(f"获取飞书 tenant_access_token 失败：{exc}") from exc
        if payload.get("code") != 0 or not payload.get("tenant_access_token"):
            raise AnalyticsStoreError(
                f"获取飞书 tenant_access_token 失败：{payload.get('msg') or payload}"
            )
        token = payload["tenant_access_token"]
        expire = int(payload.get("expire") or 7200)
        self._feishu_token = (token, time.time() + expire)
        return token

    def _base_headers(self) -> Dict[str, str]:
        return {"Authorization": f"Bearer {self._tenant_token()}"}

    def _records_url(self) -> str:
        app_token = settings.ANALYTICS_BITABLE_APP_TOKEN.strip()
        table_id = settings.ANALYTICS_BITABLE_TABLE_ID.strip()
        if not (app_token and table_id):
            raise AnalyticsStoreError(
                "未配置 ANALYTICS_BITABLE_APP_TOKEN / ANALYTICS_BITABLE_TABLE_ID"
            )
        return (
            f"{settings.LARK_BASE_URL}/open-apis/bitable/v1/apps/{app_token}"
            f"/tables/{table_id}/records"
        )

    def _append_feishu(self, events: List[Dict[str, Any]]) -> None:
        url = self._records_url() + "/batch_create"
        records = [{"fields": _event_to_base_fields(event)} for event in events]
        for index in range(0, len(records), 500):
            chunk = records[index : index + 500]
            try:
                resp = httpx.post(
                    url,
                    headers=self._base_headers(),
                    json={"records": chunk},
                    timeout=20,
                )
                payload = resp.json()
            except Exception as exc:  # noqa: BLE001
                raise AnalyticsStoreError(f"写入飞书多维表格失败：{exc}") from exc
            if payload.get("code") != 0:
                raise AnalyticsStoreError(
                    "写入飞书多维表格失败："
                    f"{payload.get('msg') or payload}（请确认应用已开通 bitable:app 权限）"
                )

    def _read_feishu_all(self) -> List[Dict[str, Any]]:
        cached_at, cached = self._feishu_events_cache
        if cached and time.time() - cached_at < 120:
            return cached

        url = self._records_url()
        events: List[Dict[str, Any]] = []
        page_token = ""
        try:
            with httpx.Client(timeout=20) as client:
                for _ in range(200):
                    params: Dict[str, Any] = {"page_size": 500}
                    if page_token:
                        params["page_token"] = page_token
                    resp = client.get(url, headers=self._base_headers(), params=params)
                    payload = resp.json()
                    if payload.get("code") != 0:
                        raise AnalyticsStoreError(
                            "读取飞书多维表格失败："
                            f"{payload.get('msg') or payload}（请确认应用已开通 bitable:app 权限）"
                        )
                    data = payload.get("data") or {}
                    for item in data.get("items") or []:
                        event = _base_record_to_event(item.get("fields") or {})
                        if event.get("ts"):
                            events.append(event)
                    if not data.get("has_more"):
                        break
                    page_token = data.get("page_token") or ""
                    if not page_token:
                        break
        except AnalyticsStoreError:
            raise
        except Exception as exc:  # noqa: BLE001
            raise AnalyticsStoreError(f"读取飞书多维表格失败：{exc}") from exc

        events.sort(key=lambda item: int(item.get("ts") or 0))
        self._feishu_events_cache = (time.time(), events)
        return events

    def _status_feishu(self) -> Dict[str, Any]:
        try:
            events = self._read_feishu_all()
            return {
                "connected": True,
                "total_events": len(events),
                "first_ts": int(events[0]["ts"]) if events else None,
                "last_ts": int(events[-1]["ts"]) if events else None,
                "storage_path": "飞书多维表格",
            }
        except AnalyticsStoreError as exc:
            return {
                "connected": False,
                "total_events": 0,
                "first_ts": None,
                "last_ts": None,
                "storage_path": "飞书多维表格",
                "error": exc.message,
            }


# ============ 字段映射 ============

def _event_to_base_fields(event: Dict[str, Any]) -> Dict[str, Any]:
    fields: Dict[str, Any] = {}
    for key in EVENT_FIELDS:
        if key in ("id", "ts", "day", "duration_ms"):
            continue
        value = event.get(key)
        if value in (None, ""):
            continue
        if key == "meta":
            fields[key] = json.dumps(value, ensure_ascii=False) if not isinstance(value, str) else value
        elif key == "demo":
            fields[key] = bool(value)
        else:
            fields[key] = str(value)

    fields["id"] = str(event.get("id") or "")
    fields["ts"] = int(event.get("ts") or 0)
    fields["day"] = _day_num(int(event.get("ts") or 0))
    if event.get("duration_ms") is not None:
        fields["duration_ms"] = int(event.get("duration_ms") or 0)
    return fields


def _text_value(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, str):
        return value
    if isinstance(value, (int, float)):
        return str(value)
    if isinstance(value, dict):
        return str(value.get("text") or value.get("link") or value.get("name") or "")
    if isinstance(value, list):
        parts = []
        for item in value:
            if isinstance(item, dict):
                parts.append(str(item.get("text") or item.get("name") or ""))
            else:
                parts.append(str(item))
        return "".join(parts)
    return str(value)


def _base_record_to_event(fields: Dict[str, Any]) -> Dict[str, Any]:
    event: Dict[str, Any] = {}
    for key in EVENT_FIELDS:
        if key not in fields:
            continue
        value = fields[key]
        if key in ("ts", "day", "duration_ms"):
            try:
                event[key] = int(value)
            except (TypeError, ValueError):
                continue
        elif key == "demo":
            event[key] = bool(value)
        elif key == "meta":
            raw = _text_value(value)
            try:
                event[key] = json.loads(raw) if raw else {}
            except json.JSONDecodeError:
                event[key] = {}
        else:
            event[key] = _text_value(value)
    if "id" not in event:
        event["id"] = f"base-{event.get('ts', 0)}-{abs(hash(json.dumps(fields, sort_keys=True))) % 10**8}"
    if "ts" not in event:
        return {}
    return event


@lru_cache(maxsize=1)
def _admin_emails() -> List[str]:
    raw = (settings.ANALYTICS_ADMIN_EMAILS or "").strip()
    if not raw:
        return []
    raw = raw.strip("[]")
    parts = raw.replace(";", ",").replace("\n", ",").split(",")
    return [part.strip().strip('"').strip("'").lower() for part in parts if part.strip()]


_STORE: Optional[AnalyticsStore] = None
_STORE_LOCK = threading.Lock()


def get_store() -> AnalyticsStore:
    global _STORE
    if _STORE is None:
        with _STORE_LOCK:
            if _STORE is None:
                _STORE = AnalyticsStore()
    return _STORE


def is_analytics_admin(email: Optional[str]) -> bool:
    """分析后台仅对 ANALYTICS_ADMIN_EMAILS 白名单开放（不再按 role=admin 放行）。"""
    return bool(email and email.lower() in _admin_emails())


def analytics_admin_emails() -> List[str]:
    """后台白名单邮箱列表（只读，供职能名册统计管理员人数）。"""
    return list(_admin_emails())
