import { SITE } from '../config';
import { HOME_IDENTITY, HOME_META } from '../data/home';
import { detectContentLang, localizePath, type SiteLang } from './i18n';
import { extractPostKeywords, type BlogPost } from './posts';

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
    knowsAbout: [
      'Full-Stack Development',
      'Vue.js',
      'Nuxt',
      'React',
      'Next.js',
      'TypeScript',
      'Self-Hosted Infrastructure',
      'AI Engineering Workflows',
      'BIM & WebGL',
    ],
    workLocation: [
      { '@type': 'Place', name: 'Shanghai' },
      { '@type': 'Place', name: 'Hong Kong' },
    ],
    sameAs: [...SITE.sameAs],
  };
}

export function buildOrganizationJsonLd(lang: SiteLang = 'en') {
  return {
    '@type': 'Organization',
    '@id': `${SITE.url}/#organization`,
    name: 'NIPAO',
    alternateName: ['nipao', 'NIPAO Lab', SITE.i18n.fullTitle[lang]],
    url: toAbsoluteUrl(localizePath('/', lang)),
    logo: {
      '@type': 'ImageObject',
      url: toAbsoluteUrl('/apple-touch-icon.png'),
      width: 180,
      height: 180,
    },
    founder: { '@id': `${SITE.url}/#person` },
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
        alternateName: [SITE.title, 'nipao', 'NIPAO Lab'],
        description: SITE.i18n.description[lang],
        inLanguage: lang,
        publisher: { '@id': `${SITE.url}/#organization` },
        creator: { '@id': `${SITE.url}/#person` },
      },
      buildOrganizationJsonLd(lang),
      buildPersonJsonLd(lang),
    ],
  };
}

export function buildLabHomeJsonLd(options: {
  lang: SiteLang;
  collectionName: string;
  description: string;
  keywords: string;
  projects: {
    name: string;
    description: string;
    href?: string;
  }[];
}) {
  const { lang, collectionName, description, keywords, projects } = options;
  const homeUrl = toAbsoluteUrl(localizePath('/', lang));

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE.url}/#website`,
        url: homeUrl,
        name: 'nipao',
        alternateName: ['NIPAO', 'NIPAO Lab', SITE.i18n.fullTitle[lang]],
        description,
        keywords,
        inLanguage: lang,
        publisher: { '@id': `${SITE.url}/#organization` },
        creator: { '@id': `${SITE.url}/#person` },
      },
      buildOrganizationJsonLd(lang),
      buildPersonJsonLd(lang),
      {
        '@type': 'ItemList',
        '@id': `${homeUrl}#projects`,
        name: collectionName,
        url: homeUrl,
        numberOfItems: projects.length,
        itemListElement: projects.map((project, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: project.name,
          ...(project.href ? { url: project.href } : {}),
          item: {
            '@type': 'WebApplication',
            name: project.name,
            description: project.description,
            ...(project.href ? { url: project.href } : {}),
            applicationCategory: 'WebApplication',
            operatingSystem: 'All',
            creator: { '@id': `${SITE.url}/#person` },
          },
        })),
      },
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
        isPartOf: { '@id': `${SITE.url}/#website` },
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

export function buildArticleJsonLd(
  post: BlogPost,
  canonicalUrl: string,
  ogImage: string,
  options?: {
    imageWidth?: number;
    imageHeight?: number;
    keywords?: string[];
    commentCount?: number;
  }
) {
  const cleanTitle = stripMarkdownTitle(post.data.title);
  const wordCount = estimateWordCount(post.body);
  const keywords = options?.keywords ?? extractPostKeywords(post);
  const contentLang = detectContentLang(cleanTitle);
  const imageEntry =
    options?.imageWidth && options?.imageHeight
      ? {
          '@type': 'ImageObject',
          url: ogImage,
          width: options.imageWidth,
          height: options.imageHeight,
        }
      : ogImage;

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
    image: [imageEntry],
    datePublished: post.data.date.toISOString(),
    dateModified: post.data.updated.toISOString(),
    inLanguage: contentLang,
    articleSection: post.data.category,
    timeRequired: `PT${Math.max(1, post.data.readingMinutes)}M`,
    ...(keywords.length > 0 ? { keywords: keywords.join(', ') } : {}),
    ...(wordCount > 0 ? { wordCount } : {}),
    ...(typeof options?.commentCount === 'number' ? { commentCount: options.commentCount } : {}),
    author: {
      '@type': 'Person',
      '@id': `${SITE.url}/#person`,
      name: HOME_IDENTITY.name[contentLang],
      url: toAbsoluteUrl(localizePath('/about/', contentLang)),
      image: toAbsoluteUrl('/avatar.jpg'),
      sameAs: [...SITE.sameAs],
    },
    publisher: {
      '@type': 'Organization',
      '@id': `${SITE.url}/#organization`,
      name: 'NIPAO',
      alternateName: SITE.i18n.fullTitle[contentLang],
      url: toAbsoluteUrl(localizePath('/', contentLang)),
      logo: {
        '@type': 'ImageObject',
        url: toAbsoluteUrl('/apple-touch-icon.png'),
        width: 180,
        height: 180,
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
