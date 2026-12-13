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

// Bans type-check suppressions and JSDoc `any` (`@type {any}`, `@param {any}`, `{*}`), which would defeat `npm run typecheck`.
const localPlugin = {
  rules: {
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

// Domain modules hold data, validation and the brew timer. They must not touch the DOM or import from src/views/.
// Each file group lists its own `no-restricted-globals` because a later config block replaces an earlier one's list rather than merging with it.
const DOMAIN_FILES = [
  'src/app-state.js', 'src/backup.js', 'src/brew-session.js', 'src/brew-timer.js', 'src/format.js', 'src/item-at.js',
  'src/recipe-filter.js', 'src/recipe-links.js', 'src/recipe-scale.js', 'src/recipe-store.js', 'src/recipe-validation.js', 'src/settings-store.js', 'src/recipes.js', 'src/types.js',
];
const DOM_GLOBALS = ['document', 'window', 'navigator', 'FormData'].map(name => ({ name, message: DOM_MESSAGE }));
const TIMER_GLOBALS = ['setInterval', 'setTimeout'].map(name => ({ name, message: TIMER_MESSAGE }));
// Remaining error-level violations are recorded in eslint-suppressions.json, a shrink-only baseline:
// never add entries; fix the code, then run `npx eslint --prune-suppressions`.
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
    files: ['src/**/*.js', 'public/sw.js'],
    plugins: { local: localPlugin },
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
      // Fix: name this value as a constant at the top of the module. ESLint has no custom message for this rule.
      'no-magic-numbers': ['error', { ignore: [0, 1, -1], ignoreArrayIndexes: true, enforceConst: true }],
    },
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
    // The only file allowed to create timers; it still may not touch the DOM.
    files: ['src/brew-timer.js'],
    rules: { 'no-restricted-globals': ['error', ...DOM_GLOBALS] },
  },
];
