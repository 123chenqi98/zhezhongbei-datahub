<script setup>
// 首页：与原生版 renderHome() 模板 1:1；动效 legacy/heroFx.js，找人地图 PeopleMap 组件
import { onMounted, onActivated, ref, nextTick, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { DB } from '@shared/data-store.js';
import { mountHeroFx } from '../legacy/heroFx.js';
import SvgIcon from '../components/SvgIcon.vue';
import PeopleMap from '../components/PeopleMap.vue';

const { homeScenes } = DB.site;
const route = useRoute();
const router = useRouter();
const peopleMapRef = ref(null);

// hero 动效只在首次挂载装配一次（KeepAlive 缓存期间 DOM 与监听均保留）
onMounted(() => {
  mountHeroFx();
});

// KeepAlive 后首页不再重挂载：助理在其它页面点「打开找人地图」回到首页时，
// 滚动恢复改由 onActivated 承接（首次挂载也会触发，与原 onMounted 行为一致）
onActivated(() => {
  if (sessionStorage.getItem('zzb-scroll-pmap') === '1') {
    sessionStorage.removeItem('zzb-scroll-pmap');
    setTimeout(() => {
      const p = document.getElementById('pmap');
      if (!p) return;
      const top = p.getBoundingClientRect().top + window.scrollY - 78;
      const root = document.documentElement, prev = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      window.scrollTo(0, top);
      root.style.scrollBehavior = prev;
    }, 280);
  }
});

const scrollToMap = () => {
  const p = document.getElementById('pmap');
  if (!p) return;
  p.style.scrollMarginTop = '78px';
  p.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

// 顶栏人员搜索深链：?ppl=姓名 → 找人地图自动定位该人，消费后清掉 query 避免二次触发（与原生 syncHomePpl 同构）
watch(() => route.query.ppl, async ppl => {
  if (!ppl) return;
  await nextTick();
  peopleMapRef.value?.externalSearch(String(ppl));
  scrollToMap();
  router.replace({ path: '/home', query: {} });
}, { immediate: true });
</script>

<template>
  <div class="fade">
    <section class="hero" id="hero">
      <div class="hero-glow" aria-hidden="true"></div>
      <div class="hero-fx" aria-hidden="true"></div>
      <div class="hero-copy">
        <div class="eyebrow h-rise" style="--d:.05s">ZHEZHONGBEI · REGIONAL DATA HUB</div>
        <h1>
          <span class="hl h-rise" style="--d:.14s">聚势浙中北</span><br>
          <span class="hl h-rise" style="--d:.27s">区域数据<em>一站直达</em></span>
        </h1>
        <p class="h-rise" style="--d:.4s">点一点，看懂这个数据中心怎么用、遇到业务问题该找谁。经营、协同、过程、绩效、荣誉、客开、合规预警七大模块从左侧导航进入。</p>
      </div>
      <div class="hero-art h-rise" style="--d:.3s">
        <div class="art-float">
          <div class="art-frame" id="heroDragon" role="button" tabindex="0" aria-label="浙骁龙，点我一下有惊喜">
            <img src="/assets/zhexiaolong-card.jpg" alt="浙骁龙区域形象" draggable="false">
          </div>
          <div class="dragon-bubble" id="dragonBubble" role="status" aria-live="polite"><span id="dragonBubbleText"></span></div>
        </div>
      </div>
    </section>

    <div class="sectionhead">
      <h2>它能帮你做什么<small>常见使用场景 · 一卡直达</small></h2>
      <span class="hint">信息直接可见 · 点击直达</span>
    </div>
    <div class="qa-grid">
      <article class="qa-card" v-for="(x, i) in homeScenes" :key="x.k" :style="{ '--i': i }">
        <span class="qa-k">{{ x.k }}</span>
        <h3 class="qa-q">{{ x.q }}</h3>
        <p class="qa-a">{{ x.a }}</p>
        <RouterLink v-if="x.go.type === 'link'" class="qa-go" :to="x.go.hash.slice(1)">
          {{ x.go.label }} <SvgIcon name="arrow" />
        </RouterLink>
        <button v-else type="button" class="qa-go" @click="scrollToMap">
          {{ x.go.label }} <SvgIcon name="arrow" />
        </button>
      </article>
    </div>

    <div class="sectionhead">
      <h2>业务支持 · 找人地图<small>地图找城市 · 专项按事项 · 顶部一键切换</small></h2>
      <span class="hint">数据更新 2026-06-08 · 以原文档为准</span>
    </div>
    <PeopleMap ref="peopleMapRef" />

    <div class="footer"><strong>浙中北概览</strong><span>业务看板从导航进入 · 数据及操作仍以源平台为准</span></div>
  </div>
</template>
