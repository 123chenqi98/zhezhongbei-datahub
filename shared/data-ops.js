

export const opsHero = {
  eyebrow: 'OPERATIONS',
  title: '运营协同数据中心',
  desc: '按扫码、资源佣金、产品三个方向组织协同入口，看板页内内嵌、直达源平台，数据刷新与权限沿用源平台。'
};

export const OPS_SECTIONS = [
  {
    id: 'scan',
    name: '扫码',
    owner: '示例角色',
    blocktitle: '协同看板',
    tip: '扫码核心看板 / 扫码运营工作台，页内内嵌、一步直达源平台'
  },
  { id: 'resource', name: '资源&佣金', owner: '示例角色' },
  {
    id: 'product',
    name: '产品',
    blocktitle: '产品看板',
    tip: '出单宝 / 膨胀券双看板，页内内嵌、一步直达源平台',
    owner: '示例角色',
    subs: [
      {
        id: 'product',
        name: '产品',
        icon: 'book',
        boards: [
          { name: '出单宝看板', kind: '风神看板', icon: 'chart', update: '以源页面刷新时间为准',
            note: '出单宝核销GMV渗透率、商家渗透率与1w+渗透率。',

            url: 'https://example.invalid/unconfigured',
            embedUrl: 'https://example.invalid/unconfigured' },
          { name: '膨胀券看板', kind: '风神看板', icon: 'chart', update: '以源页面刷新时间为准',
            note: '超值券膨胀支付GMV渗透率、1w+渗透率与区域达成。',

            url: 'https://example.invalid/unconfigured',
            embedUrl: 'https://example.invalid/unconfigured' }
        ],
        links: []
      }
    ]
  }
];

export const OPS_EMPTY_HINT = '链接填入 shared/data-ops.js 的 OPS_SECTIONS 后，本页自动切换为页内内嵌看板';

export const OPS_BOARDS = [
 {
  name: '扫码核心看板',
  kind: '风神看板',
  icon: 'chart',
  owner: '示例角色',
  update: '以源页面刷新时间为准',
  note: '扫码业绩与过程总览：AM 全品类/餐饮规模与买单、CM 扫码漏斗、有效铺码率与抖推赚绑定。',
  url: 'https://example.invalid/unconfigured',
  embedUrl: 'https://example.invalid/unconfigured'
 },
 {
  name: '扫码运营工作台',
  kind: 'AIME 应用',
  icon: 'team',
  owner: '示例角色',
  update: '以源页面刷新时间为准',
  note: '扫码日常作业工作台：承接物料申请、有效铺码与抖推赚任务领取等做工入口。',
  url: 'https://example.invalid/unconfigured',
  embedUrl: 'https://example.invalid/unconfigured'
 }
];
