/**
 * 墨记 Blog 的 Service Worker（PWA 离线支持）
 * ---------------------------------------------------------------------------
 * 策略：
 *  - 预缓存核心静态资源（图标、头像、manifest）与首页 HTML
 *  - 页面导航：网络优先，失败时回退缓存的 index.html（SPA 路由离线可用）
 *  - 其他同源 GET 资源：缓存优先并后台更新（Stale-While-Revalidate）
 *  - 跨域请求不拦截，POST/PUT/DELETE 等非 GET 请求直接放行
 *
 * 发布新版本时请同步修改 CACHE_VERSION，以清理旧缓存。
 */
const CACHE_VERSION = 'moji-blog-v1';

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/favicon.svg',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
  '/avatars/default.svg',
  '/avatars/admin.svg',
  '/avatars/demo.svg',
  '/avatars/pigstar.svg',
  '/avatars/luna.svg',
  '/avatars/chen.svg',
];

/** 安装：预缓存核心资源并立即接管 */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

/** 激活：删除旧版本缓存并接管未受控页面 */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // 只处理同源 GET 请求
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/sw.js') return;

  // 页面导航：网络优先，离线回退到缓存的首页
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put('/index.html', copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match('/index.html');
          return cached || (await caches.match('/')) || Response.error();
        }),
    );
    return;
  }

  // 静态资源：缓存优先，同时后台刷新
  event.respondWith(
    caches.match(request).then(async (cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => null);
      return cached || (await network) || Response.error();
    }),
  );
});
