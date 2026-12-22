import { POURS_PATH, TODAY_PATH, utcDay, validatePour } from '../src/pour-counter.js';
import { POURS_TABLE_SQL, TODAY_SQL, UPSERT_POUR_SQL } from './schema.js';

const MAX_BODY_BYTES = 256;
const TODAY_CACHE_SECONDS = 60;
const STATUS = { noContent: 204, badRequest: 400, notFound: 404, notAllowed: 405, tooLarge: 413, tooMany: 429, unavailable: 503 };
const MISSING_TABLE = /no such table/i;

/** @param {unknown} body @param {number} [status] @param {Record<string, string>} [headers] */
function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });
}

/** @type {Promise<unknown> | null} */
let schemaReady = null;
/** @param {any} db */
function ensureSchema(db) {
  schemaReady ??= db.prepare(POURS_TABLE_SQL).run().catch(error => {
    schemaReady = null;
    throw error;
  });
  return schemaReady;
}

/** @param {Request} request @param {any} env */
async function recordPour(request, env) {
  const { success } = await env.POUR_LIMITER.limit({ key: request.headers.get('cf-connecting-ip') ?? 'unknown' });
  if (!success) return json({ error: 'Too many requests' }, STATUS.tooMany);
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > MAX_BODY_BYTES) return json({ error: 'Body too large' }, STATUS.tooLarge);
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

/** @param {any} db @param {string} day @returns {Promise<{ method: string, count: number | string }[]>} */
async function countsForDay(db, day) {
  try {
    const { results } = await db.prepare(TODAY_SQL).bind(day).all();
    return results;
  } catch (error) {
    if (MISSING_TABLE.test(String(error))) return [];
    throw error;
  }
}

/** @param {any} env */
async function today(env) {
  const day = utcDay(new Date());
  const results = await countsForDay(env.POURS_DB, day);
  const methods = Object.fromEntries(results.map(row => [row.method, Number(row.count)]));
  return json({ day, methods }, 200, { 'cache-control': `public, max-age=${TODAY_CACHE_SECONDS}` });
}

/** @param {Request} request @param {any} env */
async function route(request, env) {
  const { pathname } = new URL(request.url);
  if (pathname === POURS_PATH) return request.method === 'POST' ? recordPour(request, env) : json({ error: 'Use POST' }, STATUS.notAllowed);
  if (pathname === TODAY_PATH) return request.method === 'GET' ? today(env) : json({ error: 'Use GET' }, STATUS.notAllowed);
  return json({ error: 'Not found' }, STATUS.notFound);
}

export default {
  /** @param {Request} request @param {any} env */
  async fetch(request, env) {
    try {
      return await route(request, env);
    } catch (error) {
      console.error(`Pour counter unavailable: ${error}`);
      return json({ error: 'Counter unavailable' }, STATUS.unavailable, { 'cache-control': 'no-store' });
    }
  },
};
