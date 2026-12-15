import assert from 'node:assert/strict';
import test from 'node:test';

// The service worker is a plain script; it is loaded once with a fake ServiceWorkerGlobalScope (caches, fetch, self).
const ORIGIN = 'https://overpour.cafe';
/** @type {Map<string, Map<string, Response>>} */
const stores = new Map();
/** @type {string[]} */
const networkHits = [];
/** @type {Record<string, (event: { request: Request, respondWith: (response: Promise<Response>) => void }) => void>} */
const listeners = {};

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
      async put(request, response) { store.set(keyOf(request), response); },
    };
  },
};
Object.assign(globalThis, {
  self: {
    location: { origin: ORIGIN },
    /** @param {string} type @param {(event: never) => void} listener */
    addEventListener(type, listener) { listeners[type] = listener; },
  },
  caches: fakeCaches,
});
const realFetch = globalThis.fetch;
globalThis.fetch = async input => {
  networkHits.push(keyOf(input));
  return new Response(`body ${networkHits.length}`, { status: 200 });
};
test.after(() => { globalThis.fetch = realFetch; });
await import('../public/sw.js');
const fetchListener = listeners.fetch;
assert.ok(fetchListener, 'sw.js registers a fetch listener');

/** Dispatches a GET through the fetch listener; resolves to the body, or null when the worker leaves it to the browser. @param {string} pathname */
async function get(pathname) {
  /** @type {Promise<Response> | null} */
  let answer = null;
  fetchListener({ request: new Request(`${ORIGIN}${pathname}`), respondWith: response => { answer = response; } });
  return answer ? (await answer).text() : null;
}
const cachedPaths = () => [...stores.values()].flatMap(store => [...store.keys()]);

test('POUR-56 the pour counter and version file are never cached by the service worker', async () => {
  for (const pathname of ['/api/pours/today', '/version.json']) {
    for (let request = 0; request < 2; request++) assert.equal(await get(pathname), null, `${pathname} goes straight to the network`);
    assert.equal(cachedPaths().includes(pathname), false, `${pathname} is not stored`);
  }
});

test('hashed assets and shell files are still answered cache-first', async () => {
  for (const pathname of ['/assets/index-abc123.js', '/icon.svg']) {
    const first = await get(pathname);
    assert.equal(await get(pathname), first, `${pathname} is served from the cache the second time`);
    assert.equal(networkHits.filter(hit => hit === pathname).length, 1, `${pathname} hits the network once`);
  }
});
