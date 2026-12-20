import { createRouter, createWebHashHistory } from 'vue-router';
import { authClient } from '@shared/auth-client.js';
import HomeView from '../views/HomeView.vue';
import ModuleView from '../views/ModuleView.vue';
import ProcessHubView from '../views/ProcessHubView.vue';
import PerformanceHubView from '../views/PerformanceHubView.vue';
import HonorHubView from '../views/HonorHubView.vue';
import CustomerHubView from '../views/CustomerHubView.vue';
import OpsHubView from '../views/OpsHubView.vue';
import DashboardHubView from '../views/DashboardHubView.vue';
import ComplianceHubView from '../views/ComplianceHubView.vue';
import AllView from '../views/AllView.vue';
import TopicView from '../views/TopicView.vue';

// 与原生版 hash 路由 100% 对齐：
// #/home  #/all  #/process  #/process/(data|detail|metrics)
// #/process/actions 旧链重定向到 #/process/detail（做工名单已并入指标数据页）
// #/performance  #/performance/(board|databoard|policy)
// #/performance/kpi、#/performance/performance-risk 旧专题链重定向到 #/performance
// #/honor  #/honor/(adopen|peak|bigday|peakval|summer|star)；旧 #/actions 及其子路径统一重定向到 #/honor（做工明细模块已替换为荣誉激励）
// #/ops 与 #/ops/(scan|product|resource)（运营协同三主页签 Hub）；旧 #/standards、#/resource、#/customer/commission、#/ops/marketing、#/ops/city 统一重定向不 404
// #/<模块>/<专题>（含 #/process/open|visit|tickets）
// 未知 hash 兜底：未知模块→/home；模块存在但专题不存在→/#/<模块>；/#/diagnose→/#/dashboard
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/home' },
    { name: 'home', path: '/home', component: HomeView },
    { name: 'all', path: '/all', component: AllView },
    { path: '/diagnose', redirect: '/dashboard' },
    { name: 'process', path: '/process', component: ProcessHubView },
    { path: '/process/actions', redirect: '/process/detail' },
    { name: 'processSection', path: '/process/:section(data|detail|metrics)', component: ProcessHubView },
    { name: 'performance', path: '/performance', component: PerformanceHubView },
    { path: '/performance/kpi', redirect: '/performance' },
    { path: '/performance/performance-risk', redirect: '/performance' },
    { name: 'performanceSection', path: '/performance/:section(board|databoard|policy)', component: PerformanceHubView },
    // 绩效未知子路径统一收敛回绩效首页，避免被下方通用 /:mod/:topic 路由吞掉
    { path: '/performance/:pathMatch(.*)*', redirect: '/performance' },
    { name: 'honor', path: '/honor', component: HonorHubView },
    { name: 'honorSection', path: '/honor/:section(adopen|peak|bigday|peakval|summer|star)', component: HonorHubView },
    // 荣誉激励未知子路径统一收敛回荣誉激励首页
    { path: '/honor/:pathMatch(.*)*', redirect: '/honor' },
    // 旧「做工明细」模块路由全部重定向到荣誉激励
    { path: '/actions', redirect: '/honor' },
    { path: '/actions/:pathMatch(.*)*', redirect: '/honor' },
    { name: 'customer', path: '/customer', component: CustomerHubView },
    { name: 'customerSection', path: '/customer/:section(develop|fence)', component: CustomerHubView },
    // 佣金政策资源已随资源中心整体并入运营协同「资源&佣金」主页签，旧链 #/customer/commission 及其子路径统一重定向不 404
    { path: '/customer/commission', redirect: '/ops/resource' },
    { path: '/customer/commission/:pathMatch(.*)*', redirect: '/ops/resource' },
    // 销售星标主页签已迁入荣誉激励（第 4 主页签），旧链 #/customer/star 及其子路径统一重定向不 404
    { path: '/customer/star', redirect: '/honor/star' },
    { path: '/customer/star/:pathMatch(.*)*', redirect: '/honor/star' },
    // 客开作业未知子路径统一收敛回客开作业首页
    { path: '/customer/:pathMatch(.*)*', redirect: '/customer' },
    // 资源中心已整体并入运营协同「资源&佣金」主页签，旧链 #/resource 及其任意子路径统一重定向不 404
    { path: '/resource', redirect: '/ops/resource' },
    { path: '/resource/:pathMatch(.*)*', redirect: '/ops/resource' },
    // 运营协同三主页签 Hub：扫码 / 资源&佣金 / 产品（scan 为根路由默认页签；旧 marketing/city 由下方兜底重定向回 /ops）
    { name: 'ops', path: '/ops', component: OpsHubView },
    { name: 'opsSection', path: '/ops/:section(scan|product|resource)', component: OpsHubView },
    // 运营协同未知子路径统一收敛回运营协同首页
    { path: '/ops/:pathMatch(.*)*', redirect: '/ops' },
    // 旧「口径资料」模块路由全部重定向到运营协同
    { path: '/standards', redirect: '/ops' },
    { path: '/standards/:pathMatch(.*)*', redirect: '/ops' },
    // 经营数据作战台：三主页签（日报 / 冲锋日 / 新开看板），页内内嵌风神看板（daily 为根路由默认页签）
    { name: 'dashboard', path: '/dashboard', component: DashboardHubView },
    { name: 'dashboardSection', path: '/dashboard/:section(daily|charge|newstore)', component: DashboardHubView },
    // 旧经营数据 hash（overview/stores/store 等）与未知子路径统一收敛回经营数据首页，不 404
    { path: '/dashboard/:pathMatch(.*)*', redirect: '/dashboard' },
    // 合规预警作战台：单看板页内内嵌（无主页签），任意未知子路径统一收敛回模块首页
    { name: 'compliance', path: '/compliance', component: ComplianceHubView },
    { path: '/compliance/:pathMatch(.*)*', redirect: '/compliance' },
    { name: 'topic', path: '/:mod/:topic', component: TopicView },
    { name: 'module', path: '/:mod', component: ModuleView },
    { path: '/:pathMatch(.*)*', redirect: '/home' }
  ],
  // 与原生 route() 语义 1:1：作战台页签互切（process / performance / honor 各自主页与分区页）不滚动，
  // scrollY 原位保持由各 HubView 的 watch(keepY + nextTick 恢复) 接管；其余任何导航
  // （含浏览器前进/后退、hash pop）一律 instant 回顶——不恢复 savedPosition，避免历史滚动位置污染当前流程。
  // behavior:'instant' 显式覆盖全局 html{scroll-behavior:smooth}，防止平滑滚动在部分环境不执行
  scrollBehavior(to, from) {
    const isProcess = r => r.name === 'process' || r.name === 'processSection';
    const isPerformance = r => r.name === 'performance' || r.name === 'performanceSection';
    const isHonor = r => r.name === 'honor' || r.name === 'honorSection';
    const isCustomer = r => r.name === 'customer' || r.name === 'customerSection';
    const isDashboard = r => r.name === 'dashboard' || r.name === 'dashboardSection';
    const isOps = r => r.name === 'ops' || r.name === 'opsSection';
    if ((isProcess(to) && isProcess(from)) || (isPerformance(to) && isPerformance(from)) || (isHonor(to) && isHonor(from)) || (isCustomer(to) && isCustomer(from)) || (isDashboard(to) && isDashboard(from)) || (isOps(to) && isOps(from))) return false;
    return { top: 0, behavior: 'instant' };
  }
});

// 硬门槛兜底：App 理论上只在 bootstrap 成功后挂载，此处再拦一道——
// 若登录态丢失（如多标签页登出），直接整页刷新回到登录闸门，避免渲染空数据页面
router.beforeEach(() => {
  if (!authClient.user) {
    window.location.reload();
    return false;
  }
  return true;
});

export default router;
