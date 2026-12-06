import type { APIRoute } from 'astro';
import { formatDate, getAllPosts } from '../lib/posts';

export const GET: APIRoute = async () => {
  const posts = await getAllPosts();
  const payload = posts.map((post) => ({
    url: `/posts/${post.data.issueNumber}/`,
    title: post.data.title,
    category: post.data.category,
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
