<script setup>
import SectionContact from '../components/SectionContact.vue';
// 合规预警作战台：与原生 renderComplianceHub() 1:1
// 固定置顶 hero + 单个 pc-dashstage 内嵌舞台（复用 ProcessDashStage，契约同经营数据 dashTabs.stage）；
// 数据全部来自 DB.site.complianceHub（shared/data-site.js URL 单源）
import { onActivated, onDeactivated } from 'vue';
import { DB } from '@shared/data-store.js';
import ProcessDashStage from '../components/process/ProcessDashStage.vue';

const { complianceHub } = DB.site;

// 浅橙画布开关：与 DashboardHubView 的 on-dashboard 同构，KeepAlive 停用时挂起移除
onActivated(() => document.body.classList.add('on-compliance'));
onDeactivated(() => document.body.classList.remove('on-compliance'));

// hero 鼠标跟随光斑（与原生 #complianceHero 监听、DashboardHubView 同构）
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
  <div class="pc cw">
    <section class="pc-hero" id="complianceHero" @mousemove="onHeroMove" @mouseleave="onHeroLeave">
      <div class="pc-hero-glow" aria-hidden="true"></div>
      <div class="pc-hero-body">
        <p class="pc-eyebrow">{{ complianceHub.hero.eyebrow }}</p>
        <h1>{{ complianceHub.hero.title }}</h1>
        <p class="pc-hero-desc">{{ complianceHub.hero.desc }}</p>
      </div>
      <SectionContact section="compliance" />
    </section>

    <div class="pc-section">
      <ProcessDashStage :stage="complianceHub.stage" />
    </div>
  </div>
</template>
