#!/usr/bin/env python3
"""本地开发静态服务器：在标准 http.server 基础上注入 no-cache 响应头。

背景：python3 -m http.server 只返回 Last-Modified、无 Cache-Control，
浏览器会走启发式缓存，短期内直接读本地旧文件而不向服务器验证，
导致改完 HTML/JS/CSS 后页面不更新、必须手动硬刷新。
本脚本对所有响应统一加 no-cache，浏览器每次使用前都会向服务器校验：
文件未变返回 304（省流量），文件变更立即返回 200 新内容。

用法：
    python3 serve.py <port> [directory]
示例：
    python3 serve.py 8136 .
    python3 serve.py 8137 vue/dist
"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        # no-cache：允许缓存但每次使用前必须向服务器 revalidate
        # max-age=0：立即过期，杜绝启发式缓存；must-revalidate：禁止静默用过期副本
        self.send_header('Cache-Control', 'no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8136
    directory = sys.argv[2] if len(sys.argv) > 2 else '.'
    handler = partial(NoCacheHandler, directory=directory)
    server = ThreadingHTTPServer(('127.0.0.1', port), handler)
    print(f'Serving {directory} on http://127.0.0.1:{port} (no-cache)', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
