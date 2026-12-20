<script setup>
// 人员详情（对应原生 personDetail()）：分工 / 负责片区 / 同时承担 / 体系内跳转 / 复制与飞书入口
import PmAvatar from './PmAvatar.vue';
import SvgIcon from '../SvgIcon.vue';

defineProps({ p: { type: Object, required: true }, teamName: String, copied: Boolean });
const emit = defineEmits(['copy']);
</script>

<template>
  <p v-if="!p" class="pm-dempty">选择任意同学，查看 TA 的体系、分工与负责片区。</p>
  <template v-else>
    <div class="pm-panel-head" style="margin-bottom:14px">
      <PmAvatar :name="p.name" :size="48" />
      <div>
        <h3>{{ p.name }}</h3>
        <p>{{ teamName }}<template v-if="p.role"> · {{ p.role }}</template></p>
      </div>
    </div>
    <div v-if="p.scope" class="pm-dblock">
      <h4>分工</h4>
      <div class="pm-drole">{{ p.scope }}</div>
    </div>
    <div v-if="p.tags && p.tags.length" class="pm-dblock">
      <h4>负责片区</h4>
      <div class="pm-dtags"><span v-for="x in p.tags" :key="x" class="pm-dtag">{{ x }}</span></div>
    </div>
    <div v-if="p.also && p.also.length" class="pm-dblock">
      <h4>同时承担</h4>
      <div class="pm-dtags"><span v-for="x in p.also.slice(0,6)" :key="x" class="pm-dtag">{{ x }}</span></div>
    </div>
    <RouterLink v-if="p.link" class="pm-dlink" :to="p.link.hash.slice(1)">{{ p.link.label }} <SvgIcon name="arrow" /></RouterLink>
    <p v-if="p.note" class="pm-dempty" style="margin-top:10px">{{ p.note }}</p>
    <div class="pm-actions">
      <button type="button" class="pm-act pm-act-primary" :data-copy="p.name" :class="{ done: copied }" :disabled="copied"
        @click="emit('copy', p.name)">
        <template v-if="copied">已复制 ✓ 去飞书搜索粘贴</template>
        <template v-else><SvgIcon name="search" />复制姓名 · 去飞书查找</template>
      </button>
      <a class="pm-act pm-act-ghost" href="https://example.invalid/unconfigured"
        target="_blank" rel="noopener noreferrer" title="通过飞书 AppLink 唤起本机客户端">打开飞书 ↗</a>
    </div>
  </template>
</template>
