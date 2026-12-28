import assert from 'node:assert/strict';
import test from 'node:test';
import { filterRecipes, parseStoredFilters, sortedPositiveUnique } from '../src/recipe-filter.js';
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
  const chadWong = builtInRecipes.find(recipe => recipe.id === 'v60-chad-wong');
  assert.deepEqual(chadWong?.source, { author: '@dailycafeclub', url: 'https://www.instagram.com/p/Dgpa6FTMmjD/' });
  for (const { id, source } of builtInRecipes) if (source) assert.match(source.url, /^https:\/\//, id);
});

test('library filter options are the sorted distinct positive amounts, and filters match exactly and combine', () => {
  assert.deepEqual(sortedPositiveUnique(builtInRecipes.map(recipe => recipe.water)), [200, 225, 250, 300, 320, 500, 750, 1000]);
  assert.deepEqual(sortedPositiveUnique(builtInRecipes.map(recipe => recipe.coffee)), [15, 20, 30, 45, 60]);
  assert.deepEqual(sortedPositiveUnique([300, '300', 0, -5, NaN, '250']), [250, 300]);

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
