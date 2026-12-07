import type { APIRoute } from 'astro';
import { SITE } from '../config';
import { HOME_ABOUT, HOME_EXPERIENCE, HOME_IDENTITY, HOME_PROJECTS } from '../data/home';
import { extractPostKeywords, formatDate, getAllPosts } from '../lib/posts';
import { stripMarkdownTitle, toAbsoluteUrl } from '../lib/seo';

export const GET: APIRoute = async () => {
  const posts = await getAllPosts();

  const sections: string[] = [
    `# NIPAO — Full Knowledge & Technical Articles Corpus (${SITE.url})`,
    '',
    `> Complete structured reference of NIPAO Lab projects, author profile (${HOME_IDENTITY.name.en} / ${HOME_IDENTITY.name['zh-CN']}), and all ${posts.length} published technical articles.`,
    '',
    '## Author & Lab Overview',
    '',
    ...HOME_IDENTITY.bio.en,
    '',
    ...HOME_IDENTITY.bio['zh-CN'],
    '',
    '### Focus Areas & Tech Stack',
    '',
    ...HOME_ABOUT.focusAreas.map(
      (f) => `- **${f.area.en} (${f.area['zh-CN']})**: ${f.topics.en}`
    ),
    '',
    '### Career Experience',
    '',
    ...HOME_EXPERIENCE.map((exp) => {
      const company =
        exp.company.en === exp.company['zh-CN']
          ? exp.company.en
          : `${exp.company.en} / ${exp.company['zh-CN']}`;
      return `- **${company}** (${exp.role.en}, ${exp.period.en}) — ${exp.url}\n  ${exp.summary['zh-CN']}`;
    }),
    '',
    '## Independent Products & Tools',
    '',
    ...HOME_PROJECTS.map((p) => {
      const title =
        p.name.en === p.name['zh-CN'] ? p.name.en : `${p.name.en} (${p.name['zh-CN']})`;
      return `### ${title} — ${p.url}\n- Category: ${p.category.en} / ${p.category['zh-CN']}\n- Summary (EN): ${p.description.en}\n- Summary (ZH): ${p.description['zh-CN']}\n`;
    }),
    '---',
    '',
    `## Full Technical Blog Articles (${posts.length})`,
    '',
  ];

  for (const post of posts) {
    const title = stripMarkdownTitle(post.data.title);
    const url = toAbsoluteUrl(`/posts/${post.data.slug}/`);
    const keywords = extractPostKeywords(post);
    const body = (post.body || '').trim();

    sections.push(
      `### ${title}`,
      '',
      `- Canonical URL: ${url}`,
      `- Published: ${formatDate(post.data.date)}`,
      `- Updated: ${formatDate(post.data.updated)}`,
      `- Category: ${post.data.category}`,
      `- Keywords: ${keywords.join(', ')}`,
      `- Reading Time: ${post.data.readingMinutes} min`,
      '',
      body,
      '',
      '---',
      ''
    );
  }

  return new Response(sections.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
