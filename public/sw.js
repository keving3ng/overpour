const worker = /** @type {ServiceWorkerGlobalScope} */ (/** @type {unknown} */ (self));
const CACHE_NAME = 'overpour-shell-v10';
const CORE_ASSETS = ['/', '/manifest.webmanifest', '/icon.svg', '/favicon.ico'];

/**
 * @param {URL} url
 */
function isCacheFirst(url) {
  return url.pathname.startsWith('/assets/') || CORE_ASSETS.includes(url.pathname);
}

worker.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const page = await fetch('/', { cache: 'reload' });
    if (!page.ok) throw new Error('Could not cache the app shell');
    await cache.put('/', page.clone());
    const html = await page.clone().text();
    const bundledAssets = [...html.matchAll(/(?:src|href)="(\/assets\/[^\"]+)"/g)].flatMap(match => match[1] ?? []);
    for (const asset of [...CORE_ASSETS.slice(1), ...bundledAssets]) {
      try {
        const response = await fetch(asset, { cache: 'reload' });
        if (response.ok) await cache.put(asset, response);
      } catch (error) {
        console.warn(`Could not precache ${asset}`, error);
      }
    }
    await worker.skipWaiting();
  })());
});

worker.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('overpour-') && key !== CACHE_NAME).map(key => caches.delete(key)));
    await worker.clients.claim();
  })());
});

worker.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== worker.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request, { cache: 'no-store' });
        if (response.ok && url.pathname === '/') await cache.put('/', response.clone());
        return response;
      } catch {
        return (await cache.match('/')) || Response.error();
      }
    })());
    return;
  }

  if (!isCacheFirst(url)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch {
      return Response.error();
    }
  })());
});
