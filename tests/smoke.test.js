import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { formatEvidence, parseArgs, runSmoke } from '../scripts/smoke.mjs';

const SHA = 'a'.repeat(40);
const ASSET = '/assets/index-TEST.js';
const ASSET_BODY = 'console.log("overpour");';
const NO_STORE = 'no-store, no-cache, must-revalidate';
const passingFlows = async () => ({ name: 'flows', ok: true, detail: 'stubbed' });

/** Writes a fake dist/ whose bundle is ASSET_BODY. */
function makeDist() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'smoke-dist-'));
  fs.mkdirSync(path.join(dir, 'assets'));
  fs.writeFileSync(path.join(dir, ASSET), ASSET_BODY);
  return dir;
}

/**
 * Serves a fake release. `changes` doctors one aspect so each check can be shown to fail.
 * @param {{ sha?: string, shellEtag?: boolean, shellCache?: string, assetBody?: string, acceptsAnyPour?: boolean }} changes
 */
async function withServer(changes, run) {
  const { sha = SHA, shellEtag = false, shellCache = NO_STORE, assetBody = ASSET_BODY, acceptsAnyPour = false } = changes;
  const server = http.createServer((request, response) => {
    if (request.url === '/version.json') return void response.end(JSON.stringify({ sha }));
    if (request.url === ASSET) return void response.end(assetBody);
    if (request.url === '/api/pours/today') return void response.end(JSON.stringify({ day: '2026-12-13', methods: { v60: 3 } }));
    if (request.url === '/api/pours') return void response.writeHead(acceptsAnyPour ? 204 : 400).end();
    const shellHeaders = { 'cache-control': shellCache, ...(shellEtag ? { etag: '"abc"' } : {}) };
    response.writeHead(200, shellHeaders);
    response.end(`<script src="${ASSET}"></script>`);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    return await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    server.close();
  }
}

async function smoke(changes, runFlows = passingFlows) {
  const distDir = makeDist();
  return withServer(changes, async url => ({ url, outcome: await runSmoke({ url, expectedSha: SHA, distDir, runFlows }) }));
}

function failedNames(outcome) {
  return outcome.results.filter(result => !result.ok).map(result => result.name);
}

test('a correct release passes every check and prints evidence', async () => {
  const { url, outcome } = await smoke({});
  assert.equal(outcome.ok, true);
  const text = formatEvidence(url, outcome);
  assert.match(text, /PASS version: live sha aaaaaaaaaaaa/);
  assert.match(text, /PASS headers \/sw\.js: .*no-store/);
  assert.match(text, /PASS pour counter: today 200 \{"v60":3\}/);
  assert.match(text, /RESULT: PASS/);
});

test('a different live sha fails the version check', async () => {
  const { outcome } = await smoke({ sha: 'b'.repeat(40) });
  assert.deepEqual(failedNames(outcome), ['version']);
});

test('an ETag on the shell fails the header checks', async () => {
  const { outcome } = await smoke({ shellEtag: true });
  assert.deepEqual(failedNames(outcome), ['headers /', 'headers /sw.js']);
});

test('a shell that can be cached fails the header checks', async () => {
  const { outcome } = await smoke({ shellCache: 'public, max-age=3600' });
  assert.deepEqual(failedNames(outcome), ['headers /', 'headers /sw.js']);
});

test('a live bundle that differs from the local build fails the bundle check', async () => {
  const { outcome } = await smoke({ assetBody: 'console.log("old");' });
  assert.deepEqual(failedNames(outcome), ['bundle']);
});

test('a failing brew flow fails the run and the evidence says FAIL', async () => {
  const failingFlows = async () => ({ name: 'flows', ok: false, detail: 'FAIL brew-start-pause-reset 390x844' });
  const { url, outcome } = await smoke({}, failingFlows);
  assert.equal(outcome.ok, false);
  assert.match(formatEvidence(url, outcome), /RESULT: FAIL/);
});

test('homelab:deploy runs the smoke check after keg deploy, and the chain stops on its failure', () => {
  const { scripts } = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const steps = scripts['homelab:deploy'].split(' && ');
  assert.ok(steps.findIndex(step => step.includes('keg deploy')) < steps.indexOf('npm run homelab:smoke'), 'smoke must come after keg deploy');
  assert.equal(steps.at(-1), 'npm run homelab:smoke', 'smoke must be the last step so its exit code is the deploy exit code');
});

test('POUR-47 a pour API that accepts unknown methods and recipe ids fails the pour counter check', async () => {
  const { outcome } = await smoke({ acceptsAnyPour: true });
  assert.deepEqual(failedNames(outcome), ['pour counter']);
});

test('arguments: the url alone, the url with --sha in either order, and --skip-api for the Keg host', () => {
  assert.deepEqual(parseArgs(['https://x.test']), { url: 'https://x.test', sha: undefined, skipApi: false });
  assert.deepEqual(parseArgs(['https://x.test', '--sha', 'abc']), { url: 'https://x.test', sha: 'abc', skipApi: false });
  assert.deepEqual(parseArgs(['--sha', 'abc', 'https://x.test', '--skip-api']), { url: 'https://x.test', sha: 'abc', skipApi: true });
  assert.throws(() => parseArgs([]), /Usage/);
});
