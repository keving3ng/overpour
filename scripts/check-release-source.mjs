import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const FIX_GUIDANCE =
  'Release only committed, pushed code: commit your change, push to origin/main (or merge the task branch), ' +
  'then deploy from a clean checkout. Do not release from the canonical dirty tree.';

function git(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function isAncestorOfOriginMain(cwd) {
  try {
    git(cwd, ['merge-base', '--is-ancestor', 'HEAD', 'origin/main']);
    return true;
  } catch (error) {
    if (error.status === 1) return false;
    throw error;
  }
}

/** Returns a list of problems that make this checkout unsafe to release; empty means safe. */
export function findReleaseSourceProblems(cwd) {
  const problems = [];
  git(cwd, ['fetch', '--quiet', 'origin', 'main']);
  if (git(cwd, ['status', '--porcelain']).trim() !== '') {
    problems.push('The working tree has uncommitted or untracked changes.');
  }
  if (!isAncestorOfOriginMain(cwd)) {
    problems.push('HEAD is not contained in origin/main (unpushed or unmerged commit).');
  }
  return problems;
}

function main() {
  let problems;
  try {
    problems = findReleaseSourceProblems(process.cwd());
  } catch (error) {
    console.error(`Could not verify the release source: ${error.message}\n${FIX_GUIDANCE}`);
    process.exit(1);
  }
  if (problems.length > 0) {
    console.error(`${problems.join('\n')}\n${FIX_GUIDANCE}`);
    process.exit(1);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
