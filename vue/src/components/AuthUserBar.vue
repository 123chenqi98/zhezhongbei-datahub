<!--
  侧边栏底部用户栏 —— Vue 版（硬门槛改造后 App 内理论上恒为登录态，未登录态仅兜底）
  头像三级策略：本地 AVATAR_MAP（91 人实拍）→ 飞书 avatar_url（JWT claim）→ 首字兜底
  视觉对齐墨绿侧栏（--side:#123f38）：奶油色姓名 + 半透明 chip，杜绝深字压深底
-->
<script setup>
import { computed, ref } from 'vue';
import { useAuth } from '../composables/useAuth.js';
import { DB } from '@shared/data-store.js';

const { user, loading, error, providers, larkLogin, logout } = useAuth();

// 图片加载失败时回退首字（飞书 URL 失效 / 本地文件缺失）
const imgBroken = ref(false);

const avatarSrc = computed(() => {
  if (!user.value || imgBroken.value) return '';
  const name = user.value.name;
  const local = DB.org?.AVATAR_MAP?.[name];
  if (local) return `/assets/avatars/${local}`;
  return user.value.avatar || '';
});

const teamLabel = computed(() => {
  const map = {
    biz: '业务线',
    ops: '运营',
    sales: '销支',
    mkt: '市场',
    coop: '协同',
    admin: '管理员',
    viewer: '访客',
  };
  const t = user.value?.team;
  return t ? (map[t] || t) : '';
});
</script>

<template>
  <div class="auth-user-bar">
    <!-- Loading 态 -->
    <template v-if="loading">
      <div class="auth-state">
        <span class="auth-spinner"></span>
        <span>验证登录…</span>
      </div>
    </template>

    <!-- 未登录兜底：正常流程下登录闸门已拦截，不会进到这里 -->
    <template v-else-if="!user">
      <div class="auth-state auth-logged-out">
        <button v-if="providers?.lark" class="auth-login-btn" type="button" @click="larkLogin">
          飞书登录
        </button>
        <span v-else class="auth-hint">登录暂未开放</span>
        <div v-if="error" class="auth-error" :title="error">⚠️ 后端未启动</div>
      </div>
    </template>

    <!-- 已登录态 -->
    <template v-else>
      <div class="auth-logged-in">
        <div class="auth-avatar" :title="user.name">
          <img v-if="avatarSrc" :src="avatarSrc" :alt="user.name" @error="imgBroken = true" />
          <span v-else>{{ user.name?.[0] || '?' }}</span>
        </div>
        <div class="auth-info">
          <div class="auth-name">{{ user.name }}</div>
          <div class="auth-meta">
            <span v-if="teamLabel" class="auth-team" :data-team="user.team">{{ teamLabel }}</span>
            <span v-if="user.zone" class="auth-zone" :title="user.zone">{{ user.zone }}</span>
          </div>
        </div>
        <button class="auth-logout-btn" type="button" @click="logout" title="退出登录">
          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
            <path fill="currentColor" d="M10 3h4a1 1 0 0 1 1 1v17a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-2h2v1h2V5h-2v1H9V4a1 1 0 0 1 1-1Zm-2.7 5.3-1.4-1.4L2 10.8a1 1 0 0 0 0 1.4l3.9 3.9 1.4-1.4L4.8 12H11v-2H4.8l2.5-1.7Z"/>
          </svg>
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.auth-user-bar {
  border-top: 1px solid rgba(243, 242, 223, .12);
  padding: 14px 10px 10px;
  font-size: 13px;
}
.auth-state {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #89ac9a;
}
.auth-logged-out {
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
}
.auth-login-btn {
  width: 100%;
  padding: 8px 12px;
  background: rgba(243, 242, 223, .92);
  color: #123f38;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
}
.auth-login-btn:hover { background: #f3f2df; }
.auth-hint {
  width: 100%;
  text-align: center;
  color: #6f8f80;
  font-size: 12px;
  padding: 4px 0;
}
.auth-error {
  font-size: 11px;
  color: #f0b48f;
  text-align: center;
}
.auth-spinner {
  display: inline-block;
  width: 12px; height: 12px;
  border: 2px solid rgba(243, 242, 223, .25);
  border-top-color: #f3f2df;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* 已登录态 —— 墨绿侧栏适配 */
.auth-logged-in {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px;
  border-radius: 12px;
  background: rgba(243, 242, 223, .06);
  border: 1px solid rgba(243, 242, 223, .08);
  transition: background .2s ease;
}
.auth-logged-in:hover {
  background: rgba(243, 242, 223, .1);
}
.auth-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  overflow: hidden;
  background: linear-gradient(135deg, #28654d, #176852);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 600;
  color: #f3f2df;
  flex-shrink: 0;
  border: 1.5px solid rgba(243, 242, 223, .35);
  box-shadow: 0 2px 8px rgba(0, 0, 0, .25);
}
.auth-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.auth-info {
  flex: 1;
  min-width: 0;
}
.auth-name {
  font-size: 13.5px;
  font-weight: 600;
  color: #f3f2df;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  letter-spacing: .3px;
}
.auth-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 4px;
}
.auth-team {
  padding: 1.5px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 500;
  letter-spacing: .5px;
  background: rgba(169, 116, 42, .22);
  color: #e8c98f;
  border: 1px solid rgba(169, 116, 42, .35);
  white-space: nowrap;
}
.auth-team[data-team="ops"]   { background: rgba(46, 144, 224, .18); color: #9ecdf5; border-color: rgba(46, 144, 224, .3); }
.auth-team[data-team="coop"]  { background: rgba(150, 130, 220, .18); color: #c3b6f0; border-color: rgba(150, 130, 220, .3); }
.auth-team[data-team="mkt"]   { background: rgba(224, 130, 90, .18); color: #f0b48f; border-color: rgba(224, 130, 90, .3); }
.auth-team[data-team="admin"] { background: rgba(243, 242, 223, .16); color: #f3f2df; border-color: rgba(243, 242, 223, .3); }
.auth-zone {
  font-size: 10.5px;
  color: #89ac9a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1 1 auto;
  min-width: 0;
}
.auth-logout-btn {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  border-radius: 8px;
  color: #89ac9a;
  cursor: pointer;
  transition: background .2s ease, color .2s ease;
}
.auth-logout-btn:hover {
  background: rgba(243, 242, 223, .12);
  color: #f3f2df;
}
</style>
