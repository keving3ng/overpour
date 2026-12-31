import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../worker/index.js';
import { POURS_PATH, TODAY_PATH, utcDay } from '../src/pour-counter.js';
import { POURS_TABLE_SQL, TODAY_SQL, UPSERT_POUR_SQL } from '../worker/schema.js';

const ORIGIN = 'https://overpour.cafe';
const MAX_BODY_BYTES = 256;
const CHUNK_BYTES = 64;
const OVERSIZE_CHUNKS = 1000;
const TWO_BYTE_CHAR = 'é';

/** @param {{ limited?: boolean, todayRows?: object[], schemaFailures?: number, readError?: string }} [options] */
function fakeEnv({ limited = false, todayRows = [], schemaFailures = 0, readError = '' } = {}) {
  const calls = [];
  let failuresLeft = schemaFailures;
  const POURS_DB = {
    prepare(sql) {
      const statement = {
        args: [],
        bind(...args) {
          statement.args = args;
          return statement;
        },
        async run() {
          calls.push({ sql, args: statement.args });
          if (sql === POURS_TABLE_SQL && failuresLeft > 0) {
            failuresLeft -= 1;
            throw new Error('D1 not ready');
          }
          return {};
        },
        async all() {
          calls.push({ sql, args: statement.args });
          if (readError) throw new Error(readError);
          return { results: todayRows };
        },
      };
      return statement;
    },
  };
  const limiterKeys = [];
  const POUR_LIMITER = {
    async limit({ key }) {
      limiterKeys.push(key);
      return { success: !limited };
    },
  };
  return { env: { POURS_DB, POUR_LIMITER }, calls, limiterKeys };
}

/** @param {string} [body] */
function postPour(body) {
  return new Request(`${ORIGIN}${POURS_PATH}`, { method: 'POST', body, headers: { 'cf-connecting-ip': '203.0.113.7' } });
}

test('POST /api/pours records a valid pour for today and answers 204', async () => {
  const { env, calls, limiterKeys } = fakeEnv();
  const response = await worker.fetch(postPour(JSON.stringify({ method: 'v60', recipeId: 'daily' })), env);
  assert.equal(response.status, 204);
  assert.deepEqual(limiterKeys, ['203.0.113.7']);
  assert.deepEqual(calls.find(call => call.sql === UPSERT_POUR_SQL)?.args, [utcDay(new Date()), 'v60', 'daily']);
});

test('POST /api/pours rejects without writing: rate limited, too large, bad JSON, invalid pour', async () => {
  const oversizeAscii = JSON.stringify({ method: 'v60', recipeId: 'x'.repeat(MAX_BODY_BYTES) });
  const cases = [
    { name: 'rate limited', limited: true, body: JSON.stringify({ method: 'v60', recipeId: 'daily' }), status: 429 },
    { name: 'oversize body', body: oversizeAscii, status: 413 },
    { name: 'no body', body: undefined, status: 400, error: 'Expected JSON' },
    { name: 'bad JSON', body: '{"method":', status: 400, error: 'Expected JSON' },
    { name: 'unknown method', body: JSON.stringify({ method: 'espresso' }), status: 400, error: 'Unknown method' },
  ];
  for (const { name, limited, body, status, error } of cases) {
    const { env, calls } = fakeEnv({ limited });
    const response = await worker.fetch(postPour(body), env);
    assert.equal(response.status, status, name);
    if (error) assert.equal((await response.json()).error, error, name);
    assert.equal(calls.some(call => call.sql === UPSERT_POUR_SQL), false, name);
  }
});

test('POUR-63 the body size limit counts bytes, not characters', async () => {
  const prefix = '{"method":"v60","recipeId":"';
  const suffix = '"}';
  const filler = TWO_BYTE_CHAR.repeat(MAX_BODY_BYTES / 2);
  const body = `${prefix}${filler}${suffix}`;
  assert.ok(body.length <= MAX_BODY_BYTES && new TextEncoder().encode(body).length > MAX_BODY_BYTES);
  const { env } = fakeEnv();
  const response = await worker.fetch(postPour(body), env);
  assert.equal(response.status, 413);
});

test('POUR-131 an oversized body answers 413 without being read past the limit', async () => {
  const cases = [
    { name: 'content-length over the limit', headers: { 'content-length': String(OVERSIZE_CHUNKS * CHUNK_BYTES) }, maxBytesRead: 0 },
    { name: 'no content-length', headers: {}, maxBytesRead: MAX_BODY_BYTES + CHUNK_BYTES },
    { name: 'content-length understating the body', headers: { 'content-length': '10' }, maxBytesRead: MAX_BODY_BYTES + CHUNK_BYTES },
  ];
  for (const { name, headers, maxBytesRead } of cases) {
    let bytesRead = 0;
    const body = new ReadableStream({
      pull(controller) {
        bytesRead += CHUNK_BYTES;
        controller.enqueue(new Uint8Array(CHUNK_BYTES));
        if (bytesRead === OVERSIZE_CHUNKS * CHUNK_BYTES) controller.close();
      },
    }, { highWaterMark: 0 });
    const { env, calls } = fakeEnv();
    const response = await worker.fetch(new Request(`${ORIGIN}${POURS_PATH}`, { method: 'POST', body, headers, duplex: 'half' }), env);
    assert.equal(response.status, 413, name);
    assert.ok(bytesRead <= maxBytesRead, `${name}: read ${bytesRead} bytes`);
    assert.deepEqual(calls, [], name);
  }
});

test('POST /api/pours records a pour whose body arrives in several chunks', async () => {
  const { env, calls } = fakeEnv();
  const body = ReadableStream.from(['{"method":"v60",', '"recipeId":', '"daily"}'].map(part => new TextEncoder().encode(part)));
  const response = await worker.fetch(new Request(`${ORIGIN}${POURS_PATH}`, { method: 'POST', body, duplex: 'half' }), env);
  assert.equal(response.status, 204);
  assert.deepEqual(calls.find(call => call.sql === UPSERT_POUR_SQL)?.args, [utcDay(new Date()), 'v60', 'daily']);
});

test('GET /api/pours/today returns counts per method, cacheable for 60 seconds', async () => {
  const { env, calls } = fakeEnv({ todayRows: [{ method: 'v60', count: 3 }, { method: 'chemex', count: '2' }] });
  const response = await worker.fetch(new Request(`${ORIGIN}${TODAY_PATH}`), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json');
  assert.equal(response.headers.get('cache-control'), 'public, max-age=60');
  const day = utcDay(new Date());
  assert.deepEqual(await response.json(), { day, methods: { v60: 3, chemex: 2 } });
  assert.deepEqual(calls.find(call => call.sql === TODAY_SQL)?.args, [day]);
});

test('POUR-120 other methods answer 405 with an Allow header naming the accepted method, other paths 404 without one', async () => {
  const cases = [
    ['GET', POURS_PATH, 405, 'POST'],
    ['PUT', POURS_PATH, 405, 'POST'],
    ['POST', TODAY_PATH, 405, 'GET'],
    ['GET', '/api/other', 404, null],
    ['POST', '/', 404, null],
  ];
  for (const [method, path, status, allow] of cases) {
    const { env } = fakeEnv();
    const response = await worker.fetch(new Request(`${ORIGIN}${path}`, { method }), env);
    assert.equal(response.status, status, `${method} ${path}`);
    assert.equal(response.headers.get('allow'), allow, `${method} ${path} allow`);
  }
});

test('POUR-77 a failed schema setup answers 503, is retried on the next pour, then not repeated', async () => {
  const { default: freshWorker } = await import('../worker/index.js?schema-retry');
  const { env, calls } = fakeEnv({ schemaFailures: 1 });
  const pour = () => postPour(JSON.stringify({ method: 'v60', recipeId: 'daily' }));
  assert.equal((await freshWorker.fetch(pour(), env)).status, 503);
  assert.equal((await freshWorker.fetch(pour(), env)).status, 204);
  assert.equal((await freshWorker.fetch(pour(), env)).status, 204);
  assert.equal(calls.filter(call => call.sql === POURS_TABLE_SQL).length, 2);
});

test('POUR-77 reading today never writes, and a database error is a 503 that is not cached', async () => {
  const cases = [
    { name: 'healthy', status: 200 },
    { name: 'no brews recorded yet', readError: 'D1_ERROR: no such table: pours: SQLITE_ERROR', status: 200 },
    { name: 'database down', readError: 'D1_ERROR: Network connection lost.', status: 503 },
  ];
  for (const { name, readError, status } of cases) {
    const { default: freshWorker } = await import(`../worker/index.js?read-${status}-${name.length}`);
    const { env, calls } = fakeEnv({ readError });
    const response = await freshWorker.fetch(new Request(`${ORIGIN}${TODAY_PATH}`), env);
    assert.equal(response.status, status, name);
    assert.deepEqual(calls.map(call => call.sql), [TODAY_SQL], name);
    if (status === 200) assert.deepEqual((await response.json()).methods, {}, name);
    else assert.equal(response.headers.get('cache-control'), 'no-store', name);
  }
});
