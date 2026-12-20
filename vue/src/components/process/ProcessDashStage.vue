<script setup>
// 总览顶部看板大舞台（与原生 index.html 的 dashStageHtml 1:1 同构）：
// stage.embedUrl 有值 → 页内可交互 iframe；留空 → 静态截图（点击 Teleport 灯箱放大），缺图自动 is-missing 占位。
// 新版交互看板上线只需在 shared/data-process.js 填 EAST_DASH_STAGE.embedUrl，本组件与页面结构无需改动。
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import SvgIcon from '../SvgIcon.vue';

const props = defineProps({
  stage: { type: Object, required: true } // { name, kind, update, note, url, embedUrl, shot }
});
const failed = ref(false);
const fname = computed(() => (props.stage.shot || '').split('/').pop());
const footText = computed(() => props.stage.embedUrl
  ? '页内内嵌看板可直接交互，数据刷新与权限沿用源平台'
  : '源看板重建中，当前为静态预览截图；新版交互看板上线后本区域自动切换为页内内嵌，无需调整页面结构');
const onError = () => { failed.value = true; };
// 页内 lightbox 放大（与 ShotPreview 同构）：遮罩/关闭钮/ESC 关闭，打开时锁定 body 滚动
const lbOpen = ref(false);
const openLightbox = () => { lbOpen.value = true; };
const closeLightbox = () => { lbOpen.value = false; };
const onLbKey = e => { if (e.key === 'Escape' && lbOpen.value) closeLightbox(); };
onMounted(() => document.addEventListener('keydown', onLbKey));
onUnmounted(() => { document.removeEventListener('keydown', onLbKey); document.body.style.overflow = ''; });
watch(lbOpen, v => { document.body.style.overflow = v ? 'hidden' : ''; });
</script>

<template>
  <section class="pc-dashstage">
    <header class="pc-dashstage-head">
      <span class="pc-dashstage-icon"><SvgIcon name="chart" /></span>
      <span class="pc-dashstage-title">
        <span class="pc-dashstage-kind">{{ stage.kind }}</span>
        <strong>{{ stage.name }}</strong>
        <small>{{ stage.note }}</small>
      </span>
      <span class="pc-dashstage-actions">
        <span class="pc-fresh" v-if="stage.update"><i></i>{{ stage.update }}</span>
        <a class="pc-btn" :href="stage.url" target="_blank" rel="noopener noreferrer"><SvgIcon name="external" />打开源页面</a>
      </span>
    </header>
    <div class="pc-dashstage-body" :class="{ 'is-missing': failed }">
      <iframe v-if="stage.embedUrl" class="pc-dashstage-frame" :src="stage.embedUrl"
        :title="stage.name + '（页内内嵌交互看板）'" loading="lazy" allow="fullscreen"></iframe>
      <template v-else>
        <button type="button" class="pc-dashstage-shot" :aria-label="'放大查看' + stage.name + '截图'" @click="openLightbox">
          <span class="pc-shotbadge">仅供参考 · 非实时数据</span>
          <img :src="stage.shot" :alt="stage.name + '总览截图（静态预览）'" @error="onError">
        </button>
        <div class="pc-dashstage-empty">
          <SvgIcon name="image" />
          <p>「{{ stage.name }}」截图待补充</p>
          <span>把成品截图命名为 <code>{{ fname }}</code><br>放入 assets/shots/ 后自动显示</span>
        </div>
      </template>
    </div>
    <footer class="pc-dashstage-foot">
      <span>{{ footText }}</span>
      <a :href="stage.url" target="_blank" rel="noopener noreferrer">打开源页面 ↗</a>
    </footer>
    <Teleport to="body">
      <div v-if="lbOpen" class="pc-lightbox" role="dialog" aria-modal="true" aria-label="截图放大预览"
           @click.self="closeLightbox">
        <button type="button" class="pc-lightbox-close" aria-label="关闭放大预览" @click="closeLightbox">×</button>
        <img class="pc-lightbox-img" :src="stage.shot" :alt="stage.name + '总览截图（静态预览）'" @click.stop>
        <p class="pc-lightbox-note">预览截图仅供参考 · 非实时数据，实际数据以源页面为准</p>
      </div>
    </Teleport>
  </section>
</template>
