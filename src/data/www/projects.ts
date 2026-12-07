import type { Locale } from './i18n';

export type Category = '全部' | '实用工具' | '游戏娱乐' | '教育资源';
export type Project = {
  id: string;
  name: string;
  english: string;
  description: string;
  category: Exclude<Category, '全部'>;
  tags: string[];
  artwork: 'image' | 'game' | 'education' | 'markpage' | 'bimgo' | 'soon';
  href?: string;
};

// Set href to each service's verified public URL to activate its navigation link.
// No subdomain is guessed. The empty slots below are layout placeholders.
export const projects: Project[] = [
  {
    id: 'image-hosting', name: '图床', english: 'IMAGE HOSTING',
    description: '给每一张图片，一个落脚的地方。',
    category: '实用工具', tags: ['图片托管', '分享'], artwork: 'image', href: 'https://img.nipao.com',
  },
  {
    id: 'ra2web', name: 'RA2 Web', english: 'PLAY IN YOUR BROWSER',
    description: '熟悉的红色警戒，新的打开方式。',
    category: '游戏娱乐', tags: ['红色警戒', '网页游戏'], artwork: 'game', href: 'https://ra2web.nipao.com',
  },
  {
    id: 'education-domains', name: '教育域名', english: 'A SPACE FOR LEARNING',
    description: '探索 EDU 邮箱与教育域名服务。',
    category: '教育资源', tags: ['EDU 邮箱', '教育域名'], artwork: 'education', href: 'https://www.jue.edu.ci',
  },
  {
    id: 'markpage', name: '墨页 MarkPage', english: 'MARKDOWN TO WEB PAGE',
    description: '把 Markdown 变成可分享的网页。',
    category: '实用工具', tags: ['Markdown', '网页发布'], artwork: 'markpage', href: 'https://www.markpage.xyz',
  },
  {
    id: 'bimgo', name: 'BIMGO', english: 'AI-POWERED BIM PLATFORM',
    description: '在线浏览 BIM 模型，获取 AI 工程洞察。',
    category: '实用工具', tags: ['BIM 模型', 'AI 洞察'], artwork: 'bimgo', href: 'https://www.bimgo.net',
  },
];

export const categories: Category[] = ['全部', '实用工具', '游戏娱乐', '教育资源'];
export const placeholderCount = Math.max(0, 9 - projects.length);

const translations: Partial<Record<Locale, Record<string, Pick<Project, 'name' | 'description' | 'tags'>>>> = {
  'zh-hk': {
    'image-hosting': {
      name: '圖床', description: '給每一張圖片，一個落腳的地方。', tags: ['圖片寄存', '分享'],
    },
    ra2web: {
      name: 'RA2 Web', description: '熟悉的紅色警戒，新的打開方式。', tags: ['紅色警戒', '網頁遊戲'],
    },
    'education-domains': {
      name: '教育域名', description: '探索 EDU 電郵與教育域名服務。', tags: ['EDU 電郵', '教育域名'],
    },
    markpage: {
      name: '墨頁 MarkPage', description: '把 Markdown 變成可分享的網頁。', tags: ['Markdown', '網頁發佈'],
    },
    bimgo: {
      name: 'BIMGO', description: '網上瀏覽 BIM 模型，獲取 AI 工程洞察。', tags: ['BIM 模型', 'AI 洞察'],
    },
  },
  en: {
    'image-hosting': {
      name: 'Image Hosting', description: 'A little home for every picture.', tags: ['Image hosting', 'Sharing'],
    },
    ra2web: {
      name: 'RA2 Web', description: 'Classic Red Alert. A new way to play.', tags: ['Red Alert', 'Browser game'],
    },
    'education-domains': {
      name: 'Education Domains', description: 'Explore EDU email and domain services.', tags: ['EDU email', 'Domains'],
    },
    markpage: {
      name: 'MarkPage', description: 'Turn Markdown into a shareable web page.', tags: ['Markdown', 'Web publishing'],
    },
    bimgo: {
      name: 'BIMGO', description: 'View BIM models online with instant AI insights.', tags: ['BIM', 'AI insights'],
    },
  },
};

export function getProjects(locale: Locale): Project[] {
  const localized = translations[locale];
  return projects.map(project => localized ? { ...project, ...localized[project.id] } : project);
}
