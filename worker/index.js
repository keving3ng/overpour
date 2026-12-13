// The Worker behind /api/* (POUR-47); every other path is served from dist/ without reaching it (run_worker_first in wrangler.jsonc).
// It reads no cookie and writes no log. The client IP is used only as the rate limiter's in-memory key and is never stored.
import { POURS_PATH, TODAY_PATH, utcDay, validatePour } from '../src/pour-counter.js';
import { POURS_TABLE_SQL, TODAY_SQL, UPSERT_POUR_SQL } from './schema.js';

const MAX_BODY_BYTES = 256;
const TODAY_CACHE_SECONDS = 60;
const STATUS = { noContent: 204, badRequest: 400, notFound: 404, notAllowed: 405, tooLarge: 413, tooMany: 429 };

/** @param {unknown} body @param {number} [status] @param {Record<string, string>} [headers] */
function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });
}

/** @type {Promise<unknown> | null} Creates the table once per isolate. */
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
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return json({ error: 'Body too large' }, STATUS.tooLarge);
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return json({ error: 'Expected JSON' }, STATUS.badRequest);
  }
  const pour = validatePour(body);
  if (!pour.ok) return json({ error: pour.message }, STATUS.badRequest);
  await ensureSchema(env.POURS_DB);
  await env.POURS_DB.prepare(UPSERT_POUR_SQL).bind(utcDay(new Date()), pour.value.method, pour.value.recipeId).run();
  return new Response(null, { status: STATUS.noContent });
}

/** @param {any} env */
async function today(env) {
  const day = utcDay(new Date());
  await ensureSchema(env.POURS_DB);
  const { results } = await env.POURS_DB.prepare(TODAY_SQL).bind(day).all();
  const methods = Object.fromEntries(results.map(row => [row.method, Number(row.count)]));
  return json({ day, methods }, 200, { 'cache-control': `public, max-age=${TODAY_CACHE_SECONDS}` });
}

export default {
  /** @param {Request} request @param {any} env */
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === POURS_PATH) return request.method === 'POST' ? recordPour(request, env) : json({ error: 'Use POST' }, STATUS.notAllowed);
    if (pathname === TODAY_PATH) return request.method === 'GET' ? today(env) : json({ error: 'Use GET' }, STATUS.notAllowed);
    return json({ error: 'Not found' }, STATUS.notFound);
  },
};
