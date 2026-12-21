import fs from 'node:fs';
import path from 'node:path';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import sharp from 'sharp';
import { createRehypeInternalLinks } from './src/lib/rehype-internal-links.mjs';

const SITE_URL = 'https://www.nipao.com';
const PUBLIC_DIR = path.resolve(import.meta.dirname, 'public');
const POSTS_DIR = path.resolve(import.meta.dirname, 'src/content/posts');
const INTERNAL_LINKS_CONFIG = path.resolve(import.meta.dirname, 'src/data/internal-links.json');

async function loadPublicImageDimensions() {
  const dims = new Map();
  async function walk(dir, urlPrefix) {
    let entries = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const fullPath = path.join(dir, entry.name);
      const publicUrl = `${urlPrefix}/${entry.name}`;
      if (entry.isDirectory()) {
        await walk(fullPath, publicUrl);
      } else if (/\.(png|jpe?g|webp|gif|avif|svg)$/i.test(entry.name)) {
        try {
          const meta = await sharp(fullPath).metadata();
          if (meta.width && meta.height) {
            dims.set(publicUrl, { width: meta.width, height: meta.height });
          }
        } catch {
          // Skip unreadable image files
        }
      }
    }
  }
  await walk(PUBLIC_DIR, '');
  return dims;
}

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

function extractMdastText(node) {
  if (!node || typeof node !== 'object') return '';
  if (typeof node.value === 'string') return node.value;
  if (Array.isArray(node.children)) {
    return node.children.map(extractMdastText).join('');
  }
  return '';
}

function normalizeForTitleMatch(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/^[\[【(（][^\])】）]{1,12}[\]】)）]/, '')
    .replace(/[`*_~[\]【】()（）:：\-—·.,，。！？!?\s]+/g, '');
}

function remarkSeoHeadings() {
  return (tree, file) => {
    if (!tree || !Array.isArray(tree.children)) return;
    const rawTitle = file?.data?.astro?.frontmatter?.title || '';
    const normTitle = normalizeForTitleMatch(rawTitle);

    // 1. Strip leading duplicate title heading & Cursor export metadata lines
    while (tree.children.length > 0) {
      const first = tree.children[0];
      const text = extractMdastText(first).trim();
      if (
        first.type === 'paragraph' &&
        /^_?Exported on .+ from Cursor/i.test(text)
      ) {
        tree.children.shift();
        continue;
      }
      if (first.type === 'heading' && normTitle) {
        const normHeading = normalizeForTitleMatch(text);
        if (
          normHeading &&
          (normHeading === normTitle ||
            (normHeading.length >= 8 &&
              (normHeading.includes(normTitle) || normTitle.includes(normHeading))))
        ) {
          tree.children.shift();
          continue;
        }
      }
      break;
    }

    // 2. Normalize article body heading hierarchy to start cleanly at <h2> without skipped levels
    const headings = [];
    function collect(node) {
      if (!node || typeof node !== 'object') return;
      if (node.type === 'heading' && typeof node.depth === 'number') {
        headings.push(node);
      }
      if (Array.isArray(node.children)) {
        for (const child of node.children) collect(child);
      }
    }
    collect(tree);

    if (headings.length === 0) return;

    const minDepth = Math.min(...headings.map((h) => h.depth));
    const shift = 2 - minDepth;
    let maxAllowedDepth = 2;

    for (const h of headings) {
      let nextDepth = Math.min(6, Math.max(2, h.depth + shift));
      if (nextDepth > maxAllowedDepth) {
        nextDepth = maxAllowedDepth;
      }
      h.depth = nextDepth;
      maxAllowedDepth = Math.min(6, nextDepth + 1);
    }
  };
}

function extractHastText(node) {
  if (!node || typeof node !== 'object') return '';
  if (node.type === 'text' && typeof node.value === 'string') return node.value;
  if (Array.isArray(node.children)) {
    return node.children.map(extractHastText).join('');
  }
  return '';
}

function cleanAltAttribute(rawAlt, fallbackTitle, currentSection, index) {
  const trimmed = String(rawAlt || '').trim();
  const isGeneric =
    !trimmed ||
    /^(image|img|photo|picture|screenshot|untitled|图片|配图|截图|\d+)$/i.test(trimmed) ||
    /^[a-z0-9_-]+\.(png|jpe?g|webp|gif|svg|avif)$/i.test(trimmed);

  if (isGeneric) {
    const base = fallbackTitle || 'NIPAO 技术文章';
    return currentSection ? `${base} — ${currentSection}（图 ${index}）` : `${base}（配图 ${index}）`;
  }

  // Strip trailing file extension from otherwise meaningful alt text (e.g. "项码士微信公众号二维码.jpg")
  return trimmed.replace(/\.(png|jpe?g|webp|gif|svg|avif)$/i, '').trim() || trimmed;
}

function escapeHtmlAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const publicImageDimensions = await loadPublicImageDimensions();
const { byPath: postLastmodByPath, latestDate } = loadPostLastmodMap();
const rehypeInternalLinks = createRehypeInternalLinks({
  postsDir: POSTS_DIR,
  configPath: INTERNAL_LINKS_CONFIG,
  siteUrl: SITE_URL,
});

function rehypeSeoNormalize() {
  return (tree, file) => {
    const rawTitle = String(file?.data?.astro?.frontmatter?.title || '')
      .replace(/`([^`]+)`/g, '$1')
      .trim();
    let currentSection = '';
    let imageIndex = 0;

    function visit(node) {
      if (!node || typeof node !== 'object') return;

      if (node.type === 'element') {
        if (node.tagName === 'h1') {
          node.tagName = 'h2';
        }
        if (/^h[2-4]$/.test(node.tagName)) {
          const headingText = extractHastText(node).trim();
          if (headingText) currentSection = headingText;
        }

        if (node.tagName === 'img') {
          imageIndex += 1;
          node.properties = node.properties || {};
          if (!node.properties.loading) node.properties.loading = 'lazy';
          if (!node.properties.decoding) node.properties.decoding = 'async';

          node.properties.alt = cleanAltAttribute(
            node.properties.alt,
            rawTitle,
            currentSection,
            imageIndex
          );

          const src = typeof node.properties.src === 'string' ? node.properties.src : '';
          if (src.startsWith('/') && (!node.properties.width || !node.properties.height)) {
            const dim = publicImageDimensions.get(src);
            if (dim) {
              node.properties.width = dim.width;
              node.properties.height = dim.height;
            }
          }
        }

        if (node.tagName === 'a' && typeof node.properties?.href === 'string') {
          const href = node.properties.href;
          if (/^https?:\/\//i.test(href) && !href.startsWith(SITE_URL)) {
            node.properties.rel = 'noopener noreferrer';
            node.properties.target = '_blank';
          }
        }
      } else if (node.type === 'raw' && typeof node.value === 'string' && /<img\b/i.test(node.value)) {
        node.value = node.value.replace(/<img\b([^>]*?)\/?>/gi, (full, attrs) => {
          imageIndex += 1;
          let updatedAttrs = attrs;

          const altMatch = updatedAttrs.match(/\balt=(["'])(.*?)\1/i);
          const nextAlt = escapeHtmlAttr(
            cleanAltAttribute(altMatch?.[2] || '', rawTitle, currentSection, imageIndex)
          );
          if (altMatch) {
            updatedAttrs = updatedAttrs.replace(/\balt=(["'])(.*?)\1/i, `alt="${nextAlt}"`);
          } else {
            updatedAttrs += ` alt="${nextAlt}"`;
          }

          if (!/\bloading=/i.test(updatedAttrs)) {
            updatedAttrs += ' loading="lazy"';
          }
          if (!/\bdecoding=/i.test(updatedAttrs)) {
            updatedAttrs += ' decoding="async"';
          }

          const srcMatch = updatedAttrs.match(/\bsrc=(["'])(\/[^"']+)\1/i);
          if (srcMatch && (!/\bwidth=/i.test(updatedAttrs) || !/\bheight=/i.test(updatedAttrs))) {
            const dim = publicImageDimensions.get(srcMatch[2]);
            if (dim) {
              if (!/\bwidth=/i.test(updatedAttrs)) updatedAttrs += ` width="${dim.width}"`;
              if (!/\bheight=/i.test(updatedAttrs)) updatedAttrs += ` height="${dim.height}"`;
            }
          }

          return `<img${updatedAttrs}>`;
        });
      }

      if (Array.isArray(node.children)) {
        for (const child of node.children) visit(child);
      }
    }

    visit(tree);
  };
}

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
    remarkPlugins: [remarkSeoHeadings],
    rehypePlugins: [rehypeInternalLinks, rehypeSeoNormalize],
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
