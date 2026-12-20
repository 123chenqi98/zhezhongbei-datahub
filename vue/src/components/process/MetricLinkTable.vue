<script setup>
// 指标取数入口表：与原生 metricTable(links, note) 1:1（明细查询 / 做工名单复用）
// 9 项指标中 5 项有独立取数入口；其余显示缺入口提示
import { computed } from 'vue';
import { DB } from '@shared/data-store.js';

const { metricRows } = DB.process;

const props = defineProps({
  links: { type: Object, required: true },
  variant: { type: String, required: true }, // 'detail' | 'action'
  note: { type: String, required: true }
});

const rows = computed(() => metricRows.map(r => ({
  ...r,
  item: props.links[r.name] || null
})));
</script>

<template>
  <div class="metric-table-wrap">
    <table class="data-table">
      <thead>
        <tr><th>指标</th><th>考核目标</th><th>口径</th><th>取数入口</th></tr>
      </thead>
      <tbody>
        <tr v-for="r in rows" :key="r.name">
          <td class="metric-name">{{ r.name }}</td>
          <td class="num">{{ r.target }}</td>
          <td class="definition">{{ r.rule }}</td>
          <td>
            <a v-if="r.item" :href="r.item.url" target="_blank" rel="noopener noreferrer">
              打开查询<span>rid {{ r.item.rid }}</span>
            </a>
            <span v-else class="missing-entry">SOP 未提供独立入口</span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
  <p class="table-note">{{ note }}</p>
</template>
