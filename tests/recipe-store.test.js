import assert from 'node:assert/strict';
import test, { afterEach, beforeEach } from 'node:test';
import { appState } from '../src/app-state.js';
import { loadSavedRecipes, persistRecipes, preferredRecipeId, reloadSavedRecipes, savePreferredRecipeId } from '../src/recipe-store.js';
import { builtInRecipes, DEFAULT_RECIPE_ID } from '../src/recipes.js';

const RECIPES_KEY = 'overpour.recipes.v1';
const PREFERRED_KEY = 'overpour.preferred.v1';
const LEGACY_BREW_KEY = 'overpour.brew.v1';
const CUSTOM_RECIPE = {
  id: 'custom-1', name: 'Mine', brewer: 'V60', coffee: 15, water: 250, time: '2:30', steps: [{ title: 'Pour', at: 0, note: 'Pour', target: 250 }],
};

function installStorage(initial) {
  const values = new Map(Object.entries(initial));
  const failIfBroken = () => {
    if (storage.broken) throw new Error('storage unavailable');
  };
  const storage = {
    values,
    broken: false,
    getItem(key) { failIfBroken(); return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { failIfBroken(); values.set(key, String(value)); },
    removeItem(key) { failIfBroken(); values.delete(key); },
  };
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true });
  return storage;
}

beforeEach(() => {
  appState.customRecipes = [];
  appState.lastStoredRecipes = [];
  appState.setAsideRecipes = 0;
  appState.recipes = [...builtInRecipes];
  appState.notice = '';
});

afterEach(() => {
  delete globalThis.localStorage;
});

test('saved recipes load, invalid ones are left out of the list, and the old saved-brew key is removed on load', () => {
  const storage = installStorage({
    [RECIPES_KEY]: JSON.stringify([CUSTOM_RECIPE, { id: 'broken' }]),
    [LEGACY_BREW_KEY]: JSON.stringify({ recipeId: 'daily', elapsed: 90 }),
  });
  loadSavedRecipes();
  assert.deepEqual(appState.customRecipes.map(recipe => recipe.id), ['custom-1']);
  assert.equal(appState.recipes.at(-1)?.id, 'custom-1');
  assert.equal(appState.recipes.at(-1)?.builtIn, false);
  assert.equal(appState.notice, '');
  assert.equal(storage.values.has(LEGACY_BREW_KEY), false);
});

test('POUR-71 a failed removal of the old saved-brew key on load is logged, not ignored', t => {
  const storage = installStorage({ [LEGACY_BREW_KEY]: '{}' });
  storage.removeItem = () => { throw new Error('remove refused'); };
  const warn = t.mock.method(console, 'warn', () => {});
  loadSavedRecipes();
  assert.ok(warn.mock.calls.some(call => /remove refused/.test(String(call.arguments[0]))));
});

test('POUR-17 unreadable storage on load tells the user and the built-in recipes still work', () => {
  const storage = installStorage({});
  storage.broken = true;
  loadSavedRecipes();
  assert.match(appState.notice, /^Could not read saved recipes on this device/);
  assert.equal(appState.customRecipes.length, 0);
  assert.equal(appState.recipes.length, builtInRecipes.length);
});

test('POUR-17 a failed recipe save reports failure and leaves the recipe list as it was', () => {
  const storage = installStorage({ [RECIPES_KEY]: '[]' });
  appState.customRecipes = [CUSTOM_RECIPE];
  storage.broken = true;
  assert.equal(persistRecipes(), false);
  assert.equal(appState.recipes.length, builtInRecipes.length);
  storage.broken = false;
  assert.equal(persistRecipes(), true);
  assert.equal(appState.recipes.length, builtInRecipes.length + 1);
  assert.equal(JSON.parse(storage.values.get(RECIPES_KEY) ?? '[]').length, 1);
});

test('POUR-17 the default recipe falls back to the built-in one and tells the user when storage is unreadable', () => {
  const storage = installStorage({ [PREFERRED_KEY]: JSON.stringify('clean') });
  assert.equal(preferredRecipeId(), 'clean');
  assert.equal(savePreferredRecipeId('bright'), true);
  assert.equal(preferredRecipeId(), 'bright');

  storage.broken = true;
  assert.equal(preferredRecipeId(), DEFAULT_RECIPE_ID);
  assert.equal(appState.notice, 'Could not read your default recipe on this device.');
  appState.notice = 'Recipe saved on this device.';
  preferredRecipeId();
  assert.equal(appState.notice, 'Recipe saved on this device.');
  assert.equal(savePreferredRecipeId('clean'), false);
});

test('POUR-70 saved copies of built-in recipes are deleted once on load; other recipes stay', () => {
  const COPIES_REMOVED_KEY = 'overpour.copies-removed.v1';
  const builtInName = builtInRecipes[0]?.name ?? '';
  const copy = { ...CUSTOM_RECIPE, id: 'custom-copy', name: `${builtInName} copy` };
  const lookalike = { ...CUSTOM_RECIPE, id: 'custom-2', name: 'My copy' };
  const cases = [
    { label: 'first load deletes the copy and resets a default that pointed at it', done: undefined, kept: ['custom-1', 'custom-2'], preferred: DEFAULT_RECIPE_ID },
    { label: 'after the cleanup has run, a recipe the user names like a copy stays', done: 'true', kept: ['custom-1', 'custom-copy', 'custom-2'], preferred: 'custom-copy' },
  ];
  for (const { label, done, kept, preferred } of cases) {
    const storage = installStorage({
      [RECIPES_KEY]: JSON.stringify([CUSTOM_RECIPE, copy, lookalike]),
      [PREFERRED_KEY]: JSON.stringify('custom-copy'),
      ...(done ? { [COPIES_REMOVED_KEY]: done } : {}),
    });
    loadSavedRecipes();
    assert.deepEqual(appState.customRecipes.map(recipe => recipe.id), kept, label);
    assert.deepEqual(JSON.parse(storage.values.get(RECIPES_KEY) ?? '[]').map(recipe => recipe.id), kept, label);
    assert.equal(appState.recipes.length, builtInRecipes.length + kept.length, label);
    assert.equal(preferredRecipeId(), preferred, label);
    assert.equal(storage.values.get(COPIES_REMOVED_KEY), 'true', label);
  }
});

test('POUR-61 saving in one tab keeps recipe changes another tab saved since this tab loaded', () => {
  const recipe = id => ({ ...CUSTOM_RECIPE, id, name: id });
  const cases = [
    { label: 'a recipe added in the other tab stays when this tab adds one', loaded: ['a'], other: ['a', 'b'], change: list => [...list, recipe('c')], saved: ['a', 'b', 'c'] },
    { label: 'a recipe deleted in the other tab is not brought back', loaded: ['a', 'b'], other: ['a'], change: list => [...list, recipe('c')], saved: ['a', 'c'] },
    { label: 'a recipe deleted here stays deleted while the other tab’s new one stays', loaded: ['a', 'b'], other: ['a', 'b', 'd'], change: list => list.filter(item => item.id !== 'a'), saved: ['b', 'd'] },
    { label: 'an edit here replaces the stored copy in place', loaded: ['a', 'b'], other: ['b', 'a'], change: list => list.map(item => item.id === 'a' ? { ...item, name: 'edited' } : item), saved: ['b', 'a'], name: 'edited' },
  ];
  for (const { label, loaded, other, change, saved, name } of cases) {
    const storage = installStorage({ [RECIPES_KEY]: JSON.stringify(loaded.map(recipe)) });
    loadSavedRecipes();
    storage.setItem(RECIPES_KEY, JSON.stringify(other.map(recipe)));
    appState.customRecipes = change(appState.customRecipes);
    assert.equal(persistRecipes(), true, label);
    const stored = JSON.parse(storage.values.get(RECIPES_KEY) ?? '[]');
    assert.deepEqual(stored.map(item => item.id), saved, label);
    assert.deepEqual(appState.customRecipes.map(item => item.id), saved, label);
    assert.equal(appState.recipes.length, builtInRecipes.length + saved.length, label);
    if (name) assert.equal(stored.find(item => item.id === 'a')?.name, name, label);
  }
});

test('POUR-61 reloading after another tab saved shows its recipes, so a later save here keeps them', () => {
  const storage = installStorage({ [RECIPES_KEY]: JSON.stringify([CUSTOM_RECIPE]) });
  loadSavedRecipes();
  const other = { ...CUSTOM_RECIPE, id: 'custom-2', name: 'Theirs' };
  storage.setItem(RECIPES_KEY, JSON.stringify([other]));
  reloadSavedRecipes();
  assert.deepEqual(appState.recipes.slice(builtInRecipes.length).map(recipe => recipe.id), ['custom-2']);
  appState.customRecipes = [...appState.customRecipes, CUSTOM_RECIPE];
  assert.equal(persistRecipes(), true);
  assert.deepEqual(JSON.parse(storage.values.get(RECIPES_KEY) ?? '[]').map(recipe => recipe.id), ['custom-2', 'custom-1']);
});

test('POUR-62 a stored recipe that fails validation is set aside, not deleted by the next save', () => {
  const SET_ASIDE_KEY = 'overpour.recipes-set-aside.v1';
  const broken = { id: 'broken', name: 'Half a recipe' };
  const storage = installStorage({ [RECIPES_KEY]: JSON.stringify([CUSTOM_RECIPE, broken]) });
  loadSavedRecipes();
  assert.deepEqual(appState.customRecipes.map(recipe => recipe.id), ['custom-1']);
  assert.equal(appState.setAsideRecipes, 1);
  appState.customRecipes = [...appState.customRecipes, { ...CUSTOM_RECIPE, id: 'custom-2' }];
  assert.equal(persistRecipes(), true);
  assert.deepEqual(JSON.parse(storage.values.get(RECIPES_KEY) ?? '[]').map(recipe => recipe.id), ['custom-1', 'custom-2']);
  assert.deepEqual(JSON.parse(storage.values.get(SET_ASIDE_KEY) ?? '[]'), [broken]);
});
