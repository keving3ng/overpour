import { POURS_PATH, TODAY_PATH, utcDay, validatePour } from '../src/pour-counter.js';
import { POURS_TABLE_SQL, TODAY_SQL, UPSERT_POUR_SQL } from './schema.js';

const MAX_BODY_BYTES = 256;
const TODAY_CACHE_SECONDS = 60;
const STATUS = { noContent: 204, badRequest: 400, notFound: 404, notAllowed: 405, tooLarge: 413, tooMany: 429, unavailable: 503 };
const MISSING_TABLE = /no such table/i;

/** @typedef {{ bind(...values: unknown[]): D1Statement, run(): Promise<unknown>, all(): Promise<{ results: unknown[] }> }} D1Statement */
/** @typedef {{ prepare(sql: string): D1Statement }} D1Database */
/** @typedef {{ limit(options: { key: string }): Promise<{ success: boolean }> }} RateLimiter */
/** @typedef {{ POURS_DB: D1Database, POUR_LIMITER: RateLimiter }} Env */
/** @typedef {{ method: string, count: number | string }} MethodCountRow */

/** @param {unknown} body @param {number} [status] @param {Record<string, string>} [headers] */
function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });
}

/** @type {Promise<unknown> | null} */
let schemaReady = null;
/** @param {D1Database} db */
function ensureSchema(db) {
  schemaReady ??= db.prepare(POURS_TABLE_SQL).run().catch(error => {
    schemaReady = null;
    throw error;
  });
  return schemaReady;
}

/** @param {Request} request @returns {Promise<Uint8Array | null>} */
async function readBodyWithinLimit(request) {
  if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) return null;
  const bytes = new Uint8Array(MAX_BODY_BYTES);
  if (!request.body) return bytes.subarray(0, 0);
  const reader = request.body.getReader();
  let length = 0;
  for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
    if (length + chunk.value.byteLength > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    bytes.set(chunk.value, length);
    length += chunk.value.byteLength;
  }
  return bytes.subarray(0, length);
}

/** @param {Request} request @param {Env} env */
async function recordPour(request, env) {
  const { success } = await env.POUR_LIMITER.limit({ key: request.headers.get('cf-connecting-ip') ?? 'unknown' });
  if (!success) return json({ error: 'Too many requests' }, STATUS.tooMany);
  const bytes = await readBodyWithinLimit(request);
  if (!bytes) return json({ error: 'Body too large' }, STATUS.tooLarge);
  let body;
  try {
    body = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return json({ error: 'Expected JSON' }, STATUS.badRequest);
  }
  const pour = validatePour(body);
  if (!pour.ok) return json({ error: pour.message }, STATUS.badRequest);
  await ensureSchema(env.POURS_DB);
  await env.POURS_DB.prepare(UPSERT_POUR_SQL).bind(utcDay(new Date()), pour.value.method, pour.value.recipeId).run();
  return new Response(null, { status: STATUS.noContent });
}

/** @param {D1Database} db @param {string} day @returns {Promise<MethodCountRow[]>} */
async function countsForDay(db, day) {
  try {
    const { results } = await db.prepare(TODAY_SQL).bind(day).all();
    return /** @type {MethodCountRow[]} */ (results);
  } catch (error) {
    if (MISSING_TABLE.test(String(error))) return [];
    throw error;
  }
}

/** @param {Env} env */
async function today(env) {
  const day = utcDay(new Date());
  const results = await countsForDay(env.POURS_DB, day);
  const methods = Object.fromEntries(results.map(row => [row.method, Number(row.count)]));
  return json({ day, methods }, 200, { 'cache-control': `public, max-age=${TODAY_CACHE_SECONDS}` });
}

/** @param {Request} request @param {Env} env */
async function route(request, env) {
  const { pathname } = new URL(request.url);
  if (pathname === POURS_PATH) return request.method === 'POST' ? recordPour(request, env) : json({ error: 'Use POST' }, STATUS.notAllowed, { allow: 'POST' });
  if (pathname === TODAY_PATH) return request.method === 'GET' ? today(env) : json({ error: 'Use GET' }, STATUS.notAllowed, { allow: 'GET' });
  return json({ error: 'Not found' }, STATUS.notFound);
}

export default {
  /** @param {Request} request @param {Env} env */
  async fetch(request, env) {
    try {
      return await route(request, env);
    } catch (error) {
      console.error(`Pour counter unavailable: ${error}`);
      return json({ error: 'Counter unavailable' }, STATUS.unavailable, { 'cache-control': 'no-store' });
    }
  },
};
