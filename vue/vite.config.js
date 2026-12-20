import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';

// 浙中北数据中心 · Vue 版构建配置
// - base './'：构建产物可放任意静态子路径（Goofy 快速预览根托管）
// - @shared 指向仓库根目录 shared/，与原生版共用同一数据层
// - public/ 为默认静态目录，其中 public/assets 软链到仓库根 assets/，
//   开发与构建均以 /assets/... 路径访问，与原生版引用一致且无需复制文件
export default defineConfig({
  base: './',
  plugins: [vue()],
  resolve: {
    alias: {
      '@shared': fileURLToPath(new URL('../shared/', import.meta.url))
    }
  },
  server: {
    port: 8124,
    host: '127.0.0.1',
    // lvh.me 解析到 127.0.0.1，且已在飞书 Aily 渠道域名白名单内；
    // 本地改用 http://lvh.me:8124 访问即可命中白名单，无需发布即可调试小助手。
    // Vite 5.4 默认拦截非 localhost 的 Host 头，必须显式放行该调试域名。
    allowedHosts: ['lvh.me', '.lvh.me']
  }
});
