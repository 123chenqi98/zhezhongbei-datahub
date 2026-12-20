<script setup>
import SectionContact from '../components/SectionContact.vue';
// 客开作业 Hub（与原生 index.html 的 renderCustomerHub 1:1 同构）：
// 固定置顶 hero + 两主页签：客开相关 / 围栏管理（佣金主页签已拆为「资源中心」、销售星标主页签已迁入荣誉激励 data-honor.js）
// 两个主页签（develop/fence）均为多组，组内用 pc-shell 分段滑块子页签；单组直出分支能力保留、当前无数据命中；
// 外链卡统一 pf-shotcell + ShotPreview 截图预览（默认展开，缺图自动降级）；分区 v-show 常驻，主页签互切 scrollY 原位保持
import { computed, watch, nextTick, onActivated, onDeactivated } from 'vue';
import { useRoute } from 'vue-router';
import { DB, customerLibraryContact } from '@shared/data-store.js';
import { custSub } from '../composables/useHubNav.js';
import SvgIcon from '../components/SvgIcon.vue';
import ShotPreview from '../components/process/ShotPreview.vue';
import PmAvatar from '../components/people/PmAvatar.vue';

const { customerHero, customerHeroActions, customerTabs, CUSTOMER_LIBRARY } = DB.customer;
const libraryContact = customerLibraryContact();

const route = useRoute();
const section = computed(() => route.params.section || 'develop');

// 主页签互切的滚动策略（与原生 switchCustomerSection 同构）：不记忆、不跳转，切换前后保持当前 scrollY 原位不动。
// KeepAlive 停用时挂起，跨路由回场的首次 section 变化不介入，滚动交给 router scrollBehavior 统一回顶。
let suspended = false;
// 客开作业页孔雀青画布开关：激活挂 body class、离场移除（与原生 route() 的 classList.toggle 同构，仅作用于客开视图）
onDeactivated(() => { suspended = true; document.body.classList.remove('on-customer'); });
onActivated(() => { suspended = false; document.body.classList.add('on-customer'); });

const tabHash = id => (id === 'develop' ? '/customer' : `/customer/${id}`);

watch(section, () => {
  if (suspended) { suspended = false; return; }
  const keepY = window.scrollY;
  nextTick(() => window.scrollTo({ top: keepY, behavior: 'instant' }));
});

// 子页签（组）切换：写入共享单例 custSub 驱动 App.vue 面包屑四级联动；v-show flush 后原位恢复 scrollY（与原生 subnav 委托同构）
const onCustSub = (tabId, groupId) => {
  if (custSub.value[tabId] === groupId) return;
  const keepY = window.scrollY;
  custSub.value = { ...custSub.value, [tabId]: groupId };
  nextTick(() => window.scrollTo({ top: keepY, behavior: 'instant' }));
};
</script>

<template>
  <div class="pf cu">
    <!-- 统一置顶 hero：固定模块，切页签不重挂载、不重置状态 -->
    <section class="pc-hero" id="custHero">
      <div class="pc-hero-glow" aria-hidden="true"></div>
      <div class="pc-hero-body">
        <p class="pc-eyebrow">{{ customerHero.eyebrow }}</p>
        <h1>{{ customerHero.title }}</h1>
        <p class="pc-hero-desc">{{ customerHero.desc }}</p>
      </div>
      <div class="pc-hero-side">
        <SectionContact section="customer" />
        <div v-if="customerHeroActions.length" class="pc-hero-actions">
          <a v-for="a in customerHeroActions" :key="a.url" class="pc-btn" :class="{ 'pc-btn-primary': a.primary }"
             :href="a.url" target="_blank" rel="noopener noreferrer">
            <SvgIcon :name="a.icon" />{{ a.label }}
          </a>
        </div>
      </div>
    </section>

    <nav class="pc-tabs" role="tablist" aria-label="客开作业分区" @mousedown.prevent>
      <RouterLink v-for="tab in customerTabs" :key="tab.id" role="tab" :id="'cust-tab-' + tab.id"
        :aria-controls="'cust-panel-' + tab.id" :data-section="tab.id" :to="tabHash(tab.id)"
        :aria-selected="section === tab.id" :class="{ active: section === tab.id }">{{ tab.name }}</RouterLink>
      <!-- 主页签条右端图书馆源文档入口：复用 CUSTOMER_LIBRARY 单源（与原生 cuTabLibraryHtml 同构） -->
      <a class="cu-tab-link" :href="CUSTOMER_LIBRARY.url" target="_blank" rel="noopener noreferrer">
        <SvgIcon name="external" />{{ CUSTOMER_LIBRARY.label }}
        <span v-if="libraryContact" class="cu-tab-avatar" role="img" :aria-label="libraryContact" :title="libraryContact">
          <PmAvatar :name="libraryContact" :size="20" />
        </span>
      </a>
    </nav>

    <div v-for="tab in customerTabs" :key="tab.id" class="pc-section" :id="'cust-panel-' + tab.id"
      role="tabpanel" :aria-labelledby="'cust-tab-' + tab.id" tabindex="0" :data-section="tab.id"
      v-show="section === tab.id">
      <!-- 多组主页签：pc-shell 分段滑块子页签（与绩效「政策与规则」同构），subpane v-show 常驻保留各自状态 -->
      <div v-if="tab.groups.length > 1" class="pc-shell">
        <div class="pc-shell-head">
          <nav class="pc-subnav" @mousedown.prevent>
            <button v-for="g in tab.groups" :key="g.id" type="button" class="pc-subtab"
              :class="{ active: custSub[tab.id] === g.id }" @click="onCustSub(tab.id, g.id)">{{ g.name }}</button>
          </nav>
        </div>
        <div class="pc-shell-body">
          <div v-for="g in tab.groups" :key="g.id" class="pc-subpane" :data-pane="g.id"
            v-show="custSub[tab.id] === g.id">
            <h2 class="pc-blocktitle">{{ g.name }}<small v-if="g.tip">{{ g.tip }}</small></h2>
            <div class="pf-support-grid">
              <div v-for="x in g.links" :key="x.url" class="pf-shotcell">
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

      <!-- 单组主页签：不渲染子导航，直接出组标题与截图卡 -->
      <template v-else>
        <h2 class="pc-blocktitle">{{ tab.groups[0].name }}<small v-if="tab.groups[0].tip">{{ tab.groups[0].tip }}</small></h2>
        <div class="pf-support-grid">
          <div v-for="x in tab.groups[0].links" :key="x.url" class="pf-shotcell">
            <a class="pf-support-card" :href="x.url" target="_blank" rel="noopener noreferrer">
              <span class="pf-support-kind">{{ x.kind }}</span>
              <strong>{{ x.name }}<SvgIcon name="external" /></strong>
              <p v-if="x.note">{{ x.note }}</p>
            </a>
            <ShotPreview :link="x" :label="x.name" :default-open="true" />
          </div>
        </div>
      </template>

      <div class="pf-footer">
        <span>客开作业 · 资料同步自飞书《图书馆持续更新中～》第 1 / 6 / 8 节</span>
        <a :href="CUSTOMER_LIBRARY.url" target="_blank" rel="noopener noreferrer">{{ CUSTOMER_LIBRARY.label }} ↗</a>
      </div>
    </div>
  </div>
</template>
