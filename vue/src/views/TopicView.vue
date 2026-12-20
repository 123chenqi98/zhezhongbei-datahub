<script setup>
// 专题页：与原生 renderTopic() 1:1
// （pagehead + 按 URL 合并的资源卡 + 相关专题 + 口径说明 + 查询提示 + 返回行）
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { DB } from '@shared/data-store.js';
import SvgIcon from '../components/SvgIcon.vue';
import ResCard from '../components/ResCard.vue';

const { modById, resources } = DB.site;
const { topicById, relatedTopics } = DB.topics;

const route = useRoute();
const router = useRouter();
const key = computed(() => `${route.params.mod}/${route.params.topic}`);
const mod = computed(() => modById[route.params.mod]);
const topic = computed(() => topicById[key.value]);
// 与原生 route() 一致：未知模块 → /home；模块存在但专题不存在 → /<模块>
if (!mod.value) router.replace('/home');
else if (!topic.value) router.replace(`/${route.params.mod}`);

// 同 URL 的多个页签合并为一张卡：类型「风神图表」展示为「风神页签」，描述追加同页包含项
const cards = computed(() => {
  if (!topic.value) return [];
  const list = topic.value.resources.map(name => resources.find(r => r.title === name)).filter(Boolean);
  const grouped = new Map();
  list.forEach(r => {
    if (!grouped.has(r.url)) grouped.set(r.url, { ...r, titles: [] });
    grouped.get(r.url).titles.push(r.title);
  });
  return [...grouped.values()].map(r => ({
    ...r,
    type: r.type === '风神图表' ? '风神页签' : r.type,
    desc: r.titles.length > 1 ? `${r.desc} 同页包含：${r.titles.slice(1).join('、')}。` : r.desc
  }));
});
const related = computed(() => (topic.value ? (relatedTopics[key.value] || []).map(k => topicById[k]).filter(Boolean) : []));
</script>

<template>
  <div v-if="topic" class="fade view-inner">
    <div class="pagehead" :style="{ '--tone': mod.tone, '--tint': mod.tint }">
      <div class="kick">{{ mod.title }} · TOPIC</div>
      <h1>{{ topic.title }}</h1>
      <p>{{ topic.desc }}</p>
      <div class="pathnote">专题路径 <code>#/{{ topic.mod }}/{{ topic.id }}</code> · 可复制分享，刷新仍停留在本专题</div>
    </div>

    <div class="sectionhead">
      <h2>专题看板</h2>
      <span class="hint">打开源页面查看</span>
    </div>
    <div class="resgrid">
      <ResCard v-for="(r, i) in cards" :key="r.url" :r="r" :index="i" />
    </div>

    <template v-if="related.length">
      <div class="sectionhead"><h2>相关明细与专题</h2></div>
      <div class="topic-related">
        <RouterLink v-for="x in related" :key="`${x.mod}/${x.id}`" class="ghostbtn" :to="`/${x.mod}/${x.id}`">
          {{ x.title }} <SvgIcon name="arrow" />
        </RouterLink>
      </div>
    </template>

    <p class="source-note">跳转不会自动携带城市、人员或日期筛选；请在源看板中选择一致口径。同页图表合并为一个入口，具体明细与操作以源平台实际能力为准。</p>
    <details class="topic-notes">
      <summary>查询提示</summary>
      <p>{{ topic.steps.join('') }}</p>
    </details>

    <div class="pagerow">
      <RouterLink class="ghostbtn" :to="mod.path"><SvgIcon name="home" />返回{{ mod.title }}</RouterLink>
    </div>
    <div class="footer"><strong>{{ topic.title }}</strong><span>数据口径、更新时间与查询权限以源页面为准</span></div>
  </div>
</template>
