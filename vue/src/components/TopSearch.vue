<script setup>
// 顶栏全站搜索：与原生版 mountTopSearch() 结构 1:1
// （人员 + 文档双分区即时下拉；回车带 kw 跳 /all；人员点击跳首页找人地图 ?ppl= 深链；外部点击/Escape 收起）
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import { DB, searchDocs, searchPeople } from '@shared/data-store.js';
import SvgIcon from './SvgIcon.vue';
import PmAvatar from './people/PmAvatar.vue';

const { modById } = DB.site;

const router = useRouter();
const kw = ref('');
const open = ref(false);
const inputRef = ref(null);
const panelRef = ref(null);
const people = computed(() => searchPeople(kw.value.trim()));
const results = computed(() => searchDocs(kw.value.trim()));

const syncOpen = () => { open.value = kw.value.trim().length > 0; };
const goAll = () => {
  const q = kw.value.trim();
  if (!q) return;
  open.value = false;
  router.push({ path: '/all', query: { kw: q } });
};
// 人员结果：跳首页找人地图，由 HomeView 消费 ?ppl= 自动定位该人
const goPerson = name => {
  open.value = false;
  if (inputRef.value) inputRef.value.blur();
  router.push({ path: '/home', query: { ppl: name } });
};
const onKeydown = e => {
  if (e.key === 'Enter') return goAll();
  if (e.key === 'Escape') { open.value = false; inputRef.value && inputRef.value.blur(); }
};
// 外部点击收起（与原生 document click 判定同构）
const onDocClick = e => {
  if (e.target !== inputRef.value && panelRef.value && !panelRef.value.contains(e.target)) open.value = false;
};
onMounted(() => document.addEventListener('click', onDocClick));
onBeforeUnmount(() => document.removeEventListener('click', onDocClick));
</script>

<template>
  <div class="top-search">
    <label class="search">
      <SvgIcon name="search" />
      <input
        ref="inputRef"
        v-model="kw"
        type="search"
        placeholder="搜索文档 / 看板 / 人员"
        autocomplete="off"
        @input="syncOpen"
        @focus="syncOpen"
        @keydown="onKeydown"
      >
    </label>
    <div ref="panelRef" class="hs-panel" v-show="open">
      <template v-if="people.length">
        <div class="hs-sect">人员</div>
        <button
          v-for="p in people"
          :key="'person|' + p.name"
          type="button"
          class="hs-item hs-person"
          @click="goPerson(p.name)"
        >
          <PmAvatar :name="p.name" :size="28" />
          <span class="hs-pinfo">
            <span class="hs-title">{{ p.name }}</span>
            <span class="hs-meta">{{ p.meta }}<template v-if="p.desc"> · {{ p.desc }}</template></span>
          </span>
        </button>
      </template>
      <template v-if="results.length">
        <div class="hs-sect">文档 / 看板</div>
        <a
          v-for="x in results"
          :key="x.url + '|' + x.title"
          class="hs-item"
          :href="x.url"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span class="hs-title">
            {{ x.title }}
            <span class="hs-mod" :style="{ color: modById[x.mod].tone, background: modById[x.mod].tint }">{{ modById[x.mod].title }}</span>
          </span>
          <span class="hs-meta">{{ x.type }} · {{ x.sheet }}</span>
        </a>
      </template>
      <div v-if="!people.length && !results.length" class="hs-empty">没有匹配的人员或文档，换个关键词试试</div>
      <div class="hs-foot">回车查看「{{ kw.trim() }}」的全部文档结果</div>
    </div>
  </div>
</template>
