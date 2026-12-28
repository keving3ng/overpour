import assert from 'node:assert/strict';
import test from 'node:test';
import { pourFor, todayLine, utcDay, validatePour } from '../src/pour-counter.js';
import { builtInRecipes } from '../src/recipes.js';
import { POURS_TABLE_SQL } from '../worker/schema.js';

test('POUR-47 a finished brew reports its method and recipe id', () => {
  const cases = [
    [{ id: 'daily', brewer: 'HARIO V60 · Tetsu Kasuya' }, { method: 'v60', recipeId: 'daily' }],
    [{ id: 'chemex-45-750', brewer: 'Chemex · Counter Culture Coffee' }, { method: 'chemex', recipeId: 'chemex-45-750' }],
  ];
  for (const [recipe, expected] of cases) assert.deepEqual(pourFor(recipe), expected, recipe.id);
});

test('POUR-47 every built-in recipe reports a body the API accepts', () => {
  for (const recipe of builtInRecipes) assert.equal(validatePour(pourFor(recipe)).ok, true, recipe.id);
});

test('POUR-47 the API rejects unknown methods and recipe ids, and a method that is not the recipe\'s (POUR-89)', () => {
  const cases = [
    [{ method: 'v60' }, { ok: false, message: 'Unknown recipe id' }],
    [{ method: 'espresso' }, { ok: false, message: 'Unknown method' }],
    [{ method: 'v60', recipeId: 'not-a-recipe' }, { ok: false, message: 'Unknown recipe id' }],
    [null, { ok: false, message: 'Expected a JSON object' }],
    [{ method: 'v60', recipeId: ['daily'] }, { ok: false, message: 'Unknown recipe id' }],
    [{ method: 'chemex', recipeId: 'daily' }, { ok: false, message: 'Method does not match the recipe' }],
  ];
  for (const [body, expected] of cases) assert.deepEqual(validatePour(body), expected, JSON.stringify(body));
});

test('POUR-47 today\'s line names the recipe\'s method, and a broken answer shows nothing', () => {
  const v60 = { brewer: 'HARIO V60' };
  assert.equal(todayLine({ methods: { v60: 128 } }, v60), '128 V60s brewed today');
  assert.equal(todayLine({ methods: { v60: 1 } }, v60), '1 V60 brewed today');
  assert.equal(todayLine({ error: 'down' }, v60), null);
  for (const count of ['many', -1, 1.5]) assert.equal(todayLine({ methods: { v60: count } }, v60), null, String(count));
});

test('POUR-130 nothing is shown when no brew of the method was counted today', () => {
  for (const methods of [{}, { v60: 0 }, { chemex: 3 }]) assert.equal(todayLine({ methods }, { brewer: 'HARIO V60' }), null, JSON.stringify(methods));
});

test('POUR-47 schema review: the pours table stores only day, method, recipe id and a count', () => {
  const columns = [...POURS_TABLE_SQL.matchAll(/^\s+(\w+)\s+(?:TEXT|INTEGER)/gm)].map(match => match[1]);
  assert.deepEqual(columns, ['day', 'method', 'recipe_id', 'count']);
});

test('POUR-88 brews are counted by calendar day in UTC', () => {
  assert.equal(utcDay(new Date('2026-12-22T23:30:00Z')), '2026-12-22');
  assert.equal(utcDay(new Date('2026-12-22T19:30:00-05:00')), '2026-12-23');
});
