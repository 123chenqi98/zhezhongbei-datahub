<script setup>
// 顶栏「最近更新」按钮 + 弹窗：与原生版 mountChangelog()/clogRow() 1:1
// 角标按近 7 天数据自动显隐；弹窗用原生 <dialog>.showModal()，行点击先关弹窗再跳模块
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { DB } from '@shared/data-store.js';
import SvgIcon from './SvgIcon.vue';

const { modById } = DB.site;
const { changelogSorted, CHANGELOG_NEW_DAYS } = DB.changelog;

const CLOG_TAG_CLASS = { 新增: 't-add', 变更: 't-edit', 宣贯: 't-talk', 作废: 't-off' };
const clogIsNew = date => (Date.now() - new Date(date + 'T00:00:00').getTime()) / 86400000 <= CHANGELOG_NEW_DAYS;
const modOf = c => (c.mod ? modById[c.mod] : null);
const hasNew = computed(() => changelogSorted.some(c => clogIsNew(c.date)));

const router = useRouter();
const dlg = ref(null);
const openDlg = () => dlg.value && dlg.value.showModal();
const closeDlg = e => { if (!e || e.target === dlg.value) dlg.value && dlg.value.close(); };
const go = c => {
  if (!c.hash) return;
  dlg.value && dlg.value.close();
  router.push(c.hash.slice(1));
};
const onKeydown = (e, c) => {
  if (c.hash && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(c); }
};
</script>

<template>
  <button class="clog-btn" type="button" aria-haspopup="dialog" @click="openDlg">
    <SvgIcon name="clock" />
    <span class="clog-btn-label">最近更新</span>
    <span v-if="hasNew" class="clog-badge">新</span>
  </button>

  <dialog class="modal clog-modal" ref="dlg" @click="closeDlg($event)">
    <div class="modalhead">
      <div><h2>最近更新<small>按时间倒序排列</small></h2></div>
      <button class="close" type="button" aria-label="关闭" @click="dlg && dlg.close()">×</button>
    </div>
    <div class="clog-modal-body">
      <ol class="clog">
        <li
          v-for="c in changelogSorted"
          :key="c.date + '|' + c.text"
          class="clog-row"
          :class="{ 'is-link': !!c.hash }"
          :role="c.hash ? 'link' : undefined"
          :tabindex="c.hash ? 0 : undefined"
          @click="go(c)"
          @keydown="onKeydown($event, c)"
        >
          <span class="clog-tag" :class="CLOG_TAG_CLASS[c.type] || 't-edit'">{{ c.type }}</span>
          <p class="clog-text">
            {{ c.text }}
            <span v-if="c.feedback" class="clog-feedback">采纳自 @{{ c.feedback.by }}</span>
            <span v-if="clogIsNew(c.date)" class="clog-new">新</span>
          </p>
          <span v-if="modOf(c)" class="clog-mod" :style="{ color: modOf(c).tone, background: modOf(c).tint }">{{ modOf(c).title }}</span>
          <span v-else class="clog-mod" style="color:#6a7370;background:#f1f3f0">门户</span>
          <time class="clog-date">{{ c.date.slice(5) }}</time>
        </li>
      </ol>
    </div>
  </dialog>
</template>
