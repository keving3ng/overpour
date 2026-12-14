import assert from 'node:assert/strict';
import test from 'node:test';
import { filterRecipes, parseStoredFilters, sortedPositiveUnique } from '../src/recipe-filter.js';
import { builtInRecipes } from '../src/recipes.js';
import { isValidStoredRecipe, parseTime } from '../src/recipe-validation.js';

test('built-in recipes all pass the stored-recipe check and have rising times and water targets ending at the full amount', () => {
  assert.equal(builtInRecipes.length, 11);
  for (const recipe of builtInRecipes) {
    assert.equal(isValidStoredRecipe(recipe), true, `${recipe.id} is not a valid recipe`);
    const totalSeconds = parseTime(recipe.time);
    assert.ok(totalSeconds >= 30, `${recipe.id} total time is under 30 s`);
    assert.equal(recipe.steps[0]?.at, 0, `${recipe.id} first step should start at 0 s`);
    recipe.steps.forEach((step, index) => {
      const previous = recipe.steps[index - 1];
      if (previous) {
        assert.ok(step.at > previous.at, `${recipe.id} step ${index} time must increase`);
        assert.ok(step.target >= previous.target, `${recipe.id} step ${index} target must not decrease`);
      }
      assert.ok(step.at <= totalSeconds, `${recipe.id} step ${index} starts after the brew ends`);
    });
    assert.equal(recipe.steps.at(-1)?.target, recipe.water, `${recipe.id} final step must reach the full water amount`);
  }
});

test('POUR-25 a recipe published by someone else names and links its source, and built-ins without one have none', () => {
  const chadWong = builtInRecipes.find(recipe => recipe.id === 'v60-chad-wong');
  assert.deepEqual(chadWong?.source, { author: '@dailycafeclub', url: 'https://www.instagram.com/p/Dgpa6FTMmjD/' });
  assert.equal(builtInRecipes.find(recipe => recipe.id === 'daily')?.source, undefined);
});

test('library filter options are the sorted distinct positive amounts, and filters match exactly and combine', () => {
  assert.deepEqual(sortedPositiveUnique(builtInRecipes.map(recipe => recipe.water)), [200, 225, 250, 300, 320, 500, 750, 1000]);
  assert.deepEqual(sortedPositiveUnique(builtInRecipes.map(recipe => recipe.coffee)), [15, 20, 30, 45, 60]);
  assert.deepEqual(sortedPositiveUnique([300, '300', 0, -5, NaN, '250']), [250, 300]);

  // [water, coffee, expected recipe count], with null meaning any. POUR-2 added the portion filter, POUR-11 the coffee weight filter.
  const cases = [
    [null, null, 11],
    [250, null, 3],
    [999, null, 0],
    [null, 20, 3],
    [250, 15, 3],
    [300, 15, 0],
  ];
  for (const [water, coffee, expected] of cases) {
    assert.equal(filterRecipes(builtInRecipes, water, coffee).length, expected, `water ${water}, coffee ${coffee}`);
  }
});

test('POUR-42 saved library filters keep positive numbers and treat anything else as any', () => {
  const cases = [
    [{ water: 500, coffee: 30 }, { water: 500, coffee: 30 }],
    [{ water: 500 }, { water: 500, coffee: null }],
    [{ water: '500', coffee: -1 }, { water: null, coffee: null }],
    [{ water: 0, coffee: Number.NaN }, { water: null, coffee: null }],
    [null, { water: null, coffee: null }],
    [undefined, { water: null, coffee: null }],
    ['500', { water: null, coffee: null }],
  ];
  for (const [stored, expected] of cases) assert.deepEqual(parseStoredFilters(stored), expected, JSON.stringify(stored));
});
