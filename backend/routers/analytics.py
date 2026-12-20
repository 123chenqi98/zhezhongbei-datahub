"""
运营分析路由 —— /api/track 与 /api/admin/*

权限：
- /track：任意已登录员工（埋点由门户自动上报）；
- /admin/*：仅 ANALYTICS_ADMIN_EMAILS 白名单（不再按 role=admin 放行）；
- 管理后台静态页由 main.py 挂载在 /admin，与 API 同源，登录回调可直接回跳。
"""
from __future__ import annotations

import threading
import time
import uuid
from datetime import date, datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from routers.whoami import CurrentUser, get_current_user
from services import analytics_service
from services.analytics_store import AnalyticsStoreError, get_store, is_analytics_admin

router = APIRouter(tags=["analytics"])

TZ = timezone(timedelta(hours=8))
ALLOWED_EVENT_TYPES = {
    "page_view",
    "page_leave",
    "board_open",
    "button_click",
    "click",
    "nav_click",
    "tab_click",
    "link_open",
    "search",
    "assistant_open",
    "feedback_open",
    "filter_change",
}

_CACHE: Dict[str, Any] = {}
_CACHE_LOCK = threading.Lock()
_CACHE_TTL = 60


class TrackEvent(BaseModel):
    type: str = Field(..., max_length=40)
    ts: Optional[int] = None
    route: Optional[str] = Field(None, max_length=300)
    module: Optional[str] = Field(None, max_length=40)
    page_title: Optional[str] = Field(None, max_length=120)
    target: Optional[str] = Field(None, max_length=160)
    target_type: Optional[str] = Field(None, max_length=40)
    action: Optional[str] = Field(None, max_length=40)
    session: Optional[str] = Field(None, max_length=80)
    duration_ms: Optional[int] = None
    device: Optional[str] = Field(None, max_length=20)
    referrer: Optional[str] = Field(None, max_length=200)
    meta: Optional[Dict[str, Any]] = None


class TrackPayload(BaseModel):
    events: List[TrackEvent]


def _require_admin(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
    if not is_analytics_admin(user.email):
        raise HTTPException(
            status_code=403,
            detail="当前账号无运营分析后台权限。请让管理员把你的邮箱加入 ANALYTICS_ADMIN_EMAILS。",
        )
    return user


def _sanitize_event(item: TrackEvent, user: CurrentUser) -> Optional[Dict[str, Any]]:
    event_type = (item.type or "").strip()
    if event_type not in ALLOWED_EVENT_TYPES:
        return None

    now_ms = int(time.time() * 1000)
    ts = int(item.ts or now_ms)
    if ts > now_ms + 5 * 60 * 1000:
        ts = now_ms
    if ts < now_ms - 180 * 24 * 3600 * 1000:
        return None

    route = (item.route or "/").strip()[:300]
    if not route.startswith("/"):
        route = "/" + route
    module = (item.module or "").strip()[:40]
    if not module:
        parts = [part for part in route.split("/") if part]
        module = parts[0] if parts else "home"

    page_title = (item.page_title or route).strip()[:120]
    target = (item.target or "").strip()[:160]
    target_type = (item.target_type or "").strip()[:40]
    action = (item.action or "").strip()[:40]
    session = (item.session or "").strip()[:80]
    device = (item.device or "desktop").strip().lower()
    if device not in ("desktop", "mobile", "tablet"):
        device = "desktop"

    duration_ms = int(item.duration_ms or 0)
    duration_ms = max(0, min(duration_ms, 2 * 3600 * 1000))

    meta = item.meta or {}
    try:
        import json

        if len(json.dumps(meta, ensure_ascii=False).encode("utf-8")) > 2048:
            meta = {}
    except (TypeError, ValueError):
        meta = {}

    return {
        "id": uuid.uuid4().hex[:16],
        "ts": ts,
        "type": event_type,
        "user_email": (user.email or "").lower(),
        "user_name": user.name or (user.email or "").split("@")[0],
        "role": user.role or "viewer",
        "team": user.team or "unknown",
        "zone": user.zone or "",
        "route": route,
        "module": module,
        "page_title": page_title,
        "target": target,
        "target_type": target_type,
        "action": action,
        "session": session,
        "device": device,
        "referrer": (item.referrer or "").strip()[:200],
        "duration_ms": duration_ms,
        "demo": False,
        "meta": meta,
    }


@router.post("/track")
def track(payload: TrackPayload, user: CurrentUser = Depends(get_current_user)):
    """门户行为埋点入口：批量接收，单次最多 100 条。"""
    if len(payload.events) > 100:
        raise HTTPException(status_code=413, detail="单次最多上报 100 条事件")

    events = []
    for item in payload.events:
        sanitized = _sanitize_event(item, user)
        if sanitized:
            events.append(sanitized)

    if not events:
        return {"status": "ok", "accepted": 0}

    try:
        accepted = get_store().append(events)
    except AnalyticsStoreError as exc:
        raise HTTPException(status_code=503, detail=exc.message) from exc
    except Exception as exc:  # noqa: BLE001 - 埋点失败不能影响门户主流程
        raise HTTPException(status_code=503, detail=f"事件写入失败：{exc}") from exc

    return {"status": "ok", "accepted": accepted}


def _parse_range(
    start: Optional[str], end: Optional[str], days: int
) -> tuple[date, date]:
    today = datetime.now(TZ).date()
    if start and end:
        start_day = analytics_service._parse_day(start, today)  # noqa: SLF001
        end_day = analytics_service._parse_day(end, today)  # noqa: SLF001
    else:
        start_day, end_day = analytics_service.default_range(days)

    end_day = min(end_day, today)
    if start_day > end_day:
        start_day, end_day = end_day, start_day
    if (end_day - start_day).days > 89:
        start_day = end_day - timedelta(days=89)
    return start_day, end_day


def _matches(event: Dict[str, Any], filters: Dict[str, str]) -> bool:
    if filters.get("role") and analytics_service.event_role(event) != filters["role"]:
        return False
    if filters.get("team") and event.get("team") != filters["team"]:
        return False
    if filters.get("module") and event.get("module") != filters["module"]:
        return False
    if filters.get("zone") and event.get("zone") != filters["zone"]:
        return False
    if filters.get("function") and analytics_service.event_function(event) != filters["function"]:
        return False
    return True


@router.get("/admin/overview")
def admin_overview(
    start: Optional[str] = Query(None),
    end: Optional[str] = Query(None),
    days: int = Query(7, ge=1, le=90),
    role: str = Query(""),
    team: str = Query(""),
    module: str = Query(""),
    zone: str = Query(""),
    function: str = Query(""),
    _user: CurrentUser = Depends(_require_admin),
):
    """运营分析总览：一次返回 KPI、趋势、模块、看板、按钮、用户与实时动态。"""
    start_day, end_day = _parse_range(start, end, days)
    filters = {
        key: value.strip()
        for key, value in {
            "role": role,
            "team": team,
            "module": module,
            "zone": zone,
            "function": function,
        }.items()
        if value and value.strip()
    }

    store = get_store()
    cache_key = "|".join(
        [
            start_day.isoformat(),
            end_day.isoformat(),
            store.backend,
            str(store.version),
            json_filters(filters),
        ]
    )
    now = time.time()
    with _CACHE_LOCK:
        cached = _CACHE.get(cache_key)
        if cached and now - cached["ts"] < _CACHE_TTL:
            return cached["data"]

    start_ms = analytics_service._day_start_ms(start_day)  # noqa: SLF001
    end_ms = analytics_service._day_end_ms(end_day)  # noqa: SLF001
    period_days = (end_day - start_day).days + 1
    prev_end = start_day - timedelta(days=1)
    prev_start = prev_end - timedelta(days=period_days - 1)
    prev_start_ms = analytics_service._day_start_ms(prev_start)  # noqa: SLF001
    prev_end_ms = analytics_service._day_end_ms(prev_end)  # noqa: SLF001

    try:
        events = store.read(start_ms, end_ms)
        previous_events = store.read(prev_start_ms, prev_end_ms)
    except AnalyticsStoreError as exc:
        raise HTTPException(status_code=503, detail=exc.message) from exc

    events = [event for event in events if _matches(event, filters)]
    previous_events = [event for event in previous_events if _matches(event, filters)]

    status = store.status()
    meta = {
        "backend": status.get("backend"),
        "backend_label": status.get("backend_label"),
        "warning": status.get("warning"),
        "storage_connected": status.get("connected"),
        "total_events": status.get("total_events"),
        "storage_path": status.get("storage_path"),
    }
    data = analytics_service.build_overview(
        events=events,
        previous_events=previous_events,
        start=start_day,
        end=end_day,
        filters=filters,
        meta=meta,
    )

    with _CACHE_LOCK:
        _CACHE[cache_key] = {"ts": now, "data": data}
        if len(_CACHE) > 50:
            stale = sorted(_CACHE.items(), key=lambda pair: pair[1]["ts"])[:20]
            for key, _value in stale:
                _CACHE.pop(key, None)

    return data


def json_filters(filters: Dict[str, str]) -> str:
    return ";".join(f"{key}={value}" for key, value in sorted(filters.items()))


@router.get("/admin/status")
def admin_status(_user: CurrentUser = Depends(_require_admin)):
    """数据仓库状态：后端类型、事件量、连接情况与接入警告。"""
    try:
        status = get_store().status()
    except AnalyticsStoreError as exc:
        raise HTTPException(status_code=503, detail=exc.message) from exc
    return {
        "status": "ok",
        "data": {
            **status,
            "server_time": datetime.now(TZ).strftime("%Y-%m-%d %H:%M:%S"),
            "allowed_event_types": sorted(ALLOWED_EVENT_TYPES),
        },
    }
