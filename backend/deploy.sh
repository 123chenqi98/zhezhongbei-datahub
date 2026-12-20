#!/usr/bin/env bash
# ============ 浙中北数据中心 · 后端 Docker 部署 ============
# 用法：
#   ./backend/deploy.sh build     # 只构建镜像
#   ./backend/deploy.sh run       # 构建 + 运行（端口 8000）
#   ./backend/deploy.sh stop      # 停止容器
#   ./backend/deploy.sh logs      # 查看日志
#   ./backend/deploy.sh health    # 健康检查

set -e

IMAGE_NAME="zzb-backend"
CONTAINER_NAME="zzb-api"
BACKEND_PORT="8000"
DOCKERFILE="backend/Dockerfile"
BUILD_CONTEXT="."  # 项目根目录（同时包含 backend/ 和 shared/）

# ---- 构建 ----
do_build() {
  echo "🐳 构建镜像: $IMAGE_NAME"
  docker build -f "$DOCKERFILE" -t "$IMAGE_NAME" "$BUILD_CONTEXT"
  echo "✅ 镜像构建完成: $IMAGE_NAME"
  docker images | grep "$IMAGE_NAME"
}

# ---- 运行 ----
do_run() {
  # 先停旧容器
  if docker ps -a --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
    echo "🔫 清理旧容器: $CONTAINER_NAME"
    docker rm -f "$CONTAINER_NAME"
  fi

  # 检查 .env 是否存在
  ENV_ARGS=""
  if [ -f "backend/.env" ]; then
    echo "📦 使用 backend/.env"
    ENV_ARGS="--env-file backend/.env"
  else
    echo "⚠️  未找到 backend/.env，使用内置默认值（飞书登录需配置 LARK_* 变量）"
  fi

  echo "🚀 启动容器 $CONTAINER_NAME → http://127.0.0.1:$BACKEND_PORT"
  docker run -d \
    --name "$CONTAINER_NAME" \
    -p "$BACKEND_PORT":8000 \
    $ENV_ARGS \
    --restart unless-stopped \
    "$IMAGE_NAME"

  sleep 2
  do_health
}

# ---- 停止 ----
do_stop() {
  if docker ps -a --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
    echo "🛑 停止容器: $CONTAINER_NAME"
    docker rm -f "$CONTAINER_NAME"
    echo "✅ 已停止"
  else
    echo "ℹ️  容器 $CONTAINER_NAME 不存在"
  fi
}

# ---- 日志 ----
do_logs() {
  docker logs -f --tail 100 "$CONTAINER_NAME"
}

# ---- 健康检查 ----
do_health() {
  echo "🩺 健康检查..."
  local code
  code=$(curl -s -o /dev/null -w "%{http_code}" "http://127.0.0.1:$BACKEND_PORT/api/health" 2>/dev/null || echo "000")
  if [ "$code" = "200" ]; then
    echo "✅ /api/health = $code"
    echo ""
    echo "🔐 登录方式探测:"
    curl -s "http://127.0.0.1:$BACKEND_PORT/api/auth/providers" | python3 -m json.tool
  else
    echo "❌ /api/health = $code"
    echo "   查看日志: docker logs $CONTAINER_NAME"
    return 1
  fi
}

# ---- 路由 ----
case "${1:-build}" in
  build) do_build ;;
  run)   do_build && do_run ;;
  stop)  do_stop ;;
  logs)  do_logs ;;
  health) do_health ;;
  *)
    echo "用法: $0 {build|run|stop|logs|health}"
    exit 1
    ;;
esac
