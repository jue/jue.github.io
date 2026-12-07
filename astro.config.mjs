import fs from 'node:fs';
import path from 'node:path';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

const SITE_URL = 'https://blog.nipao.com';
const POSTS_DIR = path.resolve(import.meta.dirname, 'src/content/posts');

function loadPostLastmodMap() {
  const byPath = new Map();
  let latestDate = '';

  try {
    const files = fs.readdirSync(POSTS_DIR).filter((f) => f.endsWith('.md'));
    for (const file of files) {
      const content = fs.readFileSync(path.join(POSTS_DIR, file), 'utf8');
      const fm = content.match(/^---\s*\n([\s\S]*?)\n---/);
      if (!fm) continue;
      const slugMatch = fm[1].match(/^slug:\s*"?([^"\n]+)"?/m);
      const updatedMatch = fm[1].match(/^updated:\s*"?([^"\n]+)"?/m);
      const dateMatch = fm[1].match(/^date:\s*"?([^"\n]+)"?/m);
      const categorySlugMatch = fm[1].match(/^categorySlug:\s*"?([^"\n]+)"?/m);

      const slug = slugMatch?.[1]?.trim();
      const rawDate = (updatedMatch?.[1] || dateMatch?.[1] || '').trim();
      if (!slug || !rawDate) continue;

      const parsed = new Date(rawDate);
      if (Number.isNaN(parsed.getTime())) continue;
      const iso = parsed.toISOString();

      byPath.set(`/posts/${slug}/`, iso);
      if (!latestDate || iso > latestDate) latestDate = iso;

      const catSlug = categorySlugMatch?.[1]?.trim();
      if (catSlug) {
        const catPath = `/category/${catSlug}/`;
        const prev = byPath.get(catPath);
        if (!prev || iso > prev) byPath.set(catPath, iso);
      }
    }
  } catch {
    // Ignore when posts directory is unavailable
  }

  return { byPath, latestDate };
}

function stripLocalePrefix(pathname) {
  if (pathname === '/zh/' || pathname === '/zh-hk/') return '/';
  if (pathname.startsWith('/zh/')) return pathname.slice(3);
  if (pathname.startsWith('/zh-hk/')) return pathname.slice(6);
  return pathname;
}

function buildSitemapAlternates(basePath) {
  const enUrl = new URL(basePath, SITE_URL).href;
  const zhUrl = new URL(basePath === '/' ? '/zh/' : `/zh${basePath}`, SITE_URL).href;
  const hkUrl = new URL(basePath === '/' ? '/zh-hk/' : `/zh-hk${basePath}`, SITE_URL).href;
  return [
    { lang: 'en', url: enUrl },
    { lang: 'zh-Hans', url: zhUrl },
    { lang: 'zh-Hant', url: hkUrl },
    { lang: 'x-default', url: enUrl },
  ];
}

function rehypeSeoNormalize() {
  function visit(node) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'element') {
      // Prevent duplicate <h1> inside article body (page header already owns <h1>)
      if (node.tagName === 'h1') {
        node.tagName = 'h2';
      }
      // Emit native lazy loading and async decoding at build time for SEO & Core Web Vitals
      if (node.tagName === 'img') {
        node.properties = node.properties || {};
        if (!node.properties.loading) node.properties.loading = 'lazy';
        if (!node.properties.decoding) node.properties.decoding = 'async';
      }
      // Safe external links
      if (node.tagName === 'a' && typeof node.properties?.href === 'string') {
        const href = node.properties.href;
        if (/^https?:\/\//i.test(href) && !href.startsWith(SITE_URL)) {
          node.properties.rel = 'noopener noreferrer';
          node.properties.target = '_blank';
        }
      }
    }
    if (Array.isArray(node.children)) {
      for (const child of node.children) visit(child);
    }
  }
  return (tree) => {
    visit(tree);
  };
}

const { byPath: postLastmodByPath, latestDate } = loadPostLastmodMap();

export default defineConfig({
  site: SITE_URL,
  output: 'static',
  redirects: {
    '/en': '/',
  },
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [
    sitemap({
      filter: (page) => !/\/page\/\d+\/?$/.test(page),
      serialize(item) {
        try {
          const pathname = new URL(item.url).pathname;
          const basePath = stripLocalePrefix(pathname);
          const exactLastmod = postLastmodByPath.get(basePath);
          if (exactLastmod) {
            item.lastmod = exactLastmod;
          } else if (
            latestDate &&
            (basePath === '/' ||
              basePath === '/blog/' ||
              basePath === '/archive/' ||
              basePath === '/about/')
          ) {
            item.lastmod = latestDate;
          }
          // Attach xhtml:link hreflang alternates ONLY to localized pages (not single-URL /posts/)
          if (!pathname.startsWith('/posts/')) {
            item.links = buildSitemapAlternates(basePath);
          }
        } catch {
          // Keep default item if URL parsing fails
        }
        return item;
      },
    }),
  ],
  markdown: {
    rehypePlugins: [rehypeSeoNormalize],
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark-dimmed',
      },
      wrap: false,
    },
  },
  build: {
    format: 'directory',
  },
});
