import { SITE } from '../config';
import { HOME_IDENTITY, HOME_META } from '../data/home';
import { detectContentLang, localizePath, type SiteLang } from './i18n';
import type { BlogPost } from './posts';

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function stripMarkdownTitle(title: string): string {
  return title
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function estimateWordCount(markdown = ''): number {
  const cleaned = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ');
  const cjk = (cleaned.match(/[\u4e00-\u9fff]/g) || []).length;
  const latin = (cleaned.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9_]+/g) || []).length;
  return cjk + latin;
}

export function toAbsoluteUrl(pathOrUrl: string): string {
  return new URL(pathOrUrl, SITE.url).href;
}

export function buildPersonJsonLd(lang: SiteLang = 'en') {
  return {
    '@type': 'Person',
    '@id': `${SITE.url}/#person`,
    name: HOME_IDENTITY.name[lang],
    alternateName: ['项剑锋', '项码士', 'Xiang Jianfeng', 'XiangCodes', 'Jue'],
    url: toAbsoluteUrl(localizePath('/about/', lang)),
    image: toAbsoluteUrl('/avatar.jpg'),
    jobTitle: 'Full-Stack Developer & Tech Lead',
    workLocation: [
      { '@type': 'Place', name: 'Shanghai' },
      { '@type': 'Place', name: 'Hong Kong' },
    ],
    sameAs: [...SITE.sameAs],
  };
}

export function buildWebsiteJsonLd(lang: SiteLang = 'en') {
  const homeUrl = toAbsoluteUrl(localizePath('/', lang));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE.url}/#website`,
        url: homeUrl,
        name: SITE.i18n.fullTitle[lang],
        alternateName: SITE.title,
        description: SITE.i18n.description[lang],
        inLanguage: lang,
        publisher: { '@id': `${SITE.url}/#person` },
      },
      buildPersonJsonLd(lang),
    ],
  };
}

export function buildProfilePageJsonLd(lang: SiteLang = 'en') {
  const aboutUrl = toAbsoluteUrl(localizePath('/about/', lang));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfilePage',
        '@id': `${aboutUrl}#profilepage`,
        url: aboutUrl,
        name: HOME_META.title[lang],
        description: HOME_META.description[lang],
        inLanguage: lang,
        mainEntity: { '@id': `${SITE.url}/#person` },
      },
      buildPersonJsonLd(lang),
    ],
  };
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: toAbsoluteUrl(item.url),
    })),
  };
}

export function buildCollectionPageJsonLd(options: {
  name: string;
  description: string;
  url: string;
  posts: BlogPost[];
  lang?: SiteLang;
}) {
  const lang = options.lang ?? 'en';
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: options.name,
    description: options.description,
    url: toAbsoluteUrl(options.url),
    inLanguage: lang,
    isPartOf: { '@id': `${SITE.url}/#website` },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: options.posts.length,
      itemListElement: options.posts.slice(0, 20).map((post, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: toAbsoluteUrl(`/posts/${post.data.slug}/`),
        name: stripMarkdownTitle(post.data.title),
      })),
    },
  };
}

export function buildArticleJsonLd(post: BlogPost, canonicalUrl: string, ogImage: string) {
  const cleanTitle = stripMarkdownTitle(post.data.title);
  const wordCount = estimateWordCount(post.body);
  const keywords = [post.data.category, ...post.data.tags].filter(Boolean);
  const contentLang = detectContentLang(cleanTitle);

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${canonicalUrl}#article`,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    headline: cleanTitle,
    description: post.data.excerpt || cleanTitle,
    image: [ogImage],
    datePublished: post.data.date.toISOString(),
    dateModified: post.data.updated.toISOString(),
    inLanguage: contentLang,
    articleSection: post.data.category,
    ...(keywords.length > 0 ? { keywords: keywords.join(', ') } : {}),
    ...(wordCount > 0 ? { wordCount } : {}),
    author: {
      '@type': 'Person',
      '@id': `${SITE.url}/#person`,
      name: HOME_IDENTITY.name[contentLang],
      url: toAbsoluteUrl(localizePath('/about/', contentLang)),
      sameAs: [...SITE.sameAs],
    },
    publisher: {
      '@type': 'Person',
      '@id': `${SITE.url}/#person`,
      name: SITE.i18n.fullTitle[contentLang],
      url: toAbsoluteUrl(localizePath('/', contentLang)),
      logo: {
        '@type': 'ImageObject',
        url: toAbsoluteUrl('/apple-touch-icon.png'),
      },
    },
    isPartOf: {
      '@type': 'WebSite',
      '@id': `${SITE.url}/#website`,
      name: SITE.i18n.fullTitle[contentLang],
      url: toAbsoluteUrl(localizePath('/', contentLang)),
    },
  };
}
