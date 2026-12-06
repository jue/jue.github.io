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
  return allPosts
    .filter((p) => p.data.slug !== current.data.slug)
    .map((p) => {
      let score = 0;
      if (p.data.categorySlug === current.data.categorySlug) score += 3;
      for (const tag of p.data.tags) {
        if (currentTags.has(tag.toLowerCase())) score += 2;
      }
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
