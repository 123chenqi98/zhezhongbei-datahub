<script setup>
// 与原生版 shared/icons.js 共用同一套 SVG path，保证图标视觉一致
import { computed } from 'vue';
import { ICON_PATHS } from '@shared/icons.js';

const props = defineProps({ name: { type: String, required: true } });
const path = computed(() => ICON_PATHS[props.name] || ICON_PATHS.home);
</script>

<template>
  <svg viewBox="0 0 24 24" aria-hidden="true" v-html="path"></svg>
</template>
