<script setup>
// 过程管理 · 找人地图（东区 POC 协同名册）：名片墙网格 + 专项组筛选标签，与原生 pocMapHtml 1:1 同构
// 数据唯一来源 shared/data-poc.js；头像复用 PmAvatar；样式复用 portal.css 的 pc-poc- 类
import { ref, computed } from 'vue';
import { DB } from '@shared/data-store.js';

const { POC_GROUPS, POC_TOTAL, POC_SRC } = DB.poc;
import PmAvatar from '../people/PmAvatar.vue';
import SvgIcon from '../SvgIcon.vue';

const kw = ref('');
const activeFilter = ref('all');
const toastMsg = ref('');
const toastShow = ref(false);
const copiedName = ref('');
let toastTimer = null;

const q = computed(() => kw.value.trim().toLowerCase());

// 扁平化 15 人，附 groupId/groupName/color + visible 标记（搜索命中 && 组筛选匹配）
const people = computed(() => POC_GROUPS.flatMap(g =>
  g.people.map(p => {
    const kwHit = !q.value || `${p.name}${p.region}${g.name}`.toLowerCase().includes(q.value);
    const grpHit = activeFilter.value === 'all' || g.id === activeFilter.value;
    return { ...p, groupId: g.id, groupName: g.name, color: g.color, visible: kwHit && grpHit };
  })
));
const shown = computed(() => people.value.filter(p => p.visible).length);
const countText = computed(() => (q.value || activeFilter.value !== 'all')
  ? `匹配 ${shown.value} 位对接人`
  : `共 ${POC_TOTAL} 位对接人 · ${POC_GROUPS.length} 个专项组`);
const filterOptions = computed(() => [
  { id: 'all', label: '全部', count: POC_TOTAL, color: null },
  ...POC_GROUPS.map(g => ({ id: g.id, label: g.name, count: g.people.length, color: g.color }))
]);
// 对接内容：全部时列出 4 组 scope，选中某组时仅保留该组（与原生 syncPoc 同构）
const scopeItems = computed(() => POC_GROUPS
  .filter(g => activeFilter.value === 'all' || g.id === activeFilter.value)
  .map(g => ({ id: g.id, name: g.name, color: g.color, scope: g.scope })));

async function copyText(n) {
  if (navigator.clipboard && window.isSecureContext) {
    try { await navigator.clipboard.writeText(n); return true; } catch (e) { /* fallthrough */ }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = n;
    ta.style.cssText = 'position:fixed;opacity:0;top:0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (e) { return false; }
}
function showToast(msg) {
  toastMsg.value = msg;
  toastShow.value = true;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastShow.value = false; }, 2400);
}
function onCopy(p) {
  copyText(p.name).then(ok => {
    if (ok) {
      copiedName.value = p.name;
      setTimeout(() => { if (copiedName.value === p.name) copiedName.value = ''; }, 1600);
      showToast('已复制「' + p.name + '」，打开飞书在搜索栏粘贴即可找到 TA');
    } else {
      showToast('复制失败，请手动选择姓名复制');
    }
  });
}
function setFilter(id) { activeFilter.value = id; }
</script>

<template>
  <section class="pc-pmap">
    <div class="sectionhead">
      <h2>过程管理 · 找人地图<small>东区 POC 协同名册 · 名片墙</small></h2>
      <span class="hint">共 {{ POC_TOTAL }} 位对接人</span>
    </div>
    <div class="pmap">
      <div class="pc-pmap-bar">
        <label class="pm-search">
          <SvgIcon name="search" />
          <input id="pc-poc-kw" v-model="kw" type="search" autocomplete="off"
            placeholder="搜索姓名 / 城市 / 专项" aria-label="搜索过程对接人">
        </label>
      </div>
      <div class="pc-poc-filters" id="pc-poc-filters">
        <button v-for="f in filterOptions" :key="f.id" type="button" class="pc-poc-filter"
          :data-filter="f.id" :class="{ active: activeFilter === f.id }" @click="setFilter(f.id)">
          <span v-if="f.color" class="pm-gd" :style="{ background: f.color }"></span>{{ f.label }}
          <span class="pc-poc-count">{{ f.count }}</span>
        </button>
      </div>
      <div class="pc-poc-scope">
        <span v-for="s in scopeItems" :key="s.id" class="pc-poc-scope-item"
          :class="{ 'is-active': activeFilter !== 'all' }">
          <span class="pm-gd" :style="{ background: s.color }"></span>
          <strong>{{ s.name }}</strong> {{ s.scope }}
        </span>
      </div>
      <span class="pc-filtercount" id="pc-poc-count">{{ countText }}</span>

      <div class="pc-poc-grid" id="pc-poc-grid">
        <button v-for="p in people" :key="p.name" type="button" class="pc-poc-card"
          :data-group="p.groupId" :data-copy-name="p.name"
          :data-q="`${p.name}${p.region}${p.groupName}`"
          :class="{ hidden: !p.visible }"
          :aria-pressed="copiedName === p.name ? 'true' : null"
          :title="`${p.name} · ${p.region}`" @click="onCopy(p)">
          <PmAvatar :name="p.name" :size="40" />
          <span class="pc-poc-name">{{ p.name }}</span>
          <span class="pc-poc-region">{{ p.region }}</span>
        </button>
      </div>

      <p class="pm-noresult" id="pc-poc-empty" :class="{ hidden: shown !== 0 }">没有匹配的对接人，换个关键词或切换专项组试试。</p>
      <p class="pm-src">
        东区 POC 协同名册整理自《东部大区销售过程管理规范》：
        <a :href="POC_SRC" target="_blank" rel="noopener noreferrer">查看规范原文 ↗</a><br>
        人员调整以规范原文为准；本页不含联系方式，请在飞书搜索姓名。
      </p>
      <div class="pm-toast" id="pc-poc-toast" role="status" aria-live="polite" :class="{ show: toastShow }">{{ toastMsg }}</div>
    </div>
  </section>
</template>
