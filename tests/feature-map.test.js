import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BACKTICKED = /`([^`]+)`/g;
// Backticked text in the map that is not a control name: flow ids, file names and commands.
const NOT_CONTROL_NAMES = new Set([
  'home', 'library-filter', 'backup-export-import', 'detail', 'share-link', 'back-navigation', 'detail-scale-dose', 'sound-cues', 'pour-counter', 'editor-create-validate-save-delete', 'brew-start-pause-reset', 'brew-exit-during-countdown', 'brew-finish',
  'scripts/drive.mjs', 'tests/feature-map.test.js', 'npm run e2e', 'artifacts/<flow>-<viewport>.png',
]);

test('POUR-21 every control name in docs/feature-map.md is used by scripts/drive.mjs', () => {
  const map = fs.readFileSync(path.join(ROOT, 'docs/feature-map.md'), 'utf8');
  const driver = fs.readFileSync(path.join(ROOT, 'scripts/drive.mjs'), 'utf8');
  const names = [...map.matchAll(BACKTICKED)].map(match => match[1] ?? '').filter(name => !NOT_CONTROL_NAMES.has(name));
  assert.ok(names.length > 20, 'the feature map should list the controls');
  const unused = names.filter(name => !driver.includes(name));
  assert.deepEqual(unused, [], 'Add these control names to a driver flow, or remove them from docs/feature-map.md');
});
