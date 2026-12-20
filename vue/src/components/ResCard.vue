<script setup>
// 资源卡：与原生 resCard() 输出 1:1（全部资源页 / 专题页共用）
import { computed } from 'vue';
import { DB } from '@shared/data-store.js';
import SvgIcon from './SvgIcon.vue';

const { modById } = DB.site;

const props = defineProps({
  r: { type: Object, required: true },
  index: { type: Number, default: 0 }
});
const m = computed(() => modById[props.r.mod]);
</script>

<template>
  <article class="res" :style="{ '--i': index, '--tone': m.tone, '--tint': m.tint }">
    <div class="rtop">
      <span class="rtype">{{ r.type }}</span>
      <span class="rsheet">{{ r.sheet }}</span>
    </div>
    <h3>{{ r.title }}</h3>
    <p>{{ r.desc }}</p>
    <div class="rbot">
      <span class="rscope">{{ r.scope }}</span>
      <a class="rlink" :href="r.url" target="_blank" rel="noopener noreferrer">前往查看 <SvgIcon name="external" /></a>
    </div>
  </article>
</template>
