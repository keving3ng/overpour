import assert from 'node:assert/strict';
import test, { afterEach, beforeEach } from 'node:test';
import { appState } from '../src/app-state.js';
import { forgetLegacyBrew, preferredRecipeId, savedRecipes, savePreferredRecipeId } from '../src/recipe-store.js';
import { DEFAULT_RECIPE_ID } from '../src/recipes.js';

const RECIPES_KEY = 'overpour.recipes.v1';
const SET_ASIDE_KEY = 'overpour.recipes-set-aside.v1';
const PREFERRED_KEY = 'overpour.preferred.v1';
const LEGACY_BREW_KEY = 'overpour.brew.v1';
const OWN_RECIPE = {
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
  appState.notice = '';
});

afterEach(() => {
  delete globalThis.localStorage;
});

test('POUR-85 saved recipes, set-aside ones included, are listed and left in storage exactly as they were', () => {
  const stored = { [RECIPES_KEY]: JSON.stringify([OWN_RECIPE]), [SET_ASIDE_KEY]: JSON.stringify([{ id: 'broken' }]) };
  const storage = installStorage(stored);
  forgetLegacyBrew();
  assert.deepEqual(savedRecipes(), [OWN_RECIPE, { id: 'broken' }]);
  assert.deepEqual(Object.fromEntries(storage.values), stored);
});

test('POUR-85 a default that points at a recipe of your own falls back to the built-in default', () => {
  installStorage({ [PREFERRED_KEY]: JSON.stringify(OWN_RECIPE.id) });
  assert.equal(preferredRecipeId(), DEFAULT_RECIPE_ID);
  assert.equal(appState.notice, '');
});

test('POUR-71 a failed removal of the old saved-brew key on load is logged, not ignored', t => {
  const storage = installStorage({ [LEGACY_BREW_KEY]: '{}' });
  storage.removeItem = () => { throw new Error('remove refused'); };
  const warn = t.mock.method(console, 'warn', () => {});
  forgetLegacyBrew();
  assert.ok(warn.mock.calls.some(call => /remove refused/.test(String(call.arguments[0]))));
});

test('POUR-17 the default recipe falls back to the built-in one and tells the user when storage is unreadable', () => {
  const storage = installStorage({ [PREFERRED_KEY]: JSON.stringify('clean') });
  assert.equal(preferredRecipeId(), 'clean');
  assert.equal(savePreferredRecipeId('bright'), true);
  assert.equal(preferredRecipeId(), 'bright');

  storage.broken = true;
  assert.equal(preferredRecipeId(), DEFAULT_RECIPE_ID);
  assert.equal(appState.notice, 'Could not read your default recipe on this device.');
  appState.notice = 'An earlier notice.';
  preferredRecipeId();
  assert.equal(appState.notice, 'An earlier notice.');
  assert.equal(savePreferredRecipeId('clean'), false);
});
