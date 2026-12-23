import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const robotsFile = new URL('../public/robots.txt', import.meta.url);

test('POUR-107: public/robots.txt allows every crawler and is not the HTML app page', () => {
  assert.ok(fs.existsSync(robotsFile), 'public/robots.txt exists');
  const lines = fs.readFileSync(robotsFile, 'utf8').split('\n').map((line) => line.trim());
  assert.ok(lines.includes('User-agent: *'), 'names every crawler');
  assert.ok(lines.includes('Allow: /'), 'allows the whole site');
  assert.ok(!lines.some((line) => line.startsWith('Disallow')), 'disallows nothing');
  assert.doesNotMatch(lines.join('\n'), /<[a-z!]/i, 'contains no HTML');
});
