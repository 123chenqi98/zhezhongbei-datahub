

import { SHOT_DIR } from './data-process.js';

const LARK_WIKI = id => `https://example.invalid/unconfigured`;
const LARK_DOC = id => `https://example.invalid/unconfigured`;
const LARK_SHEET = id => `https://example.invalid/unconfigured`;

export const CUSTOMER_LIBRARY = { label: '图书馆 · 持续更新中', url: LARK_DOC('unconfigured') };

export const customerHero = {
  eyebrow: 'CUSTOMER OPERATIONS',
  title: '客开作业数据中心',
  desc: '客开流程与加白特批、围栏管理的官方文档与作业入口，按章节分组、新标签直达，资料与飞书图书馆同步。'
};

export const customerHeroActions = [
  { label: 'POI新开查询', url: 'https://example.invalid/unconfigured', icon: 'external', primary: true }
];

export const customerTabs = [
  {
    id: 'develop', name: '客开相关',
    groups: [
      {
        id: 'newflow', name: '新开流程',
        links: [
          { kind: '飞书文档', name: '26客开系统+绩效数据迭代介绍-大区', url: 'https://example.invalid/unconfigured', note: '产品使用指南' },
          { kind: '飞书文档', name: '广告新开全流程（生服通用版）', url: 'https://example.invalid/unconfigured', note: '广告新开流程' },
          { kind: '培训视频', name: '日常业绩差异查询及广告新开全流程', url: 'https://example.invalid/unconfigured', note: '培训视频，广告新开培训约 22:30 开始' },
          { kind: '飞书文档', name: '【操作手册】小云新开推荐+新开提案介绍', url: 'https://example.invalid/unconfigured', note: '小云新开推荐 & 提案' },
          { kind: '平台入口', name: '新开分析（管理者CRM新开专项分析）', url: 'https://example.invalid/unconfigured', note: '管理者 CRM 新开专项分析' },
          { kind: '飞书文档', name: '【持续更新中】CRM问题解法点这里', url: LARK_DOC('unconfigured'), note: '异常问题答疑' }
        ]
      },
      {
        id: 'special', name: '加白 / 特殊流程',
        links: [
          { kind: '飞书表格', name: '【电销（非自助团队）客销关系释放】登记表', url: LARK_SHEET('unconfigured'), note: '客销归属电销·已入驻商家，T+1 释放公海' },
          { kind: '飞书文档', name: '客销冲突、释放说明-V1', url: 'https://example.invalid/unconfigured', note: '包含外部人员、工具人挂接' },
          { kind: '平台入口', name: '特殊行业加白流程', url: 'https://example.invalid/unconfigured' },
          { kind: '平台入口', name: '报备流程', url: 'https://example.invalid/unconfigured', note: '报白完成后进行报备' },
          { kind: '飞书文档', name: '特殊行业加白 / 报备材料要求', url: LARK_DOC('unconfigured') },
          { kind: '平台入口', name: '无经有广特殊行业客户认领流程', url: 'https://example.invalid/unconfigured', note: '审批流：BD → BDM → 大区销支 → 销管客开' },
          { kind: '平台入口', name: '社群客户召回流程', url: 'https://example.invalid/unconfigured', note: '客销归属社群，仅可召回自己客开范围内商家' },
          { kind: '飞书文档', name: '社群召回提交材料要求', url: LARK_DOC('unconfigured') },
          { kind: '飞书文档', name: 'POI品牌数据提报流程（通用）', url: LARK_DOC('unconfigured'), note: '单体/连锁无法客开时的品牌数据提报' },
          { kind: '飞书文档', name: '【CRM】品牌信息提报操作手册', url: LARK_DOC('unconfigured') },
          { kind: '飞书文档', name: '【来客】商家修改门店品牌信息操作手册', url: LARK_DOC('unconfigured') }
        ]
      },
      {
        id: 'policy', name: '客开政策',
        links: [
          { kind: '飞书表格', name: '生活服务经营客户开发版图-2026年4月至今', url: LARK_SHEET('unconfigured'), note: '开发版图' },
          { kind: '飞书文档', name: '生活服务-经营商家开发运营管理规范-V3.1', url: 'https://example.invalid/unconfigured', note: '经营客开' },
          { kind: '飞书文档', name: '生活服务-广告商家开发运营管理规范-V3.0', url: 'https://example.invalid/unconfigured', note: '广告客开' },
          { kind: '飞书文档', name: '客户开发流转 Onepage 3.0', url: 'https://example.invalid/unconfigured', note: '客户流转' },
          { kind: '飞书文档', name: '生活服务-客开召回规则-V1.1', url: 'https://example.invalid/unconfigured', note: '召回流程' },
          { kind: '飞书文档', name: 'KA/自助与大区客销挂接联动OA', url: 'https://example.invalid/unconfigured', note: '需要挂接线上同学但不知道找谁时用' }
        ]
      },
      {
        id: 'faq', name: '高频问题',
        links: [
          { kind: '飞书文档', name: '26年客开规则&系统高频问题', url: 'https://example.invalid/unconfigured', note: '客开高频问题先查这里' }
        ]
      }
    ]
  },
  {
    id: 'fence', name: '围栏管理',
    groups: [
      {
        id: 'diagnose', name: '围栏诊断',
        links: [
          { kind: '风神工具', name: '东区格见V2·围栏经营诊断助手', url: 'https://example.invalid/unconfigured', note: '直接访问，诊断每个围栏的经营健康度' },
          { kind: '飞书文档', name: '【东区格见V2·围栏经营诊断助手】使用指南', url: LARK_DOC('unconfigured'), note: '怎么用' }
        ]
      },
      {
        id: 'divide', name: '围栏划分原则', tip: '围栏与存量户已落位、不可擅自修改，仅 BDM 可添加新人至子围栏；完整规则见源文档',
        links: [
          { kind: '平台入口', name: '宁波围栏地图', url: 'https://example.invalid/unconfigured' },
          { kind: '平台入口', name: '杭州围栏地图', url: 'https://example.invalid/unconfigured' },
          { kind: '平台入口', name: '绍兴围栏地图', url: 'https://example.invalid/unconfigured' },
          { kind: '平台入口', name: '金华围栏地图', url: 'https://example.invalid/unconfigured' }
        ]
      },
      {
        id: 'transfer', name: '存户流转原则', tip: '每月仅 1 号批量流转，25 号后不支持任何划户；完整规范见源文档',
        links: [
          { kind: '风神工具', name: '门店围栏查询', url: 'https://example.invalid/unconfigured', note: '查门店对应围栏 BD' },
          { kind: '飞书文档', name: '【操作手册】BDM批量发起客户分配申请审批流程', url: LARK_DOC('unconfigured'), note: '划户流程操作手册' },
          { kind: '平台入口', name: 'CRM划户入口', url: 'https://example.invalid/unconfigured', note: '批量划转在 CRM-我的门店-导入文件' }
        ]
      },
      {
        id: 'lead', name: '线索分配',
        links: [
          { kind: '飞书文档', name: '客户分配能力说明', url: 'https://example.invalid/unconfigured' }
        ]
      },
      {
        id: 'split', name: '围栏拆分',
        links: [
          { kind: '飞书文档', name: '围栏操作手册', url: LARK_DOC('unconfigured') }
        ]
      }
    ]
  }
];

customerTabs.forEach(tab => tab.groups.forEach(g => g.links.forEach((x, i) => {
  if (!x.shot) x.shot = `${SHOT_DIR}cust-${tab.id}-${g.id}-${i + 1}.jpg`;
})));

export const CUSTOMER_MAIN = Object.fromEntries(customerTabs.map(t => [t.id, t.name]));
