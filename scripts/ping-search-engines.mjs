import fs from 'node:fs/promises';
import path from 'node:path';

const SITE_URL = (process.env.SITE_URL || 'https://blog.nipao.com').replace(/\/+$/, '');
const HOST = new URL(SITE_URL).hostname;
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || '7f9b4e2a8c1d6f30b5a2e9c4d8f1a6b3';
const BAIDU_PUSH_TOKEN = process.env.BAIDU_PUSH_TOKEN || '';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const POSTS_DIR = path.join(ROOT_DIR, 'src/content/posts');

async function collectUrls() {
  const prefixes = ['', '/zh', '/zh-hk'];
  const urls = new Set();
  for (const prefix of prefixes) {
    urls.add(`${SITE_URL}${prefix}/`);
    urls.add(`${SITE_URL}${prefix}/blog/`);
    urls.add(`${SITE_URL}${prefix}/archive/`);
    urls.add(`${SITE_URL}${prefix}/about/`);
  }

  try {
    const files = (await fs.readdir(POSTS_DIR)).filter((f) => f.endsWith('.md'));
    for (const file of files) {
      const content = await fs.readFile(path.join(POSTS_DIR, file), 'utf8');
      const fm = content.match(/^---\s*\n([\s\S]*?)\n---/);
      if (!fm) continue;
      const slug = fm[1].match(/^slug:\s*"?([^"\n]+)"?/m)?.[1]?.trim();
      const catSlug = fm[1].match(/^categorySlug:\s*"?([^"\n]+)"?/m)?.[1]?.trim();
      if (slug) urls.add(`${SITE_URL}/posts/${slug}/`);
      if (catSlug) {
        for (const prefix of prefixes) {
          urls.add(`${SITE_URL}${prefix}/category/${catSlug}/`);
        }
      }
    }
  } catch (err) {
    console.warn('Failed to scan posts directory:', err.message);
  }

  return Array.from(urls);
}

async function pingIndexNow(urlList) {
  const payload = {
    host: HOST,
    key: INDEXNOW_KEY,
    keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
    urlList,
  };

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  });

  if (res.ok || res.status === 202) {
    console.log(`IndexNow submitted ${urlList.length} URLs (HTTP ${res.status}).`);
  } else {
    const text = await res.text().catch(() => '');
    console.warn(`IndexNow returned HTTP ${res.status}: ${text.slice(0, 200)}`);
  }
}

async function pingBaidu(urlList) {
  if (!BAIDU_PUSH_TOKEN) {
    console.log('BAIDU_PUSH_TOKEN not set; skipping Baidu URL push.');
    return;
  }

  const endpoint = `http://data.zz.baidu.com/urls?site=${encodeURIComponent(SITE_URL)}&token=${encodeURIComponent(BAIDU_PUSH_TOKEN)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: urlList.join('\n'),
    signal: AbortSignal.timeout(15000),
  });

  const text = await res.text().catch(() => '');
  console.log(`Baidu push HTTP ${res.status}: ${text.slice(0, 300)}`);
}

async function main() {
  const urlList = await collectUrls();
  console.log(`Collected ${urlList.length} canonical URLs for ${SITE_URL}.`);
  await pingIndexNow(urlList).catch((err) => console.warn(`IndexNow error: ${err.message}`));
  await pingBaidu(urlList).catch((err) => console.warn(`Baidu push error: ${err.message}`));
}

main();
