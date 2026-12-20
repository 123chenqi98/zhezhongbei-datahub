

export const dashHero = {
  eyebrow: 'BUSINESS DATA',
  title: '经营数据中心',
  desc: '区域日报、新开看板与冲锋日实时看板三页签页内内嵌，可直接交互；数据刷新与查询权限沿用风神源平台。'
};

export const dashTabs = [
  {
    id: 'daily',
    name: '日报',
    stage: {
      name: '浙中北日报',
      kind: '风神看板',
      update: '以源页面刷新时间为准',
      note: '浙中北区域经营日报，页内内嵌可直接交互。',
      url: 'https://example.invalid/unconfigured',
      embedUrl: 'https://example.invalid/unconfigured'
    }
  },
  {
    id: 'charge',
    name: '冲锋日',
    stage: {
      name: '冲锋日实时看板',
      kind: '风神看板',
      update: '以源页面刷新时间为准',
      note: '冲锋日实时经营看板，页内内嵌可直接交互。',
      url: 'https://example.invalid/unconfigured',
      embedUrl: 'https://example.invalid/unconfigured'
    }
  },
  {
    id: 'newstore',
    name: '新开看板',
    stage: {
      name: '浙中北新开看板',
      kind: '风神看板',
      update: '以源页面刷新时间为准',
      note: '新开门店专项看板，页内内嵌可直接交互。',
      url: 'https://example.invalid/unconfigured',
      embedUrl: 'https://example.invalid/unconfigured'
    }
  }
];
