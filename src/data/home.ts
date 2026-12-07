export type AboutLang = 'en' | 'zh-CN' | 'zh-HK';

export interface TrilingualText {
  en: string;
  'zh-CN': string;
  'zh-HK': string;
}

export type ProjectPreviewKind =
  | 'bimgo'
  | 'image-host'
  | 'markpage'
  | 'edumail'
  | 'ra2web';

export interface HomeProject {
  id: string;
  name: TrilingualText;
  category: TrilingualText;
  subtitle: TrilingualText;
  description: TrilingualText;
  url: string;
  domain: string;
  preview: ProjectPreviewKind;
}

export interface HomeExperience {
  id: string;
  company: TrilingualText;
  role: TrilingualText;
  period: TrilingualText;
  summary: TrilingualText;
  url: string;
}

export interface FocusArea {
  area: TrilingualText;
  topics: TrilingualText;
}

export type ConnectLinkId =
  | 'personal'
  | 'lab'
  | 'github'
  | 'issues'
  | 'x'
  | 'telegram'
  | 'rss';

export interface ConnectLink {
  id: ConnectLinkId;
  label: TrilingualText;
  href: string;
  hrefByLang?: Partial<Record<AboutLang, string>>;
  external: boolean;
}

export const HOME_META = {
  title: {
    en: 'About Xiang Jianfeng (Xiangmashi) · NIPAO Blog',
    'zh-CN': '关于 项剑锋（项码士）· NIPAO 博客',
    'zh-HK': '關於 項劍鋒（項碼士）· NIPAO 網誌',
  } as TrilingualText,
  description: {
    en: 'Personal profile of Xiang Jianfeng (Xiangmashi) and NIPAO Lab—a full-stack developer and tech lead in Shanghai / Hong Kong with 15+ years of experience building global SaaS products, independent web tools, and AI engineering workflows.',
    'zh-CN':
      '项剑锋（项码士）的个人主页与 NIPAO 灵感实验室——常驻上海 / 香港的 15 年+全栈开发者、技术负责人，专注于出海 SaaS 产品、独立 Web 工具与 AI 工程实践。',
    'zh-HK':
      '項劍鋒（項碼士）的個人主頁與 NIPAO 靈感實驗室——常駐上海 / 香港的 15 年+全棧開發者、技術負責人，專注於出海 SaaS 產品、獨立軟件項目與 AI 工程實踐。',
  } as TrilingualText,
} as const;

export const HOME_IDENTITY = {
  name: {
    en: 'Xiang Jianfeng (Xiangmashi)',
    'zh-CN': '项剑锋（项码士）',
    'zh-HK': '項劍鋒（項碼士）',
  } as TrilingualText,
  greeting: {
    en: "Hi, I'm Xiang Jianfeng (Xiangmashi)",
    'zh-CN': '你好，我是项剑锋（项码士）',
    'zh-HK': '你好，我是項劍鋒（項碼士）',
  } as TrilingualText,
  role: {
    en: 'Full-Stack Developer · Tech Lead · Creator of NIPAO Lab · Shanghai / Hong Kong',
    'zh-CN': '全栈开发者 · 技术负责人 · NIPAO 实验室主理人 · 上海 / 香港',
    'zh-HK': '全棧開發者 · 技術負責人 · NIPAO 實驗室主理人 · 上海 / 香港',
  } as TrilingualText,
  tagline: {
    en: 'Useful tools. Curious discoveries.',
    'zh-CN': '好用的工具，有趣的探索。',
    'zh-HK': '好用的工具，有趣的探索。',
  } as TrilingualText,
  bio: {
    en: [
      "I'm Xiang Jianfeng—also known online as Xiangmashi—a full-stack developer and tech lead based in Shanghai / Hong Kong with 15+ years of engineering experience, and the creator behind the NIPAO idea lab.",
      'I spend my time building global SaaS products and lightweight independent web tools—from BIMGO, an AI-powered online BIM workspace, to minimalist utilities for image hosting, Markdown publishing, and browser-native classics.',
      'This blog is where I write about full-stack architecture, self-hosted infrastructure, and AI-assisted engineering workflows. Every post is powered by GitHub Issues.',
    ],
    'zh-CN': [
      '我是项剑锋，社区里也常叫我项码士——一名深耕全栈与工程化十余年的开发者，目前工作生活于上海 / 香港，担任技术负责人，同时打理 NIPAO 灵感实验室。',
      '工作与业余之间，我持续在出海赛道打磨面向全球用户的 SaaS 产品与轻量独立的 Web 工具——从 AI 驱动的在线 BIM 协作平台 BIMGO，到顺手好用的图床、Markdown 发布工具与浏览器经典小游戏。',
      '这里记录我的全栈架构思考、云原生自托管实践与 AI 编程工作流。所有文章由 GitHub Issues 驱动。',
    ],
    'zh-HK': [
      '我是項劍鋒，社區裏也常叫我項碼士——一名深耕全棧軟件開發與工程化十餘年的開發者，目前工作生活於上海 / 香港，擔任技術負責人，同時打理 NIPAO 靈感實驗室。',
      '工作與業餘之間，我持續在出海賽道打磨面向全球用戶的 SaaS 產品與輕量獨立的 Web 項目——從 AI 驅動的網上 BIM 協作平台 BIMGO，到順手好用的圖片寄存、Markdown 網頁發佈工具與瀏覽器經典小遊戲。',
      '這裏記錄我的全棧系統架構思考、雲端自託管實踐與 AI 編程工作流。所有文章由 GitHub Issues 驅動。',
    ],
  },
  personalUrl: 'https://www.xiangjianfeng.com',
  labUrl: 'https://www.nipao.com/',
  labUrlEn: 'https://www.nipao.com/',
  labUrlZh: 'https://www.nipao.com/zh/',
  labUrlHk: 'https://www.nipao.com/zh-hk/',
  githubUrl: 'https://github.com/jue',
  telegramUrl: 'https://t.me/xiangjianfeng',
  xUrl: 'https://x.com/nipao',
} as const;

export const HOME_PROJECTS: HomeProject[] = [
  {
    id: 'bimgo',
    name: {
      en: 'BIMGO',
      'zh-CN': 'BIMGO',
      'zh-HK': 'BIMGO',
    },
    category: {
      en: 'Global SaaS',
      'zh-CN': 'SaaS 出海',
      'zh-HK': 'SaaS 出海',
    },
    subtitle: {
      en: 'AI-powered online BIM viewer & workspace',
      'zh-CN': 'AI 驱动的 BIM 在线查看与协作平台',
      'zh-HK': 'AI 驅動的網上 BIM 瀏覽與協作平台',
    },
    description: {
      en: 'An online BIM model viewer with integrated AI analysis for global AEC teams—supporting 3D navigation, measurement, markup, and cloud collaboration.',
      'zh-CN':
        '面向全球建筑团队的在线 BIM 模型查看器与 AI 助手，支持三维浏览、测量、标注、云端存储与团队协作。',
      'zh-HK':
        '面向全球建築團隊的網上 BIM 模型瀏覽器與 AI 工程洞察助手，支援三維導覽、測量、標註、雲端儲存與團隊協作。',
    },
    url: 'https://www.bimgo.net',
    domain: 'bimgo.net',
    preview: 'bimgo',
  },
  {
    id: 'img-nipao',
    name: {
      en: 'Image Hosting',
      'zh-CN': '极简图床',
      'zh-HK': '極簡圖床',
    },
    category: {
      en: 'Utility',
      'zh-CN': '实用工具',
      'zh-HK': '實用工具',
    },
    subtitle: {
      en: 'Fast, minimalist image hosting & direct links',
      'zh-CN': '轻量图片托管与直链分享',
      'zh-HK': '輕量圖片寄存與直鏈分享',
    },
    description: {
      en: 'A little home for every picture—fast, lightweight image hosting with instant direct links backed by Cloudflare R2.',
      'zh-CN':
        '给每一张图片一个落脚的地方，基于 Cloudflare R2 的免费轻量图片托管与直链分享服务。',
      'zh-HK':
        '給每一張圖片一個落腳的地方，基於 Cloudflare R2 的免費輕量圖片寄存與直鏈分享服務。',
    },
    url: 'https://img.nipao.com',
    domain: 'img.nipao.com',
    preview: 'image-host',
  },
  {
    id: 'markpage',
    name: {
      en: 'MarkPage',
      'zh-CN': '墨页 MarkPage',
      'zh-HK': '墨頁 MarkPage',
    },
    category: {
      en: 'Utility',
      'zh-CN': '实用工具',
      'zh-HK': '實用工具',
    },
    subtitle: {
      en: 'Turn Markdown into a clean web page',
      'zh-CN': 'Markdown 快速发布独立网页',
      'zh-HK': '把 Markdown 快速發佈為獨立網頁',
    },
    description: {
      en: 'Publish Markdown documents as crisp, standalone, shareable web pages in seconds.',
      'zh-CN': '把 Markdown 快速变成排版清爽、可直接分享的独立网页。',
      'zh-HK': '把 Markdown 快速變成排版清爽、可直接分享的獨立網頁。',
    },
    url: 'https://www.markpage.xyz',
    domain: 'markpage.xyz',
    preview: 'markpage',
  },
  {
    id: 'edumail',
    name: {
      en: 'Education Domains',
      'zh-CN': 'EduMail 教育邮箱',
      'zh-HK': 'EduMail 教育域名',
    },
    category: {
      en: 'Education',
      'zh-CN': '教育资源',
      'zh-HK': '教育資源',
    },
    subtitle: {
      en: 'Education email & domain services',
      'zh-CN': '一站式教育邮箱与域名服务',
      'zh-HK': '一站式 EDU 電郵與教育域名服務',
    },
    description: {
      en: 'Quick-setup education email and domain services supporting developer and productivity education verifications.',
      'zh-CN':
        '快速开通与探索教育邮箱及教育域名服务，支持常见开发者与效率平台的教育认证。',
      'zh-HK':
        '快速開通與探索 EDU 電郵及教育域名服務，支援常見開發者與效率平台的教育認證。',
    },
    url: 'https://edumail.nipao.com',
    domain: 'edumail.nipao.com',
    preview: 'edumail',
  },
  {
    id: 'ra2web',
    name: {
      en: 'RA2 Web',
      'zh-CN': 'RA2 Web',
      'zh-HK': 'RA2 Web',
    },
    category: {
      en: 'Browser Game',
      'zh-CN': '游戏娱乐',
      'zh-HK': '遊戲娛樂',
    },
    subtitle: {
      en: 'Classic Red Alert in your browser',
      'zh-CN': '浏览器里的红色警戒',
      'zh-HK': '在瀏覽器內的紅色警戒',
    },
    description: {
      en: 'The classic Red Alert experience reimagined—ready to play anytime directly in the browser.',
      'zh-CN': '熟悉的红色警戒，在浏览器里随时开局的新打开方式。',
      'zh-HK': '熟悉的紅色警戒，在瀏覽器內隨時開局的新打開方式。',
    },
    url: 'https://ra2web.nipao.com',
    domain: 'ra2web.nipao.com',
    preview: 'ra2web',
  },
];

export const HOME_EXPERIENCE: HomeExperience[] = [
  {
    id: 'juyi',
    company: {
      en: 'Shanghai Juyi Information Technology',
      'zh-CN': '上海聚怡信息技术有限公司',
      'zh-HK': '上海聚怡信息技術有限公司',
    },
    role: {
      en: 'Tech Lead',
      'zh-CN': '技术负责人',
      'zh-HK': '技術負責人',
    },
    period: {
      en: '2015 – Present',
      'zh-CN': '2015 – 至今',
      'zh-HK': '2015 – 至今',
    },
    summary: {
      en: 'Leading full-stack architecture and AI product capabilities for global SaaS products, building Vue/Nuxt systems and high-availability backends serving millions of users.',
      'zh-CN':
        '主导多款出海 SaaS 产品的全栈架构与 AI 能力落地，建设 Vue/Nuxt 组件体系与高可用后端，支撑百万级用户访问并带领团队持续迭代。',
      'zh-HK':
        '主導多款出海 SaaS 產品的全棧系統架構與 AI 能力落地，建設 Vue/Nuxt 元件體系與高可用後端服務，支撐百萬級用戶訪問並帶領團隊持續迭代。',
    },
    url: 'https://www.juyir.com',
  },
  {
    id: 'giant',
    company: {
      en: 'Giant Interactive',
      'zh-CN': '巨人网络',
      'zh-HK': '巨人網絡',
    },
    role: {
      en: 'Full-Stack Engineer',
      'zh-CN': '全栈开发工程师',
      'zh-HK': '全棧開發工程師',
    },
    period: {
      en: '2008 – 2015',
      'zh-CN': '2008 – 2015',
      'zh-HK': '2008 – 2015',
    },
    summary: {
      en: 'Built portals, live-ops platforms, and in-game web interfaces for major online games; introduced automated frontend workflows and improved page load speed by 60%+.',
      'zh-CN':
        '负责多款大型网游官网、运营系统与游戏内嵌 Web 研发，推动前端工程化与自动化部署，核心页面加载速度提升 60%+。',
      'zh-HK':
        '負責多款大型網遊官網、營運系統與遊戲內嵌 Web 介面研發，推動前端工程化與自動化部署，核心頁面載入速度提升 60%+。',
    },
    url: 'https://www.ztgame.com',
  },
];

export const HOME_ABOUT = {
  summary: {
    en: "NIPAO is more than a project directory—it's a living full-stack engineering lab. My day-to-day work spans modern frontend frameworks, reliable backend and data systems, cloud-native deployment, global SaaS payments, and AI-assisted workflows.",
    'zh-CN':
      'NIPAO 不止是作品导航，也是一个持续生长的全栈工程实验场。日常实践覆盖从 Nuxt、React 等现代前端架构，到 Node.js、Go 与关系/缓存数据层的完整服务落地，同时深耕云原生部署、全球支付与提升研发效率的 AI 工作流。',
    'zh-HK':
      'NIPAO 不止是項目導覽，亦是一個持續成長的全棧工程實驗場。日常實踐涵蓋從 Nuxt、React 等現代前端架構，到 Node.js、Go 與關係／快取數據層的完整軟件系統落地，同時深耕雲端部署、全球支付與提升研發效率的 AI 工作流。',
  } as TrilingualText,
  focusAreas: [
    {
      area: {
        en: 'Frontend Architecture',
        'zh-CN': '现代前端架构',
        'zh-HK': '現代前端架構',
      },
      topics: {
        en: 'Nuxt · React / Next.js · TypeScript · TailwindCSS · Three.js / WebGL',
        'zh-CN': 'Nuxt · React / Next.js · TypeScript · TailwindCSS · Three.js / WebGL',
        'zh-HK': 'Nuxt · React / Next.js · TypeScript · TailwindCSS · Three.js / WebGL',
      },
    },
    {
      area: {
        en: 'Backend & Data',
        'zh-CN': '后端服务与数据层',
        'zh-HK': '後端系統與數據層',
      },
      topics: {
        en: 'Node.js · Go · Python · PostgreSQL · Redis · API Design',
        'zh-CN': 'Node.js · Go · Python · PostgreSQL · Redis · API 架构',
        'zh-HK': 'Node.js · Go · Python · PostgreSQL · Redis · API 架構',
      },
    },
    {
      area: {
        en: 'Cloud & Infrastructure',
        'zh-CN': '云原生与基础设施',
        'zh-HK': '雲端與基礎設施',
      },
      topics: {
        en: 'Docker · Linux · Nginx · Cloudflare · Vercel · CI/CD',
        'zh-CN': 'Docker · Linux · Nginx · Cloudflare · Vercel · CI/CD',
        'zh-HK': 'Docker · Linux · Nginx · Cloudflare · Vercel · CI/CD',
      },
    },
    {
      area: {
        en: 'AI & Global SaaS',
        'zh-CN': 'AI 工程与出海产品',
        'zh-HK': 'AI 工程與出海產品',
      },
      topics: {
        en: 'OpenAI API · AI Coding Workflows · Stripe · Indie SaaS',
        'zh-CN': 'OpenAI API · AI 编程工作流 · Stripe · 独立产品',
        'zh-HK': 'OpenAI API · AI 編程工作流 · Stripe · 獨立軟件項目',
      },
    },
  ] as FocusArea[],
} as const;

export const HOME_CONNECT = {
  prompt: {
    en: 'Want to talk full-stack engineering, global SaaS, or new ideas? Reach out anytime.',
    'zh-CN': '想交流全栈技术、出海 SaaS，或聊聊有趣的新点子？欢迎通过以下方式找到我。',
    'zh-HK': '想交流全棧技術、出海 SaaS，或聊聊有趣的新點子？歡迎透過以下方式找到我。',
  } as TrilingualText,
  colophon: {
    en: 'Stay curious, keep building',
    'zh-CN': '保持好奇，持续折腾',
    'zh-HK': '保持好奇，持續探索',
  } as TrilingualText,
  links: [
    {
      id: 'personal',
      label: {
        en: 'Personal Site (xiangjianfeng.com)',
        'zh-CN': '个人主页 xiangjianfeng.com',
        'zh-HK': '個人主頁 xiangjianfeng.com',
      },
      href: 'https://www.xiangjianfeng.com',
      external: true,
    },
    {
      id: 'lab',
      label: {
        en: 'NIPAO Lab',
        'zh-CN': 'NIPAO 灵感实验室',
        'zh-HK': 'NIPAO 靈感實驗室',
      },
      href: 'https://www.nipao.com/zh/',
      hrefByLang: {
        en: 'https://www.nipao.com/',
        'zh-CN': 'https://www.nipao.com/zh/',
        'zh-HK': 'https://www.nipao.com/zh-hk/',
      },
      external: true,
    },
    {
      id: 'github',
      label: {
        en: 'GitHub',
        'zh-CN': 'GitHub',
        'zh-HK': 'GitHub',
      },
      href: 'https://github.com/jue',
      external: true,
    },
    {
      id: 'issues',
      label: {
        en: 'GitHub Issues',
        'zh-CN': 'GitHub Issues',
        'zh-HK': 'GitHub Issues',
      },
      href: 'https://github.com/jue/jue.github.io/issues',
      external: true,
    },
    {
      id: 'x',
      label: {
        en: 'X (@nipao)',
        'zh-CN': 'X (@nipao)',
        'zh-HK': 'X (@nipao)',
      },
      href: 'https://x.com/nipao',
      external: true,
    },
    {
      id: 'telegram',
      label: {
        en: 'Telegram (@xiangjianfeng)',
        'zh-CN': 'Telegram (@xiangjianfeng)',
        'zh-HK': 'Telegram (@xiangjianfeng)',
      },
      href: 'https://t.me/xiangjianfeng',
      external: true,
    },
    {
      id: 'rss',
      label: {
        en: 'RSS Feed',
        'zh-CN': 'RSS 订阅',
        'zh-HK': 'RSS 訂閱',
      },
      href: '/rss.xml',
      external: false,
    },
  ] as ConnectLink[],
} as const;
