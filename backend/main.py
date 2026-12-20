"""
浙中北数据中心 · 后端 API —— FastAPI 入口

启动：
    uvicorn main:app --host 127.0.0.1 --port 8000 --reload

或用脚本：
    python3 main.py
"""
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from config import get_settings
from routers import auth, whoami, data as data_router, analytics

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用启动/关闭时打印状态"""
    print(f"🚀 [{settings.APP_NAME}] v{settings.APP_VERSION}")
    print(f"   飞书登录: {'已启用' if auth.lark_client.is_lark_enabled() else '未配置（前端显示登录暂未开放）'}")
    print(f"   CORS 允许: {settings.CORS_ORIGINS}")
    print(f"   访问:  http://127.0.0.1:{settings.BACKEND_PORT}/docs")
    yield
    print(f"👋 [{settings.APP_NAME}] 关闭")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url=None,
)

# ============ 中间件 ============
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============ 路由注册 ============
app.include_router(auth.router, prefix=settings.API_PREFIX)
app.include_router(whoami.router, prefix=settings.API_PREFIX)
app.include_router(data_router.router, prefix=settings.API_PREFIX)
app.include_router(analytics.router, prefix=settings.API_PREFIX)

# ============ 运营分析后台（与 API 同源，登录回调可直接回 /admin）============
_admin_dir = Path(__file__).resolve().parent / "admin"
if _admin_dir.exists():
    app.mount("/admin", StaticFiles(directory=str(_admin_dir), html=True), name="admin")


# ============ 健康检查 ============
@app.get(f"{settings.API_PREFIX}/health", tags=["system"])
async def health():
    return {"status": "ok", "version": settings.APP_VERSION}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="127.0.0.1",
        port=settings.BACKEND_PORT,
        reload=True,
    )
