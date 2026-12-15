/// <reference lib="webworker" />
const worker = /** @type {ServiceWorkerGlobalScope} */ (/** @type {unknown} */ (self));
const CACHE_NAME = 'overpour-shell-v9';
const CORE_ASSETS = ['/', '/manifest.webmanifest', '/icon.svg', '/favicon.ico'];

/**
 * Only the app shell and Vite's content-hashed /assets/ files are answered from the cache. Everything else, notably
 * /api/pours/today and /version.json (POUR-56), goes straight to the network so it is never stored or served stale.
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
        // Optional asset: it is fetched on the next online visit, so log and keep installing.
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
        // Bypass the HTTP cache; Cache Storage still supplies offline fallback.
        const response = await fetch(request, { cache: 'no-store' });
        // Only the shell itself refreshes the cached shell: a /r/<id> recipe page (POUR-46) carries that recipe's title and preview tags.
        if (response.ok && url.pathname === '/') await cache.put('/', response.clone());
        return response;
      } catch {
        // Offline, every page (including a /r/<id> link) gets the shell, which reads the path and opens the recipe.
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
