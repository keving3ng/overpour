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

test('POUR-25 POUR-86 every recipe that names a person or roaster links its source, and the generic ones link none', () => {
  const unsourced = builtInRecipes.filter(recipe => !recipe.source).map(recipe => recipe.id);
  assert.deepEqual(unsourced, ['clean', 'bright', 'v60-15-250']);
  const chadWang = builtInRecipes.find(recipe => recipe.id === 'v60-chad-wong');
  assert.deepEqual(chadWang?.source, { author: '@dailycafeclub', url: 'https://www.instagram.com/p/Dgpa6FTMmjD/' });
  for (const { id, source } of builtInRecipes) if (source) assert.match(source.url, /^https:\/\//, id);
});

test('coffee filter options are the sorted distinct doses, and a dose shows only its recipes', () => {
  assert.deepEqual(coffeeDoses(builtInRecipes), [15, 20, 30, 45, 60]);
  for (const [dose, expected] of [[null, 11], [15, 5], [20, 3], [60, 1], [999, 0]]) {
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

test('POUR-88 the total written in a step note is the total the step aims for', () => {
  for (const recipe of builtInRecipes) {
    for (const step of recipe.steps) {
      const totals = [...step.note.matchAll(/to (\d+)\s?g/gi)].map(match => Number(match[1]));
      if (totals.length > 0) assert.ok(totals.includes(step.target), `${recipe.id} ${step.title}: note says ${totals}, target is ${step.target}`);
    }
  }
});

test('POUR-109 the last step of daily, clean, bright and v60-15-250 starts before the brew ends, so it shows as the current step', () => {
  for (const id of ['daily', 'clean', 'bright', 'v60-15-250']) {
    const recipe = builtInRecipes.find(candidate => candidate.id === id);
    const lastStep = recipe.steps.at(-1);
    assert.ok(lastStep.at < parseTime(recipe.time), `${id}: last step at ${lastStep.at}s, brew ends at ${recipe.time}`);
  }
});
