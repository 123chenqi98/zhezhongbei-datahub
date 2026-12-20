<script setup>
import SectionContact from '../components/SectionContact.vue';
// 绩效管理作战台（与原生 index.html 的 renderPerformanceHub 1:1 同构）：
// 固定置顶 hero + 三页签：绩效总览（主看板近全屏 iframe，页内可直接操作）｜数据看板（2162613 同款缩放舞台）｜政策与规则（绩效拆解/政策档案/广告政策/标签解读与问答四子页）
// 链接与文案全部来自 shared/data-performance.js，后续补资料只改数据文件；三页签 v-show 常驻，iframe 不重载、手风琴展开态保留
import { ref, computed, watch, nextTick, onActivated, onDeactivated } from 'vue';
import { useRoute } from 'vue-router';
import { DB } from '@shared/data-store.js';
import SvgIcon from '../components/SvgIcon.vue';
import ShotPreview from '../components/process/ShotPreview.vue';
import { perfSub } from '../composables/useHubNav.js';

const {
  perfHero, PERF_MAIN_BOARD, PERF_BOARD_GUIDE, PERF_DATA_BOARD, perfAuxLinks, perfBoardTraining, perfLabelGuide,
  perfPolicyPinned, perfPolicyMonths, perfQA, perfBreakdown, perfAdPolicy, PERF_AI_LINK
} = DB.performance;

const route = useRoute();
const section = computed(() => route.params.section || 'board');
const tabs = [
  ['board', '绩效总览'],
  ['databoard', '数据看板'],
  ['policy', '政策与规则']
];

// 主页签互切的滚动策略（与原生 switchPerformanceSection 同构）：不记忆、不跳转，切换前后保持当前 scrollY 原位不动。
// v-show 隐藏分区后文档高度收缩，浏览器会钳制 scrollY 或触发 scroll anchoring，故在 nextTick（v-show flush 后）显式恢复 keepY。
// KeepAlive 停用时挂起，跨路由回场的首次 section 变化不介入，滚动交给 router scrollBehavior 统一回顶（与原生 restore=false 对齐）。
let suspended = false;
// 绩效页画布冷蓝白开关：激活挂 body class、离场移除（与原生 route() 的 classList.toggle 同构，仅作用于绩效视图）
onDeactivated(() => { suspended = true; document.body.classList.remove('on-performance'); });
onActivated(() => { suspended = false; document.body.classList.add('on-performance'); });
watch(section, () => {
  if (suspended) { suspended = false; return; }
  const keepY = window.scrollY;
  nextTick(() => {
    window.scrollTo({ top: keepY, behavior: 'instant' });
  });
});

// 政策与规则子分页（与过程管理 subView/onSubTab 同构）：绩效拆解 / 政策档案 / 广告政策 / 标签解读与问答 四 pane v-show 常驻，
// 手风琴展开态各自保留；切换不回顶，nextTick（v-show flush 后）原位恢复 scrollY
// policySub 指向共享单例 perfSub：子页签切换同步给 App.vue 面包屑（与原生 perfSub 同构）
const policySub = perfSub;
const onPolicySub = key => {
  if (policySub.value === key) return;
  const keepY = window.scrollY;
  policySub.value = key;
  nextTick(() => window.scrollTo({ top: keepY, behavior: 'instant' }));
};

// hero 鼠标跟随光斑（与原生 #pfHero 监听同构）
const onHeroMove = e => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
};
const onHeroLeave = e => {
  e.currentTarget.style.removeProperty('--mx');
  e.currentTarget.style.removeProperty('--my');
};

// 主看板缩放（与原生 renderPerformanceHub 缩放委托同构）：--pf-zoom 写在 stage 上由 CSS 变量驱动帧宽高与 scale，
// 区间 60%–100%、步进 10%、默认 80%；只改自定义属性，iframe 不重载、帧内交互不变
const ZOOM_MIN = 0.6, ZOOM_MAX = 1, ZOOM_STEP = 0.1, ZOOM_DEFAULT = 0.8;
const pfZoom = ref(ZOOM_DEFAULT);
const zoomPct = computed(() => `${Math.round(pfZoom.value * 100)}%`);
const clampZoom = v => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(v * 100) / 100));
const zoomOut = () => { pfZoom.value = clampZoom(pfZoom.value - ZOOM_STEP); };
const zoomIn = () => { pfZoom.value = clampZoom(pfZoom.value + ZOOM_STEP); };
const zoomReset = () => { pfZoom.value = ZOOM_DEFAULT; };

// 数据看板独立缩放态（与主看板同机制，两个舞台互不影响，对应原生 bindPfZoom 各自闭包）
const dataZoom = ref(ZOOM_DEFAULT);
const dataZoomPct = computed(() => `${Math.round(dataZoom.value * 100)}%`);
const dataZoomOut = () => { dataZoom.value = clampZoom(dataZoom.value - ZOOM_STEP); };
const dataZoomIn = () => { dataZoom.value = clampZoom(dataZoom.value + ZOOM_STEP); };
const dataZoomReset = () => { dataZoom.value = ZOOM_DEFAULT; };

const guide = perfLabelGuide;
const store = perfLabelGuide.store;
const monthMeta = m => `${m.groups.reduce((n, g) => n + g.items.length, 0)} 份资料 · ${m.groups.map(g => g.type).join(' / ')}`;
</script>

<template>
  <div class="pf">
    <!-- 统一置顶 hero：固定模块，切页签不重挂载、不重置状态 -->
    <section class="pc-hero" id="pfHero" @mousemove="onHeroMove" @mouseleave="onHeroLeave">
      <div class="pc-hero-glow" aria-hidden="true"></div>
      <div class="pc-hero-body">
        <p class="pc-eyebrow">{{ perfHero.eyebrow }}</p>
        <h1>{{ perfHero.title }}</h1>
        <p class="pc-hero-desc">{{ perfHero.desc }}</p>
      </div>
      <div class="pc-hero-side">
        <SectionContact section="performance" />
        <div class="pc-docactions">
          <a v-for="(a, i) in perfHero.actions" :key="a.label"
             :href="a.url" target="_blank" rel="noopener noreferrer"
             class="pc-btn" :class="{ 'pc-btn-primary': a.primary }" :style="{ '--i': i }">
            <SvgIcon :name="a.icon" />{{ a.label }}
          </a>
        </div>
      </div>
    </section>

    <nav class="pc-tabs" role="tablist" aria-label="绩效管理分区" @mousedown.prevent>
      <RouterLink v-for="[id, name] in tabs" :key="id" role="tab" :id="'pf-tab-' + id"
        :aria-controls="'pf-panel-' + id" :data-section="id"
        :to="id === 'board' ? '/performance' : `/performance/${id}`"
        :aria-selected="section === id" :class="{ active: section === id }">{{ name }}</RouterLink>
    </nav>

    <!-- ============ 绩效总览：主看板近全屏 iframe（唯一 live 帧，v-show 常驻不重载）+ 头部固定两行左右布局（第一行 图标+标题/培训胶囊，第二行 缩放+刷新/打开源页面）+ 辅助取数 ============ -->
    <div class="pc-section" id="pf-panel-board" role="tabpanel" aria-labelledby="pf-tab-board" tabindex="0" data-section="board" v-show="section === 'board'">
      <div class="pf-stage">
        <section class="pc-dashstage" id="pfDashStage" :style="{ '--pf-zoom': pfZoom.toFixed(2) }">
          <header class="pc-dashstage-head pf-head-2row">
            <div class="pf-headrow">
              <span class="pc-dashstage-icon"><SvgIcon name="chart" /></span>
              <span class="pc-dashstage-title">
                <span class="pc-dashstage-kind">{{ PERF_MAIN_BOARD.kind }}</span>
                <strong>{{ PERF_MAIN_BOARD.name }}</strong>
                <small>{{ PERF_MAIN_BOARD.note }}</small>
              </span>
              <span class="pf-headtrain">
                <a :href="PERF_BOARD_GUIDE.url" target="_blank" rel="noopener noreferrer">
                  <SvgIcon name="external" />{{ PERF_BOARD_GUIDE.label }}<span class="pf-headtrain-kind">{{ PERF_BOARD_GUIDE.kind }}</span>
                </a>
                <a v-for="t in perfBoardTraining" :key="t.url" :href="t.url" target="_blank" rel="noopener noreferrer">
                  <SvgIcon name="external" />{{ t.label }}<span class="pf-headtrain-kind">{{ t.kind }}</span>
                </a>
              </span>
            </div>
            <div class="pf-headrow pf-headrow-actions">
              <span class="pf-headtools">
                <span class="pf-zoom" role="group" aria-label="看板缩放控制" @mousedown.prevent>
                  <button type="button" class="pf-zoom-btn" aria-label="缩小（同屏展示更多内容）" title="缩小"
                    :disabled="pfZoom <= ZOOM_MIN" @click="zoomOut"><SvgIcon name="minus" /></button>
                  <button type="button" class="pf-zoom-val" title="点击恢复默认 80%" @click="zoomReset">{{ zoomPct }}</button>
                  <button type="button" class="pf-zoom-btn" aria-label="放大" title="放大"
                    :disabled="pfZoom >= ZOOM_MAX" @click="zoomIn"><SvgIcon name="plus" /></button>
                </span>
                <span class="pc-fresh"><i></i>{{ PERF_MAIN_BOARD.update }}</span>
              </span>
              <a class="pc-btn" :href="PERF_MAIN_BOARD.url" target="_blank" rel="noopener noreferrer"><SvgIcon name="external" />打开源页面</a>
            </div>
          </header>
          <div class="pc-dashstage-body">
            <div class="pf-framewrap"><iframe class="pf-frameiframe" :src="PERF_MAIN_BOARD.embedUrl"
              :title="PERF_MAIN_BOARD.name + '（页内内嵌交互看板）'" allow="fullscreen"></iframe></div>
          </div>
          <footer class="pc-dashstage-foot">
            <span>页内内嵌看板可直接交互，数据刷新与权限沿用源平台 · 负责人 {{ PERF_MAIN_BOARD.owner }}</span>
            <a :href="PERF_MAIN_BOARD.url" target="_blank" rel="noopener noreferrer">打开源页面 ↗</a>
          </footer>
        </section>
      </div>

      <h2 class="pc-blocktitle">辅助取数入口<small>独立链接，核对绩效时旁证考核口径与工单</small></h2>
      <div class="pf-aux-grid">
        <a v-for="x in perfAuxLinks" :key="x.url" class="pf-support-card" :href="x.url" target="_blank" rel="noopener noreferrer">
          <span class="pf-support-kind">{{ x.kind }}</span>
          <strong>{{ x.name }}<SvgIcon name="external" /></strong>
          <p>{{ x.note }}</p>
          <span class="pf-support-meta"><SvgIcon name="chart" />{{ x.update }}</span>
        </a>
      </div>
    </div>

    <!-- ============ 数据看板：2162613 风神看板内嵌，与主看板同款缩放舞台（独立缩放态，无培训/说明胶囊与辅助取数） ============ -->
    <div class="pc-section" id="pf-panel-databoard" role="tabpanel" aria-labelledby="pf-tab-databoard" tabindex="0" data-section="databoard" v-show="section === 'databoard'">
      <div class="pf-stage">
        <section class="pc-dashstage" id="pfDataStage" :style="{ '--pf-zoom': dataZoom.toFixed(2) }">
          <header class="pc-dashstage-head">
            <span class="pc-dashstage-icon"><SvgIcon name="chart" /></span>
            <span class="pc-dashstage-title">
              <span class="pc-dashstage-kind">{{ PERF_DATA_BOARD.kind }}</span>
              <strong>{{ PERF_DATA_BOARD.name }}</strong>
              <small>{{ PERF_DATA_BOARD.note }}</small>
            </span>
            <span class="pc-dashstage-actions">
              <span class="pf-zoom" role="group" aria-label="看板缩放控制" @mousedown.prevent>
                <button type="button" class="pf-zoom-btn" aria-label="缩小（同屏展示更多内容）" title="缩小"
                  :disabled="dataZoom <= ZOOM_MIN" @click="dataZoomOut"><SvgIcon name="minus" /></button>
                <button type="button" class="pf-zoom-val" title="点击恢复默认 80%" @click="dataZoomReset">{{ dataZoomPct }}</button>
                <button type="button" class="pf-zoom-btn" aria-label="放大" title="放大"
                  :disabled="dataZoom >= ZOOM_MAX" @click="dataZoomIn"><SvgIcon name="plus" /></button>
              </span>
              <span class="pc-fresh"><i></i>{{ PERF_DATA_BOARD.update }}</span>
              <a class="pc-btn" :href="PERF_DATA_BOARD.url" target="_blank" rel="noopener noreferrer"><SvgIcon name="external" />打开源页面</a>
            </span>
          </header>
          <div class="pc-dashstage-body">
            <div class="pf-framewrap"><iframe class="pf-frameiframe" :src="PERF_DATA_BOARD.embedUrl"
              :title="PERF_DATA_BOARD.name + '（页内内嵌交互看板）'" allow="fullscreen"></iframe></div>
          </div>
          <footer class="pc-dashstage-foot">
            <span>页内内嵌看板可直接交互，数据刷新与权限沿用源平台</span>
            <a :href="PERF_DATA_BOARD.url" target="_blank" rel="noopener noreferrer">打开源页面 ↗</a>
          </footer>
        </section>
      </div>
    </div>

    <!-- ============ 政策与规则：绩效拆解 / 政策档案 / 广告政策 / 标签解读与问答 四子页（pc-shell 分段滑块，v-show 常驻保留手风琴态） ============ -->
    <div class="pc-section" id="pf-panel-policy" role="tabpanel" aria-labelledby="pf-tab-policy" tabindex="0" data-section="policy" v-show="section === 'policy'">
      <div class="pc-shell">
        <div class="pc-shell-head">
          <nav class="pc-subnav" @mousedown.prevent>
            <button type="button" class="pc-subtab" :class="{ active: policySub === 'breakdown' }" @click="onPolicySub('breakdown')">绩效拆解</button>
            <button type="button" class="pc-subtab" :class="{ active: policySub === 'archive' }" @click="onPolicySub('archive')">政策档案</button>
            <button type="button" class="pc-subtab" :class="{ active: policySub === 'adpolicy' }" @click="onPolicySub('adpolicy')">广告政策</button>
            <button type="button" class="pc-subtab" :class="{ active: policySub === 'guideqa' }" @click="onPolicySub('guideqa')">标签解读与问答</button>
          </nav>
        </div>
        <div class="pc-shell-body">
          <div class="pc-subpane" v-show="policySub === 'breakdown'">
      <h2 class="pc-blocktitle">{{ perfBreakdown.title }}<small>{{ perfBreakdown.desc }}</small></h2>
      <div class="pf-support-grid">
        <div v-for="x in perfBreakdown.items" :key="x.url" class="pf-shotcell">
          <a class="pf-support-card" :href="x.url" target="_blank" rel="noopener noreferrer">
            <span class="pf-support-kind">{{ x.kind }}</span>
            <strong>{{ x.label }}<SvgIcon name="external" /></strong>
          </a>
          <ShotPreview :link="x" :label="x.label" default-open />
        </div>
      </div>
          </div>

          <div class="pc-subpane" v-show="policySub === 'archive'">
      <h2 class="pc-blocktitle">常用置顶资料</h2>
      <div class="pf-pinned">
        <div v-for="d in perfPolicyPinned" :key="d.url" class="pf-shotcell">
          <a class="pf-pin" :href="d.url" target="_blank" rel="noopener noreferrer">
            <span class="pf-type-tag">{{ d.type }}</span><span>{{ d.label }}</span><SvgIcon name="external" />
          </a>
          <ShotPreview :link="d" :label="d.label" default-open />
        </div>
      </div>

      <h2 class="pc-blocktitle">月度绩效政策档案<small>11 → 1 月全量留存，最新月份默认展开，划线为已停用 / 废弃资料</small></h2>
      <div class="pf-months">
        <details v-for="m in perfPolicyMonths" :key="m.month" class="pf-month" :open="m.open">
          <summary>
            <span class="pf-month-name">{{ m.month }}</span>
            <span class="pf-month-meta">{{ monthMeta(m) }}</span>
            <span class="pf-month-chev"><SvgIcon name="up" /></span>
          </summary>
          <div class="pf-month-body">
            <div v-for="gr in m.groups" :key="gr.type" class="pf-typegroup">
              <span class="pf-type-tag">{{ gr.type }}</span>
              <div class="pf-docgrid">
                <a v-for="d in gr.items" :key="d.url" class="pf-doc" :class="{ 'is-deprecated': d.deprecated }"
                   :href="d.url" target="_blank" rel="noopener noreferrer">
                  <SvgIcon name="external" />{{ d.label }}
                </a>
              </div>
            </div>
            <ul v-if="m.notes" class="pf-month-notes">
              <li v-for="(n, ni) in m.notes" :key="ni">{{ n }}</li>
            </ul>
          </div>
        </details>
      </div>
          </div>

          <div class="pc-subpane" v-show="policySub === 'adpolicy'">
      <h2 class="pc-blocktitle">{{ perfAdPolicy.title }}<small>{{ perfAdPolicy.desc }}</small></h2>
      <div class="pf-support-grid pf-support-grid-2">
        <div v-for="x in perfAdPolicy.items" :key="x.url" class="pf-shotcell">
          <a class="pf-support-card" :href="x.url" target="_blank" rel="noopener noreferrer">
            <span class="pf-support-kind">{{ x.kind }}</span>
            <strong>{{ x.label }}<SvgIcon name="external" /></strong>
          </a>
          <ShotPreview :link="x" :label="x.label" default-open />
        </div>
      </div>
          </div>

          <div class="pc-subpane" v-show="policySub === 'guideqa'">
      <div class="pf-guide-grid">
        <div class="pf-guide-col">
          <h2 class="pc-blocktitle">绩效单双计标签解读<small>逐字整理自飞书图书馆，口径以源文档为准</small></h2>
          <article class="pf-guide-card">
            <h3><SvgIcon name="target" />{{ store.title }}</h3>
            <p class="pf-lead">{{ store.lead }}</p>
            <div v-for="gr in store.groups" :key="gr.sub" class="pf-guide-group">
              <h4>{{ gr.sub }}</h4>
              <ul><li v-for="it in gr.items" :key="it">{{ it }}</li></ul>
            </div>
            <div class="pf-prio">
              <h4>单计判定优先级（自上而下命中即止）</h4>
              <ol>
                <li v-for="p in store.priorities" :key="p.level">
                  <span class="pf-prio-num">{{ p.level }}</span>
                  <p>{{ p.cond }}<em>{{ p.result }}</em></p>
                </li>
              </ol>
              <p class="pf-prio-src">{{ store.source }}</p>
            </div>
          </article>
          <article class="pf-guide-card">
            <h3><SvgIcon name="book" />{{ guide.okr.title }}</h3>
            <div class="pf-guide-group">
              <ul><li v-for="it in guide.okr.items" :key="it">{{ it }}</li></ul>
            </div>
            <blockquote>{{ guide.okr.quote }}</blockquote>
          </article>
        </div>
        <div class="pf-guide-col">
          <h2 class="pc-blocktitle">高频问题 · 换绑重开<small>删除线为原文已失效结论，现行规则以 2026 年 10 月起为准</small></h2>
          <div class="pf-qa-rule">
            <h3><SvgIcon name="book" />{{ perfQA.rule.title }}</h3>
            <ul><li v-for="p in perfQA.rule.points" :key="p">{{ p }}</li></ul>
          </div>
          <div class="pf-qa-wrap">
            <details v-for="(c, i) in perfQA.cases" :key="i" class="pf-qa pc-acc" :open="i === 0">
              <summary>
                <span class="pc-acc-name">{{ c.q }}</span>
                <span class="pc-acc-chev"><SvgIcon name="up" /></span>
              </summary>
              <div class="pc-acc-body">
                <p v-for="(a, ai) in c.answers" :key="ai" class="pf-qa-a" :class="{ 'is-dead': a.dead }">{{ a.text }}</p>
              </div>
            </details>
          </div>
          <a class="pf-ai-card" :href="PERF_AI_LINK.url" target="_blank" rel="noopener noreferrer">
            <span class="pf-ai-icon"><SvgIcon name="target" /></span>
            <span>
              <strong>{{ PERF_AI_LINK.label }}</strong>
            </span>
            <span class="pf-ai-go"><SvgIcon name="arrow" /></span>
          </a>
        </div>
      </div>
          </div>
        </div>
      </div>
      <div class="pf-footer">
        <span>绩效管理 · 政策与资料同步自飞书《图书馆持续更新中～》第 2、3 节</span>
        <span>正式考核与申诉以官方流程为准，本页不自行重算</span>
      </div>
    </div>
  </div>
</template>
