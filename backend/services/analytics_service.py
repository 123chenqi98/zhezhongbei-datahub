"""
运营分析聚合服务 —— 把行为事件聚合成管理后台需要的全部指标。

口径约定：
- PV：page_view 事件数；UV：有 page_view 的去重登录用户；
- 会话：同一用户同一 session 的连续访问；
- 模块渗透率：访问过业务模块的 UV / 总 UV；
- 看板打开率：打开过看板的 UV / 访问过该模块的 UV；
- 按钮点击率：按钮点击次数 / 所在页面 PV（页面 PV 为 0 时回退全站 PV）。
"""
from __future__ import annotations

import json
import math
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Tuple

from services import js_loader
from services.analytics_store import analytics_admin_emails, is_analytics_admin

BACKEND_DIR = Path(__file__).resolve().parents[1]

TZ = timezone(timedelta(hours=8))

MODULE_LABELS = {
    "home": "浙中北概览",
    "all": "全部资源",
    "dashboard": "经营数据",
    "ops": "运营协同",
    "process": "过程管理",
    "performance": "绩效管理",
    "honor": "荣誉激励",
    "customer": "客开作业",
    "compliance": "合规预警",
    "topic": "业务专题",
    "admin": "管理后台",
}

BUSINESS_MODULES = {
    "dashboard",
    "ops",
    "process",
    "performance",
    "honor",
    "customer",
    "compliance",
}

ROLE_LABELS = {
    "admin": "管理员",
    "cm": "客户经理",
    "bdm": "BDM",
    "viewer": "访客",
    "unknown": "未识别",
}

TEAM_LABELS = {
    "biz": "业务",
    "coop": "合作",
    "ops": "运营",
    "sales": "销售",
    "mkt": "市场",
    "unknown": "未登记",
}

# 找人地图职能分类：管理员（后台白名单）+ 组织职能；顺序用于筛选与展示
FUNCTION_ORDER = [
    "管理员",
    "销支",
    "运营",
    "市场",
    "专项&协同",
    "业务线",
    "POC专项",
    "访客",
    "未登记",
]
TEAM_FUNCTION = {
    "biz": "业务线",
    "coop": "专项&协同",
    "ops": "运营",
    "sales": "销支",
    "mkt": "市场",
}
TEAM_FUNCTION_BY_ID = {
    "biz": "业务线",
    "ops": "运营",
    "sales": "销支",
    "mkt": "市场",
    "coop": "专项&协同",
}
POC_NAMES = {"示例角色", "示例角色", "示例角色", "示例角色", "示例角色"}


@lru_cache(maxsize=1)
def _org_function_map() -> Dict[str, str]:
    """姓名 → 找人地图职能。组织数据缺失时返回空表，由 team/role 兜底。"""
    try:
        org = js_loader.load_org().get("ORG", {}) or {}
    except Exception:  # noqa: BLE001 - 组织数据异常时不影响真实埋点统计
        org = {}

    mapping: Dict[str, str] = {}
    am = (org.get("am") or {}).get("name")
    if am:
        mapping[am] = "业务线"
    for name in org.get("cm") or []:
        if name:
            mapping[name] = "业务线"
    for row in org.get("bdm") or []:
        for name in row:
            if name:
                mapping[name] = "业务线"

    for team in org.get("teams") or []:
        team_id = team.get("id") or ""
        function = TEAM_FUNCTION_BY_ID.get(team_id, "专项&协同")
        lead = team.get("lead")
        if lead:
            mapping[lead] = function
        for key in ("horizontal", "vertical"):
            for item in team.get(key) or []:
                if isinstance(item, (list, tuple)) and len(item) >= 2 and item[1]:
                    mapping[str(item[1])] = function
        for item in team.get("coop") or []:
            if isinstance(item, (list, tuple)) and len(item) >= 3:
                for name in item[2] or []:
                    if name:
                        mapping[str(name)] = "专项&协同"

    # POC 专项优先于其原团队职能
    for name in POC_NAMES:
        mapping[name] = "POC专项"
    return mapping


def _org_function_for(name: str, team: str) -> str:
    return _org_function_map().get(name or "") or TEAM_FUNCTION.get(team or "", "未登记")


def event_function(event: Dict[str, Any]) -> str:
    """事件所属职能：后台白名单 → 管理员；否则找人地图 → 团队兜底。"""
    if is_analytics_admin(event.get("user_email")):
        return "管理员"
    name = event.get("user_name") or ""
    mapped = _org_function_map().get(name)
    if mapped:
        return mapped
    if event.get("role") == "viewer":
        return "访客"
    return TEAM_FUNCTION.get(event.get("team") or "", "未登记")


def event_role(event: Dict[str, Any]) -> str:
    """事件所属角色：后台白名单一律按 admin 计，其余沿用登录角色。"""
    if is_analytics_admin(event.get("user_email")):
        return "admin"
    role = event.get("role") or ""
    return role if role in ROLE_LABELS else "unknown"


@lru_cache(maxsize=1)
def _admin_names() -> frozenset:
    """白名单邮箱反查姓名，用于从组织名册里剔除已计入「管理员」的人。"""
    emails = set(analytics_admin_emails())
    if not emails:
        return frozenset()
    path = BACKEND_DIR / "data" / "org_email_map.json"
    try:
        people = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return frozenset()
    return frozenset(
        (person.get("name") or "")
        for person in people.values()
        if (person.get("email") or "").lower() in emails
    )


@lru_cache(maxsize=1)
def _function_roster() -> Dict[str, int]:
    """各职能在册人数：管理员取后台白名单，其余取找人地图名册（剔除白名单本人）。"""
    admins = _admin_names()
    counts: Dict[str, int] = defaultdict(int)
    for name, function in _org_function_map().items():
        if name and name not in admins:
            counts[function] += 1
    counts["管理员"] = len(analytics_admin_emails())
    return {key: value for key, value in counts.items() if value}

TYPE_LABELS = {
    "page_view": "页面访问",
    "page_leave": "页面停留",
    "board_open": "看板打开",
    "button_click": "按钮点击",
    "click": "点击",
    "nav_click": "导航点击",
    "tab_click": "页签切换",
    "link_open": "源页面跳转",
    "search": "全局搜索",
    "assistant_open": "打开小助手",
    "feedback_open": "打开反馈",
    "filter_change": "筛选切换",
}

DEVICE_LABELS = {"desktop": "桌面端", "mobile": "移动端", "tablet": "平板"}


def _module_labels() -> Dict[str, str]:
    labels = dict(MODULE_LABELS)
    try:
        for module in js_loader.load_site().get("modules", []):
            module_id = module.get("id")
            if module_id:
                labels[module_id] = module.get("title") or labels.get(module_id, module_id)
    except Exception:  # noqa: BLE001 - 数据缺失时使用内置标签
        pass
    return labels


def _parse_day(value: Optional[str], fallback: date) -> date:
    if not value:
        return fallback
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError:
        return fallback


def _day_start_ms(value: date) -> int:
    return int(datetime(value.year, value.month, value.day, tzinfo=TZ).timestamp() * 1000)


def _day_end_ms(value: date) -> int:
    return _day_start_ms(value + timedelta(days=1)) - 1


def _day_of(ts_ms: int) -> str:
    return datetime.fromtimestamp(ts_ms / 1000, TZ).strftime("%Y-%m-%d")


def _hour_of(ts_ms: int) -> int:
    return datetime.fromtimestamp(ts_ms / 1000, TZ).hour


def _weekday_of(ts_ms: int) -> int:
    return datetime.fromtimestamp(ts_ms / 1000, TZ).weekday()


def _pct(numerator: float, denominator: float) -> float:
    return round(numerator / denominator * 100, 1) if denominator else 0.0


def _delta(current: float, previous: float) -> Optional[float]:
    if not previous:
        return None
    return round((current - previous) / previous * 100, 1)


def _round(value: float, digits: int = 1) -> float:
    return round(value, digits)


def _normalize_event(event: Dict[str, Any]) -> Dict[str, Any]:
    route = (event.get("route") or "/").strip()
    if not route.startswith("/"):
        route = "/" + route
    module = (event.get("module") or "").strip()
    if not module:
        module = route.split("/")[1] if "/" in route else "home"
    page_title = (event.get("page_title") or "").strip()
    if not page_title:
        page_title = route
    return {
        "id": event.get("id") or "",
        "ts": int(event.get("ts") or 0),
        "type": (event.get("type") or "").strip(),
        "user_email": (event.get("user_email") or "").strip().lower(),
        "user_name": (event.get("user_name") or "").strip(),
        "role": (event.get("role") or "unknown").strip() or "unknown",
        "team": (event.get("team") or "unknown").strip() or "unknown",
        "zone": (event.get("zone") or "").strip(),
        "route": route,
        "module": module,
        "page_title": page_title,
        "target": (event.get("target") or "").strip(),
        "target_type": (event.get("target_type") or "").strip(),
        "action": (event.get("action") or "").strip(),
        "session": (event.get("session") or "").strip(),
        "device": (event.get("device") or "desktop").strip() or "desktop",
        "referrer": (event.get("referrer") or "").strip(),
        "duration_ms": int(event.get("duration_ms") or 0),
        "demo": bool(event.get("demo")),
        "meta": event.get("meta") or {},
    }


def _empty_summary() -> Dict[str, Any]:
    return {
        "pv": 0,
        "uv": set(),
        "sessions": set(),
        "session_views": defaultdict(int),
        "clicks": 0,
        "link_clicks": 0,
        "boards": 0,
        "duration": 0,
        "duration_n": 0,
        "module_uv": set(),
        "board_uv": set(),
        "link_uv": set(),
        "assistant_uv": set(),
        "search_uv": set(),
        "feedback_uv": set(),
    }


def _summarize(events: Iterable[Dict[str, Any]]) -> Dict[str, Any]:
    summary = _empty_summary()
    for event in events:
        event = _normalize_event(event)
        ts = event["ts"]
        if not ts:
            continue
        etype = event["type"]
        user = event["user_email"] or "unknown"
        session = event["session"] or f"anon-{user}"

        if etype == "page_view":
            summary["pv"] += 1
            summary["uv"].add(user)
            summary["sessions"].add((user, session))
            summary["session_views"][(user, session)] += 1
            if event["module"] in BUSINESS_MODULES:
                summary["module_uv"].add(user)
            if event["duration_ms"]:
                summary["duration"] += event["duration_ms"]
                summary["duration_n"] += 1
        elif etype == "page_leave":
            if event["duration_ms"]:
                summary["duration"] += event["duration_ms"]
                summary["duration_n"] += 1
        elif etype in ("button_click", "click", "nav_click", "tab_click", "link_open"):
            if etype == "link_open":
                summary["link_clicks"] += 1
                summary["link_uv"].add(user)
            else:
                summary["clicks"] += 1
                if event["target_type"] == "link":
                    summary["link_uv"].add(user)
        elif etype == "board_open":
            summary["boards"] += 1
            summary["board_uv"].add(user)
        elif etype == "assistant_open" or "小助手" in event["target"]:
            summary["assistant_uv"].add(user)
        elif etype == "search":
            summary["search_uv"].add(user)
        elif etype == "feedback_open":
            summary["feedback_uv"].add(user)

    uv = len(summary["uv"])
    sessions = len(summary["sessions"])
    bounced = sum(1 for count in summary["session_views"].values() if count <= 1)
    avg_duration = (
        round(summary["duration"] / summary["duration_n"]) if summary["duration_n"] else 0
    )
    return {
        "pv": summary["pv"],
        "uv": uv,
        "sessions": sessions,
        "clicks": summary["clicks"],
        "link_clicks": summary["link_clicks"],
        "boards": summary["boards"],
        "avg_pv_per_user": round(summary["pv"] / uv, 1) if uv else 0,
        "avg_duration": avg_duration,
        "bounce_rate": _pct(bounced, sessions),
        "module_penetration": _pct(len(summary["module_uv"]), uv),
        "board_open_rate": _pct(len(summary["board_uv"]), uv),
        "button_ctr": _pct(summary["clicks"], summary["pv"]),
        "assistant_rate": _pct(len(summary["assistant_uv"]), uv),
        "search_rate": _pct(len(summary["search_uv"]), uv),
        "feedback_rate": _pct(len(summary["feedback_uv"]), uv),
        "click_users": len(summary["link_uv"] | summary["assistant_uv"] | summary["search_uv"]),
    }


def _empty_daily() -> Dict[str, Any]:
    return {
        "pv": 0,
        "uv": set(),
        "sessions": set(),
        "clicks": 0,
        "boards": 0,
        "duration": 0,
        "duration_n": 0,
        "module_uv": set(),
        "board_uv": set(),
    }


def build_overview(
    events: List[Dict[str, Any]],
    previous_events: List[Dict[str, Any]],
    start: date,
    end: date,
    filters: Dict[str, str],
    meta: Dict[str, Any],
) -> Dict[str, Any]:
    """把区间事件聚合成管理后台一次性消费的 JSON。"""
    start = min(start, end)
    end = min(end, datetime.now(TZ).date())
    days = (end - start).days + 1
    prev_end = start - timedelta(days=1)
    prev_start = prev_end - timedelta(days=days - 1)

    labels = _module_labels()
    avatar_map: Dict[str, str] = {}
    try:
        avatar_map = js_loader.load_org().get("AVATAR_MAP", {}) or {}
    except Exception:  # noqa: BLE001 - 组织数据缺失时头像回退首字
        avatar_map = {}
    total_summary = _summarize(events)
    previous_summary = _summarize(previous_events)

    daily: Dict[str, Any] = {
        (start + timedelta(days=index)).isoformat(): _empty_daily() for index in range(days)
    }
    hourly: Dict[int, Dict[str, Any]] = {
        hour: {"pv": 0, "uv": set(), "sessions": set()} for hour in range(24)
    }
    heatmap = [[0 for _ in range(24)] for _ in range(7)]

    module_stats: Dict[str, Any] = defaultdict(
        lambda: {
            "pv": 0,
            "uv": set(),
            "clicks": 0,
            "boards": 0,
            "board_uv": set(),
            "duration": 0,
            "duration_n": 0,
            "daily": defaultdict(int),
        }
    )
    page_stats: Dict[Tuple[str, str, str], Any] = defaultdict(
        lambda: {"pv": 0, "uv": set(), "duration": 0, "duration_n": 0}
    )
    board_stats: Dict[Tuple[str, str], Any] = defaultdict(
        lambda: {"opens": 0, "uv": set(), "duration": 0, "duration_n": 0, "daily": defaultdict(int)}
    )
    button_stats: Dict[Tuple[str, str, str], Any] = defaultdict(
        lambda: {"clicks": 0, "uv": set(), "daily": defaultdict(int)}
    )
    role_stats: Dict[str, Any] = defaultdict(lambda: {"pv": 0, "uv": set()})
    team_stats: Dict[str, Any] = defaultdict(lambda: {"pv": 0, "uv": set()})
    function_stats: Dict[str, Any] = defaultdict(
        lambda: {"pv": 0, "uv": set(), "clicks": 0, "boards": 0, "modules": defaultdict(int)}
    )
    zone_stats: Dict[str, Any] = defaultdict(lambda: {"pv": 0, "uv": set()})
    device_stats: Dict[str, Any] = defaultdict(lambda: {"pv": 0, "uv": set()})
    referrer_stats: Dict[str, Any] = defaultdict(lambda: {"pv": 0, "uv": set()})
    event_type_counts: Dict[str, int] = defaultdict(int)
    module_role: Dict[str, Dict[str, Any]] = defaultdict(
        lambda: defaultdict(lambda: {"pv": 0, "uv": set()})
    )
    user_stats: Dict[str, Any] = defaultdict(
        lambda: {
            "name": "",
            "role": "unknown",
            "team": "unknown",
            "zone": "",
            "pv": 0,
            "clicks": 0,
            "boards": 0,
            "assistant": 0,
            "search": 0,
            "active_days": set(),
            "last_ts": 0,
            "modules": defaultdict(int),
        }
    )
    all_users: set = set()
    module_users: set = set()
    board_users: set = set()
    link_users: set = set()
    live: List[Dict[str, Any]] = []

    def touch_user(event: Dict[str, Any], user: str) -> Dict[str, Any]:
        item = user_stats[user]
        item["name"] = item["name"] or event["user_name"] or user.split("@")[0]
        item["role"] = event_role(event)
        item["team"] = event["team"]
        item["zone"] = event["zone"]
        item["last_ts"] = max(item["last_ts"], event["ts"])
        return item

    for raw in events:
        event = _normalize_event(raw)
        ts = event["ts"]
        if not ts:
            continue
        etype = event["type"]
        user = event["user_email"] or "unknown"
        session = event["session"] or f"anon-{user}"
        day = _day_of(ts)
        module = event["module"]
        module_name = labels.get(module, module)
        page_title = event["page_title"]
        target = event["target"]
        role = event_role(event)
        team = event["team"] if event["team"] in TEAM_LABELS else "unknown"
        zone = event["zone"] or "未填写"
        bucket = daily.setdefault(day, _empty_daily())
        event_type_counts[etype] += 1

        if etype == "page_view":
            all_users.add(user)
            bucket["pv"] += 1
            bucket["uv"].add(user)
            bucket["sessions"].add((user, session))
            if module in BUSINESS_MODULES:
                bucket["module_uv"].add(user)
                module_users.add(user)
            hourly[_hour_of(ts)]["pv"] += 1
            hourly[_hour_of(ts)]["uv"].add(user)
            hourly[_hour_of(ts)]["sessions"].add((user, session))
            heatmap[_weekday_of(ts)][_hour_of(ts)] += 1

            module_item = module_stats[module]
            module_item["pv"] += 1
            module_item["uv"].add(user)
            module_item["daily"][day] += 1

            page_item = page_stats[(event["route"], page_title, module)]
            page_item["pv"] += 1
            page_item["uv"].add(user)

            role_stats[role]["pv"] += 1
            role_stats[role]["uv"].add(user)
            team_stats[team]["pv"] += 1
            team_stats[team]["uv"].add(user)
            zone_stats[zone]["pv"] += 1
            zone_stats[zone]["uv"].add(user)
            function_name = event_function(event)
            function_stats[function_name]["pv"] += 1
            function_stats[function_name]["uv"].add(user)
            function_stats[function_name]["modules"][module] += 1
            device_stats[event["device"]]["pv"] += 1
            device_stats[event["device"]]["uv"].add(user)
            referrer = event["referrer"] or "直接访问"
            referrer_stats[referrer]["pv"] += 1
            referrer_stats[referrer]["uv"].add(user)
            module_role[module][role]["pv"] += 1
            module_role[module][role]["uv"].add(user)

            item = touch_user(event, user)
            item["pv"] += 1
            item["active_days"].add(day)
            item["modules"][module] += 1
            if event["duration_ms"]:
                page_item["duration"] += event["duration_ms"]
                page_item["duration_n"] += 1

        elif etype == "page_leave":
            if not event["duration_ms"]:
                continue
            bucket["duration"] += event["duration_ms"]
            bucket["duration_n"] += 1
            module_stats[module]["duration"] += event["duration_ms"]
            module_stats[module]["duration_n"] += 1
            page_item = page_stats[(event["route"], page_title, module)]
            page_item["duration"] += event["duration_ms"]
            page_item["duration_n"] += 1
            item = touch_user(event, user)
            item["last_ts"] = max(item["last_ts"], ts)

        elif etype in ("button_click", "click", "nav_click", "tab_click", "link_open"):
            if etype == "link_open":
                link_users.add(user)
            else:
                bucket["clicks"] += 1
                module_stats[module]["clicks"] += 1
                function_stats[event_function(event)]["clicks"] += 1
                if event["target_type"] == "link":
                    link_users.add(user)
                item = touch_user(event, user)
                item["clicks"] += 1
                if target:
                    button_item = button_stats[(module, page_title, target)]
                    button_item["clicks"] += 1
                    button_item["uv"].add(user)
                    button_item["daily"][day] += 1
                item["last_ts"] = max(item["last_ts"], ts)

        elif etype == "board_open":
            bucket["boards"] += 1
            bucket["board_uv"].add(user)
            board_users.add(user)
            module_stats[module]["boards"] += 1
            module_stats[module]["board_uv"].add(user)
            function_stats[event_function(event)]["boards"] += 1
            if target:
                board_item = board_stats[(module, target)]
                board_item["opens"] += 1
                board_item["uv"].add(user)
                board_item["daily"][day] += 1
                if event["duration_ms"]:
                    board_item["duration"] += event["duration_ms"]
                    board_item["duration_n"] += 1
            item = touch_user(event, user)
            item["boards"] += 1

        elif etype == "assistant_open" or (target and "小助手" in target):
            if target:
                button_item = button_stats[(module, page_title, target)]
                button_item["clicks"] += 1
                button_item["uv"].add(user)
                button_item["daily"][day] += 1
            item = touch_user(event, user)
            item["assistant"] += 1

        elif etype == "search":
            if target:
                button_item = button_stats[(module, "全局搜索", "全局搜索")]
                button_item["clicks"] += 1
                button_item["uv"].add(user)
                button_item["daily"][day] += 1
            item = touch_user(event, user)
            item["search"] += 1

        elif etype == "feedback_open":
            button_item = button_stats[(module, page_title, "来提建议")]
            button_item["clicks"] += 1
            button_item["uv"].add(user)
            button_item["daily"][day] += 1
            item = touch_user(event, user)
            item["clicks"] += 1

        if len(live) < 60 or ts > live[-1]["ts"]:
            live.append(
                {
                    "ts": ts,
                    "type": etype,
                    "type_label": TYPE_LABELS.get(etype, etype),
                    "name": event["user_name"] or user.split("@")[0],
                    "role": role,
                    "role_name": ROLE_LABELS.get(role, role),
                    "team": team,
                    "team_name": TEAM_LABELS.get(team, team),
                    "module": module,
                    "module_name": module_name,
                    "page_title": page_title,
                    "target": target,
                    "device": event["device"],
                }
            )
            live.sort(key=lambda item: item["ts"], reverse=True)
            del live[60:]

    # ============ 趋势 ============
    trend: List[Dict[str, Any]] = []
    for day in sorted(daily):
        bucket = daily[day]
        pv = bucket["pv"]
        uv = len(bucket["uv"])
        trend.append(
            {
                "date": day,
                "label": day[5:].replace("-", "/"),
                "pv": pv,
                "uv": uv,
                "sessions": len(bucket["sessions"]),
                "clicks": bucket["clicks"],
                "boards": bucket["boards"],
                "avg_duration": round(bucket["duration"] / bucket["duration_n"])
                if bucket["duration_n"]
                else 0,
                "ctr": _pct(bucket["clicks"], pv),
                "module_rate": _pct(len(bucket["module_uv"]), uv),
                "board_rate": _pct(len(bucket["board_uv"]), uv),
            }
        )

    # ============ 模块 ============
    module_rows: List[Dict[str, Any]] = []
    for module_id, item in module_stats.items():
        module_uv = len(item["uv"])
        module_rows.append(
            {
                "id": module_id,
                "name": labels.get(module_id, module_id),
                "pv": item["pv"],
                "uv": module_uv,
                "penetration": _pct(module_uv, total_summary["uv"]),
                "clicks": item["clicks"],
                "boards": item["boards"],
                "board_rate": _pct(len(item["board_uv"]), module_uv),
                "avg_duration": round(item["duration"] / item["duration_n"])
                if item["duration_n"]
                else 0,
                "trend": [
                    item["daily"].get(day.isoformat(), 0)
                    for day in (start + timedelta(days=index) for index in range(days))
                ],
            }
        )
    module_rows.sort(key=lambda row: row["uv"], reverse=True)

    # ============ 看板 ============
    board_rows: List[Dict[str, Any]] = []
    module_uv_map = {row["id"]: row["uv"] for row in module_rows}
    for (module_id, name), item in board_stats.items():
        board_uv = len(item["uv"])
        board_rows.append(
            {
                "module": module_id,
                "module_name": labels.get(module_id, module_id),
                "name": name,
                "opens": item["opens"],
                "uv": board_uv,
                "open_rate": _pct(board_uv, module_uv_map.get(module_id, 0)),
                "avg_duration": round(item["duration"] / item["duration_n"])
                if item["duration_n"]
                else 0,
                "trend": [
                    item["daily"].get(day.isoformat(), 0)
                    for day in (start + timedelta(days=index) for index in range(days))
                ],
            }
        )
    board_rows.sort(key=lambda row: row["opens"], reverse=True)
    board_rows = board_rows[:40]

    # ============ 按钮 ============
    page_pv = {key: item["pv"] for key, item in page_stats.items()}
    button_rows: List[Dict[str, Any]] = []
    for (module_id, page_title, name), item in button_stats.items():
        page_key = next(
            (key for key in page_pv if key[1] == page_title and key[2] == module_id),
            None,
        )
        denominator = page_pv.get(page_key, 0) if page_key else total_summary["pv"]
        button_rows.append(
            {
                "module": module_id,
                "module_name": labels.get(module_id, module_id),
                "page": page_title,
                "name": name,
                "clicks": item["clicks"],
                "uv": len(item["uv"]),
                "ctr": _pct(item["clicks"], denominator),
                "trend": [
                    item["daily"].get(day.isoformat(), 0)
                    for day in (start + timedelta(days=index) for index in range(days))
                ],
            }
        )
    button_rows.sort(key=lambda row: row["clicks"], reverse=True)
    button_rows = button_rows[:50]

    # ============ 页面 ============
    page_rows: List[Dict[str, Any]] = []
    for (route, title, module_id), item in page_stats.items():
        page_rows.append(
            {
                "route": route,
                "title": title,
                "module": module_id,
                "module_name": labels.get(module_id, module_id),
                "pv": item["pv"],
                "uv": len(item["uv"]),
                "avg_duration": round(item["duration"] / item["duration_n"])
                if item["duration_n"]
                else 0,
                "share": _pct(item["pv"], total_summary["pv"]),
            }
        )
    page_rows.sort(key=lambda row: row["pv"], reverse=True)
    page_rows = page_rows[:40]

    # ============ 角色 / 部门 / 片区 ============
    def _distribution(stats: Dict[str, Any], names: Dict[str, str]) -> List[Dict[str, Any]]:
        rows = []
        for key, item in stats.items():
            uv = len(item["uv"])
            rows.append(
                {
                    "id": key,
                    "name": names.get(key, key),
                    "pv": item["pv"],
                    "uv": uv,
                    "share": _pct(uv, total_summary["uv"]),
                    "avg_pv": round(item["pv"] / uv, 1) if uv else 0,
                }
            )
        rows.sort(key=lambda row: row["uv"], reverse=True)
        return rows

    role_rows = _distribution(role_stats, ROLE_LABELS)
    team_rows = _distribution(team_stats, TEAM_LABELS)
    function_rows: List[Dict[str, Any]] = []
    roster_map = _function_roster()
    for function_name in FUNCTION_ORDER:
        item = function_stats.get(function_name)
        uv = len(item["uv"]) if item else 0
        roster = roster_map.get(function_name, 0)
        top_module = ""
        if item and item["modules"]:
            top_id = max(item["modules"].items(), key=lambda pair: pair[1])[0]
            top_module = labels.get(top_id, top_id)
        function_rows.append(
            {
                "id": function_name,
                "name": function_name,
                "pv": item["pv"] if item else 0,
                "uv": uv,
                "roster": roster,
                "adoption": _pct(uv, roster) if roster else 0,
                "share": _pct(uv, total_summary["uv"]),
                "avg_pv": round(item["pv"] / uv, 1) if item and uv else 0,
                "clicks": item["clicks"] if item else 0,
                "boards": item["boards"] if item else 0,
                "top_module": top_module or "—",
            }
        )
    function_rows.sort(
        key=lambda row: (
            FUNCTION_ORDER.index(row["name"]) if row["name"] in FUNCTION_ORDER else 99,
            -row["uv"],
        )
    )
    zone_rows = _distribution(zone_stats, {})
    device_rows = _distribution(device_stats, DEVICE_LABELS)
    referrer_rows = _distribution(referrer_stats, {})[:10]
    event_type_rows = [
        {"type": key, "name": TYPE_LABELS.get(key, key), "count": value}
        for key, value in sorted(event_type_counts.items(), key=lambda pair: pair[1], reverse=True)
    ]

    # ============ 模块 × 角色 ============
    module_role_rows = []
    for module_id, roles in module_role.items():
        module_role_rows.append(
            {
                "module": module_id,
                "module_name": labels.get(module_id, module_id),
                "roles": {
                    role: {"pv": item["pv"], "uv": len(item["uv"])}
                    for role, item in roles.items()
                },
            }
        )
    module_role_rows.sort(key=lambda row: row["module_name"])

    # ============ 用户 ============
    user_rows: List[Dict[str, Any]] = []
    for email, item in user_stats.items():
        top_module = ""
        if item["modules"]:
            top_id = max(item["modules"].items(), key=lambda pair: pair[1])[0]
            top_module = labels.get(top_id, top_id)
        if is_analytics_admin(email):
            function_name = "管理员"
        elif item["role"] == "viewer":
            function_name = "访客"
        else:
            function_name = _org_function_for(item["name"], item["team"])
        org_function = "访客" if item["role"] == "viewer" else _org_function_for(item["name"], item["team"])
        user_rows.append(
            {
                "name": item["name"],
                "email": email,
                "avatar_file": avatar_map.get(item["name"], ""),
                "function": function_name,
                "org_function": org_function,
                "role": item["role"],
                "role_name": ROLE_LABELS.get(item["role"], item["role"]),
                "team": item["team"],
                "team_name": TEAM_LABELS.get(item["team"], item["team"]),
                "zone": item["zone"] or "—",
                "pv": item["pv"],
                "clicks": item["clicks"],
                "boards": item["boards"],
                "assistant": item["assistant"],
                "search": item["search"],
                "active_days": len(item["active_days"]),
                "last_ts": item["last_ts"],
                "last_active": datetime.fromtimestamp(item["last_ts"] / 1000, TZ).strftime(
                    "%m-%d %H:%M"
                )
                if item["last_ts"]
                else "—",
                "top_module": top_module or "—",
            }
        )
    user_rows.sort(key=lambda row: (row["pv"], row["active_days"]), reverse=True)
    user_rows = user_rows[:100]

    # ============ 漏斗 ============
    funnel = [
        {"step": "登录访问", "users": total_summary["uv"], "rate": 100.0},
        {
            "step": "访问业务模块",
            "users": len(module_users),
            "rate": _pct(len(module_users), total_summary["uv"]),
        },
        {
            "step": "打开看板",
            "users": len(board_users),
            "rate": _pct(len(board_users), total_summary["uv"]),
        },
        {
            "step": "跳转源平台",
            "users": len(link_users),
            "rate": _pct(len(link_users), total_summary["uv"]),
        },
    ]

    # ============ KPI ============
    def kpi(value: float, previous: float, spark: List[float], unit: str = "") -> Dict[str, Any]:
        return {
            "value": value,
            "previous": previous,
            "delta": _delta(value, previous),
            "spark": spark,
            "unit": unit,
        }

    spark_pv = [item["pv"] for item in trend]
    spark_uv = [item["uv"] for item in trend]
    spark_sessions = [item["sessions"] for item in trend]
    spark_avg_pv = [round(item["pv"] / item["uv"], 1) if item["uv"] else 0 for item in trend]
    spark_duration = [item["avg_duration"] for item in trend]
    spark_module = [item["module_rate"] for item in trend]
    spark_board = [item["board_rate"] for item in trend]
    spark_ctr = [item["ctr"] for item in trend]

    kpis = {
        "pv": kpi(total_summary["pv"], previous_summary["pv"], spark_pv),
        "uv": kpi(total_summary["uv"], previous_summary["uv"], spark_uv),
        "sessions": kpi(total_summary["sessions"], previous_summary["sessions"], spark_sessions),
        "avg_pv_per_user": kpi(
            total_summary["avg_pv_per_user"], previous_summary["avg_pv_per_user"], spark_avg_pv
        ),
        "avg_duration": kpi(
            total_summary["avg_duration"], previous_summary["avg_duration"], spark_duration, "ms"
        ),
        "module_penetration": kpi(
            total_summary["module_penetration"],
            previous_summary["module_penetration"],
            spark_module,
            "%",
        ),
        "board_open_rate": kpi(
            total_summary["board_open_rate"], previous_summary["board_open_rate"], spark_board, "%"
        ),
        "button_ctr": kpi(
            total_summary["button_ctr"], previous_summary["button_ctr"], spark_ctr, "%"
        ),
        "assistant_rate": kpi(
            total_summary["assistant_rate"], previous_summary["assistant_rate"], [], "%"
        ),
        "search_rate": kpi(
            total_summary["search_rate"], previous_summary["search_rate"], [], "%"
        ),
        "feedback_rate": kpi(
            total_summary["feedback_rate"], previous_summary["feedback_rate"], [], "%"
        ),
    }

    # ============ 关键发现 ============
    insights: List[Dict[str, str]] = []
    business_rows = [row for row in module_rows if row["id"] in BUSINESS_MODULES]
    if business_rows:
        top = max(business_rows, key=lambda row: row["uv"])
        insights.append(
            {
                "kind": "module",
                "title": f"{top['name']}是访问最集中的模块",
                "desc": f"覆盖 {top['uv']} 位用户、占活跃用户 {top['penetration']}%，累计 {top['pv']} 次页面访问。",
            }
        )

    rated_modules = [
        row for row in business_rows if row["uv"] >= 3 and row["pv"] >= 10
    ]
    if rated_modules:
        weak = min(rated_modules, key=lambda row: row["board_rate"])
        if weak["board_rate"] < 45:
            insights.append(
                {
                    "kind": "board",
                    "title": f"{weak['name']}存在「看页不看板」",
                    "desc": f"看板打开率仅 {weak['board_rate']}%，低于其他模块；可检查首屏看板位置或加载速度。",
                }
            )

    qualified_buttons = [row for row in button_rows if row["clicks"] >= 8]
    if qualified_buttons:
        best = max(qualified_buttons, key=lambda row: row["ctr"])
        insights.append(
            {
                "kind": "button",
                "title": f"「{best['name']}」是转化最高的按钮",
                "desc": f"点击率 {best['ctr']}%，带来 {best['clicks']} 次点击、{best['uv']} 位用户。",
            }
        )

    if trend:
        peak = max(trend, key=lambda item: item["pv"])
        insights.append(
            {
                "kind": "peak",
                "title": f"{peak['date']} 是访问峰值日",
                "desc": f"当天 PV {peak['pv']}、UV {peak['uv']}，可结合当天推送或活动复盘。",
            }
        )

    if total_summary["uv"]:
        insights.append(
            {
                "kind": "assistant",
                "title": "小助手与搜索使用情况",
                "desc": (
                    f"小助手触达 {total_summary['assistant_rate']}% 的活跃用户，"
                    f"全局搜索触达 {total_summary['search_rate']}%，反馈入口触达 {total_summary['feedback_rate']}%。"
                ),
            }
        )

    # ============ 元信息 ============
    last_ts = max((int(event.get("ts") or 0) for event in events), default=0)
    result_meta = {
        **meta,
        "start": start.isoformat(),
        "end": end.isoformat(),
        "prev_start": prev_start.isoformat(),
        "prev_end": prev_end.isoformat(),
        "days": days,
        "generated_at": datetime.now(TZ).strftime("%Y-%m-%d %H:%M:%S"),
        "window_events": len(events),
        "total_events": meta.get("total_events", len(events)),
        "filters": filters,
        "totals": {
            "page_views": total_summary["pv"],
            "clicks": total_summary["clicks"],
            "link_clicks": total_summary["link_clicks"],
            "board_opens": total_summary["boards"],
        },
        "last_event_at": datetime.fromtimestamp(last_ts / 1000, TZ).strftime("%Y-%m-%d %H:%M:%S")
        if last_ts
        else "—",
    }

    return {
        "status": "ok",
        "meta": result_meta,
        "kpis": kpis,
        "trend": trend,
        "hourly": [
            {
                "hour": hour,
                "pv": hourly[hour]["pv"],
                "uv": len(hourly[hour]["uv"]),
                "sessions": len(hourly[hour]["sessions"]),
            }
            for hour in range(24)
        ],
        "heatmap": heatmap,
        "modules": module_rows,
        "boards": board_rows,
        "buttons": button_rows,
        "pages": page_rows,
        "roles": role_rows,
        "teams": team_rows,
        "functions": function_rows,
        "zones": zone_rows,
        "devices": device_rows,
        "referrers": referrer_rows,
        "event_types": event_type_rows,
        "module_role": module_role_rows,
        "funnel": funnel,
        "users": user_rows,
        "live": live[:40],
        "insights": insights,
    }


def default_range(days: int = 7) -> Tuple[date, date]:
    end = datetime.now(TZ).date()
    start = end - timedelta(days=max(days, 1) - 1)
    return start, end
