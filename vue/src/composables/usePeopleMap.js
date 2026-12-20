/* 找人地图 composable（阶段⑤声明式重写，替代 legacy/peopleMap.js 命令式挂载）。
   数据构建部分与原生 vanilla 注册顺序逐行一致 → registry pid 稳定；
   状态机：view(intro|city|person|search) × mode(map|hub) × layer × kw（含搜索快照/自动切换）。 */
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch } from 'vue';
import { DB } from '@shared/data-store.js';

/* ============ 模块级数据构建（全应用一份，pid 即数组下标，顺序不可调整） ============ */
/* 模块经 main.js 动态 import 延后到 bootstrap 完成后才求值，DB.org 此时已填充 */
const { ORG_SRC, ORG } = DB.org;

/* ============ 模块级数据构建（全应用一份，pid 即数组下标，顺序不可调整） ============ */
const teamById = Object.fromEntries(ORG.teams.map(t => [t.id, t]));
export const COLORS = { all: '#28654d', biz: '#2f6f57', ops: '#3f7e96', sales: '#a87b2f', mkt: '#c26a4d', coop: '#6b7280' };
export const LAYERS = [{ id: 'all', name: '全部体系' }, { id: 'biz', name: '业务线' }, { id: 'ops', name: '运营' }, { id: 'sales', name: '销支' }, { id: 'mkt', name: '市场' }];
const cityDefs = [
  { name: '杭州', x: 23, y: 24, zones: [0, 1, 2, 3] },
  { name: '宁波', x: 76, y: 33, zones: [4, 5] },
  { name: '绍兴', x: 47, y: 50, zones: [8, 9] },
  { name: '金华', x: 36, y: 78, zones: [6, 7] }
];
// 各体系在 10 个片区上的纵向归属 key（与 teams.vertical 的首列对应）；销支 key 即 zonesFull 片区名
const zoneCover = {
  ops: ['杭一杭二', '杭一杭二', '杭三杭四', '杭三杭四', '宁波', '宁波', '金华', '金华', '绍兴', '绍兴'],
  mkt: ['杭州', '杭州', '杭州', '杭州', '宁波', '宁波', '金华', '金华', '绍兴', '绍兴']
};
export const LINKS = [['杭州', '绍兴'], ['绍兴', '宁波'], ['绍兴', '金华'], ['杭州', '宁波']];
const salesLink = { '示例角色': { label: '查看绩效管理', hash: '#/performance' }, '示例角色': { label: '查看经营数据', hash: '#/dashboard' }, '示例角色': { label: '查看过程管理', hash: '#/process' } };
const teamPosts = { ops: {}, sales: {}, mkt: {} };
ORG.teams.forEach(t => {
  (t.horizontal || []).forEach(([sc, n]) => { (teamPosts[t.id][n] ??= []).push('横向 · ' + sc); });
  (t.vertical || []).forEach(([z, n]) => { (teamPosts[t.id][n] ??= []).push((t.id === 'mkt' ? '市场' : 'BP') + ' · ' + z); });
});
const bizPosts = {};
(bizPosts[ORG.am.name] ??= []).push('AM · 浙中北');
ORG.cm.forEach((n, i) => (bizPosts[n] ??= []).push('CM · ' + ORG.zones[i]));
ORG.bdm.forEach((row, r) => row.forEach((n, z) => { if (n) (bizPosts[n] ??= []).push(`BDM · ${r + 1}组 · ${ORG.zones[z]}`); }));
export const registry = [];
const addPerson = p => { registry.push(p); return registry.length - 1; };
const noteFor = (tid, n) => tid === 'sales' && n === '示例角色' ? '荣誉激励及部门活动暂无对应数据看板，可在团队活动或表彰通知中对接。' : '';
const cities = cityDefs.map(c => {
  const groups = [];
  c.zones.forEach(zi => {
    const short = ORG.zones[zi], full = ORG.zonesFull[zi], people = [];
    const cmN = ORG.cm[zi];
    people.push(addPerson({ name: cmN, team: 'biz', role: 'CM', scope: '城市经理 · ' + full, tags: [short], also: bizPosts[cmN].filter(x => x !== 'CM · ' + short), chipNote: 'CM' }));
    ORG.bdm.forEach((row, r) => { const n = row[zi]; if (!n) return;
      const cur = `BDM · ${r + 1}组 · ${short}`;
      people.push(addPerson({ name: n, team: 'biz', role: 'BDM', scope: `业务拓展经理 · 第 ${r + 1} 组 · ${full}`, tags: [r + 1 + '组', short], also: bizPosts[n].filter(x => x !== cur), chipNote: r + 1 + '组' }));
    });
    groups.push({ tid: 'biz', label: full, people });
  });
  [['ops', '纵向业务 BP'], ['sales', '纵向业务 BP'], ['mkt', '市场对接']].forEach(([tid]) => {
    const t = teamById[tid];
    c.zones.forEach(zi => {
      const full = ORG.zonesFull[zi];
      const key = tid === 'sales' ? full : zoneCover[tid][zi];
      const found = (t.vertical || []).find(x => x[0] === key); if (!found) return;
      const n = found[1], cur = (tid === 'mkt' ? '市场' : 'BP') + ' · ' + key;
      const pid = addPerson({ name: n, team: tid, role: tid === 'mkt' ? '市场对接' : '纵向 BP', scope: `${t.name} · ${full} 城市对接`, also: teamPosts[tid][n].filter(x => x !== cur), link: tid === 'sales' ? (salesLink[n] || null) : null, note: '' });
      groups.push({ tid, label: t.name + ' · ' + full, people: [pid] });
    });
  });
  return { ...c, groups };
});
const amPid = addPerson({ name: ORG.am.name, team: 'biz', role: 'AM', scope: '浙中北区域负责人，统筹业务全区域', tags: ['浙中北全域'], also: bizPosts[ORG.am.name].slice(1) });
const hub = [
  { title: '运营 · 横向专项', tid: 'ops', rows: teamById.ops.horizontal.map(([sc, n]) => { const cur = '横向 · ' + sc; const pid = addPerson({ name: n, team: 'ops', role: '横向专项', scope: sc + ' 专项统筹', also: teamPosts.ops[n].filter(x => x !== cur) }); return { scope: sc, people: [pid] }; }) },
  { title: '销支 · 横向专项', tid: 'sales', rows: teamById.sales.horizontal.map(([sc, n]) => { const cur = '横向 · ' + sc; const pid = addPerson({ name: n, team: 'sales', role: '横向专项', scope: sc + ' 专项统筹', also: teamPosts.sales[n].filter(x => x !== cur), link: salesLink[n] || null, note: noteFor('sales', n) }); return { scope: sc, people: [pid] }; }) },
  { title: '专项 & 协同', tid: 'coop', rows: teamById.coop.coop.map(([dept, scope2, names]) => ({ scope: dept, sub: scope2, people: names.map(n => addPerson({ name: n, team: 'coop', role: '协同对接', scope: dept + ' · ' + scope2 })) })) }
];
// 各体系负责人（业务线即 AM；其余体系有 lead 的补注册）
const leadPid = { biz: amPid };
ORG.teams.forEach(t => {
  if (t.id === 'biz' || !t.lead) return;
  const scope = t.id === 'mkt' ? '统筹市场体系与各城市市场对接' : '统筹' + t.name + '体系：横向专项与城市纵向 BP';
  leadPid[t.id] = addPerson({ name: t.lead, team: t.id, role: '体系负责人', scope, chipNote: '负责人' });
});
const countByLayer = (city, lay) => {
  const gs = lay === 'all' ? city.groups : city.groups.filter(g => g.tid === lay);
  return new Set(gs.flatMap(g => g.people.map(pid => registry[pid].name))).size;
};

const copyText = async n => {
  if (navigator.clipboard && window.isSecureContext) {
    try { await navigator.clipboard.writeText(n); return true; } catch (e) { /* fallthrough */ }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = n; ta.style.cssText = 'position:fixed;opacity:0;top:0';
    document.body.appendChild(ta); ta.focus(); ta.select();
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  } catch (e) { return false; }
};

export function usePeopleMap() {
  /* ---------- 响应式状态 ---------- */
  const layer = ref('all');
  const kw = ref('');
  const view = ref('intro'); // intro | city | person | search
  const activeCity = ref(-1);
  const activePid = ref(amPid);
  const mode = ref('map'); // map | hub
  const personFromSearch = ref(false);
  const moreOpen = ref(false);
  const hoverCity = ref(-1);
  const toastMsg = ref('');
  const toastShow = ref(false);
  const copiedName = ref('');
  const narrow = ref(false);

  // 搜索进入时的快照（非响应式，与原生 *BeforeSearch 变量同义）
  const snap = { more: null, mode: null, view: null, city: -1, pid: -1 };
  let toastTimer = 0, copyTimer = 0;

  /* ---------- 搜索派生 ---------- */
  const q = computed(() => kw.value.replace(/\s/g, ''));
  const qc = computed(() => q.value.toLowerCase());
  const personMatch = pid => {
    const p = registry[pid]; if (!p || !q.value) return false;
    const hay = [p.name, p.role, p.scope, p.chipNote, ...(p.tags || []), ...(p.also || [])].join('').replace(/\s/g, '').toLowerCase();
    return hay.includes(qc.value);
  };
  const cityHit = i => {
    if (!q.value) return false;
    const c = cities[i];
    if (c.name.replace(/\s/g, '').toLowerCase().includes(qc.value)) return true;
    return c.groups.some(g => g.label.replace(/\s/g, '').toLowerCase().includes(qc.value) || g.people.some(personMatch));
  };
  const cityHits = computed(() => cities.map((c, i) => cityHit(i)));
  // 严格“人员命中”的城市（不含城市名/组名命中），与 cityHit 区分（对应原生 hitPidsInCity）
  const cityPersonHits = computed(() => cities.map(c => new Set(c.groups.flatMap(g => g.people.filter(personMatch)))));
  const personCities = computed(() => cityPersonHits.value.map((s, i) => s.size ? i : -1).filter(i => i >= 0));
  const hitCities = computed(() => cityHits.value.map((h, i) => h ? i : -1).filter(i => i >= 0));
  const hubView = computed(() => hub.map(col => {
    const rows = col.rows.map(r => ({
      ...r,
      // 对应原生 row.textContent：scope + sub + 各 chip 的姓名/chipNote
      hay: (r.scope + (r.sub || '') + r.people.map(pid => registry[pid].name + (registry[pid].chipNote || '')).join('')).replace(/\s/g, '').toLowerCase()
    })).map(r => ({ ...r, hit: !!q.value && r.hay.includes(qc.value), hidden: !!q.value && !r.hay.includes(qc.value) }));
    return { ...col, rows, colHidden: !!q.value && !rows.some(r => r.hit) };
  }));
  const hubHit = computed(() => hubView.value.some(c => !c.colHidden));
  const leadHitPid = computed(() => q.value ? (Object.values(leadPid).find(personMatch) ?? null) : null);
  const mapEmpty = computed(() => !!q.value && mode.value === 'map' && hitCities.value.length === 0 && !hubHit.value && leadHitPid.value == null);
  const hubEmpty = computed(() => !!q.value && mode.value === 'hub' && !hubHit.value);

  /* ---------- 搜索主流程（对应原生 applyKw） ---------- */
  function applySearch() {
    const query = kw.value.trim();
    if (query) {
      if (snap.more === null) { snap.more = moreOpen.value; snap.view = view.value; snap.city = activeCity.value; snap.pid = activePid.value; }
      const hb = hubHit.value;
      if (hb) moreOpen.value = true;
      const lead = leadHitPid.value;
      if (lead != null) {
        personFromSearch.value = false;
        if (mode.value !== 'map') { if (snap.mode === null) snap.mode = mode.value; mode.value = 'map'; }
      } else if (hitCities.value.length === 0 && hb) {
        if (mode.value !== 'hub') { if (snap.mode === null) snap.mode = mode.value; mode.value = 'hub'; }
      } else if (hitCities.value.length > 0 && !hb) {
        if (mode.value !== 'map') { if (snap.mode === null) snap.mode = mode.value; mode.value = 'map'; }
      }
      if (mode.value === 'map') {
        if (lead != null) { activePid.value = lead; activeCity.value = -1; view.value = 'person'; }
        else if (personCities.value.length === 1) { activeCity.value = personCities.value[0]; view.value = 'city'; }
        else if (personCities.value.length > 1) { view.value = 'search'; }
        else { view.value = 'intro'; activeCity.value = -1; }
      }
    } else {
      if (snap.more !== null) { moreOpen.value = snap.more; snap.more = null; }
      personFromSearch.value = false;
      if (snap.mode !== null) { mode.value = snap.mode; snap.mode = null; }
      if (snap.view !== null) { view.value = snap.view; activeCity.value = snap.city; activePid.value = snap.pid; snap.view = null; }
    }
  }
  const onKwInput = e => { kw.value = e.target.value.trim(); applySearch(); };
  // 顶栏人员搜索深链：外部写入搜索词并走同一套搜索状态机（同步回填输入框显词，对应原生 mountPeopleMap 返回的 search）
  function externalSearch(name) {
    kw.value = (name || '').trim();
    if (kwRef.value) kwRef.value.value = kw.value;
    applySearch();
  }

  /* ---------- 地图节点 / tip ---------- */
  const dots = computed(() => cities.map((c, i) => {
    const n = countByLayer(c, layer.value);
    return {
      i, name: c.name, x: c.x, y: c.y, n, zero: n === 0,
      color: COLORS[layer.value === 'all' ? 'biz' : layer.value],
      // 原生仅在切图层/进城/返回/搜索时 paintStage，打开人员不重绘 → 人员态保留城市高亮
      pressed: activeCity.value === i && (view.value === 'city' || view.value === 'person'),
      hit: q.value ? cityHit(i) : false,
      dim: !!q.value && !cityHit(i)
    };
  }));
  // 原生 leave 只移除 .show、不清空 #map-tip 文本（但会清掉连线 lit）→ 仅保留最后一次 tip 文本
  const lastTip = ref(null);
  const litLinks = computed(() => {
    if (hoverCity.value < 0) return new Set();
    const name = cities[hoverCity.value].name;
    return new Set(LINKS.filter(([a, b]) => a === name || b === name).map(([a, b]) => `${a}-${b}`));
  });
  const tip = computed(() => {
    if (hoverCity.value < 0) return lastTip.value;
    const c = cities[hoverCity.value];
    return { name: c.name, rows: LAYERS.slice(1).map(l => ({ name: l.name, n: countByLayer(c, l.id) })) };
  });
  const enterCity = i => { hoverCity.value = i; };
  const leaveCity = () => {
    if (hoverCity.value >= 0) lastTip.value = tip.value;
    hoverCity.value = -1;
  };
  // .show 仅在 hover/focus 期间存在；tip 文本离开后保留（与原生 leave 行为一致）
  const tipShow = computed(() => hoverCity.value >= 0);

  /* ---------- 侧栏面板四态 ---------- */
  const activePerson = computed(() => registry[activePid.value]);
  const leadPressed = pid => view.value === 'person' && activePid.value === pid;

  const introQuick = computed(() => cities.map((c, i) => ({ i, name: c.name, zones: c.zones.length, count: countByLayer(c, 'all') })));

  const layerIntro = computed(() => {
    if (layer.value === 'all') return null;
    const tid = layer.value, t = teamById[tid];
    const memberNames = new Set();
    const leadP = leadPid[tid] != null ? leadPid[tid] : null;
    if (tid === 'biz') {
      const cityGroups = cities.map(c => {
        const gs = c.groups.filter(g => g.tid === 'biz');
        gs.forEach(g => g.people.forEach(pid => memberNames.add(registry[pid].name)));
        return { name: c.name, color: t.color, rows: gs.map(g => ({ label: g.label, people: g.people })) };
      });
      return { kind: 'biz', teamName: t.name, color: t.color, leadP, memberCount: memberNames.size, cityGroups };
    }
    const hc = hub.find(h => h.tid === tid);
    const hRows = [];
    if (hc) {
      hc.rows.forEach(r => { r.people.forEach(pid => memberNames.add(registry[pid].name)); });
      hRows.push(...hc.rows.map(r => ({ scope: r.scope, people: r.people })));
    }
    const cityGroups = cities.map(c => {
      const seen = new Set(), pids = [];
      c.groups.filter(g => g.tid === tid).forEach(g => g.people.forEach(pid => { const nm = registry[pid].name; if (!seen.has(nm)) { seen.add(nm); pids.push(pid); } }));
      if (!pids.length) return null;
      pids.forEach(pid => memberNames.add(registry[pid].name));
      return { name: c.name, color: t.color, people: pids };
    }).filter(Boolean);
    return { kind: 'other', teamName: t.name, color: t.color, leadP, memberCount: memberNames.size, hRows, cityGroups };
  });

  const cityPanel = computed(() => {
    if (view.value !== 'city' || activeCity.value < 0) return null;
    const c = cities[activeCity.value];
    const allGroups = !!q.value;
    const gs0 = (layer.value === 'all' || allGroups) ? c.groups : c.groups.filter(g => g.tid === layer.value);
    let dimSet = null;
    if (q.value) { const s = cityPersonHits.value[activeCity.value]; if (s.size) dimSet = s; }
    const groups = gs0.map(g => ({
      label: g.label, color: teamById[g.tid].color,
      people: g.people.map(pid => ({ pid, cls: dimSet ? (dimSet.has(pid) ? 'is-found' : 'is-dim') : '' }))
    }));
    return {
      name: c.name, zones: c.zones.length, groups,
      subtitle: allGroups ? `搜索「${kw.value}」 · 全部体系` : '当前图层：' + LAYERS.find(l => l.id === layer.value).name,
      empty: gs0.length ? '' : `${c.name}暂无「${LAYERS.find(l => l.id === layer.value).name}」体系的城市对接人，可看看其他城市，或切换到顶部「横向专项」视图按事项找人。`
    };
  });

  const searchBlocks = computed(() => {
    if (view.value !== 'search') return null;
    let people = 0;
    const blocks = [];
    cities.forEach((c, i) => {
      if (!cityHit(i)) return;
      const seen = new Set(), pids = [];
      c.groups.forEach(g => g.people.forEach(pid => { if (personMatch(pid) && !seen.has(registry[pid].name)) { seen.add(registry[pid].name); pids.push(pid); } }));
      if (!pids.length) return;
      people += pids.length;
      blocks.push({ name: c.name, people: pids });
    });
    return { kw: kw.value, people, cityN: blocks.length, blocks };
  });

  /* ---------- 动作 ---------- */
  function setLayer(id) { layer.value = id; }
  function clickCity(i) { activeCity.value = i; view.value = 'city'; }
  function openPerson(pid) {
    activePid.value = pid;
    personFromSearch.value = view.value === 'search';
    view.value = 'person';
    if (mode.value === 'hub') mode.value = 'map';
  }
  function back() {
    if (view.value === 'person') {
      if (personFromSearch.value) { view.value = 'search'; personFromSearch.value = false; }
      else { view.value = activeCity.value >= 0 ? 'city' : 'intro'; }
    } else { view.value = 'intro'; activeCity.value = -1; }
  }
  function onMask() { view.value = 'intro'; activeCity.value = -1; }
  function setMode(mv) { if (mode.value === mv) return; mode.value = mv; snap.mode = null; }
  const onMoreToggle = e => { moreOpen.value = e.target.open; };

  const showToast = msg => {
    toastMsg.value = msg; toastShow.value = true;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastShow.value = false; }, 2400);
  };
  async function copyName(n) {
    const ok = await copyText(n);
    if (ok) {
      copiedName.value = n;
      showToast('已复制「' + n + '」，打开飞书在搜索栏粘贴即可找到 TA');
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => { copiedName.value = ''; }, 1900);
    } else showToast('复制失败，请手动选择姓名复制');
  }

  /* ---------- 窄屏 / Esc / 动画 / 搜索滚动 ---------- */
  const mq = window.matchMedia('(max-width:1100px)');
  const onMq = e => { narrow.value = e.matches; };
  const onPmKey = e => {
    if (e.key === 'Escape' && narrow.value && view.value !== 'intro') { view.value = 'intro'; activeCity.value = -1; }
  };
  const panelClass = computed(() => ({ open: narrow.value, 'pm-mini': narrow.value && view.value === 'intro' }));
  const maskClass = computed(() => ({ show: narrow.value && view.value !== 'intro' }));

  const mapviewRef = ref(null), hubviewRef = ref(null), scrollRef = ref(null), kwRef = ref(null);
  const replayViewAnim = async () => {
    await nextTick();
    const v = mode.value === 'map' ? mapviewRef.value : hubviewRef.value;
    if (!v) return;
    v.classList.remove('pm-view-in'); void v.offsetWidth; v.classList.add('pm-view-in');
  };
  watch(mode, replayViewAnim);

  // city/search 且有关键词时，滚动到第一个命中 chip（对应原生 renderPanel 末尾）
  watch([view, activeCity, kw, layer], async () => {
    await nextTick();
    if ((view.value === 'city' || view.value === 'search') && kw.value) {
      const sc = scrollRef.value; const found = sc && sc.querySelector('.pm-personchip.is-found');
      if (found && sc) sc.scrollTop = found.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 14;
    }
  }, { flush: 'post' });

  onMounted(() => {
    narrow.value = mq.matches;
    mq.addEventListener('change', onMq);
    document.addEventListener('keydown', onPmKey);
    replayViewAnim();
  });
  onBeforeUnmount(() => {
    mq.removeEventListener('change', onMq);
    document.removeEventListener('keydown', onPmKey);
    clearTimeout(toastTimer); clearTimeout(copyTimer);
  });

  return {
    // 静态数据
    LAYERS, COLORS, LINKS, cities, registry, teamById, ORG, ORG_SRC, hubView,
    // 状态
    layer, kw, view, mode, moreOpen, hoverCity, narrow,
    toastMsg, toastShow, copiedName,
    // 派生
    q, dots, litLinks, tip, tipShow, activePerson, leadPressed, introQuick, layerIntro,
    cityPanel, searchBlocks, mapEmpty, hubEmpty, leadPid,
    // 动作/refs
    onKwInput, externalSearch, enterCity, leaveCity, setLayer, clickCity, openPerson, back, onMask,
    setMode, onMoreToggle, copyName, panelClass, maskClass,
    mapviewRef, hubviewRef, scrollRef, kwRef
  };
}
