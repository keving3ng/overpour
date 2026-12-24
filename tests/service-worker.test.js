import assert from 'node:assert/strict';
import test, { mock } from 'node:test';

const ORIGIN = 'https://overpour.cafe';
const SLOW_NETWORK_MS = 3000;
const SECOND_RELOAD_DELAY_MS = 2000;

/** @typedef {(pathname: string) => Response | Promise<Response>} Network */
/**
 * @typedef {object} WorkerEvent
 * @property {Request} request
 * @property {(response: Promise<Response>) => void} respondWith
 * @property {(work: Promise<unknown>) => void} waitUntil
 */

/** @type {Map<string, Map<string, Response>>} */
const stores = new Map();
/** @type {string[]} */
let networkHits = [];
/** @type {Map<string, RequestCache | undefined>} */
const cacheModes = new Map();
/** @type {Record<string, (event: WorkerEvent) => void>} */
const listeners = {};
let diskFull = false;
let diskBroken = false;
/** @type {Network} */
let network = pathname => new Response(`body of ${pathname}`);

/** @param {RequestInfo | URL} input */
const keyOf = input => new URL(input instanceof Request ? input.url : String(input), ORIGIN).pathname;
const fakeCaches = {
  /** @param {string} name */
  async open(name) {
    const store = stores.get(name) ?? new Map();
    stores.set(name, store);
    return {
      /** @param {RequestInfo} request */
      async match(request) { return store.get(keyOf(request))?.clone(); },
      /** @param {RequestInfo} request @param {Response} response */
      async put(request, response) {
        if (diskFull) throw new DOMException('Disk full', 'QuotaExceededError');
        if (diskBroken) throw new TypeError('Failed writing data to the file system');
        store.set(keyOf(request), response);
      },
      async keys() { return [...store.keys()].map(pathname => new Request(`${ORIGIN}${pathname}`)); },
      /** @param {RequestInfo} request */
      async delete(request) { return store.delete(keyOf(request)); },
    };
  },
};
Object.assign(globalThis, {
  self: {
    location: { origin: ORIGIN },
    skipWaiting: async () => {},
    /** @param {string} type @param {(event: WorkerEvent) => void} listener */
    addEventListener(type, listener) { listeners[type] = listener; },
  },
  caches: fakeCaches,
});
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  cacheModes.set(keyOf(input), init?.cache);
  networkHits.push(keyOf(input));
  return network(keyOf(input));
};
mock.method(console, 'warn', () => {});
test.after(() => { globalThis.fetch = realFetch; });
test.beforeEach(() => {
  stores.clear();
  networkHits = [];
  diskFull = false;
  diskBroken = false;
  network = pathname => new Response(`body of ${pathname}`);
});
await import('../public/sw.js');

/** @param {string} type @param {string} pathname @param {string} [mode] */
function dispatch(type, pathname, mode) {
  const request = new Request(`${ORIGIN}${pathname}`);
  if (mode) Object.defineProperty(request, 'mode', { value: mode });
  /** @type {Promise<Response> | null} */
  let answer = null;
  /** @type {Promise<unknown>[]} */
  const work = [];
  const listener = listeners[type];
  assert.ok(listener, `sw.js registers a ${type} listener`);
  listener({ request, respondWith: response => { answer = response; }, waitUntil: promise => { work.push(promise); } });
  const settled = async () => { for (const promise of work) await promise; };
  return { answer: /** @type {Promise<Response> | null} */ (answer), settled };
}

/** @param {string} pathname @param {string} [mode] */
async function get(pathname, mode) {
  const { answer, settled } = dispatch('fetch', pathname, mode);
  if (!answer) return null;
  const text = await (await answer).text();
  await settled();
  return text;
}
const install = () => dispatch('install', '/').settled();
/** @param {string} release */
const pageOf = release => `<link href="/assets/${release}.css"><script src="/assets/${release}.js"></script>`;
/** @param {string} release */
const pageResponse = release => new Response(pageOf(release), { headers: { 'content-type': 'text/html; charset=utf-8' } });
/** @param {string} release @param {string[]} [failing] @returns {Network} */
const releaseNetwork = (release, failing = []) => pathname => {
  if (failing.includes(pathname)) throw new TypeError('Failed to fetch');
  return pathname === '/' ? pageResponse(release) : new Response(`body of ${pathname}`);
};
const cachedPaths = () => [...stores.values()].flatMap(store => [...store.keys()]);
const offline = () => { throw new TypeError('Failed to fetch'); };

test('POUR-56 the pour counter and version file are never cached by the service worker', async () => {
  for (const pathname of ['/api/pours/today', '/version.json']) {
    for (let request = 0; request < 2; request++) assert.equal(await get(pathname), null, `${pathname} goes straight to the network`);
    assert.equal(cachedPaths().includes(pathname), false, `${pathname} is not stored`);
  }
});

test('POUR-108 opening the version file or the pour counter as a page goes to the network, never to the saved app', async () => {
  network = releaseNetwork('v1');
  await install();
  for (const pathname of ['/version.json', '/version.json?cb=1', '/api/pours/today']) {
    assert.equal(await get(pathname, 'navigate'), null, `${pathname} is not answered by the service worker`);
  }
});

test('hashed assets and shell files are still answered cache-first', async () => {
  for (const pathname of ['/assets/index-abc123.js', '/icon.svg']) {
    const first = await get(pathname);
    assert.equal(await get(pathname), first, `${pathname} is served from the cache the second time`);
    assert.equal(networkHits.filter(hit => hit === pathname).length, 1, `${pathname} hits the network once`);
  }
});

test('POUR-88 installing fails when a bundled asset cannot be saved, so the app never claims to be offline ready', async () => {
  for (const missing of ['/assets/v1.css', '/assets/v1.js']) {
    network = releaseNetwork('v1', [missing]);
    await assert.rejects(install(), `install succeeds without ${missing}`);
  }
  network = releaseNetwork('v1', ['/icon.svg']);
  await install();
  assert.ok(['/', '/assets/v1.css', '/assets/v1.js'].every(pathname => cachedPaths().includes(pathname)), 'a missing icon does not stop the install');
});

test('POUR-88 a new release replaces the saved page only once all its assets are saved', async () => {
  network = releaseNetwork('v1');
  await install();
  network = releaseNetwork('v2', ['/assets/v2.js']);
  assert.equal(await get('/', 'navigate'), pageOf('v1'), 'online, the saved page stays until the new one is complete (POUR-98)');
  network = offline;
  assert.equal(await get('/', 'navigate'), pageOf('v1'), 'offline, the last complete release still opens');
  network = releaseNetwork('v2');
  await get('/', 'navigate');
  network = offline;
  assert.equal(await get('/r/daily', 'navigate'), pageOf('v2'), 'a complete new release is used offline, on every address');
  assert.equal(await get('/assets/v2.js'), 'body of /assets/v2.js');
});

test('POUR-88 a full disk does not stop pages and assets from loading online', async () => {
  diskFull = true;
  network = releaseNetwork('v1');
  assert.equal(await get('/', 'navigate'), pageOf('v1'));
  assert.equal(await get('/assets/v1.js'), 'body of /assets/v1.js');
});

test('POUR-88 a stalled network shows the saved app after three seconds, and still saves the late answer', async t => {
  network = releaseNetwork('v1');
  await install();
  t.mock.timers.enable({ apis: ['setTimeout'] });
  /** @type {(response: Response) => void} */
  let arrive = () => {};
  network = pathname => pathname === '/' ? new Promise(resolve => { arrive = resolve; }) : new Response(`body of ${pathname}`);
  const { answer, settled } = dispatch('fetch', '/', 'navigate');
  await new Promise(resolve => { setImmediate(resolve); });
  t.mock.timers.tick(SLOW_NETWORK_MS);
  assert.equal(await (await answer)?.text(), pageOf('v1'));
  arrive(pageResponse('v2'));
  await settled();
  await new Promise(resolve => { setImmediate(resolve); });
  network = offline;
  assert.equal(await get('/', 'navigate'), pageOf('v2'));
});

test('POUR-89 a page sent in place of a missing asset is never saved as that asset', async () => {
  network = releaseNetwork('v1');
  await install();
  const fallbackPage = () => new Response(pageOf('v1'), { headers: { 'content-type': 'text/html; charset=utf-8' } });
  network = pathname => pathname === '/assets/v2.js' ? fallbackPage() : releaseNetwork('v2')(pathname);
  await get('/', 'navigate');
  await get('/assets/v2.js');
  assert.equal(cachedPaths().includes('/assets/v2.js'), false, 'the fallback page is not stored under the asset address');
  network = offline;
  assert.equal(await get('/', 'navigate'), pageOf('v1'), 'offline, the last complete release still opens');
  network = releaseNetwork('v2');
  assert.equal(await get('/assets/v2.js'), 'body of /assets/v2.js', 'the real file loads once it is there');
});

test('POUR-89 a missing asset is asked for past the browser cache, which may hold the fallback page for a year', async () => {
  await get('/assets/v2.js');
  assert.deepEqual(cacheModes.get('/assets/v2.js'), 'reload');
});

test('POUR-89 a server error shows the saved app, and shows the error only when nothing is saved', async () => {
  const failing = () => new Response('Bad gateway', { status: 502 });
  network = failing;
  assert.equal(await get('/', 'navigate'), 'Bad gateway');
  network = releaseNetwork('v1');
  await install();
  network = failing;
  assert.equal(await get('/r/daily', 'navigate'), pageOf('v1'));
});

test('POUR-98 a new page whose files do not arrive never replaces the saved app, and is used once they do', async t => {
  for (const pathname of ['/', '/r/daily']) {
    network = releaseNetwork('v1');
    await install();
    const pageAnswer = () => pageResponse('v2');
    const answers = {
      drop: () => { throw new TypeError('Failed to fetch'); },
      503: () => new Response('Unavailable', { status: 503 }),
    };
    for (const [how, answerAsset] of Object.entries(answers)) {
      network = requested => requested.startsWith('/assets/v2') ? answerAsset() : pageAnswer();
      assert.equal(await get(pathname, 'navigate'), pageOf('v1'), `${pathname}, ${how}`);
    }
    network = requested => requested.startsWith('/assets/') ? new Response(`body of ${requested}`) : pageAnswer();
    assert.equal(await get(pathname, 'navigate'), pageOf('v2'), `${pathname}, all files arrive`);
    stores.clear();
  }

  network = releaseNetwork('v1');
  await install();
  t.mock.timers.enable({ apis: ['setTimeout'] });
  network = requested => requested === '/' ? pageResponse('v2') : new Promise(() => {});
  const { answer } = dispatch('fetch', '/', 'navigate');
  for (let turn = 0; turn < 5; turn++) await new Promise(resolve => { setImmediate(resolve); });
  t.mock.timers.tick(SLOW_NETWORK_MS);
  assert.equal(await (await answer)?.text(), pageOf('v1'), 'a stalled file');
});

test('POUR-98 with a disk that cannot be written, a complete new release opens and one without its script does not', async () => {
  for (const breakDisk of [() => { diskFull = true; }, () => { diskBroken = true; }]) {
    diskFull = false;
    diskBroken = false;
    network = releaseNetwork('v1');
    await install();
    breakDisk();
    network = releaseNetwork('v2', ['/assets/v2.js']);
    assert.equal(await get('/', 'navigate'), pageOf('v1'), 'the script does not arrive');
    network = releaseNetwork('v2');
    assert.equal(await get('/', 'navigate'), pageOf('v2'), 'everything arrives');
  }
});

test('POUR-98 a missing page and a slow picture opened by themselves are still shown', async () => {
  network = releaseNetwork('v1');
  await install();
  network = () => new Response('Not found', { status: 404 });
  assert.equal(await get('/r/gone', 'navigate'), 'Not found');
  const picture = new Response(new ReadableStream({ start() {} }), { headers: { 'content-type': 'image/png' } });
  network = () => picture;
  const { answer } = dispatch('fetch', '/og-image.png', 'navigate');
  assert.equal(await answer, picture, 'the picture does not have to arrive first');
});

test('POUR-101 a refused, timed-out or rate-limited navigation shows the saved app instead of the error', async () => {
  network = releaseNetwork('v1');
  await install();
  for (const status of [403, 408, 429]) {
    network = () => new Response(`Error ${status}`, { status });
    assert.equal(await get('/r/daily', 'navigate'), pageOf('v1'), `answer ${status}`);
  }
});

test('POUR-102 assets of a replaced release are removed from the cache, so it does not grow with every release', async () => {
  network = releaseNetwork('v1');
  await install();
  await get('/assets/v1-lazy.js');
  for (const release of ['v2', 'v3']) {
    network = releaseNetwork(release);
    assert.equal(await get('/', 'navigate'), pageOf(release));
  }
  const assets = cachedPaths().filter(pathname => pathname.startsWith('/assets/')).sort();
  assert.deepEqual(assets, ['/assets/v2.css', '/assets/v2.js', '/assets/v3.css', '/assets/v3.js'], 'the newest release and the one before it are kept, so an open older page still has its files');
  network = offline;
  assert.equal(await get('/', 'navigate'), pageOf('v3'), 'offline, the newest release still opens');
  assert.equal(await get('/assets/v3.js'), 'body of /assets/v3.js');
});

test('POUR-112 a new release opened at a recipe address becomes the saved shell', async () => {
  network = releaseNetwork('v1');
  await install();
  network = pathname => (pathname.startsWith('/r/') ? pageResponse('v2') : releaseNetwork('v2')(pathname));
  const { answer, settled } = dispatch('fetch', '/r/tetsu', 'navigate');
  await answer;
  await settled();
  assert.equal(await stores.get('overpour-shell-v13').get('/').text(), pageOf('v2'));
});

test('POUR-113 when browser storage cannot be opened the app still loads from the network', async () => {
  const originalOpen = fakeCaches.open;
  fakeCaches.open = async () => { throw new DOMException('Storage broken', 'SecurityError'); };
  try {
    network = releaseNetwork('v1');
    assert.equal(await get('/', 'navigate'), pageOf('v1'));
  } finally {
    fakeCaches.open = originalOpen;
  }
});

test('POUR-114 a page opened from the saved copy during a slow release keeps its files after the new release is saved', async t => {
  network = releaseNetwork('v1');
  await install();
  t.mock.timers.enable({ apis: ['setTimeout'] });
  /** @type {(response: Response) => void} */
  let arrive = () => {};
  network = pathname => pathname === '/' ? new Promise(resolve => { arrive = resolve; }) : new Response(`body of ${pathname}`);
  const { answer, settled } = dispatch('fetch', '/', 'navigate');
  await new Promise(resolve => { setImmediate(resolve); });
  t.mock.timers.tick(SLOW_NETWORK_MS);
  assert.equal(await (await answer)?.text(), pageOf('v1'), 'the slow navigation shows the saved v1 page');
  network = releaseNetwork('v2');
  arrive(pageResponse('v2'));
  await settled();
  await new Promise(resolve => { setImmediate(resolve); });
  network = offline;
  assert.equal(await get('/assets/v1.js'), 'body of /assets/v1.js', 'the v1 page still gets its script from the saved copy');
});

test('POUR-123 saving the same release twice from staggered reloads keeps the files of pages still showing the old release', async t => {
  network = releaseNetwork('v1');
  await install();
  t.mock.timers.enable({ apis: ['setTimeout'] });
  /** @type {((response: Response) => void)[]} */
  const arrivals = [];
  network = pathname => pathname === '/' ? new Promise(resolve => { arrivals.push(resolve); }) : new Response(`body of ${pathname}`);
  const first = dispatch('fetch', '/', 'navigate');
  await new Promise(resolve => { setImmediate(resolve); });
  t.mock.timers.tick(SECOND_RELOAD_DELAY_MS);
  const second = dispatch('fetch', '/', 'navigate');
  await new Promise(resolve => { setImmediate(resolve); });
  t.mock.timers.tick(SLOW_NETWORK_MS);
  for (const reload of [first, second]) assert.equal(await (await reload.answer)?.text(), pageOf('v1'), 'each slow reload shows the saved v1 page');
  network = releaseNetwork('v2');
  for (const [index, reload] of [first, second].entries()) {
    arrivals[index]?.(pageResponse('v2'));
    await reload.settled();
    await new Promise(resolve => { setImmediate(resolve); });
  }
  network = offline;
  assert.equal(await get('/assets/v1.js'), 'body of /assets/v1.js', 'v1.js kept after both reloads save v2');
  assert.equal(await get('/assets/v2.js'), 'body of /assets/v2.js');
});
