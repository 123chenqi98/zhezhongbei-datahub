"""
邮箱 → 团队映射服务 —— 从 backend/data/user_team_map.json 加载。
"""
import json
import os
from pathlib import Path
from typing import Optional


_MAP_CACHE: Optional[dict] = None


def _load_map() -> dict:
    """首次调用时加载 JSON 到内存，后续复用"""
    global _MAP_CACHE
    if _MAP_CACHE is not None:
        return _MAP_CACHE

    json_path = Path(__file__).resolve().parent.parent / "data" / "user_team_map.json"
    if json_path.exists():
        with open(json_path, "r", encoding="utf-8") as f:
            _MAP_CACHE = json.load(f)
    else:
        _MAP_CACHE = {}
    return _MAP_CACHE


def get_by_email(email: str) -> dict:
    """查邮箱对应的团队信息

    返回格式：{
        "name": "姓名",
        "team": "coop | sales | ops | mkt | biz",
        "zone": "杭一 | None",
        "role": "admin | cm | bdm | bdm | viewer",
    }
    未命中时返回默认的 viewer 角色（允许登录但无权限数据）。
    """
    team_map = _load_map()
    entry = team_map.get(email.lower())
    if entry:
        return entry

    # 未登记用户：允许登录，分配 viewer 角色 + 显示"未分配团队"
    return {
        "name": email.split("@")[0],
        "team": None,
        "zone": None,
        "role": "viewer",
    }


def reload_map() -> None:
    """清除缓存，强制下次重新加载（管理接口用）"""
    global _MAP_CACHE
    _MAP_CACHE = None
