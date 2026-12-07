import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE } from '../config';
import { HOME_IDENTITY } from '../data/home';
import { extractPostKeywords, getAllPosts } from '../lib/posts';
import { stripMarkdownTitle, toAbsoluteUrl } from '../lib/seo';

export async function GET(context: APIContext) {
  const posts = await getAllPosts();
  const siteUrl = String(context.site || SITE.url).replace(/\/+$/, '');

  return rss({
    title: SITE.i18n.fullTitle['zh-CN'],
    description: SITE.i18n.description['zh-CN'],
    site: siteUrl,
    xmlns: {
      atom: 'http://www.w3.org/2005/Atom',
    },
    items: posts.map((post) => {
      const keywords = extractPostKeywords(post);
      return {
        title: stripMarkdownTitle(post.data.title),
        pubDate: post.data.date,
        description: post.data.excerpt,
        author: HOME_IDENTITY.name['zh-CN'],
        categories: keywords,
        link: `/posts/${post.data.slug}/`,
        ...(post.data.cover
          ? {
              customData: `<enclosure url="${toAbsoluteUrl(post.data.cover)}" length="0" type="image/webp" />`,
            }
          : {}),
      };
    }),
    customData: [
      '<language>zh-CN</language>',
      `<atom:link href="${siteUrl}/rss.xml" rel="self" type="application/rss+xml" />`,
      `<managingEditor>i@xiangjianfeng.com (${HOME_IDENTITY.name['zh-CN']})</managingEditor>`,
    ].join(''),
  });
}
