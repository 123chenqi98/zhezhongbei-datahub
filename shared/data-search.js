

import { resources, modById } from './data-site.js';
import { resourceGroups, resourceTools } from './data-resource.js';
import { customerTabs, customerHeroActions } from './data-customer.js';
import { honorTabs, honorPeakActions, honorBigdayActions, honorSummerActions, honorAdopenActions } from './data-honor.js';
import {
  PERF_MAIN_BOARD, PERF_DATA_BOARD, perfAuxLinks, perfBoardTraining,
  perfPolicyPinned, perfPolicyMonths, perfBreakdown, perfAdPolicy, PERF_AI_LINK
} from './data-performance.js';
import {
  SPEC_URL, SOP_URL, ACTION_SHEET_URL, processLinks,
  EAST_DASH_STAGE, DETAIL_DASH_STAGE, ACTION_DASH_STAGE, visitLink,
  detailLinks, actionLinks
} from './data-process.js';
import { OPS_BOARDS } from './data-ops.js';

const buildIndex = () => {
  const out = [];
  const seen = new Set();

  const add = item => {
    const key = item.url + '|' + item.title;
    if (!item || !item.url || seen.has(key)) return;
    seen.add(key);
    out.push({
      title: item.title,
      mod: item.mod,
      type: item.type || '资料',
      sheet: item.sheet || '',
      url: item.url,
      scope: item.scope || '',
      desc: item.desc || item.scope || item.sheet || item.title
    });
  };

  resources.forEach(r => add(r));

  add({ title: '东部大区销售过程管理规范', mod: 'process', type: '飞书文档', sheet: '过程规范', url: SPEC_URL, scope: "由使用方配置", desc: '东部大区销售过程管理规范，过程动作与考核要求的官方依据。' });
  add({ title: '过程管理 SOP', mod: 'process', type: '飞书文档', sheet: '过程规范', url: SOP_URL, scope: "由使用方配置", desc: '浙中北过程管理标准作业流程，复盘、跟进与取数节奏一览。' });
  Object.values(processLinks).flat().forEach(l => add({
    title: l.name, mod: 'process', type: l.kind, sheet: l.update || '过程管理', url: l.url,
    scope: l.note || '', desc: l.note || l.name
  }));
  add({ title: '浙中北过程管理做工名单（飞书总表）', mod: 'process', type: '飞书表格', sheet: '做工名单', url: ACTION_SHEET_URL, scope: "由使用方配置", desc: '飞书在线总表，汇总新开五品、有效铺码、扫码动销等可执行做工名单。' });
  [EAST_DASH_STAGE, DETAIL_DASH_STAGE, ACTION_DASH_STAGE, visitLink].forEach(s => add({
    title: s.name, mod: 'process', type: s.kind, sheet: s.update || '过程看板', url: s.url,
    scope: s.note || '', desc: s.note || s.name
  }));
  Object.entries(detailLinks).forEach(([metric, q]) => add({
    title: `${metric} · 明细查询`, mod: 'process', type: '风神工具', sheet: '指标数据 · 明细查询', url: q.url,
    scope: metric, desc: `「${metric}」指标明细取数入口（风神 dataQuery），按门店/人员下钻核对。`
  }));
  Object.entries(actionLinks).forEach(([metric, q]) => add({
    title: `${metric} · 做工名单`, mod: 'process', type: '风神工具', sheet: '指标数据 · 做工名单', url: q.url,
    scope: metric, desc: `「${metric}」可执行做工名单（风神 dataQuery），直接支撑一线跟进。`
  }));

  [PERF_MAIN_BOARD, PERF_DATA_BOARD].forEach(b => add({
    title: b.name, mod: 'performance', type: b.kind, sheet: '绩效看板', url: b.url, scope: b.note || '', desc: b.note || b.name
  }));
  perfAuxLinks.forEach(l => add({
    title: l.name, mod: 'performance', type: l.kind, sheet: l.update || '绩效辅助入口', url: l.url, scope: l.note || '', desc: l.note || l.name
  }));
  perfBoardTraining.forEach(l => add({
    title: l.label, mod: 'performance', type: l.kind, sheet: '看板培训', url: l.url, scope: "由使用方配置", desc: l.label
  }));
  perfPolicyPinned.forEach(l => add({
    title: l.label, mod: 'performance', type: l.type, sheet: '政策与规则 · 置顶', url: l.url, scope: "由使用方配置", desc: l.label
  }));
  perfPolicyMonths.forEach(m => m.groups.forEach(g => g.items.forEach(it => add({
    title: it.label, mod: 'performance', type: g.type, sheet: `月度档案 · ${m.month}`, url: it.url,
    scope: `2026 ${m.month}绩效政策`, desc: it.deprecated ? `2026 ${m.month}档案，原文标注已停用/废弃：${it.label}` : `2026 ${m.month}${g.type}：${it.label}`
  }))));
  perfBreakdown.items.forEach(l => add({
    title: l.label, mod: 'performance', type: l.kind, sheet: '政策与规则 · 绩效拆解', url: l.url, scope: perfBreakdown.title, desc: l.label
  }));
  perfAdPolicy.items.forEach(l => add({
    title: l.label, mod: 'performance', type: l.kind, sheet: '政策与规则 · 广告政策', url: l.url, scope: perfAdPolicy.title, desc: l.label
  }));
  add({ title: PERF_AI_LINK.label, mod: 'performance', type: '平台入口', sheet: 'AI 答疑', url: PERF_AI_LINK.url, scope: "由使用方配置", desc: PERF_AI_LINK.label });

  honorTabs.forEach(tab => (tab.sub || []).forEach(sub => {
    const boards = Array.isArray(sub.children) && sub.children.length ? sub.children : [sub];
    boards.forEach(b => add({
      title: b.board.name, mod: 'honor', type: b.board.kind,
      sheet: b === sub ? `${tab.name} · ${sub.name}` : `${tab.name} · ${sub.name} · ${b.name}`,
      url: b.board.url, scope: b.board.note || '', desc: b.board.note || b.board.name
    }));
  }));

  honorTabs.forEach(tab => (tab.links || []).forEach(l => add({
    title: l.name, mod: 'honor', type: l.kind, sheet: tab.name, url: l.url,
    scope: l.note || '', desc: l.note || l.name
  })));
  honorPeakActions.forEach(a => add({
    title: a.label, mod: 'honor', type: '快捷入口', sheet: '勇攀高峰争霸赛', url: a.url, scope: "由使用方配置", desc: a.label
  }));
  honorBigdayActions.forEach(a => add({
    title: a.label, mod: 'honor', type: '快捷入口', sheet: 'BIGDAY冲锋赛', url: a.url, scope: "由使用方配置", desc: a.label
  }));
  honorSummerActions.forEach(a => add({
    title: a.label, mod: 'honor', type: '快捷入口', sheet: '暑期荣誉激励', url: a.url, scope: "由使用方配置", desc: a.label
  }));
  honorAdopenActions.forEach(a => add({
    title: a.label, mod: 'honor', type: '快捷入口', sheet: '广告新开激励赛', url: a.url, scope: "由使用方配置", desc: a.label
  }));

  customerTabs.forEach(tab => tab.groups.forEach(g => g.links.forEach(l => add({
    title: l.name, mod: 'customer', type: l.kind, sheet: `${tab.name} · ${g.name}`, url: l.url,
    scope: l.note || g.tip || '', desc: l.note || `${tab.name} / ${g.name}：${l.name}`
  }))));
  customerHeroActions.forEach(a => add({
    title: a.label, mod: 'customer', type: '快捷入口', sheet: '客开作业 Hero', url: a.url, scope: "由使用方配置", desc: a.label
  }));

  OPS_BOARDS.forEach(b => add({
    title: b.name, mod: 'ops', type: b.kind, sheet: '运营协同', url: b.url, scope: b.note || '', desc: b.note || b.name
  }));

  resourceTools.forEach(t => add({
    title: t.name, mod: 'ops', type: t.kind, sheet: '运营协同 · 资源工作台', url: t.url,
    scope: t.note || '', desc: t.note || t.name
  }));
  resourceGroups.forEach(g => g.links.forEach(l => add({
    title: l.name, mod: 'ops', type: l.kind, sheet: `运营协同 · ${g.name}`, url: l.url,
    scope: "由使用方配置", desc: `${g.name}：${l.name}，资料与飞书图书馆同步。`
  })));

  return out;
};

export const searchIndex = buildIndex();

export function searchDocs(q, limit = 8) {
  const tokens = (q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  const haystack = x => [x.title, x.desc, x.scope, x.type, x.sheet, modById[x.mod] ? modById[x.mod].title : ''].join(' ').toLowerCase();
  const rank = x => {
    const title = x.title.toLowerCase();
    if (tokens.some(t => title.includes(t))) return 0;
    const ctx = [x.type, x.sheet, x.scope, modById[x.mod] ? modById[x.mod].title : ''].join(' ').toLowerCase();
    if (tokens.some(t => ctx.includes(t))) return 1;
    return 2;
  };
  return searchIndex
    .filter(x => tokens.every(t => haystack(x).includes(t)))
    .sort((a, b) => rank(a) - rank(b) || a.title.localeCompare(b.title, 'zh'))
    .slice(0, limit);
}
