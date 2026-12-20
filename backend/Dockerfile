# ============ 浙中北数据中心 后端 API ============
# 纯 Python 运行时镜像（运行时零 Node 依赖）
#
# 数据文件 backend/data/json/*.json 由构建期脚本在开发机生成：
#     python3 backend/export_data.py   （该步骤才需要 Node.js）
# 运行时 js_loader.py 直接读静态 JSON，镜像内不需要 node、也不需要 shared/。
#
# 构建：  docker build -f backend/Dockerfile -t zzb-backend .
# 运行：  docker run -d -p 8000:8000 --name zzb-api zzb-backend
# 带 env：docker run -d -p 8000:8000 --env-file backend/.env --name zzb-api zzb-backend

FROM python:3.11-slim

# ---- 系统依赖 ----
# 仅保留 curl（HEALTHCHECK 用）；不再安装 Node.js
RUN apt-get update \
 && apt-get install -y --no-install-recommends curl ca-certificates \
 && rm -rf /var/lib/apt/lists/*

# ---- 应用代码 ----
WORKDIR /app

# 先装 Python 依赖（利用 Docker 缓存层，requirements.txt 不变就不重跑 pip）
COPY backend/requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir -r /tmp/requirements.txt

# 再拷代码（代码变更不触发 pip 重跑）
# 含 backend/data/json/ 静态数据与 data/user_team_map.json，无需 shared/
COPY backend/ /app/

# ---- Smoke test：验证静态 JSON 数据可被纯 Python 加载 ----
RUN python -c "\
import sys; sys.path.insert(0, '/app'); \
from services import js_loader; \
site = js_loader.load_site(); \
print(f'✅ site modules={len(site.get(\"modules\", []))}'); \
process = js_loader.load_process(); \
print(f'✅ process keys={len(process)}'); \
org = js_loader.load_org(); \
print(f'✅ ORG keys={list(org.keys())[:3]}'); \
"

# ---- 环境变量（.env 不打进镜像，运行时通过 --env-file 注入）----
# JWT_SECRET / LARK_APP_ID / LARK_APP_SECRET 等全部运行时注入

# ---- JWT（生产部署务必通过 .env 覆盖）----
ENV JWT_SECRET=dev-secret-change-me-in-production-xxxxx \
    JWT_ALGORITHM=HS256 \
    JWT_EXPIRE_HOURS=24 \
    API_PREFIX=/api \
    BACKEND_PORT=8000

EXPOSE 8000

# ---- 健康检查 ----
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -fsS http://127.0.0.1:8000/api/health || exit 1

# ---- 启动 ----
# 注意：CORS_ORIGINS 在 config.py 里硬编码了 Goofy 域名 + 本地端口，
# 生产如需自定义可通过 env 覆盖（pydantic-settings 支持 list[str] env 解析需要自定义）
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
