import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const NO_STORE = 'no-store, no-cache, must-revalidate';
const REVALIDATE = 'public, max-age=0, must-revalidate';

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

test('POUR-44, POUR-89 the shell is never cached, and assets are checked again so a page sent for a missing file is not kept', () => {
  const rules = parseHeaders(fs.readFileSync(new URL('../public/_headers', import.meta.url), 'utf8'));
  const cases = [
    ['/', [`Cache-Control: ${NO_STORE}`, '! ETag']],
    ['/index.html', [`Cache-Control: ${NO_STORE}`, '! ETag']],
    ['/sw.js', [`Cache-Control: ${NO_STORE}`, '! ETag']],
    ['/r/*', [`Cache-Control: ${NO_STORE}`, '! ETag']],
    ['/version.json', [`Cache-Control: ${NO_STORE}`, '! ETag']],
    ['/assets/*', [`Cache-Control: ${REVALIDATE}`]],
  ];
  for (const [urlPath, expected] of cases) assert.deepEqual(rules[urlPath], expected, urlPath);
});
