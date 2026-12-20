<script setup>
import SectionContact from '../components/SectionContact.vue';
// 荣誉激励作战台（与原生 index.html 的 renderHonorHub 1:1 同构）：
// 固定置顶 hero + 四主页签：勇攀高峰争霸赛（全国 CRM 榜/浙中北区域版）｜BIGDAY冲锋赛（东区/浙中北）｜暑期荣誉激励（东区/浙中北，历史归档）｜销售星标（无看板，资料卡直出）
// 前三个主页签内用 pc-subnav 子页签切换区域看板；6 个 iframe 首次切入才挂 src（懒加载）、之后 v-show 常驻不重载，缩放档位各自独立；star 页签无 sub 不渲染 pc-shell
import { computed, reactive, ref, watch, nextTick, onActivated, onDeactivated, onMounted, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
import { DB } from '@shared/data-store.js';
import SvgIcon from '../components/SvgIcon.vue';
import PmAvatar from '../components/people/PmAvatar.vue';
import ShotPreview from '../components/process/ShotPreview.vue';
import { honorSub, honorSub2 } from '../composables/useHubNav.js';

const { honorHero, honorPeakActions, honorBigdayActions, honorSummerActions, honorAdopenActions, honorTabs, HONOR_TOOLBOX } = DB.honor;
// 主页签条右端「争霸赛百宝箱」入口的头像：复用板块对接人（与客开图书馆/过程 SOP 入口带头像同构）
const honorContact = DB.poc?.SECTION_CONTACTS?.honor || '';

const route = useRoute();
// 裸 /honor 默认落点为广告新开激励赛 adopen（2026-12-07 起由 peak 改默认为首个主页签）
const section = computed(() => route.params.section || 'adopen');

// 主页签互切的滚动策略（与原生 switchHonorSection 同构）：不记忆、不跳转，切换前后保持当前 scrollY 原位不动。
// KeepAlive 停用时挂起，跨路由回场的首次 section 变化不介入，滚动交给 router scrollBehavior 统一回顶。
let suspended = false;
// 荣誉激励页暖金画布开关：激活挂 body class、离场移除（与原生 route() 的 classList.toggle 同构，仅作用于荣誉视图）
onDeactivated(() => { suspended = true; document.body.classList.remove('on-honor'); });
onActivated(() => {
  suspended = false;
  document.body.classList.add('on-honor');
  ensureLoaded(section.value, activePaneId(section.value, honorSub.value[section.value]));
});

// iframe 懒加载登记表：pane key = 主页签-子页签；仅默认首页（adopen-rank）首挂载即加载，其余首次切入才置 true（与原生 loadHonorFrame 同构）
const loaded = reactive({ 'adopen-rank': true });
const paneKey = (sid, subId) => `${sid}-${subId}`;
function ensureLoaded(sid, subId) { loaded[paneKey(sid, subId)] = true; }

// 两级子页签（2026-12-07 起，当前仅 peak「东部大区版」使用）：sub 可带 children，二级选中态按主页签记忆、缺省回退组内第一项
const tableGroups = tab => (tab.sub || []).filter(s => Array.isArray(s.children) && s.children.length);
const subChildOf = (sid, group) => honorSub2.value[sid] || (group && group.children[0] && group.children[0].id);
const flatPanes = tab => (tab.sub || []).flatMap(s => (Array.isArray(s.children) && s.children.length
  ? s.children.map(c => ({ ...c, _parent: s.id }))
  : [s]));
const paneVisible = (tab, p) => (p._parent
  ? honorSub.value[tab.id] === p._parent && p.id === subChildOf(tab.id, tableGroups(tab).find(g => g.id === p._parent))
  : honorSub.value[tab.id] === p.id);
// 分组感知的懒加载 key：一级选中分组时，实际要加载的是组内当前选中项
const activePaneId = (tabId, subId) => {
  const tab = honorTabs.find(t => t.id === tabId);
  const group = tab && tableGroups(tab).find(g => g.id === subId);
  return group ? subChildOf(tabId, group) : subId;
};

// 区域子页签切换：前三个主页签各自独立记忆子选择；pane v-show 常驻，切换不回顶、nextTick 原位恢复 scrollY
const onSubTab = (tabId, subId) => {
  if (honorSub.value[tabId] === subId) return;
  const keepY = window.scrollY;
  honorSub.value[tabId] = subId;
  ensureLoaded(tabId, activePaneId(tabId, subId));
  nextTick(() => window.scrollTo({ top: keepY, behavior: 'instant' }));
};

// 二级子页签切换：只切组内 pane 显隐与懒加载，不动一级；同样原位恢复 scrollY
const onSubTab2 = (tabId, group, childId) => {
  if (subChildOf(tabId, group) === childId) return;
  const keepY = window.scrollY;
  honorSub2.value[tabId] = childId;
  ensureLoaded(tabId, childId);
  nextTick(() => window.scrollTo({ top: keepY, behavior: 'instant' }));
};

watch(section, val => {
  if (suspended) { suspended = false; return; }
  ensureLoaded(val, activePaneId(val, honorSub.value[val]));
  const keepY = window.scrollY;
  nextTick(() => window.scrollTo({ top: keepY, behavior: 'instant' }));
});

// 6 个看板舞台各自独立的缩放态（对应原生 bindHnZoom 各自闭包）：--pf-zoom 写在 stage 上由 CSS 驱动，区间 60%–100%、步进 10%、默认 80%，iframe 不重载
const ZOOM_MIN = 0.6, ZOOM_MAX = 1, ZOOM_STEP = 0.1, ZOOM_DEFAULT = 0.8;
const zooms = reactive({});
const zoomOf = key => zooms[key] || ZOOM_DEFAULT;
const zoomPct = key => `${Math.round(zoomOf(key) * 100)}%`;
const clampZoom = v => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(v * 100) / 100));
const zoomOut = key => { zooms[key] = clampZoom(zoomOf(key) - ZOOM_STEP); };
const zoomIn = key => { zooms[key] = clampZoom(zoomOf(key) + ZOOM_STEP); };
const zoomReset = key => { zooms[key] = ZOOM_DEFAULT; };

// hero 鼠标跟随光斑（与原生 #hnHero 监听同构）
const onHeroMove = e => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
};
const onHeroLeave = e => {
  e.currentTarget.style.removeProperty('--mx');
  e.currentTarget.style.removeProperty('--my');
};

const boardIcon = kind => (kind === 'CRM 看板' ? 'target' : 'chart');
// 裸 /honor 归属默认主页签 adopen；其余页签带显式 /:id（peak 现为 /honor/peak），与原生 HONOR_HASH 同构
const tabHash = id => (id === 'adopen' ? '/honor' : `/honor/${id}`);
// shell-head 右端按钮组：广告新开=honorAdopenActions，勇攀高峰=honorPeakActions，BIGDAY=honorBigdayActions，暑期=honorSummerActions，star 无按钮返回空数组（与原生 hnSectionHtml 的 headActionSet 同构）
const headActionsOf = tab => (tab.id === 'adopen' ? honorAdopenActions : (tab.id === 'peak' ? honorPeakActions : (tab.id === 'bigday' ? honorBigdayActions : (tab.id === 'summer' ? honorSummerActions : []))));
// 资料卡区块小注与页脚：默认第 5 节荣誉激励通用文案，tab.linksNote/tab.footerNote 可覆盖（star 页签指向图书馆第 7 节「销售星标」，与原生 hnLinksHtml/hnSectionHtml 同构）
const DEFAULT_LINKS_NOTE = '逐字同步自飞书图书馆第 5 节「荣誉激励」';
const linksNoteOf = tab => tab.linksNote || DEFAULT_LINKS_NOTE;

// 广告新开「查看一页纸」页内灯箱（与 ProcessHubView openOnePager 1:1 同构）：new Image 预载校验、缺图降级待补充占位；
// Teleport 到 body 不新开标签页，no-note 隐藏截图免责胶囊（海报为官方规则图）；遮罩/×/ESC 关闭，打开时锁定 body 滚动
const ADOPEN_ONEPAGER_SHOT = honorAdopenActions.find(a => a.kind === 'lightbox')?.url || '';
const adLbOpen = ref(false);
const adLbFailed = ref(false);
const openAdOnePager = () => {
  adLbFailed.value = false;
  const probe = new Image();
  probe.onload = () => { adLbOpen.value = true; };
  probe.onerror = () => { adLbFailed.value = true; adLbOpen.value = true; };
  probe.src = ADOPEN_ONEPAGER_SHOT;
};
const closeAdOnePager = () => { adLbOpen.value = false; };
const onAdLbKey = e => { if (e.key === 'Escape' && adLbOpen.value) closeAdOnePager(); };
onMounted(() => document.addEventListener('keydown', onAdLbKey));
onUnmounted(() => { document.removeEventListener('keydown', onAdLbKey); document.body.style.overflow = ''; });
watch(adLbOpen, v => { document.body.style.overflow = v ? 'hidden' : ''; });
</script>

<template>
  <div class="pf hn">
    <!-- 统一置顶 hero：固定模块，切页签不重挂载、不重置状态 -->
    <section class="pc-hero" id="hnHero" @mousemove="onHeroMove" @mouseleave="onHeroLeave">
      <div class="pc-hero-glow" aria-hidden="true"></div>
      <div class="pc-hero-body">
        <p class="pc-eyebrow">{{ honorHero.eyebrow }}</p>
        <h1>{{ honorHero.title }}</h1>
        <p class="pc-hero-desc">{{ honorHero.desc }}</p>
      </div>
      <SectionContact section="honor" />
      <!-- 按钮已下沉至勇攀高峰分区看板区（honorPeakActions），hero 仅保留文案，原位不再渲染任何按钮 -->
    </section>

    <nav class="pc-tabs" role="tablist" aria-label="荣誉激励分区" @mousedown.prevent>
      <RouterLink v-for="tab in honorTabs" :key="tab.id" role="tab" :id="'hn-tab-' + tab.id"
        :aria-controls="'hn-panel-' + tab.id" :data-section="tab.id"
        :to="tabHash(tab.id)"
        :aria-selected="section === tab.id" :class="{ active: section === tab.id }">{{ tab.name }}</RouterLink>
      <!-- 主页签条右端「争霸赛百宝箱」入口：描边次按钮，对齐客开图书馆/过程 SOP 入口（复用 HONOR_TOOLBOX 单源） -->
      <a class="pc-tab-link" :href="HONOR_TOOLBOX.url" target="_blank" rel="noopener noreferrer">
        <SvgIcon name="external" />{{ HONOR_TOOLBOX.label }}
        <span v-if="honorContact" class="pc-tab-avatar" role="img" :aria-label="honorContact" :title="honorContact">
          <PmAvatar :name="honorContact" :size="20" />
        </span>
      </a>
    </nav>

    <div v-for="tab in honorTabs" :key="tab.id" class="pc-section" :id="'hn-panel-' + tab.id"
         role="tabpanel" :aria-labelledby="'hn-tab-' + tab.id" tabindex="0" :data-section="tab.id"
         v-show="section === tab.id">
      <!-- 无 sub 的页签（star 销售星标，无看板）不渲染 pc-shell 外壳与子页签，仅出资料卡，与原生 hnSectionHtml 的 hasSub 条件同构 -->
      <div v-if="tab.sub && tab.sub.length" class="pc-shell">
        <div class="pc-shell-head">
          <nav class="pc-subnav" @mousedown.prevent>
            <button v-for="sub in tab.sub" :key="sub.id" type="button" class="pc-subtab"
                    :class="{ active: honorSub[tab.id] === sub.id }"
                    @click="onSubTab(tab.id, sub.id)">{{ sub.name }}</button>
          </nav>
          <!-- 快捷操作：勇攀高峰/BIGDAY/暑期分区各自渲染按钮组，与子页签同处 shell-head，.hn-boardactions 用 margin-left:auto 推至右端 -->
          <div v-if="headActionsOf(tab).length" class="hn-boardactions">
            <template v-for="a in headActionsOf(tab)" :key="a.label">
              <!-- kind=lightbox（查看一页纸）：页内灯箱放大，不新开标签页；其余动作保持新标签外链 -->
              <button v-if="a.kind === 'lightbox'" type="button" class="pc-btn"
                      :class="{ 'pc-btn-primary': a.primary }" @click="openAdOnePager">
                <SvgIcon :name="a.icon" />{{ a.label }}
              </button>
              <a v-else :href="a.url" target="_blank"
                 rel="noopener noreferrer" class="pc-btn" :class="{ 'pc-btn-primary': a.primary }">
                <SvgIcon :name="a.icon" />{{ a.label }}
              </a>
            </template>
          </div>
        </div>
        <div class="pc-shell-body">
          <!-- 二级子页签（2026-12-07 peak「东部大区版」→ 周/月/季）：每组一份、随一级选中显示；nav 不参与 .pc-subpane 的 nth-of-type 帧高计数 -->
          <nav v-for="g in tableGroups(tab)" :key="'g2-' + g.id" v-show="honorSub[tab.id] === g.id"
               class="hn-subnav2" role="tablist" :aria-label="g.name + '榜单'" @mousedown.prevent>
            <button v-for="c in g.children" :key="c.id" type="button" class="pc-subtab"
                    :class="{ active: subChildOf(tab.id, g) === c.id }"
                    @click="onSubTab2(tab.id, g, c.id)">{{ c.name }}</button>
          </nav>
          <div v-for="p in flatPanes(tab)" :key="p.id" class="pc-subpane" v-show="paneVisible(tab, p)">
            <div class="pf-stage">
              <section class="pc-dashstage" :class="{ 'hn-external': p.board.embed === false }"
                       :style="p.board.embed === false ? null : { '--pf-zoom': zoomOf(paneKey(tab.id, p.id)).toFixed(2) }">
                <header class="pc-dashstage-head">
                  <span class="pc-dashstage-icon"><SvgIcon :name="boardIcon(p.board.kind)" /></span>
                  <span class="pc-dashstage-title">
                    <span class="pc-dashstage-kind">{{ p.board.kind }}</span>
                    <strong>{{ p.board.name }}</strong>
                    <small>{{ p.board.note }}</small>
                  </span>
                  <span class="pc-dashstage-actions">
                    <span v-if="p.board.embed !== false" class="pf-zoom" role="group" aria-label="看板缩放控制" @mousedown.prevent>
                      <button type="button" class="pf-zoom-btn" aria-label="缩小（同屏展示更多内容）" title="缩小"
                        :disabled="zoomOf(paneKey(tab.id, p.id)) <= ZOOM_MIN"
                        @click="zoomOut(paneKey(tab.id, p.id))"><SvgIcon name="minus" /></button>
                      <button type="button" class="pf-zoom-val" title="点击恢复默认 80%"
                        @click="zoomReset(paneKey(tab.id, p.id))">{{ zoomPct(paneKey(tab.id, p.id)) }}</button>
                      <button type="button" class="pf-zoom-btn" aria-label="放大" title="放大"
                        :disabled="zoomOf(paneKey(tab.id, p.id)) >= ZOOM_MAX"
                        @click="zoomIn(paneKey(tab.id, p.id))"><SvgIcon name="plus" /></button>
                    </span>
                    <span class="pc-fresh"><i></i>{{ p.board.update }}</span>
                    <a v-for="v in (p.board.versions || [])" :key="v.label" class="pc-btn" :href="v.url" target="_blank" rel="noopener noreferrer" :title="v.title || ('查看 ' + v.label + ' 历史版本')"><SvgIcon name="external" />{{ v.label }}</a>
                    <a class="pc-btn" :href="p.board.url" target="_blank" rel="noopener noreferrer" :title="'打开源页面' + (p.board.versions && p.board.versions.length ? '（当前 V' + (p.board.versions.length + 1) + '）' : '')"><SvgIcon name="external" />打开源页面</a>
                  </span>
                </header>
                <!-- embed===false（CRM 全国榜，Chrome PNA 拦截无法内嵌）：同外壳的新标签外链入口卡，无 iframe、无缩放控件，结构与原生 hnStageHtml 逐字同构 -->
                <div v-if="p.board.embed === false" class="pc-dashstage-body">
                  <div class="hn-linkpane">
                    <span class="hn-linkpane-icon"><SvgIcon name="target" /></span>
                    <strong>浏览器安全策略限制，无法页内内嵌</strong>
                    <p>该看板部署在第三方公网系统 crm.dylk.com，Chrome 专用网络访问（PNA）策略会拦截门户页发起的内嵌请求。请在新标签页打开，数据与登录权限沿用源平台。</p>
                    <a class="pc-btn pc-btn-primary" :href="p.board.url" target="_blank" rel="noopener noreferrer"><SvgIcon name="external" />在新标签打开看板</a>
                  </div>
                </div>
                <div v-else class="pc-dashstage-body">
                  <div class="pf-framewrap">
                    <iframe class="pf-frameiframe" :src="loaded[paneKey(tab.id, p.id)] ? p.board.embedUrl : null"
                      :title="p.board.name + '（页内内嵌交互看板）'" allow="fullscreen"></iframe>
                  </div>
                </div>
                <footer class="pc-dashstage-foot">
                  <span v-if="p.board.embed === false">该看板受浏览器 PNA 策略限制改为外链打开，数据刷新与权限以源平台为准</span>
                  <span v-else>页内内嵌看板可直接交互，数据刷新与权限沿用源平台；内嵌受限时请点「打开源页面」</span>
                  <a :href="p.board.url" target="_blank" rel="noopener noreferrer">打开源页面 ↗</a>
                </footer>
              </section>
            </div>
          </div>
        </div>
      </div>

      <!-- 已结束竞赛的历史归档提示 -->
      <div v-if="tab.archived" class="hn-archive"><SvgIcon name="book" /><span>{{ tab.archiveNote }}</span></div>

      <!-- 方案与资料链接卡（前三个页签 links 为空数组整块休眠；star 页签承载 2 张销售星标文档卡，与原生 hnLinksHtml 同构）：pf-shotcell 同构绩效模块，ShotPreview 默认展开，缺图自动降级待补充 -->
      <template v-if="tab.links && tab.links.length">
        <h2 class="pc-blocktitle">方案与资料<small>{{ linksNoteOf(tab) }}</small></h2>
        <div class="pf-support-grid">
          <div v-for="x in tab.links" :key="x.url" class="pf-shotcell">
            <a class="pf-support-card" :href="x.url" target="_blank" rel="noopener noreferrer">
              <span class="pf-support-kind">{{ x.kind }}</span>
              <strong>{{ x.name }}<SvgIcon name="external" /></strong>
              <p>{{ x.note }}</p>
            </a>
            <ShotPreview :link="x" :label="x.name" default-open />
          </div>
        </div>
      </template>

      <!-- 页脚：tab.footerNote 存在时（star）渲染单 span 专属文案、不提看板；否则默认第 5 节双 span 通用文案，与原生 hnSectionHtml 同构 -->
      <div v-if="tab.footerNote" class="pf-footer">
        <span>{{ tab.footerNote }}</span>
      </div>
      <div v-else class="pf-footer">
        <span>荣誉激励 · 方案与资料同步自飞书《图书馆持续更新中～》第 5 节「荣誉激励」</span>
        <span>看板数据与权限以源平台为准，本页不自行重算</span>
      </div>
    </div>

    <!-- 广告新开「查看一页纸」页内放大灯箱：Teleport body，no-note 无免责胶囊；缺图显示待补充占位（与 ProcessHubView 灯箱同构） -->
    <Teleport to="body">
      <div v-if="adLbOpen" class="pc-lightbox no-note" role="dialog" aria-modal="true" aria-label="一页纸放大预览"
           @click.self="closeAdOnePager">
        <button type="button" class="pc-lightbox-close" aria-label="关闭放大预览" @click="closeAdOnePager">×</button>
        <img v-if="!adLbFailed" class="pc-lightbox-img" :src="ADOPEN_ONEPAGER_SHOT" alt="东部大区2026年12月广告新开激励赛一页纸" @click.stop>
        <div v-else class="pc-lightbox-empty">
          <p>「广告新开激励赛一页纸」图片待补充</p>
          <span>把图片命名为 <code>hn-adopen-onepager.png</code> 放入 assets/shots/ 后自动显示</span>
        </div>
      </div>
    </Teleport>
  </div>
</template>
