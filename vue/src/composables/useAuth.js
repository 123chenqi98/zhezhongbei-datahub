/**
 * Vue composable：把 authClient 状态桥接到 Vue 响应式系统
 *
 * 用法：
 *   const { user, loading, error, logout } = useAuth();
 */
import { ref, onMounted } from 'vue';
import { authClient } from '@shared/auth-client.js';
import { resetData } from '@shared/data-store.js';

export function useAuth() {
  const user = ref(authClient.user);
  const loading = ref(authClient.loading);
  const error = ref(authClient.error);
  const providers = ref(authClient.providers);

  // 订阅 authClient 状态变化 → 同步到 ref
  let unsub = null;
  onMounted(() => {
    unsub = authClient.subscribe(state => {
      user.value = state.user;
      loading.value = state.loading;
      error.value = state.error;
      providers.value = state.providers;
    });
  });

  return {
    user,
    loading,
    error,
    providers,
    init: () => authClient.init(),
    larkLogin: () => authClient.larkLogin(),
    // 登出：清 token → 清空内存业务数据 → 整页刷新回登录闸门
    logout: () => {
      authClient.logout();
      resetData();
      window.location.reload();
    },
    get baseURL() { return authClient.baseURL; },
  };
}
