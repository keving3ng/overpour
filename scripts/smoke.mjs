// Post-release smoke check: confirms a deployed overpour is the build you meant to ship.
// Usage: npm run smoke -- <live url> [--sha <commit>] (CI runs it against the workers.dev URL after each deploy)
// It only reads (GET requests and a read-only browser run); it never writes to the server.
// The local dist/ must be a build of the released commit, which `npm run smoke` makes by building first.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SHORT_SHA_LENGTH = 12;
const SMOKE_FLOWS = ['library-filter', 'share-link', 'brew-start-pause-reset'];
const REQUIRED_CACHE_DIRECTIVE = 'no-store';
const SHELL_PATHS = ['/', '/sw.js'];
const ASSET_PATTERN = /\/assets\/index-[A-Za-z0-9_-]+\.js/;
const BAD_REQUEST = 400;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** @typedef {{ name: string, ok: boolean, detail: string }} CheckResult */

/** @param {Buffer | string} bytes @returns {string} */
function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

/** @param {string} baseUrl @param {string} urlPath @returns {Promise<Response>} */
function get(baseUrl, urlPath) {
  return fetch(new URL(urlPath, baseUrl), { cache: 'no-store', redirect: 'manual' });
}

/** @param {string} baseUrl @param {string} expectedSha @returns {Promise<CheckResult>} */
async function checkVersion(baseUrl, expectedSha) {
  const response = await get(baseUrl, '/version.json');
  const body = response.ok ? await response.json() : null;
  const liveSha = typeof body?.sha === 'string' ? body.sha : '(none)';
  const short = value => value.slice(0, SHORT_SHA_LENGTH);
  return {
    name: 'version',
    ok: liveSha === expectedSha,
    detail: `live sha ${short(liveSha)}, expected ${short(expectedSha)}${response.ok ? '' : `, /version.json answered ${response.status}`}`,
  };
}

/** @param {string} baseUrl @param {string} urlPath @returns {Promise<CheckResult>} */
async function checkShellHeaders(baseUrl, urlPath) {
  const response = await get(baseUrl, urlPath);
  const cacheControl = response.headers.get('cache-control') ?? '(none)';
  const etag = response.headers.get('etag');
  const ok = response.ok && cacheControl.includes(REQUIRED_CACHE_DIRECTIVE) && etag === null;
  return { name: `headers ${urlPath}`, ok, detail: `status ${response.status}, cache-control "${cacheControl}", etag ${etag ?? 'none'}` };
}

/** @param {string} baseUrl @param {string} distDir @returns {Promise<CheckResult>} */
async function checkBundle(baseUrl, distDir) {
  const html = await (await get(baseUrl, '/')).text();
  const assetPath = ASSET_PATTERN.exec(html)?.[0];
  if (!assetPath) return { name: 'bundle', ok: false, detail: 'the live page references no /assets/index-*.js' };
  const live = Buffer.from(await (await get(baseUrl, assetPath)).arrayBuffer());
  const localPath = path.join(distDir, assetPath);
  if (!fs.existsSync(localPath)) {
    return { name: 'bundle', ok: false, detail: `live serves ${assetPath}, which is not in the local build; build the released commit first` };
  }
  const same = sha256(live) === sha256(fs.readFileSync(localPath));
  return { name: 'bundle', ok: same, detail: `${assetPath} live sha256 ${sha256(live).slice(0, SHORT_SHA_LENGTH)}, ${same ? 'matches' : 'differs from'} the local build` };
}

/**
 * POUR-47: the brewed-today API answers with counts and rejects an unknown method and recipe id. It writes nothing:
 * both posts are invalid, so no count changes. @param {string} baseUrl @returns {Promise<CheckResult>}
 */
async function checkPourApi(baseUrl) {
  const today = await get(baseUrl, '/api/pours/today');
  const body = today.ok ? await today.json().catch(() => null) : null;
  const countsOk = typeof body?.day === 'string' && typeof body?.methods === 'object' && body.methods !== null;
  /** @param {object} pour */
  const post = pour => fetch(new URL('/api/pours', baseUrl), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(pour) });
  const unknownMethod = await post({ method: 'espresso' });
  const unknownRecipe = await post({ method: 'v60', recipeId: 'not-a-recipe' });
  const rejects = unknownMethod.status === BAD_REQUEST && unknownRecipe.status === BAD_REQUEST;
  const detail = `today ${today.status} ${countsOk ? JSON.stringify(body.methods) : 'without counts'}, unknown method ${unknownMethod.status}, unknown recipe ${unknownRecipe.status}`;
  return { name: 'pour counter', ok: countsOk && rejects, detail };
}

/** Runs the read-only driver flows against the URL in a child process. @param {string} baseUrl @returns {Promise<CheckResult>} */
async function runDriverFlows(baseUrl) {
  const run = spawnSync(process.execPath, [path.join(ROOT, 'scripts/drive.mjs'), ...SMOKE_FLOWS], {
    cwd: ROOT,
    env: { ...process.env, BASE_URL: baseUrl },
    encoding: 'utf8',
  });
  const lines = `${run.stdout}${run.stderr}`.split('\n').filter(line => /^(PASS|FAIL) /.test(line));
  return { name: 'flows', ok: run.status === 0, detail: lines.join('; ') || `driver exited ${run.status} without results` };
}

/**
 * @param {{ url: string, expectedSha: string, distDir: string, skipApi?: boolean, runFlows?: (baseUrl: string) => Promise<CheckResult> }} options
 * @returns {Promise<{ ok: boolean, results: CheckResult[] }>}
 */
export async function runSmoke({ url, expectedSha, distDir, skipApi = false, runFlows = runDriverFlows }) {
  const results = [
    await checkVersion(url, expectedSha),
    ...(await Promise.all(SHELL_PATHS.map(urlPath => checkShellHeaders(url, urlPath)))),
    await checkBundle(url, distDir),
    ...(skipApi ? [] : [await checkPourApi(url)]),
    await runFlows(url),
  ];
  return { ok: results.every(result => result.ok), results };
}

/** @param {string} url @param {{ ok: boolean, results: CheckResult[] }} outcome @returns {string} */
export function formatEvidence(url, outcome) {
  const lines = outcome.results.map(result => `${result.ok ? 'PASS' : 'FAIL'} ${result.name}: ${result.detail}`);
  return [`smoke ${url}`, ...lines, `RESULT: ${outcome.ok ? 'PASS' : 'FAIL'}`].join('\n');
}

/** @param {string[]} argv @returns {{ url: string, sha: string | undefined, skipApi: boolean }} */
export function parseArgs(argv) {
  const shaFlag = argv.indexOf('--sha');
  const sha = shaFlag === -1 ? undefined : argv[shaFlag + 1];
  const url = argv.find((arg, index) => !arg.startsWith('--') && (shaFlag === -1 || index !== shaFlag + 1));
  if (!url) throw new Error('Usage: npm run smoke -- <url> [--sha <commit>] [--skip-api]');
  // --skip-api: the legacy Keg host serves static files only, so it has no /api/pours (POUR-47).
  return { url, sha, skipApi: argv.includes('--skip-api') };
}

async function main() {
  const { url, sha, skipApi } = parseArgs(process.argv.slice(2));
  const expectedSha = sha ?? execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
  const outcome = await runSmoke({ url, expectedSha, distDir: path.join(ROOT, 'dist'), skipApi });
  console.log(formatEvidence(url, outcome));
  process.exitCode = outcome.ok ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
