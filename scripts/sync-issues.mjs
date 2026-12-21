import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { generateAllOgImages } from './generate-og.mjs';

const REPO = process.env.GITHUB_REPOSITORY || 'jue/jue.github.io';
const [OWNER, REPO_NAME] = REPO.split('/');
const AUTHOR = process.env.BLOG_AUTHOR || OWNER;
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const SITE_URL = process.env.SITE_URL || 'https://www.nipao.com';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const POSTS_DIR = path.join(ROOT_DIR, 'src/content/posts');
const COMMENTS_FILE = path.join(ROOT_DIR, 'src/data/comments.json');
const SLUG_MAP_FILE = path.join(ROOT_DIR, 'src/data/slug-map.json');
const README_FILE = path.join(ROOT_DIR, 'README.md');
const SYNCED_IMAGES_DIR = path.join(ROOT_DIR, 'public/images/synced');
const SYNCED_IMAGES_PUBLIC_PREFIX = '/images/synced';

const IMAGE_MAX_WIDTH = 1600;
const AVATAR_MAX_SIZE = 128;
const WEBP_QUALITY = 82;

const GITHUB_IMAGE_HOSTS = new Set([
  'raw.githubusercontent.com',
  'user-images.githubusercontent.com',
  'private-user-images.githubusercontent.com',
  'camo.githubusercontent.com',
  'avatars.githubusercontent.com',
  'objects.githubusercontent.com',
]);

function isGitHubImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;

  const host = parsed.hostname.toLowerCase();
  if (GITHUB_IMAGE_HOSTS.has(host)) return true;

  if (host === 'github.com' || host === 'www.github.com') {
    if (parsed.pathname.startsWith('/user-attachments/assets/')) return true;
    if (/\/raw\//.test(parsed.pathname)) return true;
    if (/\/blob\//.test(parsed.pathname) && parsed.searchParams.get('raw') === 'true') return true;
  }

  return false;
}

async function fetchWithSafeRedirects(rawUrl, { useToken = false } = {}) {
  let currentUrl = rawUrl;
  for (let hop = 0; hop < 6; hop += 1) {
    const parsed = new URL(currentUrl);
    const headers = {
      'User-Agent': 'nipao-blog-sync/1.0',
      Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
    };
    if (useToken && TOKEN && (parsed.hostname === 'github.com' || parsed.hostname === 'api.github.com')) {
      headers.Authorization = `Bearer ${TOKEN}`;
    }

    const res = await fetch(currentUrl, {
      headers,
      redirect: 'manual',
      signal: AbortSignal.timeout(20000),
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) {
        throw new Error(`HTTP ${res.status} without Location header for ${currentUrl}`);
      }
      currentUrl = new URL(location, currentUrl).href;
      continue;
    }

    return res;
  }
  throw new Error(`Too many redirects for ${rawUrl}`);
}

async function downloadImage(rawUrl) {
  let lastErr;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      let res = await fetchWithSafeRedirects(rawUrl, { useToken: false });
      if (!res.ok && (res.status === 401 || res.status === 403 || res.status === 404) && TOKEN) {
        res = await fetchWithSafeRedirects(rawUrl, { useToken: true });
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      const buffer = Buffer.from(await res.arrayBuffer());
      return { buffer, contentType };
    } catch (err) {
      lastErr = err;
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 800 * attempt));
      }
    }
  }
  throw lastErr;
}

async function loadExistingSyncedImages() {
  const byHash = new Map();
  try {
    const files = await fs.readdir(SYNCED_IMAGES_DIR);
    for (const file of files) {
      if (file.startsWith('.')) continue;
      const hash = file.replace(/\.[^.]+$/, '');
      if (hash) byHash.set(hash, file);
    }
  } catch {
    // Directory does not exist yet
  }
  return byHash;
}

function createImageLocalizer(existingByHash) {
  const usedFiles = new Set();
  const urlCache = new Map();

  async function localizeUrl(rawUrl, kind = 'content') {
    if (!isGitHubImageUrl(rawUrl)) return rawUrl;

    const cacheKey = `${kind}:${rawUrl}`;
    if (urlCache.has(cacheKey)) {
      return urlCache.get(cacheKey);
    }

    const hash = crypto.createHash('sha256').update(cacheKey).digest('hex').slice(0, 16);
    const existingFile = existingByHash.get(hash);
    if (existingFile) {
      usedFiles.add(existingFile);
      const publicPath = `${SYNCED_IMAGES_PUBLIC_PREFIX}/${existingFile}`;
      urlCache.set(cacheKey, publicPath);
      return publicPath;
    }

    try {
      const { buffer, contentType } = await downloadImage(rawUrl);
      const isSvg =
        contentType.includes('image/svg+xml') ||
        buffer.subarray(0, 256).toString('utf8').trimStart().startsWith('<svg');

      let fileName;
      let outputBuffer;

      if (isSvg) {
        fileName = `${hash}.svg`;
        outputBuffer = buffer;
      } else {
        if (contentType && !contentType.startsWith('image/') && !contentType.includes('octet-stream')) {
          console.warn(`Skip non-image GitHub URL (${contentType}): ${rawUrl}`);
          urlCache.set(cacheKey, rawUrl);
          return rawUrl;
        }

        const meta = await sharp(buffer, { animated: true }).metadata();
        if (!meta.format) {
          console.warn(`Skip unrecognized image format: ${rawUrl}`);
          urlCache.set(cacheKey, rawUrl);
          return rawUrl;
        }

        if (meta.format === 'gif' && (meta.pages || 1) > 1) {
          fileName = `${hash}.gif`;
          outputBuffer = buffer;
        } else {
          fileName = `${hash}.webp`;
          const maxDim = kind === 'avatar' ? AVATAR_MAX_SIZE : IMAGE_MAX_WIDTH;
          outputBuffer = await sharp(buffer)
            .rotate()
            .resize({
              width: maxDim,
              height: kind === 'avatar' ? maxDim : undefined,
              fit: 'inside',
              withoutEnlargement: true,
            })
            .webp({ quality: WEBP_QUALITY })
            .toBuffer();
        }
      }

      await fs.mkdir(SYNCED_IMAGES_DIR, { recursive: true });
      await fs.writeFile(path.join(SYNCED_IMAGES_DIR, fileName), outputBuffer);
      existingByHash.set(hash, fileName);
      usedFiles.add(fileName);

      const publicPath = `${SYNCED_IMAGES_PUBLIC_PREFIX}/${fileName}`;
      urlCache.set(cacheKey, publicPath);
      const beforeKb = Math.round(buffer.length / 1024);
      const afterKb = Math.round(outputBuffer.length / 1024);
      console.log(`Localized ${kind} image: ${rawUrl} -> ${publicPath} (${beforeKb}KB -> ${afterKb}KB)`);
      return publicPath;
    } catch (err) {
      console.warn(`Failed to localize image ${rawUrl} (${err.message}), keeping original URL.`);
      urlCache.set(cacheKey, rawUrl);
      return rawUrl;
    }
  }

  async function localizeMarkdown(markdown) {
    if (!markdown) return markdown;
    // Skip fenced code blocks so sample snippets stay untouched
    const segments = markdown.split(/(```[\s\S]*?```|~~~[\s\S]*?~~~)/g);
    const urls = new Set();

    const mdImgRe = /!\[[^\]]*\]\((https?:\/\/[^\s)]+)[^)]*\)/g;
    const htmlImgRe = /<img\b[^>]*?\bsrc=(["'])(https?:\/\/[^"']+)\1/gi;

    for (let i = 0; i < segments.length; i += 2) {
      const seg = segments[i];
      for (const m of seg.matchAll(mdImgRe)) {
        if (isGitHubImageUrl(m[1])) urls.add(m[1]);
      }
      for (const m of seg.matchAll(htmlImgRe)) {
        if (isGitHubImageUrl(m[2])) urls.add(m[2]);
      }
    }

    if (urls.size === 0) return markdown;

    const replacements = new Map();
    for (const url of urls) {
      const localized = await localizeUrl(url, 'content');
      if (localized !== url) {
        replacements.set(url, localized);
      }
    }

    if (replacements.size === 0) return markdown;

    for (let i = 0; i < segments.length; i += 2) {
      segments[i] = segments[i]
        .replace(/(!\[[^\]]*\]\()(https?:\/\/[^\s)]+)([^)]*\))/g, (full, pre, url, post) => {
          const next = replacements.get(url);
          return next ? `${pre}${next}${post}` : full;
        })
        .replace(/(<img\b[^>]*?\bsrc=)(["'])(https?:\/\/[^"']+)\2/gi, (full, pre, quote, url) => {
          const next = replacements.get(url);
          return next ? `${pre}${quote}${next}${quote}` : full;
        });
    }

    return segments.join('');
  }

  return { localizeUrl, localizeMarkdown, usedFiles };
}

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

async function loadSlugMap() {
  try {
    const raw = await fs.readFile(SLUG_MAP_FILE, 'utf8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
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

function sanitizeSlug(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function extractInlineSlugDirective(body) {
  let cleaned = body;
  let explicitSlug = '';

  // Support <!-- slug: my-post-slug --> anywhere at top of issue body
  const commentMatch = cleaned.match(/^\s*<!--\s*slug\s*:\s*([a-zA-Z0-9_-]+)\s*-->\s*\n?/);
  if (commentMatch) {
    explicitSlug = sanitizeSlug(commentMatch[1]);
    cleaned = cleaned.slice(commentMatch[0].length);
  }

  // Also support optional YAML frontmatter block with slug:
  const fmMatch = cleaned.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
  if (fmMatch) {
    const slugLine = fmMatch[1].match(/^\s*slug\s*:\s*['"]?([a-zA-Z0-9_-]+)['"]?\s*$/m);
    if (slugLine) {
      explicitSlug = sanitizeSlug(slugLine[1]);
      cleaned = cleaned.slice(fmMatch[0].length);
    }
  }

  return { explicitSlug, body: cleaned.trim() };
}

const SLUG_STOP_WORDS = new Set([
  'a', 'an', 'the', 'of', 'to', 'for', 'in', 'on', 'at', 'by', 'with',
  'from', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'and', 'or',
  'how', 'that', 'this', 'these', 'those', 'it', 'its', 'into', 'about',
  'your', 'my', 'our', 'their', 'as', 'do', 'does', 'did', 'can', 'will',
]);

function slugifyEnglishText(text, maxWords = 7, maxLen = 64) {
  const rawWords = String(text || '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (rawWords.length === 0) return '';

  const filtered =
    rawWords.length > 5
      ? rawWords.filter((w) => !SLUG_STOP_WORDS.has(w))
      : rawWords;
  const words = (filtered.length >= 2 ? filtered : rawWords).slice(0, maxWords);

  let slug = '';
  for (const word of words) {
    const next = slug ? `${slug}-${word}` : word;
    if (next.length > maxLen && slug.length > 0) break;
    slug = next;
  }
  return sanitizeSlug(slug);
}

async function translateToEnglish(text) {
  const ua = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

  const providers = [
    {
      name: 'google-gtx',
      fn: async () => {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(text)}`;
        const res = await fetch(url, { headers: { 'User-Agent': ua }, signal: AbortSignal.timeout(8000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        return (data[0] || []).map((part) => part[0]).join('');
      },
    },
    {
      name: 'google-clients5',
      fn: async () => {
        const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=en&q=${encodeURIComponent(text)}`;
        const res = await fetch(url, { headers: { 'User-Agent': ua }, signal: AbortSignal.timeout(8000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (Array.isArray(data)) {
          return Array.isArray(data[0]) ? String(data[0][0] || '') : String(data[0] || '');
        }
        return String(data || '');
      },
    },
    {
      name: 'mymemory',
      fn: async () => {
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=zh-CN|en`;
        const res = await fetch(url, { headers: { 'User-Agent': ua }, signal: AbortSignal.timeout(8000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (data.responseStatus !== 200) throw new Error(`status ${data.responseStatus}`);
        return String(data.responseData?.translatedText || '');
      },
    },
  ];

  for (const provider of providers) {
    try {
      const translated = (await provider.fn()).trim();
      if (translated && /[a-z]/i.test(translated)) {
        console.log(`Translated title via ${provider.name}: "${text}" -> "${translated}"`);
        return translated;
      }
    } catch (err) {
      console.warn(`Translation provider ${provider.name} failed (${err.message}), trying fallback...`);
    }
  }
  return '';
}

async function deriveSlugFromTitle(title, issueNumber) {
  const hasNonAscii = /[^\x00-\x7F]/.test(title || '');
  if (hasNonAscii) {
    const translated = await translateToEnglish(title);
    const translatedSlug = slugifyEnglishText(translated);
    if (translatedSlug.length >= 3) return translatedSlug;
  }

  const asciiSlug = slugifyEnglishText(title);
  if (asciiSlug.length >= 4 && asciiSlug.includes('-')) {
    return asciiSlug;
  }
  return `post-${issueNumber}`;
}

function slugifyCategory(name) {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'uncategorized'
  );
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
  const mdMatch = markdown.match(/!\[[^\]]*\]\(((?:https?:\/\/|\/)[^\s)]+)\)/i);
  const htmlMatch = markdown.match(/<img[^>]+src=["']((?:https?:\/\/|\/)[^"']+)["']/i);
  if (mdMatch && htmlMatch) {
    return mdMatch.index < htmlMatch.index ? mdMatch[1] : htmlMatch[1];
  }
  return (mdMatch && mdMatch[1]) || (htmlMatch && htmlMatch[1]) || '';
}

function extractExcerpt(markdown, maxLen = 140) {
  if (!markdown) return '';
  const cleanedCursor = markdown
    .replace(/^_?Exported on .*?from Cursor.*?_?$/gim, '')
    .replace(/\*\*User\*\*[\s\S]*?\*\*Cursor\*\*/gi, '')
    .replace(/^(?:我来帮[您你]|我会帮[您你]|根据收集到的信息，我将为[您你]).*$/gm, '');
  const plain = cleanedCursor
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^\*\*(?:User|Cursor)\*\*\s*$/gim, ' ')
    .replace(/@https?:\/\/\S+/gi, ' ')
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
  let sliced = plain.slice(0, maxLen).trim();
  // Avoid cutting an English word/token in half at the end of the excerpt
  if (/[A-Za-z0-9-]$/.test(sliced) && /^[A-Za-z0-9-]/.test(plain.slice(maxLen))) {
    sliced = sliced.replace(/[A-Za-z0-9-]+$/, '').trim();
  }
  return `${sliced}…`;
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
    `slug: ${JSON.stringify(meta.slug)}`,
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
    '# NIPAO · 灵感实验室与技术博客',
    '',
    '项剑锋（项码士）的独立项目实验室、技术笔记、工具分享与折腾记录。博客文章由 GitHub Issues 驱动，静态构建部署于腾讯云 EdgeOne Pages。',
    '',
    `- 实验室首页：${SITE_URL}`,
    `- 博客首页：${SITE_URL}/blog/`,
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
        `- \`${day}\` [${item.title}](${SITE_URL}/posts/${item.slug}/) · ${item.category} ([Issue #${item.issueNumber}](${item.issueUrl}))`
      );
    }
    lines.push('');
  }

  return `${lines.join('\n').trim()}\n`;
}

async function main() {
  console.log(`Syncing issues from ${OWNER}/${REPO_NAME} (author: ${AUTHOR})...`);
  const [issues, slugMap, existingImages] = await Promise.all([
    fetchAllOpenIssues(),
    loadSlugMap(),
    loadExistingSyncedImages(),
  ]);
  console.log(`Found ${issues.length} published open issues.`);

  const imageLocalizer = createImageLocalizer(existingImages);

  await fs.mkdir(POSTS_DIR, { recursive: true });
  await fs.mkdir(path.dirname(COMMENTS_FILE), { recursive: true });
  await fs.mkdir(SYNCED_IMAGES_DIR, { recursive: true });

  const syncedFiles = new Set();
  const usedSlugs = new Set();
  const commentsByIssue = {};
  const syncedMeta = [];
  const nextSlugMap = { ...slugMap };

  for (const issue of issues) {
    const rawBody = normalizeBody(issue.body);
    const { explicitSlug, body: rawCleanBody } = extractInlineSlugDirective(rawBody);
    const body = await imageLocalizer.localizeMarkdown(rawCleanBody);
    const key = String(issue.number);

    let slug =
      explicitSlug ||
      sanitizeSlug(nextSlugMap[key]) ||
      (await deriveSlugFromTitle(issue.title, issue.number));
    if (usedSlugs.has(slug)) {
      slug = `${slug}-${issue.number}`;
    }
    usedSlugs.add(slug);
    nextSlugMap[key] = slug;

    const { category, categorySlug, tags } = extractLabels(issue.labels);
    const authorAvatar = await imageLocalizer.localizeUrl(issue.user?.avatar_url || '', 'avatar');
    const meta = {
      issueNumber: issue.number,
      slug,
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
      authorAvatar,
    };

    const fileName = `${slug}.md`;
    syncedFiles.add(fileName);
    const content = `${buildFrontmatter(meta)}\n\n${body}\n`;
    await fs.writeFile(path.join(POSTS_DIR, fileName), content, 'utf8');
    syncedMeta.push(meta);

    if (issue.comments > 0) {
      const rawComments = await fetchJson(
        `https://api.github.com/repos/${OWNER}/${REPO_NAME}/issues/${issue.number}/comments?per_page=100`
      );
      const localizedComments = [];
      for (const c of rawComments) {
        const avatarUrl = await imageLocalizer.localizeUrl(c.user?.avatar_url || '', 'avatar');
        const commentBody = await imageLocalizer.localizeMarkdown(normalizeBody(c.body));
        localizedComments.push({
          id: c.id,
          author: c.user?.login || 'anonymous',
          authorUrl: c.user?.html_url || '',
          avatarUrl,
          isAuthor: c.user?.login === AUTHOR,
          createdAt: c.created_at,
          body: commentBody,
          htmlUrl: c.html_url,
        });
      }
      commentsByIssue[key] = localizedComments;
    }
  }

  // Remove stale markdown files (closed issues or old numeric filenames)
  const existing = await fs.readdir(POSTS_DIR);
  for (const file of existing) {
    if (file.endsWith('.md') && !syncedFiles.has(file)) {
      await fs.unlink(path.join(POSTS_DIR, file));
      console.log(`Removed stale post file: ${file}`);
    }
  }

  // Remove stale synced images no longer referenced by any open issue or comment
  const existingSyncedFiles = await fs.readdir(SYNCED_IMAGES_DIR);
  for (const file of existingSyncedFiles) {
    if (!file.startsWith('.') && !imageLocalizer.usedFiles.has(file)) {
      await fs.unlink(path.join(SYNCED_IMAGES_DIR, file));
      console.log(`Removed stale synced image: ${file}`);
    }
  }

  // Sort slug map numerically by issue number for clean diffs
  const sortedSlugMap = Object.fromEntries(
    Object.entries(nextSlugMap).sort((a, b) => Number(a[0]) - Number(b[0]))
  );

  await fs.writeFile(SLUG_MAP_FILE, `${JSON.stringify(sortedSlugMap, null, 2)}\n`, 'utf8');
  await fs.writeFile(COMMENTS_FILE, `${JSON.stringify(commentsByIssue, null, 2)}\n`, 'utf8');
  await fs.writeFile(README_FILE, generateReadme(syncedMeta), 'utf8');
  await generateAllOgImages();

  console.log(
    `Done. Synced ${syncedMeta.length} posts, ${Object.keys(commentsByIssue).length} comment threads, and ${imageLocalizer.usedFiles.size} localized GitHub images.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
