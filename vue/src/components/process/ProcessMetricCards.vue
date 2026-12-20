<script setup>
// 指标 × 取数入口卡片网格（明细查询 / 做工名单复用）
// 9 项指标：有独立入口给主按钮；其余虚线占位提示
import { computed, ref } from 'vue';
import { DB } from '@shared/data-store.js';

const { metricRows } = DB.process;
import SvgIcon from '../SvgIcon.vue';
import ShotPreview from './ShotPreview.vue';

const props = defineProps({
  links: { type: Object, required: true },
  variant: { type: String, required: true }, // 'detail' | 'action'
  note: { type: String, required: true }
});

const kw = ref('');
const norm = s => (s || '').replace(/\s/g, '').toLowerCase();

const rows = computed(() => metricRows.map(r => {
  const item = props.links[r.name] || null;
  return {
    ...r,
    item,
    hasEntry: !!item
  };
}));

const filtered = computed(() => {
  const q = norm(kw.value);
  if (!q) return rows.value;
  return rows.value.filter(r => norm(r.name + r.target + r.rule).includes(q));
});
const hitCount = computed(() => filtered.value.filter(r => r.hasEntry).length);
</script>

<template>
  <div class="pc-metriczone">
    <div class="pc-filterbar">
      <label class="pc-search">
        <SvgIcon name="search" />
        <input v-model="kw" type="search" autocomplete="off" placeholder="筛选指标名 / 目标 / 口径关键词"
          aria-label="筛选指标">
      </label>
      <span class="pc-filtercount" v-if="kw">{{ filtered.length }} / {{ rows.length }} 项 · {{ hitCount }} 个有入口</span>
      <span class="pc-filtercount" v-else>共 {{ rows.length }} 项指标 · {{ hitCount }} 个有取数入口</span>
    </div>

    <div class="pc-metricgrid" role="list">
      <article v-for="(r, i) in filtered" :key="r.name" class="pc-mcard" :class="{ 'is-empty': !r.hasEntry }"
        role="listitem" :style="{ '--i': i }">
        <header>
          <h4>{{ r.name }}</h4>
          <span class="pc-targetbadge">{{ r.target }}</span>
        </header>
        <p class="pc-rule" :title="r.rule">{{ r.rule }}</p>
        <footer>
          <div v-if="r.item" class="pc-entryrow">
            <a :href="r.item.url" target="_blank" rel="noopener noreferrer" class="pc-entry">
              <SvgIcon name="external" />打开查询<small>rid {{ r.item.rid }}</small>
            </a>
            <ShotPreview :link="r.item" :label="r.name" small />
          </div>
          <span v-else class="pc-noentry">
            <SvgIcon name="book" />SOP 未提供独立入口
          </span>
        </footer>
      </article>
    </div>

    <p v-if="!filtered.length" class="pc-noresult">没有匹配「{{ kw }}」的指标，换个关键词试试。</p>
    <p class="pc-zonenote">{{ note }}</p>
  </div>
</template>
