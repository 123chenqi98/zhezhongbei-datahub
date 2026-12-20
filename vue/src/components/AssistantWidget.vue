<script setup>
// 浙骁龙 AI 助理挂载点：vanilla 逻辑在 legacy/assistant.js（阶段②原样移植）
import { onMounted, onBeforeUnmount, ref } from 'vue';
import { mountAssistant } from '../legacy/assistant.js';

const el = ref(null);
let cleanup = null;
onMounted(() => { cleanup = mountAssistant(el.value); });
onBeforeUnmount(() => { cleanup && cleanup(); });
</script>

<template>
  <div class="assistant" ref="el"></div>
</template>
