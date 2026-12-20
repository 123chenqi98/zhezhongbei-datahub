"""
认证路由 —— /api/auth/*

完整链路（飞书自建应用 OAuth 为唯一登录方式）：
GET  /api/auth/providers             → 前端探测飞书登录是否启用
GET  /api/auth/lark/login            → 302 跳转飞书授权页
GET  /api/auth/lark/callback         → 飞书回调：验 state → 换 token → 校验员工 → 签 JWT → 回跳前端
POST /api/auth/logout                → 登出（前端清 token 即可，这里只是记录）
"""
from typing import Optional

from fastapi import APIRouter, Query
from fastapi.responses import RedirectResponse, HTMLResponse, JSONResponse

from config import get_settings
from services import auth_service, team_mapper
from services import lark_client

router = APIRouter(prefix="/auth", tags=["auth"])
_settings = get_settings()


def _build_front_redirect_url(origin: Optional[str], redir: str, token: str) -> str:
    """拼登录成功回跳 URL。

    两个硬约束：
    1. token 必须以 query 形式放在 hash 之前（/?token=xxx#/home），否则前端 location.search 读不到；
    2. 只有命中 CORS_ORIGINS 白名单的 origin 才允许绝对回跳（本地 8136/8137 跨端口场景），
       非法 / 缺失 origin 回退相对路径（同域反代部署天然可用），防开放重定向。
    """
    path, _sep, frag = redir.partition("#")
    if not path.startswith("/"):
        path = "/"
    url = f"{path}?token={token}"
    if frag:
        url += f"#{frag}"
    if origin and origin in _settings.CORS_ORIGINS:
        url = f"{origin}{url}"
    return url


def _render_lark_error(message: str) -> str:
    """飞书登录失败的友好错误页（用户在浏览器里直接可见原因）"""
    return f"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8">
<title>登录失败 · 浙中北数据一站式查询平台</title>
<style>
body {{ font-family: -apple-system, "PingFang SC", sans-serif; display:flex;
       justify-content:center; align-items:center; height:100vh; margin:0; background:#f5f5f1; }}
.card {{ background:#fff; padding:36px 40px; border-radius:14px; box-shadow:0 4px 24px rgba(0,0,0,.08);
        width:420px; text-align:center; }}
.icon {{ font-size:34px; }}
h2 {{ margin:14px 0 10px; font-size:17px; color:#183c35; }}
p {{ margin:0 0 22px; font-size:13px; color:#666; line-height:1.7; word-break:break-all; }}
a {{ display:inline-block; padding:9px 26px; background:#2f6f57; color:#fff;
    border-radius:7px; text-decoration:none; font-size:13px; }}
a:hover {{ background:#255c47; }}
</style></head><body>
<div class="card">
  <div class="icon">🔒</div>
  <h2>飞书登录未完成</h2>
  <p>{message}</p>
  <a href="/">返回首页重新登录</a>
</div></body></html>"""


@router.get("/providers")
async def providers():
    """前端启动探测：当前后端是否开放飞书登录"""
    return {
        "status": "ok",
        "providers": {
            "lark": lark_client.is_lark_enabled(),
        },
    }


# ============ 飞书自建应用 OAuth（员工登录唯一入口）============

@router.get("/lark/login")
async def lark_login(
    redirect: str = Query("/", description="登录成功后回跳的前端路径"),
    origin: str = Query(None, description="前端来源 origin，跨端口回跳用，回调时过白名单"),
):
    """跳飞书授权页（扫码 / 账号密码由飞书侧承载）；未配置时返回 503"""
    try:
        auth_url = lark_client.build_authorize_url(redirect, origin)
    except lark_client.LarkAuthError as e:
        return JSONResponse(
            {"status": "error", "detail": e.message}, status_code=e.status_code
        )
    return RedirectResponse(auth_url, status_code=302)


@router.get("/lark/callback")
async def lark_callback(code: str = Query(...), state: str = Query(...)):
    """飞书回调：验 state → 换 token → 校验字节员工 → 查团队 → 签 JWT → 回跳前端"""
    try:
        staff = await lark_client.resolve_staff(code, state)
    except lark_client.LarkAuthError as e:
        return HTMLResponse(_render_lark_error(e.message), status_code=e.status_code)

    # 查团队映射（未登记员工自动给 viewer，允许登录）
    team_info = team_mapper.get_by_email(staff["email"])

    token = auth_service.create_token(
        email=staff["email"],
        name=team_info.get("name") or staff["name"],
        team=team_info.get("team"),
        zone=team_info.get("zone"),
        role=team_info.get("role"),
        avatar=staff.get("avatar"),
    )

    # 与既有回调同一契约：?token=xxx 回跳，前端 init() 落地 localStorage
    # origin 过白名单后跨端口回 8136/8137，且 token query 严格置于 hash 之前
    target = _build_front_redirect_url(staff.get("origin"), staff["redirect"], token)
    return RedirectResponse(target, status_code=302)


@router.post("/logout")
async def logout():
    """登出（前端清 localStorage 即可，后端无状态所以不需要服务端会话）"""
    return JSONResponse({"status": "ok", "message": "请清除前端 localStorage 中的 token"})
