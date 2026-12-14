import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const FIRST_PARTY = /^actions\//;
const PINNED = /^[^@\s]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/;

// POUR-50: a movable tag on a third-party action that receives the deploy token could leak it if retargeted.
test('POUR-50: third-party CI actions are pinned to a full commit SHA with the version in a comment', () => {
  const uses = [...read('.github/workflows/ci.yml').matchAll(/uses:\s*(.+)$/gm)].map(match => match[1].trim());
  const thirdParty = uses.filter(ref => !FIRST_PARTY.test(ref));
  assert.ok(thirdParty.length > 0);
  for (const ref of thirdParty) assert.match(ref, PINNED);
});

test('POUR-50: Dependabot updates pinned GitHub Actions', () => {
  assert.match(read('.github/dependabot.yml'), /package-ecosystem:\s*github-actions/);
});
