

import { SHOT_DIR } from './data-process.js';

const LARK_WIKI = id => `https://example.invalid/unconfigured`;
const LARK_DOC = id => `https://example.invalid/unconfigured`;
const LARK_SHEET = id => `https://example.invalid/unconfigured`;
const MEETING = id => `https://example.invalid/unconfigured`;
const MINUTES = id => `https://example.invalid/unconfigured`;
const FILE = id => `https://example.invalid/unconfigured`;

export const PERF_FAQ_WIKI = { label: '26年绩效考核常见问题-【大区】', url: 'https://example.invalid/unconfigured' };
export const PERF_TRAIN_VIDEO = { label: '日常业绩差异查询及广告新开全流程', url: MEETING('1m42a1q8x84wh?src_type=3') };

export const perfHero = {
  eyebrow: 'PERFORMANCE',
  title: '绩效管理数据中心',
  desc: '对齐考核目标、绩效结果与专项激励，不自行重算。官方看板页内内嵌可直接操作，政策、拆解与申诉资料与飞书图书馆同步。',
  actions: [
    { label: '考核常见问题', url: PERF_FAQ_WIKI.url, icon: 'book', primary: true },
    { label: '绩效申诉流程', url: LARK_DOC('unconfigured'), icon: 'external', primary: false },
    { label: '差异查询培训', url: PERF_TRAIN_VIDEO.url, icon: 'target', primary: false }
  ]
};

export const PERF_MAIN_BOARD = {
  name: '「New」生活服务-销售绩效看板-大区',
  kind: '风神看板',
  owner: 'liukexin.julie',
  update: '以源页面刷新时间为准',
  note: '三区销售绩效官方看板 · 页内内嵌可直接操作，权限与刷新沿用源平台',
  url: 'https://example.invalid/unconfigured',
  embedUrl: 'https://example.invalid/unconfigured'
};

export const PERF_BOARD_GUIDE = { label: '看板说明', url: PERF_MAIN_BOARD.url, kind: '说明' };

export const PERF_DATA_BOARD = {
  name: '全能激励赛看板',
  kind: '风神看板',
  update: '以源页面刷新时间为准',
  note: '覆盖杭州、金华、绍兴 7 个区域的激励赛排名、小组档位分布与奖金计提，帧内可切换区域子看板；权限与刷新沿用源平台',
  url: 'https://example.invalid/unconfigured',
  embedUrl: 'https://example.invalid/unconfigured'
};

export const perfAuxLinks = [
  { kind: '风神看板', name: '销售绩效 · 考核指标', update: '考核周期 · 单月结果',
    url: 'https://example.invalid/unconfigured',
    note: '真实考核周期汇总与单月结果，核对绩效时确认当期口径与更新日期。' },
  { kind: '风神页签', name: '工单（绩效/攻防）', update: '线下扫码/膨胀券/人有我无/价格',
    url: 'https://example.invalid/unconfigured',
    note: '按城市群、CM、BDM、BD查看各类工单及解决率，识别影响绩效的过程问题。' }
];

export const perfBoardTraining = [
  { label: '绩效看板使用培训', url: MINUTES('unconfigured'), kind: '妙记' },
  { label: '广告新开全流程及日常业绩差异查询培训', url: PERF_TRAIN_VIDEO.url, kind: '会议录屏' }
];

export const perfLabelGuide = {
  store: {
    title: '绩效单计标签',
    lead: '门店单双计标签：新开门店当月或次月为单计（符合t+29周期内），平台老店看月初标签',
    groups: [
      { sub: '平台新开门店', items: ['满足T+29日上品，且满足先建立店销关系后上品的关系，则新开当月/次月全月均定为单计'] },
      { sub: '平台存量门店 · 单计门店', items: ['月初第一天门店户所属总户未挂接线上KA/自助CSM，全月算单计（月中总户被线上团队认领，门店业绩依然计入单计GMV）'] },
      { sub: '平台存量门店 · 双计门店', items: ['月初第一天门店户所属总户已挂接线上KA/自助CSM，全月算双计（月中总户被线上团队解绑，门店业绩依然计入双计GMV）'] }
    ],
    priorities: [
      { level: 1, cond: "由使用方配置", result: "由使用方配置" },
      { level: 2, cond: "由使用方配置", result: "由使用方配置" },
      { level: 3, cond: "由使用方配置", result: "由使用方配置" },
      { level: 4, cond: "由使用方配置", result: "由使用方配置" }
    ],
    source: '数据源：poi_account_performance_label'
  },
  okr: {
    title: "由使用方配置",
    items: ["由使用方配置"],
    quote: "由使用方配置"
  }
};

export const perfPolicyPinned = [
  { label: PERF_FAQ_WIKI.label, url: PERF_FAQ_WIKI.url, type: '考核制度', shot: SHOT_DIR + 'pf-pinned-faq.jpg' },
  { label: '培训视频：' + PERF_TRAIN_VIDEO.label, url: PERF_TRAIN_VIDEO.url, type: '宣贯材料', shot: SHOT_DIR + 'pf-pinned-video.jpg' }
];

export const perfPolicyMonths = [
  { month: '11月', open: true, groups: [
    { type: '考核制度', items: [
      { label: '【生活服务】直营大区小组负责人考核制度V1.0', url: LARK_DOC('unconfigured') },
      { label: '【生活服务】直营大区大组负责人考核制度V1.0', url: LARK_DOC('unconfigured') }
    ]},
    { type: '计入口径', items: [
      { label: '大区考核-11月业绩计入口径补充说明', url: LARK_DOC('unconfigured') }
    ]},
    { type: '全能激励赛', items: [
      { label: '【生活服务】2026年11月大区全能激励赛', url: 'https://example.invalid/unconfigured' },
      { label: '【生活服务】2026年11月大区-实习生全能激励赛', url: LARK_DOC('unconfigured') }
    ]},
    { type: '宣贯材料', items: [
      { label: '直播回放链接', url: MEETING('1miysgm3mu2vz?src_type=3') },
      { label: '生服2026年11月绩效迭代&实习生全能激励赛迭代宣贯.pptx', url: FILE('unconfigured') },
      { label: '2026年11月大区-考核&实习生激励赛Q&A', url: LARK_SHEET('unconfigured') }
    ]}
  ]},
  { month: '10月', open: false, groups: [
    { type: '考核制度', items: [
      { label: '【生活服务】直营大区员工考核制度V1.0', url: LARK_DOC('unconfigured') }
    ]},
    { type: '计入口径', items: [
      { label: '大区考核-10月业绩计入口径补充说明', url: LARK_DOC('unconfigured') }
    ]},
    { type: '全能激励赛', items: [
      { label: '【生活服务】2026年10月大区全能激励赛', url: LARK_DOC('unconfigured') }
    ]},
    { type: 'QA', items: [
      { label: '2026年9月大区考核&激励赛Q&A', url: 'https://example.invalid/unconfigured' }
    ]}
  ], notes: [
    "由使用方配置",
    "由使用方配置",
    "由使用方配置"
  ]},
  { month: '9月', open: false, groups: [
    { type: '考核制度', items: [
      { label: '【生活服务】直营大区小组负责人考核制度V1.0', url: 'https://example.invalid/unconfigured' },
      { label: '【生活服务】直营大区员工考核制度V1.0', url: 'https://example.invalid/unconfigured' }
    ]},
    { type: '计入口径', items: [
      { label: '大区考核-9月业绩计入口径补充说明', url: LARK_DOC('unconfigured') }
    ]},
    { type: '全能激励赛', items: [
      { label: '【生活服务】2026年9月大区全能激励赛—非北上城市', url: LARK_DOC('unconfigured') }
    ]},
    { type: '宣贯材料', items: [
      { label: '生服2026年9月大区考核&激励赛迭代宣贯.pptx', url: FILE('unconfigured') }
    ]}
  ]},
  { month: '8月', open: false, groups: [
    { type: '考核制度', items: [
      { label: '【生活服务】直营大区员工考核制度V1.0', url: LARK_DOC('unconfigured') }
    ]},
    { type: '计入口径', items: [
      { label: '大区考核-8月业绩计入口径补充说明（注销重开、是否计入业绩仔细阅读）', url: LARK_DOC('unconfigured') }
    ]},
    { type: '全能激励赛', items: [
      { label: '【生活服务】2026年8月大区全能激励赛', url: 'https://example.invalid/unconfigured' }
    ]}
  ]},
  { month: '7月', open: false, groups: [
    { type: '考核制度', items: [
      { label: '【生活服务】直营大区员工考核制度V1.0', url: 'https://example.invalid/unconfigured' }
    ]},
    { type: '计入口径', items: [
      { label: '大区考核-7月业绩计入口径补充说明', url: 'https://example.invalid/unconfigured' }
    ]},
    { type: '全能激励赛', items: [
      { label: '【生活服务】2026年7月大区全能激励赛', url: LARK_DOC('unconfigured') }
    ]},
    { type: '宣贯材料', items: [
      { label: '7月大区绩效考核及全能激励赛迭代宣贯', url: MEETING('1m5la0o1jbizn?src_type=3&srm=4') }
    ]},
    { type: 'QA', items: [
      { label: '2026年7月大区考核&激励赛QA', url: 'https://example.invalid/unconfigured' }
    ]}
  ]},
  { month: '6月', open: false, groups: [
    { type: '考核制度', items: [
      { label: '【生活服务】直营大区员工考核制度V1.0', url: LARK_DOC('unconfigured') }
    ]},
    { type: '宣贯材料', items: [
      { label: '【生活服务】2026年6月大区激励赛宣贯', url: MEETING('1m3c317ambemw?src_type=3&srm=4') }
    ]},
    { type: 'QA', items: [
      { label: '2026年6月大区全能激励赛QA', url: LARK_DOC('unconfigured') }
    ]}
  ]},
  { month: '5月', open: false, groups: [
    { type: '考核制度', items: [
      { label: '【生活服务】直营大区员工考核制度V1.0', url: LARK_DOC('unconfigured') }
    ]},
    { type: '计入口径', items: [
      { label: '大区考核-5月业绩计入口径补充说明（已停用）', url: LARK_DOC('unconfigured'), deprecated: true }
    ]},
    { type: '全能激励赛', items: [
      { label: '【生活服务】2026年5月大区激励赛（已停用）', url: LARK_DOC('unconfigured'), deprecated: true }
    ]},
    { type: '宣贯材料', items: [
      { label: '大区5月激励赛解读', url: MINUTES('unconfigured') }
    ]},
    { type: 'QA', items: [
      { label: '2026年5月大区激励赛 Q&A', url: LARK_DOC('unconfigured') }
    ]}
  ]},
  { month: '4月', open: false, groups: [
    { type: '考核制度', items: [
      { label: '【生活服务】直营大区员工考核制度V1.0', url: LARK_DOC('unconfigured') }
    ]},
    { type: '计入口径', items: [
      { label: '大区考核-4月业绩计入口径补充说明（已停用）', url: LARK_DOC('unconfigured'), deprecated: true }
    ]},
    { type: '宣贯材料', items: [
      { label: '东区绩效培训', url: MINUTES('unconfigured') }
    ]}
  ]},
  { month: '3月', open: false, groups: [
    { type: '考核制度', items: [
      { label: '【中区】2026年3月管理打分方案', url: LARK_DOC('unconfigured') }
    ]}
  ]},
  { month: '2月', open: false, groups: [
    { type: '考核制度', items: [
      { label: '【中区】2026年2月管理打分方案', url: LARK_DOC('unconfigured') }
    ]}
  ]},
  { month: '1月', open: false, groups: [
    { type: '宣贯材料', items: [
      { label: '商圈必修 | 《全能激励赛政策宣贯》+《广告报备及激励常见问题》', url: MEETING('1loqywlpo1kuu?src_type=3') }
    ]},
    { type: '考核制度', items: [
      { label: '「已废弃」新开广告-系统能力', url: 'https://example.invalid/unconfigured', deprecated: true },
      { label: '【中区】2026年1月管理打分方案 （非游玩）', url: 'https://example.invalid/unconfigured' }
    ]},
    { type: '全能激励赛', items: [
      { label: '【生活服务】2026年1月大区非游玩全能激励赛（已停用）', url: LARK_DOC('unconfigured'), deprecated: true },
      { label: '【生活服务】2026年1月大区广告激励赛（已停用）', url: 'https://example.invalid/unconfigured', deprecated: true }
    ]}
  ]}
];

export const perfQA = {
  rule: {
    title: "由使用方配置",
    points: [
      "由使用方配置",
      "由使用方配置",
      "由使用方配置"
    ]
  },
  cases: [
    { q: '问题1：小王4.10新开门店并上架团购，后续被共管户误拉走原有POI-A，同地址又新建了POI-B', answers: [
      { text: "由使用方配置", dead: false },
      { text: "由使用方配置", dead: true }
    ]},
    { q: '问题2：商家一开始认领错了门店，错误门店从没上过团购，已经注销；隔天重新注册正确新门店并上团，这个正确门店算新开吗？', answers: [
      { text: "由使用方配置", dead: false }
    ]},
    { q: '问题3：旧抖音来客账号已注销，舍弃旧POI-A，重新做全新POI-B上团，算新开吗？', answers: [
      { text: "由使用方配置", dead: false },
      { text: "由使用方配置", dead: true },
      { text: "由使用方配置", dead: true }
    ]}
  ]
};

export const perfBreakdown = {
  title: '绩效拆解',
  desc: '任务拆解下发系统的培训、录屏与目标规范。',
  items: [
    { label: '任务拆解下发系统培训', url: 'https://example.invalid/unconfigured', kind: '培训文档', shot: SHOT_DIR + 'pf-breakdown-train.jpg' },
    { label: '任务拆解下发系统操作培训', url: MINUTES('unconfigured?from=from_copylink'), kind: '录屏', shot: SHOT_DIR + 'pf-breakdown-screen.jpg' },
    { label: '生活服务-目标下发&调整规范', url: LARK_DOC('unconfigured'), kind: '目标规范', shot: SHOT_DIR + 'pf-breakdown-target.jpg' }
  ]
};

export const perfAdPolicy = {
  title: '广告课程',
  desc: '广告专项资源合集与培训课程，同步自飞书《图书馆持续更新中～》第 3 节「广告政策」。',
  items: [
    { label: '东部大区广告专项资源合集（持续更新中）', url: LARK_DOC('unconfigured'), kind: '资源合集', shot: SHOT_DIR + 'pf-ad-collection.jpg' },
    { label: '「东区广告培训」01课- 广告基础入门', url: 'https://example.invalid/unconfigured', kind: '课程文档', shot: SHOT_DIR + 'pf-ad-course.jpg' },
    { label: '01期|广告基础入门.', url: 'https://example.invalid/unconfigured', kind: '课程录屏', shot: SHOT_DIR + 'pf-ad-video.jpg' },
    { label: '智能纪要：【全员必修】本地推专项-01期|广告基础入门 2026年11月5日', url: LARK_DOC('unconfigured'), kind: '智能纪要', shot: SHOT_DIR + 'pf-ad-minutes.jpg' }
  ]
};

export const PERF_AI_LINK = { label: '绩效政策、取数路径等问题，咨询 AI 助手小云', url: 'https://example.invalid/unconfigured' };
