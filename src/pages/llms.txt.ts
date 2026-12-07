import type { APIRoute } from 'astro';
import { SITE } from '../config';
import { HOME_ABOUT, HOME_EXPERIENCE, HOME_IDENTITY, HOME_PROJECTS } from '../data/home';
import { extractPostKeywords, formatDate, getAllPosts } from '../lib/posts';
import { stripMarkdownTitle, toAbsoluteUrl } from '../lib/seo';

export const GET: APIRoute = async () => {
  const posts = await getAllPosts();

  const lines: string[] = [
    `# NIPAO (${SITE.url})`,
    '',
    `> ${HOME_IDENTITY.tagline.en} (${HOME_IDENTITY.tagline['zh-CN']}) — Independent web tools, global SaaS products, and technical engineering notes on full-stack development, self-hosted infrastructure, and AI coding workflows by ${HOME_IDENTITY.name.en} / ${HOME_IDENTITY.name['zh-CN']}.`,
    '',
    '## About the Author',
    '',
    `- Name: ${HOME_IDENTITY.name.en} / ${HOME_IDENTITY.name['zh-CN']}`,
    `- Role: ${HOME_IDENTITY.role.en}`,
    `- Summary: ${HOME_ABOUT.summary.en}`,
    `- GitHub: ${HOME_IDENTITY.githubUrl}`,
    `- X (Twitter): ${HOME_IDENTITY.xUrl}`,
    `- Telegram: ${HOME_IDENTITY.telegramUrl}`,
    '',
    '## Main Site Entrypoints',
    '',
    `- [NIPAO Lab Home (English)](${toAbsoluteUrl('/')}): Independent web utilities, browser classics, and global SaaS products.`,
    `- [NIPAO 灵感实验室首页 (简体中文)](${toAbsoluteUrl('/zh/')}): 独立项目集合与最新技术笔记。`,
    `- [NIPAO 靈感實驗室首頁 (繁體中文)](${toAbsoluteUrl('/zh-hk/')}): 獨立項目集合與最新技術筆記。`,
    `- [NIPAO Blog (English UI)](${toAbsoluteUrl('/blog/')}): Technical notes, tutorials, and engineering logs.`,
    `- [NIPAO 博客 (简体中文)](${toAbsoluteUrl('/zh/blog/')}): 全栈开发、自托管运维与 AI 编程技术笔记列表。`,
    `- [Archive / 文章归档](${toAbsoluteUrl('/zh/archive/')}): Chronological index of all ${posts.length} technical articles.`,
    `- [About / 关于作者](${toAbsoluteUrl('/zh/about/')}): Profile, career experience, and stack of Xiang Jianfeng (XiangCodes).`,
    `- [RSS Feed](${toAbsoluteUrl('/rss.xml')}): Full RSS 2.0 subscription feed.`,
    `- [LLMs Full Content Index](${toAbsoluteUrl('/llms-full.txt')}): Complete Markdown corpus of all projects, author background, and full technical articles.`,
    '',
    '## Independent Projects & SaaS Products',
    '',
    ...HOME_PROJECTS.map((proj) => {
      const label =
        proj.name.en === proj.name['zh-CN']
          ? proj.name.en
          : `${proj.name.en} / ${proj.name['zh-CN']}`;
      return `- [${label}](${proj.url}): ${proj.description.en} (${proj.description['zh-CN']})`;
    }),
    '',
    '## Career & Engineering Experience',
    '',
    ...HOME_EXPERIENCE.map((exp) => {
      const company =
        exp.company.en === exp.company['zh-CN']
          ? exp.company.en
          : `${exp.company.en} (${exp.company['zh-CN']})`;
      return `- **${company}** — ${exp.role.en} (${exp.period.en}): ${exp.summary.en}`;
    }),
    '',
    `## Technical Blog Posts (${posts.length})`,
    '',
    ...posts.map((post) => {
      const title = stripMarkdownTitle(post.data.title);
      const url = toAbsoluteUrl(`/posts/${post.data.slug}/`);
      const keywords = extractPostKeywords(post).join(', ');
      return `- [${title}](${url}) (${formatDate(post.data.date)} · ${post.data.category}${keywords ? ` · Keywords: ${keywords}` : ''}): ${post.data.excerpt}`;
    }),
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
