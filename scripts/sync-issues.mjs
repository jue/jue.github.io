import fs from 'node:fs/promises';
import path from 'node:path';

const REPO = process.env.GITHUB_REPOSITORY || 'jue/jue.github.io';
const [OWNER, REPO_NAME] = REPO.split('/');
const AUTHOR = process.env.BLOG_AUTHOR || OWNER;
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const SITE_URL = process.env.SITE_URL || 'https://blog.nipao.com';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const POSTS_DIR = path.join(ROOT_DIR, 'src/content/posts');
const COMMENTS_FILE = path.join(ROOT_DIR, 'src/data/comments.json');
const README_FILE = path.join(ROOT_DIR, 'README.md');

function getHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'nipao-blog-sync/1.0',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (TOKEN) {
    headers.Authorization = `Bearer ${TOKEN}`;
  }
  return headers;
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: getHeaders() });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub API ${res.status} for ${url}: ${text.slice(0, 300)}`);
  }
  return res.json();
}

async function fetchAllOpenIssues() {
  const all = [];
  let page = 1;
  while (true) {
    const url = `https://api.github.com/repos/${OWNER}/${REPO_NAME}/issues?state=open&creator=${encodeURIComponent(AUTHOR)}&per_page=100&page=${page}&sort=created&direction=desc`;
    const batch = await fetchJson(url);
    if (!Array.isArray(batch) || batch.length === 0) break;
    for (const item of batch) {
      if (item.pull_request) continue;
      const labelNames = (item.labels || []).map((l) => (typeof l === 'string' ? l : l.name));
      if (labelNames.some((name) => name.toLowerCase() === 'draft')) continue;
      all.push(item);
    }
    if (batch.length < 100) break;
    page += 1;
  }
  return all;
}

function slugifyCategory(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'uncategorized';
}

function extractLabels(labels) {
  const names = (labels || [])
    .map((l) => (typeof l === 'string' ? l : l.name))
    .filter(Boolean);

  let category = '随笔';
  const tags = [];

  for (const name of names) {
    if (/^category\s*:/i.test(name)) {
      const cleaned = name.replace(/^category\s*:/i, '').trim();
      if (cleaned) category = cleaned;
    } else if (name.toLowerCase() !== 'draft') {
      tags.push(name.trim());
    }
  }

  return {
    category,
    categorySlug: slugifyCategory(category),
    tags,
  };
}

function extractCover(markdown) {
  if (!markdown) return '';
  const mdMatch = markdown.match(/!\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/i);
  const htmlMatch = markdown.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i);
  if (mdMatch && htmlMatch) {
    return mdMatch.index < htmlMatch.index ? mdMatch[1] : htmlMatch[1];
  }
  return (mdMatch && mdMatch[1]) || (htmlMatch && htmlMatch[1]) || '';
}

function extractExcerpt(markdown, maxLen = 140) {
  if (!markdown) return '';
  const plain = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/<img[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,6}\s+.*$/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^[-*_]{3,}\s*$/gm, '')
    .replace(/[*_~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (plain.length <= maxLen) return plain;
  return `${plain.slice(0, maxLen).trim()}…`;
}

function estimateReadingMinutes(markdown) {
  if (!markdown) return 1;
  const cleaned = markdown.replace(/```[\s\S]*?```/g, ' ').replace(/<[^>]+>/g, ' ');
  const cjk = (cleaned.match(/[\u4e00-\u9fff]/g) || []).length;
  const latin = (cleaned.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9_]+/g) || []).length;
  return Math.max(1, Math.ceil(cjk / 320 + latin / 200));
}

function normalizeBody(body) {
  return (body || '').replace(/\r\n/g, '\n').trim();
}

function buildFrontmatter(meta) {
  const lines = [
    '---',
    `issueNumber: ${meta.issueNumber}`,
    `title: ${JSON.stringify(meta.title)}`,
    `date: ${JSON.stringify(meta.date)}`,
    `updated: ${JSON.stringify(meta.updated)}`,
    `category: ${JSON.stringify(meta.category)}`,
    `categorySlug: ${JSON.stringify(meta.categorySlug)}`,
    `tags: ${JSON.stringify(meta.tags)}`,
    `excerpt: ${JSON.stringify(meta.excerpt)}`,
    `cover: ${JSON.stringify(meta.cover)}`,
    `readingMinutes: ${meta.readingMinutes}`,
    `commentsCount: ${meta.commentsCount}`,
    `issueUrl: ${JSON.stringify(meta.issueUrl)}`,
    `author: ${JSON.stringify(meta.author)}`,
    `authorAvatar: ${JSON.stringify(meta.authorAvatar)}`,
    '---',
  ];
  return lines.join('\n');
}

function generateReadme(posts) {
  const byYear = new Map();
  for (const post of posts) {
    const year = post.date.slice(0, 4);
    if (!byYear.has(year)) byYear.set(year, []);
    byYear.get(year).push(post);
  }

  const lines = [
    '# NIPAO 博客',
    '',
    `Jue 的技术笔记、工具分享与折腾记录。由 GitHub Issues 驱动，静态构建部署于腾讯云 EdgeOne Pages。`,
    '',
    `- 在线访问：${SITE_URL}`,
    `- 写作入口：[GitHub Issues](https://github.com/${OWNER}/${REPO_NAME}/issues)`,
    `- RSS 订阅：${SITE_URL}/rss.xml`,
    '',
    `## 文章目录（共 ${posts.length} 篇）`,
    '',
  ];

  for (const [year, items] of byYear.entries()) {
    lines.push(`### ${year}`, '');
    for (const item of items) {
      const day = item.date.slice(0, 10);
      lines.push(
        `- \`${day}\` [${item.title}](${SITE_URL}/posts/${item.issueNumber}/) · ${item.category} ([Issue #${item.issueNumber}](${item.issueUrl}))`
      );
    }
    lines.push('');
  }

  return `${lines.join('\n').trim()}\n`;
}

async function main() {
  console.log(`Syncing issues from ${OWNER}/${REPO_NAME} (author: ${AUTHOR})...`);
  const issues = await fetchAllOpenIssues();
  console.log(`Found ${issues.length} published open issues.`);

  await fs.mkdir(POSTS_DIR, { recursive: true });
  await fs.mkdir(path.dirname(COMMENTS_FILE), { recursive: true });

  const syncedFiles = new Set();
  const commentsByIssue = {};
  const syncedMeta = [];

  for (const issue of issues) {
    const body = normalizeBody(issue.body);
    const { category, categorySlug, tags } = extractLabels(issue.labels);
    const meta = {
      issueNumber: issue.number,
      title: issue.title.trim(),
      date: issue.created_at,
      updated: issue.updated_at,
      category,
      categorySlug,
      tags,
      excerpt: extractExcerpt(body),
      cover: extractCover(body),
      readingMinutes: estimateReadingMinutes(body),
      commentsCount: issue.comments || 0,
      issueUrl: issue.html_url,
      author: issue.user?.login || AUTHOR,
      authorAvatar: issue.user?.avatar_url || '',
    };

    const fileName = `${issue.number}.md`;
    syncedFiles.add(fileName);
    const content = `${buildFrontmatter(meta)}\n\n${body}\n`;
    await fs.writeFile(path.join(POSTS_DIR, fileName), content, 'utf8');
    syncedMeta.push(meta);

    if (issue.comments > 0) {
      const rawComments = await fetchJson(
        `https://api.github.com/repos/${OWNER}/${REPO_NAME}/issues/${issue.number}/comments?per_page=100`
      );
      commentsByIssue[String(issue.number)] = rawComments.map((c) => ({
        id: c.id,
        author: c.user?.login || 'anonymous',
        authorUrl: c.user?.html_url || '',
        avatarUrl: c.user?.avatar_url || '',
        isAuthor: c.user?.login === AUTHOR,
        createdAt: c.created_at,
        body: normalizeBody(c.body),
        htmlUrl: c.html_url,
      }));
    }
  }

  // Remove stale markdown files whose issues were closed or deleted
  const existing = await fs.readdir(POSTS_DIR);
  for (const file of existing) {
    if (file.endsWith('.md') && !syncedFiles.has(file)) {
      await fs.unlink(path.join(POSTS_DIR, file));
      console.log(`Removed closed/stale post: ${file}`);
    }
  }

  await fs.writeFile(COMMENTS_FILE, `${JSON.stringify(commentsByIssue, null, 2)}\n`, 'utf8');
  await fs.writeFile(README_FILE, generateReadme(syncedMeta), 'utf8');

  console.log(`Done. Synced ${syncedMeta.length} posts and ${Object.keys(commentsByIssue).length} comment threads.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
