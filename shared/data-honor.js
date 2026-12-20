

import { SHOT_DIR } from './data-process.js';

const LARK_WIKI = id => `https://example.invalid/unconfigured`;
const LARK_DOC = id => `https://example.invalid/unconfigured`;

export const HONOR_LIBRARY = { label: '图书馆 · 荣誉激励', url: LARK_DOC('unconfigured') };

export const HONOR_TOOLBOX = { label: '争霸赛百宝箱', url: 'https://example.invalid/unconfigured' };
export const PEAK_RULE = { label: '勇攀高峰争霸赛口径', url: 'https://example.invalid/unconfigured' };
export const PEAK_FEEDBACK = { label: '争霸赛问题反馈', url: 'https://example.invalid/unconfigured' };

export const honorHero = {
  eyebrow: 'HONOR & INCENTIVE',
  title: '荣誉激励数据中心',
  desc: '汇聚勇攀高峰争霸赛、BIGDAY 冲锋赛、暑期荣誉激励与销售星标的官方看板、政策方案与口径反馈。看板页内内嵌可直接操作，资料与飞书图书馆同步。'
};

const PEAK_CRM_URL = 'https://example.invalid/unconfigured';
export const honorPeakActions = [
  { label: '争霸赛口径', url: PEAK_RULE.url, icon: 'book', primary: true },
  { label: '问题反馈', url: PEAK_FEEDBACK.url, icon: 'external', primary: false },
  { label: 'CRM 全国榜', url: PEAK_CRM_URL, icon: 'external', primary: false }
];

export const honorSummerActions = [
  { label: '获奖名单', url: 'https://example.invalid/unconfigured', icon: 'book', primary: true },
  { label: '东区暑期方案', url: 'https://example.invalid/unconfigured', icon: 'external', primary: false },
  { label: '浙中北暑期方案', url: 'https://example.invalid/unconfigured', icon: 'external', primary: false }
];

export const honorBigdayActions = [
  { label: '破峰汇总表', url: 'https://example.invalid/unconfigured', icon: 'book', primary: true },
  { label: '冲锋结算清单', url: 'https://example.invalid/unconfigured', icon: 'book', primary: false },
  { label: '冲锋日预估工具', url: 'https://example.invalid/unconfigured', icon: 'external', primary: false },
  { label: '破峰海报收集', url: 'https://example.invalid/unconfigured', icon: 'image', primary: false }
];

const ADOPEN_BOARD_URL = 'https://example.invalid/unconfigured';

const ADOPEN_ONEPAGER_SHOT = SHOT_DIR + 'hn-adopen-onepager.png';
export const honorAdopenActions = [
  { label: '激励方案', url: LARK_DOC('unconfigured'), icon: 'book', primary: true },
  { label: '查看一页纸', url: ADOPEN_ONEPAGER_SHOT, icon: 'image', primary: false, kind: 'lightbox' }
];

export const honorTabs = [
  {

    id: 'adopen', name: '广告新开激励赛', archived: false,
    sub: [
      { id: 'rank', name: '激励赛榜单', board: {
        kind: 'Magibook 报告', name: '东部大区2026年12月广告新开激励赛',
        note: '激励周期 12月1日-12月31日；本地推新开客户数50%+新开客户现金消耗50%加权，分 CM/BDM/BD 三层榜单，权限与刷新沿用源平台',
        update: '以源页面刷新时间为准',
        url: ADOPEN_BOARD_URL,
        embedUrl: ADOPEN_BOARD_URL
      } }
    ],
    links: []
  },
  {
    id: 'peak', name: '勇攀高峰争霸赛', archived: false,
    sub: [

      { id: 'east', name: '东部大区版', children: [
        { id: 'week', name: '周榜', board: {
          kind: '风神看板', name: '全国勇攀高峰争霸赛 · 周榜',
          note: '全国勇攀高峰争霸赛周榜排名，权限与刷新沿用源平台',
          update: '以源页面刷新时间为准',
          url: 'https://example.invalid/unconfigured',
          embedUrl: 'https://example.invalid/unconfigured'
        } },
        { id: 'month', name: '月榜', board: {
          kind: '风神看板', name: '全国勇攀高峰争霸赛 · 月榜',
          note: '全国勇攀高峰争霸赛月榜排名，权限与刷新沿用源平台',
          update: '以源页面刷新时间为准',
          url: 'https://example.invalid/unconfigured',
          embedUrl: 'https://example.invalid/unconfigured'
        } },
        { id: 'quarter', name: '季榜', board: {
          kind: '风神看板', name: '全国勇攀高峰争霸赛 · 季榜',
          note: '全国勇攀高峰争霸赛季榜排名，权限与刷新沿用源平台',
          update: '以源页面刷新时间为准',
          url: 'https://example.invalid/unconfigured',
          embedUrl: 'https://example.invalid/unconfigured'
        } }
      ] },
      { id: 'zzb', name: '浙中北区域版', board: {
        kind: '风神看板', name: '勇攀高峰争霸赛 · 浙中北区域版',
        note: '浙中北各区域争霸赛排名与激励进度，权限与刷新沿用源平台',
        update: '以源页面刷新时间为准',
        url: 'https://example.invalid/unconfigured',
        embedUrl: 'https://example.invalid/unconfigured'
      } }
    ],

    links: []
  },
  {
    id: 'bigday', name: 'BIGDAY冲锋赛', archived: false,
    sub: [
      { id: 'east', name: '东区看板', board: {

        kind: '数据应用', name: 'BIGDAY冲锋赛 · 东区看板',
        note: '赛制迭代版：经分目标完成率40%+vs基期膨胀率30%+vs基期膨胀量30%加权综合排名，T+1结算，权限与刷新沿用源平台',
        update: '以源页面刷新时间为准',
        url: 'https://example.invalid/unconfigured',
        embedUrl: 'https://example.invalid/unconfigured',
        versions: [
          { label: 'V2', url: 'https://example.invalid/unconfigured', title: '查看 V2 历史版本（2026-12-01 赛制迭代版，数据应用）' },
          { label: 'V1', url: 'https://example.invalid/unconfigured', title: '查看 V1 历史版本（原始风神看板）' }
        ]
      } },
      { id: 'zzb', name: '浙中北看板', board: {

        kind: '风神看板', name: 'BIGDAY冲锋赛 · 浙中北看板',
        note: '赛制迭代版：经分目标完成率40%+vs基期膨胀率30%+vs基期膨胀量30%加权综合排名，T+1结算，权限与刷新沿用源平台',
        update: '以源页面刷新时间为准',
        url: 'https://example.invalid/unconfigured',
        embedUrl: 'https://example.invalid/unconfigured',
        versions: [
          { label: 'V2', url: 'https://example.invalid/unconfigured', title: '查看 V2 历史版本（2026-12-01 赛制迭代版，web_report 报表页）' },
          { label: 'V1', url: 'https://example.invalid/unconfigured', title: '查看 V1 历史版本（原始风神看板）' }
        ]
      } }
    ],
    links: []
  },
  {

    id: 'peakval', name: '峰值看板', archived: false,
    sub: [
      { id: 'east', name: '东部大区峰值看板', board: {
        kind: '风神看板', name: '东部大区峰值看板',
        note: '东部大区冲锋峰值看板，权限与刷新沿用源平台',
        update: '以源页面刷新时间为准',
        url: 'https://example.invalid/unconfigured',
        embedUrl: 'https://example.invalid/unconfigured'
      } },
      { id: 'zzb', name: '浙中北峰值看板', board: {
        kind: '风神看板', name: '浙中北峰值看板',
        note: '浙中北冲锋峰值看板，权限与刷新沿用源平台',
        update: '以源页面刷新时间为准',
        url: 'https://example.invalid/unconfigured',
        embedUrl: 'https://example.invalid/unconfigured'
      } }
    ],
    links: []
  },
  {
    id: 'summer', name: '暑期荣誉激励', archived: true,
    archiveNote: "由使用方配置",
    sub: [
      { id: 'east', name: '东区看板', board: {
        kind: '风神看板', name: '暑期荣誉激励 · 东区看板',
        note: '2026 年 7-8 月东区暑期激励看板（历史归档）',
        update: '已结束 · 数据不再更新',
        url: 'https://example.invalid/unconfigured',
        embedUrl: 'https://example.invalid/unconfigured'
      } },
      { id: 'zzb', name: '浙中北看板', board: {
        kind: '风神看板', name: '暑期荣誉激励 · 浙中北看板',
        note: '2026 年 7-8 月浙中北暑期激励看板（历史归档）',
        update: '已结束 · 数据不再更新',
        url: 'https://example.invalid/unconfigured',
        embedUrl: 'https://example.invalid/unconfigured'
      } }
    ],

    links: []
  },
  {

    id: 'star', name: '销售星标', archived: false,
    links: [
      { kind: '飞书文档', name: '生活服务大区BD岗位管理办法', url: 'https://example.invalid/unconfigured', note: '星标看什么', shot: SHOT_DIR + 'hn-star-1.jpg' },
      { kind: '飞书文档', name: '【产品操作手册】销售星标', url: LARK_DOC('unconfigured'), note: '哪里查', shot: SHOT_DIR + 'hn-star-2.jpg' }
    ],
    linksNote: "由使用方配置",
    footerNote: "由使用方配置"
  }
];

export const HONOR_MAIN = Object.fromEntries(honorTabs.map(t => [t.id, t.name]));

export const honorSubName = (section, subId) => {
  const tab = honorTabs.find(t => t.id === section);
  const sub = tab && tab.sub && tab.sub.find(s => s.id === subId);
  return sub ? sub.name : '';
};
