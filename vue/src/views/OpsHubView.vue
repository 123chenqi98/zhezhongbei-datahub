<script setup>
import SectionContact from '../components/SectionContact.vue';
// 运营协同 Hub（与原生 index.html 的 renderOpsHub 1:1 同构）：
// 固定置顶 hero + 三主页签（扫码 / 产品 / 资源&佣金），路由驱动、分区 v-show 常驻不销毁 DOM；
// 扫码段 OPS_BOARDS 多看板收进 pc-shell 子页签（iframe 不重载、逐舞台缩放档位独立保留）；
// 产品段子页内多看板再收一层页签、links[] 渲染预览截图卡，都空时兜底接入中；当前只剩产品单子页，故不出子页签行；
// 资源&佣金段为单外壳三页签（2 工具看板 + 政策文档），政策文档内嵌一层文档子页签（9月走外链按钮卡）；
// 运营新增/替换看板只改 shared/data-ops.js，本组件按数组自动渲染，组件代码无需改动
import { computed, ref, watch, nextTick, onActivated, onDeactivated } from 'vue';
import { useRoute } from 'vue-router';
import { DB } from '@shared/data-store.js';
import { opsSub } from '../composables/useHubNav.js';
import SvgIcon from '../components/SvgIcon.vue';
import ShotPreview from '../components/process/ShotPreview.vue';

const { opsHero, OPS_SECTIONS, OPS_BOARDS, OPS_EMPTY_HINT } = DB.ops;
const { resourceGroups, resourceTools } = DB.resource;

const route = useRoute();
const section = computed(() => route.params.section || 'scan');

// 主页签互切的滚动策略（与原生 switchOpsSection 同构）：不记忆、不跳转，切换前后保持当前 scrollY 原位不动。
// KeepAlive 停用时挂起，跨路由回场的首次 section 变化不介入，滚动交给 router scrollBehavior 统一回顶。
let suspended = false;
// 运营协同页晴空蓝画布开关：激活挂 body class、离场移除（与原生 route() 的 classList.toggle 同构，仅作用于运营视图）
onDeactivated(() => { suspended = true; document.body.classList.remove('on-ops'); });
onActivated(() => { suspended = false; document.body.classList.add('on-ops'); });

// scan 为根路由默认页签，URL 保持 /ops（与原生 OPS_HASH 同机制）
const tabHash = id => (id === 'scan' ? '/ops' : `/ops/${id}`);

watch(section, () => {
  if (suspended) { suspended = false; return; }
  const keepY = window.scrollY;
  nextTick(() => window.scrollTo({ top: keepY, behavior: 'instant' }));
});

// hero 鼠标跟随光斑（与原生 #opsHero 监听、DashboardHubView 同构）
const onHeroMove = e => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
};
const onHeroLeave = e => {
  e.currentTarget.style.removeProperty('--mx');
  e.currentTarget.style.removeProperty('--my');
};

// 分区数据（与原生 renderOpsHub 内 find 结果同构）
const scanTab = OPS_SECTIONS.find(t => t.id === 'scan');
const productTab = OPS_SECTIONS.find(t => t.id === 'product');
const boards = OPS_BOARDS;

// 子页签切换：写入共享单例 opsSub 驱动 App.vue 面包屑四级联动；v-show flush 后原位恢复 scrollY（与原生 .pc-subnav 委托同构）
// scan/city 存看板序号（字符串）、product 存子页 id
const onScanSub = i => {
  const sub = String(i);
  if (opsSub.value.scan === sub) return;
  const keepY = window.scrollY;
  opsSub.value = { ...opsSub.value, scan: sub };
  nextTick(() => window.scrollTo({ top: keepY, behavior: 'instant' }));
};
const onProductSub = id => {
  if (opsSub.value.product === id) return;
  const keepY = window.scrollY;
  opsSub.value = { ...opsSub.value, product: id };
  nextTick(() => window.scrollTo({ top: keepY, behavior: 'instant' }));
};
// 产品/收入子页内的看板页签（内层 pc-shell，与原生 data-nested 同构）：按 sub id 记忆各自看板序号，默认 0
const productBoardSub = ref({});
const pbSub = id => productBoardSub.value[id] || '0';
const onProductBoardSub = (id, i) => {
  const key = String(i);
  if (pbSub(id) === key) return;
  const keepY = window.scrollY;
  productBoardSub.value = { ...productBoardSub.value, [id]: key };
  nextTick(() => window.scrollTo({ top: keepY, behavior: 'instant' }));
};
// 逐舞台看板缩放（与原生 opsBoardHtml + 批量绑定同机制）：--pf-zoom 写在各自 stage 上由 CSS 变量驱动帧宽高与 scale，
// 区间 60%–100%、步进 10%、默认 80%；每个舞台独立档位，只改自定义属性，iframe 不重载、帧内交互不变
const ZOOM_MIN = 0.6, ZOOM_MAX = 1, ZOOM_STEP = 0.1, ZOOM_DEFAULT = 0.8;

// 统一的 boards 扁平列表：扫码段 OPS_BOARDS + 产品三子页 subs 里的 boards + 资源工作台工具看板
// 这样 zooms 数组只需要按这个顺序初始化，每个 board 的 stageId 用统一的前缀区分（scan-<i>/product-<subId>-<i>/resource-tool-<i>）
const productBoardsCount = (productTab.subs || []).reduce((acc, s) => acc + (s.boards?.length || 0), 0);
const allBoards = [
  ...OPS_BOARDS.map((b, i) => ({ board: b, stageId: `scan-${i}` })),
  ...(productTab.subs || []).flatMap(s => (s.boards || []).map((b, i) => ({ board: b, stageId: `product-${s.id}-${i}` }))),
  ...resourceTools.map((b, i) => ({ board: b, stageId: `resource-tool-${i}` }))
];
const zooms = ref(allBoards.map(() => ZOOM_DEFAULT));
const zoomIdx = stageId => allBoards.findIndex(x => x.stageId === stageId);
const zoomPct = stageId => `${Math.round(zooms.value[zoomIdx(stageId)] * 100)}%`;
const clampZoom = v => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(v * 100) / 100));
const zoomOut = stageId => { const i = zoomIdx(stageId); zooms.value[i] = clampZoom(zooms.value[i] - ZOOM_STEP); };
const zoomIn = stageId => { const i = zoomIdx(stageId); zooms.value[i] = clampZoom(zooms.value[i] + ZOOM_STEP); };
const zoomReset = stageId => { const i = zoomIdx(stageId); zooms.value[i] = ZOOM_DEFAULT; };
const boardIcon = b => b.icon || 'team';
const isReady = b => !!b.url;

// 计算某 product sub 是否已加载内容（boards 或 links 至少一项）
const hasSubContent = s => (s.boards?.length || s.links?.length || 0) > 0;

// iframe 懒加载（与原生 loadOpsFrames / 荣誉 loadHonorFrame 同机制）：帧首次随主页签/子页签可见时才挂 src，
// 避免 v-show=false（display:none）容器内初始化导致图表按 0 尺寸布局、首次切入错乱；已加载帧保留 src，切换不重载
const loaded = ref({});
const frameSrc = (key, b) => (loaded.value[key] ? (b.embedUrl || b.url) : undefined);
// 资源&佣金段单外壳三页签选中态（与原生 data-sub 逐字同构）：
// resMainSub 管外层 tool-<i>（工具看板）/ doc-<gid>（政策文档）；resDocSub 管政策文档内层 doc-<gid>-<i>
// 声明须前置：syncFrames 的 immediate watch 在 setup 同步阶段即执行，TDZ 要求 ref 先于 watch 声明
const resMainSub = ref('tool-0');
const resDocSub = ref(`doc-${resourceGroups[0]?.id || 'dec-policy'}-0`);
const syncFrames = () => {
  const patch = {};
  allBoards.forEach(({ stageId }) => {
    const [group, subId, idx] = stageId.split('-');
    let visible = false;
    if (group === 'scan') visible = section.value === 'scan' && opsSub.value.scan === subId;
    // product 的 stageId 形如 product-<subId>-<i>：需同时命中子页 id 与内层看板页签序号，否则帧会在不可见面板里挂 src
    else if (group === 'product') visible = section.value === 'product' && opsSub.value.product === subId && pbSub(subId) === idx;
    // resource 的 stageId 形如 resource-tool-0，split('-') 后 subId 只拿到 'tool'，
    // 须取 'resource-' 之后的完整 key（tool-0）与外层选中态 resMainSub 比较，否则帧 src 永不赋值
    else if (group === 'resource') visible = section.value === 'resource' && resMainSub.value === stageId.slice('resource-'.length);
    if (visible) patch[stageId] = true;
  });
  if (Object.keys(patch).length) loaded.value = { ...loaded.value, ...patch };
};
watch([section, () => opsSub.value.scan, () => opsSub.value.product, () => productBoardSub.value, resMainSub], syncFrames, { immediate: true, flush: 'post' });
onActivated(syncFrames);

// 资源&佣金段页签切换回调（key 命名与原生 data-sub 逐字同构）
const onResToolSub = i => { resMainSub.value = `tool-${i}`; };
const resourceDocKey = (g, i) => `doc-${g.id}-${i}`;
const resDocMainKey = g => `doc-${g.id}`;
const onResDocMain = g => { resMainSub.value = resDocMainKey(g); };
const onResDocSub = key => { resDocSub.value = key; };
// 文档分流：带 embedUrl 走内层子页签 + iframe；无 embedUrl（9月佣金政策按裁决不内嵌）不进子页签，由 shell-head 右端外链按钮承载（与原生 resourceDocPanes 同构）
const embedLinksOf = g => g.links.filter(x => x.embedUrl);
const extLinksOf = g => g.links.filter(x => !x.embedUrl);
// 政策文档 iframe 懒加载：仅资源页签激活 + 外层「政策文档」页签激活 + 当前内层文档子页签可见时才挂 src（与原生 loadOpsFrames 同机制），切走再切回不重载
const resDocLoaded = ref({});
const docFrameSrc = (key, x) => (resDocLoaded.value[key] ? (x.embedUrl || x.url) : undefined);
const syncDocFrames = () => {
  if (section.value !== 'resource') return;
  const patch = {};
  resourceGroups.forEach(g => {
    if (resMainSub.value !== resDocMainKey(g)) return;
    embedLinksOf(g).forEach((x, i) => {
      const key = resourceDocKey(g, i);
      if (resDocSub.value === key) patch[key] = true;
    });
  });
  if (Object.keys(patch).length) resDocLoaded.value = { ...resDocLoaded.value, ...patch };
};
watch([section, resMainSub, resDocSub], syncDocFrames, { immediate: true, flush: 'post' });
onActivated(syncDocFrames);
</script>

<template>
  <div class="pf op">
    <!-- 统一置顶 hero：固定模块，主页签切换不重挂载、不重置状态 -->
    <section class="pc-hero" id="opsHero" @mousemove="onHeroMove" @mouseleave="onHeroLeave">
      <div class="pc-hero-glow" aria-hidden="true"></div>
      <div class="pc-hero-body">
        <p class="pc-eyebrow">{{ opsHero.eyebrow }}</p>
        <h1>{{ opsHero.title }}</h1>
        <p class="pc-hero-desc">{{ opsHero.desc }}</p>
      </div>
      <div class="pc-contact-slot"><SectionContact :section="`ops/${section}`" /></div>
    </section>

    <nav class="pc-tabs" role="tablist" aria-label="运营协同分区" @mousedown.prevent>
      <RouterLink v-for="tab in OPS_SECTIONS" :key="tab.id" role="tab" :id="'ops-tab-' + tab.id"
        :aria-controls="'ops-panel-' + tab.id" :data-section="tab.id" :to="tabHash(tab.id)"
        :aria-selected="section === tab.id" :class="{ active: section === tab.id }">{{ tab.name }}</RouterLink>
    </nav>

    <!-- 扫码段：blocktitle + pc-shell 看板子页签，各 pane 常驻仅切显隐、iframe 不重载 -->
    <div class="pc-section" id="ops-panel-scan" role="tabpanel" aria-labelledby="ops-tab-scan" tabindex="0"
      data-section="scan" v-show="section === 'scan'">
      <h2 class="pc-blocktitle">{{ scanTab.blocktitle }}<small>{{ scanTab.tip }}</small></h2>
      <div class="pc-shell">
        <div class="pc-shell-head">
          <nav class="pc-subnav" @mousedown.prevent>
            <button v-for="(b, i) in boards" :key="b.name" type="button" class="pc-subtab"
              :class="{ active: opsSub.scan === String(i) }" @click="onScanSub(i)">{{ b.name }}</button>
          </nav>
        </div>
        <div class="pc-shell-body">
          <div v-for="(b, i) in boards" :key="b.name" class="pc-subpane" :data-pane="String(i)"
            v-show="opsSub.scan === String(i)">
            <div class="pf-stage">
              <section class="pc-dashstage" :id="'opsDashStage-scan-' + i"
                :style="{ '--pf-zoom': zooms[zoomIdx('scan-' + i)].toFixed(2) }">
                <header class="pc-dashstage-head">
                  <span class="pc-dashstage-icon"><SvgIcon :name="boardIcon(b)" /></span>
                  <span class="pc-dashstage-title">
                    <span class="pc-dashstage-kind">{{ b.kind }}</span>
                    <strong>{{ b.name }}</strong>
                    <small>{{ b.note }}</small>
                  </span>
                  <span class="pc-dashstage-actions">
                    <span v-if="isReady(b)" class="pf-zoom" role="group" aria-label="看板缩放控制" @mousedown.prevent>
                      <button type="button" class="pf-zoom-btn" aria-label="缩小" title="缩小"
                        :disabled="zooms[zoomIdx('scan-' + i)] <= ZOOM_MIN" @click="zoomOut('scan-' + i)"><SvgIcon name="minus" /></button>
                      <button type="button" class="pf-zoom-val" title="点击恢复默认 80%" @click="zoomReset('scan-' + i)">{{ zoomPct('scan-' + i) }}</button>
                      <button type="button" class="pf-zoom-btn" aria-label="放大" title="放大"
                        :disabled="zooms[zoomIdx('scan-' + i)] >= ZOOM_MAX" @click="zoomIn('scan-' + i)"><SvgIcon name="plus" /></button>
                    </span>
                    <span class="pc-fresh"><i></i>{{ b.update }}</span>
                    <a v-if="isReady(b)" class="pc-btn" :href="b.url" target="_blank" rel="noopener noreferrer"><SvgIcon name="external" />打开源页面</a>
                  </span>
                </header>
                <div v-if="isReady(b)" class="pc-dashstage-body">
                  <div class="pf-framewrap"><iframe class="pf-frameiframe" :src="frameSrc('scan-' + i, b)"
                    :title="b.name + '（页内内嵌交互看板）'" allow="fullscreen"></iframe></div>
                </div>
                <div v-else class="pc-dashstage-body is-missing">
                  <div class="pc-dashstage-empty">
                    <SvgIcon :name="boardIcon(b)" />
                    <p>看板接入中</p>
                    <span>「{{ b.name }}」链接待接入<br>链接填入 <code>shared/data-ops.js</code> 的 OPS_BOARDS 后，本页自动切换为页内内嵌看板</span>
                  </div>
                </div>
                <footer class="pc-dashstage-foot">
                  <span v-if="isReady(b)">页内内嵌看板可直接交互，数据刷新与权限沿用源平台<template v-if="b.owner"> · 负责人 {{ b.owner }}</template></span>
                  <span v-else>看板接入后支持页内内嵌交互，数据刷新与权限沿用源平台</span>
                  <a v-if="isReady(b)" :href="b.url" target="_blank" rel="noopener noreferrer">打开源页面 ↗</a>
                  <span v-else>链接待接入</span>
                </footer>
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 产品段：子页签承载产品子页；当前只剩单个子页，故不出子页签行、直接出内容 -->
    <div class="pc-section" id="ops-panel-product" role="tabpanel" aria-labelledby="ops-tab-product" tabindex="0"
      data-section="product" v-show="section === 'product'">
      <h2 class="pc-blocktitle">{{ productTab.blocktitle || productTab.name }}<small>{{ productTab.tip || '' }}</small></h2>
      <div :class="{ 'pc-shell': productTab.subs.length > 1 }">
        <div v-if="productTab.subs.length > 1" class="pc-shell-head">
          <nav class="pc-subnav" @mousedown.prevent>
            <button v-for="s in productTab.subs" :key="s.id" type="button" class="pc-subtab"
              :class="{ active: opsSub.product === s.id }" @click="onProductSub(s.id)">{{ s.name }}</button>
          </nav>
        </div>
        <div :class="{ 'pc-shell-body': productTab.subs.length > 1 }">
          <div v-for="s in productTab.subs" :key="s.id" class="pc-subpane" :data-pane="s.id"
            v-show="opsSub.product === s.id">
            <!-- boards：≥2 个收进内层 pc-shell 子页签（与资源工作台工具/城市控比同范式），单看板不加页签行、保持原版式 -->
            <div :class="{ 'pc-shell': (s.boards || []).length > 1 }">
              <div v-if="(s.boards || []).length > 1" class="pc-shell-head">
                <nav class="pc-subnav" @mousedown.prevent>
                  <button v-for="(b, i) in s.boards" :key="b.name" type="button" class="pc-subtab"
                    :class="{ active: pbSub(s.id) === String(i) }" @click="onProductBoardSub(s.id, i)">{{ b.name }}</button>
                </nav>
              </div>
              <div :class="{ 'pc-shell-body': (s.boards || []).length > 1 }">
                <div v-for="(b, i) in s.boards" :key="b.name" class="pc-subpane" :data-pane="'pb-' + s.id + '-' + i"
                  v-show="pbSub(s.id) === String(i)">
                  <div class="pf-stage">
                    <section class="pc-dashstage" :id="'opsDashStage-product-' + s.id + '-' + i"
                      :style="{ '--pf-zoom': zooms[zoomIdx('product-' + s.id + '-' + i)].toFixed(2) }">
                      <header class="pc-dashstage-head">
                        <span class="pc-dashstage-icon"><SvgIcon :name="boardIcon(b)" /></span>
                        <span class="pc-dashstage-title">
                          <span class="pc-dashstage-kind">{{ b.kind }}</span>
                          <strong>{{ b.name }}</strong>
                          <small>{{ b.note }}</small>
                        </span>
                        <span class="pc-dashstage-actions">
                          <span v-if="isReady(b)" class="pf-zoom" role="group" aria-label="看板缩放控制" @mousedown.prevent>
                            <button type="button" class="pf-zoom-btn" aria-label="缩小" title="缩小"
                              :disabled="zooms[zoomIdx('product-' + s.id + '-' + i)] <= ZOOM_MIN" @click="zoomOut('product-' + s.id + '-' + i)"><SvgIcon name="minus" /></button>
                            <button type="button" class="pf-zoom-val" title="点击恢复默认 80%" @click="zoomReset('product-' + s.id + '-' + i)">{{ zoomPct('product-' + s.id + '-' + i) }}</button>
                            <button type="button" class="pf-zoom-btn" aria-label="放大" title="放大"
                              :disabled="zooms[zoomIdx('product-' + s.id + '-' + i)] >= ZOOM_MAX" @click="zoomIn('product-' + s.id + '-' + i)"><SvgIcon name="plus" /></button>
                          </span>
                          <span class="pc-fresh"><i></i>{{ b.update || '' }}</span>
                          <a v-if="isReady(b)" class="pc-btn" :href="b.url" target="_blank" rel="noopener noreferrer"><SvgIcon name="external" />打开源页面</a>
                        </span>
                      </header>
                      <div v-if="isReady(b)" class="pc-dashstage-body">
                        <div class="pf-framewrap"><iframe class="pf-frameiframe" :src="frameSrc('product-' + s.id + '-' + i, b)"
                          :title="b.name + '（页内内嵌交互看板）'" allow="fullscreen"></iframe></div>
                      </div>
                      <div v-else class="pc-dashstage-body is-missing">
                        <div class="pc-dashstage-empty">
                          <SvgIcon :name="boardIcon(b)" />
                          <p>看板接入中</p>
                          <span>「{{ b.name }}」链接待接入<br>链接填入 <code>shared/data-ops.js</code> 后，本页自动切换为页内内嵌看板</span>
                        </div>
                      </div>
                      <footer class="pc-dashstage-foot">
                        <span v-if="isReady(b)">页内内嵌看板可直接交互，数据刷新与权限沿用源平台<template v-if="b.owner"> · 负责人 {{ b.owner }}</template></span>
                        <span v-else>看板接入后支持页内内嵌交互，数据刷新与权限沿用源平台</span>
                        <a v-if="isReady(b)" :href="b.url" target="_blank" rel="noopener noreferrer">打开源页面 ↗</a>
                        <span v-else>链接待接入</span>
                      </footer>
                    </section>
                  </div>
                  <!-- 看板自带文档：预览截图卡（默认展开，缺图自动降级） -->
                  <div v-if="b.links?.length" class="pf-support-grid" style="margin-top:16px">
                    <div v-for="x in b.links" :key="x.url" class="pf-shotcell">
                      <a class="pf-support-card" :href="x.url" target="_blank" rel="noopener noreferrer">
                        <span class="pf-support-kind">{{ x.kind }}</span>
                        <strong>{{ x.name }}<SvgIcon name="external" /></strong>
                        <p v-if="x.note">{{ x.note }}</p>
                      </a>
                      <ShotPreview :link="x" :label="x.name" :default-open="true" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <!-- links 网格（外链卡，无截图面板） -->
            <div v-if="s.links?.length" class="pf-support-grid" :style="{ marginTop: (s.boards?.length ? '16px' : '0') }">
              <div v-for="x in s.links" :key="x.url" class="pf-shotcell">
                <a class="pf-support-card" :href="x.url" target="_blank" rel="noopener noreferrer">
                  <span class="pf-support-kind">{{ x.kind }}</span>
                  <strong>{{ x.name }}<SvgIcon name="external" /></strong>
                  <p v-if="x.note">{{ x.note }}</p>
                </a>
              </div>
            </div>
            <!-- 空状态兜底（boards 和 links 都无） -->
            <div v-if="!hasSubContent(s)" class="pc-dashstage-body is-missing">
              <div class="pc-dashstage-empty">
                <SvgIcon :name="s.icon" />
                <p>{{ s.name }}看板接入中</p>
                <span>{{ OPS_EMPTY_HINT }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 资源&佣金段（资源工作台）：单个 pc-shell 外层三页签（监控看板 / 12月资源计算器 / 政策文档），政策文档面板内嵌文档子页签（与原生 renderOpsHub 同构）；2026-12-09 起历史工具折叠区与图书馆 footer 整条链路删除 -->
    <!-- 2026-12-09 移除原「资源&佣金 / 负责人 示例角色」分区头 h2：与下方「资源工作台」标题相邻重复，后者作为本页签唯一大标题（其他页签分区头不动） -->
    <div class="pc-section" id="ops-panel-resource" role="tabpanel" aria-labelledby="ops-tab-resource" tabindex="0"
      data-section="resource" v-show="section === 'resource'">
      <!-- 资源工作台：单个 pc-shell 外层三页签——2 个风神看板（tool-<i>，缩放舞台，stage 前缀 resource-tool-；pane 常驻 v-show、iframe 不重载）
        + 政策文档（doc-<gid>）；政策文档面板内嵌一层 pc-shell 文档子页签（doc-<gid>-<i>：手册/12月走 iframe，9月无 embedUrl 走外链按钮卡）。
        外层 resMainSub / 内层 resDocSub 两个状态各自独立，嵌套切换互不波及；文档块不再单独渲染 blocktitle，组名即外层页签文案 -->
      <h2 class="pc-blocktitle">资源工作台<small>资源监控看板 / 12月资源计算器 / 政策文档 · 页内内嵌、一步直达源平台</small></h2>
      <div class="pc-shell">
        <div class="pc-shell-head">
          <nav class="pc-subnav" @mousedown.prevent>
            <button v-for="(b, i) in resourceTools" :key="b.name" type="button" class="pc-subtab"
              :class="{ active: resMainSub === 'tool-' + i }" @click="onResToolSub(i)">{{ b.name }}</button>
            <button v-for="g in resourceGroups" :key="g.id" type="button" class="pc-subtab"
              :class="{ active: resMainSub === resDocMainKey(g) }" @click="onResDocMain(g)">{{ g.name }}</button>
          </nav>
        </div>
        <div class="pc-shell-body">
          <div v-for="(b, i) in resourceTools" :key="b.name" class="pc-subpane" :data-pane="'tool-' + i"
            v-show="resMainSub === 'tool-' + i">
            <div class="pf-stage">
              <section class="pc-dashstage" :id="'opsDashStage-resource-tool-' + i"
                :style="{ '--pf-zoom': zooms[zoomIdx('resource-tool-' + i)].toFixed(2) }">
                <header class="pc-dashstage-head">
                  <span class="pc-dashstage-icon"><SvgIcon :name="boardIcon(b)" /></span>
                  <span class="pc-dashstage-title">
                    <span class="pc-dashstage-kind">{{ b.kind }}</span>
                    <strong>{{ b.name }}</strong>
                    <small>{{ b.note }}</small>
                  </span>
                  <span class="pc-dashstage-actions">
                    <span v-if="isReady(b)" class="pf-zoom" role="group" aria-label="看板缩放控制" @mousedown.prevent>
                      <button type="button" class="pf-zoom-btn" aria-label="缩小" title="缩小"
                        :disabled="zooms[zoomIdx('resource-tool-' + i)] <= ZOOM_MIN" @click="zoomOut('resource-tool-' + i)"><SvgIcon name="minus" /></button>
                      <button type="button" class="pf-zoom-val" title="点击恢复默认 80%" @click="zoomReset('resource-tool-' + i)">{{ zoomPct('resource-tool-' + i) }}</button>
                      <button type="button" class="pf-zoom-btn" aria-label="放大" title="放大"
                        :disabled="zooms[zoomIdx('resource-tool-' + i)] >= ZOOM_MAX" @click="zoomIn('resource-tool-' + i)"><SvgIcon name="plus" /></button>
                    </span>
                    <span class="pc-fresh"><i></i>{{ b.update }}</span>
                    <a v-if="isReady(b)" class="pc-btn" :href="b.url" target="_blank" rel="noopener noreferrer"><SvgIcon name="external" />打开源页面</a>
                  </span>
                </header>
                <div v-if="isReady(b)" class="pc-dashstage-body">
                  <div class="pf-framewrap"><iframe class="pf-frameiframe" :src="frameSrc('resource-tool-' + i, b)"
                    :title="b.name + '（页内内嵌交互看板）'" allow="fullscreen"></iframe></div>
                </div>
                <div v-else class="pc-dashstage-body is-missing">
                  <div class="pc-dashstage-empty">
                    <SvgIcon :name="boardIcon(b)" />
                    <p>看板接入中</p>
                    <span>「{{ b.name }}」链接待接入<br>链接填入 <code>shared/data-resource.js</code> 后，本页自动切换为页内内嵌看板</span>
                  </div>
                </div>
                <footer class="pc-dashstage-foot">
                  <span v-if="isReady(b)">页内内嵌看板可直接交互，数据刷新与权限沿用源平台</span>
                  <span v-else>看板接入后支持页内内嵌交互，数据刷新与权限沿用源平台</span>
                  <a v-if="isReady(b)" :href="b.url" target="_blank" rel="noopener noreferrer">打开源页面 ↗</a>
                  <span v-else>链接待接入</span>
                </footer>
              </section>
            </div>
          </div>
          <!-- 政策文档外层 pane：内嵌一层 pc-shell，内层子页签由 resDocSub 独立驱动（与原生 resourceDocPanes 同构）；
            带 embedUrl 的手册/12月走子页签 + iframe，无 embedUrl 的 9月不进子页签，渲染为 shell-head 右端 op-doc-extbtn 外链按钮（点击新标签打开） -->
          <div v-for="g in resourceGroups" :key="g.id" class="pc-subpane" :data-pane="resDocMainKey(g)"
            v-show="resMainSub === resDocMainKey(g)">
            <div class="pc-shell">
              <div class="pc-shell-head">
                <nav class="pc-subnav" @mousedown.prevent>
                  <button v-for="(x, i) in embedLinksOf(g)" :key="x.name" type="button" class="pc-subtab"
                    :class="{ active: resDocSub === resourceDocKey(g, i) }" @click="onResDocSub(resourceDocKey(g, i))">{{ x.name }}</button>
                </nav>
                <a v-for="x in extLinksOf(g)" :key="x.name" class="pc-btn op-doc-extbtn"
                  :href="x.url" target="_blank" rel="noopener noreferrer"><SvgIcon name="external" />{{ x.name }}</a>
              </div>
              <div class="pc-shell-body">
                <div v-for="(x, i) in embedLinksOf(g)" :key="x.name" class="pc-subpane" :data-pane="resourceDocKey(g, i)"
                  v-show="resDocSub === resourceDocKey(g, i)">
                  <div class="pf-stage">
                    <section class="pc-dashstage rs-doc-stage" :id="'opsDocStage-' + g.id + '-' + i">
                      <header class="pc-dashstage-head">
                        <span class="pc-dashstage-icon"><SvgIcon name="book" /></span>
                        <span class="pc-dashstage-title">
                          <span class="pc-dashstage-kind">{{ x.kind || '飞书 Wiki' }}</span>
                          <strong>{{ x.name }}</strong>
                          <small>{{ x.note }}</small>
                        </span>
                        <span class="pc-dashstage-actions">
                          <a class="pc-btn" :href="x.url" target="_blank" rel="noopener noreferrer"><SvgIcon name="external" />打开源页面</a>
                        </span>
                      </header>
                      <div class="pc-dashstage-body">
                        <div class="pf-framewrap">
                          <iframe class="pf-frameiframe" :src="docFrameSrc(resourceDocKey(g, i), x)"
                            :title="x.name + '（页内内嵌文档）'" allow="fullscreen"></iframe>
                        </div>
                      </div>
                      <footer class="pc-dashstage-foot">
                        <span>页内内嵌飞书文档，权限与刷新沿用源平台</span>
                        <a :href="x.url" target="_blank" rel="noopener noreferrer">打开源页面 ↗</a>
                      </footer>
                    </section>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>
