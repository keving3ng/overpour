const worker = /** @type {ServiceWorkerGlobalScope} */ (/** @type {unknown} */ (self));
const CACHE_NAME = 'overpour-shell-v13';
const SLOW_NETWORK_MS = 3000;
const SERVER_ERROR = 500;
const CORE_ASSETS = ['/', '/manifest.webmanifest', '/icon.svg', '/favicon.ico'];

/**
 * @param {URL} url
 */
function isCacheFirst(url) {
  return url.pathname.startsWith('/assets/') || CORE_ASSETS.includes(url.pathname);
}

/** @param {string} html @returns {string[]} */
function bundledAssets(html) {
  return [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].flatMap(match => match[1] ?? []);
}

/** @param {Response} response @returns {boolean} */
function isAssetFile(response) {
  return response.ok && !response.headers.get('content-type')?.startsWith('text/html');
}

/** @param {Cache} cache @param {string} asset */
async function cacheAsset(cache, asset) {
  const response = await fetch(asset, { cache: 'reload' });
  if (!isAssetFile(response)) throw new Error(`Could not cache ${asset}: ${response.status}`);
  await cache.put(asset, response);
}

/** @param {Cache} cache @param {Response} page */
async function cacheBundle(cache, page) {
  const html = await page.clone().text();
  for (const asset of bundledAssets(html)) {
    if (!await cache.match(asset)) await cacheAsset(cache, asset);
  }
}

/** @param {Cache} cache @param {Response} page */
async function cacheShell(cache, page) {
  await cacheBundle(cache, page);
  await cache.put('/', page);
}

/** @param {Cache} cache @param {Response} page @returns {Promise<boolean>} */
async function canOpen(cache, page) {
  if (!page.ok) return page.status < SERVER_ERROR;
  try {
    await cacheBundle(cache, page);
    return true;
  } catch (error) {
    const isDiskFull = error instanceof DOMException && error.name === 'QuotaExceededError';
    if (!isDiskFull) console.warn('The new version is not complete yet', error);
    return isDiskFull;
  }
}

/** @param {Promise<void>} saving */
function warnIfNotSaved(saving) {
  return saving.catch(error => console.warn('Could not save for offline use', error));
}

/** @param {number} waitMs @returns {Promise<null>} */
function giveUpAfter(waitMs) {
  return new Promise(resolve => { setTimeout(() => resolve(null), waitMs); });
}

/** @param {FetchEvent} event @param {boolean} isHome @returns {Promise<Response>} */
async function answerNavigation(event, isHome) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match('/');
  const network = fetch(event.request, { cache: 'no-store' });
  /** @param {Response} page */
  const saveHome = page => {
    if (page.ok && isHome) event.waitUntil(warnIfNotSaved(cacheShell(cache, page.clone())));
    return page;
  };
  if (!cached) return network.then(saveHome).catch(() => Response.error());
  const complete = network.then(async page => await canOpen(cache, page) ? saveHome(page) : null).catch(() => null);
  event.waitUntil(complete);
  return await Promise.race([complete, giveUpAfter(SLOW_NETWORK_MS)]) ?? cached;
}

/** @param {FetchEvent} event @returns {Promise<Response>} */
async function answerCacheFirst(event) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(event.request, { ignoreVary: true });
  if (cached) return cached;
  try {
    const response = await fetch(event.request, { cache: 'reload' });
    if (isAssetFile(response)) event.waitUntil(warnIfNotSaved(cache.put(event.request, response.clone())));
    return response;
  } catch {
    return Response.error();
  }
}

worker.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const page = await fetch('/', { cache: 'reload' });
    if (!page.ok) throw new Error('Could not cache the app shell');
    await cacheShell(cache, page);
    await Promise.all(CORE_ASSETS.slice(1).map(asset => warnIfNotSaved(cacheAsset(cache, asset))));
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

  if (request.mode === 'navigate') event.respondWith(answerNavigation(event, url.pathname === '/'));
  else if (isCacheFirst(url)) event.respondWith(answerCacheFirst(event));
});
