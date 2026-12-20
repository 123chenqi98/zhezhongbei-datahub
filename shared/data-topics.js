

export const topics = [
  {id:'open',mod:'process',title:'新开监控',desc:'跟踪新开表现、新开人效与转化漏斗，找到过程短板。',
   resources:['过程指标实时看板','新开监控','新开转化 · CM/BD看板','BDM/BD 新开排名','新开门店扫码漏斗明细'],
   steps:["由使用方配置","由使用方配置","由使用方配置","由使用方配置"]},
  {id:'visit',mod:'process',title:'拜访管理',desc:'查看拜访执行、拜访明细与人员差异，掌握基础动作是否到位。',
   resources:['拜访表现','拜访表现明细'],
   steps:["由使用方配置","由使用方配置","由使用方配置","由使用方配置"]},
  {id:'tickets',mod:'process',title:'工单管理',desc:'跟踪线下扫码、膨胀券、人有我无、价格等工单处理情况。',
   resources:['工单（绩效/攻防）','工单跟进（按角色）'],
   steps:["由使用方配置","由使用方配置","由使用方配置","由使用方配置"]},
  {id:'kpi',mod:'performance',title:'销售绩效',desc:'以官方绩效与考核看板为准，查看结果、风险与考核进度。',
   resources:['「New」销售绩效看板 · 大区','销售绩效 · 考核指标'],
   steps:["由使用方配置","由使用方配置","由使用方配置","由使用方配置"]},
  {id:'performance-risk',mod:'performance',title:'绩效风险与攻防',desc:'查看影响绩效结果的工单、过程问题和攻防事项。',
   resources:['工单（绩效/攻防）'],
   steps:["由使用方配置","由使用方配置","由使用方配置","由使用方配置"]}
];

export const topicById = Object.fromEntries(topics.map(t => [`${t.mod}/${t.id}`, t]));

export const relatedTopics = {
 'process/visit':['process/open'],
 'performance/kpi':['process/open'],
 'performance/performance-risk':['process/tickets']
};
