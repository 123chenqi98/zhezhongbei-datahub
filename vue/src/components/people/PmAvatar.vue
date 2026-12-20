<script setup>
// 找人地图头像：有映射走 /assets/avatars 图片，加载失败或无映射走姓名首字渐变兜底
// （替代 legacy 的 avatarHtml + 全局 window.__avatarFb）
import { ref, computed } from 'vue';
import { DB } from '@shared/data-store.js';
import { avatarHue } from '@shared/utils.js';

const AVATAR_MAP = DB.org.AVATAR_MAP;

const props = defineProps({
  name: { type: String, required: true },
  size: { type: Number, default: 28 }
});
const failed = ref(false);
const file = computed(() => AVATAR_MAP[props.name]);
const hue = computed(() => avatarHue(props.name));
const boxStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
  fontSize: `${Math.round(props.size * 0.42)}px`
}));
const textStyle = computed(() => ({
  ...boxStyle.value,
  background: `linear-gradient(135deg,hsl(${hue.value} 52% 47%),hsl(${(hue.value + 34) % 360} 58% 36%))`
}));
</script>

<template>
  <img v-if="file && !failed" class="pm-avatar pm-avatar-img" :alt="name"
    :src="`/assets/avatars/${file}`" :style="boxStyle" @error="failed = true">
  <span v-else class="pm-avatar" :style="textStyle">{{ name[0] }}</span>
</template>
