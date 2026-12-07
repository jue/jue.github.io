import type { APIRoute } from 'astro';
import { extractPostKeywords, formatDate, getAllPosts } from '../lib/posts';
import { stripMarkdownTitle } from '../lib/seo';

export const GET: APIRoute = async () => {
  const posts = await getAllPosts();
  const payload = posts.map((post) => ({
    url: `/posts/${post.data.slug}/`,
    title: stripMarkdownTitle(post.data.title),
    category: post.data.category,
    keywords: extractPostKeywords(post).join(' '),
    date: formatDate(post.data.date),
    readingMinutes: post.data.readingMinutes,
    excerpt: post.data.excerpt,
    body: (post.body || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 1200),
  }));

  return new Response(JSON.stringify(payload), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
