import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const POSTS_DIR = path.join(ROOT_DIR, 'src/content/posts');
const OG_POSTS_DIR = path.join(ROOT_DIR, 'public/images/og');
const DEFAULT_OG_PATH = path.join(ROOT_DIR, 'public/og-default.png');

const FONT_SANS =
  "'PingFang SC', 'Noto Sans CJK SC', 'WenQuanYi Zen Hei', 'Microsoft YaHei', system-ui, -apple-system, sans-serif";
const FONT_MONO =
  "'SFMono-Regular', 'JetBrains Mono', 'WenQuanYi Zen Hei Mono', Menlo, Consolas, monospace";

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function stripMarkdownTitle(title) {
  return String(title || '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function charVisualUnits(ch) {
  const code = ch.codePointAt(0) || 0;
  if (/\s/.test(ch)) return 0.32;
  if (code <= 0x007f) {
    if (/[mwMW@%]/.test(ch)) return 0.78;
    if (/[ilI1.,:;|!'`()[\]]/.test(ch)) return 0.36;
    if (/[A-Z]/.test(ch)) return 0.64;
    return 0.54;
  }
  return 1.0;
}

const NO_LINE_START_RE = /^[，。、：；？！）》】”’,.!?:;%)\]}]/;

function wrapTextLines(text, maxUnitsPerLine, maxLines) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];

  // Tokenize into ASCII words/spaces or single CJK characters
  const tokens = clean.match(/[A-Za-z0-9_.$#+-]+|\s+|./gu) || [];
  const lines = [];
  let current = '';
  let currentUnits = 0;

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (!current && /^\s+$/.test(tok)) continue;

    let tokUnits = 0;
    for (const ch of tok) tokUnits += charVisualUnits(ch);

    if (
      current &&
      currentUnits + tokUnits > maxUnitsPerLine &&
      !NO_LINE_START_RE.test(tok)
    ) {
      if (lines.length === maxLines - 1) {
        // Truncate remaining on last allowed line
        let rest = current;
        let restUnits = currentUnits;
        for (const ch of tokens.slice(i).join('')) {
          const u = charVisualUnits(ch);
          if (restUnits + u > maxUnitsPerLine - 0.9) break;
          rest += ch;
          restUnits += u;
        }
        lines.push(`${rest.trimEnd()}…`);
        return lines;
      }
      lines.push(current.trimEnd());
      current = /^\s+$/.test(tok) ? '' : tok;
      currentUnits = /^\s+$/.test(tok) ? 0 : tokUnits;
    } else {
      current += tok;
      currentUnits += tokUnits;
    }
  }

  if (current.trim()) {
    lines.push(current.trimEnd());
  }
  return lines.slice(0, maxLines);
}

function buildWordmarkGroup(x, y, scale = 1.85) {
  return `
    <g transform="translate(${x}, ${y}) scale(${scale})" fill="none" shape-rendering="geometricPrecision">
      <path fill="#171717" d="M2.05 9.3H5.45V10.481A7.95 7.95 0 0 1 17.95 17V24.7H14.55V17A4.55 4.55 0 0 0 5.45 17V24.7H2.05Z"/>
      <rect x="20.65" y="9.3" width="3.4" height="15.4" fill="#171717"/>
      <circle cx="22.35" cy="4.1" r="2.15" fill="#D91636"/>
      <path fill="#171717" fill-rule="evenodd" d="M26.75 9.3H30.15V10.481A7.95 7.95 0 1 1 30.15 23.519V30.6H26.75ZM39.25 17A4.55 4.55 0 1 0 30.15 17A4.55 4.55 0 1 0 39.25 17Z"/>
      <path fill="#171717" fill-rule="evenodd" d="M57.4 9.3H60.8V24.7H57.4V23.519A7.95 7.95 0 1 1 57.4 10.481ZM57.4 17A4.55 4.55 0 1 0 48.3 17A4.55 4.55 0 1 0 57.4 17Z"/>
      <path fill="#171717" fill-rule="evenodd" d="M79.2 17A7.95 7.95 0 1 1 63.3 17A7.95 7.95 0 1 1 79.2 17ZM75.8 17A4.55 4.55 0 1 0 66.7 17A4.55 4.55 0 1 0 75.8 17Z"/>
    </g>
  `;
}

function buildCardChrome({ eyebrowLeft, eyebrowRight, footerLeft, footerRight, innerBody }) {
  return `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#EFECE5" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1200" height="630" fill="#F9F8F4"/>
  <rect width="1200" height="630" fill="url(#grid)"/>

  <rect x="46" y="44" width="1108" height="542" rx="28" fill="#FFFFFF" stroke="#E6E3DC" stroke-width="1.5"/>

  <text x="104" y="114" fill="#76746C" font-family="${FONT_MONO}" font-size="18" letter-spacing="2.4">${escapeXml(eyebrowLeft)}</text>
  <text x="1096" y="114" text-anchor="end" fill="#76746C" font-family="${FONT_MONO}" font-size="18" letter-spacing="1.2">${escapeXml(eyebrowRight)}</text>
  <line x1="104" y1="142" x2="1096" y2="142" stroke="#F0EEE8" stroke-width="1.5"/>

  ${innerBody}

  <line x1="104" y1="500" x2="1096" y2="500" stroke="#F0EEE8" stroke-width="1.5"/>
  <circle cx="112" cy="539" r="5.5" fill="#D91636"/>
  <text x="130" y="546" fill="#52504A" font-family="${FONT_SANS}" font-size="20" font-weight="500">${escapeXml(footerLeft)}</text>
  <text x="1096" y="546" text-anchor="end" fill="#76746C" font-family="${FONT_MONO}" font-size="18" letter-spacing="0.8">${escapeXml(footerRight)}</text>
</svg>`;
}

function buildDefaultOgSvg() {
  const innerBody = `
    ${buildWordmarkGroup(100, 194, 3.25)}
    <text x="104" y="366" fill="#171717" font-family="${FONT_SANS}" font-size="44" font-weight="700">NIPAO 博客 · 项剑锋（项码士）的技术笔记</text>
    <text x="104" y="428" fill="#6E6C65" font-family="${FONT_SANS}" font-size="26">全栈开发 · 云原生自托管 · 独立 Web 工具 · AI 编程工作流</text>
  `;
  return buildCardChrome({
    eyebrowLeft: 'TECHNICAL NOTES · TOOLS · LAB',
    eyebrowRight: 'www.nipao.com/blog',
    footerLeft: '项剑锋（项码士） · Xiang Jianfeng',
    footerRight: 'https://www.nipao.com',
    innerBody,
  });
}

function buildPostOgSvg({ title, excerpt, category, dateStr, readingMinutes }) {
  const cleanTitle = stripMarkdownTitle(title);
  const titleLines = wrapTextLines(cleanTitle, 21.5, 2);
  const fontSize = titleLines.length === 1 ? 48 : 44;
  const lineHeight = 62;
  const titleStartY = titleLines.length === 1 ? 305 : 284;

  const titleSvg = titleLines
    .map(
      (line, idx) =>
        `<text x="104" y="${titleStartY + idx * lineHeight}" fill="#171717" font-family="${FONT_SANS}" font-size="${fontSize}" font-weight="700">${escapeXml(line)}</text>`
    )
    .join('\n    ');

  const excerptLines = wrapTextLines(excerpt || '', 38, 1);
  const excerptY = titleStartY + (titleLines.length - 1) * lineHeight + 58;
  const excerptSvg = excerptLines.length
    ? `<text x="104" y="${excerptY}" fill="#6E6C65" font-family="${FONT_SANS}" font-size="23">${escapeXml(excerptLines[0])}</text>`
    : '';

  const innerBody = `
    ${buildWordmarkGroup(101, 172, 1.85)}
    <rect x="268" y="182" width="1.5" height="28" fill="#E6E3DC"/>
    <text x="288" y="203" fill="#ED632D" font-family="${FONT_SANS}" font-size="20" font-weight="600">${escapeXml(category || 'Tech Talk')}</text>
    ${titleSvg}
    ${excerptSvg}
  `;

  const eyebrowLeft = `${(category || 'BLOG').toUpperCase()} · ${dateStr} · ${readingMinutes || 1} MIN READ`;

  return buildCardChrome({
    eyebrowLeft,
    eyebrowRight: 'www.nipao.com/blog',
    footerLeft: '项剑锋（项码士） · NIPAO 博客',
    footerRight: 'https://www.nipao.com',
    innerBody,
  });
}

function parseFrontmatterField(fm, key) {
  const re = new RegExp(`^${key}:\\s*(.+)$`, 'm');
  const raw = fm.match(re)?.[1]?.trim();
  if (!raw) return '';
  if ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))) {
    try {
      return JSON.parse(raw);
    } catch {
      return raw.slice(1, -1);
    }
  }
  return raw;
}

export async function generateAllOgImages({ quiet = false } = {}) {
  await fs.mkdir(OG_POSTS_DIR, { recursive: true });

  // 1. Regenerate default blog OG image with unified www.nipao.com branding
  const defaultSvg = buildDefaultOgSvg();
  await sharp(Buffer.from(defaultSvg)).png({ compressionLevel: 9 }).toFile(DEFAULT_OG_PATH);
  if (!quiet) console.log('Generated default OG image: public/og-default.png');

  // 2. Generate per-post OG images for posts without custom cover images
  let files = [];
  try {
    files = (await fs.readdir(POSTS_DIR)).filter((f) => f.endsWith('.md'));
  } catch {
    return { generated: 0 };
  }

  const activeOgFiles = new Set();
  let generatedCount = 0;

  for (const file of files) {
    const content = await fs.readFile(path.join(POSTS_DIR, file), 'utf8');
    const fmMatch = content.match(/^---\s*\n([\s\S]*?)\n---/);
    if (!fmMatch) continue;
    const fm = fmMatch[1];

    const slug = parseFrontmatterField(fm, 'slug');
    const cover = parseFrontmatterField(fm, 'cover');
    if (!slug || cover) continue;

    const title = parseFrontmatterField(fm, 'title');
    const excerpt = parseFrontmatterField(fm, 'excerpt');
    const category = parseFrontmatterField(fm, 'category') || 'Tech Talk';
    const rawDate = parseFrontmatterField(fm, 'date');
    const readingMinutes = Number(parseFrontmatterField(fm, 'readingMinutes')) || 1;
    const dateStr = rawDate ? String(rawDate).slice(0, 10) : '';

    const outName = `${slug}.png`;
    const outPath = path.join(OG_POSTS_DIR, outName);
    activeOgFiles.add(outName);

    const svg = buildPostOgSvg({
      title,
      excerpt,
      category,
      dateStr,
      readingMinutes,
    });
    await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(outPath);
    generatedCount += 1;
  }

  // 3. Prune stale OG PNGs
  const existingOg = await fs.readdir(OG_POSTS_DIR);
  for (const file of existingOg) {
    if (file.endsWith('.png') && !activeOgFiles.has(file)) {
      await fs.unlink(path.join(OG_POSTS_DIR, file));
      if (!quiet) console.log(`Removed stale OG image: public/images/og/${file}`);
    }
  }

  if (!quiet) {
    console.log(`Generated ${generatedCount} per-post 1200x630 OG images in public/images/og/.`);
  }
  return { generated: generatedCount };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  generateAllOgImages().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
