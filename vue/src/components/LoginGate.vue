<!--
  登录闸门 —— 硬门槛改造后未登录用户唯一可见界面
  全屏墨绿品牌页（与侧栏 --side:#123f38 同色系），不挂载 App 壳与任何业务路由。
  登录成功走飞书 OAuth 整页跳转，回跳后 main.js 重新走 init → bootstrap → App，
  回跳装载期由 shared/auth-gate.js 的品牌 loading 遮罩承接并播放过渡动画。
  样式与原生 index.html showGate() 逐值同构（仅 class 前缀 gate-/zzb-gate- 差异）。
-->
<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { authClient } from '@shared/auth-client.js';

const providers = ref(authClient.providers);
const providersStatus = ref(authClient.providersStatus);
const providersError = ref(authClient.providersError);
const booting = ref(false);
const bootError = ref(typeof window !== 'undefined' ? window.__BOOT_ERROR__ || '' : '');

let unsubscribe;
onMounted(() => {
  const update = state => {
    providers.value = state.providers;
    providersStatus.value = state.providersStatus;
    providersError.value = state.providersError;
  };
  unsubscribe = authClient.subscribe(update);
  update(authClient);
});
onUnmounted(() => unsubscribe?.());

const larkEnabled = computed(() => providers.value?.lark === true);

function goLogin() {
  booting.value = true;
  authClient.larkLogin();
}
</script>

<template>
  <div class="login-gate">
    <div class="gate-card">
      <div class="gate-art">
        <img src="/assets/zhexiaolong-card.jpg" alt="浙骁龙" />
      </div>
      <h1 class="gate-title">浙中北数据一站式查询平台</h1>
      <p class="gate-sub">请使用飞书账号登录</p>

      <div class="gate-notices">
        <div class="gate-notice gate-notice--auth">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 2.5 20 5.5v6c0 4.8-3.3 8.2-8 10-4.7-1.8-8-5.2-8-10v-6l8-3Z" />
            <path d="m9 11.8 2 2 4-4.2" />
          </svg>
          <span>仅限生活服务团队部门可访问</span>
        </div>
        <div class="gate-notice gate-notice--vpn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9.5" />
            <path d="M3 12h18M12 2.5c2.6 2.6 4 5.9 4 9.5s-1.4 6.9-4 9.5c-2.6-2.6-4-5.9-4-9.5s1.4-6.9 4-9.5Z" />
          </svg>
          <span>内网环境访问 · 请先连接飞连 VPN</span>
        </div>
      </div>

      <button
        v-if="larkEnabled"
        class="gate-login-btn"
        type="button"
        :disabled="booting"
        @click="goLogin"
      >
        <svg v-if="!booting" class="gate-feishu-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path fill="currentColor" d="M3.5 6.5c0-1.4 1.1-2.5 2.5-2.5h8.4c1.2 0 2.2.8 2.4 2l.6 3.1c.1.5-.3.9-.8.9H9.7l1.4 3.6h4.6c.5 0 .9.4.8.9l-.3 1.7c-.2 1.1-1.2 1.9-2.3 1.9h-3L9.4 21H7.3l1.2-2.9H7.1c-1.4 0-2.5-1.1-2.5-2.5V6.5Z" />
        </svg>
        <span v-else class="gate-btn-spinner"></span>
        <span>{{ booting ? '正在跳转飞书…' : '飞书账号登录' }}</span>
      </button>
      <template v-else-if="providersStatus === 'error' || providersStatus === 'ready'">
        <p class="gate-error" role="alert">{{ providersStatus === 'error' ? providersError : '飞书登录暂未开放，请联系管理员' }}</p>
        <button class="gate-login-btn" type="button" @click="authClient.refreshProviders()">重新连接</button>
      </template>
      <div v-else class="gate-pending">
        <span class="gate-spinner"></span>
        <span>正在连接登录服务…</span>
      </div>

      <p v-if="bootError" class="gate-error">{{ bootError }}</p>

      <div class="gate-foot">
        <span class="gate-dot"></span>
        登录状态有效期 90 天 · 期内免重复登录
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-gate {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background:
    radial-gradient(1200px 600px at 75% -10%, rgba(40, 101, 77, .55), transparent 60%),
    radial-gradient(900px 500px at 10% 110%, rgba(23, 104, 82, .35), transparent 55%),
    #0d2d28;
  padding: 24px;
  animation: gate-fade .45s ease backwards;
}

.gate-card {
  width: 400px;
  max-width: 100%;
  background: rgba(18, 63, 56, .72);
  border: 1px solid rgba(243, 242, 223, .14);
  border-radius: 18px;
  padding: 36px 32px 28px;
  display: flex;
  flex-direction: column;
  align-items: center;
  box-shadow: 0 24px 60px rgba(0, 0, 0, .35);
  backdrop-filter: blur(8px);
  animation: gate-pop .55s cubic-bezier(.22, .61, .36, 1) backwards;
}

.gate-art {
  width: 92px;
  height: 92px;
  border-radius: 50%;
  overflow: hidden;
  border: 2px solid rgba(243, 242, 223, .35);
  box-shadow: 0 8px 24px rgba(0, 0, 0, .3);
  margin-bottom: 18px;
  background: #f3f2df;
  animation: gate-float 5s ease-in-out infinite;
}
.gate-art img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.gate-title {
  margin: 0;
  color: #f3f2df;
  font-size: 19px;
  letter-spacing: 1.5px;
  font-weight: 700;
  text-align: center;
  line-height: 1.45;
}
.gate-sub {
  margin: 9px 0 20px;
  color: #89ac9a;
  font-size: 12.5px;
  letter-spacing: .5px;
  text-align: center;
  line-height: 1.7;
}

.gate-notices {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin: 0 0 22px;
}
.gate-notice {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 10px 12px;
  border-radius: 10px;
  font-size: 11.5px;
  line-height: 1.65;
  letter-spacing: .3px;
  text-align: left;
  animation: gate-fade .5s ease backwards;
}
.gate-notice svg {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  margin-top: 1.5px;
}
.gate-notice--auth {
  background: rgba(169, 116, 42, .14);
  border: 1px solid rgba(169, 116, 42, .42);
  color: #ecd9b4;
}
.gate-notice--auth svg { color: #e8c98f; }
.gate-notice--vpn {
  background: rgba(46, 144, 224, .12);
  border: 1px solid rgba(46, 144, 224, .36);
  color: #c7e1f7;
  animation-delay: .08s;
}
.gate-notice--vpn svg { color: #9ecdf5; }

.gate-login-btn {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  padding: 12px 16px;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, #f3f2df, #e6e2c8);
  color: #123f38;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 1px;
  cursor: pointer;
  overflow: hidden;
  transition: transform .18s ease, box-shadow .18s ease, filter .18s ease;
  box-shadow: 0 6px 18px rgba(0, 0, 0, .25);
  animation: gate-fade .5s ease .16s backwards;
}
.gate-login-btn::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(105deg, transparent 30%, rgba(255, 255, 255, .55) 50%, transparent 70%);
  transform: translateX(-120%);
  transition: transform .6s ease;
}
.gate-login-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 10px 26px rgba(0, 0, 0, .34);
  filter: brightness(1.03);
}
.gate-login-btn:hover:not(:disabled)::before { transform: translateX(120%); }
.gate-login-btn:active:not(:disabled) {
  transform: translateY(0) scale(.98);
  box-shadow: 0 4px 12px rgba(0, 0, 0, .28);
}
.gate-login-btn:focus-visible {
  outline: 3px solid #ddab53;
  outline-offset: 3px;
}
.gate-login-btn:disabled { opacity: .75; cursor: wait; }
.gate-feishu-icon { color: #176852; flex-shrink: 0; }
.gate-btn-spinner {
  width: 15px;
  height: 15px;
  border: 2px solid rgba(18, 63, 56, .25);
  border-top-color: #123f38;
  border-radius: 50%;
  animation: gate-spin .8s linear infinite;
}

.gate-pending {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  padding: 12px 16px;
  color: #b6cbc0;
  font-size: 13px;
  border: 1px dashed rgba(243, 242, 223, .25);
  border-radius: 10px;
  animation: gate-fade .5s ease .16s backwards;
}
.gate-spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(243, 242, 223, .3);
  border-top-color: #f3f2df;
  border-radius: 50%;
  animation: gate-spin .8s linear infinite;
}
@keyframes gate-spin { to { transform: rotate(360deg); } }

.gate-error {
  margin: 14px 0 0;
  color: #f0b48f;
  font-size: 12px;
  text-align: center;
  line-height: 1.6;
}

.gate-foot {
  margin-top: 22px;
  display: flex;
  align-items: center;
  gap: 7px;
  color: #6f8f80;
  font-size: 11px;
  letter-spacing: .4px;
}
.gate-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #a9742a;
}

@keyframes gate-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes gate-pop {
  from { opacity: 0; transform: translateY(14px) scale(.97); }
  to { opacity: 1; transform: none; }
}
@keyframes gate-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
}

@media (max-width: 680px) {
  .gate-card { width: 100%; padding: 30px 22px 24px; }
  .gate-title { font-size: 17px; letter-spacing: 1px; }
  .gate-art { width: 82px; height: 82px; }
}

@media (prefers-reduced-motion: reduce) {
  .login-gate,
  .gate-card,
  .gate-art,
  .gate-notice,
  .gate-login-btn,
  .gate-pending {
    animation: none !important;
  }
  .gate-login-btn { transition: none; }
}
</style>
