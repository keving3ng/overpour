import assert from 'node:assert/strict';
import test from 'node:test';
import { coffeeDoses, parseStoredDose, recipesWithDose } from '../src/recipe-filter.js';
import { builtInRecipes } from '../src/recipes.js';
import { parseTime } from '../src/format.js';

test('built-in recipes have rising times and water targets ending at the full amount', () => {
  assert.equal(builtInRecipes.length, 11);
  for (const recipe of builtInRecipes) {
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

test('POUR-25 POUR-86 every recipe links the source its times and weights come from', () => {
  for (const { id, source } of builtInRecipes) {
    assert.ok(source?.author, `${id} names no source`);
    assert.match(source.url, /^https:\/\//, id);
  }
});

test('a pour finishes before the next step starts and adds water', () => {
  for (const recipe of builtInRecipes) {
    recipe.steps.forEach((step, index) => {
      if (step.until === undefined) return;
      const end = recipe.steps[index + 1]?.at ?? parseTime(recipe.time);
      assert.ok(step.until > step.at && step.until <= end, `${recipe.id} ${step.title}`);
      assert.ok(step.target > (recipe.steps[index - 1]?.target ?? 0), `${recipe.id} ${step.title} adds no water`);
    });
  }
});

test('coffee filter options are the sorted distinct doses, and a dose shows only its recipes', () => {
  assert.deepEqual(coffeeDoses(builtInRecipes), [15, 16, 20, 30, 45, 50]);
  for (const [dose, expected] of [[null, 11], [15, 5], [20, 2], [50, 1], [999, 0]]) {
    assert.equal(recipesWithDose(builtInRecipes, dose).length, expected, `dose ${dose}`);
  }
});

test('POUR-42 POUR-132 a saved coffee filter is kept, also from the old Library, and anything not on offer shows every recipe', () => {
  const cases = [
    [{ coffee: 30 }, 30], [{ water: 500, coffee: 30 }, 30], [{ water: 500, coffee: null }, null], [{ coffee: 17 }, null],
    [{ coffee: '30' }, null], [null, null], [undefined, null], ['30', null],
  ];
  for (const [stored, expected] of cases) assert.equal(parseStoredDose(stored, [15, 20, 30]), expected, JSON.stringify(stored));
});

test('POUR-88 a step note never gives a weight, so it cannot disagree with the total on screen', () => {
  for (const recipe of builtInRecipes) {
    for (const step of recipe.steps) assert.doesNotMatch(step.note, /\d\s?g\b/i, `${recipe.id} ${step.title}`);
  }
});

test('POUR-109 the last step of every recipe starts before the brew ends, so it shows as the current step', () => {
  for (const recipe of builtInRecipes) {
    assert.ok(recipe.steps.at(-1).at < parseTime(recipe.time), recipe.id);
  }
});
