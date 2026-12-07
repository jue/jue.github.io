export const SITE = {
  title: 'NIPAO',
  fullTitle: 'NIPAO Blog',
  seoTitle: 'NIPAO Blog · Full-Stack, Self-Hosting & AI Engineering Notes by Xiang Jianfeng',
  description:
    'Technical notes, tools, and engineering logs by Xiang Jianfeng (XiangCodes)—covering full-stack development, Vue/React, self-hosted infrastructure, and AI coding workflows.',
  i18n: {
    fullTitle: {
      en: 'NIPAO Blog',
      'zh-CN': 'NIPAO 博客',
      'zh-HK': 'NIPAO 網誌',
    },
    seoTitle: {
      en: 'NIPAO Blog · Full-Stack, Self-Hosting & AI Engineering Notes by Xiang Jianfeng',
      'zh-CN': 'NIPAO 博客 · 项剑锋（项码士）的全栈开发、自托管与 AI 工程笔记',
      'zh-HK': 'NIPAO 網誌 · 項劍鋒（項碼士）的全棧開發、自託管與 AI 工程筆記',
    },
    description: {
      en: 'Technical notes, tools, and engineering logs by Xiang Jianfeng (XiangCodes)—covering full-stack development, Vue/React, self-hosted infrastructure, and AI coding workflows.',
      'zh-CN':
        '项剑锋（项码士）的技术笔记、工具分享与折腾记录，涵盖全栈开发、Vue/React、云原生自托管与 AI 编程工作流。',
      'zh-HK':
        '項劍鋒（項碼士）的技術筆記、工具分享與探索記錄，涵蓋全棧開發、Vue/React、雲端自託管與 AI 編程工作流。',
    },
  },
  url: 'https://blog.nipao.com',
  author: 'Xiang Jianfeng (XiangCodes)',
  twitterHandle: '@nipao',
  defaultOgImage: '/og-default.png',
  githubUser: 'jue',
  githubRepo: 'jue/jue.github.io',
  lang: 'en',
  locale: 'en_US',
  postsPerPage: 10,
  sameAs: [
    'https://www.xiangjianfeng.com',
    'https://www.nipao.com/zh/',
    'https://github.com/jue',
    'https://x.com/nipao',
    'https://t.me/xiangcodes',
  ],
  verification: {
    bing: '9B58387904FD6F8AF0E775C590906D37',
    baidu: 'codeva-TWwKHGS8ix',
    google: '',
  },
  externalLinks: [
    { label: '教育邮箱', href: 'https://edumail.nipao.com' },
  ],
} as const;
