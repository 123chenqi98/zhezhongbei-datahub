<script setup>
// 人员小卡（对应原生 chip()）：头像 + 姓名 + 可选 chipNote；class/aria-pressed 由父级按视图传入
import { computed } from 'vue';
import { registry } from '../../composables/usePeopleMap.js';
import PmAvatar from './PmAvatar.vue';

const props = defineProps({
  pid: { type: Number, required: true },
  extra: { type: String, default: '' },
  pressed: { type: Boolean, default: false }
});
const p = computed(() => registry[props.pid]);
</script>

<template>
  <button type="button" class="pm-personchip" :class="extra" :data-pid="pid" :aria-pressed="pressed">
    <PmAvatar :name="p.name" />
    <span class="pm-cname">{{ p.name }}</span>
    <span v-if="p.chipNote" class="pm-mini">{{ p.chipNote }}</span>
  </button>
</template>
