"""
飞书自建应用 OAuth 客户端 —— 员工登录唯一入口。

链路（授权码模式，严格对齐飞书开放平台官方文档）：
1. build_authorize_url() → 302 飞书授权页（扫码 / 账号密码由飞书侧承载，本站不做登录表单）
2. exchange_code()       → POST /authen/v2/oauth/token，v2 响应直接带 name/en_email/open_id
3. resolve_staff()       → 企业邮箱后缀校验，仅 @example.invalid 员工放行，再交上层签 JWT

state 防 CSRF：用本站 JWT_SECRET 签一个短期 token（含回跳路径），无状态、重启不失效。
"""
from datetime import datetime, timedelta, timezone
from typing import Optional, Tuple
from urllib.parse import quote

import httpx
from jose import jwt, JWTError

from config import get_settings

settings = get_settings()

STATE_TTL_MINUTES = 10


class LarkAuthError(Exception):
    """飞书登录业务错误，带 HTTP 状态码和面向用户的中文提示"""

    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def is_lark_enabled() -> bool:
    """App ID / Secret 都配置了才算启用"""
    return bool(settings.LARK_APP_ID and settings.LARK_APP_SECRET)


# ============ state 签名（防 CSRF + 携带前端回跳路径）============

def _sign_state(front_redirect: str, front_origin: Optional[str] = None) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "redir": front_redirect,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=STATE_TTL_MINUTES)).timestamp()),
    }
    # 前端来源 origin（如 http://127.0.0.1:8136），回调时经 CORS 白名单校验后用于跨端口回跳
    if front_origin:
        payload["orig"] = front_origin
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def _verify_state(state: str) -> Tuple[Optional[str], Optional[str]]:
    """返回 (站内相对路径, 前端 origin 或 None)"""
    try:
        payload = jwt.decode(
            state, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM]
        )
    except JWTError:
        raise LarkAuthError("登录会话已过期，请重新点击飞书登录", 400)

    redir = payload.get("redir") or "/"
    # 防开放重定向：只接受站内相对路径，拒绝 //host、https://host 之类外跳
    if not isinstance(redir, str) or not redir.startswith("/") or redir.startswith("//"):
        redir = "/"

    origin = payload.get("orig")
    # 只接受 http(s) 绝对 origin，非法值直接丢弃（回退相对跳转）
    if not isinstance(origin, str) or not (
        origin.startswith("http://") or origin.startswith("https://")
    ):
        origin = None
    return redir, origin


# ============ 授权页 ============

def build_authorize_url(front_redirect: str, front_origin: Optional[str] = None) -> str:
    """构造飞书授权页 URL（用户浏览器 302 跳转）"""
    if not is_lark_enabled():
        raise LarkAuthError("飞书登录未配置：缺少 LARK_APP_ID / LARK_APP_SECRET", 503)

    state = _sign_state(front_redirect, front_origin)
    params = (
        f"app_id={quote(settings.LARK_APP_ID, safe='')}"
        f"&redirect_uri={quote(settings.LARK_REDIRECT_URI, safe='')}"
        f"&response_type=code"
        f"&state={quote(state, safe='')}"
    )
    return f"{settings.LARK_AUTHORIZE_URL}?{params}"


# ============ 授权码换 token + 身份 ============

async def exchange_code(code: str) -> dict:
    """v2 接口：授权码换 user_access_token，响应体直接含用户身份字段"""
    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.post(
            f"{settings.LARK_BASE_URL}{settings.LARK_TOKEN_PATH}",
            json={
                "grant_type": "authorization_code",
                "client_id": settings.LARK_APP_ID,
                "client_secret": settings.LARK_APP_SECRET,
                "code": code,
                "redirect_uri": settings.LARK_REDIRECT_URI,
            },
            headers={"Content-Type": "application/json; charset=utf-8"},
        )

    if resp.status_code != 200:
        raise LarkAuthError(f"飞书令牌接口异常（HTTP {resp.status_code}）", 502)

    data = resp.json()
    if data.get("code") != 0:
        # 飞书业务错误：code 非 0，msg/error 带原因（如 code 过期、重定向不匹配）
        reason = data.get("error") or data.get("msg") or "未知错误"
        raise LarkAuthError(f"飞书授权失败：{reason}", 400)
    return data


async def _fetch_user_info(access_token: str) -> dict:
    """v1 user_info 兜底：v2 响应没带邮箱时补拉一次"""
    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.get(
            f"{settings.LARK_BASE_URL}{settings.LARK_USERINFO_PATH}",
            headers={"Authorization": f"Bearer {access_token}"},
        )

    if resp.status_code != 200:
        raise LarkAuthError(f"飞书用户信息接口异常（HTTP {resp.status_code}）", 502)

    data = resp.json()
    if data.get("code") != 0:
        raise LarkAuthError(f"获取飞书用户信息失败：{data.get('msg') or '未知错误'}", 400)
    return data.get("data", {})


def _extract_identity(token_data: dict) -> Tuple[Optional[str], str, Optional[str]]:
    """从 v2 令牌响应提取（企业邮箱, 姓名, open_id），邮箱可能为空交给上层兜底"""
    name = token_data.get("name") or ""
    open_id = token_data.get("open_id")
    email = token_data.get("en_email") or token_data.get("email") or ""
    return (email or None), name, open_id


def _extract_avatar(token_data: dict, user_info: Optional[dict] = None) -> Optional[str]:
    """提取飞书头像 URL。

    v2 令牌响应可能带 avatar_url/avatar_thumb/avatar_middle/avatar_big；
    v1 user_info 兜底数据带 avatar_url。优先中等尺寸（侧栏卡片清晰度与体积平衡）。
    """
    for source in (token_data, user_info or {}):
        for key in ("avatar_middle", "avatar_url", "avatar_thumb", "avatar_big"):
            url = source.get(key)
            if isinstance(url, str) and url.startswith("http"):
                return url
    return None


async def resolve_staff(code: str, state: str) -> dict:
    """回调总入口：验 state → 换 token → 员工邮箱域校验 → 标准化身份

    返回：{email, name, open_id, redirect}
    非字节员工 / 拿不到企业邮箱 → LarkAuthError(403)
    """
    front_redirect, front_origin = _verify_state(state)
    token_data = await exchange_code(code)
    email, name, open_id = _extract_identity(token_data)
    avatar = _extract_avatar(token_data)

    info = None
    if not email:
        # v2 未携带邮箱（租户权限差异）→ v1 user_info 兜底
        info = await _fetch_user_info(token_data["access_token"])
        email = info.get("enterprise_email") or info.get("email") or ""
        name = name or info.get("name") or ""
        open_id = open_id or info.get("open_id")
        avatar = avatar or _extract_avatar(token_data, info)

    if not email:
        raise LarkAuthError("未能获取飞书企业邮箱，拒绝登录", 403)

    staff_domain = settings.STAFF_EMAIL_DOMAIN.lower()
    if not email.lower().endswith(f"@{staff_domain}"):
        raise LarkAuthError(
            f"仅字节员工（@{staff_domain}）可登录本系统，当前账号：{email}", 403
        )

    return {
        "email": email.lower(),
        "name": name or email.split("@")[0],
        "open_id": open_id,
        "avatar": avatar,
        "redirect": front_redirect,
        "origin": front_origin,
    }
