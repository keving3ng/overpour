import assert from 'node:assert/strict';
import test, { afterEach, beforeEach } from 'node:test';
import { appState } from '../src/app-state.js';
import { forgetLegacyBrew, preferredRecipeId, savePreferredRecipeId } from '../src/recipe-store.js';
import { DEFAULT_RECIPE_ID } from '../src/recipes.js';

const PREFERRED_KEY = 'overpour.preferred.v1';
const LEGACY_BREW_KEY = 'overpour.brew.v1';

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

test('POUR-85 an unknown default recipe id falls back to the normal default', () => {
  installStorage({ [PREFERRED_KEY]: JSON.stringify('no-such-recipe') });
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
