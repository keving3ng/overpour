import assert from 'node:assert/strict';
import test, { afterEach, beforeEach } from 'node:test';
import { appState } from '../src/app-state.js';
import { BACKUP_FORMAT, BACKUP_VERSION, createBackup, parseBackup, restoreBackup } from '../src/backup.js';
import { loadSavedRecipes, persistRecipes, preferredRecipeId, savePreferredRecipeId } from '../src/recipe-store.js';
import { builtInRecipes, DEFAULT_RECIPE_ID } from '../src/recipes.js';
import { saveLibraryFilterChoice, savedLibraryFilters, saveSoundCues, soundCuesEnabled } from '../src/settings-store.js';

const STEPS = [{ title: 'Pour', at: 0, note: 'Pour', target: 250 }];
const MINE = { id: 'custom-1', name: 'Mine', brewer: 'V60', coffee: 15, water: 250, time: '2:30', color: 'gold', steps: STEPS };
const OTHER = { ...MINE, id: 'custom-2', name: 'Other', prep: ['Rinse the filter'], description: 'Bright' };
const NOW = new Date('2026-12-13T10:00:00Z');

test('POUR-79 a backup holding a recipe with out-of-order steps is refused, and a stored one is set aside, not lost', () => {
  const steps = [{ title: 'Late', at: 60, note: 'Pour', target: 100 }, { title: 'Early', at: 10, note: 'Pour', target: 250 }];
  const damaged = { ...MINE, id: 'custom-3', steps };
  const storage = installStorage();
  appState.customRecipes = [MINE];
  assert.equal(persistRecipes(), true);
  const exported = createBackup(NOW);
  assert.ok(exported.ok);
  const parsed = parseBackup(JSON.stringify({ ...exported.value, recipes: [MINE, damaged] }));
  assert.equal(parsed.ok, false);
  assert.match(parsed.message, /recipe 2 is incomplete or damaged/);
  const [recipesKey] = [...storage.values.entries()].find(([, value]) => value.includes(MINE.id));
  storage.setItem(recipesKey, storage.getItem(recipesKey).replace(JSON.stringify(MINE.steps), JSON.stringify(steps)));
  loadSavedRecipes();
  assert.deepEqual(appState.customRecipes, []);
  assert.equal(appState.setAsideRecipes, 1);
});

function installStorage() {
  const values = new Map();
  const storage = {
    values,
    failingWrite: 0,
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem(key, value) {
      if (storage.failingWrite > 0 && --storage.failingWrite === 0) throw new Error('quota exceeded');
      values.set(key, String(value));
    },
    removeItem: key => values.delete(key),
  };
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true });
  return storage;
}

function resetApp() {
  appState.customRecipes = [];
  appState.lastStoredRecipes = [];
  appState.setAsideRecipes = 0;
  appState.recipes = [...builtInRecipes];
}

beforeEach(resetApp);
afterEach(() => {
  delete globalThis.localStorage;
});

test('POUR-45 export, clear site data, import: every custom recipe and setting comes back', () => {
  installStorage();
  appState.customRecipes = [MINE, OTHER];
  assert.equal(persistRecipes(), true);
  savePreferredRecipeId(OTHER.id);
  saveSoundCues(true);
  saveLibraryFilterChoice({ water: 250, coffee: 15 });
  const exported = createBackup(NOW);
  assert.ok(exported.ok);
  assert.equal(exported.value.format, BACKUP_FORMAT);
  assert.equal(exported.value.version, BACKUP_VERSION);
  const file = JSON.stringify(exported.value);

  installStorage();
  resetApp();
  loadSavedRecipes();
  assert.deepEqual(appState.customRecipes, []);
  const parsed = parseBackup(file);
  assert.ok(parsed.ok);
  const restored = restoreBackup(parsed.value);
  assert.deepEqual(restored, { ok: true, value: { imported: 2 } });

  resetApp();
  loadSavedRecipes();
  assert.deepEqual(appState.customRecipes, [MINE, OTHER]);
  assert.equal(preferredRecipeId(), OTHER.id);
  assert.equal(soundCuesEnabled(), true);
  assert.deepEqual(savedLibraryFilters(), { water: 250, coffee: 15 });
});

test('POUR-45 import keeps recipes already on the device and replaces ones with the same id', () => {
  installStorage();
  appState.customRecipes = [MINE, OTHER];
  persistRecipes();
  const settings = { defaultRecipeId: DEFAULT_RECIPE_ID, soundCues: false, libraryFilters: { water: null, coffee: null } };
  const renamed = { ...MINE, name: 'Mine, renamed' };
  const parsed = parseBackup(JSON.stringify({ format: BACKUP_FORMAT, version: 1, recipes: [renamed], settings }));
  assert.ok(parsed.ok);
  assert.equal(restoreBackup(parsed.value).ok, true);
  resetApp();
  loadSavedRecipes();
  assert.deepEqual(appState.customRecipes, [OTHER, renamed]);
});

test('POUR-61 import keeps a recipe another tab saved after this tab loaded', () => {
  const storage = installStorage();
  loadSavedRecipes();
  storage.setItem('overpour.recipes.v1', JSON.stringify([OTHER]));
  const settings = { defaultRecipeId: DEFAULT_RECIPE_ID, soundCues: false, libraryFilters: { water: null, coffee: null } };
  const parsed = parseBackup(JSON.stringify({ format: BACKUP_FORMAT, version: 1, recipes: [MINE], settings }));
  assert.ok(parsed.ok);
  assert.equal(restoreBackup(parsed.value).ok, true);
  assert.deepEqual(appState.customRecipes, [OTHER, MINE]);
  assert.deepEqual(JSON.parse(storage.values.get('overpour.recipes.v1') ?? '[]'), [OTHER, MINE]);
});

test('POUR-45 a failed import write puts the previous data back', () => {
  const storage = installStorage();
  appState.customRecipes = [MINE];
  persistRecipes();
  saveSoundCues(false);
  const before = new Map(storage.values);
  const settings = { defaultRecipeId: OTHER.id, soundCues: true, libraryFilters: { water: 250, coffee: null } };
  const parsed = parseBackup(JSON.stringify({ format: BACKUP_FORMAT, version: 1, recipes: [OTHER], settings }));
  assert.ok(parsed.ok);
  storage.failingWrite = 3;
  assert.equal(restoreBackup(parsed.value).ok, false);
  assert.deepEqual(storage.values, before);
  assert.deepEqual(appState.customRecipes, [MINE]);
});

const GOOD = { format: BACKUP_FORMAT, version: 1, recipes: [MINE], settings: { defaultRecipeId: MINE.id, soundCues: true, libraryFilters: {} } };
const BAD_FILES = [
  ['not JSON', 'hello', /not an Overpour backup/],
  ['JSON of another app', JSON.stringify({ recipes: [] }), /not an Overpour backup/],
  ['a newer version', JSON.stringify({ ...GOOD, version: BACKUP_VERSION + 1 }), /newer version/],
  ['no version', JSON.stringify({ ...GOOD, version: undefined }), /version is missing/],
  ['no recipe list', JSON.stringify({ ...GOOD, recipes: {} }), /no recipe list/],
  ['a damaged recipe', JSON.stringify({ ...GOOD, recipes: [MINE, { ...OTHER, steps: [] }] }), /recipe 2 is incomplete/],
  ['a built-in recipe', JSON.stringify({ ...GOOD, recipes: [{ ...MINE, id: DEFAULT_RECIPE_ID }] }), /built-in/],
  ['duplicate ids', JSON.stringify({ ...GOOD, recipes: [MINE, MINE] }), /share one id/],
  ['damaged settings', JSON.stringify({ ...GOOD, settings: { soundCues: 'yes' } }), /settings/],
  ['an oversized file', ' '.repeat(2_000_001), /too large/],
];

test('POUR-45 bad backup files are rejected whole, with the reason', async t => {
  assert.ok(parseBackup(JSON.stringify(GOOD)).ok, 'the base file is valid');
  for (const [name, text, message] of BAD_FILES) {
    await t.test(name, () => {
      const result = parseBackup(text);
      assert.equal(result.ok, false);
      assert.match(result.ok ? '' : result.message, message);
    });
  }
});

test('POUR-62 recipes set aside because they failed validation are exported and come back on import', () => {
  const broken = { id: 'broken', name: 'Half a recipe' };
  const storage = installStorage();
  storage.setItem('overpour.recipes.v1', JSON.stringify([MINE, broken]));
  loadSavedRecipes();
  const exported = createBackup(NOW);
  assert.ok(exported.ok);
  assert.deepEqual(exported.value.recipes, [MINE]);
  assert.deepEqual(exported.value.setAside, [broken]);

  installStorage();
  resetApp();
  const parsed = parseBackup(JSON.stringify(exported.value));
  assert.ok(parsed.ok);
  assert.deepEqual(restoreBackup(parsed.value), { ok: true, value: { imported: 1 } });
  assert.equal(appState.setAsideRecipes, 1);
  const again = createBackup(NOW);
  assert.ok(again.ok);
  assert.deepEqual(again.value.setAside, [broken]);
});
