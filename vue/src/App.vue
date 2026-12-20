<script setup>
// 布局壳：与原生版 .shell / .sidebar / .topbar / gallery 弹窗结构 1:1
import { computed, ref, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { authClient } from '@shared/auth-client.js';
import { DB, honorSubName } from '@shared/data-store.js';
import { VOTE_LINK } from '@shared/topbar-links.js';
import SvgIcon from './components/SvgIcon.vue';
import AssistantWidget from './components/AssistantWidget.vue';
import TopSearch from './components/TopSearch.vue';
import ChangelogButton from './components/ChangelogButton.vue';
import AuthUserBar from './components/AuthUserBar.vue';
import { processSub, perfSub, honorSub, custSub, opsSub, PROCESS_MAIN, PROCESS_SUB, PF_MAIN, PF_SUB } from './composables/useHubNav.js';

// 业务数据全部来自登录后 bootstrap 的运行时数据层（不再静态打包）
const { modules, modById, FEEDBACK_FORM_URL } = DB.site;
const { topicById } = DB.topics;
const { honorTabs } = DB.honor;
const { customerTabs } = DB.customer;
const { OPS_SECTIONS, OPS_BOARDS } = DB.ops;
const { dashTabs } = DB.dashboard;

const route = useRoute();
const router = useRouter();
const analyticsUser = ref(authClient.user);
let stopAnalyticsAuth = null;
onMounted(() => {
  stopAnalyticsAuth = authClient.subscribe((snapshot) => { analyticsUser.value = snapshot.user; });
});
onUnmounted(() => { stopAnalyticsAuth?.(); });
const isAnalyticsAdmin = computed(() => Boolean(analyticsUser.value && analyticsUser.value.analytics_admin));
const adminConsoleUrl = computed(() => {
  const base = authClient.baseURL || '';
  const token = authClient.token || '';
  return `${base}/admin/${token ? `?token=${encodeURIComponent(token)}` : ''}`;
});

// 面包屑：与原生版各 renderXxx() 写入 #crumb 的内容一致
const crumb = computed(() => {
  if (route.name === 'home') return { plain: '生活服务 / 浙中北区域', current: '浙中北概览' };
  if (route.name === 'all') return { links: [['数据中心', '/home']], current: '全部资源' };
  if (route.name === 'process' || route.name === 'processSection') {
    // 四级路径：数据中心 / 过程管理 / 主页签 / 子页签（仅指标数据页有子页签，子页签无路由为末级纯文本）
    const section = route.params.section || 'data';
    const [mainLabel, mainHash] = PROCESS_MAIN[section] || PROCESS_MAIN.data;
    const sub = section === 'detail' ? PROCESS_SUB[processSub.value] : null;
    const links = [['数据中心', '/home'], ['过程管理', '/process']];
    if (sub) links.push([mainLabel, mainHash]);
    return { links, current: sub || mainLabel };
  }
  if (route.name === 'performance' || route.name === 'performanceSection') {
    // 四级路径：数据中心 / 绩效管理 / 主页签 / 子页签（仅政策与规则页有子页签）
    const section = route.params.section || 'board';
    const [mainLabel, mainHash] = PF_MAIN[section] || PF_MAIN.board;
    const sub = section === 'policy' ? PF_SUB[perfSub.value] : null;
    const links = [['数据中心', '/home'], ['绩效管理', '/performance']];
    if (sub) links.push([mainLabel, mainHash]);
    return { links, current: sub || mainLabel };
  }
  if (route.name === 'honor' || route.name === 'honorSection') {
    // 四级路径：数据中心 / 荣誉激励 / 主页签 / 子页签（子页签无路由，末级随 honorSub 单例联动）；
    // 无 sub 的页签（star 销售星标）sub 为空串，回退三级路径，current 取主页签名，与原生 hubCrumb 空 subLabel 分支同构
    const section = route.params.section || 'adopen';
    const tab = honorTabs.find(t => t.id === section) || honorTabs[0];
    const mainHash = section === 'adopen' ? '/honor' : `/honor/${section}`;
    const sub = honorSubName(section, honorSub.value[section]);
    const links = [['数据中心', '/home'], ['荣誉激励', '/honor']];
    if (sub) links.push([tab.name, mainHash]);
    return { links, current: sub || tab.name };
  }
  if (route.name === 'customer' || route.name === 'customerSection') {
    // 四级路径：数据中心 / 客开作业 / 主页签 / 子页签（仅多组主页签有子页签，子页签无路由为末级纯文本，随 custSub 单例联动）
    const section = route.params.section || 'develop';
    const tab = customerTabs.find(t => t.id === section) || customerTabs[0];
    const group = tab.groups.find(g => g.id === custSub.value[section]);
    const sub = tab.groups.length > 1 && group ? group.name : null;
    const mainHash = section === 'develop' ? '/customer' : `/customer/${section}`;
    const links = [['数据中心', '/home'], ['客开作业', '/customer']];
    if (sub) links.push([tab.name, mainHash]);
    return { links, current: sub || tab.name };
  }
  if (route.name === 'ops' || route.name === 'opsSection') {
    // 四级路径：数据中心 / 运营协同 / 主页签 / 子页签（scan 子页签=看板名、product 子页签=产品/收入/工单，随 opsSub 单例联动；
    // 其余主页签无子页签，回退三级路径，current 取主页署名，与原生 updateOpsCrumb 同构）
    const section = route.params.section || 'scan';
    const tab = OPS_SECTIONS.find(t => t.id === section) || OPS_SECTIONS[0];
    let sub = null;
    if (section === 'scan') {
      const b = OPS_BOARDS[Number(opsSub.value.scan) || 0];
      if (b) sub = b.name;
    } else if (section === 'product') {
      // 单子页时不重复第四级（产品 → 产品），与原生 updateOpsCrumb 同判据
      const subs = OPS_SECTIONS.find(t => t.id === 'product').subs || [];
      if (subs.length > 1) {
        const s = subs.find(x => x.id === opsSub.value.product);
        if (s) sub = s.name;
      }
    }
    const mainHash = section === 'scan' ? '/ops' : `/ops/${section}`;
    const links = [['数据中心', '/home'], ['运营协同', '/ops']];
    if (sub) links.push([tab.name, mainHash]);
    return { links, current: sub || tab.name };
  }
  if (route.name === 'dashboard' || route.name === 'dashboardSection') {
    // 三级路径：数据中心 / 经营数据 / 主页签（与原生 hubCrumb 同构）
    const section = route.params.section || 'daily';
    const tab = dashTabs.find(t => t.id === section) || dashTabs[0];
    return { links: [['数据中心', '/home'], ['经营数据', '/dashboard']], current: tab.name };
  }
  if (route.name === 'compliance') {
    // 三级路径：数据中心 / 合规预警（单看板模块无子页签，与原生 renderComplianceHub 面包屑同构）
    return { links: [['数据中心', '/home']], current: '合规预警' };
  }
  if (route.name === 'module') {
    const m = modById[route.params.mod];
    return { links: [['数据中心', '/home']], current: m ? m.title : '' };
  }
  if (route.name === 'topic') {
    const m = modById[route.params.mod];
    const t = topicById[`${route.params.mod}/${route.params.topic}`];
    return { links: [['数据中心', '/home'], [m ? m.title : '', `/${route.params.mod}`]], current: t ? t.title : '' };
  }
  return { links: [], current: '' };
});

// 移动端模块下拉，与原生 #mobile-nav 行为一致：原生按 hash 首段（segments[0]）取值，
// Hub 路由（process/dashboard 等）没有 :mod 参数，params.mod 会恒为 undefined，故统一取路由首段
const mobileValue = computed(() => route.path.split('/').filter(Boolean)[0] || 'home');
const onMobileChange = e => router.push('/' + e.target.value);

// 侧边栏模块高亮：本仓 Hub 主页（/honor）与分区页（/honor/bigday）是两条平级路由记录而非父子嵌套，
// RouterLink 默认 active 判定按 matched 记录对象相等，分区页 currentRoute.matched 不含主页记录，
// 会导致进入任意分区页后侧边栏当前模块的 active 高亮丢失（深绿底浅绿字与侧栏底色接近，观感像按钮「消失」）。
// 与原生 navHTML(segments[0]) 同构：按路由首段显式判定，主页与其下任意分区页都保持高亮。
const isModActive = path => route.path === path || route.path.startsWith(path + '/');

// 浙骁龙画廊弹窗（原生 <dialog id="gallery">）
const gallery = ref(null);
const openGallery = () => gallery.value && gallery.value.showModal();
const closeGallery = e => { if (!e || e.target === gallery.value) gallery.value && gallery.value.close(); };

// 参赛作品收藏提示：由访客自主进入作品页完成收藏。
const voteDlg = ref(null);
const openVote = () => { document.body.style.overflow = 'hidden'; voteDlg.value?.showModal(); };
const closeVote = e => { if (!e || e.target === voteDlg.value) voteDlg.value?.close(); };
const onVoteClose = () => { document.body.style.overflow = ''; };

// 反馈建议弹窗（原生 <dialog id="feedbackModal">）：iframe 首次打开才挂 src，与原生版懒加载同构
const feedbackDlg = ref(null);
const feedbackSrc = ref('');
const feedbackLoaded = ref(false);
const openFeedback = () => {
  if (!feedbackSrc.value) feedbackSrc.value = FEEDBACK_FORM_URL;
  document.body.style.overflow = 'hidden';
  feedbackDlg.value && feedbackDlg.value.showModal();
};
const closeFeedback = e => { if (!e || e.target === feedbackDlg.value) { feedbackDlg.value && feedbackDlg.value.close(); document.body.style.overflow = ''; } };
</script>

<template>
  <div class="shell">
    <aside class="sidebar">
      <RouterLink class="brand" to="/home">
        <div class="brandmark">浙</div>
        <div><h2>浙中北</h2><small>REGIONAL DATA HUB</small></div>
      </RouterLink>
      <div class="navlabel">业务导航</div>
      <nav>
        <RouterLink class="navbutton" :class="{ active: route.path === '/home' }" to="/home"><SvgIcon name="home" />浙中北概览</RouterLink>
        <RouterLink v-for="m in modules" :key="m.id" class="navbutton" :class="{ active: isModActive(m.path) }" :to="m.path">
          <SvgIcon :name="m.icon" />{{ m.title }}
        </RouterLink>
      </nav>
      <button class="side-mascot" @click="openGallery">
        <img src="/assets/zhexiaolong-mecha.jpg" alt="浙骁龙">
        <div><strong>遇见浙骁龙</strong><span>区域形象素材 ↗</span></div>
      </button>
      <AuthUserBar />
    </aside>

    <main class="main">
      <header class="topbar">
        <div class="crumb">
          <template v-if="crumb.plain">{{ crumb.plain }} / <b>{{ crumb.current }}</b></template>
          <template v-else>
            <template v-for="(item, i) in crumb.links" :key="i">
              <RouterLink :to="item[1]">{{ item[0] }}</RouterLink> /
            </template>
            <b>{{ crumb.current }}</b>
          </template>
        </div>
        <div class="top-right">
          <select id="mobile-nav" aria-label="切换业务模块" :value="mobileValue" @change="onMobileChange">
            <option value="home">浙中北概览</option>
            <option v-for="m in modules" :key="m.id" :value="m.id">{{ m.title }}</option>
          </select>
          <TopSearch />
          <ChangelogButton />
          <a v-if="isAnalyticsAdmin" class="top-admin" :href="adminConsoleUrl" target="_blank" rel="noopener"><SvgIcon name="shield" /><span class="top-admin-label">管理后台</span></a>
          <div class="top-community">
            <button class="top-feedback" type="button" @click="openFeedback"><SvgIcon name="feedback" /><span class="top-feedback-label">来提建议</span></button>
            <button class="top-vote" type="button" :title="VOTE_LINK.title" aria-haspopup="dialog" aria-controls="voteModal" @click="openVote"><SvgIcon name="trophy" aria-hidden="true" /><span class="top-vote-label">{{ VOTE_LINK.label }}</span></button>
          </div>
          <AssistantWidget />
        </div>
      </header>
      <div class="content">
        <!-- KeepAlive 缓存全部视图实例：路由切换不重挂载，表单/筛选/展开态/滚动位置完整保留 -->
        <RouterView v-slot="{ Component }">
          <KeepAlive>
            <component :is="Component" />
          </KeepAlive>
        </RouterView>
      </div>
    </main>
  </div>

  <dialog class="modal" ref="gallery" @click="closeGallery($event)">
    <div class="modalhead">
      <div><h2>遇见浙骁龙</h2></div>
      <button class="close" @click="gallery && gallery.close()">×</button>
    </div>
    <div class="gallery">
      <figure>
        <img src="/assets/zhexiaolong-card.jpg" alt="浙骁龙球衣形象">
        <figcaption>浙骁龙 · 区域形象<span>首页主视觉</span></figcaption>
      </figure>
      <figure>
        <img src="/assets/zhexiaolong-mecha.jpg" alt="浙骁龙科技形象">
        <figcaption>浙骁龙 · 科技形象<span>辅助视觉</span></figcaption>
      </figure>
    </div>
  </dialog>

  <dialog class="modal vote-modal" id="voteModal" ref="voteDlg" aria-labelledby="voteHeading" aria-describedby="votePrompt" @click="closeVote($event)" @close="onVoteClose">
    <div class="modalhead">
      <div><h2 id="voteHeading">{{ VOTE_LINK.label }}</h2></div>
      <button class="close" type="button" aria-label="关闭收藏提示" @click="closeVote()">×</button>
    </div>
    <div class="vote-body">
      <div class="vote-emblem" aria-hidden="true"><SvgIcon name="trophy" /></div>
      <p class="vote-event">{{ VOTE_LINK.title }}</p>
      <p class="vote-prompt" id="votePrompt">{{ VOTE_LINK.prompt }}</p>
      <a class="top-vote vote-action" :href="VOTE_LINK.url" target="_blank" rel="noopener noreferrer" @click="closeVote()">{{ VOTE_LINK.action }}<SvgIcon name="external" aria-hidden="true" /></a>
    </div>
  </dialog>

  <dialog class="modal" id="feedbackModal" ref="feedbackDlg" @click="closeFeedback($event)" @close="document.body.style.overflow=''">
    <div class="modalhead">
      <div><h2>来提建议</h2></div>
      <button class="close" type="button" @click="feedbackDlg && feedbackDlg.close()">×</button>
    </div>
    <div class="feedback-body">
      <p class="feedback-tip">模块放置、入口设计、页面体验……任何想法都欢迎留言，我会逐条阅读跟进 ↗</p>
      <div class="feedback-framebox" :class="{ loaded: feedbackLoaded }">
        <iframe class="feedback-frame" title="来提建议表单" :src="feedbackSrc || null" @load="feedbackLoaded = true"></iframe>
        <div class="feedback-loading">表单加载中，请稍候…</div>
      </div>
    </div>
    <div class="feedback-foot">
      <a :href="FEEDBACK_FORM_URL" target="_blank" rel="noopener">表单加载异常？在新标签打开 ↗</a>
    </div>
  </dialog>
</template>
