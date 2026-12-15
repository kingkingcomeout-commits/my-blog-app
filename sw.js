/**
 * 墨记 Blog 的 Service Worker（PWA 离线支持）
 * ---------------------------------------------------------------------------
 * 策略：
 *  - 预缓存核心静态资源（图标、头像、manifest）与首页 HTML
 *  - 页面导航：网络优先，失败时回退缓存的 index.html（SPA 路由离线可用）
 *  - 其他同源 GET 资源：缓存优先并后台更新（Stale-While-Revalidate）
 *  - mockAPI 的 GET 数据请求：网络优先，成功时写回缓存，离线时用最后一次数据兜底，
 *    让已访问过的用户可以在断网时继续阅读文章；POST/PUT/DELETE 等写请求不缓存
 *  - 首次访问时页面会发送 CACHE_API_DATA 消息，主动把用户与文章列表写入缓存，
 *    这样第一次打开后立刻断网也能看到数据（Service Worker 接管前的首轮请求无法被拦截）
 *  - 其他跨域请求（如外链头像）以及非 GET 请求直接放行
 *
 * 发布新版本时请同步修改 CACHE_VERSION，以清理旧缓存。
 */
const CACHE_VERSION = 'moji-blog-v3';

// 兼容根路径部署（/）与 GitHub Pages 项目子路径部署（/my-blog-app/）：
// self.registration.scope 是 Service Worker 的生效范围，始终以 / 结尾。
const BASE_PATH = new URL(self.registration.scope).pathname;
const INDEX_URL = `${BASE_PATH}index.html`;

const PRECACHE_URLS = [
  BASE_PATH,
  INDEX_URL,
  `${BASE_PATH}favicon.svg`,
  `${BASE_PATH}manifest.webmanifest`,
  `${BASE_PATH}icons/icon-192.png`,
  `${BASE_PATH}icons/icon-512.png`,
  `${BASE_PATH}icons/apple-touch-icon.png`,
  `${BASE_PATH}avatars/default.svg`,
  `${BASE_PATH}avatars/admin.svg`,
  `${BASE_PATH}avatars/demo.svg`,
  `${BASE_PATH}avatars/pigstar.svg`,
  `${BASE_PATH}avatars/luna.svg`,
  `${BASE_PATH}avatars/chen.svg`,
];

/**
 * 预缓存当前构建产物（带 hash 的 JS/CSS）。
 * 这些文件名每次构建都会变化，无法写死在 public/sw.js 里，因此在 install 阶段
 * 读取 index.html 中的 /assets/... 引用并加入缓存。这样用户第一次打开页面后
 * 即使 Service Worker 尚未接管首轮资源请求，断网刷新也能加载完整的应用外壳。
 * 同时兼容 base=/ 和 base=/my-blog-app/：资源 URL 以实际构建出的路径为准，
 * 再转换成同源绝对地址写入缓存，避免子路径部署时匹配不到。
 */
async function cacheBuildAssets(cache) {
  try {
    const response = await fetch(INDEX_URL, { cache: 'reload' });
    if (!response.ok) return;
    const html = await response.text();
    const assetUrls = [...html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+)"/g)]
      .map((match) => new URL(match[1], self.location.origin).href);
    if (assetUrls.length > 0) {
      await cache.addAll([...new Set(assetUrls)]);
    }
  } catch {
    // 构建产物缓存失败时仍允许 Service Worker 安装，在线访问不受影响
  }
}

/** 安装：预缓存核心资源、当前构建产物并立即接管 */
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_VERSION);
      await cache.addAll(PRECACHE_URLS);
      await cacheBuildAssets(cache);
      await self.skipWaiting();
    })(),
  );
});

/**
 * 接收页面的缓存预热消息。
 * 首次访问时 Service Worker 尚未接管页面，AuthContext / PostContext 的首轮
 * mockAPI 请求没有被 fetch 事件拦截；激活后页面会请求这里补拉一次用户和文章
 * 列表，使首次访问的数据随后也能离线读取。
 * 只接受 mockAPI 的 GET JSON 资源，避免被当作任意跨域内容缓存代理。
 */
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'CACHE_API_DATA') return;
  const urls = Array.isArray(event.data.urls) ? event.data.urls : [];

  event.waitUntil(
    caches.open(CACHE_VERSION).then(async (cache) => {
      await Promise.all(urls.map(async (url) => {
        try {
          const parsed = new URL(url);
          if (parsed.protocol !== 'https:' || !parsed.hostname.endsWith('.mockapi.io')) return;
          const response = await fetch(parsed.href);
          if (response.ok) await cache.put(parsed.href, response.clone());
        } catch {
          // 预热失败不影响页面正常使用，下一次在线请求仍会写入缓存
        }
      }));
    }),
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

  // 只处理 GET 请求；写操作直接交给网络
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // mockAPI 数据：网络优先，成功时写入同一缓存，断网时回退到上一次成功响应
  if (url.protocol === 'https:' && url.hostname.endsWith('.mockapi.io')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        // ignoreVary：部分接口/静态响应带 Vary: Origin，而缓存时与重放时的
        // 请求头可能不同，忽略 Vary 才能稳定命中同一 URL 的缓存
        .catch(async () => (await caches.match(request, { ignoreVary: true })) || Response.error()),
    );
    return;
  }

  // 其余跨域请求（例如用户自行填写的外链头像）交回浏览器处理
  if (url.origin !== self.location.origin) return;
  if (url.pathname === `${BASE_PATH}sw.js`) return;

  // 页面导航：网络优先，离线回退到缓存的首页
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(INDEX_URL, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(INDEX_URL, { ignoreVary: true });
          return cached
            || (await caches.match(BASE_PATH, { ignoreVary: true }))
            || Response.error();
        }),
    );
    return;
  }

  // 静态资源：缓存优先，同时后台刷新
  event.respondWith(
    // 同样忽略 Vary：Vite preview / 静态服务器会给资源响应加 Vary: Origin，
    // 若按请求头严格匹配，离线刷新页面时模块脚本可能取不到缓存而报 ERR_FAILED
    caches.match(request, { ignoreVary: true }).then(async (cached) => {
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
