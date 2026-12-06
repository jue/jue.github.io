import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    issueNumber: z.number(),
    slug: z.string(),
    title: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date(),
    category: z.string(),
    categorySlug: z.string(),
    tags: z.array(z.string()).default([]),
    excerpt: z.string().default(''),
    cover: z.string().default(''),
    readingMinutes: z.number().default(1),
    commentsCount: z.number().default(0),
    issueUrl: z.string().url(),
    author: z.string().default('jue'),
    authorAvatar: z.string().default(''),
  }),
});

export const collections = { posts };
