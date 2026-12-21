import fs from 'node:fs';
import path from 'node:path';
import { loadInternalLinksConfig, loadPostCatalog } from '../src/lib/rehype-internal-links.mjs';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const POSTS_DIR = path.join(ROOT_DIR, 'src/content/posts');
const CONFIG_PATH = path.join(ROOT_DIR, 'src/data/internal-links.json');
const SITE_URL = (process.env.SITE_URL || 'https://www.nipao.com').replace(/\/+$/, '');

function parseArgs(argv) {
  const args = {
    gsc: '',
    minPos: 4,
    maxPos: 20,
    minImpressions: 10,
    json: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--gsc' && argv[i + 1]) {
      args.gsc = argv[i + 1];
      i += 1;
    } else if (token === '--min-pos' && argv[i + 1]) {
      args.minPos = Number(argv[i + 1]) || 4;
      i += 1;
    } else if (token === '--max-pos' && argv[i + 1]) {
      args.maxPos = Number(argv[i + 1]) || 20;
      i += 1;
    } else if (token === '--min-impressions' && argv[i + 1]) {
      args.minImpressions = Number(argv[i + 1]) || 10;
      i += 1;
    } else if (token === '--json') {
      args.json = true;
    }
  }
  return args;
}

function stripFencedCodeAndHeadings(markdown, { skipIntro = true } = {}) {
  const withoutCode = markdown
    .replace(/```[\s\S]*?```/g, '\n')
    .replace(/~~~[\s\S]*?~~~/g, '\n')
    .replace(/`[^`\n]+`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, ' ')
    .replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');

  const blocks = withoutCode
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean)
    .filter((b) => !/^#{1,6}\s+/.test(b))
    .filter((b) => !/^[-*_]{3,}$/.test(b))
    .filter((b) => !/^_?Exported on .+ from Cursor/i.test(b));

  const bodyBlocks = skipIntro && blocks.length > 1 ? blocks.slice(1) : blocks;
  return bodyBlocks.join('\n\n');
}

function extractManualInternalLinks(markdown) {
  const targets = new Set();
  const withoutCode = markdown.replace(/```[\s\S]*?```/g, ' ');
  const re = /\[[^\]]+\]\(((?:https?:\/\/www\.nipao\.com)?\/posts\/([a-z0-9-]+)\/?)\)/gi;
  for (const match of withoutCode.matchAll(re)) {
    targets.add(match[2]);
  }
  return targets;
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
    if ((!startsAscii || !isAsciiWordChar(before)) && (!endsAscii || !isAsciiWordChar(after))) {
      return text.slice(idx, idx + needle.length);
    }
    fromIndex = idx + 1;
  }
  return null;
}

function loadAllPostsRaw() {
  const catalog = loadPostCatalog(POSTS_DIR);
  const posts = [];
  const files = fs.readdirSync(POSTS_DIR).filter((f) => f.endsWith('.md')).sort();
  for (const file of files) {
    const raw = fs.readFileSync(path.join(POSTS_DIR, file), 'utf8');
    const match = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
    if (!match) continue;
    const fm = match[1];
    const body = match[2];
    const slug = fm.match(/^slug:\s*"?([^"\n]+)"?/m)?.[1]?.trim();
    if (!slug) continue;
    const meta = catalog.get(slug) || { slug, title: slug, url: `/posts/${slug}/` };
    posts.push({
      ...meta,
      body,
      searchableBody: stripFencedCodeAndHeadings(body, { skipIntro: true }),
      searchableWithIntro: stripFencedCodeAndHeadings(body, { skipIntro: false }),
      manualTargets: extractManualInternalLinks(body),
    });
  }
  return { posts, catalog };
}

function parseCsvLine(line) {
  const cells = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parseGscCsv(csvPath) {
  const raw = fs.readFileSync(csvPath, 'utf8').replace(/^\uFEFF/, '');
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const col = (candidates) => headers.findIndex((h) => candidates.some((c) => h.includes(c)));

  const queryIdx = col(['query', 'top queries', '查询', '搜索字词']);
  const pageIdx = col(['page', 'top pages', 'url', '网页']);
  const clicksIdx = col(['clicks', '点击']);
  const impIdx = col(['impressions', '展示']);
  const posIdx = col(['position', '排名']);

  const rows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cells = parseCsvLine(lines[i]);
    const pageRaw = pageIdx >= 0 ? cells[pageIdx] || '' : '';
    const slugMatch = pageRaw.match(/\/posts\/([a-z0-9-]+)\/?/i);
    rows.push({
      query: queryIdx >= 0 ? (cells[queryIdx] || '').trim() : '',
      page: pageRaw.trim(),
      slug: slugMatch ? slugMatch[1] : '',
      clicks: clicksIdx >= 0 ? Number(String(cells[clicksIdx] || '0').replace(/,/g, '')) || 0 : 0,
      impressions:
        impIdx >= 0 ? Number(String(cells[impIdx] || '0').replace(/,/g, '')) || 0 : 0,
      position: posIdx >= 0 ? Number(cells[posIdx]) || 0 : 0,
    });
  }
  return rows;
}

function inferTargetSlugForQuery(query, posts) {
  const lower = query.toLowerCase();
  let best = null;
  for (const post of posts) {
    let score = 0;
    if (post.title.toLowerCase().includes(lower)) score += 6;
    if (post.slug.replace(/-/g, ' ').includes(lower)) score += 4;
    if (post.searchableWithIntro.toLowerCase().includes(lower)) score += 2;
    if (score > 0 && (!best || score > best.score)) {
      best = { slug: post.slug, score };
    }
  }
  return best?.slug || '';
}

function runAudit() {
  const args = parseArgs(process.argv.slice(2));
  const { posts, catalog } = loadAllPostsRaw();
  const config = loadInternalLinksConfig(CONFIG_PATH);

  const inbound = new Map(posts.map((p) => [p.slug, []]));
  const outbound = new Map(posts.map((p) => [p.slug, []]));
  const warnings = [];

  for (const rule of config.links) {
    if (!catalog.has(rule.sourceSlug)) {
      warnings.push(`Curated rule has unknown sourceSlug: "${rule.sourceSlug}"`);
    }
    if (rule.targetSlug && !catalog.has(rule.targetSlug)) {
      warnings.push(`Curated rule has unknown targetSlug: "${rule.targetSlug}"`);
    }
    if (rule.sourceSlug && rule.targetSlug && rule.sourceSlug === rule.targetSlug) {
      warnings.push(`Curated rule self-links: "${rule.sourceSlug}"`);
    }
  }

  for (const rule of config.globalRules) {
    if (rule.targetSlug && !catalog.has(rule.targetSlug)) {
      warnings.push(`Global rule "${rule.anchor}" points to unknown targetSlug: "${rule.targetSlug}"`);
    }
  }

  for (const post of posts) {
    const usedTargets = new Set([post.slug, ...post.manualTargets]);
    for (const targetSlug of post.manualTargets) {
      if (catalog.has(targetSlug) && targetSlug !== post.slug) {
        outbound.get(post.slug).push({ targetSlug, anchor: '(manual)', mode: 'manual' });
        inbound.get(targetSlug).push({ sourceSlug: post.slug, anchor: '(manual)', mode: 'manual' });
      }
    }

    let injected = 0;
    const curatedRules = config.links.filter((r) => r.sourceSlug === post.slug);
    const globalRules = [...config.globalRules]
      .filter((r) => r.targetSlug !== post.slug && !(r.excludeSlugs || []).includes(post.slug))
      .sort((a, b) => (b.priority || 0) - (a.priority || 0) || b.anchor.length - a.anchor.length);

    for (const rule of curatedRules) {
      if (!rule.targetSlug || !catalog.has(rule.targetSlug)) continue;
      if (usedTargets.has(rule.targetSlug)) continue;
      const text = rule.allowIntro ? post.searchableWithIntro : post.searchableBody;
      const matched = findAnchorMatch(text, rule.anchor, Boolean(rule.caseSensitive));
      if (!matched) {
        warnings.push(
          `Curated rule did not match in "${post.slug}": anchor "${rule.anchor}" -> "${rule.targetSlug}"`
        );
        continue;
      }
      if (injected >= config.maxLinksPerPost) continue;
      usedTargets.add(rule.targetSlug);
      injected += 1;
      outbound.get(post.slug).push({ targetSlug: rule.targetSlug, anchor: matched, mode: 'curated' });
      inbound.get(rule.targetSlug).push({ sourceSlug: post.slug, anchor: matched, mode: 'curated' });
    }

    for (const rule of globalRules) {
      if (injected >= config.maxLinksPerPost) break;
      if (!rule.targetSlug || !catalog.has(rule.targetSlug)) continue;
      if (usedTargets.has(rule.targetSlug)) continue;
      const matched = findAnchorMatch(post.searchableBody, rule.anchor, Boolean(rule.caseSensitive));
      if (!matched) continue;
      usedTargets.add(rule.targetSlug);
      injected += 1;
      outbound.get(post.slug).push({ targetSlug: rule.targetSlug, anchor: matched, mode: 'global' });
      inbound.get(rule.targetSlug).push({ sourceSlug: post.slug, anchor: matched, mode: 'global' });
    }
  }

  const gscProposals = [];
  const gscPriorityPages = [];

  if (args.gsc) {
    const csvPath = path.resolve(process.cwd(), args.gsc);
    const rows = parseGscCsv(csvPath);

    for (const row of rows) {
      if (row.slug && row.position >= args.minPos && row.position <= args.maxPos && row.impressions >= args.minImpressions) {
        gscPriorityPages.push(row);
      }
    }

    const queryRows = rows
      .filter((r) => r.query && r.query.length >= 2 && r.impressions >= args.minImpressions)
      .filter((r) => r.position === 0 || (r.position >= 1 && r.position <= args.maxPos))
      .sort((a, b) => {
        const aPrime = a.position >= args.minPos && a.position <= args.maxPos ? 1 : 0;
        const bPrime = b.position >= args.minPos && b.position <= args.maxPos ? 1 : 0;
        if (bPrime !== aPrime) return bPrime - aPrime;
        return b.impressions - a.impressions;
      });

    const seenPairs = new Set();
    for (const row of queryRows) {
      const targetSlug = row.slug || inferTargetSlugForQuery(row.query, posts);
      if (!targetSlug || !catalog.has(targetSlug)) continue;

      for (const source of posts) {
        if (source.slug === targetSlug) continue;
        const alreadyLinked = outbound.get(source.slug).some((item) => item.targetSlug === targetSlug);
        if (alreadyLinked) continue;
        const pairKey = `${source.slug}->${targetSlug}`;
        if (seenPairs.has(pairKey)) continue;

        const matched = findAnchorMatch(source.searchableBody, row.query, false);
        if (!matched) continue;

        seenPairs.add(pairKey);
        gscProposals.push({
          sourceSlug: source.slug,
          anchor: matched,
          targetSlug,
          targetUrl: `${SITE_URL}/posts/${targetSlug}/`,
          query: row.query,
          position: row.position,
          impressions: row.impressions,
        });
      }
    }
  }

  if (args.json) {
    console.log(
      JSON.stringify(
        {
          totalPosts: posts.length,
          maxLinksPerPost: config.maxLinksPerPost,
          warnings,
          links: posts.map((p) => ({
            slug: p.slug,
            outbound: outbound.get(p.slug),
            inbound: inbound.get(p.slug),
          })),
          gscPriorityPages,
          gscProposals,
        },
        null,
        2
      )
    );
    return;
  }

  console.log(`\n=== NIPAO Contextual Internal Links Audit (${posts.length} posts) ===\n`);

  if (warnings.length > 0) {
    console.log('Warnings:');
    for (const w of warnings) console.log(`  - [WARN] ${w}`);
    console.log('');
  } else {
    console.log('Config validation: OK (0 broken or unmatched curated rules)\n');
  }

  console.log('| Post Slug | In | Out | Active Contextual Links |');
  console.log('|---|---:|---:|---|');
  for (const post of posts) {
    const inCount = inbound.get(post.slug).length;
    const outList = outbound.get(post.slug);
    const summary =
      outList.length > 0
        ? outList.map((item) => `"${item.anchor}" -> ${item.targetSlug} (${item.mode})`).join('; ')
        : '—';
    console.log(`| ${post.slug} | ${inCount} | ${outList.length} | ${summary} |`);
  }

  const orphans = posts.filter((p) => inbound.get(p.slug).length === 0);
  console.log(
    `\nContextual inbound coverage: ${posts.length - orphans.length}/${posts.length} posts have >=1 contextual inbound link.`
  );

  if (args.gsc) {
    console.log(`\n=== GSC Opportunity Proposals (Position ${args.minPos}-${args.maxPos}, Impressions >= ${args.minImpressions}) ===\n`);
    if (gscProposals.length === 0) {
      console.log('No direct verbatim anchor matches found in existing post bodies for these GSC queries.');
    } else {
      console.log('| Source Post | Anchor | Target URL | Target Query & Position |');
      console.log('|---|---|---|---|');
      for (const p of gscProposals) {
        console.log(
          `| ${p.sourceSlug} | ${p.anchor} | ${p.targetUrl} | "${p.query}" (pos ${p.position}, imp ${p.impressions}) |`
        );
      }
      console.log('\nSuggested JSON snippets for src/data/internal-links.json:');
      console.log(
        JSON.stringify(
          gscProposals.map((p) => ({
            sourceSlug: p.sourceSlug,
            anchor: p.anchor,
            targetSlug: p.targetSlug,
            reason: `GSC query "${p.query}" (pos ${p.position}, imp ${p.impressions})`,
          })),
          null,
          2
        )
      );
    }
  } else {
    console.log('\nTip: Export Google Search Console CSV and run:');
    console.log('  pnpm seo:links -- --gsc path/to/gsc-export.csv --min-pos 4 --max-pos 20\n');
  }

  if (warnings.length > 0) {
    process.exitCode = 1;
  }
}

runAudit();
