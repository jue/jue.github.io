import fs from 'node:fs/promises';
import path from 'node:path';

const SITE_URL = (process.env.SITE_URL || 'https://www.nipao.com').replace(/\/+$/, '');
const HOST = new URL(SITE_URL).hostname;
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || '7f9b4e2a8c1d6f30b5a2e9c4d8f1a6b3';
const BAIDU_PUSH_TOKEN = process.env.BAIDU_PUSH_TOKEN || '';
const WAIT_FOR_DEPLOY = process.argv.includes('--wait-deploy');

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const POSTS_DIR = path.join(ROOT_DIR, 'src/content/posts');

async function collectUrlsAndLatestSlug() {
  const prefixes = ['', '/zh', '/zh-hk'];
  const urls = new Set();
  for (const prefix of prefixes) {
    urls.add(`${SITE_URL}${prefix}/`);
    urls.add(`${SITE_URL}${prefix}/blog/`);
    urls.add(`${SITE_URL}${prefix}/archive/`);
    urls.add(`${SITE_URL}${prefix}/about/`);
  }

  let latestSlug = '';
  let latestTimestamp = 0;

  try {
    const files = (await fs.readdir(POSTS_DIR)).filter((f) => f.endsWith('.md'));
    for (const file of files) {
      const content = await fs.readFile(path.join(POSTS_DIR, file), 'utf8');
      const fm = content.match(/^---\s*\n([\s\S]*?)\n---/);
      if (!fm) continue;
      const slug = fm[1].match(/^slug:\s*"?([^"\n]+)"?/m)?.[1]?.trim();
      const catSlug = fm[1].match(/^categorySlug:\s*"?([^"\n]+)"?/m)?.[1]?.trim();
      const updated = fm[1].match(/^updated:\s*"?([^"\n]+)"?/m)?.[1]?.trim();
      const date = fm[1].match(/^date:\s*"?([^"\n]+)"?/m)?.[1]?.trim();

      if (slug) {
        urls.add(`${SITE_URL}/posts/${slug}/`);
        const ts = Date.parse(updated || date || '');
        if (!Number.isNaN(ts) && ts >= latestTimestamp) {
          latestTimestamp = ts;
          latestSlug = slug;
        }
      }
      if (catSlug) {
        for (const prefix of prefixes) {
          urls.add(`${SITE_URL}${prefix}/category/${catSlug}/`);
        }
      }
    }
  } catch (err) {
    console.warn('Failed to scan posts directory:', err.message);
  }

  return { urlList: Array.from(urls), latestSlug };
}

async function waitForLiveDeployment(latestSlug) {
  if (!WAIT_FOR_DEPLOY || !latestSlug) return;
  const targetUrl = `${SITE_URL}/posts/${latestSlug}/`;
  const maxAttempts = 9;
  const intervalMs = 10000;

  console.log(`Waiting for live deployment of ${targetUrl} before pinging search engines...`);
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const res = await fetch(targetUrl, {
        method: 'HEAD',
        headers: { 'Cache-Control': 'no-cache' },
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        console.log(`Confirmed ${targetUrl} is live (HTTP ${res.status}) on attempt ${attempt}.`);
        return;
      }
    } catch {
      // Retry while deployment is still propagating
    }
    if (attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, intervalMs));
    }
  }
  console.log('Deployment check timed out after 90s; proceeding with search engine ping.');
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
  const { urlList, latestSlug } = await collectUrlsAndLatestSlug();
  console.log(`Collected ${urlList.length} canonical URLs for ${SITE_URL}.`);
  await waitForLiveDeployment(latestSlug);
  await pingIndexNow(urlList).catch((err) => console.warn(`IndexNow error: ${err.message}`));
  await pingBaidu(urlList).catch((err) => console.warn(`Baidu push error: ${err.message}`));
}

main();
