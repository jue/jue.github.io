const BLOG_HOSTS = new Set(['blog.nipao.com']);

const REWRITE_MAP = new Map([
  ['/', '/blog/'],
  ['/zh', '/zh/blog/'],
  ['/zh/', '/zh/blog/'],
  ['/zh-hk', '/zh-hk/blog/'],
  ['/zh-hk/', '/zh-hk/blog/'],
]);

export function middleware(context) {
  const { request, next, rewrite } = context;
  const url = new URL(request.url);

  if (BLOG_HOSTS.has(url.hostname.toLowerCase())) {
    const targetPath = REWRITE_MAP.get(url.pathname);
    if (targetPath) {
      return rewrite(`${targetPath}${url.search}`);
    }
  }

  return next();
}

export const config = {
  matcher: ['/', '/zh', '/zh/', '/zh-hk', '/zh-hk/'],
};
