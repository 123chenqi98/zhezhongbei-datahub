/**
 * 登录过渡工具 —— 原生版与 Vue 版共用（双站单源）
 *
 * 职责：
 * - mountBootLoader：飞书回跳 / 刷新验票与数据装载期间的品牌 loading 遮罩（与登录闸门同系墨绿视觉）
 * - playGateExit：遮罩（或闸门）淡出退出，结束后移除节点
 * - markShellEnter：主壳 .shell 淡入上移动画
 *
 * 样式随模块一次性注入 <head>，两站视觉同源；prefers-reduced-motion 下全部动效降级为瞬时切换。
 */

const STYLE_ID = 'zzb-auth-gate-style';
const LS_TOKEN_KEY = 'zzb_token';
const DOOR_MS = 2200;

function doorOrnament(viewBox, transform, paths) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><g transform="${transform}" fill="none" stroke="#e4c680" stroke-linecap="round" stroke-linejoin="round">${paths}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

function doorCorner(transform) {
  return doorOrnament('0 0 80 80', transform, `
    <path opacity=".58" d="M3 76V24C3 12 12 3 24 3h52M8 64V24c0-9 7-16 16-16h40"/>
    <path opacity=".84" stroke-width="1.4" d="M15 52c0-12 5-18 13-21 6-2 10 1 10 5 0 5-5 7-8 4m-15 12C15 30 30 15 52 15m0 0c-12 0-18 5-21 13-2 6 1 10 5 10 5 0 7-5 4-8"/>
    <path opacity=".72" d="M16 16q10 0 11 11-11-1-11-11Z"/>
    <circle cx="48" cy="23" r="1.5" fill="#e4c680" stroke="none" opacity=".7"/>
    <circle cx="23" cy="48" r="1.5" fill="#e4c680" stroke="none" opacity=".7"/>`);
}

function doorCloud(transform = '') {
  return doorOrnament('0 0 320 164', transform, `
    <path opacity=".72" stroke-width="1.7" d="M16 112h91c14 0 23-8 23-19 0-9-7-15-15-15-7 0-12 4-12 10 0 5 4 8 8 8m-72 4h50c4-17 17-29 34-29 5 0 9 1 13 3 5-20 22-34 43-34 19 0 34 11 40 27 6-3 12-5 19-5 20 0 36 13 39 31h27"/>
    <path opacity=".55" stroke-width="1.3" d="M145 106h91c12 0 20-6 20-15s-7-15-15-15c-7 0-12 4-12 9 0 4 3 7 7 7m-96 29h135m-225 8h67m60-63c6-6 15-6 22 0"/>
    <path opacity=".44" stroke-width="1.2" d="M177 25q15-4 27 2m-60 6h-26m-13 0H92m197 76h16m-102 25h25"/>
    <path opacity=".72" fill="#e4c680" stroke="none" d="m74 56 3 5 5 3-5 3-3 5-3-5-5-3 5-3Zm199-14 2 4 4 2-4 2-2 4-2-4-4-2 4-2Z"/>`);
}

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && !!window.matchMedia
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const CSS = `
.zzb-boot{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:24px;
 background:radial-gradient(1200px 600px at 75% -10%,rgba(40,101,77,.55),transparent 60%),radial-gradient(900px 500px at 10% 110%,rgba(23,104,82,.35),transparent 55%),#0d2d28;
 opacity:1;transition:opacity .42s ease}
.zzb-boot.is-leaving{opacity:0;pointer-events:none}
.zzb-boot--door{background:transparent;overflow:hidden;isolation:isolate;--door-time:${DOOR_MS}ms}
.zzb-boot--door::before,.zzb-boot--door::after{content:"";position:absolute;inset:0 auto 0 0;width:calc(50% + .5px);
 --door-inset:clamp(12px,3vw,44px);--corner:clamp(38px,8vw,84px);--grain:90deg;
 --cloud:${doorCloud()};--cloud-x:31%;
 --gold:rgba(214,182,108,.32);--inner-edge:right;
 background:
 ${doorCorner('')} left var(--door-inset) top var(--door-inset)/var(--corner) var(--corner) no-repeat,
 ${doorCorner('rotate(90 40 40)')} right var(--door-inset) top var(--door-inset)/var(--corner) var(--corner) no-repeat,
 ${doorCorner('rotate(270 40 40)')} left var(--door-inset) bottom var(--door-inset)/var(--corner) var(--corner) no-repeat,
 ${doorCorner('rotate(180 40 40)')} right var(--door-inset) bottom var(--door-inset)/var(--corner) var(--corner) no-repeat,
 var(--cloud) var(--cloud-x) 68%/min(76%,440px) auto no-repeat,
 linear-gradient(transparent,var(--gold) 26%,var(--gold) 74%,transparent) var(--inner-edge) center/1px 100% no-repeat,
 linear-gradient(var(--grain),#0d2d28 0%,#17483b 78%,#254c3e 99%,#758066 100%);z-index:1}
.zzb-boot--door::after{inset:0 0 0 auto;--grain:270deg;--inner-edge:left;--cloud:${doorCloud('translate(320 0) scale(-1 1)')};--cloud-x:69%}
.zzb-boot--door .zzb-boot-card{position:relative;z-index:2}
.zzb-boot-light{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 48%,#fff4cf 0%,rgba(245,221,168,.78) 42%,rgba(235,205,151,.22) 90%)}
.zzb-boot--door.is-leaving{opacity:1;pointer-events:auto;animation:zzb-door-end var(--door-time) linear both}
.zzb-boot--door.is-leaving::before,.zzb-boot--door.is-leaving::after{animation:zzb-door-open var(--door-time) cubic-bezier(.45,.03,.18,1) both;--slide:-101%}
.zzb-boot--door.is-leaving::after{--slide:101%}
.zzb-boot--door.is-leaving .zzb-boot-card{animation:zzb-card-away .38s ease-out both}
.zzb-boot--door.is-leaving .zzb-boot-light{animation:zzb-daybreak var(--door-time) ease-out both}
@keyframes zzb-card-away{to{opacity:0;transform:translateY(-4px)}}
@keyframes zzb-door-open{0%,7%{transform:translateX(0)}100%{transform:translateX(var(--slide))}}
@keyframes zzb-daybreak{0%,16%{opacity:.93}55%{opacity:.44}100%{opacity:0}}
@keyframes zzb-door-end{0%,88%{opacity:1}100%{opacity:0}}
.zzb-boot-card{display:flex;flex-direction:column;align-items:center;text-align:center;animation:zzb-boot-pop .5s cubic-bezier(.22,.61,.36,1) backwards}
.zzb-boot-art{position:relative;width:88px;height:88px;border-radius:50%;margin-bottom:18px}
.zzb-boot-art img{width:100%;height:100%;object-fit:cover;border-radius:50%;border:2px solid rgba(243,242,223,.35);box-shadow:0 8px 24px rgba(0,0,0,.3);background:#f3f2df}
.zzb-boot-ring{position:absolute;inset:-9px;border-radius:50%;border:2px solid rgba(243,242,223,.16);border-top-color:#f3f2df;animation:zzb-boot-spin .9s linear infinite}
.zzb-boot-title{margin:0 0 8px;color:#f3f2df;font-size:17px;font-weight:700;letter-spacing:2px}
.zzb-boot-msg{margin:0;color:#89ac9a;font-size:12.5px;letter-spacing:.5px;display:flex;align-items:center;gap:6px}
.zzb-boot-dots{display:inline-flex;gap:4px}
.zzb-boot-dots i{width:4px;height:4px;border-radius:50%;background:#89ac9a;animation:zzb-boot-blink 1.2s infinite}
.zzb-boot-dots i:nth-child(2){animation-delay:.2s}
.zzb-boot-dots i:nth-child(3){animation-delay:.4s}
@keyframes zzb-boot-spin{to{transform:rotate(360deg)}}
@keyframes zzb-boot-blink{0%,80%,100%{opacity:.25}40%{opacity:1}}
@keyframes zzb-boot-pop{from{opacity:0;transform:translateY(12px) scale(.97)}to{opacity:1;transform:none}}
.zzb-shell-in{animation:zzb-shell-enter .52s cubic-bezier(.22,.61,.36,1) backwards}
@keyframes zzb-shell-enter{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@media(max-width:680px){.zzb-boot-title{font-size:15px;letter-spacing:1px}.zzb-boot-art{width:78px;height:78px}}
@media(prefers-reduced-motion:reduce){
 .zzb-boot-card,.zzb-boot-ring,.zzb-boot-dots i,.zzb-shell-in{animation:none!important}
 .zzb-boot,.zzb-boot--door.is-leaving,.zzb-boot--door.is-leaving::before,.zzb-boot--door.is-leaving::after,.zzb-boot-light{animation:none!important;transition:none}
}`;

function injectStyle() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = CSS;
  document.head.appendChild(style);
}

/**
 * 挂载品牌 loading 遮罩。
 * @param {{artSrc?:string,title?:string,message?:string}} opts
 * @returns {HTMLElement} 遮罩根节点，交给 playGateExit 退出
 */
export function mountBootLoader({
  artSrc = '',
  title = '浙中北数据一站式查询平台',
  message = '正在进入平台，请稍候',
} = {}) {
  injectStyle();
  const el = document.createElement('div');
  // 两个入口都在验票和数据加载成功后才调用 playGateExit；过期时直接移除遮罩。
  el.className = 'zzb-boot zzb-boot--door';
  el.id = 'zzbBootLoader';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.innerHTML = `<div class="zzb-boot-card">
    <div class="zzb-boot-art">${artSrc ? `<img src="${artSrc}" alt="">` : ''}<span class="zzb-boot-ring"></span></div>
    <p class="zzb-boot-title">${title}</p>
    <p class="zzb-boot-msg">${message}<span class="zzb-boot-dots"><i></i><i></i><i></i></span></p>
  </div>`;
  el.insertAdjacentHTML('afterbegin', '<span class="zzb-boot-light" aria-hidden="true"></span>');
  document.body.appendChild(el);
  return el;
}

/**
 * 淡出并移除遮罩/闸门；reduced-motion 或节点缺失时瞬时移除。
 * @returns {Promise<void>}
 */
export function playGateExit(el, duration = 420) {
  return new Promise(resolve => {
    if (!el || !el.parentNode) {
      resolve();
      return;
    }
    if (prefersReducedMotion()) {
      el.remove();
      resolve();
      return;
    }
    const door = el.classList.contains('zzb-boot--door');
    const event = door ? 'animationend' : 'transitionend';
    const onEnd = e => {
      if (e.target === el && (door ? e.animationName === 'zzb-door-end' : e.propertyName === 'opacity')) done();
    };
    let timer;
    const done = () => {
      clearTimeout(timer);
      el.removeEventListener(event, onEnd);
      el.remove();
      resolve();
    };
    el.addEventListener(event, onEnd);
    el.classList.add('is-leaving');
    // 兜底：transitionend 异常未触发时也保证节点被回收
    timer = setTimeout(done, (door ? DOOR_MS : duration) + 150);
  });
}

/** 主壳入场：给 .shell 加一次性动画 class（基础态 opacity 恒为 1，避免填充态丢失） */
export function markShellEnter() {
  const shell = document.querySelector('.shell');
  if (!shell) return;
  shell.classList.remove('zzb-shell-in');
  // 强制 reflow，保证同一 class 重复添加时动画可重播
  void shell.offsetWidth;
  shell.classList.add('zzb-shell-in');
}

/** 是否存在待验票的登录线索（URL ?token= 回跳或 localStorage 已存 token） */
export function hasTokenCandidate() {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return !!params.get('token') || !!localStorage.getItem(LS_TOKEN_KEY);
}
