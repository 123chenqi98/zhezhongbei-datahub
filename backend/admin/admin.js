/* ==========================================================================
   浙中北数据中心 · 运营分析后台（原生 JS，零外部依赖）
   ========================================================================== */
(() => {
  'use strict';

  const TOKEN_KEY = 'zzb_admin_token';
  const PRESETS = [
    { id: 'today', label: '今天' },
    { id: '7d', label: '近7天' },
    { id: '14d', label: '近14天' },
    { id: '30d', label: '近30天' },
  ];
  const TAB_META = {
    overview: { title: '运营总览', sub: '模块、看板、按钮与用户的真实使用情况' },
    traffic: { title: '流量与页面', sub: 'PV / UV、时段热力与页面停留' },
    modules: { title: '模块与看板', sub: '模块渗透率、看板打开率与下钻路径' },
    actions: { title: '按钮与路径', sub: '哪些按钮真正被点击，转化卡在哪一步' },
    audience: { title: '用户画像', sub: '角色、部门、片区与个人活跃度' },
    live: { title: '实时动态', sub: '最近发生的访问、点击与看板打开' },
    settings: { title: '数据接入', sub: '事件仓库、埋点状态与访问控制' },
  };
  const NAV_ITEMS = [
    { id: 'overview', label: '运营总览', icon: 'overview' },
    { id: 'traffic', label: '流量与页面', icon: 'traffic' },
    { id: 'modules', label: '模块与看板', icon: 'modules' },
    { id: 'actions', label: '按钮与路径', icon: 'actions' },
    { id: 'audience', label: '用户画像', icon: 'audience' },
    { id: 'live', label: '实时动态', icon: 'live' },
    { id: 'settings', label: '数据接入', icon: 'settings' },
  ];
  const ROLE_OPTIONS = [
    { id: 'admin', label: '管理员' },
    { id: 'cm', label: '客户经理' },
    { id: 'bdm', label: 'BDM' },
    { id: 'viewer', label: '访客' },
  ];
  const TEAM_OPTIONS = [
    { id: 'biz', label: '业务' },
    { id: 'coop', label: '合作' },
    { id: 'ops', label: '运营' },
    { id: 'sales', label: '销售' },
    { id: 'mkt', label: '市场' },
  ];
  const FUNCTION_OPTIONS = [
    { id: '管理员', label: '管理员' },
    { id: '销支', label: '销支' },
    { id: '运营', label: '运营' },
    { id: '市场', label: '市场' },
    { id: '专项&协同', label: '专项&协同' },
    { id: '业务线', label: '业务线' },
    { id: 'POC专项', label: 'POC专项' },
    { id: '访客', label: '访客' },
    { id: '未登记', label: '未登记' },
  ];
  const MODULE_FALLBACK = [
    { id: 'dashboard', name: '经营数据' },
    { id: 'ops', name: '运营协同' },
    { id: 'process', name: '过程管理' },
    { id: 'performance', name: '绩效管理' },
    { id: 'honor', name: '荣誉激励' },
    { id: 'customer', name: '客开作业' },
    { id: 'compliance', name: '合规预警' },
    { id: 'home', name: '浙中北概览' },
  ];
  const PALETTE_COLORS = ['#176852', '#3d7ea6', '#e8a33f', '#6fae92', '#cf6b58', '#8b6b4a', '#74558f', '#9aa84a'];
  const EVENT_FIELDS = ['id', 'ts', 'day', 'type', 'user_email', 'user_name', 'role', 'team', 'zone', 'route', 'module', 'page_title', 'target', 'target_type', 'action', 'session', 'device', 'referrer', 'duration_ms', 'demo', 'meta'];
  const KPI_COLORS = {
    pv: '#176852', uv: '#3d7ea6', sessions: '#6fae92', avg_pv_per_user: '#b28339',
    avg_duration: '#8b6b4a', module_penetration: '#d08a3e', board_open_rate: '#2f8a6d', button_ctr: '#cf6b58',
  };

  const state = {
    user: null,
    status: null,
    data: null,
    tab: 'overview',
    preset: '7d',
    start: '',
    end: '',
    filters: { role: '', team: '', module: '', zone: '', function: '' },
    loading: true,
    error: '',
    reqId: 0,
    autoRefresh: true,
    timer: null,
    sort: {},
    tableSearch: {},
    tablePage: {},
    liveFilter: 'all',
    customOpen: false,
    series: { pv: true, uv: true, sessions: false },
    paletteOpen: false,
    paletteQuery: '',
    lastLoaded: 0,
  };
  const TABLE_CONFIGS = {};
  let toastTimer = null;
  let filterTimer = null;

  /* ============================== 图标 ============================== */
  const ICONS = {
    overview: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    traffic: '<path d="M3 12h4l2.5-7 4 14 2.5-7H21"/>',
    modules: '<path d="m12 3 8 4.5-8 4.5-8-4.5L12 3Z"/><path d="m4 12 8 4.5 8-4.5"/><path d="m4 16.5 8 4.5 8-4.5"/>',
    actions: '<path d="m5 3 14 8-6 1.5L10 19 5 3Z"/>',
    audience: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    live: '<circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49"/><path d="M7.76 16.24a6 6 0 0 1 0-8.49"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M4.93 19.07a10 10 0 0 1 0-14.14"/>',
    settings: '<path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M1 14h6"/><path d="M9 8h6"/><path d="M17 16h6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
    download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4"/><path d="M16 2v4"/><path d="M3 9h18"/>',
    external: '<path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
    alert: '<path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/>',
    check: '<path d="m20 6-11 11-5-5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    board: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>',
    cursor: '<path d="m4 4 7 17 2.5-7 7-2.5L4 4Z"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    arrowUp: '<path d="m6 15 6-6 6 6"/>',
    arrowDown: '<path d="m6 9 6 6 6-6"/>',
    back: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 1.66 3.58 3 8 3s8-1.34 8-3V5"/><path d="M4 12v7c0 1.66 3.58 3 8 3s8-1.34 8-3v-7"/>',
    spark: '<path d="M12 3v4"/><path d="M12 17v4"/><path d="m5.6 5.6 2.8 2.8"/><path d="m15.6 15.6 2.8 2.8"/><path d="M3 12h4"/><path d="M17 12h4"/><path d="m5.6 18.4 2.8-2.8"/><path d="m15.6 8.4 2.8-2.8"/>',
    chat: '<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v8Z"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4-2v-4L3 5Z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.07 0l2-2a5 5 0 0 0-7.07-7.07l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.07 0l-2 2a5 5 0 0 0 7.07 7.07l1.1-1.1"/>',
    play: '<path d="m8 5 12 7-12 7V5Z"/>',
    pause: '<path d="M8 5v14"/><path d="M16 5v14"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    beaker: '<path d="M9 3h6"/><path d="M10 3v6L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 9V3"/><path d="M7 15h10"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
    terminal: '<path d="m4 17 6-6-6-6"/><path d="M12 19h8"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    sort: '<path d="m8 9 4-4 4 4"/><path d="m16 15-4 4-4-4"/>',
    dot: '<circle cx="12" cy="12" r="3"/>',
  };

  function icon(name, className = '') {
    return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  }

  /* ============================== 工具函数 ============================== */
  const nf = new Intl.NumberFormat('zh-CN');

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[ch]));
  }

  function fmtInt(value) {
    return nf.format(Math.round(Number(value) || 0));
  }

  function fmtPct(value, digits = 1) {
    return `${(Number(value) || 0).toFixed(digits)}%`;
  }

  function fmtFloat(value, digits = 1) {
    return (Number(value) || 0).toFixed(digits);
  }

  function fmtDuration(ms) {
    const value = Number(ms) || 0;
    if (!value) return '—';
    const seconds = Math.round(value / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    if (minutes < 60) return rest ? `${minutes}m ${rest}s` : `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const minuteRest = minutes % 60;
    return minuteRest ? `${hours}h ${minuteRest}m` : `${hours}h`;
  }

  function formatValue(value, format) {
    const number = Number(value) || 0;
    if (format === 'pct') return number.toFixed(1);
    if (format === 'float') return number.toFixed(1);
    if (format === 'duration') return fmtDuration(number);
    return fmtInt(number);
  }

  function localISO(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function todayISO() {
    return localISO(new Date());
  }

  function rangeFor(preset) {
    const end = new Date();
    end.setHours(0, 0, 0, 0);
    const start = new Date(end);
    if (preset === 'today') {
      // 当天
    } else if (preset === '14d') {
      start.setDate(start.getDate() - 13);
    } else if (preset === '30d') {
      start.setDate(start.getDate() - 29);
    } else {
      start.setDate(start.getDate() - 6);
    }
    return { start: localISO(start), end: localISO(end) };
  }

  function timeHM(ts) {
    const date = new Date(Number(ts));
    if (Number.isNaN(date.getTime())) return '—';
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }

  function relativeTime(ts) {
    const value = Number(ts);
    if (!value) return '—';
    const diff = Date.now() - value;
    if (diff < 60 * 1000) return '刚刚';
    if (diff < 3600 * 1000) return `${Math.floor(diff / 60000)} 分钟前`;
    if (diff < 86400 * 1000) return `${Math.floor(diff / 3600000)} 小时前`;
    return `${Math.floor(diff / 86400000)} 天前`;
  }

  function roleChip(role, name) {
    const cls = { admin: 'amber', cm: 'blue', bdm: 'green', viewer: 'plain' }[role] || 'plain';
    return `<span class="chip ${cls}">${esc(name || role || '未知')}</span>`;
  }

  function avatarUrl(file) {
    if (!file) return '';
    return `${portalUrl().replace(/\/$/, '')}/assets/avatars/${encodeURIComponent(file)}`;
  }

  function avatar(name, extra = '', url = '') {
    const text = String(name || '?').trim();
    const char = text ? text.slice(0, 1) : '?';
    let sum = 0;
    for (let index = 0; index < text.length; index += 1) sum += text.charCodeAt(index);
    const color = PALETTE_COLORS[sum % PALETTE_COLORS.length];
    const image = url ? `<img src="${esc(url)}" alt="" loading="lazy" onerror="this.remove()">` : '';
    return `<span class="avatar ${extra}" style="background:${color}">${image}<span class="avatar-initial">${esc(char)}</span></span>`;
  }

  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function toast(message, type = 'ok', duration = 2200) {
    const element = document.querySelector('#toast');
    if (!element) return;
    element.textContent = message;
    element.className = `toast ${type === 'err' ? 'err' : ''}`;
    element.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { element.hidden = true; }, duration);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast('已复制到剪贴板');
    } catch (error) {
      toast('复制失败，请手动选择', 'err');
    }
  }

  /* ============================== API ============================== */
  class ApiError extends Error {
    constructor(status, message) {
      super(message);
      this.status = status;
    }
  }

  function token() {
    return localStorage.getItem(TOKEN_KEY) || '';
  }

  // FaaS 冷启动 / 全量发布滚动期，首个建连可能挂起直到 TCP 超时；裸 fetch 会把这种
  // 瞬时抖动放大成几十秒「正在读取站点数据…」白屏。策略与门户 shared/auth-client.js 对齐：
  // 8s AbortController 超时 + 2 次退避重试，仅在拿不到任何 HTTP 响应时重试，最坏约 25s 收口。
  const FETCH_TIMEOUT_MS = 8000;
  const FETCH_MAX_RETRIES = 2;

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function fetchWithRetry(url, options = {}) {
    let lastError;
    for (let attempt = 0; attempt <= FETCH_MAX_RETRIES; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
      let receivedResponse = false;
      try {
        const response = await fetch(url, { ...options, signal: controller.signal });
        receivedResponse = true;
        return response;
      } catch (error) {
        lastError = error;
        if (receivedResponse) throw error;
        if (attempt < FETCH_MAX_RETRIES) await sleep(300 * (2 ** attempt)); // 300ms → 600ms
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastError;
  }

  async function api(path, options = {}) {
    const headers = { ...(options.headers || {}), Authorization: `Bearer ${token()}` };
    if (options.body) headers['Content-Type'] = 'application/json';
    let response;
    try {
      response = await fetchWithRetry(path, { ...options, headers });
    } catch (error) {
      // 建连挂起 / 超时 / 断网，重试耗尽后给出可理解的中文提示，而非 AbortError 原文
      throw new ApiError(0, '连接后端超时或网络中断，已自动重试仍失败，请确认飞连 VPN 后刷新重试');
    }
    let payload = null;
    try { payload = await response.json(); } catch (error) { payload = null; }
    if (response.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      state.user = null;
      renderLogin('登录态已过期，请重新使用飞书登录');
      throw new ApiError(401, '未登录');
    }
    if (!response.ok) {
      throw new ApiError(response.status, (payload && payload.detail) || `请求失败（HTTP ${response.status}）`);
    }
    return payload;
  }

  /* ============================== 启动 ============================== */
  async function boot() {
    initGlobalEvents();
    initTooltip();
    parseInitialState();

    const url = new URL(window.location.href);
    const urlToken = url.searchParams.get('token');
    if (urlToken) {
      localStorage.setItem(TOKEN_KEY, urlToken);
      url.searchParams.delete('token');
      window.history.replaceState({}, '', url.pathname + (url.search ? url.search : '') + url.hash);
    }

    if (!token()) {
      renderLogin();
      return;
    }

    try {
      const who = await api('/api/whoami');
      state.user = who.user;
      if (!state.user || !state.user.analytics_admin) {
        renderDenied();
        return;
      }
      const status = await api('/api/admin/status');
      state.status = status.data;
      await loadOverview({ initial: true });
      renderShell();
      startAuto();
    } catch (error) {
      if (error.status === 401) return;
      if (error.status === 403) {
        renderDenied();
        return;
      }
      renderLogin(error.message || '无法连接分析服务');
    }
  }

  function parseInitialState() {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab');
    if (tab && TAB_META[tab]) state.tab = tab;

    const preset = params.get('preset');
    if (preset && PRESETS.some((item) => item.id === preset)) {
      state.preset = preset;
      const range = rangeFor(preset);
      state.start = range.start;
      state.end = range.end;
    } else {
      const start = params.get('start');
      const end = params.get('end');
      if (start && end) {
        state.preset = 'custom';
        state.start = start;
        state.end = end;
      } else {
        const range = rangeFor('7d');
        state.start = range.start;
        state.end = range.end;
      }
    }
    ['role', 'team', 'module', 'zone', 'function'].forEach((key) => {
      const value = params.get(key);
      if (value) state.filters[key] = value;
    });
  }

  /* ============================== 数据加载 ============================== */
  async function loadOverview({ initial = false, silent = false } = {}) {
    const requestId = ++state.reqId;
    state.loading = true;
    state.error = '';
    if (!silent && state.data) {
      const view = document.querySelector('#view');
      if (view) view.classList.add('loading');
    } else {
      renderCurrent();
    }

    const params = new URLSearchParams({ start: state.start, end: state.end });
    Object.entries(state.filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });

    try {
      const data = await api(`/api/admin/overview?${params.toString()}`);
      if (requestId !== state.reqId) return;
      state.data = data;
      state.loading = false;
      state.lastLoaded = Date.now();
      updateUrl();
      renderCurrent();
      if (!initial) toast(silent ? '数据已刷新' : '已加载最新数据');
    } catch (error) {
      if (requestId !== state.reqId) return;
      state.loading = false;
      state.error = error.message || '数据加载失败';
      renderCurrent();
      if (!initial) toast(state.error, 'err');
    }
  }

  function updateUrl() {
    const params = new URLSearchParams();
    params.set('tab', state.tab);
    if (state.preset === 'custom') {
      params.set('start', state.start);
      params.set('end', state.end);
    } else {
      params.set('preset', state.preset);
    }
    Object.entries(state.filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    const next = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState({}, '', next);
  }

  /* ============================== 登录 / 无权限 ============================== */
  function renderLogin(message) {
    document.title = '登录 · 运营分析后台';
    const app = document.querySelector('#app');
    if (!app) return;
    app.innerHTML = `
      <div class="login">
        <section class="login-left">
          <div class="login-brand">
            <div class="login-mark">浙</div>
            <div><h1>浙中北 · 数据中心</h1><small>REGIONAL DATA HUB</small></div>
          </div>
          <div class="login-hero">
            <div class="login-eyebrow">Operations Analytics</div>
            <h2>让每一次访问<br>都留下可行动的线索</h2>
            <p>模块渗透、看板打开、按钮点击、角色与部门分布——用一套后台看清门户的真实使用情况，而不是凭感觉迭代。</p>
            <div class="login-points">
              <div class="login-point"><i></i><div><b>模块与看板</b><span>谁在看、看到哪一层、在哪一步离开</span></div></div>
              <div class="login-point"><i></i><div><b>角色与部门</b><span>客户经理、运营、管理员的使用差异</span></div></div>
              <div class="login-point"><i></i><div><b>实时与趋势</b><span>今天发生了什么，最近七天怎么变</span></div></div>
            </div>
          </div>
          <div class="login-foot">浙中北区域数据中心 · 内部运营分析后台</div>
        </section>
        <section class="login-right">
          <div class="login-card">
            <div class="eyebrow">Admin Console</div>
            <h2>运营分析后台</h2>
            <p>使用飞书账号登录。仅 ANALYTICS_ADMIN_EMAILS 白名单成员可查看全站行为数据。</p>
            ${message ? `<div class="login-error">${esc(message)}</div>` : ''}
            <button class="login-btn" type="button" data-action="login">
              ${icon('shield')} 使用飞书登录
            </button>
            <div class="login-note"><b>权限说明</b><span>仅 ANALYTICS_ADMIN_EMAILS 白名单内的账号可访问；未授权账号会看到无权限提示。</span></div>
            <div class="login-meta"><span>浙中北数据中心</span><span>v0.1 · internal</span></div>
          </div>
        </section>
      </div>`;
  }

  function renderDenied() {
    document.title = '无权限 · 运营分析后台';
    const app = document.querySelector('#app');
    if (!app) return;
    const user = state.user || {};
    app.innerHTML = `
      <div class="denied">
        <div class="denied-card">
          <div class="denied-icon">${icon('shield')}</div>
          <h2>当前账号暂无分析后台权限</h2>
          <p>运营分析后台只对白名单成员开放。你的登录是正常的，只是还没有被加入 ANALYTICS_ADMIN_EMAILS。</p>
          <div class="denied-user">
            <span>当前账号</span>
            <b>${esc(user.name || '—')}</b> · ${esc(user.email || '—')}
            <span style="margin-top:4px">角色：${esc(user.role || '—')}　团队：${esc(user.team || '未登记')}</span>
          </div>
          <p class="tiny">如需开通，请让管理员把你的邮箱加入后端环境变量 <b>ANALYTICS_ADMIN_EMAILS</b>。</p>
          <div class="denied-actions">
            <button class="btn btn-primary" type="button" data-action="relogin">切换账号</button>
            <a class="btn" href="${esc(portalUrl())}">返回门户</a>
          </div>
        </div>
      </div>`;
  }

  function portalUrl() {
    if (['127.0.0.1', 'localhost', 'lvh.me'].includes(window.location.hostname)) {
      return 'http://lvh.me:8124';
    }
    return 'https://example.invalid/unconfigured';
  }

  /* ============================== 主壳 ============================== */
  function renderShell() {
    document.title = '运营分析 · 浙中北数据中心';
    const app = document.querySelector('#app');
    if (!app) return;
    const user = state.user || {};
    app.innerHTML = `
      <div class="shell">
        <aside class="rail">
          <div class="rail-brand">
            <div class="brand-mark">浙</div>
            <div class="brand-copy"><h2>浙中北</h2><small>ANALYTICS CONSOLE</small></div>
          </div>
          <div class="navlabel">分析工作台</div>
          <nav class="rail-nav">
            ${NAV_ITEMS.map((item) => `
              <button class="nav-item ${state.tab === item.id ? 'active' : ''}" type="button" data-nav="${item.id}">
                ${icon(item.icon, 'nav-icon')}
                <span class="nav-label">${esc(item.label)}</span>
                <span class="nav-badge" data-nav-badge="${item.id}"></span>
              </button>`).join('')}
          </nav>
          <div class="rail-foot">
            <div class="store-card" id="railStatus"></div>
            <div class="rail-user">
              ${avatar(user.name || '?', '', user.avatar || '')}
              <div class="rail-user-meta"><b>${esc(user.name || '—')}</b><span>${esc(roleLabel(displayRole(user)))} · ${esc(teamLabel(user.team))}</span></div>
              <button class="rail-logout" type="button" data-action="logout" title="退出登录">${icon('logout')}</button>
            </div>
          </div>
        </aside>
        <main class="main">
          <header class="topbar">
            <div class="topbar-left">
              <div class="topbar-title" id="topbarTitle"></div>
              <div class="topbar-sub" id="topbarSub"></div>
            </div>
            <div class="topbar-right">
              <a class="btn btn-sm btn-soft topbar-back" href="${esc(portalUrl())}" aria-label="返回原系统（浙中北区域数据中心门户）" title="返回浙中北区域数据中心门户">
                ${icon('back')}<span>返回原系统</span>
              </a>
              <button class="live-pill ${state.autoRefresh ? '' : 'paused'}" id="livePill" type="button" data-action="toggle-auto"><i></i><span>${state.autoRefresh ? '实时刷新 · 30s' : '自动刷新关闭'}</span></button>
              <button class="icon-btn" type="button" data-action="palette" title="命令面板（⌘K）">${icon('search')}</button>
              <button class="icon-btn" type="button" data-action="refresh" title="刷新数据">${icon('refresh')}</button>
              <div class="user-chip">
                ${avatar(user.name || '?', '', user.avatar || '')}
                <div><b>${esc(user.name || '—')}</b><span>${esc(roleLabel(displayRole(user)))}</span></div>
              </div>
            </div>
          </header>
          <div class="content"><div class="view" id="view"></div></div>
        </main>
      </div>`;
    renderCurrent();
  }

  function updateChrome() {
    const meta = TAB_META[state.tab] || TAB_META.overview;
    const title = document.querySelector('#topbarTitle');
    const sub = document.querySelector('#topbarSub');
    if (title) title.innerHTML = `运营分析 <span class="slash">/</span> <span class="soft">${esc(meta.title)}</span>`;
    if (sub) sub.textContent = meta.sub;

    document.querySelectorAll('[data-nav]').forEach((element) => {
      element.classList.toggle('active', element.dataset.nav === state.tab);
    });

    const badges = {
      modules: state.data ? state.data.modules.length : '',
      actions: state.data ? state.data.buttons.length : '',
      audience: state.data ? fmtInt(state.data.kpis.uv.value) : '',
      live: state.data ? state.data.live.length : '',
      traffic: state.data ? state.data.pages.length : '',
    };
    document.querySelectorAll('[data-nav-badge]').forEach((element) => {
      const value = badges[element.dataset.navBadge];
      element.textContent = value || '';
    });

    const livePill = document.querySelector('#livePill');
    if (livePill) {
      livePill.classList.toggle('paused', !state.autoRefresh);
      livePill.querySelector('span').textContent = state.autoRefresh ? '实时刷新 · 30s' : '自动刷新关闭';
    }

    const railStatus = document.querySelector('#railStatus');
    if (railStatus) railStatus.innerHTML = railStatusHTML();
  }

  function railStatusHTML() {
    const status = state.status || {};
    const connected = status.connected !== false;
    const dotClass = !connected ? 'off' : (status.warning ? 'warn' : '');
    const total = state.data && state.data.meta ? state.data.meta.total_events : status.total_events;
    return `
      <div class="store-top"><i class="store-dot ${dotClass}"></i>${esc(status.backend_label || '数据仓库')}</div>
      <div class="store-meta">
        <span>事件 <b>${fmtInt(total || 0)}</b> 条</span>
        <span>最近 <b>${status.last_ts ? relativeTime(status.last_ts) : '—'}</b></span>
      </div>
      <button class="store-link" type="button" data-nav="settings">数据接入与状态 →</button>`;
  }

  function renderCurrent() {
    const view = document.querySelector('#view');
    if (!view) return;
    view.classList.remove('loading');
    if (state.loading && !state.data) {
      view.innerHTML = skeletonHTML();
      updateChrome();
      return;
    }
    if (state.error && !state.data && state.tab !== 'settings') {
      view.innerHTML = errorHTML();
      updateChrome();
      return;
    }
    if (state.tab === 'settings' && state.status) {
      view.innerHTML = settingsView();
      updateChrome();
      return;
    }
    if (!state.data) {
      view.innerHTML = skeletonHTML();
      updateChrome();
      return;
    }
    view.innerHTML = renderView();
    if (state.loading) view.classList.add('loading');
    updateChrome();
    afterRender();
  }

  function renderView() {
    Object.keys(TABLE_CONFIGS).forEach((key) => delete TABLE_CONFIGS[key]);
    if (state.data.meta.window_events === 0 && !['settings', 'live'].includes(state.tab)) {
      return emptyDataView();
    }
    switch (state.tab) {
      case 'traffic': return trafficView();
      case 'modules': return modulesView();
      case 'actions': return actionsView();
      case 'audience': return audienceView();
      case 'live': return liveView();
      case 'settings': return settingsView();
      case 'overview':
      default: return overviewView();
    }
  }

  function afterRender() {
    document.querySelectorAll('[data-count]').forEach((element) => {
      const target = Number(element.dataset.count) || 0;
      const format = element.dataset.format || 'int';
      const start = performance.now();
      const duration = 620;
      const tick = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        element.textContent = formatValue(target * eased, format);
        if (progress < 1) requestAnimationFrame(tick);
        else element.textContent = formatValue(target, format);
      };
      requestAnimationFrame(tick);
    });
  }

  /* ============================== 视图头与工具栏 ============================== */
  function viewHead({ eyebrow, title, desc, toolbar = true, actions = '' }) {
    return `
      <div class="view-head">
        <div>
          <div class="eyebrow">${esc(eyebrow)}</div>
          <h1 class="view-title">${esc(title)}</h1>
          <p class="view-desc">${esc(desc)}</p>
        </div>
        <div class="head-actions">${actions}</div>
      </div>
      ${toolbar ? dataToolbar() : ''}`;
  }

  function dataToolbar() {
    const meta = state.data ? state.data.meta : null;
    const prev = meta ? `${meta.prev_start} – ${meta.prev_end}` : '—';
    return `
      <div class="toolbar">
        <div class="seg">
          ${PRESETS.map((item) => `<button class="seg-btn ${state.preset === item.id ? 'active' : ''}" type="button" data-preset="${item.id}">${item.label}</button>`).join('')}
        </div>
        <button class="btn btn-sm" type="button" data-action="toggle-custom">${icon('calendar')} 自定义</button>
        <div class="custom-range ${state.customOpen ? 'open' : ''}">
          <input class="date-input" type="date" id="customStart" value="${esc(state.start)}" aria-label="开始日期">
          <span class="tiny muted">至</span>
          <input class="date-input" type="date" id="customEnd" value="${esc(state.end)}" aria-label="结束日期">
          <button class="btn btn-sm btn-soft" type="button" data-action="apply-custom">应用</button>
        </div>
        <span class="divider"></span>
        <select class="select" data-filter="role" aria-label="角色筛选">${optionsHTML(ROLE_OPTIONS, state.filters.role, '全部角色')}</select>
        <select class="select" data-filter="team" aria-label="部门筛选">${optionsHTML(TEAM_OPTIONS, state.filters.team, '全部部门')}</select>
        <select class="select" data-filter="function" aria-label="职能筛选">${optionsHTML(FUNCTION_OPTIONS, state.filters.function, '全部职能')}</select>
        <select class="select" data-filter="module" aria-label="模块筛选">${moduleOptionsHTML()}</select>
        <button class="btn btn-sm btn-ghost" type="button" data-action="reset-filters">重置</button>
        <div class="toolbar-spacer"></div>
        <span class="tiny muted nowrap">对比 ${esc(prev)}</span>
        <button class="btn btn-sm" type="button" data-action="export">${icon('download')} 导出</button>
      </div>`;
  }

  function optionsHTML(items, selected, allLabel) {
    return [
      `<option value="">${esc(allLabel)}</option>`,
      ...items.map((item) => `<option value="${esc(item.id)}" ${item.id === selected ? 'selected' : ''}>${esc(item.label)}</option>`),
    ].join('');
  }

  function moduleOptionsHTML() {
    const modules = state.data && state.data.modules && state.data.modules.length
      ? state.data.modules.map((item) => ({ id: item.id, label: item.name }))
      : MODULE_FALLBACK;
    return optionsHTML(modules, state.filters.module, '全部模块');
  }

  function noticeHTML() {
    if (!state.data) return '';
    const meta = state.data.meta;
    const blocks = [];
    if (meta.warning) {
      blocks.push(`<div class="warn-box" style="margin-bottom:12px">${icon('alert')}<div>${esc(meta.warning)}</div></div>`);
    }
    if (meta.storage_connected === false) {
      blocks.push(`<div class="warn-box" style="margin-bottom:12px;background:#fbeae7;color:#8f3d31">${icon('alert')}<div>事件仓库连接异常，当前展示的可能是空数据。请到「数据接入」查看错误详情。</div></div>`);
    }
    return blocks.join('');
  }

  /* ============================== 总览 ============================== */
  function overviewView() {
    const data = state.data;
    const rangeText = `${data.meta.start} 至 ${data.meta.end}`;
    return `
      ${viewHead({
        eyebrow: 'Overview',
        title: '运营总览',
        desc: `${rangeText} · ${fmtInt(data.meta.window_events)} 条行为事件 · ${fmtInt(data.kpis.uv.value)} 位活跃用户`,
      })}
      ${noticeHTML()}
      <div class="kpi-grid">
        ${kpiCard('pv', '页面浏览量', 'eye', 'int', KPI_COLORS.pv)}
        ${kpiCard('uv', '活跃用户', 'audience', 'int', KPI_COLORS.uv)}
        ${kpiCard('sessions', '访问会话', 'clock', 'int', KPI_COLORS.sessions)}
        ${kpiCard('avg_pv_per_user', '人均浏览', 'user', 'float', KPI_COLORS.avg_pv_per_user)}
        ${kpiCard('avg_duration', '平均停留', 'clock', 'duration', KPI_COLORS.avg_duration)}
        ${kpiCard('module_penetration', '模块渗透率', 'modules', 'pct', KPI_COLORS.module_penetration)}
        ${kpiCard('board_open_rate', '看板打开率', 'board', 'pct', KPI_COLORS.board_open_rate)}
        ${kpiCard('button_ctr', '按钮点击率', 'cursor', 'pct', KPI_COLORS.button_ctr)}
      </div>
      ${insightsHTML()}
      <div class="grid grid-2-1 section-gap">
        <div class="card">
          <div class="card-head">
            <div><h3 class="card-title">访问趋势</h3><p class="card-sub">${trendNote()}</p></div>
            <div class="card-actions">${seriesToggles()}</div>
          </div>
          ${trendChartHTML()}
          ${chartLegendHTML()}
        </div>
        <div class="card">
          <div class="card-head"><div><h3 class="card-title">角色分布</h3><p class="card-sub">按页面访问去重用户</p></div></div>
          ${donutHTML(data.roles, data.kpis.uv.value, '活跃用户')}
        </div>
      </div>
      <div class="grid grid-2-1 section-gap">
        <div class="card">
          <div class="card-head"><div><h3 class="card-title">模块表现</h3><p class="card-sub">访问、渗透、看板打开与停留</p></div><div class="card-actions"><button class="btn btn-sm btn-ghost" data-nav="modules">查看全部 ${icon('arrowUp')}</button></div></div>
          ${moduleTableHTML()}
        </div>
        <div class="card">
          <div class="card-head"><div><h3 class="card-title">部门分布</h3><p class="card-sub">按页面访问去重用户</p></div></div>
          <div class="card-body">${barsHTML(data.teams, 'name', 'uv', '共有')}</div>
        </div>
      </div>
      <div class="card section-gap">
        <div class="card-head"><div><h3 class="card-title">职能分布</h3><p class="card-sub">真实访问去重 / 名册人数 · 数据来自找人地图</p></div></div>
        <div class="card-body">${functionBarsHTML(data.functions)}</div>
      </div>
      <div class="grid grid-2-1 section-gap">
        <div class="card">
          <div class="card-head"><div><h3 class="card-title">行为漏斗</h3><p class="card-sub">从访问到跳转源平台的转化</p></div></div>
          ${funnelHTML(data.funnel)}
        </div>
        <div class="card">
          <div class="card-head"><div><h3 class="card-title">实时动态</h3><p class="card-sub">最近发生的访问与点击</p></div><div class="card-actions"><button class="btn btn-sm btn-ghost" data-nav="live">全部动态 ${icon('arrowUp')}</button></div></div>
          ${liveListHTML(9)}
        </div>
      </div>
      <div class="card table-card section-gap">
        <div class="card-head bordered"><div><h3 class="card-title">交互点击排行</h3><p class="card-sub">点击率 = 点击次数 / 所在页面 PV</p></div><div class="card-actions"><button class="btn btn-sm btn-ghost" data-nav="actions">进入按钮分析 ${icon('arrowUp')}</button></div></div>
        ${buttonTableHTML(10)}
      </div>`;
  }

  function kpiCard(key, label, iconName, format, color) {
    const item = state.data.kpis[key];
    const delta = item.delta;
    const direction = delta == null ? 'flat' : delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
    const arrow = direction === 'up' ? '↑' : direction === 'down' ? '↓' : '→';
    const deltaText = delta == null ? '上期无数据' : `${arrow} ${Math.abs(delta).toFixed(1)}%`;
    const unit = item.unit || '';
    return `
      <div class="kpi-card">
        <div class="kpi-label">${icon(iconName)} ${esc(label)}</div>
        <div class="kpi-value"><b data-count="${item.value}" data-format="${format}">0</b><span>${esc(unit)}</span></div>
        <div class="kpi-foot">
          <span class="kpi-delta ${direction}">${deltaText}</span>
          <span class="kpi-hint">较上期</span>
        </div>
        <div class="kpi-spark">${sparkline(item.spark, color)}</div>
      </div>`;
  }

  function insightsHTML() {
    if (!state.data.insights || !state.data.insights.length) return '';
    const icons = { module: 'modules', board: 'board', button: 'cursor', peak: 'traffic', assistant: 'spark' };
    return `<div class="insights">
      ${state.data.insights.slice(0, 4).map((item) => `
        <div class="insight">
          <div class="insight-icon">${icon(icons[item.kind] || 'spark')}</div>
          <div><div class="insight-title">${esc(item.title)}</div><p class="insight-desc">${esc(item.desc)}</p></div>
        </div>`).join('')}
    </div>`;
  }

  function trendNote() {
    return state.data.trend.length <= 2 ? '按小时 · 今天' : '按天 · 与上期对比';
  }

  function seriesToggles() {
    return `<div class="seg">${Object.entries({ pv: 'PV', uv: 'UV', sessions: '会话' }).map(([key, label]) => `
      <button class="seg-btn ${state.series[key] ? 'active' : ''}" type="button" data-series="${key}">${label}</button>`).join('')}</div>`;
  }

  function trendChartHTML() {
    const series = [];
    if (state.series.pv) series.push({ name: 'PV', color: '#176852', values: trendValues('pv') });
    if (state.series.uv) series.push({ name: 'UV', color: '#3d7ea6', values: trendValues('uv') });
    if (state.series.sessions) series.push({ name: '会话', color: '#e8a33f', values: trendValues('sessions') });
    return `<div class="chart chart-lg">${lineChart(series, trendLabels())}</div>`;
  }

  function trendLabels() {
    if (state.data.trend.length <= 2) {
      return state.data.hourly.map((item) => `${String(item.hour).padStart(2, '0')}:00`);
    }
    return state.data.trend.map((item) => item.label);
  }

  function trendValues(key) {
    if (state.data.trend.length <= 2) {
      return state.data.hourly.map((item) => item[key] || 0);
    }
    return state.data.trend.map((item) => item[key] || 0);
  }

  function chartLegendHTML() {
    const total = (key) => trendValues(key).reduce((sum, value) => sum + value, 0);
    const rows = [];
    if (state.series.pv) rows.push({ name: 'PV', color: '#176852', value: total('pv') });
    if (state.series.uv) rows.push({ name: 'UV', color: '#3d7ea6', value: total('uv'), suffix: '人次' });
    if (state.series.sessions) rows.push({ name: '会话', color: '#e8a33f', value: total('sessions') });
    return `<div class="chart-legend">${rows.map((row) => `<span class="legend-item"><i class="dot" style="--c:${row.color}"></i>${row.name}<b>${fmtInt(row.value)}</b>${row.suffix || ''}</span>`).join('')}</div>`;
  }

  /* ============================== 流量与页面 ============================== */
  function trafficView() {
    const data = state.data;
    return `
      ${viewHead({
        eyebrow: 'Traffic',
        title: '流量与页面',
        desc: `${data.meta.start} 至 ${data.meta.end} · 看清访问节奏、时段分布与页面停留`,
      })}
      ${noticeHTML()}
      <div class="card">
        <div class="card-head">
          <div><h3 class="card-title">访问趋势</h3><p class="card-sub">${trendNote()}</p></div>
          <div class="card-actions">${seriesToggles()}</div>
        </div>
        ${trendChartHTML()}
        ${chartLegendHTML()}
      </div>
      <div class="grid grid-2 section-gap">
        <div class="card">
          <div class="card-head"><div><h3 class="card-title">24 小时访问分布</h3><p class="card-sub">按小时聚合 PV</p></div></div>
          ${hourlyHTML()}
        </div>
        <div class="card">
          <div class="card-head"><div><h3 class="card-title">访问热力图</h3><p class="card-sub">星期 × 小时 · 颜色越深访问越多</p></div></div>
          ${heatmapHTML()}
        </div>
      </div>
      <div class="grid grid-2 section-gap">
        <div class="card">
          <div class="card-head"><div><h3 class="card-title">设备分布</h3><p class="card-sub">按页面访问去重用户</p></div></div>
          <div class="card-body">${barsHTML(data.devices, 'name', 'uv', '共有')}</div>
        </div>
        <div class="card">
          <div class="card-head"><div><h3 class="card-title">来源分布</h3><p class="card-sub">从哪进入门户</p></div></div>
          <div class="card-body">${barsHTML(data.referrers, 'name', 'uv', '共有')}</div>
        </div>
      </div>
      <div class="card table-card section-gap">
        <div class="card-head bordered"><div><h3 class="card-title">页面排行</h3><p class="card-sub">按 PV 排序 · 含平均停留与占比</p></div></div>
        ${pagesTableHTML()}
      </div>`;
  }

  function hourlyHTML() {
    const rows = state.data.hourly || [];
    const max = Math.max(1, ...rows.map((item) => item.pv));
    return `<div class="hourly">
      ${rows.map((item) => {
        const height = Math.max(2, Math.round((item.pv / max) * 96));
        return `<div class="hour-bar" data-tip="${String(item.hour).padStart(2, '0')}:00 · ${fmtInt(item.pv)} PV · ${fmtInt(item.uv)} UV">
          <b>${item.pv ? fmtInt(item.pv) : ''}</b>
          <i style="height:${height}%"></i>
          <span>${item.hour % 3 === 0 ? item.hour : ''}</span>
        </div>`;
      }).join('')}
    </div>`;
  }

  function heatmapHTML() {
    const matrix = state.data.heatmap || [];
    const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    let max = 1;
    matrix.forEach((row) => row.forEach((value) => { if (value > max) max = value; }));
    const cells = [];
    for (let day = 0; day < 7; day += 1) {
      cells.push(`<div class="heat-label">${days[day]}</div>`);
      for (let hour = 0; hour < 24; hour += 1) {
        const value = (matrix[day] && matrix[day][hour]) || 0;
        const alpha = value ? 0.12 + (value / max) * 0.72 : 0;
        const background = value ? `rgba(23,104,82,${alpha.toFixed(3)})` : '#f1f3ec';
        cells.push(`<div class="heat-cell" style="background:${background}" data-tip="${days[day]} ${String(hour).padStart(2, '0')}:00 · ${fmtInt(value)} 次访问"></div>`);
      }
    }
    return `<div class="heatmap">
      <div class="heat-grid">${cells.join('')}</div>
      <div class="heat-hours"><span></span>${Array.from({ length: 24 }, (_, hour) => `<span>${hour % 3 === 0 ? hour : ''}</span>`).join('')}</div>
      <div class="heat-scale">少 <i style="background:rgba(23,104,82,.12)"></i><i style="background:rgba(23,104,82,.35)"></i><i style="background:rgba(23,104,82,.62)"></i><i style="background:rgba(23,104,82,.84)"></i> 多</div>
    </div>`;
  }

  /* ============================== 模块与看板 ============================== */
  function modulesView() {
    const data = state.data;
    return `
      ${viewHead({
        eyebrow: 'Modules',
        title: '模块与看板',
        desc: `${data.meta.start} 至 ${data.meta.end} · 哪个模块被真正使用，哪个看板被打开`,
      })}
      ${noticeHTML()}
      <div class="grid grid-3">
        ${data.modules.map((item) => moduleCardHTML(item)).join('')}
      </div>
      <div class="card table-card section-gap">
        <div class="card-head bordered"><div><h3 class="card-title">看板打开排行</h3><p class="card-sub">打开率 = 打开过该看板的用户 / 访问过该模块的用户</p></div></div>
        ${boardTableHTML()}
      </div>
      <div class="card table-card section-gap">
        <div class="card-head bordered"><div><h3 class="card-title">模块 × 角色</h3><p class="card-sub">不同角色在各模块的 PV / UV</p></div></div>
        ${moduleRoleTableHTML()}
      </div>`;
  }

  function moduleCardHTML(item) {
    return `
      <div class="card pad">
        <div class="card-head" style="padding:0">
          <div><h3 class="card-title">${esc(item.name)}</h3><p class="card-sub">${fmtInt(item.pv)} PV · ${fmtInt(item.uv)} UV</p></div>
          <div class="card-actions"><span class="chip green">${fmtPct(item.penetration)}</span></div>
        </div>
        <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:10px;margin-top:12px">
          <div>
            <div style="display:flex;gap:16px">
              <div><div class="tiny muted">看板打开率</div><b style="font-size:16px">${item.id === 'home' || item.id === 'all' ? '—' : fmtPct(item.board_rate)}</b></div>
              <div><div class="tiny muted">平均停留</div><b style="font-size:16px">${fmtDuration(item.avg_duration)}</b></div>
            </div>
            <div class="tiny muted" style="margin-top:8px">${fmtInt(item.clicks)} 次点击 · ${fmtInt(item.boards)} 次看板打开</div>
          </div>
          <div style="opacity:.9">${sparkline(item.trend, '#2f8a6d', 104, 30)}</div>
        </div>
      </div>`;
  }

  /* ============================== 按钮与路径 ============================== */
  function actionsView() {
    const data = state.data;
    const totals = data.meta.totals || {};
    const totalClicks = totals.clicks != null ? totals.clicks : data.buttons.reduce((sum, item) => sum + item.clicks, 0);
    const linkClicks = totals.link_clicks != null ? totals.link_clicks : data.buttons.filter((item) => /源页面|文档|旧版|破峰/.test(item.name)).reduce((sum, item) => sum + item.clicks, 0);
    const searchRate = data.kpis.search_rate ? data.kpis.search_rate.value : 0;
    const assistantRate = data.kpis.assistant_rate ? data.kpis.assistant_rate.value : 0;
    return `
      ${viewHead({
        eyebrow: 'Actions',
        title: '按钮与路径',
        desc: `${data.meta.start} 至 ${data.meta.end} · 哪些按钮真正被点击，转化卡在哪一步`,
      })}
      ${noticeHTML()}
      <div class="grid grid-4">
        ${quickStatHTML('按钮点击', totalClicks, '所有按钮 / 导航 / 页签', 'cursor', '#176852')}
        ${quickStatHTML('外链与源页面', linkClicks, '打开源页面 / 文档 / 旧版看板', 'external', '#3d7ea6')}
        ${quickStatHTML('搜索使用率', searchRate, '使用过全局搜索的用户占比', 'search', '#74558f', true)}
        ${quickStatHTML('小助手触达', assistantRate, '打开过浙骁龙小助手的用户占比', 'spark', '#2f8a6d', true)}
      </div>
      <div class="card table-card section-gap">
        <div class="card-head bordered"><div><h3 class="card-title">交互点击排行</h3><p class="card-sub">按钮 / 搜索 / 小助手 / 反馈 · 点击率 = 点击次数 / 所在页面 PV</p></div></div>
        ${buttonTableHTML(50)}
      </div>
      <div class="grid grid-2 section-gap">
        <div class="card">
          <div class="card-head"><div><h3 class="card-title">页面 → 按钮转化</h3><p class="card-sub">点击量最高的页面与按钮组合</p></div></div>
          <div class="card-body">${barsHTML(data.buttons.slice(0, 8).map((item) => ({ name: item.name, uv: item.clicks, page: item.page })), 'name', 'uv', '点击')}</div>
        </div>
        <div class="card">
          <div class="card-head"><div><h3 class="card-title">事件类型分布</h3><p class="card-sub">行为事件构成</p></div></div>
          <div class="card-body">${barsHTML(data.event_types.map((item) => ({ name: item.name, uv: item.count })), 'name', 'uv', '事件')}</div>
        </div>
      </div>`;
  }

  function quickStatHTML(label, value, hint, iconName, color, isPct = false) {
    return `<div class="card pad">
      <div class="kpi-label">${icon(iconName)} ${esc(label)}</div>
      <div class="kpi-value"><b>${isPct ? fmtPct(value) : fmtInt(value)}</b></div>
      <div class="tiny muted" style="margin-top:4px">${esc(hint)}</div>
      <div style="height:3px;border-radius:99px;background:${color};opacity:.35;margin-top:10px"></div>
    </div>`;
  }

  /* ============================== 用户画像 ============================== */
  function audienceView() {
    const data = state.data;
    const buckets = [0, 0, 0, 0];
    data.users.forEach((user) => {
      if (user.active_days <= 1) buckets[0] += 1;
      else if (user.active_days <= 3) buckets[1] += 1;
      else if (user.active_days <= 7) buckets[2] += 1;
      else buckets[3] += 1;
    });
    return `
      ${viewHead({
        eyebrow: 'Audience',
        title: '用户画像',
        desc: `${data.meta.start} 至 ${data.meta.end} · 角色、部门、片区与个人活跃度`,
      })}
      ${noticeHTML()}
      <div class="grid grid-2">
        <div class="card">
          <div class="card-head"><div><h3 class="card-title">角色分布</h3><p class="card-sub">按页面访问去重用户</p></div></div>
          ${donutHTML(data.roles, data.kpis.uv.value, '活跃用户')}
        </div>
        <div class="card">
          <div class="card-head"><div><h3 class="card-title">活跃天数分布</h3><p class="card-sub">用户在所选区间内有多少天访问</p></div></div>
          <div class="card-body">${barsHTML([
            { name: '1 天', uv: buckets[0] },
            { name: '2–3 天', uv: buckets[1] },
            { name: '4–7 天', uv: buckets[2] },
            { name: '8 天以上', uv: buckets[3] },
          ], 'name', 'uv', '共有')}</div>
        </div>
      </div>
      <div class="grid grid-3 section-gap">
        <div class="card">
          <div class="card-head"><div><h3 class="card-title">部门分布</h3><p class="card-sub">按页面访问去重用户</p></div></div>
          <div class="card-body">${barsHTML(data.teams, 'name', 'uv', '共有')}</div>
        </div>
        <div class="card">
          <div class="card-head"><div><h3 class="card-title">片区分布</h3><p class="card-sub">按页面访问去重用户</p></div></div>
          <div class="card-body">${barsHTML(data.zones, 'name', 'uv', '共有')}</div>
        </div>
        <div class="card">
          <div class="card-head"><div><h3 class="card-title">职能分布</h3><p class="card-sub">真实访问去重 / 名册人数</p></div></div>
          <div class="card-body">${functionBarsHTML(data.functions)}</div>
        </div>
      </div>
      <div class="card table-card section-gap">
        <div class="card-head bordered"><div><h3 class="card-title">用户活跃明细</h3><p class="card-sub">按 PV 排序 · 可搜索姓名 / 职能 / 角色 / 部门 / 片区</p></div></div>
        ${usersTableHTML()}
      </div>`;
  }

  /* ============================== 实时动态 ============================== */
  function liveView() {
    const data = state.data;
    return `
      ${viewHead({
        eyebrow: 'Live',
        title: '实时动态',
        desc: `${data.meta.start} 至 ${data.meta.end} · 最近发生的访问、点击与看板打开`,
        toolbar: false,
        actions: `
          <button class="live-pill ${state.autoRefresh ? '' : 'paused'}" type="button" data-action="toggle-auto"><i></i><span>${state.autoRefresh ? '实时刷新 · 30s' : '自动刷新关闭'}</span></button>
          <button class="btn" type="button" data-action="refresh">${icon('refresh')} 立即刷新</button>`,
      })}
      ${noticeHTML()}
      <div class="grid grid-2-1">
        <div class="card">
          <div class="card-head"><div><h3 class="card-title">实时事件流</h3><p class="card-sub">最新 ${data.live.length} 条 · 每 30 秒可自动刷新</p></div></div>
          <div class="live-filter">
            ${[['all', '全部'], ['view', '访问'], ['board', '看板'], ['click', '点击'], ['search', '搜索'], ['assistant', '小助手']].map(([id, label]) => `
              <button class="seg-btn ${state.liveFilter === id ? 'active' : ''}" type="button" data-live-filter="${id}">${label}</button>`).join('')}
          </div>
          ${liveListHTML(40)}
        </div>
        <div class="grid" style="align-content:start">
          <div class="card pad">
            <div class="card-head" style="padding:0"><div><h3 class="card-title">数据仓库</h3><p class="card-sub">当前事件从哪里来</p></div></div>
            <div class="kv" style="margin-top:12px">
              <div class="kv-row"><span class="kv-key">后端</span><span class="kv-val"><b>${esc((state.status && state.status.backend_label) || '—')}</b></span></div>
              <div class="kv-row"><span class="kv-key">事件总量</span><span class="kv-val">${fmtInt((state.status && state.status.total_events) || 0)} 条</span></div>
              <div class="kv-row"><span class="kv-key">最近事件</span><span class="kv-val">${state.status && state.status.last_ts ? relativeTime(state.status.last_ts) : '—'}</span></div>
            </div>
          </div>
          <div class="card pad">
            <div class="card-head" style="padding:0"><div><h3 class="card-title">事件类型</h3><p class="card-sub">当前区间行为构成</p></div></div>
            <div class="card-body" style="padding:12px 0 0">${barsHTML(data.event_types.map((item) => ({ name: item.name, uv: item.count })), 'name', 'uv', '事件')}</div>
          </div>
        </div>
      </div>`;
  }

  function liveListHTML(limit) {
    const rows = (state.data.live || []).filter((item) => {
      if (state.liveFilter === 'all') return true;
      return liveCategory(item.type) === state.liveFilter;
    }).slice(0, limit);
    if (!rows.length) {
      return `<div class="empty"><div class="empty-icon">${icon('live')}</div><h3>暂无实时事件</h3><p>门户打开后，访问、点击与看板打开会实时出现在这里。</p></div>`;
    }
    return `<div class="live-list">${rows.map((item) => {
      const category = liveCategory(item.type);
      return `<div class="live-item">
        <div class="live-icon ${category}">${icon(liveIcon(item.type))}</div>
        <div class="live-main">
          <div class="live-title"><b>${esc(item.name)}</b> ${esc(liveActionText(item))}</div>
          <div class="live-meta">
            ${roleChip(item.role, item.role_name)}
            <span>${esc(item.team_name)}</span><span>·</span><span>${esc(item.module_name)}</span><span>·</span><span>${esc(deviceLabel(item.device))}</span>
          </div>
        </div>
        <div class="live-time" data-tip="${esc(item.page_title)}">${timeHM(item.ts)}</div>
      </div>`;
    }).join('')}</div>`;
  }

  function liveCategory(type) {
    if (type === 'page_view' || type === 'page_leave') return 'view';
    if (type === 'board_open') return 'board';
    if (['button_click', 'click', 'nav_click', 'tab_click', 'link_open'].includes(type)) return 'click';
    if (type === 'search') return 'search';
    if (type === 'assistant_open') return 'assistant';
    return 'other';
  }

  function liveIcon(type) {
    if (type === 'page_view' || type === 'page_leave') return 'eye';
    if (type === 'board_open') return 'board';
    if (type === 'link_open') return 'external';
    if (type === 'search') return 'search';
    if (type === 'assistant_open') return 'spark';
    if (type === 'feedback_open') return 'chat';
    return 'cursor';
  }

  function liveActionText(item) {
    const target = item.target ? `「${item.target}」` : '';
    switch (item.type) {
      case 'page_view': return `访问了 ${item.page_title}`;
      case 'page_leave': return `停留在 ${item.page_title}`;
      case 'board_open': return `打开了看板 ${target}`;
      case 'button_click':
      case 'nav_click':
      case 'tab_click': return `点击了 ${target}`;
      case 'link_open': return `跳转源页面 ${target}`;
      case 'search': return '使用了全局搜索';
      case 'assistant_open': return '打开了浙骁龙小助手';
      case 'feedback_open': return '打开了反馈入口';
      default: return '触发了行为';
    }
  }

  function deviceLabel(device) {
    return { desktop: '桌面端', mobile: '移动端', tablet: '平板' }[device] || device || '—';
  }

  /* ============================== 数据接入 ============================== */
  function settingsView() {
    const status = state.status || {};
    const connected = status.connected !== false;
    return `
      ${viewHead({
        eyebrow: 'Data',
        title: '数据接入',
        desc: '事件仓库、埋点状态、权限与字段字典',
        toolbar: false,
        actions: `<button class="btn" type="button" data-action="refresh">${icon('refresh')} 刷新状态</button>`,
      })}
      <div class="settings-grid">
        <div class="card setting-card">
          <h3>数据仓库状态</h3>
          <p>生产使用飞书多维表格，四个 FaaS 实例共享同一份真实行为数据；本地事件库仅用于调试。</p>
          <div class="kv">
            <div class="kv-row"><span class="kv-key">当前后端</span><span class="kv-val"><b>${esc(status.backend_label || '—')}</b></span></div>
            <div class="kv-row"><span class="kv-key">连接状态</span><span class="kv-val">${connected ? '<span class="chip green">已连接</span>' : '<span class="chip red">异常</span>'}</span></div>
            <div class="kv-row"><span class="kv-key">事件总量</span><span class="kv-val">${fmtInt(status.total_events || 0)} 条</span></div>
            <div class="kv-row"><span class="kv-key">最早事件</span><span class="kv-val">${status.first_ts ? relativeTime(status.first_ts) : '—'}</span></div>
            <div class="kv-row"><span class="kv-key">最近事件</span><span class="kv-val">${status.last_ts ? relativeTime(status.last_ts) : '—'}</span></div>
            <div class="kv-row"><span class="kv-key">存储位置</span><span class="kv-val">${esc(status.storage_path || '—')}</span></div>
            <div class="kv-row"><span class="kv-key">服务端时间</span><span class="kv-val">${esc(status.server_time || '—')}</span></div>
          </div>
          ${status.warning ? `<div class="warn-box" style="margin-top:12px">${icon('alert')}<div>${esc(status.warning)}</div></div>` : ''}
          ${status.error ? `<div class="warn-box" style="margin-top:12px;background:#fbeae7;color:#8f3d31">${icon('alert')}<div>${esc(status.error)}</div></div>` : ''}
        </div>
        <div class="card setting-card">
          <h3>生产接入：飞书多维表格</h3>
          <p>把事件写入飞书多维表格后，四个 FaaS 实例共享同一份数据，管理后台即可看到所有人的真实行为。</p>
          <div class="steps">
            <div class="step">在飞书开放平台给应用添加 <b>bitable:app</b> 权限，并创建版本发布。</div>
            <div class="step">新建多维表格，按下方字段字典建字段（字段名必须完全一致）。</div>
            <div class="step">把多维表格 URL 中的 app_token 与 table_id 填入 FaaS 环境变量。</div>
            <div class="step">把 <b>ANALYTICS_BACKEND</b> 设为 <b>feishu</b>，重新部署后端，回到本页确认状态变为「飞书多维表格」。</div>
          </div>
          <div class="copy-row">
            <code class="code">ANALYTICS_BACKEND=feishu
ANALYTICS_BITABLE_APP_TOKEN=bascn...
ANALYTICS_BITABLE_TABLE_ID=tbl...</code>
            <button class="btn btn-sm" type="button" data-copy="ANALYTICS_BACKEND=feishu&#10;ANALYTICS_BITABLE_APP_TOKEN=bascn...&#10;ANALYTICS_BITABLE_TABLE_ID=tbl...">${icon('copy')} 复制</button>
          </div>
          <div style="margin-top:10px" class="tiny muted">当前配置：app_token ${status.bitable_app_token_configured ? '<span class="chip green">已填</span>' : '<span class="chip plain">未填</span>'} · table_id ${status.bitable_table_id_configured ? '<span class="chip green">已填</span>' : '<span class="chip plain">未填</span>'}</div>
        </div>
        <div class="card setting-card">
          <h3>门户埋点</h3>
          <p>双站已内置 <b>shared/analytics.js</b>：登录后自动上报页面访问、看板打开、按钮点击、外链跳转、搜索、小助手与反馈；每 8 秒或离开页面时批量上报。</p>
          <div class="ok-box">${icon('check')}<div>埋点入口：<b>POST /api/track</b> · 需登录态 · 单次最多 100 条 · 失败静默，不影响门户主流程。</div></div>
          <div class="copy-row">
            <code class="code">POST /api/track
Authorization: Bearer &lt;JWT&gt;
{"events":[{"type":"page_view","route":"/honor","module":"honor"}]}</code>
            <button class="btn btn-sm" type="button" data-copy="POST /api/track&#10;Authorization: Bearer &lt;JWT&gt;&#10;{&quot;events&quot;:[{&quot;type&quot;:&quot;page_view&quot;,&quot;route&quot;:&quot;/honor&quot;,&quot;module&quot;:&quot;honor&quot;}]}">${icon('copy')} 复制</button>
          </div>
          <div class="kv" style="margin-top:12px">
            <div class="kv-row"><span class="kv-key">page_view / leave</span><span class="kv-val">路由访问与页面停留时长</span></div>
            <div class="kv-row"><span class="kv-key">board_open</span><span class="kv-val">页内 iframe 看板真实加载</span></div>
            <div class="kv-row"><span class="kv-key">button / nav / tab</span><span class="kv-val">按钮、导航与页签切换</span></div>
            <div class="kv-row"><span class="kv-key">link_open</span><span class="kv-val">源平台 / 新标签外链跳转</span></div>
            <div class="kv-row"><span class="kv-key">search / assistant</span><span class="kv-val">全局搜索、小助手与反馈入口</span></div>
          </div>
        </div>
        <div class="card setting-card">
          <h3>访问控制</h3>
          <p>分析后台仅对 ANALYTICS_ADMIN_EMAILS 白名单开放；普通同事仍可正常使用门户，但看不到全站行为数据。</p>
          <div class="kv">
            <div class="kv-row"><span class="kv-key">当前账号</span><span class="kv-val"><b>${esc((state.user && state.user.name) || '—')}</b> · ${esc((state.user && state.user.email) || '—')}</span></div>
            <div class="kv-row"><span class="kv-key">角色</span><span class="kv-val">${roleChip(displayRole(state.user), roleLabel(displayRole(state.user)))}</span></div>
            <div class="kv-row"><span class="kv-key">白名单</span><span class="kv-val">${status.admin_emails_configured ? '<span class="chip green">已配置</span>' : '<span class="chip amber">未配置</span>'}</span></div>
            <div class="kv-row"><span class="kv-key">访问规则</span><span class="kv-val">仅 ANALYTICS_ADMIN_EMAILS 中的邮箱</span></div>
          </div>
          <div class="warn-box" style="margin-top:12px">${icon('shield')}<div>白名单通过后端环境变量维护，修改后需要重启/重新发布后端；不要在仓库里写真实邮箱。</div></div>
        </div>
        <div class="card setting-card">
          <h3>事件字段字典</h3>
          <p>飞书多维表格的字段名必须与下列字段一致；文本字段用「文本」，ts/day/duration_ms 用「数字」，demo 用「复选框」。</p>
          <div class="copy-row">
            <code class="code">${EVENT_FIELDS.join('\n')}</code>
            <button class="btn btn-sm" type="button" data-copy="${EVENT_FIELDS.join('&#10;')}">${icon('copy')} 复制</button>
          </div>
          <div class="tiny muted" style="margin-top:8px">meta 字段存 JSON 字符串；session 用于会话去重；role/team/zone 来自登录 JWT。</div>
        </div>
      </div>`;
  }

  /* ============================== 空态 / 骨架 / 错误 ============================== */
  function emptyDataView() {
    const meta = state.data.meta;
    const empty = (state.status && state.status.total_events === 0) || meta.total_events === 0;
    return `
      ${viewHead({
        eyebrow: TAB_META[state.tab].title,
        title: TAB_META[state.tab].title,
        desc: `${meta.start} 至 ${meta.end}`,
      })}
      <div class="card">
        <div class="empty">
          <div class="empty-icon">${icon(empty ? 'database' : 'filter')}</div>
          <h3>${empty ? '尚未接入行为数据' : '当前筛选条件下没有事件'}</h3>
          <p>${empty ? '让同事打开门户触发真实埋点，或检查飞书数据仓库连接。' : '换一个时间范围，或清空角色 / 部门 / 模块筛选。'}</p>
          <div class="empty-actions">
            ${!empty ? `<button class="btn btn-primary" type="button" data-action="reset-filters">清空筛选</button>` : ''}
            <button class="btn" type="button" data-nav="settings">${icon('database')} 数据接入</button>
          </div>
        </div>
      </div>`;
  }

  function skeletonHTML() {
    return `
      <div class="view-head">
        <div style="flex:1"><div class="skeleton sk-line" style="width:90px;margin-bottom:12px"></div><div class="skeleton sk-line" style="width:260px;height:26px;margin-bottom:10px"></div><div class="skeleton sk-line" style="width:420px"></div></div>
      </div>
      <div class="skeleton" style="height:46px;border-radius:12px;margin-bottom:16px"></div>
      <div class="kpi-grid">${Array.from({ length: 8 }, () => '<div class="skeleton sk-card"></div>').join('')}</div>
      <div class="grid grid-2-1 section-gap"><div class="skeleton sk-chart"></div><div class="skeleton sk-chart"></div></div>
      <div class="grid grid-2-1 section-gap"><div class="skeleton sk-chart"></div><div class="skeleton sk-chart"></div></div>`;
  }

  function errorHTML() {
    return `<div class="error-card">
      <h3>数据加载失败</h3>
      <p>${esc(state.error || '未知错误')}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-primary" type="button" data-action="refresh">${icon('refresh')} 重新加载</button>
        <button class="btn" type="button" data-nav="settings">${icon('database')} 数据接入</button>
      </div>
    </div>`;
  }

  /* ============================== 表格 ============================== */
  function dataTable(id, columns, rows, options = {}) {
    const config = {
      id,
      columns,
      rows: rows || [],
      pageSize: options.pageSize || 10,
      emptyText: options.emptyText || '暂无数据',
      searchPlaceholder: options.searchPlaceholder || '搜索…',
      defaultSort: options.defaultSort || { key: null, dir: 'desc' },
      toolbar: options.toolbar || '',
    };
    TABLE_CONFIGS[id] = config;
    const searchValue = state.tableSearch[id] || '';
    return `<div class="table-card" data-table-card="${id}">
      <div class="table-tools">
        <input class="search" type="search" placeholder="${esc(config.searchPlaceholder)}" value="${esc(searchValue)}" data-search-table="${id}" aria-label="${esc(config.searchPlaceholder)}">
        ${config.toolbar}
      </div>
      <div class="table-wrap">
        <table class="data">
          <thead><tr>${columns.map((column) => tableHeadHTML(id, column)).join('')}</tr></thead>
          <tbody data-table-body="${id}">${tableRowsHTML(id)}</tbody>
        </table>
      </div>
      <div class="table-foot" data-table-foot="${id}">${tableFootHTML(id)}</div>
    </div>`;
  }

  function tableHeadHTML(id, column) {
    const config = TABLE_CONFIGS[id];
    const sort = state.sort[id] || config.defaultSort || {};
    const active = sort.key === column.key;
    const arrow = active ? (sort.dir === 'asc' ? '▲' : '▼') : '↕';
    const sortable = column.sortable !== false && column.key;
    return `<th class="${sortable ? 'sortable' : ''} ${column.align === 'right' ? 'right' : ''}" ${sortable ? `data-sort-table="${id}" data-sort-key="${esc(column.key)}"` : ''} style="${column.width ? `width:${column.width}` : ''}">
      ${esc(column.label)}${sortable ? `<span class="sort-arrow ${active ? 'on' : ''}">${arrow}</span>` : ''}
    </th>`;
  }

  function filteredRows(id) {
    const config = TABLE_CONFIGS[id];
    if (!config) return [];
    let rows = config.rows.slice();
    const query = (state.tableSearch[id] || '').trim().toLowerCase();
    if (query) {
      rows = rows.filter((row) => config.columns.some((column) => {
        if (column.search === false) return false;
        const value = column.searchValue ? column.searchValue(row) : row[column.key];
        return String(value == null ? '' : value).toLowerCase().includes(query);
      }));
    }
    const sort = state.sort[id] || config.defaultSort || {};
    if (sort.key) {
      const column = config.columns.find((item) => item.key === sort.key) || { key: sort.key };
      rows.sort((left, right) => {
        const a = column.sortValue ? column.sortValue(left) : left[sort.key];
        const b = column.sortValue ? column.sortValue(right) : right[sort.key];
        if (typeof a === 'number' && typeof b === 'number') {
          return sort.dir === 'asc' ? a - b : b - a;
        }
        const textA = String(a == null ? '' : a);
        const textB = String(b == null ? '' : b);
        return sort.dir === 'asc' ? textA.localeCompare(textB, 'zh') : textB.localeCompare(textA, 'zh');
      });
    }
    return rows;
  }

  function tableRowsHTML(id) {
    const config = TABLE_CONFIGS[id];
    if (!config) return '';
    const rows = filteredRows(id);
    if (!rows.length) {
      return `<tr class="empty-row"><td colspan="${config.columns.length}">${esc(config.emptyText)}</td></tr>`;
    }
    const page = state.tablePage[id] || 1;
    const pages = Math.max(1, Math.ceil(rows.length / config.pageSize));
    const current = Math.min(Math.max(1, page), pages);
    const start = (current - 1) * config.pageSize;
    return rows.slice(start, start + config.pageSize).map((row, index) => {
      const globalIndex = start + index;
      return `<tr>${config.columns.map((column) => {
        const value = column.render ? column.render(row, globalIndex) : esc(row[column.key]);
        return `<td class="${column.align === 'right' ? 'right' : ''} ${column.className || ''}">${value}</td>`;
      }).join('')}</tr>`;
    }).join('');
  }

  function tableFootHTML(id) {
    const config = TABLE_CONFIGS[id];
    if (!config) return '';
    const rows = filteredRows(id);
    const total = rows.length;
    const pages = Math.max(1, Math.ceil(total / config.pageSize));
    const page = Math.min(Math.max(1, state.tablePage[id] || 1), pages);
    const from = total ? (page - 1) * config.pageSize + 1 : 0;
    const to = Math.min(page * config.pageSize, total);
    let buttons = '';
    const start = Math.max(1, page - 2);
    const end = Math.min(pages, start + 4);
    for (let current = start; current <= end; current += 1) {
      buttons += `<button type="button" class="${current === page ? 'active' : ''}" data-page-table="${id}" data-page="${current}">${current}</button>`;
    }
    return `<span>显示 ${fmtInt(from)}–${fmtInt(to)} / 共 ${fmtInt(total)} 条</span>
      <div class="pager">
        <button type="button" data-page-table="${id}" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>‹</button>
        ${buttons}
        <button type="button" data-page-table="${id}" data-page="${page + 1}" ${page >= pages ? 'disabled' : ''}>›</button>
      </div>`;
  }

  function paintTable(id) {
    const body = document.querySelector(`[data-table-body="${id}"]`);
    const foot = document.querySelector(`[data-table-foot="${id}"]`);
    if (body) body.innerHTML = tableRowsHTML(id);
    if (foot) foot.innerHTML = tableFootHTML(id);
    const config = TABLE_CONFIGS[id];
    const sort = state.sort[id] || (config && config.defaultSort) || {};
    document.querySelectorAll(`[data-sort-table="${id}"]`).forEach((th) => {
      const arrow = th.querySelector('.sort-arrow');
      if (!arrow) return;
      const active = th.dataset.sortKey === sort.key;
      arrow.textContent = active ? (sort.dir === 'asc' ? '▲' : '▼') : '↕';
      arrow.classList.toggle('on', active);
    });
  }

  function meter(value) {
    const width = Math.max(0, Math.min(100, Number(value) || 0));
    return `<span class="meter"><i style="width:${width}%"></i></span>`;
  }

  /* ---------- 具体表格 ---------- */
  function moduleTableHTML() {
    const columns = [
      {
        key: 'name', label: '模块', sortable: true,
        render: (row, index) => `<div class="row-title"><span class="rank ${index < 3 ? 'top' : ''}">${index + 1}</span>${esc(row.name)}</div><div class="row-sub">${fmtInt(row.clicks)} 次点击 · ${fmtInt(row.boards)} 次看板打开</div>`,
        searchValue: (row) => row.name,
      },
      { key: 'pv', label: 'PV', align: 'right', render: (row) => fmtInt(row.pv), sortValue: (row) => row.pv },
      { key: 'uv', label: 'UV', align: 'right', render: (row) => fmtInt(row.uv), sortValue: (row) => row.uv },
      { key: 'penetration', label: '渗透率', align: 'right', render: (row) => `<span class="chip green">${fmtPct(row.penetration)}</span>`, sortValue: (row) => row.penetration },
      { key: 'board_rate', label: '看板打开率', align: 'right', render: (row) => (row.id === 'home' || row.id === 'all' ? '<span class="muted">—</span>' : `<span class="nowrap">${meter(row.board_rate)} ${fmtPct(row.board_rate)}</span>`), sortValue: (row) => row.board_rate },
      { key: 'avg_duration', label: '平均停留', align: 'right', render: (row) => fmtDuration(row.avg_duration), sortValue: (row) => row.avg_duration },
    ];
    return dataTable('modules', columns, state.data.modules, { pageSize: 8, emptyText: '暂无模块数据', defaultSort: { key: 'uv', dir: 'desc' } });
  }

  function boardTableHTML() {
    const columns = [
      {
        key: 'name', label: '看板', sortable: true,
        render: (row, index) => `<div class="row-title"><span class="rank ${index < 3 ? 'top' : ''}">${index + 1}</span>${esc(row.name)}</div><div class="row-sub">${esc(row.module_name)}</div>`,
        searchValue: (row) => `${row.name} ${row.module_name}`,
      },
      { key: 'module_name', label: '模块', render: (row) => `<span class="chip plain">${esc(row.module_name)}</span>`, sortValue: (row) => row.module_name },
      { key: 'opens', label: '打开次数', align: 'right', render: (row) => fmtInt(row.opens), sortValue: (row) => row.opens },
      { key: 'uv', label: '用户数', align: 'right', render: (row) => fmtInt(row.uv), sortValue: (row) => row.uv },
      { key: 'open_rate', label: '打开率', align: 'right', render: (row) => `<span class="nowrap">${meter(row.open_rate)} ${fmtPct(row.open_rate)}</span>`, sortValue: (row) => row.open_rate },
      { key: 'avg_duration', label: '平均停留', align: 'right', render: (row) => fmtDuration(row.avg_duration), sortValue: (row) => row.avg_duration },
      { key: 'trend', label: '趋势', search: false, render: (row) => `<span class="spark-cell">${sparkline(row.trend, '#2f8a6d', 78, 22)}</span>`, csvValue: (row) => (row.trend || []).join(' ') },
    ];
    return dataTable('boards', columns, state.data.boards, { pageSize: 10, searchPlaceholder: '搜索看板 / 模块…', emptyText: '暂无看板打开记录', defaultSort: { key: 'opens', dir: 'desc' } });
  }

  function buttonTableHTML(limit = 50) {
    const columns = [
      {
        key: 'name', label: '按钮', sortable: true,
        render: (row, index) => `<div class="row-title"><span class="rank ${index < 3 ? 'top' : ''}">${index + 1}</span>${esc(row.name)}</div><div class="row-sub">${esc(row.page)}</div>`,
        searchValue: (row) => `${row.name} ${row.page} ${row.module_name}`,
      },
      { key: 'module_name', label: '模块', render: (row) => `<span class="chip plain">${esc(row.module_name)}</span>`, sortValue: (row) => row.module_name },
      { key: 'clicks', label: '点击', align: 'right', render: (row) => fmtInt(row.clicks), sortValue: (row) => row.clicks },
      { key: 'uv', label: '用户', align: 'right', render: (row) => fmtInt(row.uv), sortValue: (row) => row.uv },
      { key: 'ctr', label: 'CTR', align: 'right', render: (row) => `<span class="nowrap">${meter(Math.min(100, row.ctr * 2))} ${fmtPct(row.ctr)}</span>`, sortValue: (row) => row.ctr },
      { key: 'trend', label: '趋势', search: false, render: (row) => `<span class="spark-cell">${sparkline(row.trend, '#d08a3e', 78, 22)}</span>`, csvValue: (row) => (row.trend || []).join(' ') },
    ];
    return dataTable('buttons', columns, state.data.buttons.slice(0, limit), { pageSize: 12, searchPlaceholder: '搜索按钮 / 页面 / 模块…', emptyText: '暂无按钮点击记录', defaultSort: { key: 'clicks', dir: 'desc' } });
  }

  function pagesTableHTML() {
    const columns = [
      {
        key: 'title', label: '页面', sortable: true,
        render: (row) => `<div class="row-title">${esc(row.title)}</div><div class="row-sub">${esc(row.route)}</div>`,
        searchValue: (row) => `${row.title} ${row.route} ${row.module_name}`,
      },
      { key: 'module_name', label: '模块', render: (row) => `<span class="chip plain">${esc(row.module_name)}</span>`, sortValue: (row) => row.module_name },
      { key: 'pv', label: 'PV', align: 'right', render: (row) => fmtInt(row.pv), sortValue: (row) => row.pv },
      { key: 'uv', label: 'UV', align: 'right', render: (row) => fmtInt(row.uv), sortValue: (row) => row.uv },
      { key: 'avg_duration', label: '平均停留', align: 'right', render: (row) => fmtDuration(row.avg_duration), sortValue: (row) => row.avg_duration },
      { key: 'share', label: '占比', align: 'right', render: (row) => `<span class="nowrap">${meter(row.share)} ${fmtPct(row.share)}</span>`, sortValue: (row) => row.share },
    ];
    return dataTable('pages', columns, state.data.pages, { pageSize: 12, searchPlaceholder: '搜索页面 / 路由…', emptyText: '暂无页面访问记录', defaultSort: { key: 'pv', dir: 'desc' } });
  }

  function usersTableHTML() {
    const columns = [
      {
        key: 'name', label: '用户', sortable: true,
        render: (row) => `<div style="display:flex;align-items:center;gap:9px">${avatar(row.name, '', row.avatar_file ? avatarUrl(row.avatar_file) : '')}<div><div class="row-title">${esc(row.name)}</div><div class="row-sub">${esc(row.zone)}</div></div></div>`,
        searchValue: (row) => `${row.name} ${row.email} ${row.role_name} ${row.team_name} ${row.function} ${row.org_function} ${row.zone} ${row.top_module}`,
        csvValue: (row) => row.name,
      },
      { key: 'role_name', label: '角色', render: (row) => roleChip(row.role, row.role_name), sortValue: (row) => row.role_name },
      { key: 'team_name', label: '部门', render: (row) => `<span class="chip plain">${esc(row.team_name)}</span>`, sortValue: (row) => row.team_name },
      { key: 'function', label: '职能', render: (row) => `<span class="chip green">${esc(row.function || '未登记')}</span>`, sortValue: (row) => row.function },
      { key: 'pv', label: 'PV', align: 'right', render: (row) => fmtInt(row.pv), sortValue: (row) => row.pv },
      { key: 'active_days', label: '活跃天数', align: 'right', render: (row) => fmtInt(row.active_days), sortValue: (row) => row.active_days },
      { key: 'boards', label: '看板', align: 'right', render: (row) => fmtInt(row.boards), sortValue: (row) => row.boards },
      { key: 'assistant', label: '小助手', align: 'right', render: (row) => (row.assistant ? fmtInt(row.assistant) : '—'), sortValue: (row) => row.assistant },
      { key: 'top_module', label: '常访模块', render: (row) => `<span class="tiny">${esc(row.top_module)}</span>`, sortValue: (row) => row.top_module },
      { key: 'last_active', label: '最近活跃', align: 'right', render: (row) => `<span class="tiny muted" data-tip="${esc(row.email)}">${esc(row.last_active)}</span>`, sortValue: (row) => row.last_ts },
    ];
    return dataTable('users', columns, state.data.users, { pageSize: 15, searchPlaceholder: '搜索姓名 / 角色 / 部门 / 片区…', emptyText: '暂无用户行为记录', defaultSort: { key: 'pv', dir: 'desc' } });
  }

  function moduleRoleTableHTML() {
    const roles = ROLE_OPTIONS;
    const rows = state.data.module_role;
    const columns = [
      { key: 'module_name', label: '模块', render: (row) => `<div class="row-title">${esc(row.module_name)}</div>`, searchValue: (row) => row.module_name },
      ...roles.map((role) => ({
        key: role.id,
        label: role.label,
        align: 'right',
        search: false,
        render: (row) => {
          const item = row.roles[role.id];
          if (!item) return '<span class="muted">—</span>';
          return `<span class="nowrap"><b>${fmtInt(item.pv)}</b> <span class="tiny muted">PV / ${fmtInt(item.uv)} UV</span></span>`;
        },
        sortValue: (row) => (row.roles[role.id] ? row.roles[role.id].pv : 0),
        csvValue: (row) => (row.roles[role.id] ? row.roles[role.id].pv : 0),
      })),
    ];
    return dataTable('moduleRole', columns, rows, { pageSize: 10, emptyText: '暂无模块角色数据', searchPlaceholder: '搜索模块…' });
  }

  /* ============================== 图表 ============================== */
  function sparkline(values, color = '#176852', width = 92, height = 26) {
    const numbers = (values || []).map((value) => Number(value) || 0);
    if (!numbers.length) numbers.push(0);
    const max = Math.max(...numbers, 1);
    const min = Math.min(...numbers, 0);
    const span = max - min || 1;
    const step = numbers.length > 1 ? width / (numbers.length - 1) : width;
    const points = numbers.map((value, index) => [
      index * step,
      height - 3 - ((value - min) / span) * (height - 6),
    ]);
    const path = points.map((point, index) => `${index ? 'L' : 'M'}${point[0].toFixed(1)},${point[1].toFixed(1)}`).join(' ');
    const area = `${path} L${width},${height} L0,${height} Z`;
    return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true"><path d="${area}" fill="${color}" opacity=".12"/><path d="${path}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  function niceMax(value) {
    if (value <= 0) return 10;
    const power = Math.pow(10, Math.floor(Math.log10(value)));
    const normalized = value / power;
    const nice = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
    return nice * power;
  }

  function smoothPath(points) {
    if (!points.length) return '';
    if (points.length === 1) return `M${points[0][0]},${points[0][1]}`;
    let path = `M${points[0][0]},${points[0][1]}`;
    for (let index = 1; index < points.length; index += 1) {
      const previous = points[index - 1];
      const current = points[index];
      const midX = (previous[0] + current[0]) / 2;
      path += ` C${midX},${previous[1]} ${midX},${current[1]} ${current[0]},${current[1]}`;
    }
    return path;
  }

  function lineChart(series, labels) {
    if (!series.length) {
      return `<div class="empty" style="padding:42px"><div class="empty-icon">${icon('traffic')}</div><p>请选择至少一个指标</p></div>`;
    }
    if (!labels.length) {
      labels = ['—'];
      series = series.map((item) => ({ ...item, values: [0] }));
    }
    const width = 880;
    const height = 286;
    const pad = { left: 46, right: 16, top: 18, bottom: 30 };
    const innerWidth = width - pad.left - pad.right;
    const innerHeight = height - pad.top - pad.bottom;
    const maxValue = Math.max(1, ...series.flatMap((item) => item.values));
    const max = niceMax(maxValue);
    const count = Math.max(labels.length, 2);
    const x = (index) => pad.left + (count === 1 ? 0 : (index / (count - 1)) * innerWidth);
    const y = (value) => pad.top + innerHeight - (value / max) * innerHeight;
    const grid = [0, 0.25, 0.5, 0.75, 1].map((ratio) => {
      const lineY = pad.top + innerHeight - ratio * innerHeight;
      return `<line class="chart-grid" x1="${pad.left}" x2="${width - pad.right}" y1="${lineY}" y2="${lineY}"/><text class="chart-axis" x="${pad.left - 8}" y="${lineY + 3}" text-anchor="end">${fmtInt(max * ratio)}</text>`;
    }).join('');
    const labelStep = Math.max(1, Math.ceil(labels.length / 7));
    const xLabels = labels.map((label, index) => {
      if (index % labelStep !== 0 && index !== labels.length - 1) return '';
      return `<text class="chart-axis" x="${x(index)}" y="${height - 8}" text-anchor="middle">${esc(label)}</text>`;
    }).join('');
    const paths = series.map((item) => {
      const points = item.values.map((value, index) => [x(index), y(value)]);
      const path = smoothPath(points);
      const area = `${path} L${x(points.length - 1)},${pad.top + innerHeight} L${x(0)},${pad.top + innerHeight} Z`;
      const circles = points.map((point, index) => `<circle class="chart-point" cx="${point[0]}" cy="${point[1]}" r="3.2" stroke="${item.color}" data-tip="${esc(labels[index] || '')} · ${item.name}: ${fmtInt(item.values[index])}"/>`).join('');
      return `<path class="chart-area" d="${area}" fill="${item.color}"/><path class="chart-line" d="${path}" stroke="${item.color}"/>${circles}`;
    }).join('');
    return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="访问趋势">${grid}${xLabels}${paths}</svg>`;
  }

  function donutHTML(rows, totalOverride, centerLabel) {
    const items = (rows || []).slice(0, 6);
    if (!items.length) {
      return `<div class="empty"><div class="empty-icon">${icon('audience')}</div><p>暂无角色数据</p></div>`;
    }
    const total = items.reduce((sum, item) => sum + (Number(item.uv) || 0), 0) || 1;
    const centerValue = totalOverride == null ? total : totalOverride;
    const radius = 58;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    const circles = items.map((item, index) => {
      const fraction = (Number(item.uv) || 0) / total;
      const dash = fraction * circumference;
      const circle = `<circle cx="74" cy="74" r="${radius}" fill="none" stroke="${PALETTE_COLORS[index % PALETTE_COLORS.length]}" stroke-width="15" stroke-dasharray="${dash.toFixed(2)} ${(circumference - dash).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" stroke-linecap="butt"/>`;
      offset += dash;
      return circle;
    }).join('');
    return `<div class="donut-wrap">
      <div class="donut">
        <svg viewBox="0 0 148 148" role="img" aria-label="角色分布">${circles}</svg>
        <div class="donut-center"><b>${fmtInt(centerValue)}</b><span>${esc(centerLabel || '用户')}</span></div>
      </div>
      <div class="donut-legend">
        ${items.map((item, index) => `<div class="donut-row"><i class="dot" style="--c:${PALETTE_COLORS[index % PALETTE_COLORS.length]}"></i><span>${esc(item.name)}</span><b>${fmtInt(item.uv)}</b><small>${fmtPct(item.share)}</small></div>`).join('')}
      </div>
    </div>`;
  }

  function functionBarsHTML(rows) {
    const items = (rows || []).filter((row) => (Number(row.uv) || 0) > 0 || (Number(row.roster) || 0) > 0);
    if (!items.length) return '<div class="tiny muted">暂无数据</div>';
    const max = Math.max(1, ...items.map((row) => Number(row.uv) || 0));
    return `<div class="bars">${items.map((row) => {
      const value = Number(row.uv) || 0;
      const roster = Number(row.roster) || 0;
      const width = value ? Math.max(2, (value / max) * 100) : 0;
      const adoption = roster ? fmtPct((value / roster) * 100) : '—';
      const tip = roster
        ? `${row.name} · 名册 ${fmtInt(roster)} 人 · 区间内使用 ${fmtInt(value)} 人 · 覆盖 ${adoption}`
        : `${row.name} · 区间内使用 ${fmtInt(value)} 人`;
      return `<div class="bar-row" data-tip="${esc(tip)}">
        <span class="bar-label">${esc(row.name)}</span>
        <span class="bar-track"><i style="width:${width}%"></i></span>
        <span class="bar-value">${fmtInt(value)}<span class="bar-sub">/${roster ? fmtInt(roster) : '—'}</span></span>
      </div>`;
    }).join('')}</div>`;
  }

  function barsHTML(rows, labelKey, valueKey, suffix) {
    const items = (rows || []).filter((row) => (Number(row[valueKey]) || 0) > 0).slice(0, 8);
    if (!items.length) return '<div class="tiny muted">暂无数据</div>';
    const max = Math.max(1, ...items.map((row) => Number(row[valueKey]) || 0));
    return `<div class="bars">${items.map((row) => {
      const value = Number(row[valueKey]) || 0;
      const width = Math.max(2, (value / max) * 100);
      const label = row[labelKey] || row.name || row.id || '—';
      return `<div class="bar-row" data-tip="${esc(label)} · ${fmtInt(value)} ${esc(suffix || '')}">
        <span class="bar-label">${esc(label)}</span>
        <span class="bar-track"><i style="width:${width}%"></i></span>
        <span class="bar-value">${fmtInt(value)}</span>
      </div>`;
    }).join('')}</div>`;
  }

  function funnelHTML(steps) {
    if (!steps || !steps.length) return '<div class="tiny muted">暂无漏斗数据</div>';
    const max = Math.max(1, ...steps.map((step) => step.users));
    return `<div class="funnel">${steps.map((step) => {
      const width = Math.max(4, (step.users / max) * 100);
      return `<div class="funnel-step">
        <span class="funnel-name">${esc(step.step)}</span>
        <span class="funnel-track"><i style="width:${width}%"></i></span>
        <span class="funnel-num"><b>${fmtInt(step.users)}</b> · ${fmtPct(step.rate)}</span>
      </div>`;
    }).join('')}</div>`;
  }

  /* ============================== 导出 ============================== */
  function exportCurrent() {
    const mapping = { overview: 'buttons', traffic: 'pages', modules: 'boards', actions: 'buttons', audience: 'users' };
    const id = mapping[state.tab];
    if (!id || !TABLE_CONFIGS[id]) {
      toast('当前页面暂无可导出的明细表', 'err');
      return;
    }
    const config = TABLE_CONFIGS[id];
    const rows = filteredRows(id);
    const columns = config.columns.filter((column) => column.csv !== false);
    const lines = [columns.map((column) => column.label)];
    rows.forEach((row) => {
      lines.push(columns.map((column) => {
        let value;
        if (column.csvValue) value = column.csvValue(row);
        else if (column.key) value = row[column.key];
        else value = '';
        return `"${String(value == null ? '' : value).replace(/"/g, '""').replace(/\n/g, ' ')}"`;
      }));
    });
    const csv = '\ufeff' + lines.map((line) => line.join(',')).join('\n');
    const filename = `运营分析-${state.tab}-${state.start}-${state.end}.csv`;
    download(new Blob([csv], { type: 'text/csv;charset=utf-8' }), filename);
    toast('已导出当前表格');
  }

  /* ============================== 交互 ============================== */
  function setTab(tab) {
    if (!TAB_META[tab] || state.tab === tab) return;
    state.tab = tab;
    state.customOpen = false;
    updateUrl();
    renderCurrent();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setPreset(preset) {
    if (!PRESETS.some((item) => item.id === preset)) return;
    state.preset = preset;
    const range = rangeFor(preset);
    state.start = range.start;
    state.end = range.end;
    state.customOpen = false;
    loadOverview();
  }

  function applyCustomRange() {
    const start = document.querySelector('#customStart');
    const end = document.querySelector('#customEnd');
    if (!start || !end) return;
    if (!start.value || !end.value) {
      toast('请选择开始和结束日期', 'err');
      return;
    }
    if (start.value > end.value) {
      toast('开始日期不能晚于结束日期', 'err');
      return;
    }
    state.preset = 'custom';
    state.start = start.value;
    state.end = end.value;
    state.customOpen = false;
    loadOverview();
  }

  function resetFilters() {
    state.filters = { role: '', team: '', module: '', zone: '', function: '' };
    state.tableSearch = {};
    state.tablePage = {};
    loadOverview();
  }

  function startAuto() {
    if (state.timer) {
      clearInterval(state.timer);
      state.timer = null;
    }
    if (!state.autoRefresh) return;
    state.timer = setInterval(() => {
      if (!document.hidden) loadOverview({ silent: true });
    }, 30000);
  }

  function toggleAuto() {
    state.autoRefresh = !state.autoRefresh;
    startAuto();
    toast(state.autoRefresh ? '已开启 30 秒自动刷新' : '已关闭自动刷新');
    updateChrome();
    if (state.tab === 'live') renderCurrent();
  }

  /* ============================== 命令面板 ============================== */
  function paletteItems() {
    const items = [];
    NAV_ITEMS.forEach((item) => items.push({ action: 'nav', arg: item.id, icon: item.icon, label: `前往${item.label}`, hint: '视图' }));
    PRESETS.forEach((item) => items.push({ action: 'preset', arg: item.id, icon: 'calendar', label: `切换时间范围：${item.label}`, hint: '时间' }));
    items.push({ action: 'refresh', icon: 'refresh', label: '刷新当前数据', hint: '⌘R' });
    items.push({ action: 'export', icon: 'download', label: '导出当前表格 CSV', hint: '导出' });
    items.push({ action: 'auto', icon: 'live', label: '开启 / 关闭自动刷新', hint: '30s' });
    items.push({ action: 'settings', icon: 'settings', label: '打开数据接入', hint: '设置' });
    return items;
  }

  function openPalette() {
    if (state.paletteOpen) return;
    state.paletteOpen = true;
    state.paletteQuery = '';
    const items = paletteItems();
    const wrapper = document.createElement('div');
    wrapper.className = 'palette-mask';
    wrapper.id = 'paletteMask';
    wrapper.innerHTML = `<div class="palette">
      <input class="palette-input" id="paletteInput" placeholder="输入命令：总览 / 用户 / 近7天 / 刷新 / 导出…" autocomplete="off">
      <div class="palette-list" id="paletteList">${paletteItemsHTML(items, '')}</div>
      <div class="palette-foot"><span><kbd>↑</kbd><kbd>↓</kbd> 选择</span><span><kbd>Enter</kbd> 执行</span><span><kbd>Esc</kbd> 关闭</span></div>
    </div>`;
    document.body.appendChild(wrapper);
    const input = document.querySelector('#paletteInput');
    if (input) {
      input.focus();
      input.addEventListener('input', () => {
        state.paletteQuery = input.value;
        renderPaletteList();
      });
      input.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') closePalette();
        if (event.key === 'Enter') {
          const first = document.querySelector('#paletteList [data-palette-action]');
          if (first) first.click();
        }
      });
    }
    wrapper.addEventListener('click', (event) => {
      if (event.target === wrapper) closePalette();
    });
  }

  function paletteItemsHTML(items, query) {
    const normalized = String(query || '').trim().toLowerCase();
    const filtered = normalized
      ? items.filter((item) => `${item.label} ${item.hint}`.toLowerCase().includes(normalized))
      : items;
    if (!filtered.length) return '<div class="empty" style="padding:20px"><p>没有匹配的命令</p></div>';
    return filtered.map((item) => `<button class="palette-item" type="button" data-palette-action="${item.action}" data-palette-arg="${esc(item.arg || '')}">${icon(item.icon)}<b>${esc(item.label)}</b><span>${esc(item.hint)}</span></button>`).join('');
  }

  function renderPaletteList() {
    const list = document.querySelector('#paletteList');
    if (list) list.innerHTML = paletteItemsHTML(paletteItems(), state.paletteQuery);
  }

  function closePalette() {
    state.paletteOpen = false;
    const mask = document.querySelector('#paletteMask');
    if (mask) mask.remove();
  }

  function runPaletteAction(action, arg) {
    closePalette();
    if (action === 'nav') setTab(arg);
    else if (action === 'preset') setPreset(arg);
    else if (action === 'refresh') loadOverview();
    else if (action === 'export') exportCurrent();
    else if (action === 'auto') toggleAuto();
    else if (action === 'settings') setTab('settings');
  }

  /* ============================== 事件绑定 ============================== */
  function initGlobalEvents() {
    document.addEventListener('click', (event) => {
      const actionEl = event.target.closest('[data-action]');
      if (actionEl) {
        const action = actionEl.dataset.action;
        if (action === 'login') {
          window.location.href = '/api/auth/lark/login?redirect=/admin';
          return;
        }
        if (action === 'relogin' || action === 'logout') {
          localStorage.removeItem(TOKEN_KEY);
          window.location.href = '/admin';
          return;
        }
        if (action === 'refresh') { loadOverview(); return; }
        if (action === 'palette') { openPalette(); return; }
        if (action === 'toggle-custom') { state.customOpen = !state.customOpen; renderCurrent(); return; }
        if (action === 'apply-custom') { applyCustomRange(); return; }
        if (action === 'reset-filters') { resetFilters(); return; }
        if (action === 'export') { exportCurrent(); return; }
        if (action === 'toggle-auto') { toggleAuto(); return; }
        if (action === 'close-palette') { closePalette(); return; }
      }

      const paletteEl = event.target.closest('[data-palette-action]');
      if (paletteEl) {
        runPaletteAction(paletteEl.dataset.paletteAction, paletteEl.dataset.paletteArg);
        return;
      }

      const navEl = event.target.closest('[data-nav]');
      if (navEl) { setTab(navEl.dataset.nav); return; }

      const presetEl = event.target.closest('[data-preset]');
      if (presetEl) { setPreset(presetEl.dataset.preset); return; }

      const seriesEl = event.target.closest('[data-series]');
      if (seriesEl) {
        const key = seriesEl.dataset.series;
        state.series[key] = !state.series[key];
        renderCurrent();
        return;
      }

      const liveFilterEl = event.target.closest('[data-live-filter]');
      if (liveFilterEl) {
        state.liveFilter = liveFilterEl.dataset.liveFilter;
        renderCurrent();
        return;
      }

      const copyEl = event.target.closest('[data-copy]');
      if (copyEl) {
        copyText(copyEl.dataset.copy);
        return;
      }

      const sortEl = event.target.closest('[data-sort-table]');
      if (sortEl) {
        const id = sortEl.dataset.sortTable;
        const key = sortEl.dataset.sortKey;
        const current = state.sort[id] || (TABLE_CONFIGS[id] && TABLE_CONFIGS[id].defaultSort) || {};
        state.sort[id] = { key, dir: current.key === key && current.dir === 'desc' ? 'asc' : 'desc' };
        state.tablePage[id] = 1;
        paintTable(id);
        return;
      }

      const pageEl = event.target.closest('[data-page-table]');
      if (pageEl && !pageEl.disabled) {
        const id = pageEl.dataset.pageTable;
        state.tablePage[id] = Number(pageEl.dataset.page) || 1;
        paintTable(id);
      }
    });

    document.addEventListener('input', (event) => {
      const searchEl = event.target.closest('[data-search-table]');
      if (searchEl) {
        const id = searchEl.dataset.searchTable;
        state.tableSearch[id] = searchEl.value;
        state.tablePage[id] = 1;
        paintTable(id);
      }
    });

    document.addEventListener('change', (event) => {
      const filterEl = event.target.closest('[data-filter]');
      if (filterEl) {
        state.filters[filterEl.dataset.filter] = filterEl.value;
        state.tablePage = {};
        clearTimeout(filterTimer);
        filterTimer = setTimeout(() => loadOverview({ silent: true }), 120);
      }
    });

    document.addEventListener('keydown', (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openPalette();
      }
      if (event.key === 'Escape' && state.paletteOpen) closePalette();
      if (event.key === 'Escape' && state.customOpen) {
        state.customOpen = false;
        renderCurrent();
      }
    });
  }

  function initTooltip() {
    const tooltip = document.querySelector('#tooltip');
    if (!tooltip) return;
    document.addEventListener('mouseover', (event) => {
      const target = event.target.closest('[data-tip]');
      if (!target) return;
      tooltip.textContent = target.dataset.tip;
      tooltip.hidden = false;
      positionTooltip(event);
    });
    document.addEventListener('mousemove', (event) => {
      if (tooltip.hidden) return;
      positionTooltip(event);
    });
    document.addEventListener('mouseout', (event) => {
      if (!event.target.closest('[data-tip]')) return;
      tooltip.hidden = true;
    });
    function positionTooltip(event) {
      tooltip.style.left = `${event.clientX}px`;
      tooltip.style.top = `${event.clientY - 10}px`;
    }
  }

  function roleLabel(role) {
    return { admin: '管理员', cm: '客户经理', bdm: 'BDM', viewer: '访客' }[role] || role || '—';
  }

  // 当前登录人展示口径：白名单成员统一显示「管理员」，不再显示其组织角色
  function displayRole(user) {
    if (user && user.analytics_admin) return 'admin';
    return (user && user.role) || '';
  }

  function teamLabel(team) {
    return { biz: '业务', coop: '合作', ops: '运营', sales: '销售', mkt: '市场' }[team] || team || '未登记';
  }

  boot();
})();
