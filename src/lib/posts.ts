import { getCollection, type CollectionEntry } from 'astro:content';
import commentsData from '../data/comments.json';

export type BlogPost = CollectionEntry<'posts'>;

export interface IssueComment {
  id: number;
  author: string;
  authorUrl: string;
  avatarUrl: string;
  isAuthor: boolean;
  createdAt: string;
  body: string;
  htmlUrl: string;
}

export interface CategoryInfo {
  name: string;
  slug: string;
  count: number;
}

type TopicCluster = 'infra' | 'frontend' | 'ai' | 'database' | '3d';

const TECH_KEYWORD_PATTERNS: readonly {
  label: string;
  pattern: RegExp;
  cluster?: TopicCluster;
}[] = [
  { label: '1Panel', pattern: /\b1panel\b/i, cluster: 'infra' },
  { label: 'OpenResty', pattern: /\bopenresty\b/i, cluster: 'infra' },
  { label: 'Nginx', pattern: /\bnginx\b/i, cluster: 'infra' },
  { label: 'HTTPS', pattern: /\bhttps\b/i, cluster: 'infra' },
  { label: 'SSL 证书', pattern: /\b(?:ssl|tls|let'?s\s*encrypt)\b/i, cluster: 'infra' },
  { label: 'DDNS', pattern: /\bddns\b|动态\s*dns/i, cluster: 'infra' },
  { label: 'CDN', pattern: /\bcdn\b/i, cluster: 'infra' },
  { label: '腾讯云 EdgeOne', pattern: /\bedgeone\b/i, cluster: 'infra' },
  { label: 'Cloudflare', pattern: /\bcloudflare\b/i, cluster: 'infra' },
  { label: '反向代理', pattern: /反向代理|reverse\s*proxy/i, cluster: 'infra' },
  { label: '家庭服务器', pattern: /家庭网络|家庭服务|家庭宽带|家庭服务器|homelab|\bnas\b/i, cluster: 'infra' },
  { label: '端口转发', pattern: /端口封锁|端口转发|端口映射/i, cluster: 'infra' },
  { label: '免费 VPS', pattern: /免费\s*vps|always\s*free/i, cluster: 'infra' },
  { label: 'VPS', pattern: /\bvps\b/i, cluster: 'infra' },
  { label: 'Oracle Cloud', pattern: /\boracle\b|甲骨文/i, cluster: 'infra' },
  { label: '云服务器', pattern: /云服务器|谷歌云|\baws\b|\bazure\b|\bec2\b/i, cluster: 'infra' },
  { label: 'Proxmox VE', pattern: /\bproxmox(?:\s*ve)?\b|\bpve\b/i, cluster: 'infra' },
  { label: 'QEMU Guest Agent', pattern: /\bqemu\b|guest\s*agent/i, cluster: 'infra' },
  { label: '虚拟化运维', pattern: /虚拟机|guest\s*os|自动重启/i, cluster: 'infra' },
  { label: 'Supabase', pattern: /\bsupabase\b/i, cluster: 'database' },
  { label: 'PostgreSQL', pattern: /\bpostgres(?:ql)?\b|\bplpgsql\b/i, cluster: 'database' },
  { label: '数据库运维', pattern: /触发器|数据库重置|数据表/i, cluster: 'database' },
  { label: 'Nuxt Content', pattern: /@?nuxt\/content|\bnuxt\s+content\b|\bquerycontent\b/i, cluster: 'frontend' },
  { label: 'Nuxt', pattern: /\bnuxt\b/i, cluster: 'frontend' },
  { label: 'Vue', pattern: /\bvue(?:\.?js)?\b|\bvolar\b/i, cluster: 'frontend' },
  { label: 'Svelte', pattern: /\bsvelte\b/i, cluster: 'frontend' },
  { label: 'VS Code', pattern: /\bvs\s*code\b|visual\s+studio\s+code/i },
  { label: 'TailwindCSS', pattern: /\btailwind(?:\s*css)?\b|\bmin-h-0\b/i, cluster: 'frontend' },
  { label: 'Flexbox 布局', pattern: /\bflex(?:box)?\b|响应式布局/i, cluster: 'frontend' },
  { label: 'ChatGPT Plus', pattern: /\bchatgpt\s*plus\b|\bchatgpt\b/i, cluster: 'ai' },
  { label: 'OpenAI Codex', pattern: /\bcodex\b|\bopenai\b/i, cluster: 'ai' },
  { label: 'Gemini CLI', pattern: /\bgemini\s*cli\b|\bgemini\b/i, cluster: 'ai' },
  { label: 'Kilo Code', pattern: /\bkilo\s*code\b/i, cluster: 'ai' },
  { label: 'AI 编程', pattern: /ai\s*(?:编程|伙伴|助手|工具)|编码智能体/i, cluster: 'ai' },
  { label: 'macOS', pattern: /\bmac(?:os)?\b/i },
  { label: 'App Store', pattern: /\bapp\s*store\b/i, cluster: 'frontend' },
  { label: 'Source Map', pattern: /\bsource\s*map\b/i, cluster: 'frontend' },
  { label: '前端工程化', pattern: /前端源代码|源码泄漏|前端工程/i, cluster: 'frontend' },
  { label: 'Autodesk Viewer3D', pattern: /\bautodesk\b|\bviewer3d\b|\bforge\b/i, cluster: '3d' },
  { label: 'BIM 与三维可视化', pattern: /\bbim\b|三维模型|\b3d\b|\bwebgl\b/i, cluster: '3d' },
  { label: 'Docker', pattern: /\bdocker(?:-compose)?\b/i, cluster: 'infra' },
];

function buildKeywordCorpus(post: BlogPost): string {
  const bodyWithoutCodeAndUrls = (post.body || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/<img\b[^>]*>/gi, ' ')
    .replace(/https?:\/\/[^\s)"'<>]+/gi, ' ');
  const headingsText = Array.from(bodyWithoutCodeAndUrls.matchAll(/^#{1,6}\s+(.+)$/gm))
    .map((m) => m[1])
    .join(' ');
  const bodySample = bodyWithoutCodeAndUrls.slice(0, 1800);
  return `${post.data.title} ${post.data.excerpt} ${headingsText} ${bodySample}`;
}

function extractPostClusters(post: BlogPost): Set<TopicCluster> {
  const clusters = new Set<TopicCluster>();
  const corpus = buildKeywordCorpus(post);
  for (const { pattern, cluster } of TECH_KEYWORD_PATTERNS) {
    if (cluster && pattern.test(corpus)) {
      clusters.add(cluster);
    }
  }
  return clusters;
}

export function extractPostKeywords(post: BlogPost, maxKeywords = 8): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  const pushUnique = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push(cleaned);
  };

  for (const tag of post.data.tags) {
    pushUnique(tag);
  }

  const corpus = buildKeywordCorpus(post);

  for (const { label, pattern } of TECH_KEYWORD_PATTERNS) {
    if (result.length >= maxKeywords) break;
    if (pattern.test(corpus)) {
      pushUnique(label);
    }
  }

  if (post.data.category) {
    pushUnique(post.data.category);
  }

  return result.slice(0, maxKeywords);
}

function extractTitleTokens(title: string): Set<string> {
  const tokens = new Set<string>();
  const cleaned = title.toLowerCase().replace(/[`*_~[\]【】()（）:：\-—·.,，。！？!?]/g, ' ');
  for (const word of cleaned.match(/[a-z0-9]{2,}/g) || []) {
    tokens.add(word);
  }
  const cjkRuns = cleaned.match(/[\u4e00-\u9fff]{2,}/g) || [];
  for (const run of cjkRuns) {
    for (let i = 0; i < run.length - 1; i += 1) {
      tokens.add(run.slice(i, i + 2));
    }
  }
  return tokens;
}

export async function getAllPosts(): Promise<BlogPost[]> {
  const posts = await getCollection('posts');
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export function getCategories(posts: BlogPost[]): CategoryInfo[] {
  const map = new Map<string, CategoryInfo>();
  for (const post of posts) {
    const { category, categorySlug } = post.data;
    const existing = map.get(categorySlug);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(categorySlug, { name: category, slug: categorySlug, count: 1 });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

export function getCommentsForIssue(issueNumber: number): IssueComment[] {
  const record = commentsData as Record<string, IssueComment[]>;
  return record[String(issueNumber)] || [];
}

export function getRelatedPosts(
  current: BlogPost,
  allPosts: BlogPost[],
  limit = 3
): BlogPost[] {
  const currentTags = new Set(current.data.tags.map((t) => t.toLowerCase()));
  const currentKeywords = new Set(
    extractPostKeywords(current)
      .map((k) => k.toLowerCase())
      .filter((k) => k !== current.data.category.toLowerCase())
  );
  const currentClusters = extractPostClusters(current);
  const currentTokens = extractTitleTokens(current.data.title);

  return allPosts
    .filter((p) => p.data.slug !== current.data.slug)
    .map((p) => {
      let score = 0;
      if (p.data.categorySlug === current.data.categorySlug) score += 1.5;
      for (const tag of p.data.tags) {
        if (currentTags.has(tag.toLowerCase())) score += 4;
      }
      const candidateKeywords = extractPostKeywords(p)
        .map((k) => k.toLowerCase())
        .filter((k) => k !== p.data.category.toLowerCase());
      for (const kw of candidateKeywords) {
        if (currentKeywords.has(kw)) score += 3;
      }
      let clusterOverlap = 0;
      for (const cluster of extractPostClusters(p)) {
        if (currentClusters.has(cluster)) clusterOverlap += 2.5;
      }
      score += Math.min(5, clusterOverlap);
      let tokenOverlap = 0;
      for (const tok of extractTitleTokens(p.data.title)) {
        if (currentTokens.has(tok)) tokenOverlap += 0.5;
      }
      score += Math.min(4, tokenOverlap);
      return { post: p, score };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.post.data.date.getTime() - a.post.data.date.getTime();
    })
    .slice(0, limit)
    .map((entry) => entry.post);
}

export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatShortDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${m}-${day}`;
}

export type DatePlateVariant = 'editorial' | 'fraction' | 'ledger' | 'folio';

const DATE_PLATE_VARIANTS: readonly DatePlateVariant[] = [
  'editorial',
  'fraction',
  'ledger',
  'folio',
] as const;

const MONTH_ABBR = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
] as const;

export interface DatePlateParts {
  yearShort: string;
  monthNum: string;
  monthAbbr: string;
  day: string;
}

export function getDatePlateParts(date: Date | string): DatePlateParts {
  const d = typeof date === 'string' ? new Date(date) : date;
  const monthIdx = d.getMonth();
  return {
    yearShort: `'${String(d.getFullYear()).slice(-2)}`,
    monthNum: String(monthIdx + 1).padStart(2, '0'),
    monthAbbr: MONTH_ABBR[monthIdx] ?? 'JAN',
    day: String(d.getDate()).padStart(2, '0'),
  };
}

function hashSlug(slug: string): number {
  let h = 2166136261;
  for (let i = 0; i < slug.length; i += 1) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministically assigns an editorial date-plate variant to each coverless post
 * while avoiding repeating the exact same variant on adjacent coverless rows.
 */
export function resolveDatePlateVariants(posts: BlogPost[]): Map<string, DatePlateVariant> {
  const map = new Map<string, DatePlateVariant>();
  let prevVariant: DatePlateVariant | null = null;

  for (const post of posts) {
    if (post.data.cover) continue;
    let idx = hashSlug(post.data.slug) % DATE_PLATE_VARIANTS.length;
    if (DATE_PLATE_VARIANTS[idx] === prevVariant) {
      idx = (idx + 1) % DATE_PLATE_VARIANTS.length;
    }
    const chosen = DATE_PLATE_VARIANTS[idx];
    map.set(post.data.slug, chosen);
    prevVariant = chosen;
  }

  return map;
}
