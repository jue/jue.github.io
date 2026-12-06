import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE } from '../config';
import { getAllPosts } from '../lib/posts';
import { stripMarkdownTitle } from '../lib/seo';

export async function GET(context: APIContext) {
  const posts = await getAllPosts();
  return rss({
    title: SITE.fullTitle,
    description: SITE.description,
    site: context.site || SITE.url,
    items: posts.map((post) => ({
      title: stripMarkdownTitle(post.data.title),
      pubDate: post.data.date,
      description: post.data.excerpt,
      categories: [post.data.category, ...post.data.tags],
      link: `/posts/${post.data.slug}/`,
    })),
    customData: `<language>${SITE.lang}</language>`,
  });
}
