#!/usr/bin/env bash
# 浙中北数据中心 一键启动
# 原生版 8136（根目录 index.html） + Vue 版 8137（vue/dist 构建产物）
set -e

# 先杀旧进程（如果还活着）
for port in 8136 8137; do
  pid=$(lsof -ti :$port 2>/dev/null || true)
  if [ -n "$pid" ]; then
    echo "🔫 清理端口 $port 的旧进程 PID=$pid"
    kill $pid 2>/dev/null || true
    sleep 0.3
  fi
done

echo "🚀 启动原生版 → http://127.0.0.1:8136/#/home"
python3 serve.py 8136 . &
PID_NATIVE=$!

echo "🚀 启动 Vue 版  → http://127.0.0.1:8137/#/home"
python3 serve.py 8137 vue/dist &
PID_VUE=$!

sleep 1

# 验证
ok=true
for port in 8136 8137; do
  code=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:$port/)
  if [ "$code" = "200" ]; then
    echo "✅ 端口 $port = $code"
  else
    echo "❌ 端口 $port = $code（启动失败）"
    ok=false
  fi
done

if $ok; then
  echo ""
  echo "🎉 两个服务都启动成功"
  echo "   原生版: http://127.0.0.1:8136/#/home"
  echo "   Vue 版: http://127.0.0.1:8137/#/home"
  echo ""
  echo "💡 关闭服务: Ctrl+C（或运行 ./stop.sh）"
else
  exit 1
fi
