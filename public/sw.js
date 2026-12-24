const worker = /** @type {ServiceWorkerGlobalScope} */ (/** @type {unknown} */ (self));
const CACHE_NAME = 'overpour-shell-v13';
const SLOW_NETWORK_MS = 3000;
const CLIENT_ERROR = 400;
const NOT_FOUND = 404;
const CORE_ASSETS = ['/', '/manifest.webmanifest', '/icon.svg', '/favicon.ico'];
const NETWORK_ONLY_FILES = ['/version.json'];
const NETWORK_ONLY_PREFIX = '/api/';

/**
 * @param {URL} url
 */
function isNetworkOnly(url) {
  return NETWORK_ONLY_FILES.includes(url.pathname) || url.pathname.startsWith(NETWORK_ONLY_PREFIX);
}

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

/** @param {string} asset @returns {Promise<Response>} */
async function downloadAsset(asset) {
  const response = await fetch(asset, { cache: 'reload' });
  if (!isAssetFile(response)) throw new Error(`Could not download ${asset}: ${response.status}`);
  await response.clone().arrayBuffer();
  return response;
}

/** @param {Cache} cache @param {string} asset */
async function cacheAsset(cache, asset) {
  await cache.put(asset, await downloadAsset(asset));
}

/** @param {Cache} cache @param {string[]} keep */
async function removeOtherAssets(cache, keep) {
  const stale = (await cache.keys()).map(request => new URL(request.url).pathname).filter(path => path.startsWith('/assets/') && !keep.includes(path));
  await Promise.all(stale.map(path => cache.delete(path)));
}

/** @param {Cache} cache @param {Response} page */
async function cacheShell(cache, page) {
  const html = await page.clone().text();
  const assets = bundledAssets(html);
  for (const asset of assets) {
    if (!await cache.match(asset)) await cacheAsset(cache, asset);
  }
  const previous = await cache.match('/');
  const previousAssets = previous ? bundledAssets(await previous.text()) : [];
  await cache.put('/', page);
  if (previousAssets.join() === assets.join()) return;
  await removeOtherAssets(cache, [...assets, ...previousAssets]);
}

/** @param {Cache} cache @param {string} asset */
async function downloadIfMissing(cache, asset) {
  if (await cache.match(asset)) return;
  const response = await downloadAsset(asset);
  await warnIfNotSaved(cache.put(asset, response));
}

/** @param {Response} response @returns {boolean} */
function isPage(response) {
  return response.headers.get('content-type')?.startsWith('text/html') ?? false;
}

/** @param {Response} answer @returns {boolean} */
function isShownAsItIs(answer) {
  return answer.status < CLIENT_ERROR || answer.status === NOT_FOUND;
}

/** @param {Cache} cache @param {Response} answer @returns {Promise<boolean>} */
async function canOpen(cache, answer) {
  if (!answer.ok || !isPage(answer)) return isShownAsItIs(answer);
  try {
    const html = await answer.clone().text();
    await Promise.all(bundledAssets(html).map(asset => downloadIfMissing(cache, asset)));
    return true;
  } catch (error) {
    console.warn('The new version could not be downloaded yet', error);
    return false;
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

/** @returns {Promise<Cache | null>} */
async function openCache() {
  try {
    return await caches.open(CACHE_NAME);
  } catch (error) {
    console.warn('Offline storage is unavailable; using the network', error);
    return null;
  }
}

/** @param {Cache} cache @param {string} pageHtml */
async function refreshShellIfNewRelease(cache, pageHtml) {
  const shell = await cache.match('/');
  const shellHtml = shell ? await shell.text() : '';
  if (bundledAssets(shellHtml).join() === bundledAssets(pageHtml).join()) return;
  const home = await fetch('/', { cache: 'no-store' });
  if (home.ok && isPage(home)) await cacheShell(cache, home);
}

/** @param {FetchEvent} event @param {boolean} isHome @returns {Promise<Response>} */
async function answerNavigation(event, isHome) {
  const cache = await openCache();
  if (!cache) return fetch(event.request, { cache: 'no-store' }).catch(() => Response.error());
  const cached = await cache.match('/');
  const network = fetch(event.request, { cache: 'no-store' });
  /** @param {Response} page */
  const saveHome = page => {
    if (page.ok && isHome) event.waitUntil(warnIfNotSaved(cacheShell(cache, page.clone())));
    return page;
  };
  if (!cached) return network.then(saveHome).catch(() => Response.error());
  const complete = network.then(async page => {
    if (!await canOpen(cache, page)) return null;
    if (!isHome && page.ok && isPage(page)) event.waitUntil(warnIfNotSaved(page.clone().text().then(html => refreshShellIfNewRelease(cache, html))));
    return saveHome(page);
  }).catch(() => null);
  event.waitUntil(complete);
  return await Promise.race([complete, giveUpAfter(SLOW_NETWORK_MS)]) ?? cached;
}

/** @param {FetchEvent} event @returns {Promise<Response>} */
async function answerCacheFirst(event) {
  const cache = await openCache();
  if (!cache) return fetch(event.request, { cache: 'reload' }).catch(() => Response.error());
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
  if (request.method !== 'GET' || url.origin !== worker.location.origin || isNetworkOnly(url)) return;

  if (request.mode === 'navigate') event.respondWith(answerNavigation(event, url.pathname === '/'));
  else if (isCacheFirst(url)) event.respondWith(answerCacheFirst(event));
});
