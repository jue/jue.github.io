import fs from 'node:fs';
import path from 'node:path';

const SKIP_TAGS = new Set([
  'a',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'code',
  'pre',
  'script',
  'style',
  'kbd',
  'samp',
  'var',
  'svg',
  'figcaption',
  'button',
]);

const BLOCK_CONTAINERS = new Set(['p', 'li', 'blockquote', 'td', 'th']);

function stripMarkdownTitle(title) {
  return String(title || '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function loadPostCatalog(postsDir) {
  const catalog = new Map();
  try {
    const files = fs.readdirSync(postsDir).filter((f) => f.endsWith('.md'));
    for (const file of files) {
      const content = fs.readFileSync(path.join(postsDir, file), 'utf8');
      const fm = content.match(/^---\s*\n([\s\S]*?)\n---/);
      if (!fm) continue;
      const slug = fm[1].match(/^slug:\s*"?([^"\n]+)"?/m)?.[1]?.trim();
      const titleMatch = fm[1].match(/^title:\s*(.+)$/m);
      let title = '';
      if (titleMatch) {
        const raw = titleMatch[1].trim();
        try {
          title = JSON.parse(raw);
        } catch {
          title = raw.replace(/^['"]|['"]$/g, '');
        }
      }
      if (slug) {
        catalog.set(slug, {
          slug,
          title: stripMarkdownTitle(title || slug),
          url: `/posts/${slug}/`,
        });
      }
    }
  } catch {
    // Posts directory unavailable
  }
  return catalog;
}

export function loadInternalLinksConfig(configPath) {
  try {
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      maxLinksPerPost: Number(parsed.maxLinksPerPost) > 0 ? Number(parsed.maxLinksPerPost) : 5,
      links: Array.isArray(parsed.links) ? parsed.links : [],
      globalRules: Array.isArray(parsed.globalRules) ? parsed.globalRules : [],
    };
  } catch {
    return { maxLinksPerPost: 5, links: [], globalRules: [] };
  }
}

function isAsciiWordChar(ch) {
  return Boolean(ch && /[A-Za-z0-9_]/.test(ch));
}

function findAnchorMatch(text, anchor, caseSensitive = false) {
  if (!text || !anchor) return null;
  const haystack = caseSensitive ? text : text.toLowerCase();
  const needle = caseSensitive ? anchor : anchor.toLowerCase();
  const startsAscii = isAsciiWordChar(anchor[0]);
  const endsAscii = isAsciiWordChar(anchor[anchor.length - 1]);

  let fromIndex = 0;
  while (fromIndex <= haystack.length - needle.length) {
    const idx = haystack.indexOf(needle, fromIndex);
    if (idx === -1) return null;

    const before = idx > 0 ? text[idx - 1] : '';
    const after = idx + needle.length < text.length ? text[idx + needle.length] : '';
    const leftOk = !startsAscii || !isAsciiWordChar(before);
    const rightOk = !endsAscii || !isAsciiWordChar(after);

    if (leftOk && rightOk) {
      return {
        start: idx,
        end: idx + needle.length,
        matchedText: text.slice(idx, idx + needle.length),
      };
    }

    fromIndex = idx + 1;
  }

  return null;
}

function normalizeTargetUrl(href, siteUrl) {
  if (!href || typeof href !== 'string') return '';
  let normalized = href.trim();
  if (siteUrl && normalized.startsWith(siteUrl)) {
    normalized = normalized.slice(siteUrl.length);
  }
  if (!normalized.startsWith('/')) return normalized;
  const withoutHash = normalized.split('#')[0].split('?')[0];
  return withoutHash.endsWith('/') ? withoutHash : `${withoutHash}/`;
}

function collectExistingLinks(node, existingUrls, siteUrl) {
  if (!node || typeof node !== 'object') return;
  if (node.type === 'element' && node.tagName === 'a' && typeof node.properties?.href === 'string') {
    const url = normalizeTargetUrl(node.properties.href, siteUrl);
    if (url) existingUrls.add(url);
  }
  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      collectExistingLinks(child, existingUrls, siteUrl);
    }
  }
}

function extractText(node) {
  if (!node || typeof node !== 'object') return '';
  if (node.type === 'text' && typeof node.value === 'string') return node.value;
  if (Array.isArray(node.children)) return node.children.map(extractText).join('');
  return '';
}

function findIntroParagraph(tree) {
  if (!tree || !Array.isArray(tree.children)) return null;
  for (const child of tree.children) {
    if (child?.type === 'element' && child.tagName === 'p') {
      if (extractText(child).trim().length > 0) {
        return child;
      }
    }
  }
  return null;
}

function resolveRulesForPost(currentSlug, config, postCatalog, siteUrl) {
  const resolved = [];

  const toResolvedRule = (rule, curated) => {
    const anchor = String(rule.anchor || '').trim();
    if (!anchor) return null;

    let targetUrl = '';
    let title = String(rule.title || '').trim();

    if (rule.targetSlug) {
      const targetSlug = String(rule.targetSlug).trim();
      if (!targetSlug || targetSlug === currentSlug) return null;
      const targetPost = postCatalog.get(targetSlug);
      if (!targetPost) return null;
      targetUrl = targetPost.url;
      if (!title) title = targetPost.title;
    } else if (rule.targetUrl) {
      targetUrl = normalizeTargetUrl(rule.targetUrl, siteUrl);
      if (!targetUrl) return null;
    } else {
      return null;
    }

    return {
      anchor,
      targetUrl,
      title,
      allowIntro: Boolean(rule.allowIntro),
      caseSensitive: Boolean(rule.caseSensitive),
      priority: Number(rule.priority) || 0,
      curated,
    };
  };

  for (const rule of config.links) {
    if (rule.sourceSlug !== currentSlug) continue;
    const item = toResolvedRule(rule, true);
    if (item) resolved.push(item);
  }

  const globalCandidates = [];
  for (const rule of config.globalRules) {
    if (Array.isArray(rule.excludeSlugs) && rule.excludeSlugs.includes(currentSlug)) {
      continue;
    }
    const item = toResolvedRule(rule, false);
    if (item) globalCandidates.push(item);
  }

  globalCandidates.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return b.anchor.length - a.anchor.length;
  });

  return [...resolved, ...globalCandidates];
}

export function createRehypeInternalLinks({ postsDir, configPath, siteUrl = 'https://www.nipao.com' }) {
  const postCatalog = loadPostCatalog(postsDir);
  const config = loadInternalLinksConfig(configPath);

  return function rehypeInternalLinks() {
    return (tree, file) => {
      if (!tree || !Array.isArray(tree.children)) return;

      const frontmatterSlug = file?.data?.astro?.frontmatter?.slug;
      const fallbackSlug = file?.path ? path.basename(file.path, '.md') : '';
      const currentSlug = String(frontmatterSlug || fallbackSlug || '').trim();
      if (!currentSlug) return;

      const rules = resolveRulesForPost(currentSlug, config, postCatalog, siteUrl);
      if (rules.length === 0) return;

      const usedTargets = new Set([`/posts/${currentSlug}/`]);
      collectExistingLinks(tree, usedTargets, siteUrl);

      const introParagraph = findIntroParagraph(tree);
      const linkedBlocks = new WeakSet();
      let injectedCount = 0;

      function tryInjectInTextNode(textNode, insideIntro, currentBlock) {
        if (injectedCount >= config.maxLinksPerPost) return null;
        if (currentBlock && linkedBlocks.has(currentBlock)) return null;

        for (const rule of rules) {
          if (usedTargets.has(rule.targetUrl)) continue;
          if (insideIntro && !rule.allowIntro) continue;

          const match = findAnchorMatch(textNode.value, rule.anchor, rule.caseSensitive);
          if (!match) continue;

          usedTargets.add(rule.targetUrl);
          injectedCount += 1;
          if (currentBlock) linkedBlocks.add(currentBlock);

          const nodes = [];
          if (match.start > 0) {
            nodes.push({ type: 'text', value: textNode.value.slice(0, match.start) });
          }
          nodes.push({
            type: 'element',
            tagName: 'a',
            properties: {
              href: rule.targetUrl,
              ...(rule.title ? { title: rule.title } : {}),
              'data-internal-link': 'true',
            },
            children: [{ type: 'text', value: match.matchedText }],
          });
          if (match.end < textNode.value.length) {
            nodes.push({ type: 'text', value: textNode.value.slice(match.end) });
          }
          return nodes;
        }

        return null;
      }

      function visit(node, insideIntro = false, currentBlock = null) {
        if (!node || typeof node !== 'object' || injectedCount >= config.maxLinksPerPost) return;
        if (!Array.isArray(node.children)) return;

        const nextInsideIntro = insideIntro || node === introParagraph;
        const nextBlock =
          node.type === 'element' && BLOCK_CONTAINERS.has(node.tagName) ? node : currentBlock;

        const nextChildren = [];
        for (const child of node.children) {
          if (injectedCount >= config.maxLinksPerPost) {
            nextChildren.push(child);
            continue;
          }

          if (child.type === 'text' && typeof child.value === 'string' && child.value.trim()) {
            const replacement = tryInjectInTextNode(child, nextInsideIntro, nextBlock);
            if (replacement) {
              nextChildren.push(...replacement);
              continue;
            }
          } else if (child.type === 'element' && !SKIP_TAGS.has(child.tagName)) {
            visit(child, nextInsideIntro, nextBlock);
          }

          nextChildren.push(child);
        }

        node.children = nextChildren;
      }

      visit(tree);
    };
  };
}
