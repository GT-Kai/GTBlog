/** 只需修改这里，即可更新网站的主要个人信息。 */
export const siteConfig = {
  name: 'GT',
  englishName: 'Freakai',
  author: '怪胎',
  role: '西湖大学工学院智能信息专业博士生',
  headline: '拆解复杂，\n构建清晰。',
  intro: '在西湖大学做计算蛋白组学，也记录工程实践、阅读笔记与长期思考。把复杂问题拆开验证，再将真正有用的部分重新连接。',
  description: 'GT 的个人博客：计算蛋白组学、质谱分析与工程实践。',
  email: 'lichangkai@westlake.edu.cn', // 例如 hello@yourdomain.com；留空则不显示邮箱按钮
  github: 'https://github.com/GT-Kai', // 例如 https://github.com/yourname；留空则不显示 GitHub 链接
  location: '杭州 · 西湖大学',
  startYear: 2026,
  portrait: '/images/portrait.jpg',
  portraitAlt: '午后自然光照在陶罐与一枝枯叶上，安静的工作室一隅',
  portraitCaption: '工作室一隅 · 光与留白',
};

export const projects = [
  {
    number: '01',
    category: '独立项目',
    status: '进行中',
    stack: ['质谱', 'mzML', '本地优先'],
    name: 'MSWeave',
    description: '一个本地优先、证据优先的质谱分析工作台：把化合物、候选前体、碎片峰与注释之间的链路摊开，让结论可以回到原始峰。',
    accent: 'sage',
    link: '/writing/msweave-mass-spectrometry-workbench/',
    linkLabel: '读设计取舍',
  },
  {
    number: '02',
    category: '博士研究',
    status: '进行中',
    stack: ['计算蛋白组学', '数据分析', '可复现'],
    name: '计算蛋白组学',
    description: '用计算方法理解蛋白质组：从质谱数据出发，让分析流程可复现、结果可解释。',
    accent: 'sage',
    link: '/about/',
    linkLabel: '了解方向',
  },
  {
    number: '03',
    category: '持续生长',
    status: '持续更新',
    stack: ['写作', '链接', '复盘'],
    name: '数字花园',
    description: '把分散的知识、实验与复盘，连接成一个可持续迭代的个人知识系统。',
    accent: 'sand',
    link: '/writing/',
    linkLabel: '探索文章',
  },
  {
    number: '04',
    category: '长期维护',
    status: '持续更新',
    stack: ['Astro', 'Markdown', 'RSS'],
    name: 'GT Blog',
    description: '这个站点本身：一个快速、可以长期维护的写作与归档空间。',
    accent: 'sand',
    link: '/about/',
    linkLabel: '关于本站',
  },
];

export const capabilities = [
  {
    title: '科研实践',
    description: '围绕计算蛋白组学阅读、复现与记录，让分析流程可复现、结果可解释。',
  },
  {
    title: '知识管理',
    description: '用数字花园组织输入与复盘，让笔记不只是收藏，而是能被再次使用的判断。',
  },
  {
    title: '写作表达',
    description: '以克制、清晰的中文写作，记录问题、证据与认知变化，不追逐热闹。',
  },
  {
    title: '工程实现',
    description: '从想法到可用的东西，关注实现的质量与边界，也享受把复杂问题拆开的过程。',
  },
];

/** 个人经历与教育背景。 */
export const journey = [
  {
    period: '2026 — 至今',
    title: '智能信息 · 博士研究生',
    place: '西湖大学 工学院',
    description: '从生物医学工程转入智能信息方向，围绕计算蛋白组学展开学习与研究。',
  },
  {
    period: '2026 — 至今',
    title: '公开写作与构建',
    place: 'GT Blog',
    description: '开始把技术实践、阅读笔记与长期思考整理成公开文字，并持续迭代这个站点。',
  },
  {
    period: '本科',
    title: '生物医学工程',
    place: '西安电子科技大学',
    description: '在电子、信息与生命科学的交叉处接受工程训练，逐渐学会把复杂问题拆开理解。',
  },
  {
    period: '更早',
    title: '在技术与阅读之间',
    place: '学习与积累',
    description: '在工程实践与阅读中逐渐形成问题意识：先理解本质，再选择工具。',
  },
];