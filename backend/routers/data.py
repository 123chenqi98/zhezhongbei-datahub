"""
数据接口路由 —— /api/data/*

权限策略（2026-11-30 硬门槛改造后）：
  - **整个 /api/data 路由统一挂 JWT 依赖**，无有效 token 一律 401，
    未登录请求拿不到任何业务数据（含 modules/topics/resource/changelog）。
  - 公开面仅保留 /v1/ping、/api/health、/api/auth/*（登录链路本身必须可达）。
  - 前端（原生 + Vue）登录后统一调 /api/data/bootstrap 一次拉全 13 个模块，
    业务数据不再打进静态 bundle。

可见范围：当前所有已登录飞书员工可见全部模块（team/role 裁剪留待业务规则明确后细化）。
"""
from fastapi import APIRouter, Depends

from services import js_loader
from routers.whoami import get_current_user, CurrentUser

# 路由级硬门槛：本 router 下所有接口都必须带有效 JWT
router = APIRouter(
    prefix="/data",
    tags=["data"],
    dependencies=[Depends(get_current_user)],
)

# bootstrap 聚合接口的模块装载表：key 为前端 data-store 使用的短名
_BOOTSTRAP_LOADERS = {
    "org": js_loader.load_org,
    "site": js_loader.load_site,
    "topics": js_loader.load_topics,
    "process": js_loader.load_process,
    "performance": js_loader.load_performance,
    "ops": js_loader.load_ops,
    "dashboard": js_loader.load_dashboard,
    "honor": js_loader.load_honor,
    "customer": js_loader.load_customer,
    "resource": js_loader.load_resource,
    "changelog": js_loader.load_changelog,
    "poc": js_loader.load_poc,
    "search": js_loader.load_search,
}


# ============ 聚合接口（前端登录后唯一数据入口）============

def _assistant_enabled(role) -> bool:
    """浙骁龙小助手（飞书 Aily）可用判定：所有已登录飞书员工（含 viewer）均可用。

    2026-12-10 调整：viewer（未登记的 @example.invalid 员工）原本只开放浏览、不发
    Aily token；现按产品决策对全部已登录员工开放小助手，viewer 同样返回 True。
    role 为空（异常/历史 token）仍按不可用处理，保留默认收敛权限的安全兜底。
    """
    return bool(role)


@router.get("/bootstrap")
async def data_bootstrap(user: CurrentUser = Depends(get_current_user)):
    """一次性返回全部 13 个数据模块，减少冷启动下的请求往返。

    响应 data 的 key 与 _BOOTSTRAP_LOADERS 一致，值为各 shared 模块的完整 export dict。

    小助手分级：仅 role 为空的异常/历史 token 拿不到 Aily channelToken（viewer 已开放）——
    js_loader 返回的是进程级缓存对象，故先 dict() 浅拷贝 site 再置空，严禁原地改污染缓存。
    """
    data = {key: loader() for key, loader in _BOOTSTRAP_LOADERS.items()}
    assistant_enabled = _assistant_enabled(user.role)
    if not assistant_enabled:
        site_copy = dict(data["site"])
        site_copy["AILY_CHANNEL_TOKEN"] = ""
        data["site"] = site_copy

    return {
        "status": "ok",
        "user": {
            "team": user.team,
            "zone": user.zone,
            "name": user.name,
            "role": user.role,
            "assistant_enabled": assistant_enabled,
        },
        "data": data,
    }


# ============ 单模块接口（保留兼容，同样需 JWT）============

@router.get("/modules")
async def data_modules():
    """站点模块配置（需认证）"""
    site = js_loader.load_site()
    return {"status": "ok", "data": site.get("modules", [])}


@router.get("/topics")
async def data_topics():
    """专题导航（需认证）"""
    topics = js_loader.load_topics()
    return {"status": "ok", "data": topics.get("topics", [])}


@router.get("/resource")
async def data_resource():
    """资源列表（需认证）"""
    return {"status": "ok", "data": js_loader.load_resource()}


@router.get("/changelog")
async def data_changelog():
    """变更日志（需认证）"""
    return {"status": "ok", "data": js_loader.load_changelog()}


@router.get("/org")
async def data_org(user: CurrentUser = Depends(get_current_user)):
    """组织架构数据（需认证）"""
    org = js_loader.load_org()
    return {"status": "ok", "user": {"team": user.team, "zone": user.zone}, "data": org}


@router.get("/process")
async def data_process(user: CurrentUser = Depends(get_current_user)):
    """过程管理看板（需认证）"""
    data = js_loader.load_process()
    return {"status": "ok", "user": {"team": user.team, "zone": user.zone}, "data": data}


@router.get("/performance")
async def data_performance(user: CurrentUser = Depends(get_current_user)):
    """绩效管理看板（需认证）"""
    data = js_loader.load_performance()
    return {"status": "ok", "user": {"team": user.team, "zone": user.zone}, "data": data}


@router.get("/ops")
async def data_ops(user: CurrentUser = Depends(get_current_user)):
    """运营协同看板（需认证）"""
    data = js_loader.load_ops()
    return {"status": "ok", "user": {"team": user.team, "zone": user.zone}, "data": data}


@router.get("/dashboard")
async def data_dashboard(user: CurrentUser = Depends(get_current_user)):
    """经营数据看板（需认证）"""
    data = js_loader.load_dashboard()
    return {"status": "ok", "user": {"team": user.team, "zone": user.zone}, "data": data}


@router.get("/honor")
async def data_honor(user: CurrentUser = Depends(get_current_user)):
    """荣誉激励（需认证）"""
    data = js_loader.load_honor()
    return {"status": "ok", "user": {"team": user.team, "zone": user.zone}, "data": data}


@router.get("/customer")
async def data_customer(user: CurrentUser = Depends(get_current_user)):
    """客开作业（需认证）"""
    data = js_loader.load_customer()
    return {"status": "ok", "user": {"team": user.team, "zone": user.zone}, "data": data}


@router.get("/poc")
async def data_poc(user: CurrentUser = Depends(get_current_user)):
    """POC 名单（需认证）"""
    data = js_loader.load_poc()
    return {"status": "ok", "user": {"team": user.team, "zone": user.zone}, "data": data}


@router.get("/all-public")
async def data_all_public(user: CurrentUser = Depends(get_current_user)):
    """历史聚合接口（硬门槛后同样需认证，新前端请用 /bootstrap）"""
    return {
        "status": "ok",
        "modules": js_loader.load_site().get("modules", []),
        "topics": js_loader.load_topics().get("topics", []),
        "resource": js_loader.load_resource(),
        "changelog": js_loader.load_changelog(),
    }
