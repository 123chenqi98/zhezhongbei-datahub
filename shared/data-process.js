

export const SHOT_DIR = 'assets/shots/';

export const SPEC_URL = 'https://example.invalid/unconfigured';
export const SOP_URL = 'https://example.invalid/unconfigured';
export const DETAIL_DASHBOARD_URL = 'https://example.invalid/unconfigured';
export const ACTION_DASHBOARD_URL = 'https://example.invalid/unconfigured';
export const ACTION_SHEET_URL = 'https://example.invalid/unconfigured';

export const DETAIL_DASHBOARD_SHOT = SHOT_DIR + 'detail-zzb-dash.jpg';
export const ACTION_DASHBOARD_SHOT = SHOT_DIR + 'dash-0.jpg';
export const ACTION_SHEET_SHOT = SHOT_DIR + 'sheet-action.jpg';

export const ONE_PAGER_SHOT = SHOT_DIR + 'one-pager.png';

export const dq = (app, dashboard, key, rid, sid) => ({url:`https://example.invalid/unconfigured`, app, dashboard, rid, sid, key, shot:SHOT_DIR+`dq-${rid}.jpg`});

export const processLinks = {
 t1:[
  {kind:'飞书表格',name:'东区过程管理聚合表',update:'东区 14:00 更新',url:'https://example.invalid/unconfigured',note:'截止11.7已更新·过程管理明细',shot:SHOT_DIR+'t1-agg-sheet.jpg',embedUrl:'https://example.invalid/unconfigured'},
  {kind:'网页链接',name:'浙中北过程看板',update:'浙中北 15:00 更新',url:'https://example.invalid/unconfigured',note:'浙中北 T-1 页面',shot:SHOT_DIR+'t1-zzb-dash.jpg',embedUrl:'https://example.invalid/unconfigured'}
 ],
 rt:[
  {kind:'飞书表格',name:'浙中北过程管理 · 实时',update:'14:00、18:00 更新',url:'https://example.invalid/unconfigured',note:'日内定时刷新，不是秒级实时',shot:SHOT_DIR+'rt-realtime-sheet.jpg',embedUrl:'https://example.invalid/unconfigured'},
  {kind:'网页链接',name:'浙中北过程管理看板 · 实时',update:'14:00、18:00 更新',url:'https://example.invalid/unconfigured',note:'日内定时刷新',shot:SHOT_DIR+'rt-zzb-realtime.jpg',pushShot:SHOT_DIR+'rt-zzb-realtime-push.png',embedUrl:'https://example.invalid/unconfigured'}
 ]
};

export const RT_BOARDS = [...processLinks.rt];

export const EAST_DASH_STAGE = {
 name:'东区过程看板',
 kind:'风神看板',
 update:'东区 14:00 更新',
 note:'过程指标看板 · 五区域下级明细总览',
 url:'https://example.invalid/unconfigured',
 embedUrl:'https://example.invalid/unconfigured',
 shot:SHOT_DIR+'t1-east-dash.jpg'
};

export const T1_BOARDS = [EAST_DASH_STAGE, ...processLinks.t1];

export const DETAIL_DASH_STAGE = {
 name:'浙中北风神聚合看板',
 kind:'风神看板',
 update:'',
 note:'六类过程指标分页：新开五品、有效新开、扫码动销、抖推赚、有效激活、工单。',
 url:DETAIL_DASHBOARD_URL,
 embedUrl:DETAIL_DASHBOARD_URL,
 shot:DETAIL_DASHBOARD_SHOT
};
export const ACTION_DASH_STAGE = {
 name:'浙中北风神聚合看板（做工名单）',
 kind:'风神看板',
 update:'',
 note:'做工名单聚合视图：新开五品、有效新开、扫码动销、抖推赚、有效激活、工单六类底表分页。',
 url:ACTION_DASHBOARD_URL,
 embedUrl:ACTION_DASHBOARD_URL,
 shot:ACTION_DASHBOARD_SHOT
};

export const ACTION_SHEET_STAGE = {
 name:'浙中北过程管理做工名单',
 kind:'飞书表格',
 update:'每天 14:00 更新',
 note:'飞书在线总表 · 六类指标底表',
 url:ACTION_SHEET_URL,
 embedUrl:ACTION_SHEET_URL,
 shot:ACTION_SHEET_SHOT
};

export const VISIT_DASHBOARD_URL = 'https://example.invalid/unconfigured';
export const VISIT_DASHBOARD_SHOT = SHOT_DIR + 'dash-0.jpg';
export const visitLink = {kind:'风神看板',name:'拜访分析看板',update:'T-1 数据',url:VISIT_DASHBOARD_URL,embedUrl:VISIT_DASHBOARD_URL,note:'拜访过程专项分析·进入源页核对区域与日期',shot:VISIT_DASHBOARD_SHOT};

const LARK_WIKI=id=>`https://example.invalid/unconfigured`;
const LARK_DOC=id=>`https://example.invalid/unconfigured`;
const LINK_XUNDIAN={label:'东区巡店手册2.0',url:'https://example.invalid/unconfigured'};
const LINK_JIXIAO={label:'26年绩效考核常见问题-【大区】',url:'https://example.invalid/unconfigured'};
const LINK_XUNDIAN_SPEC={label:'生活服务巡店管理规范',url:'https://example.invalid/unconfigured'};
const LINK_HEGUI={label:'巡店/拜访-合规注意事项（线下大区）',url:'https://example.invalid/unconfigured'};

export const metricCallout = {
 items:['统计周期：上周日—本周六','周目标按工作日日均或周人效计算','人效分子：上周日-本周六7天，全量在职BD','人效分母：工作日5天，剔除当月入职新人和实习BD'],
 link:{label:'东部大区销售过程管理规范',url:LARK_DOC('unconfigured')}
};

export const metricRows = [
 {name:'拜访',target:"由使用方配置",
  rule:"由使用方配置",
  rules:["由使用方配置","由使用方配置"],
  notes:[],
  compliance:{
   title:'拜访规范 · 合规要求（作业过程标准，非考核口径）',
   points:["由使用方配置","由使用方配置","由使用方配置"],
   warn:"由使用方配置",
   links:[LINK_XUNDIAN_SPEC,LINK_HEGUI]
  }},
 {name:'巡店',target:"由使用方配置",
  rule:"由使用方配置",
  rules:["由使用方配置","由使用方配置","由使用方配置"],
  notes:["由使用方配置",{text:"由使用方配置",link:LINK_XUNDIAN}]},
 {name:'新开五品&铺码门店',target:"由使用方配置",
  rule:"由使用方配置",
  rules:["由使用方配置","由使用方配置","由使用方配置","由使用方配置"],
  notes:[]},
 {name:'有效新开',target:"由使用方配置",
  rule:"由使用方配置",
  rules:["由使用方配置"],
  notes:[{text:"由使用方配置",link:LINK_JIXIAO}]},
 {name:'新增扫码动销门店',target:"由使用方配置",
  rule:"由使用方配置",
  rules:["由使用方配置","由使用方配置"],
  notes:[]},
 {name:'新增正餐买单动销',target:"由使用方配置",
  rule:"由使用方配置",
  rules:["由使用方配置","由使用方配置","由使用方配置"],
  notes:["由使用方配置"]},
 {name:'有效激活扫码',target:"由使用方配置",
  rule:"由使用方配置",
  rules:["由使用方配置","由使用方配置","由使用方配置","由使用方配置"],
  notes:["由使用方配置",{text:"由使用方配置",link:LINK_JIXIAO}]},
 {name:'工单解决率（月）',target:"由使用方配置",
  rule:"由使用方配置",
  rules:["由使用方配置"],
  notes:["由使用方配置"]},
 {name:'超值券报名门店数',target:"由使用方配置",
  rule:"由使用方配置",
  rules:["由使用方配置","由使用方配置","由使用方配置"],
  notes:["由使用方配置"]}
];

export const detailLinks = {
 '新开五品&铺码门店':dq(0,0,'0-0000-0000-0000-0',0,0),
 '有效新开':dq(0,0,'0-0000-0000-0000-0',0,0),
 '新增扫码动销门店':dq(0,0,'0-0000-0000-0000-0',0,0),
 '有效激活扫码':dq(0,0,'0-0000-0000-0000-0',0,0),
 '工单解决率（月）':dq(0,0,'0-0000-0000-0000-0',0,0)
};

export const actionLinks = {
 '新开五品&铺码门店':dq(0,0,'0-0000-0000-0000-0',0,0),
 '有效新开':dq(0,0,'0-0000-0000-0000-0',0,0),
 '新增扫码动销门店':dq(0,0,'0-0000-0000-0000-0',0,0),
 '有效激活扫码':dq(0,0,'0-0000-0000-0000-0',0,0),
 '工单解决率（月）':dq(0,0,'0-0000-0000-0000-0',0,0)
};
