

export const ZZB = 'https://example.invalid/unconfigured';

export const modules = [
 {id:'dashboard',path:'/dashboard',icon:'chart',tone:'#e05a5a',tint:'#fbecec',title:'经营数据',en:'BUSINESS DATA',desc:'看区域经营结果，掌握核销、支付、门店与扫码大盘。',
  point:'回答“区域整体赢了还是落后、差距在哪”'},
 {id:'ops',path:'/ops',icon:'team',tone:'#2b7fd0',tint:'#e4f1fd',title:'运营协同',en:'OPERATIONS',desc:'按扫码、产品收入工单、资源佣金、营销与城市控比五个方向组织协同入口，看板页内内嵌、直达源平台。',
  point:'回答“运营协同事项与扫码作业情况去哪看”'},
 {id:'process',path:'/process',icon:'process',tone:'#748653',tint:'#f0f3e8',title:'过程管理',en:'PROCESS',desc:'盯新开、拜访、实时过程与工单，看关键动作是否到位。',
  point:'回答“动作做没做、过程有没有掉队”'},
 {id:'performance',path:'/performance',icon:'target',tone:'#b28339',tint:'#faf4e4',title:'绩效管理',en:'PERFORMANCE',desc:'对齐考核目标、绩效结果与专项激励，不自行重算。',
  point:'回答“考核完成多少、差距和风险在哪”'},

 {id:'honor',path:'/honor',icon:'trophy',tone:'#a9742a',tint:'#f4ead4',title:'荣誉激励',en:'HONOR & INCENTIVE',desc:'汇聚争霸赛、冲锋赛、暑期荣誉激励与销售星标的官方看板、方案与口径。',
  point:'回答“竞赛排名多少、激励政策去哪看”'},
 {id:'customer',path:'/customer',icon:'compass',tone:'#0e7c86',tint:'#e3f3f3',title:'客开作业',en:'CUSTOMER OPS',desc:'客开流程与围栏管理的官方文档与作业入口，按章节一站直达。',
  point:'回答“客开怎么做、围栏规则去哪查”'},
 {id:'compliance',path:'/compliance',icon:'shield',tone:'#e8743c',tint:'#fdeee5',title:'合规预警',en:'COMPLIANCE ALERT',desc:'页内内嵌合规预警风神看板，风险事项与异常预警一屏直达，数据刷新与查询权限沿用源平台。',
  point:'回答“合规风险有没有预警、异常事项去哪查”'}
];
export const modById = Object.fromEntries(modules.map(m => [m.id, m]));

export const COMPLIANCE_DASH_URL = 'https://example.invalid/unconfigured';
export const complianceHub = {
  hero: {
    eyebrow: 'COMPLIANCE ALERT',
    title: '合规预警数据中心',
    desc: '合规预警看板页内内嵌，可直接交互；风险事项与异常预警一屏直达，数据刷新与查询权限沿用风神源平台。'
  },
  stage: {
    name: '合规预警看板',
    kind: '风神看板',
    update: '以源页面刷新时间为准',
    note: '合规风险与异常预警专项看板，页内内嵌可直接交互。',
    url: COMPLIANCE_DASH_URL,
    embedUrl: COMPLIANCE_DASH_URL
  }
};

export const resources = [
 {title:'浙中北公共看板 · 业务大盘',mod:'dashboard',stage:'view',type:'风神页签',sheet:'0',url:ZZB+'0',scope:"由使用方配置",desc:'区域经营总入口，含支付进度、核销进度、整体与单计CM表现、扫码漏斗和门店双率。'},
 {title:'门店支付&核销业绩',mod:'dashboard',stage:'view',type:'风神图表',sheet:'0',url:ZZB+'0',scope:"由使用方配置",desc:'从门店维度看支付与核销业绩，判断结果由哪些门店贡献。'},
 {title:'门店扫码数据',mod:'dashboard',stage:'find',type:'风神图表',sheet:'0',url:ZZB+'0',scope:"由使用方配置",desc:'查看门店扫码相关数据，发现扫码覆盖与动销的短板。'},
 {title:'BD支付&核销业绩',mod:'dashboard',stage:'locate',type:'风神图表',sheet:'0',url:ZZB+'0',scope:"由使用方配置",desc:'把经营结果落到BD，定位贡献与缺口集中在哪些销售。'},

 {title:'过程指标实时看板',mod:'process',stage:'view',type:'风神页签',sheet:'0',url:ZZB+'0',scope:"由使用方配置",desc:'按小时看新开数量、新开人效，以及BDM、BD的TOP/BOT排名。'},
 {title:'新开监控',mod:'process',stage:'find',type:'风神页签',sheet:'0',url:ZZB+'0',scope:"由使用方配置",desc:'CM、BDM、BD新开表现及人效排序，识别新开掉队与转化风险。'},
 {title:'拜访表现',mod:'process',stage:'view',type:'风神页签',sheet:'0',url:ZZB+'0',scope:"由使用方配置",desc:'分CM、BDM、BD查看拜访执行与拜访明细，监控基础动作。'},
 {title:'新开门店扫码漏斗明细',mod:'process',stage:'locate',type:'风神图表',sheet:'0',url:ZZB+'0',scope:"由使用方配置",desc:'沿新开门店扫码漏斗定位转化断点和未核销门店。'},

 {title:'「New」销售绩效看板 · 大区',mod:'performance',stage:'view',type:'风神看板',sheet:'大区',url:'https://example.invalid/unconfigured',scope:"由使用方配置",desc:'大区销售绩效查询，覆盖扫码渗透率、出单宝、经营通等业绩，以官方口径为准。'},
 {title:'销售绩效 · 考核指标',mod:'performance',stage:'view',type:'风神看板',sheet:'考核',url:'https://example.invalid/unconfigured',scope:"由使用方配置",desc:'真实考核周期汇总与单月结果，核对绩效时确认当期口径与更新日期。'},
 {title:'工单（绩效/攻防）',mod:'performance',stage:'find',type:'风神页签',sheet:'0',url:ZZB+'0',scope:"由使用方配置",desc:'按城市群、CM、BDM、BD查看各类工单及解决率，识别影响绩效的过程问题。'},

 {title:'做工明细入口',mod:'process',stage:'act',type:'风神看板',sheet:'做工',url:'https://example.invalid/unconfigured',scope:"由使用方配置",desc:'新开五品与有效铺码、抖推赚绑定、新增扫码动销等可执行名单。'},
 {title:'有效新开&有效激活扫码名单',mod:'process',stage:'act',type:'风神看板',sheet:'名单',url:'https://example.invalid/unconfigured',scope:"由使用方配置",desc:'面向一线的有效新开与有效激活扫码做工名单，直接支撑跟进。'},
 {title:'新开门店明细',mod:'process',stage:'act',type:'风神图表',sheet:'0',url:ZZB+'0',scope:"由使用方配置",desc:'导出/查看新开门店明细，分配跟进动作。'},
 {title:'工单跟进（按角色）',mod:'process',stage:'act',type:'风神页签',sheet:'0',url:ZZB+'0',scope:"由使用方配置",desc:'按角色进入对应工单，推动线下扫码、膨胀券、人有我无等问题解决。'},
 {title:'新开转化 · CM/BD看板',mod:'process',stage:'locate',type:'风神图表',sheet:'0',url:ZZB+'0',scope:"由使用方配置",desc:'依据未扫码核销、未核销门店数排序，定位转化薄弱的团队。'},
 {title:'门店下探',mod:'dashboard',stage:'locate',type:'风神页签',sheet:'0',url:ZZB+'0',scope:"由使用方配置",desc:'从指标一路下探到具体门店明细，完成问题的最后一公里定位。'},
 {title:'拜访表现明细',mod:'process',stage:'locate',type:'风神图表',sheet:'0',url:ZZB+'0',scope:"由使用方配置",desc:'结合人员与明细，定位拜访执行不足的团队和销售。'},
 {title:'BDM/BD 新开排名',mod:'process',stage:'find',type:'风神图表',sheet:'0',url:ZZB+'0',scope:"由使用方配置",desc:'通过TOP/BOT排名快速发现新开人效异常的BDM和BD。'}
];

export const homeScenes = [
  {k:'看经营',q:'这周区域经营做得怎么样？',a:'核销、支付、门店、扫码大盘一屏掌握，每个数字都标得清来源看板与刷新时间。',go:{type:'link',hash:'#/dashboard',label:'进入经营数据'}},
  {k:'看协同',q:'双计协同与扫码作业情况去哪看？',a:'运营协同按扫码、产品收入工单、资源佣金、营销与城市控比五个方向组织入口，看板页内内嵌可直接操作。',go:{type:'link',hash:'#/ops',label:'查看运营协同'}},
  {k:'管过程',q:'新开、拜访这些关键动作到位了吗？',a:'过程管理汇聚实时过程指标、工单进展与可做工门店名单，快速发现掉队的片区，及时补动作。',go:{type:'link',hash:'#/process',label:'查看过程管理'}},
  {k:'看绩效',q:'绩效排名和核算结果去哪看？',a:'绩效管理对齐考核目标、绩效结果与专项激励，正式核算口径与经营跟踪数据分开看。',go:{type:'link',hash:'#/performance',label:'查看绩效管理'}},
  {k:'看荣誉',q:'争霸赛排名和激励政策去哪看？',a:'荣誉激励汇聚勇攀高峰争霸赛、BIGDAY 冲锋赛与暑期激励的官方看板、方案与口径，资料与飞书图书馆同步。',go:{type:'link',hash:'#/honor',label:'查看荣誉激励'}},
  {k:'查客开',q:'客开怎么做？围栏规则去哪查？',a:'客开作业按章节归集客开流程与围栏管理的官方文档和作业入口，新标签直达源平台。',go:{type:'link',hash:'#/customer',label:'查看客开作业'}}
];

export const AILY_CHANNEL_TOKEN = '';

export const FEEDBACK_FORM_URL = 'https://example.invalid/unconfigured';
