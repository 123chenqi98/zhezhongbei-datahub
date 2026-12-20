

import { authClient, fetchWithRetry } from './auth-client.js';

export const DB = {};

let _ready = false;

export function isDataReady() {
  return _ready;
}

export function canUseAssistant() {
  return Boolean(DB.site && DB.site.AILY_CHANNEL_TOKEN);
}

export async function bootstrapData() {

  const resp = await fetchWithRetry(`${authClient.baseURL}/api/data/bootstrap`, {
    headers: { Authorization: `Bearer ${authClient.token}` },
  });
  if (resp.status === 401) {
    const err = new Error('登录态已失效，请重新登录');
    err.code = 'AUTH_EXPIRED';
    throw err;
  }
  if (!resp.ok) {
    const err = new Error(`数据装载失败（HTTP ${resp.status}）`);
    err.code = 'BOOTSTRAP_FAILED';
    throw err;
  }
  const json = await resp.json();
  if (!json || json.status !== 'ok' || !json.data) {
    const err = new Error('数据装载响应格式异常');
    err.code = 'BOOTSTRAP_BAD_PAYLOAD';
    throw err;
  }

  Object.keys(DB).forEach(k => delete DB[k]);
  Object.assign(DB, json.data);
  _ready = true;
  return DB;
}

export function resetData() {
  Object.keys(DB).forEach(k => delete DB[k]);
  _peopleCache = null;
  _ready = false;
}

export function searchDocs(q, limit = 8) {
  const searchIndex = DB.search?.searchIndex || [];
  const modById = DB.site?.modById || {};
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

let _peopleCache = null;

function buildPeopleIndex() {
  const org = DB.org?.ORG;
  if (!org) return [];
  const teamById = Object.fromEntries((org.teams || []).map(t => [t.id, t]));
  const teamNameOf = tid => (teamById[tid] ? teamById[tid].name : '');
  const byName = new Map();
  const add = (name, team, role, scope) => {
    if (!name) return;
    if (!byName.has(name)) {
      byName.set(name, { kind: 'person', name, team, teamName: teamNameOf(team), roles: [], scopes: [] });
    }
    const p = byName.get(name);
    if (role && !p.roles.includes(role)) p.roles.push(role);
    if (scope && !p.scopes.includes(scope)) p.scopes.push(scope);
  };

  add(org.am?.name, 'biz', 'AM', '浙中北区域负责人');
  (org.cm || []).forEach((n, i) => add(n, 'biz', 'CM', '城市经理 · ' + org.zonesFull[i]));
  (org.bdm || []).forEach((row, r) => {
    row.forEach((n, z) => {
      if (!n) return;
      add(n, 'biz', 'BDM', `业务拓展经理 · 第 ${r + 1} 组 · ${org.zonesFull[z]}`);
    });
  });

  (org.teams || []).forEach(t => {
    if (t.lead) add(t.lead, t.id, '体系负责人', teamNameOf(t.id) + '体系负责人');
    (t.horizontal || []).forEach(([sc, n]) => add(n, t.id, '横向专项', sc));
    (t.vertical || []).forEach(([z, n]) => add(n, t.id, '城市对接', z));
    (t.coop || []).forEach(([dept, scope2, names]) => {
      names.forEach(n => add(n, t.id, '协同对接', dept + ' · ' + scope2));
    });
  });
  return [...byName.values()].map(p => ({
    ...p,

    role: p.roles[0] || '',
    meta: [p.teamName, p.roles[0]].filter(Boolean).join(' · '),
    desc: p.scopes.slice(0, 3).join(' / '),
  }));
}

export function searchPeople(q, limit = 4) {
  if (!_peopleCache) _peopleCache = buildPeopleIndex();
  const tokens = (q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  const haystack = p => [p.name, p.teamName, ...p.roles, ...p.scopes].join(' ').toLowerCase();
  const rank = p => {
    const name = p.name.toLowerCase();
    if (tokens.some(t => name.includes(t))) return 0;
    const ctx = [p.teamName, ...p.roles, ...p.scopes].join(' ').toLowerCase();
    if (tokens.some(t => ctx.includes(t))) return 1;
    return 2;
  };
  return _peopleCache
    .filter(p => tokens.every(t => haystack(p).includes(t)))
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, 'zh'))
    .slice(0, limit);
}

export function honorSubName(section, subId) {
  const honorTabs = DB.honor?.honorTabs || [];
  const tab = honorTabs.find(t => t.id === section);
  const sub = tab && tab.sub && tab.sub.find(s => s.id === subId);
  return sub ? sub.name : '';
}

export function customerLibraryContact() {
  const sales = DB.org?.ORG?.teams?.find(team => team.id === 'sales');
  return sales?.horizontal?.find(([scope]) => scope === '客开与作业健康度管理')?.[1] || '';
}
