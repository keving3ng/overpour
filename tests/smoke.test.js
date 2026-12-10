import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { formatEvidence, runSmoke } from '../scripts/smoke.mjs';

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
 * @param {{ sha?: string, shellEtag?: boolean, shellCache?: string, assetBody?: string }} changes
 */
async function withServer(changes, run) {
  const { sha = SHA, shellEtag = false, shellCache = NO_STORE, assetBody = ASSET_BODY } = changes;
  const server = http.createServer((request, response) => {
    if (request.url === '/version.json') return void response.end(JSON.stringify({ sha }));
    if (request.url === ASSET) return void response.end(assetBody);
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
