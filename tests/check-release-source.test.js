import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FIX_GUIDANCE, findReleaseSourceProblems } from '../scripts/check-release-source.mjs';

const GUARD_SCRIPT = fileURLToPath(new URL('../scripts/check-release-source.mjs', import.meta.url));

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' });
}

function createClonedRepo() {
  const root = mkdtempSync(path.join(tmpdir(), 'release-guard-'));
  const origin = path.join(root, 'origin.git');
  const work = path.join(root, 'work');
  git(root, 'init', '--bare', '--initial-branch=main', origin);
  git(root, 'clone', origin, work);
  git(work, 'config', 'user.email', 'test@example.com');
  git(work, 'config', 'user.name', 'Test');
  writeFileSync(path.join(work, 'a.txt'), 'one\n');
  git(work, 'add', '.');
  git(work, 'commit', '-m', 'first');
  git(work, 'push', 'origin', 'HEAD:main');
  git(work, 'branch', '--set-upstream-to=origin/main');
  return work;
}

test('POUR-15 guard accepts a clean checkout whose HEAD is on origin/main', () => {
  assert.deepEqual(findReleaseSourceProblems(createClonedRepo()), []);
});

test('POUR-15 guard rejects a modified tracked file', () => {
  const work = createClonedRepo();
  writeFileSync(path.join(work, 'a.txt'), 'changed\n');
  assert.equal(findReleaseSourceProblems(work).length, 1);
});

test('POUR-15 guard rejects a commit that is not on origin/main', () => {
  const work = createClonedRepo();
  writeFileSync(path.join(work, 'a.txt'), 'two\n');
  git(work, 'commit', '-am', 'unpushed');
  assert.equal(findReleaseSourceProblems(work).length, 1);
});

test('POUR-15 guard CLI exits non-zero and prints the fix guidance when unsafe', () => {
  const work = createClonedRepo();
  writeFileSync(path.join(work, 'a.txt'), 'changed\n');
  const result = spawnSync('node', [GUARD_SCRIPT], { cwd: work, encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.ok(result.stderr.includes(FIX_GUIDANCE));
});
