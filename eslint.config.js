import js from '@eslint/js';
import globals from 'globals';

const SWALLOWED_CATCH_MESSAGE =
  'Do not swallow errors. Return a typed result, log it with console.warn, or surface a notice via setNotice(); see src/storage.js.';
const LOCAL_STORAGE_MESSAGE = 'Use the storage module (src/storage.js); do not call localStorage directly.';
const TIMER_MESSAGE = 'Timers live in src/brew-timer.js (createBrewIntervals); do not add setInterval or setTimeout anywhere else.';
const DOM_MESSAGE = 'Domain modules must stay DOM-free; move DOM code to src/views/.';
const TYPE_SUPPRESSION_MESSAGE = 'Fix the type (add a JSDoc type or narrow) instead of suppressing.';
const TYPE_SUPPRESSION_PATTERN = /@ts-(?:ignore|expect-error|nocheck)|\{\s*(?:any|\*)\s*\}/;
const MAX_LINE_LENGTH = 160;

const COMMENT_MESSAGE =
  'Delete this comment. Make the code say it with names and constants; a JSDoc block may hold only type tags, with no prose.';
const JSDOC_TYPE_TAG = /^@(?:param|property|returns|type|typedef|template|callback)\b/;
const JSDOC_NAME_ONLY = /^(?:\[[\w$.]+(?:=[^\]\s]+)?\]|[\w$.]+)?$/;
const JSDOC_NAME_TAGS = new Set(['@param', '@property', '@typedef', '@callback']);
const JSDOC_TEMPLATE_NAMES = /^[\w$]+(?:\s*,\s*[\w$]+)*$/;

/** @param {string} text @returns {string} */
function withoutTypeExpressions(text) {
  let depth = 0;
  let kept = '';
  for (const char of text) {
    if (char === '{') depth += 1;
    else if (char === '}') depth -= 1;
    else if (depth === 0) kept += char;
  }
  return kept;
}

/** @param {string} tag @returns {boolean} */
function isTypeOnlyTag(tag) {
  if (!JSDOC_TYPE_TAG.test(tag)) return false;
  const [name] = tag.split(/\s/, 1);
  const rest = tag.slice(name.length).trim();
  if (JSDOC_NAME_TAGS.has(name)) return JSDOC_NAME_ONLY.test(rest);
  if (name === '@template') return JSDOC_TEMPLATE_NAMES.test(rest);
  return rest === '';
}

/** @param {{ type: string, value: string }} comment @returns {boolean} */
function isTypeOnlyJsdoc(comment) {
  if (comment.type !== 'Block' || !comment.value.startsWith('*')) return false;
  const text = withoutTypeExpressions(comment.value.slice(1).replace(/^\s*\*/gm, ' ')).trim();
  if (!text.startsWith('@')) return false;
  return text.split(/\s(?=@)/).every(tag => isTypeOnlyTag(tag.trim()));
}

const localPlugin = {
  rules: {
    'no-comment': {
      meta: { type: 'problem', schema: [] },
      create(context) {
        return {
          Program() {
            for (const comment of context.sourceCode.getAllComments()) {
              if (comment.type !== 'Shebang' && !isTypeOnlyJsdoc(comment)) {
                context.report({ loc: comment.loc, message: COMMENT_MESSAGE });
              }
            }
          },
        };
      },
    },
    'no-type-suppression': {
      meta: { type: 'problem', schema: [] },
      create(context) {
        return {
          Program() {
            for (const comment of context.sourceCode.getAllComments()) {
              if (TYPE_SUPPRESSION_PATTERN.test(comment.value)) {
                context.report({ loc: comment.loc, message: TYPE_SUPPRESSION_MESSAGE });
              }
            }
          },
        };
      },
    },
  },
};
const MAX_NESTING_DEPTH = 2;

const DOMAIN_FILES = [
  'src/app-state.js', 'src/brew-session.js', 'src/brew-shape.js', 'src/brew-timer.js', 'src/format.js', 'src/item-at.js',
  'src/offline-status.js', 'src/recipe-filter.js', 'src/recipe-links.js', 'src/share-link.js', 'src/recipe-store.js', 'src/settings-store.js', 'src/recipes.js', 'src/types.js',
];
const DOM_GLOBALS = ['document', 'window', 'navigator', 'FormData'].map(name => ({ name, message: DOM_MESSAGE }));
const TIMER_GLOBALS = ['setInterval', 'setTimeout'].map(name => ({ name, message: TIMER_MESSAGE }));
export default [
  { ignores: ['dist/', 'node_modules/'] },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: { ...globals.browser } },
  },
  {
    files: ['worker/**/*.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: { ...globals.serviceworker } },
  },
  {
    files: ['public/sw.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'script', globals: { ...globals.serviceworker } },
  },
  {
    files: ['tests/**/*.js', 'scripts/**/*.mjs', 'eslint.config.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: { ...globals.node } },
  },
  {
    files: ['**/*.js', '**/*.mjs'],
    plugins: { local: localPlugin },
    rules: { 'local/no-comment': 'error' },
  },
  {
    files: ['src/**/*.js', 'public/sw.js'],
    rules: {
      'local/no-type-suppression': 'error',
      eqeqeq: 'error',
      'no-unused-vars': 'error',
      'max-len': ['error', { code: MAX_LINE_LENGTH, ignoreUrls: true, ignoreRegExpLiterals: true }],
      'max-depth': ['error', MAX_NESTING_DEPTH],
      'no-restricted-syntax': [
        'error',
        { selector: 'CatchClause > BlockStatement[body.length=0]', message: SWALLOWED_CATCH_MESSAGE },
        {
          selector: "CallExpression[callee.property.name='catch'] > ArrowFunctionExpression[body.type='BlockStatement'][body.body.length=0]",
          message: SWALLOWED_CATCH_MESSAGE,
        },
      ],
      'no-restricted-properties': ['error', { object: 'localStorage', message: LOCAL_STORAGE_MESSAGE }],
      'no-restricted-globals': ['error', ...TIMER_GLOBALS],
      'no-magic-numbers': ['error', { ignore: [0, 1, -1], ignoreArrayIndexes: true, enforceConst: true }],
    },
  },
  {
    files: ['worker/**/*.js'],
    rules: { 'local/no-type-suppression': 'error' },
  },
  {
    files: ['src/storage.js'],
    rules: { 'no-restricted-properties': 'off' },
  },
  {
    files: DOMAIN_FILES,
    rules: {
      'no-restricted-globals': ['error', ...DOM_GLOBALS, ...TIMER_GLOBALS],
      'no-restricted-imports': ['error', { patterns: [{ group: ['**/views/*', '**/views'], message: DOM_MESSAGE }] }],
    },
  },
  {
    files: ['src/brew-timer.js'],
    rules: { 'no-restricted-globals': ['error', ...DOM_GLOBALS] },
  },
  {
    files: ['public/sw.js'],
    rules: { 'no-restricted-globals': ['error', { name: 'setInterval', message: TIMER_MESSAGE }] },
  },
];
