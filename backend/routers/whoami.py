"""
当前用户信息 + JWT 验证 Dependency

使用方式：
    from routers.whoami import get_current_user, CurrentUser
    
    @router.get("/protected")
    async def protected(user: CurrentUser = Depends(get_current_user)):
        return user
"""
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Header
from pydantic import BaseModel

from services import auth_service
from services.analytics_store import is_analytics_admin

router = APIRouter()


class CurrentUser(BaseModel):
    """JWT 解析后的用户上下文"""
    email: str
    name: str
    team: Optional[str] = None
    zone: Optional[str] = None
    role: Optional[str] = None
    avatar: Optional[str] = None


def _extract_token(authorization: Optional[str] = Header(None, description="Bearer <token>")) -> str:
    """从 Authorization Header 提取 Bearer Token"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Missing Authorization header")
    parts = authorization.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(status_code=401, detail="Authorization must be: Bearer <token>")
    return parts[1]


def get_current_user(token: str = Depends(_extract_token)) -> CurrentUser:
    """FastAPI Dependency：验证 JWT 并返回 CurrentUser

    用法：在路由函数签名里加 `user: CurrentUser = Depends(get_current_user)` 即可。
    """
    payload = auth_service.verify_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    return CurrentUser(
        email=payload["sub"],
        name=payload.get("name", payload["sub"]),
        team=payload.get("team"),
        zone=payload.get("zone"),
        role=payload.get("role"),
        avatar=payload.get("avatar"),
    )


@router.get("/whoami")
async def whoami(user: CurrentUser = Depends(get_current_user)):
    """返回当前登录用户的身份信息 + 团队归属 + 分析后台权限"""
    data = user.model_dump()
    data["analytics_admin"] = is_analytics_admin(user.email)
    return {
        "status": "ok",
        "user": data,
    }
