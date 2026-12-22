import assert from 'node:assert/strict';
import test, { afterEach } from 'node:test';
import { brewCountingEnabled, saveBrewCounting, saveLibraryFilterChoice, savedLibraryFilters, saveSoundCues, soundCuesEnabled } from '../src/settings-store.js';

const SOUND_KEY = 'overpour.sound.v1';

function installStorage(initial) {
  const values = new Map(Object.entries(initial));
  const storage = {
    values,
    broken: false,
    getItem(key) { if (storage.broken) throw new Error('storage unavailable'); return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { if (storage.broken) throw new Error('storage unavailable'); values.set(key, String(value)); },
  };
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true });
  return storage;
}

afterEach(() => {
  delete globalThis.localStorage;
});

test('POUR-41 sound cues are off until turned on, and the choice is remembered', () => {
  const storage = installStorage({});
  assert.equal(soundCuesEnabled(), false);
  assert.equal(saveSoundCues(true), true);
  assert.equal(storage.values.get(SOUND_KEY), 'true');
  assert.equal(soundCuesEnabled(), true);
  assert.equal(saveSoundCues(false), true);
  assert.equal(soundCuesEnabled(), false);
});

test('POUR-41 a junk saved value or unreadable storage means sound stays off, and a failed save reports failure', () => {
  const storage = installStorage({ [SOUND_KEY]: '"yes"' });
  assert.equal(soundCuesEnabled(), false);
  storage.broken = true;
  assert.equal(soundCuesEnabled(), false);
  assert.equal(saveSoundCues(true), false);
});

test('POUR-42 library filters are remembered, and unreadable storage means no filters', () => {
  const storage = installStorage({});
  assert.deepEqual(savedLibraryFilters(), { water: null, coffee: null });
  assert.equal(saveLibraryFilterChoice({ water: 500, coffee: null }), true);
  assert.deepEqual(savedLibraryFilters(), { water: 500, coffee: null });
  storage.broken = true;
  assert.deepEqual(savedLibraryFilters(), { water: null, coffee: null });
  assert.equal(saveLibraryFilterChoice({ water: 250, coffee: 15 }), false);
});

test('POUR-88 brews are counted until switched off, and never when the choice cannot be read', () => {
  const storage = installStorage({});
  assert.equal(brewCountingEnabled(), true);
  assert.equal(saveBrewCounting(false), true);
  assert.equal(brewCountingEnabled(), false);
  saveBrewCounting(true);
  storage.broken = true;
  assert.equal(brewCountingEnabled(), false);
});
