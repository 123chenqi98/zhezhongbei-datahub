

const LARK_WIKI = id => `https://example.invalid/unconfigured`;

export const resourceHero = {
  eyebrow: 'RESOURCE CENTER',
  title: '资源中心',
  desc: '框架、扫码与灵活佣金等政策资源的官方文档入口，按章节归集、标签直达。'
};

export const resourceTools = [
  {
    name: '浙中北资源活动监控看板',
    kind: '数据看板',
    icon: 'chart',
    update: '以源页面刷新时间为准',
    note: '资源监控 / 佣金政策监控双视角，覆盖概览、分区域、分城市、分小组、分销售、门店明细与提报销售名单。',
    url: 'https://example.invalid/unconfigured',
    embedUrl: 'https://example.invalid/unconfigured'
  },
  {
    name: '浙中北12月资源活动计算器',
    kind: '运营工具',
    icon: 'target',
    update: '以源页面刷新时间为准',
    note: '12月资源活动专项测算：专项资源额度与佣金策略测算、方案试算，页内内嵌交互，数据与权限沿用源平台。',
    url: 'https://example.invalid/unconfigured',
    embedUrl: 'https://example.invalid/unconfigured'
  }
];

export const resourceGroups = [
  {
    id: 'dec-policy',
    name: '政策文档',
    links: [
      {
        kind: '飞书 Wiki',
        name: '【东部大区】资源&策略手册「12月」',
        url: 'https://example.invalid/unconfigured',
        embedUrl: 'https://example.invalid/unconfigured',
        note: '策略&资源 onepage；资源玩法详情（餐饮激励 / 扫码专项 / 冲锋专项 / 商家侧通用资源 / 本地推激励）；认识资源（货品 / 流量 / 灵活补 / 佣金四类补贴）；问题答疑。'
      },
      {
        kind: '飞书 Wiki',
        name: '12月东部大区佣金政策',
        url: 'https://example.invalid/unconfigured',
        embedUrl: 'https://example.invalid/unconfigured',
        note: '政策类型及选择；佣金政策做工 SOP；常见问题。'
      },
      {
        kind: '飞书 Wiki',
        name: '9月东部大区佣金政策',
        url: 'https://example.invalid/unconfigured'
      }
    ]
  }
];

