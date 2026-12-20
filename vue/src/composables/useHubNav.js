import { ref } from 'vue';

// 作战台子页签共享状态（模块级单例，与 usePeopleMap 同模式）：
// Hub 组件内部的子页签切换写入这里，App.vue 顶部面包屑读取，驱动「数据中心 / 模块 / 主页签 / 子页签」四级路径。
// 子页签无独立路由（纯 v-show 显隐），故其当前态需要跨组件共享；主页签由 route.params.section 推导，不在此维护。
export const processSub = ref('detail');
export const perfSub = ref('breakdown');
// 荣誉激励：子页签选中态按主页签分别记忆（与原生 honorSub 对象同构），pane 常驻，切回主页签保留各自区域看板选择；
// star（销售星标）无 sub 不设键，honorSub['star'] 为 undefined，HonorHubView 条件化跳过 pc-shell
export const honorSub = ref({ adopen: 'rank', peak: 'east', bigday: 'east', peakval: 'east', summer: 'east' });
// 二级子页签选中态（2026-12-07 起，当前仅 peak「东部大区版」下 周/月/季 使用）：按主页签记忆，缺省回退组内第一项
export const honorSub2 = ref({ peak: 'week' });
// 客开作业：子页签选中态按主页签分别记忆（与原生 custSub 对象同构），key=主页签 id、value=组 id
// commission 主页签已拆为「资源中心」（data-resource.js）、star 主页签已迁入荣誉激励（data-honor.js），客开仅余 develop/fence 两主页签
export const custSub = ref({ develop: 'newflow', fence: 'diagnose' });
// 运营协同：子页签选中态按主页签分别记忆（与原生 opsSub 对象同构）——scan 存看板序号（字符串）、product 存子页 id；
// resource 无子页签不设键，opsSub[section] 为 undefined 时各视图走默认值
export const opsSub = ref({ scan: '0', product: 'product' });

// 主页签：[显示名, 路由 hash]；子页签：key -> 显示名（与原生 index.html 的 PROCESS_MAIN/PROCESS_SUB、PF_MAIN/PF_SUB 逐字同构）
export const PROCESS_MAIN = {
  data: ['总览', '/process'],
  detail: ['指标数据', '/process/detail'],
  metrics: ['指标口径', '/process/metrics']
};
export const PROCESS_SUB = { detail: '明细查询', action: '做工名单', visit: '拜访分析' };

export const PF_MAIN = {
  board: ['绩效总览', '/performance'],
  databoard: ['数据看板', '/performance/databoard'],
  policy: ['政策与规则', '/performance/policy']
};
export const PF_SUB = { breakdown: '绩效拆解', archive: '政策档案', adpolicy: '广告政策', guideqa: '标签解读与问答' };
