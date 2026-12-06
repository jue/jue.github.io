export type ProjectPreviewKind = 'image-host' | 'markpage' | 'edumail' | 'ra2web';

export interface HomeProject {
  id: string;
  name: string;
  category: string;
  subtitle: string;
  description: string;
  url: string;
  domain: string;
  preview: ProjectPreviewKind;
}

export interface FocusArea {
  area: string;
  topics: string;
}

export interface ConnectLink {
  id: 'lab' | 'github' | 'issues' | 'x' | 'rss';
  label: string;
  href: string;
  external: boolean;
}

export const HOME_META = {
  title: 'NIPAO · 好用的工具，有趣的探索',
  description:
    'Jue 的个人主页与 NIPAO 灵感实验室，持续折腾独立 Web 工具、技术笔记与有趣的小作品。',
} as const;

export const HOME_IDENTITY = {
  name: 'Jue',
  role: 'NIPAO · 灵感实验室',
  tagline: '好用的工具，有趣的探索。',
  labUrl: 'https://www.nipao.com/zh/',
  githubUrl: 'https://github.com/jue',
} as const;

export const HOME_PROJECTS: HomeProject[] = [
  {
    id: 'img-nipao',
    name: '极简图床',
    category: '实用工具',
    subtitle: '轻量图片托管与直链分享',
    description: '给每一张图片一个落脚的地方，免费轻量的图片托管与直链分享工具。',
    url: 'https://img.nipao.com',
    domain: 'img.nipao.com',
    preview: 'image-host',
  },
  {
    id: 'markpage',
    name: '墨页 MarkPage',
    category: '实用工具',
    subtitle: 'Markdown 快速发布独立网页',
    description: '把 Markdown 快速变成排版清爽、可直接分享的独立网页。',
    url: 'https://www.markpage.xyz',
    domain: 'markpage.xyz',
    preview: 'markpage',
  },
  {
    id: 'edumail',
    name: '教育邮箱',
    category: '教育资源',
    subtitle: '@jue.edu.ci 教育邮箱与域名',
    description: '探索 @jue.edu.ci 教育邮箱与教育域名服务。',
    url: 'https://edumail.nipao.com',
    domain: 'edumail.nipao.com',
    preview: 'edumail',
  },
  {
    id: 'ra2web',
    name: 'RA2 Web',
    category: '游戏娱乐',
    subtitle: '浏览器里的红色警戒',
    description: '熟悉的红色警戒，在浏览器里随时开局的新打开方式。',
    url: 'https://ra2web.nipao.com',
    domain: 'ra2web.nipao.com',
    preview: 'ra2web',
  },
];

export const HOME_ABOUT = {
  summary:
    'NIPAO 不止是作品导航，也是一个持续生长的全栈工程实验场。日常技术实践涵盖从 React、Vue 等现代前端架构到 Go、Node.js 与数据库后端服务的完整应用落地，同时持续深耕云原生基础设施与提升工程效率的 AI 工作流。',
  focusAreas: [
    {
      area: '现代前端架构',
      topics: 'React/Nextjs · Vue / Nuxtjs · TypeScript · TailwindCSS',
    },
    {
      area: '后端服务与数据层',
      topics: 'Go · Node.js · PostgreSQL · Redis · Supabase · API 架构',
    },
    {
      area: '云原生与基础设施',
      topics: 'Docker · Linux · Nginx · Edge / CDN · Proxmox VE · CI/CD',
    },
    {
      area: 'AI 工程与独立产品',
      topics: 'AI 编程工作流 · 独立 Web 应用 · 工程效率',
    },
  ] as FocusArea[],
} as const;

export const HOME_CONNECT = {
  prompt: '想交流技术、反馈工具问题，或聊聊有趣的新点子？欢迎通过以下入口找到我。',
  colophon: '保持好奇，持续折腾',
  links: [
    {
      id: 'lab',
      label: 'NIPAO 实验室',
      href: 'https://www.nipao.com/zh/',
      external: true,
    },
    {
      id: 'github',
      label: 'GitHub',
      href: 'https://github.com/jue',
      external: true,
    },
    {
      id: 'issues',
      label: 'GitHub Issues',
      href: 'https://github.com/jue/jue.github.io/issues',
      external: true,
    },
    {
      id: 'x',
      label: 'X (Twitter)',
      href: 'https://x.com/nipao',
      external: true,
    },
    {
      id: 'rss',
      label: 'RSS 订阅',
      href: '/rss.xml',
      external: false,
    },
  ] as ConnectLink[],
} as const;
