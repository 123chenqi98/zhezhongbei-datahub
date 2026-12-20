"""
JWT 签发与验证服务 —— 认证基础设施，无业务逻辑。
"""
from datetime import datetime, timedelta, timezone
from typing import Optional
from jose import jwt, JWTError

from config import get_settings

settings = get_settings()


def create_token(
    email: str,
    name: str,
    team: Optional[str] = None,
    zone: Optional[str] = None,
    role: Optional[str] = None,
    avatar: Optional[str] = None,
    expire_hours: Optional[int] = None,
) -> str:
    """签发 JWT

    Payload 包含：sub(邮箱)、name(姓名)、team(团队)、zone(区域)、role(角色)、
    avatar(飞书头像 URL，可空)、iat、exp。
    """
    now = datetime.now(timezone.utc)
    payload = {
        "sub": email,
        "name": name,
        "team": team,
        "zone": zone,
        "role": role,
        "avatar": avatar,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=expire_hours or settings.JWT_EXPIRE_HOURS)).timestamp()),
    }
    token = jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)
    return token


def verify_token(token: str) -> Optional[dict]:
    """验证 JWT，返回 payload 或 None（无效/过期）"""
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET,
            algorithms=[settings.JWT_ALGORITHM],
        )
        return payload
    except JWTError:
        return None
