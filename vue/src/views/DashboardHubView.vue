<script setup>
import SectionContact from '../components/SectionContact.vue';
// 经营数据作战台：与原生 renderDashboardHub() 1:1
// 固定置顶 hero（三页签不切文案）+ 日报 / 冲锋日 / 新开看板三主页签（v-show 常驻，切页签不销毁 DOM、scrollY 原位保持）
// 三页签均页内内嵌 ProcessDashStage 风神看板，数据全部来自 shared/data-dashboard.js（URL 单源）
import { computed, watch, nextTick, onActivated, onDeactivated } from 'vue';
import { useRoute } from 'vue-router';
import { DB } from '@shared/data-store.js';
import ProcessDashStage from '../components/process/ProcessDashStage.vue';

const { dashHero, dashTabs } = DB.dashboard;

const route = useRoute();
const section = computed(() => route.params.section || 'daily');

// 主页签互切的滚动策略（与原生 switchDashboardSection 同构）：不记忆、不跳转，切换前后保持当前 scrollY 原位不动。
// KeepAlive 停用时挂起，跨路由回场的首次 section 变化不介入，滚动交给 router scrollBehavior 统一回顶。
let suspended = false;
onDeactivated(() => { suspended = true; document.body.classList.remove('on-dashboard'); });
onActivated(() => { suspended = false; document.body.classList.add('on-dashboard'); });
watch(section, () => {
  if (suspended) { suspended = false; return; }
  const keepY = window.scrollY;
  nextTick(() => {
    window.scrollTo({ top: keepY, behavior: 'instant' });
  });
});

// daily 为根路由默认页签，URL 保持 /dashboard（与原生 DASH_HASH 同机制）
const hashOf = id => (id === 'daily' ? '/dashboard' : `/dashboard/${id}`);

// hero 鼠标跟随光斑（与原生 #dashHero 监听、ProcessHubView 同构）
const onHeroMove = e => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
};
const onHeroLeave = e => {
  e.currentTarget.style.removeProperty('--mx');
  e.currentTarget.style.removeProperty('--my');
};
</script>

<template>
  <div class="pc bd">
    <!-- 统一置顶 hero：固定模块，切页签不重挂载、不重置状态 -->
    <section class="pc-hero" id="dashHero" @mousemove="onHeroMove" @mouseleave="onHeroLeave">
      <div class="pc-hero-glow" aria-hidden="true"></div>
      <div class="pc-hero-body">
        <p class="pc-eyebrow">{{ dashHero.eyebrow }}</p>
        <h1>{{ dashHero.title }}</h1>
        <p class="pc-hero-desc">{{ dashHero.desc }}</p>
      </div>
      <SectionContact section="dashboard" />
    </section>

    <nav class="pc-tabs" role="tablist" aria-label="经营数据分区" @mousedown.prevent>
      <RouterLink v-for="tab in dashTabs" :key="tab.id" role="tab" :id="'dash-tab-' + tab.id"
        :aria-controls="'dash-panel-' + tab.id" :to="hashOf(tab.id)"
        :aria-selected="section === tab.id" :class="{ active: section === tab.id }">{{ tab.name }}</RouterLink>
    </nav>

    <!-- 三分区 v-show 常驻：切页签不销毁 DOM，iframe 懒加载后不重载、滚动状态原样保留 -->
    <div v-for="tab in dashTabs" :key="tab.id" class="pc-section" :id="'dash-panel-' + tab.id"
      role="tabpanel" :aria-labelledby="'dash-tab-' + tab.id" tabindex="0"
      :data-section="tab.id" v-show="section === tab.id">
      <ProcessDashStage :stage="tab.stage" />
    </div>
  </div>
</template>
