import js from '@eslint/js';
import globals from 'globals';

const SWALLOWED_CATCH_MESSAGE =
  'Do not swallow errors. Return a typed result, log it with console.warn, or surface a notice via setNotice(); see src/storage.js.';
const LOCAL_STORAGE_MESSAGE = 'Use the storage module (src/storage.js); do not call localStorage directly.';
const TIMER_MESSAGE = 'Timers live in the brew-timer module with a single stop(); do not add timers in views. Cleanup: POUR-18.';
const MAGIC_NUMBER_MESSAGE = 'Name this value as a constant at the top of the module. Cleanup: POUR-18.';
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

// Rules that fail on today's code are at "warn" until their cleanup ticket lands
// (POUR-18 timers and magic numbers); that ticket flips them to "error".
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
      'max-len': ['error', { code: MAX_LINE_LENGTH, ignoreUrls: true, ignoreStrings: true, ignoreTemplateLiterals: true, ignoreRegExpLiterals: true }],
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
      'no-restricted-globals': [
        'warn',
        { name: 'setInterval', message: TIMER_MESSAGE },
        { name: 'setTimeout', message: TIMER_MESSAGE },
      ],
      // Fix: name this value as a constant at the top of the module (cleanup: POUR-18). ESLint has no custom message for this rule.
      'no-magic-numbers': ['warn', { ignore: [0, 1, -1], ignoreArrayIndexes: true, enforceConst: true }],
    },
  },
  {
    files: ['src/storage.js'],
    rules: { 'no-restricted-properties': 'off' },
  },
  {
    files: ['src/brew-timer.js'],
    rules: { 'no-restricted-globals': 'off' },
  },
];
