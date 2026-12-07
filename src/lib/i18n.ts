import { SITE } from '../config';

export type SiteLang = 'en' | 'zh-CN' | 'zh-HK';
export type RouteLangParam = 'zh' | 'zh-hk';

export const SITE_LANGS: readonly SiteLang[] = ['en', 'zh-CN', 'zh-HK'] as const;

export const NON_DEFAULT_ROUTE_LANGS: readonly {
  param: RouteLangParam;
  lang: SiteLang;
}[] = [
  { param: 'zh', lang: 'zh-CN' },
  { param: 'zh-hk', lang: 'zh-HK' },
] as const;

export function routeParamToLang(param?: string): SiteLang {
  if (param === 'zh') return 'zh-CN';
  if (param === 'zh-hk') return 'zh-HK';
  return 'en';
}

export function langToPrefix(lang: SiteLang): '' | '/zh' | '/zh-hk' {
  if (lang === 'zh-CN') return '/zh';
  if (lang === 'zh-HK') return '/zh-hk';
  return '';
}

export function langToHreflang(lang: SiteLang): 'en' | 'zh-Hans' | 'zh-Hant' {
  if (lang === 'zh-CN') return 'zh-Hans';
  if (lang === 'zh-HK') return 'zh-Hant';
  return 'en';
}

export function langToOgLocale(lang: SiteLang): 'en_US' | 'zh_CN' | 'zh_HK' {
  if (lang === 'zh-CN') return 'zh_CN';
  if (lang === 'zh-HK') return 'zh_HK';
  return 'en_US';
}

export function localizePath(basePath: string, lang: SiteLang): string {
  const normalized = basePath.startsWith('/') ? basePath : `/${basePath}`;
  const prefix = langToPrefix(lang);
  if (!prefix) return normalized;
  if (normalized === '/') return `${prefix}/`;
  return `${prefix}${normalized}`;
}

export interface HreflangAlternate {
  hreflang: 'en' | 'zh-Hans' | 'zh-Hant' | 'x-default';
  href: string;
}

export function buildHreflangAlternates(basePath: string): HreflangAlternate[] {
  const enUrl = new URL(localizePath(basePath, 'en'), SITE.url).href;
  const zhCnUrl = new URL(localizePath(basePath, 'zh-CN'), SITE.url).href;
  const zhHkUrl = new URL(localizePath(basePath, 'zh-HK'), SITE.url).href;

  return [
    { hreflang: 'en', href: enUrl },
    { hreflang: 'zh-Hans', href: zhCnUrl },
    { hreflang: 'zh-Hant', href: zhHkUrl },
    { hreflang: 'x-default', href: enUrl },
  ];
}

export function buildLanguageSwitchUrls(basePath: string): Record<SiteLang, string> {
  return {
    en: localizePath(basePath, 'en'),
    'zh-CN': localizePath(basePath, 'zh-CN'),
    'zh-HK': localizePath(basePath, 'zh-HK'),
  };
}

export function detectContentLang(text: string): 'zh-CN' | 'en' {
  return /[\u4e00-\u9fff]/.test(text) ? 'zh-CN' : 'en';
}

export const UI = {
  en: {
    switchLang: 'Switch language',
    searchLabel: 'Search posts',
    searchTitle: 'Search posts (⌘K)',
    themeLabel: 'Toggle theme',
    searchDialogLabel: 'Site search',
    searchPlaceholder: 'Search titles, categories, or keywords...',
    searchEmpty: 'Type keywords to search posts',
    searchNoMatch: 'No matching posts found',
    socialLinksLabel: 'Social & External Links',
    home: 'Home',
    blog: 'Blog',
    posts: 'Posts',
    archive: 'Archive',
    about: 'About',
    subscribe: 'Subscribe',
    all: 'All',
    categoriesLabel: 'Categories',
    latestPost: 'Latest post',
    paginationLabel: 'Pagination',
    previous: 'Previous',
    next: 'Next',
    pageLabel: (n: number) => `Page ${n}`,
    minRead: (m: number) => `${m} min read`,
    postCount: (n: number) => `${n} ${n === 1 ? 'post' : 'posts'}`,
    mastheadSub: (total: number, currentPage: number, totalPages: number) =>
      `${SITE.i18n.fullTitle.en} · ${total} ${total === 1 ? 'post' : 'posts'}${
        currentPage > 1 ? ` · Page ${currentPage} / ${totalPages}` : ''
      }`,
    pageTitleNumbered: (currentPage: number) => `Page ${currentPage} · ${SITE.i18n.fullTitle.en}`,
    pageDescNumbered: (currentPage: number, totalPages: number) =>
      `${SITE.i18n.description.en} (Page ${currentPage} of ${totalPages})`,
    archiveTitle: `Archive · ${SITE.title}`,
    archiveDesc: (n: number) =>
      `Archive of all ${n} technical notes on full-stack development, self-hosting, and AI engineering workflows at ${SITE.i18n.fullTitle.en}.`,
    archiveSub: (n: number) => `${n} ${n === 1 ? 'post' : 'posts'} in total`,
    archiveLead: 'All technical notes, tool shares, and engineering logs in reverse chronological order.',
    categoryTitle: (name: string) => `${name} · ${SITE.title}`,
    categoryDesc: (name: string, n: number) =>
      `All ${n} ${n === 1 ? 'post' : 'posts'} in the "${name}" category on ${SITE.i18n.fullTitle.en}.`,
    categorySub: (n: number) => `Category · ${n} ${n === 1 ? 'post' : 'posts'}`,
    categoryLead: (name: string) => `Browse all technical notes and articles under "${name}".`,
    aboutReadBlog: 'Read the blog',
    aboutNotesCount: (n: number) => `${n} technical notes & articles`,
    aboutHighlightsSub: 'Selected Works',
    aboutHighlightsAria: 'Selected Works',
    aboutExperienceSub: 'Career',
    aboutProjectsSub: 'Products & Tools',
    aboutLabCta: 'Explore nipao.com Lab',
    aboutWritingSub: 'Recent Posts',
    aboutViewAllPosts: (n: number) => `View all ${n} posts`,
    aboutStackSub: 'Stack & Focus',
  },
  'zh-CN': {
    switchLang: '切换语言',
    searchLabel: '搜索文章',
    searchTitle: '搜索文章 (⌘K)',
    themeLabel: '切换明暗主题',
    searchDialogLabel: '站内搜索',
    searchPlaceholder: '搜索标题、分类或正文关键词...',
    searchEmpty: '输入关键词搜索文章',
    searchNoMatch: '没有找到匹配的文章',
    socialLinksLabel: '社交与外部链接',
    home: '首页',
    blog: '博客',
    posts: '文章',
    archive: '归档',
    about: '关于',
    subscribe: '订阅',
    all: '全部',
    categoriesLabel: '文章分类',
    latestPost: '最新发布',
    paginationLabel: '文章分页',
    previous: '上一页',
    next: '下一页',
    pageLabel: (n: number) => `第 ${n} 页`,
    minRead: (m: number) => `${m} 分钟阅读`,
    postCount: (n: number) => `${n} 篇`,
    mastheadSub: (total: number, currentPage: number, totalPages: number) =>
      `${SITE.i18n.fullTitle['zh-CN']} · ${total} 篇文章${
        currentPage > 1 ? ` · 第 ${currentPage} / ${totalPages} 页` : ''
      }`,
    pageTitleNumbered: (currentPage: number) =>
      `第 ${currentPage} 页 · ${SITE.i18n.fullTitle['zh-CN']}`,
    pageDescNumbered: (currentPage: number, totalPages: number) =>
      `${SITE.i18n.description['zh-CN']}（第 ${currentPage} / ${totalPages} 页）`,
    archiveTitle: `归档 · ${SITE.title}`,
    archiveDesc: (n: number) =>
      `${SITE.i18n.fullTitle['zh-CN']}文章归档，共收录 ${n} 篇全栈开发、自托管运维与 AI 工具技术笔记。`,
    archiveSub: (n: number) => `归档 · 共收录 ${n} 篇文章`,
    archiveLead: '按发布时间倒序排列的全部技术笔记、工具分享与折腾记录。',
    categoryTitle: (name: string) => `${name} · ${SITE.title}`,
    categoryDesc: (name: string, n: number) =>
      `${SITE.i18n.fullTitle['zh-CN']}「${name}」分类下的全部 ${n} 篇技术笔记与实用分享。`,
    categorySub: (n: number) => `分类 · 共 ${n} 篇文章`,
    categoryLead: (name: string) => `浏览「${name}」分类下的全部技术笔记与分享。`,
    aboutReadBlog: '阅读博客',
    aboutNotesCount: (n: number) => `已发布 ${n} 篇技术笔记与分享`,
    aboutHighlightsSub: '灵感实验室',
    aboutHighlightsAria: 'NIPAO 作品精选',
    aboutExperienceSub: '工作经历',
    aboutProjectsSub: '在线作品',
    aboutLabCta: '访问 nipao.com 灵感实验室',
    aboutWritingSub: '最新文章',
    aboutViewAllPosts: (n: number) => `查看全部 ${n} 篇文章`,
    aboutStackSub: '技术栈与方向',
  },
  'zh-HK': {
    switchLang: '切換語言',
    searchLabel: '搜尋文章',
    searchTitle: '搜尋文章 (⌘K)',
    themeLabel: '切換明暗主題',
    searchDialogLabel: '站內搜尋',
    searchPlaceholder: '搜尋標題、分類或內文關鍵字...',
    searchEmpty: '輸入關鍵字搜尋文章',
    searchNoMatch: '找不到相符的文章',
    socialLinksLabel: '社交與外部連結',
    home: '首頁',
    blog: '網誌',
    posts: '網誌',
    archive: '歸檔',
    about: '關於',
    subscribe: '訂閱',
    all: '全部',
    categoriesLabel: '文章分類',
    latestPost: '最新發佈',
    paginationLabel: '文章分頁',
    previous: '上一頁',
    next: '下一頁',
    pageLabel: (n: number) => `第 ${n} 頁`,
    minRead: (m: number) => `${m} 分鐘閱讀`,
    postCount: (n: number) => `${n} 篇`,
    mastheadSub: (total: number, currentPage: number, totalPages: number) =>
      `${SITE.i18n.fullTitle['zh-HK']} · ${total} 篇文章${
        currentPage > 1 ? ` · 第 ${currentPage} / ${totalPages} 頁` : ''
      }`,
    pageTitleNumbered: (currentPage: number) =>
      `第 ${currentPage} 頁 · ${SITE.i18n.fullTitle['zh-HK']}`,
    pageDescNumbered: (currentPage: number, totalPages: number) =>
      `${SITE.i18n.description['zh-HK']}（第 ${currentPage} / ${totalPages} 頁）`,
    archiveTitle: `歸檔 · ${SITE.title}`,
    archiveDesc: (n: number) =>
      `${SITE.i18n.fullTitle['zh-HK']}文章歸檔，共收錄 ${n} 篇全棧開發、自託管維運與 AI 工具技術筆記。`,
    archiveSub: (n: number) => `歸檔 · 共收錄 ${n} 篇文章`,
    archiveLead: '按發佈時間倒序排列的全部技術筆記、工具分享與探索記錄。',
    categoryTitle: (name: string) => `${name} · ${SITE.title}`,
    categoryDesc: (name: string, n: number) =>
      `${SITE.i18n.fullTitle['zh-HK']}「${name}」分類下的全部 ${n} 篇技術筆記與實用分享。`,
    categorySub: (n: number) => `分類 · 共 ${n} 篇文章`,
    categoryLead: (name: string) => `瀏覽「${name}」分類下的全部技術筆記與分享。`,
    aboutReadBlog: '閱讀網誌',
    aboutNotesCount: (n: number) => `已發佈 ${n} 篇技術筆記與分享`,
    aboutHighlightsSub: '靈感實驗室',
    aboutHighlightsAria: 'NIPAO 精選項目',
    aboutExperienceSub: '工作經歷',
    aboutProjectsSub: '線上項目',
    aboutLabCta: '逛逛 nipao.com 靈感實驗室',
    aboutWritingSub: '最新網誌',
    aboutViewAllPosts: (n: number) => `查看全部 ${n} 篇文章`,
    aboutStackSub: '技術棧與方向',
  },
} as const;
