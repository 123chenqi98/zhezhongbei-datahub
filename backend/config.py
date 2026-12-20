"""
后端配置管理 —— 所有敏感值通过 .env 注入，代码里只有默认值或空占位。
"""
from typing import List

from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # ---- 服务基础 ----
    APP_NAME: str = "浙中北数据一站式查询平台 · 后端 API"
    APP_VERSION: str = "0.1.0"
    API_PREFIX: str = "/api"
    BACKEND_PORT: int = 8000

    # ---- CORS ----
    # 允许的前端域名（Goofy + 本地开发双站）
    # 生产环境可通过环境变量覆盖（pydantic-settings 对 list[str] 按 JSON 数组解析），例如：
    #   CORS_ORIGINS='["https://example.invalid/unconfigured"]'
    # 注意：飞书 OAuth 回跳白名单（auth.py _build_front_redirect_url）也复用本列表，
    #       新增前端域名时两处同时生效，无需改路由代码。
    CORS_ORIGINS: List[str] = [
        "http://127.0.0.1:8124",
        "http://localhost:8124",
        "http://127.0.0.1:8136",
        "http://127.0.0.1:8137",
        "http://localhost:8136",
        "http://localhost:8137",
        # lvh.me 解析到 127.0.0.1，是飞书 Aily 渠道域名白名单内的本地调试域名；
        # 用 http://lvh.me:<port> 访问本地三服务时，跨域调 API 与 OAuth 回跳均需命中本列表
        "http://lvh.me:8124",
        "http://lvh.me:8136",
        "http://lvh.me:8137",
        "https://example.invalid/unconfigured",
    ]

    # ---- JWT ----
    # 生产部署时务必改强密钥，当前默认值仅用于本地开发
    JWT_SECRET: str = "dev-secret-change-me-in-production-xxxxx"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_HOURS: int = 2160  # 90 天过期（24h × 90），登录一次长期免重复认证

    # ---- 运营分析后台 ----
    # 访问白名单：仅这些邮箱可查看分析后台（逗号分隔）
    ANALYTICS_ADMIN_EMAILS: str = ""
    # 事件存储：file=本地/容器 JSONL（本地调试）；feishu=飞书多维表格（生产多实例共享）
    ANALYTICS_BACKEND: str = "file"
    # 本地事件库目录；留空时优先 backend/data/analytics，不可写则退到 /tmp/zzb-analytics
    ANALYTICS_DIR: str = ""
    # 飞书多维表格事件仓库（ANALYTICS_BACKEND=feishu 时必填）
    ANALYTICS_BITABLE_APP_TOKEN: str = ""
    ANALYTICS_BITABLE_TABLE_ID: str = ""

    # ---- 飞书自建应用 OAuth（员工登录唯一入口）----
    # 在 open.feishu.cn 创建企业自建应用后填入；两者都为空时 /lark/* 返回 503
    LARK_APP_ID: str = ""
    LARK_APP_SECRET: str = ""
    # 授权页（飞书统一账号域，支持扫码 / 账号密码，形态由飞书侧承载）
    LARK_AUTHORIZE_URL: str = "https://accounts.feishu.cn/open-apis/authen/v1/authorize"
    LARK_BASE_URL: str = "https://open.feishu.cn"
    # v2 令牌接口（响应直接带 name/en_email/open_id）
    LARK_TOKEN_PATH: str = "/open-apis/authen/v2/oauth/token"
    # v1 用户信息接口（v2 响应缺邮箱时兜底）
    LARK_USERINFO_PATH: str = "/open-apis/authen/v1/user_info"
    # 回调地址（必须与飞书应用「安全设置 → 重定向 URL」完全一致）
    LARK_REDIRECT_URI: str = "http://127.0.0.1:8000/api/auth/lark/callback"
    # 员工邮箱域：只有该域后缀的账号允许登录
    STAFF_EMAIL_DOMAIN: str = "example.invalid"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache
def get_settings() -> Settings:
    """单例：整个应用共用一份配置"""
    return Settings()
