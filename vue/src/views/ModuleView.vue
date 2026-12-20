<script setup>
// 模块页：与原生 renderModule() 1:1（经营数据为 pc-hero，其余模块为 pagehead；专题卡网格 + 返回行 + footer）
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { DB } from '@shared/data-store.js';
import SvgIcon from '../components/SvgIcon.vue';

const { modById } = DB.site;
const { topics } = DB.topics;

const route = useRoute();
const router = useRouter();
const mod = computed(() => modById[route.params.mod]);
if (!mod.value) router.replace('/home');
const list = computed(() => (mod.value ? topics.filter(t => t.mod === mod.value.id) : []));

// 经营数据 pc-hero 鼠标跟随光斑（与原生 #dashHero 监听、ProcessHubView 同构）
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
  <div v-if="mod" class="fade view-inner" :class="{ pc: mod.id === 'dashboard' }">
    <!-- 经营数据：与过程/绩效同款 pc-hero；其余模块保持旧 pagehead（与原生 renderModule 分支同构） -->
    <section v-if="mod.id === 'dashboard'" class="pc-hero" id="dashHero"
      @mousemove="onHeroMove" @mouseleave="onHeroLeave">
      <div class="pc-hero-glow" aria-hidden="true"></div>
      <div class="pc-hero-body">
        <p class="pc-eyebrow">{{ mod.en }}</p>
        <h1>{{ mod.title }}</h1>
        <p class="pc-hero-desc">{{ mod.desc }}</p>
      </div>
    </section>
    <div v-else class="pagehead" :style="{ '--tone': mod.tone, '--tint': mod.tint }">
      <div class="kick">{{ mod.en }}</div>
      <h1>{{ mod.title }}</h1>
      <p>{{ mod.desc }}</p>
    </div>

    <div class="sectionhead">
      <h2>业务专题</h2>
      <span class="hint">按本次需要选择专题</span>
    </div>
    <div class="resgrid">
      <RouterLink v-for="(t, ti) in list" :key="t.id" class="modulecard topiccard"
        :to="`/${mod.id}/${t.id}`" :style="{ '--i': ti, '--tone': mod.tone, '--tint': mod.tint }">
        <div class="modtop">
          <span class="modicon"><SvgIcon :name="mod.icon" /></span>
          <span class="modtag">{{ mod.title }}</span>
        </div>
        <h3>{{ t.title }}</h3>
        <p>{{ t.desc }}</p>
        <span class="go">进入专题 <SvgIcon name="arrow" /></span>
      </RouterLink>
    </div>

    <div class="pagerow">
      <RouterLink class="ghostbtn" to="/home"><SvgIcon name="home" />返回首页</RouterLink>
    </div>
    <div class="footer"><strong>{{ mod.title }}</strong><span>数据口径、更新时间与查询权限以源页面为准</span></div>
  </div>
</template>
