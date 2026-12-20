/**
 * 登录态管理单例 —— 原生版和 Vue 版共用
 *
 * 职责：环境检测 → 拿 token → 调 whoami → 暴露 user 状态 → 登录/登出
 *
 * 原生版用：import { authClient } from './shared/auth-client.js';
 * Vue 版用：import { authClient } from '@shared/auth-client.js';
 */

// ============ 环境检测 ============
const _host = typeof window !== 'undefined' ? window.location.hostname : '127.0.0.1';
const _port = typeof window !== 'undefined' ? window.location.port : '8136';

/**
 * 线上后端独立域（内网 HTTPS）——后端部署平台确定后，只需改这一个常量并重新构建发布双站。
 * 例：const PROD_API_BASE = '';
 *
 * 约束：
 * - Goofy 页面是 HTTPS，浏览器会拦截 HTTPS 页面里的 http:// 请求（mixed content），故必须是 https:// 地址；
 * - 留空 '' 时，Goofy 线上保持同域 /api 请求，纯静态托管下该请求 404 → 静默降级显示「登录暂未开放」（即当前行为）；
 * - 后端 CORS_ORIGINS 白名单必须包含 Goofy 域名（config.py 已预置）。
 */
const PROD_API_BASE = '';

/**
 * API_BASE 自动检测：
 * - URL ?api=xxx → 手动覆盖（最高优先级，本地调试 Goofy 版本必备）
 * - 本地开发（127.0.0.1 / localhost / lvh.me 调试域名）→ http://127.0.0.1:8000
 * - Goofy 预览域名（*.preview.example.invalid）→ PROD_API_BASE 后端独立域（未配置则回退同域 /api）
 * - 线上自定义域名 → 同域 /api
 */
function _detectBaseURL() {
  // 1️⃣ URL query 手动覆盖（最高优先级，本地调试 Goofy 版本用 ?api=http://127.0.0.1:8000）
  const params = new URLSearchParams(window.location.search);
  const override = params.get('api');
  if (override) return override.replace(/\/$/, '');

  // 2️⃣ 本地开发环境
  // lvh.me / *.lvh.me 均解析到 127.0.0.1，是 Aily 域名白名单内的本地调试域名，同样按本地环境处理
  if (_host === '127.0.0.1' || _host === 'localhost' || _host === 'lvh.me' || _host.endsWith('.lvh.me')) {
    return 'http://127.0.0.1:8000';
  }

  // 3️⃣ Goofy 预览域名：后端独立域就绪后显式指向；常量留空时返回 '' 等同同域 /api（静默降级）
  if (_host.endsWith('.preview.example.invalid')) {
    return PROD_API_BASE.replace(/\/$/, '');
  }

  // 4️⃣ 其他线上自定义域名：走同域 /api（同域反代部署形态）
  return '';
}

const API_BASE = _detectBaseURL();
const LS_TOKEN_KEY = 'zzb_token';

// ============ 状态（用简单事件驱动，兼容原生版和 Vue）============
const _state = {
  user: null,       // { name, email, team, zone, role } 或 null
  loading: false,   // whoami 调用中
  error: null,      // 最后一次错误信息
  listeners: [],    // 状态变化回调
  // 后端开放的登录方式：仅飞书 OAuth；后端不通 / 纯静态托管时保持 false，视图显示「登录暂未开放」
  providers: { lark: false },
  providersStatus: 'idle', // idle | loading | ready | error
  providersError: null,
};

function _notify() {
  _state.listeners.forEach(fn => fn({ ..._state }));
}

export function subscribe(fn) {
  _state.listeners.push(fn);
  return () => { _state.listeners = _state.listeners.filter(f => f !== fn); };
}

function _setUser(user) {
  _state.user = user;
  _state.loading = false;
  _notify();
}

function _setLoading(v) {
  _state.loading = v;
  _notify();
}

function _setError(err) {
  _state.error = err;
  _notify();
}

// ============ Token 存取 ============
function _getToken() {
  return localStorage.getItem(LS_TOKEN_KEY);
}

function _setToken(t) {
  if (t) localStorage.setItem(LS_TOKEN_KEY, t);
  else localStorage.removeItem(LS_TOKEN_KEY);
}

// ============ API 调用（带超时 + 冷连接重试）============
// 线上 FaaS 内网域名在闲置后首个连接可能在建连层挂起（实测会干等到 TCP 超时），
// 裸 fetch 无超时无重试会把这种瞬时抖动放大成几十秒卡顿。统一在此收口：
// - 每次请求带 AbortController 超时，避免浏览器按系统级 TCP 超时无限干等；
// - 仅在「拿不到任何 HTTP 响应」（网络错误 / 建连挂起 / Abort 超时）时退避重试；
// - 一旦收到响应（含 4xx/5xx）说明连接已通，绝不重试（401 等状态交业务处理）。
const FETCH_TIMEOUT_MS = 8000;
const FETCH_MAX_RETRIES = 2;

function _sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 带超时与冷连接重试的 fetch（双站共享）。
 * 收到任何 HTTP 响应立即返回；仅 fetch reject（断网 / 建连挂起 / 超时）才退避重试。
 */
export async function fetchWithRetry(url, options = {}, {
  timeoutMs = FETCH_TIMEOUT_MS,
  maxRetries = FETCH_MAX_RETRIES,
  readResponse = response => response,
} = {}) {
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const onAbort = () => controller.abort();
    let receivedResponse = false;
    try {
      // 调用方自带 signal 时透传其取消意图，否则用本函数的超时 controller
      options.signal?.addEventListener?.('abort', onAbort, { once: true });
      if (options.signal?.aborted) controller.abort();
      const response = await fetch(url, { ...options, signal: controller.signal });
      receivedResponse = true;
      return await readResponse(response);
    } catch (err) {
      lastError = err;
      if (receivedResponse || options.signal?.aborted) throw err;
      if (attempt < maxRetries) {
        await _sleep(300 * (2 ** attempt)); // 300ms → 600ms 退避
      }
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener?.('abort', onAbort);
    }
  }
  throw lastError;
}

/**
 * 预热到后端的连接：登录闸门加载 / 点击登录瞬间调用，把冷连接提前打通，
 * 让后续跳转与数据请求命中热连接。任何失败都静默，业务请求仍有 fetchWithRetry 兜底。
 */
export async function prewarmConnection(timeoutMs = 4000) {
  if (!API_BASE) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    await fetch(`${API_BASE}/api/health`, { signal: controller.signal });
  } catch (_) {
    // 预热失败不阻断主流程
  } finally {
    clearTimeout(timer);
  }
}

async function _fetchAPI(path, options = {}, retryOptions = {}) {
  const url = `${API_BASE}${path}`;
  const headers = { ...(options.headers || {}) };
  const token = _getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  return fetchWithRetry(url, { ...options, headers }, {
    ...retryOptions,
    // 保持超时覆盖响应体读取，避免已收到响应头但 JSON 挂起时无限等待。
    readResponse: async resp => ({ status: resp.status, data: resp.ok ? await resp.json() : null }),
  });
}

let _providersPromise = null;

// ============ 对外 API ============

export const authClient = {
  /** API 基础地址（已检测） */
  get baseURL() { return API_BASE; },

  /** 当前 token（localStorage） */
  get token() { return _getToken(); },

  /** 当前用户信息 */
  get user() { return _state.user; },

  /** 是否正在验证 */
  get loading() { return _state.loading; },

  /** 后端开放的登录方式 { lark } */
  get providers() { return _state.providers; },
  get providersStatus() { return _state.providersStatus; },
  get providersError() { return _state.providersError; },
  get error() { return _state.error; },

  /**
   * 启动入口：从 URL ?token=xxx 落地 token → 调 whoami 验证 → 设 user
   * 原生版：DOMContentLoaded 后 await authClient.init()
   * Vue 版：main.js 里 await authClient.init()
   */
  async init() {
    // 0. 预热后端连接 + 探测飞书登录是否启用，均失败静默，不阻断启动
    prewarmConnection();
    this.refreshProviders();

    // 1. URL query 带 token（登录回调）→ 落地 localStorage
    const params = new URLSearchParams(window.location.search);
    const tokenFromUrl = params.get('token');
    if (tokenFromUrl) {
      _setToken(tokenFromUrl);
      // 清 URL query（保持干净）
      const cleanUrl = window.location.pathname + window.location.hash;
      window.history.replaceState({}, '', cleanUrl);
    }

    // 2. 无 token → 保持 user=null
    if (!_getToken()) {
      _setUser(null);
      return null;
    }

    // 3. 有 token → 调 whoami 验证
    _setLoading(true);
    try {
      const { status, data } = await _fetchAPI('/api/whoami');
      if (status === 200 && data?.user) {
        _setUser(data.user);
        return data.user;
      } else {
        // token 无效或过期
        _setToken(null);
        _setUser(null);
        _setError(data?.detail || `HTTP ${status}`);
        return null;
      }
    } catch (e) {
      // 后端不通（开发常见）→ 清 loading 但保留 token
      _state.loading = false;
      _setError('后端服务未启动');
      _notify();
      return null;
    }
  },

  /**
   * 飞书登录：跳后端 /api/auth/lark/login，后端 302 到飞书授权页
   * （扫码 / 账号密码由飞书侧承载，App Secret 只在后端，绝不进前端）
   * 回跳带当前页面路径，登录成功后由 init() 落地 ?token= 并回到原页
   */
  larkLogin() {
    const redirect = encodeURIComponent(window.location.pathname + window.location.hash);
    // origin 供后端回调时跨端口回跳（后端会过 CORS 白名单校验，防开放重定向）
    const origin = encodeURIComponent(window.location.origin);
    const navigate = () => {
      window.location.href = `${API_BASE}/api/auth/lark/login?redirect=${redirect}&origin=${origin}`;
    };
    // 整页跳转无法靠 fetch 重试兜底：先做一次有上限（4s）的连接预热，命中热连接则 302 秒回；
    // 预热无论成败都放行跳转，绝不卡死登录。纯静态托管（API_BASE 为空）时直接跳转。
    if (!API_BASE) { navigate(); return; }
    prewarmConnection().finally(navigate);
  },

  /**
   * 探测后端飞书登录是否启用，更新 _state.providers 并通知视图重渲染
   * 后端不通 / 返回非 JSON → 明确结束等待并通知视图，允许用户重新连接。
   */
  refreshProviders() {
    if (_providersPromise) return _providersPromise;
    _state.providersStatus = 'loading';
    _state.providersError = null;
    _notify();
    _providersPromise = (async () => {
      try {
        const { status, data } = await _fetchAPI('/api/auth/providers', {}, { timeoutMs: 4000, maxRetries: 1 });
        if (status !== 200 || typeof data?.providers?.lark !== 'boolean') {
          throw new Error('Invalid login provider response');
        }
        _state.providers = { ..._state.providers, ...data.providers };
        _state.providersStatus = 'ready';
      } catch (e) {
        _state.providersStatus = 'error';
        _state.providersError = '无法连接登录服务，请确认飞连 VPN 已连接后重试';
      } finally {
        _providersPromise = null;
        _notify();
      }
      return _state.providers;
    })();
    return _providersPromise;
  },

  /** 登出：清 token + 重置 user */
  logout() {
    _setToken(null);
    _setUser(null);
    _setError(null);
  },

  /** 状态订阅（原生版 DOM 渲染用） */
  subscribe,
};

// 自动初始化（如果是原生版直接 script import，DOMContentLoaded 后执行）
// Vue 版 main.js 会显式调 init()，所以这里用 lazy 模式
if (typeof window !== 'undefined') {
  // 原生版场景：script type="module" 直接 import，等 DOM ready 后自动 init
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { authClient.init(); }, { once: true });
  } else {
    authClient.init();
  }
}
