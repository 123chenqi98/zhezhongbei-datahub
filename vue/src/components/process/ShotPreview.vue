<script setup>
// 看板截图预览原语（与原生 index.html 的 pcShotBtn/pcShotPanel/pcShotWrap 同构）
// 根节点：普通链接=[按钮, 面板]；含 pushShot 的实时看板链接=[看板按钮,看板面板,推送按钮,推送面板]
// link 须含 { url, shot }，可选 pushShot；图片 404/缺失时面板自动降级「截图待补充」，assets/shots/ 补齐同名文件后无需改代码
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import SvgIcon from '../SvgIcon.vue';

const props = defineProps({
  link: { type: Object, required: true }, // { url, shot, pushShot? }
  label: { type: String, required: true },
  small: { type: Boolean, default: false }, // 指标卡内用小按钮（文案「预览」）
  defaultOpen: { type: Boolean, default: false } // 进入页面即展开主预览（做工名单仅第一个传 true）；推送面板不受影响
});
const open = ref(props.defaultOpen);
const failed = ref(false);
const openPush = ref(false);
const failedPush = ref(false);
const hasPush = computed(() => !!props.link.pushShot);
const fname = computed(() => (props.link.shot || '').split('/').pop());
const fnamePush = computed(() => (props.link.pushShot || '').split('/').pop());
const primaryLabel = computed(() => (hasPush.value ? '预览看板' : (props.small ? '预览' : '预览截图')));
const primaryName = computed(() => (hasPush.value ? `${props.label} · 看板` : props.label));
const pushName = computed(() => `${props.label} · 自动推送`);
const toggle = () => { open.value = !open.value; };
const togglePush = () => { openPush.value = !openPush.value; };
const onError = () => { failed.value = true; };
const onErrorPush = () => { failedPush.value = true; };
// 页内 lightbox 放大（Teleport 到 body，不新开标签页）：遮罩/关闭钮/ESC 关闭，打开时锁定 body 滚动
const lbOpen = ref(false);
const lbSrc = ref('');
const lbAlt = ref('');
const openLightbox = (src, alt) => { lbSrc.value = src; lbAlt.value = alt || '截图放大预览'; lbOpen.value = true; };
const closeLightbox = () => { lbOpen.value = false; };
const onLbKey = (e) => { if (e.key === 'Escape' && lbOpen.value) closeLightbox(); };
onMounted(() => document.addEventListener('keydown', onLbKey));
onUnmounted(() => { document.removeEventListener('keydown', onLbKey); document.body.style.overflow = ''; });
watch(lbOpen, (v) => { document.body.style.overflow = v ? 'hidden' : ''; });
</script>

<template>
  <template v-if="link && link.shot">
    <button type="button" class="pc-shotbtn" :class="{ 'is-open': open, 'pc-shotbtn-sm': small }"
      :aria-expanded="open" @click="toggle">
      <SvgIcon name="image" /><span>{{ primaryLabel }}</span>
    </button>
    <div v-show="open" class="pc-shotpanel" :class="{ 'is-missing': failed }">
      <div class="pc-shotframe">
        <span class="pc-shotbadge">仅供参考 · 非实时数据</span>
        <img v-if="open" :src="link.shot" :alt="primaryName + '截图'"
          @error="onError" @click="openLightbox(link.shot, primaryName + '截图')">
        <div class="pc-shotempty">
          <SvgIcon name="image" />
          <p>「{{ primaryName }}」截图待补充</p>
          <span>把成品截图命名为 <code>{{ fname }}</code><br>放入 assets/shots/ 后自动显示</span>
        </div>
      </div>
      <p class="pc-shottip">预览截图仅供参考、非实时数据，实际数据以源页面为准 ·
        <a :href="link.url" target="_blank" rel="noopener noreferrer">打开源页面 ↗</a>
      </p>
    </div>
    <template v-if="link.pushShot">
      <button type="button" class="pc-shotbtn" :class="{ 'is-open': openPush }"
        :aria-expanded="openPush" @click="togglePush">
        <SvgIcon name="image" /><span>预览推送</span>
      </button>
      <div v-show="openPush" class="pc-shotpanel pc-shotpanel--push" :class="{ 'is-missing': failedPush }">
        <div class="pc-shotframe">
          <span class="pc-shotbadge">仅供参考 · 非实时数据</span>
          <img v-if="openPush" :src="link.pushShot" :alt="pushName + '截图'"
            @error="onErrorPush" @click="openLightbox(link.pushShot, pushName + '截图')">
          <div class="pc-shotempty">
            <SvgIcon name="image" />
            <p>「{{ pushName }}」截图待补充</p>
            <span>把成品截图命名为 <code>{{ fnamePush }}</code><br>放入 assets/shots/ 后自动显示</span>
          </div>
        </div>
        <p class="pc-shottip">预览截图仅供参考、非实时数据，实际数据以源页面为准 ·
          <a :href="link.url" target="_blank" rel="noopener noreferrer">打开源页面 ↗</a>
        </p>
      </div>
    </template>
    <Teleport to="body">
      <div v-if="lbOpen" class="pc-lightbox" role="dialog" aria-modal="true" aria-label="截图放大预览"
        @click.self="closeLightbox">
        <button type="button" class="pc-lightbox-close" aria-label="关闭放大预览" @click="closeLightbox">×</button>
        <img class="pc-lightbox-img" :src="lbSrc" :alt="lbAlt" @click.stop>
        <p class="pc-lightbox-note">预览截图仅供参考 · 非实时数据，实际数据以源页面为准</p>
      </div>
    </Teleport>
  </template>
</template>
