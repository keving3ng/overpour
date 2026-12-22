import assert from 'node:assert/strict';
import test from 'node:test';
import { historyMode, readScreenEntry, screenEntry } from '../src/screen-history.js';

test('POUR-57 a new screen adds a history entry; first loads, re-renders, Back/Forward and leaving the editor rewrite it', () => {
  const cases = [
    { change: { screen: 'detail', shownScreen: 'home', entryScreen: 'home', restoring: false }, mode: 'push' },
    { change: { screen: 'brew', shownScreen: 'detail', entryScreen: 'detail', restoring: false }, mode: 'push' },
    { change: { screen: 'home', shownScreen: '', entryScreen: 'home', restoring: false }, mode: 'replace' },
    { change: { screen: 'brew', shownScreen: 'brew', entryScreen: 'brew', restoring: false }, mode: 'replace' },
    { change: { screen: 'detail', shownScreen: 'brew', entryScreen: 'detail', restoring: true }, mode: 'replace' },
    { change: { screen: 'detail', shownScreen: 'editor', entryScreen: 'editor', restoring: false }, mode: 'replace' },
    { change: { screen: 'summary', shownScreen: 'brew', entryScreen: 'brew', restoring: false }, mode: 'replace' },
    { change: { screen: 'brew', shownScreen: 'summary', entryScreen: 'summary', restoring: false }, mode: 'replace' },
  ];
  for (const { change, mode } of cases) assert.equal(historyMode(change), mode, JSON.stringify(change));
});

test('POUR-57 recipe and brew screens keep the recipe link as their address; other screens use /', () => {
  assert.equal(screenEntry('detail', 'v60-30-500').url, '/r/v60-30-500');
  assert.equal(screenEntry('brew', 'v60-30-500').url, '/r/v60-30-500');
  assert.deepEqual(screenEntry('editor', 'v60-30-500'), { entry: { screen: 'editor', recipeId: 'v60-30-500' }, url: '/' });
  assert.deepEqual(screenEntry('library', 'v60-30-500'), { entry: { screen: 'library', recipeId: null }, url: '/' });
});

test('POUR-57 a history entry from before screen history (null or foreign state) reads as home', () => {
  for (const state of [null, undefined, 'x', { screen: 3 }]) assert.deepEqual(readScreenEntry(state), { screen: 'home', recipeId: null });
});
