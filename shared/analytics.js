/**
 * 门户行为埋点 —— 原生版与 Vue 版共用（双站单一真源）
 *
 * 初始化时必须传入 authClient（同一模块实例）：
 *   - Vue：main.js 里 import { authClient } from '@shared/auth-client.js'，再 initAnalytics({ authClient })
 *   - 原生：index.html 末尾的 module script 用与主脚本完全相同的 ?v= 版本 import authClient，
 *          再 initAnalytics({ authClient })，否则会拿到第二个模块实例、永远看不到登录态。
 *
 * 采集范围：
 * - page_view / page_leave：hash 路由变化与页面停留；
 * - board_open：页内 iframe 看板真实加载（Aily / 反馈表单除外）；
 * - button_click / nav_click / tab_click：按钮、导航、页签；
 * - link_open：跳转源平台 / 新标签外链；
 * - search：全局搜索回车或点击搜索结果；
 * - assistant_open / feedback_open：小助手与反馈入口。
 *
 * 约束：
 * - 只在登录后上报，后端 /api/track 会从 JWT 补齐姓名 / 角色 / 团队 / 片区；
 * - 不采集输入内容、不采集聊天内容、不采集跨域 iframe 内部行为；
 * - 8 秒或 20 条批量上报，页面隐藏 / 卸载时尽力 flush，失败静默不阻断门户；
 * - 所有事件都带 session，便于后台做会话去重与跳出率。
 */
let auth = null;

const SESSION_KEY = 'zzb_analytics_session';
const FLUSH_INTERVAL_MS = 8000;
const MAX_QUEUE = 240;
const MAX_BATCH = 100;

let started = false;
let initialized = false;
let flushTimer = null;
let flushDebounce = null;
let queue = [];
let lastRoute = '';
let lastTitle = '';
let pageEnteredAt = 0;
let initialReferrer = '';
let observer = null;
let currentUserId = null;

function randomId() {
  try {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID().replace(/-/g, '').slice(0, 18);
  } catch (_) {
    // ignore
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

function sessionId() {
  try {
    let value = sessionStorage.getItem(SESSION_KEY);
    if (!value) {
      value = randomId();
      sessionStorage.setItem(SESSION_KEY, value);
    }
    return value;
  } catch (_) {
    return randomId();
  }
}

function currentRoute() {
  const raw = (window.location.hash || '').replace(/^#/, '');
  if (!raw) return '/home';
  if (raw.startsWith('/')) return raw.split('?')[0] || '/home';
  return `/${raw}`.split('?')[0];
}

function moduleOf(route) {
  const parts = String(route || '').split('/').filter(Boolean);
  return parts[0] || 'home';
}

function currentTitle() {
  const breadcrumbCurrent = document.querySelector('#crumb b, .crumb b');
  if (breadcrumbCurrent && breadcrumbCurrent.textContent && breadcrumbCurrent.textContent.trim()) {
    return breadcrumbCurrent.textContent.trim().slice(0, 80);
  }
  const breadcrumb = document.querySelector('#crumb, .crumb');
  if (breadcrumb && breadcrumb.textContent) {
    const parts = breadcrumb.textContent.split('/').map((part) => part.trim()).filter(Boolean);
    if (parts.length) return parts[parts.length - 1].slice(0, 80);
  }
  const heading = document.querySelector('h1, .hero h2, .hero h1');
  if (heading && heading.textContent && heading.textContent.trim()) {
    return heading.textContent.trim().slice(0, 80);
  }
  return (document.title || '浙中北数据中心').slice(0, 80);
}

function deviceType() {
  const width = window.innerWidth || 0;
  const ua = navigator.userAgent || '';
  if (/iPad|Tablet/i.test(ua) || (width >= 680 && width <= 1024 && /Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'tablet';
  if (width <= 680 || /Mobi|Android|iPhone/i.test(ua)) return 'mobile';
  return 'desktop';
}

function referrerHost() {
  try {
    return document.referrer ? new URL(document.referrer).host.slice(0, 120) : '';
  } catch (_) {
    return '';
  }
}

function cleanText(value, max = 80) {
  return String(value == null ? '' : value)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function buttonLabel(element) {
  if (!element) return '';
  const explicit = element.getAttribute('data-track');
  if (explicit) return cleanText(explicit, 80);

  const aria = element.getAttribute('aria-label');
  if (aria) return cleanText(aria, 80);

  const title = element.getAttribute('title');
  if (title) return cleanText(title, 80);

  const text = cleanText(element.innerText || element.textContent || '', 80);
  if (text) return text;

  const id = element.id;
  if (id) return cleanText(id, 80);

  const className = typeof element.className === 'string' ? element.className : '';
  const firstClass = className.split(/\s+/).filter(Boolean)[0];
  return firstClass ? cleanText(firstClass, 80) : element.tagName.toLowerCase();
}

function isTrackableElement(element) {
  if (!element || element.nodeType !== 1) return false;
  if (element.closest('[data-no-track]')) return false;
  if (element.closest('#ass-pop, .ass-pop')) return false;
  const tag = element.tagName.toLowerCase();
  if (['input', 'select', 'textarea', 'option', 'label'].includes(tag)) return false;
  return true;
}

function track(type, payload = {}, override = null) {
  if (!started || !auth || !auth.user) return;
  const route = override && override.route ? override.route : currentRoute();
  const title = override && override.title ? override.title : currentTitle();
  const event = {
    type,
    ts: Date.now(),
    route,
    module: moduleOf(route),
    page_title: title,
    session: sessionId(),
    device: deviceType(),
    referrer: initialReferrer,
    ...payload,
  };
  if (event.target) event.target = cleanText(event.target, 160);
  if (event.target_type) event.target_type = cleanText(event.target_type, 40);
  if (event.action) event.action = cleanText(event.action, 40);
  if (event.duration_ms) event.duration_ms = Math.max(0, Math.min(7200000, Math.round(event.duration_ms)));

  queue.push(event);
  if (queue.length > MAX_QUEUE) queue = queue.slice(queue.length - MAX_QUEUE);
  if (queue.length >= 20) {
    flush();
    return;
  }
  // 页面访问 / 看板打开 / 外链跳转立即发送，避免后台标签页定时器被节流导致丢事件；
  // 普通点击 1.2s 合并发送，减少请求数。
  const important = ['page_view', 'page_leave', 'board_open', 'link_open'].includes(type);
  if (important) {
    flush();
    return;
  }
  scheduleFlush(1200);
}

function scheduleFlush(delay) {
  if (flushDebounce) clearTimeout(flushDebounce);
  flushDebounce = setTimeout(() => {
    flushDebounce = null;
    flush();
  }, delay);
}

function flush() {
  if (flushDebounce) {
    clearTimeout(flushDebounce);
    flushDebounce = null;
  }
  if (!queue.length || !started || !auth || !auth.user) return;
  const base = auth.baseURL;
  const token = auth.token;
  if (!base || !token) return;

  const batch = queue.splice(0, MAX_BATCH);
  const body = JSON.stringify({ events: batch });
  try {
    fetch(`${base}/api/track`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body,
      keepalive: true,
    }).catch(() => {
      // 网络失败不重试堆积：埋点不能影响门户主流程
    });
  } catch (_) {
    // ignore
  }
}

function enterPage() {
  const route = currentRoute();
  if (route === lastRoute) return;
  lastRoute = route;
  lastTitle = currentTitle();
  pageEnteredAt = Date.now();
  track('page_view', {}, { route, title: lastTitle });
}

function leavePage() {
  if (!lastRoute) return;
  const duration = pageEnteredAt ? Date.now() - pageEnteredAt : 0;
  track('page_leave', { duration_ms: duration }, { route: lastRoute, title: lastTitle });
  lastRoute = '';
  lastTitle = '';
  pageEnteredAt = 0;
}

function handleClick(event) {
  const target = event.target;
  if (!target || target.nodeType !== 1) return;
  if (!isTrackableElement(target)) return;

  const assistant = target.closest('#ass-btn, .ass-btn');
  if (assistant) {
    track('assistant_open', { target: '浙骁龙小助手', target_type: 'assistant', action: 'open' });
    return;
  }

  const feedback = target.closest('.top-feedback') ||
    target.closest('button, a, [role="button"]');
  if (feedback && /来提建议/.test(cleanText(feedback.innerText || feedback.textContent || '', 60))) {
    track('feedback_open', { target: '来提建议', target_type: 'button', action: 'open' });
    return;
  }

  const searchResult = target.closest('.hs-item');
  if (searchResult) {
    track('search', {
      target: '搜索结果',
      target_type: 'search',
      action: 'select',
      meta: { query_len: 0 },
    });
    return;
  }

  const element = target.closest('a, button, [role="button"], [data-track]');
  if (!element) return;
  if (!isTrackableElement(element)) return;

  const tag = element.tagName.toLowerCase();
  const href = element.getAttribute('href') || '';
  const isExternal = /^https?:\/\//i.test(href) && !href.startsWith(window.location.origin);
  const isNav = element.classList.contains('navbutton') || Boolean(element.closest('.sidebar nav, .rail-nav'));
  const isTab = /(^|[-_])(tab|subtab|pf-tab|pc-subtab|pc-tab)([-_]|$)/i.test(String(element.className || '')) ||
    element.getAttribute('role') === 'tab';

  let type = 'button_click';
  let action = 'click';
  if (isExternal) {
    type = 'link_open';
    action = 'link_open';
  } else if (isNav) {
    type = 'nav_click';
    action = 'nav_click';
  } else if (isTab) {
    type = 'tab_click';
    action = 'tab_click';
  }

  const label = buttonLabel(element);
  if (!label) return;
  if (/来提建议/.test(label)) {
    track('feedback_open', { target: label, target_type: 'button', action: 'open' });
    return;
  }

  track(type, {
    target: label,
    target_type: tag === 'a' ? 'link' : 'button',
    action,
    meta: href ? { href: href.slice(0, 200) } : {},
  });
}

function handleSearchKeydown(event) {
  if (event.key !== 'Enter') return;
  const input = event.target;
  if (!input || !input.matches) return;
  if (!input.matches('input, textarea')) return;
  const placeholder = input.getAttribute('placeholder') || '';
  const inSearch = Boolean(input.closest('.top-search, .search, [class*="search"]')) || /搜索/.test(placeholder);
  if (!inSearch) return;
  track('search', {
    target: '全局搜索',
    target_type: 'search',
    action: 'submit',
    meta: { query_len: String(input.value || '').length },
  });
}

function boardTitle(iframe) {
  const explicit = iframe.getAttribute('title');
  if (explicit && explicit.trim()) return cleanText(explicit, 80);

  const container = iframe.closest('.pc-dashstage, .pf-frame, .pf-panel, [class*="stage"], [class*="panel"], section, .card');
  const heading = container && container.querySelector('h2, h3, .pf-title, .card-title, .pc-title');
  const text = heading && heading.textContent ? cleanText(heading.textContent, 80) : '';
  if (text) return text;

  const activeTab = document.querySelector('.pc-subtab.active, .pf-tab.active, .hn-tab.active, [role="tab"][aria-selected="true"], [data-sub].active');
  if (activeTab && activeTab.textContent) {
    return cleanText(`${activeTab.textContent.trim()} · 看板`, 80);
  }

  return cleanText(`${currentTitle()} · 看板`, 80);
}

function trackIframe(iframe) {
  if (!iframe || iframe.dataset.zzbTracked === '1') return;
  iframe.dataset.zzbTracked = '1';
  iframe.addEventListener('load', () => {
    const src = iframe.getAttribute('src') || iframe.src || '';
    if (!src || src === 'about:blank') return;
    if (/aily\.feishu\.cn|feedback|share\/base\/form/i.test(src)) return;
    if (iframe.offsetWidth < 60 || iframe.offsetHeight < 60) return;
    const last = Number(iframe.dataset.zzbTrackedAt || 0);
    if (Date.now() - last < 3000) return;
    iframe.dataset.zzbTrackedAt = String(Date.now());
    track('board_open', {
      target: boardTitle(iframe),
      target_type: 'board',
      action: 'open',
      meta: { src: src.slice(0, 200) },
    });
  });
  if (iframe.getAttribute('src') && iframe.offsetWidth > 60 && iframe.offsetHeight > 60) {
    // 已加载完成的 iframe 不会再次触发 load，补记一次（延迟等待布局稳定）
    setTimeout(() => {
      const last = Number(iframe.dataset.zzbTrackedAt || 0);
      if (Date.now() - last < 3000) return;
      iframe.dataset.zzbTrackedAt = String(Date.now());
      track('board_open', {
        target: boardTitle(iframe),
        target_type: 'board',
        action: 'open',
        meta: { src: (iframe.getAttribute('src') || '').slice(0, 200) },
      });
    }, 800);
  }
}

function observeIframes() {
  document.querySelectorAll('iframe').forEach(trackIframe);
  if (observer) observer.disconnect();
  observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (!node || node.nodeType !== 1) return;
        if (node.tagName === 'IFRAME') trackIframe(node);
        else if (node.querySelectorAll) node.querySelectorAll('iframe').forEach(trackIframe);
      });
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

function start() {
  if (started || !auth) return;
  if (navigator.doNotTrack === '1') return;
  started = true;
  currentUserId = auth.user ? auth.user.email : '';
  initialReferrer = referrerHost();
  observeIframes();
  // 等路由/面包屑渲染稳定后再记首个 page_view，避免 Vue 初始重定向产生重复
  setTimeout(enterPage, 260);
  flushTimer = setInterval(flush, FLUSH_INTERVAL_MS);
}

function stop() {
  if (!started) return;
  leavePage();
  flush();
  started = false;
  currentUserId = null;
  if (flushTimer) {
    clearInterval(flushTimer);
    flushTimer = null;
  }
  if (flushDebounce) {
    clearTimeout(flushDebounce);
    flushDebounce = null;
  }
  if (observer) {
    observer.disconnect();
    observer = null;
  }
}

/**
 * 双站统一初始化入口：原生版在 </body> 前调用，Vue 版在 main.js 挂载后调用。
 * 已登录立即开始；未登录等待 authClient 的状态变化；登出自动停止。
 */
export function initAnalytics(options = {}) {
  if (typeof window === 'undefined' || initialized) return;
  if (!options.authClient) return;
  auth = options.authClient;
  initialized = true;

  window.addEventListener('hashchange', () => {
    leavePage();
    setTimeout(enterPage, 30);
  });
  window.addEventListener('pagehide', () => {
    leavePage();
    flush();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
  document.addEventListener('click', handleClick, true);
  document.addEventListener('keydown', handleSearchKeydown, true);

  auth.subscribe((snapshot) => {
    const email = snapshot.user ? snapshot.user.email : '';
    if (snapshot.user && !started) {
      start();
    } else if (!snapshot.user && started) {
      stop();
    } else if (snapshot.user && started && email && currentUserId && email !== currentUserId) {
      // 同页切换账号：先结旧会话，再以新身份开始
      stop();
      setTimeout(start, 50);
    }
  });

  if (auth.user) start();
}
