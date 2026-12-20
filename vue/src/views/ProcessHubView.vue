<script setup>
import SectionContact from '../components/SectionContact.vue';
// 过程管理作战台：固定置顶 hero（三页签不切文案/操作）+ 总览（场景卡 + T-1/实时双泳道）｜指标数据（页内子切换：明细查询 / 做工名单 / 拜访分析）｜指标口径
// 链接数据全部来自 shared/data-process.js，后续补链接只改数据文件
import { ref, computed, watch, nextTick, onMounted, onUnmounted, onActivated, onDeactivated } from 'vue';
import { useRoute } from 'vue-router';
import { DB } from '@shared/data-store.js';
import SvgIcon from '../components/SvgIcon.vue';
import PmAvatar from '../components/people/PmAvatar.vue';
import { processSub } from '../composables/useHubNav.js';

const {
  SPEC_URL, SOP_URL, ONE_PAGER_SHOT,
  T1_BOARDS, RT_BOARDS, DETAIL_DASH_STAGE, ACTION_DASH_STAGE, ACTION_SHEET_STAGE,
  processLinks, metricCallout, metricRows, detailLinks, actionLinks, visitLink
} = DB.process;
import ProcessMetricCards from '../components/process/ProcessMetricCards.vue';
import ProcessPocMap from '../components/process/ProcessPocMap.vue';
import ProcessDashStage from '../components/process/ProcessDashStage.vue';

const route = useRoute();
const section = computed(() => route.params.section || 'data');
const tabs = [
  ['data', '总览'],
  ['detail', '指标数据'],
  ['metrics', '指标口径']
];

// 指标数据页内子切换：明细查询 / 做工名单 / 拜访分析（三 pane v-show 常驻，筛选词与过滤态各自保留；切换不回顶、保持当前 scrollY）
// subView 指向共享单例 processSub：子页签切换同步给 App.vue 面包屑（与原生 processSub 同构）
const subView = processSub;
// 统一滚动还原：nextTick 等 Vue flush 后再用 rAF 等浏览器 layout 完成；
// pane 显隐切换会在 layout 阶段触发 scroll anchoring/clamping，同步 scrollTo 会被改写，rAF 才能稳定还原 keepY
const restoreY = keepY => nextTick(() => requestAnimationFrame(() => window.scrollTo({ top: keepY, behavior: 'instant' })));

const onSubTab = key => {
  if (subView.value === key) return;
  const keepY = window.scrollY;
  subView.value = key;
  restoreY(keepY);
};

// 总览 T-1 区三个看板的分段切换（东区过程看板 / 东区过程管理聚合表 / 浙中北过程看板）：
// 三 pane v-show 常驻，切换不回顶、保持当前 scrollY；与指标数据页子切换同构但独立状态，不写入 processSub 面包屑
const t1View = ref('t1-0');
const onT1Tab = key => {
  if (t1View.value === key) return;
  const keepY = window.scrollY;
  t1View.value = key;
  restoreY(keepY);
};

// 总览实时区两个看板的分段切换（浙中北过程管理·实时 / 浙中北过程管理看板·实时）：同构 keepY
const rtView = ref('rt-0');
const onRtTab = key => {
  if (rtView.value === key) return;
  const keepY = window.scrollY;
  rtView.value = key;
  restoreY(keepY);
};

// 总览外层 T-1 / 实时 分区切换：独立状态，不写 processSub
const overviewView = ref('t1');
const onOverviewTab = key => {
  if (overviewView.value === key) return;
  const keepY = window.scrollY;
  overviewView.value = key;
  restoreY(keepY);
};

// 主页签互切的滚动策略（与原生 switchProcessSection 同构）：不记忆、不跳转，切换前后保持当前 scrollY 原位不动。
// v-show 隐藏分区后文档高度收缩，浏览器会钳制 scrollY 或触发 scroll anchoring，故在 nextTick（v-show flush 后）显式恢复 keepY。
// KeepAlive 停用时挂起，跨路由回场的首次 section 变化不介入，滚动交给 router scrollBehavior 统一回顶（与原生 restore=false 对齐）。
// 还原只走 nextTick 微任务：不能用 requestAnimationFrame（后台标签 rAF 节流会堆积过期回调，跨路由后仍触发旧滚动）。
let suspended = false;
onDeactivated(() => { suspended = true; });
onActivated(() => { suspended = false; });
watch(section, () => {
  if (suspended) { suspended = false; return; }
  const keepY = window.scrollY;
  nextTick(() => {
    window.scrollTo({ top: keepY, behavior: 'instant' });
  });
});

// 主页签条右端 SOP 入口的头像：复用板块对接人（与客开图书馆入口带示例角色头像同构）
const sopContact = DB.poc?.SECTION_CONTACTS?.process || '';

// 三页签统一置顶 hero：固定「过程管理数据中心」，不随分区切换变更内容或状态（与原生 heroConf 同构）
const heroConf = {
  eyebrow: 'PROCESS MANAGEMENT', title: '过程管理数据中心',
  desc: '按「来做什么」组织入口：复盘昨天、盯今天、查数据、看口径。T-1 用于过程复盘，数据看板用于当天跟进；正式考核以官方绩效口径为准，所有入口沿用源平台刷新与权限。',
  actions: [['查看一页纸', ONE_PAGER_SHOT, 'image', false, 'lightbox', '过程管理指标口径一页通'], ['查看规范', SPEC_URL, 'external', false]]
};

// Hero「查看一页纸」页内 lightbox（与原生 openDocLightbox 同构）：src/alt 数据驱动，new Image 预载校验，缺图降级待补充占位；no-note 隐藏截图免责胶囊，Teleport body 不新开标签页
const opOpen = ref(false);
const opFailed = ref(false);
const opSrc = ref('');
const opAlt = ref('');
const openDocLightbox = (src, alt) => {
  opFailed.value = false;
  opSrc.value = src;
  opAlt.value = alt || '';
  const probe = new Image();
  probe.onload = () => { opOpen.value = true; };
  probe.onerror = () => { opFailed.value = true; opOpen.value = true; };
  probe.src = src;
};
const closeOnePager = () => { opOpen.value = false; };
const onOpKey = e => { if (e.key === 'Escape' && opOpen.value) closeOnePager(); };
onMounted(() => document.addEventListener('keydown', onOpKey));
onUnmounted(() => { document.removeEventListener('keydown', onOpKey); document.body.style.overflow = ''; });
watch(opOpen, v => { document.body.style.overflow = v ? 'hidden' : ''; });

const lanes = [
  { id: 'lane-t1', key: 't1', label: 'T-1', note: '前一日数据 · 用于过程复盘', pulse: false, rows: processLinks.t1 },
  { id: 'lane-rt', key: 'rt', label: '实时', note: '日内 14:00 / 18:00 定时更新 · 用于当天跟进', pulse: true, rows: processLinks.rt }
];

const kindIcon = { '飞书表格': 'book', '风神看板': 'chart', '网页链接': 'target' };

// hero 鼠标跟随光斑
const onHeroMove = e => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
};
const onHeroLeave = e => {
  e.currentTarget.style.removeProperty('--mx');
  e.currentTarget.style.removeProperty('--my');
};

const detailNote = '聚合看板为源查询页内嵌版，非独立重建图表；内嵌受限时使用下方原始查询入口。进入源页须核对区域、日期和行数上限，不自动继承网页筛选。';
const actionNote = '做工名单为 T-1 底表查询入口，随飞书总表每天 14:00 更新；进入源页须核对区域、日期和行数上限，不自动继承网页筛选。';
</script>

<template>
  <div class="pc">
    <!-- 统一置顶 hero：固定模块，切页签不重挂载、不重置状态 -->
    <section class="pc-hero" id="pcHero" @mousemove="onHeroMove" @mouseleave="onHeroLeave">
      <div class="pc-hero-glow" aria-hidden="true"></div>
      <div class="pc-hero-body">
        <p class="pc-eyebrow">{{ heroConf.eyebrow }}</p>
        <h1>{{ heroConf.title }}</h1>
        <p class="pc-hero-desc">{{ heroConf.desc }}</p>
      </div>
      <div class="pc-hero-side">
        <SectionContact section="process" />
        <div class="pc-docactions">
          <template v-for="([label, url, icon, primary, kind, alt], i) in heroConf.actions" :key="label">
            <button v-if="kind === 'lightbox'" type="button" class="pc-btn pc-onepager-btn" :style="{ '--i': i }" @click="openDocLightbox(url, alt)">
              <SvgIcon :name="icon" />{{ label }}
            </button>
            <a v-else :href="url" target="_blank" rel="noopener noreferrer"
               class="pc-btn" :class="{ 'pc-btn-primary': primary }" :style="{ '--i': i }">
              <SvgIcon :name="icon" />{{ label }}
            </a>
          </template>
        </div>
      </div>
    </section>

    <nav class="pc-tabs" role="tablist" aria-label="过程管理分区" @mousedown.prevent>
      <RouterLink v-for="[id, name] in tabs" :key="id" role="tab" :data-section="id"
        :to="id === 'data' ? '/process' : `/process/${id}`"
        :aria-selected="section === id" :class="{ active: section === id }">{{ name }}</RouterLink>
      <!-- 主页签条右端 SOP 入口：描边次按钮，对齐客开「图书馆 · 持续更新中」入口（复用 SOP_URL 单源） -->
      <a class="pc-tab-link" :href="SOP_URL" target="_blank" rel="noopener noreferrer">
        <SvgIcon name="external" />查看 SOP
        <span v-if="sopContact" class="pc-tab-avatar" role="img" :aria-label="sopContact" :title="sopContact">
          <PmAvatar :name="sopContact" :size="20" />
        </span>
      </a>
    </nav>

    <!-- ============ 总览：作战台（v-show 常驻，切页签不销毁 DOM、不丢滚动/展开态） ============ -->
    <div class="pc-section" data-section="data" v-show="section === 'data'">
      <!-- 嵌套分段：外层 [T-1 | 实时]，内层各自看板大舞台切换；去掉泳道头，外层按钮即分区标识 -->
      <div class="pc-shell">
        <div class="pc-shell-head">
          <nav class="pc-subnav" @mousedown.prevent>
            <button type="button" class="pc-subtab" :class="{ active: overviewView === 't1' }" @click="onOverviewTab('t1')">T-1</button>
            <button type="button" class="pc-subtab" :class="{ active: overviewView === 'rt' }" @click="onOverviewTab('rt')">实时</button>
          </nav>
        </div>
        <div class="pc-shell-body">
          <!-- T-1 分区：三个看板分段 -->
          <div class="pc-subpane" v-show="overviewView === 't1'">
            <div class="pc-shell">
              <div class="pc-shell-head">
                <nav class="pc-subnav" @mousedown.prevent>
                  <button v-for="(b, i) in T1_BOARDS" :key="i" type="button" class="pc-subtab"
                    :class="{ active: t1View === 't1-' + i }" @click="onT1Tab('t1-' + i)">{{ b.name }}</button>
                </nav>
              </div>
              <div class="pc-shell-body">
                <div v-for="(b, i) in T1_BOARDS" :key="i" class="pc-subpane" v-show="t1View === 't1-' + i">
                  <ProcessDashStage :stage="b" />
                </div>
              </div>
            </div>
          </div>
          <!-- 实时分区：两个看板分段 -->
          <div class="pc-subpane" v-show="overviewView === 'rt'">
            <div class="pc-shell">
              <div class="pc-shell-head">
                <nav class="pc-subnav" @mousedown.prevent>
                  <button v-for="(b, i) in RT_BOARDS" :key="i" type="button" class="pc-subtab"
                    :class="{ active: rtView === 'rt-' + i }" @click="onRtTab('rt-' + i)">{{ b.name }}</button>
                </nav>
              </div>
              <div class="pc-shell-body">
                <div v-for="(b, i) in RT_BOARDS" :key="i" class="pc-subpane" v-show="rtView === 'rt-' + i">
                  <ProcessDashStage :stage="b" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 过程管理 · 找人地图（仅总览显示） -->
      <ProcessPocMap />
    </div>

    <!-- ============ 指标数据（v-show 常驻：明细查询/做工名单/拜访分析子切换，三套筛选态各自保留） ============ -->
    <div class="pc-section" data-section="detail" v-show="section === 'detail'">
      <div class="pc-shell">
        <div class="pc-shell-head">
          <nav class="pc-subnav" @mousedown.prevent>
            <button type="button" class="pc-subtab" :class="{ active: subView === 'detail' }" @click="onSubTab('detail')">明细查询</button>
            <button type="button" class="pc-subtab" :class="{ active: subView === 'action' }" @click="onSubTab('action')">做工名单</button>
            <button type="button" class="pc-subtab" :class="{ active: subView === 'visit' }" @click="onSubTab('visit')">拜访分析</button>
          </nav>
        </div>
        <div class="pc-shell-body">
          <div class="pc-subpane" v-show="subView === 'detail'">
        <ProcessDashStage :stage="DETAIL_DASH_STAGE" />
        <ProcessMetricCards :links="detailLinks" variant="detail" :note="detailNote" />
      </div>

      <div class="pc-subpane" v-show="subView === 'action'">
        <ProcessDashStage :stage="ACTION_DASH_STAGE" />
        <ProcessDashStage :stage="ACTION_SHEET_STAGE" />
        <ProcessMetricCards :links="actionLinks" variant="action" :note="actionNote" />
          </div>

          <div class="pc-subpane" v-show="subView === 'visit'">
            <ProcessDashStage :stage="visitLink" />
          </div>
        </div>
      </div>
    </div>

    <!-- ============ 指标口径（v-show 常驻：details 展开/收起态保留） ============ -->
    <div class="pc-section" data-section="metrics" v-show="section === 'metrics'">
      <div class="pc-mcallout">
        <p class="pc-mcallout-title"><SvgIcon name="search" />人效口径说明</p>
        <p v-for="(x, ci) in metricCallout.items" :key="ci">{{ x }}</p>
        <p class="pc-mcallout-link">详见：<a :href="metricCallout.link.url" target="_blank" rel="noopener noreferrer"><SvgIcon name="external" />{{ metricCallout.link.label }}</a></p>
      </div>
      <div class="pc-accwrap">
        <details v-for="(r, i) in metricRows" :key="r.name" class="pc-acc" :open="i === 0">
          <summary>
            <span class="pc-acc-name"><i>{{ String(i + 1).padStart(2, '0') }}</i>{{ r.name }}</span>
            <span class="pc-targetbadge">{{ r.target }}</span>
            <span class="pc-acc-chev"><SvgIcon name="up" /></span>
          </summary>
          <div class="pc-acc-body">
            <ul class="pc-acc-rules">
              <li v-for="(x, ri) in r.rules" :key="ri">{{ x }}</li>
            </ul>
            <div class="pc-acc-quote" v-if="r.notes && r.notes.length">
              <p v-for="(n, ni) in r.notes" :key="ni">
                <template v-if="typeof n === 'string'">{{ n }}</template>
                <template v-else>{{ n.text }}<a class="pc-acc-link" :href="n.link.url" target="_blank" rel="noopener noreferrer"><SvgIcon name="external" />{{ n.link.label }}</a></template>
              </p>
            </div>
            <div class="pc-acc-compliance" v-if="r.compliance">
              <p class="pc-acc-comp-title"><SvgIcon name="book" />{{ r.compliance.title }}</p>
              <ul class="pc-acc-comp-list">
                <li v-for="(x, pi) in r.compliance.points" :key="pi">{{ x }}</li>
              </ul>
              <p class="pc-acc-warn">{{ r.compliance.warn }}</p>
              <div class="pc-acc-comp-links">
                <a v-for="(x, li) in r.compliance.links" :key="li" :href="x.url" target="_blank" rel="noopener noreferrer"><SvgIcon name="external" />{{ x.label }}</a>
              </div>
            </div>
          </div>
        </details>
      </div>
    </div>

    <!-- Hero「查看一页纸」页内放大灯箱：Teleport body，no-note 无免责胶囊；缺图显示待补充占位（与原生 pc-lightbox 同构） -->
    <Teleport to="body">
      <div v-if="opOpen" class="pc-lightbox no-note" role="dialog" aria-modal="true" aria-label="截图放大预览"
           @click.self="closeOnePager">
        <button type="button" class="pc-lightbox-close" aria-label="关闭放大预览" @click="closeOnePager">×</button>
        <img v-if="!opFailed" class="pc-lightbox-img" :src="opSrc" :alt="opAlt" @click.stop>
        <div v-else class="pc-lightbox-empty">
          <p>「过程管理指标口径一页通」图片待补充</p>
          <span>把图片命名为 <code>one-pager.png</code> 放入 assets/shots/ 后自动显示</span>
        </div>
      </div>
    </Teleport>
  </div>
</template>
