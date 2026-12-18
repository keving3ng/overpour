import assert from 'node:assert/strict';
import test from 'node:test';
import { ESLint } from 'eslint';

const eslint = new ESLint({ cwd: new URL('..', import.meta.url).pathname });
const FILE_PATH = 'src/example.js';

const cases = [
  { name: 'a line comment', code: '// explains the next line\nexport const a = 1;\n', fails: true },
  { name: 'a block comment', code: '/* a note */\nexport const a = 1;\n', fails: true },
  { name: 'a trailing comment', code: 'export const a = 1; // why\n', fails: true },
  { name: 'JSDoc prose', code: '/** Adds one. @param {number} n @returns {number} */\nexport const next = n => n + 1;\n', fails: true },
  { name: 'a JSDoc tag description', code: '/** @param {number} n How many. @returns {number} */\nexport const next = n => n + 1;\n', fails: true },
  { name: 'a clean file', code: 'export const a = 1;\n', fails: false },
  {
    name: 'type-only JSDoc',
    code: '/**\n * @template T\n * @param {T[]} items\n * @param {number} [index]\n * @returns {T}\n */\nexport const first = (items, index) => items[index ?? 0];\n',
    fails: false,
  },
  { name: 'a type-only typedef', code: '/** @typedef {{ ok: true } | { ok: false, message: string }} Result */\nexport const a = 1;\n', fails: false },
];

for (const { name, code, fails } of cases) {
  test(`POUR-71 no-comment lint ${fails ? 'fails' : 'passes'} ${name}`, async () => {
    const [result] = await eslint.lintText(code, { filePath: FILE_PATH });
    const commentErrors = result.messages.filter(message => message.ruleId === 'local/no-comment');
    assert.equal(commentErrors.length > 0, fails, JSON.stringify(result.messages));
  });
}
