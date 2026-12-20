#!/usr/bin/env bash
# 关闭 8136/8137 的 serve.py
for port in 8136 8137; do
  pid=$(lsof -ti :$port 2>/dev/null || true)
  if [ -n "$pid" ]; then
    echo "🔫 kill $pid (port $port)"
    kill $pid 2>/dev/null || true
  fi
done
echo "✅ 已清理"
