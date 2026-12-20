<script setup>
// 全部资源：与原生 renderAll() 1:1（搜索框 + 资源卡网格 + 空态），与首页文档搜索共用 searchIndex 单源
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { DB, searchDocs } from '@shared/data-store.js';
import SvgIcon from '../components/SvgIcon.vue';
import ResCard from '../components/ResCard.vue';

const { searchIndex } = DB.search;

const route = useRoute();
// 支持首页搜索回车带入 #/all?kw=关键字（hash 模式下 query 位于 # 之后）
const kw = ref(typeof route.query.kw === 'string' ? route.query.kw : '');
// KeepAlive 缓存实例：二次携带不同 kw 进入时 watch 同步搜索词
watch(() => route.query.kw, v => { kw.value = typeof v === 'string' ? v : ''; });

// 有关键字走分词排序，空查询展示全量索引
const list = computed(() => {
  const q = kw.value.trim();
  return q ? searchDocs(q, searchIndex.length) : searchIndex;
});

const inputRef = ref(null);
onMounted(() => {
  if (kw.value && inputRef.value) {
    inputRef.value.focus();
    inputRef.value.setSelectionRange(inputRef.value.value.length, inputRef.value.value.length);
  }
});
</script>

<template>
  <div class="fade view-inner">
    <div class="pagehead">
      <div class="kick">ALL RESOURCES</div>
      <h1>全部资源</h1>
      <p>跨模块检索 {{ searchIndex.length }} 份看板与文档，或返回业务模块选择专题。</p>
    </div>
    <div class="searchbar">
      <label class="search">
        <SvgIcon name="search" />
        <input ref="inputRef" v-model="kw" type="search" placeholder="搜索看板、指标或业务关键词">
      </label>
    </div>
    <div class="allgrid">
      <ResCard v-for="(r, i) in list" :key="r.url + '|' + r.title" :r="r" :index="i" />
      <div v-if="!list.length" class="notfound">没有匹配资源，换个关键词，或进入具体模块查看。</div>
    </div>
  </div>
</template>
