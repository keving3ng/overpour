import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const NO_STORE = 'no-store, no-cache, must-revalidate';
const IMMUTABLE = 'public, max-age=31536000, immutable';

/** Parses a Cloudflare `_headers` file into { path: [header lines] }. */
function parseHeaders(text) {
  /** @type {Record<string, string[]>} */
  const rules = {};
  let current = null;
  for (const line of text.split('\n')) {
    if (line.trim() === '' || line.trim().startsWith('#')) continue;
    if (/^\s/.test(line)) rules[current].push(line.trim());
    else rules[(current = line.trim())] = [];
  }
  return rules;
}

// POUR-44: the Cloudflare host must keep the POUR-6/POUR-22 rule that the shell and service worker are never cached.
test('POUR-44: Cloudflare cache rules keep the shell fresh and hashed assets immutable', () => {
  const rules = parseHeaders(fs.readFileSync(new URL('../public/_headers', import.meta.url), 'utf8'));
  const cases = [
    ['/', [`Cache-Control: ${NO_STORE}`, '! ETag']],
    ['/index.html', [`Cache-Control: ${NO_STORE}`, '! ETag']],
    ['/sw.js', [`Cache-Control: ${NO_STORE}`, '! ETag']],
    ['/r/*', [`Cache-Control: ${NO_STORE}`, '! ETag']],
    ['/version.json', [`Cache-Control: ${NO_STORE}`, '! ETag']],
    ['/assets/*', [`Cache-Control: ${IMMUTABLE}`]],
  ];
  for (const [urlPath, expected] of cases) assert.deepEqual(rules[urlPath], expected, urlPath);
});
