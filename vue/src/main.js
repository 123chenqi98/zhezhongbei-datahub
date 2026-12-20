import { createApp } from 'vue';
import LoginGate from './components/LoginGate.vue';
import './styles/portal.css';
import { authClient } from '@shared/auth-client.js';
import { initAnalytics } from '@shared/analytics.js';
import { bootstrapData } from '@shared/data-store.js';
import { mountBootLoader, playGateExit, markShellEnter, hasTokenCandidate } from '@shared/auth-gate.js';

// 硬门槛启动流程：
// 1) init() 落地 URL token 并调 whoami 验证；无有效用户 → 只挂登录闸门，App 壳/路由/业务数据完全不加载
// 2) 有效用户 → bootstrapData() 凭 JWT 拉全量业务数据（数据不进静态 bundle）
// 3) 动态 import App 树：组件模块（含 usePeopleMap 等模块级数据单例）延后到 DB 填充后才求值
// 4) bootstrap 401（token 过期）→ 清登录态回闸门；其他故障 → 闸门展示错误并可重新进入
// 有登录线索时先挂品牌 loading 遮罩，装载完成后播放「loading 淡出 → 主壳淡入上移」过渡（与原生同构）
(async () => {
  const bootLoader = hasTokenCandidate()
    ? mountBootLoader({ artSrc: '/assets/zhexiaolong-card.jpg' })
    : null;
  await authClient.init();

  if (authClient.user) {
    try {
      await bootstrapData();
      const [{ default: App }, { default: router }] = await Promise.all([
        import('./App.vue'),
        import('./router/index.js'),
      ]);
      createApp(App).use(router).mount('#app');
      initAnalytics({ authClient });
      markShellEnter();
      if (bootLoader) await playGateExit(bootLoader);
      return;
    } catch (e) {
      if (bootLoader) bootLoader.remove();
      if (e?.code === 'AUTH_EXPIRED') {
        authClient.logout();
      } else {
        window.__BOOT_ERROR__ = e?.message || '数据装载失败，请刷新重试';
      }
    }
  }

  if (bootLoader) bootLoader.remove();
  createApp(LoginGate).mount('#app');
})();
