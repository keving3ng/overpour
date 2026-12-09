import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const sha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
writeFileSync('dist/version.json', `${JSON.stringify({ sha })}\n`);
console.log(`dist/version.json: ${sha}`);
