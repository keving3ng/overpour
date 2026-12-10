import assert from 'node:assert/strict';
import test from 'node:test';
import { doseForWater, parseDose, scaleRecipe } from '../src/recipe-scale.js';
import { isValidStoredRecipe } from '../src/recipe-validation.js';
import { builtInRecipes } from '../src/recipes.js';

const recipe = builtInRecipes[0];
if (!recipe) throw new Error('The first built-in recipe is missing');

test('a dose typed in the dose field parses, and empty, junk or out-of-range text means no scaling (POUR-36)', () => {
  const cases = [['20', 20], ['17.5', 17.5], [' 15 ', 15], ['', null], ['  ', null], ['abc', null], ['0', null], ['-5', null], ['501', null], ['1', 1], ['500', 500]];
  for (const [text, expected] of cases) assert.equal(parseDose(String(text)), expected, `"${text}"`);
});

test('scaling keeps the ratio, rounds to whole grams, and ends at the full scaled water (POUR-36)', () => {
  const cases = [{ coffee: 20, factor: 20 / recipe.coffee }, { coffee: 7.5, factor: 7.5 / recipe.coffee }, { coffee: recipe.coffee * 2, factor: 2 }];
  for (const { coffee, factor } of cases) {
    const scaled = scaleRecipe(recipe, coffee);
    assert.equal(scaled.coffee, coffee);
    assert.equal(scaled.water, Math.round(recipe.water * factor));
    assert.equal(scaled.steps.at(-1)?.target, scaled.water);
    for (const step of scaled.steps) assert.ok(Number.isInteger(step.target), `${step.title} target ${step.target} is whole grams`);
    assert.ok(isValidStoredRecipe(scaled), `a ${coffee} g scale of ${recipe.name} is still a valid recipe`);
  }
});

test('scaling never changes the original recipe or the step times (POUR-36)', () => {
  const before = JSON.stringify(recipe);
  const scaled = scaleRecipe(recipe, 33);
  assert.equal(JSON.stringify(recipe), before);
  assert.deepEqual(scaled.steps.map(step => step.at), recipe.steps.map(step => step.at));
  assert.equal(scaled.time, recipe.time);
});

test('every built-in recipe stays valid when scaled down and up (POUR-36)', () => {
  for (const builtIn of builtInRecipes) {
    for (const coffee of [1, 10, 25, 500]) assert.ok(isValidStoredRecipe(scaleRecipe(builtIn, coffee)), `${builtIn.name} at ${coffee} g`);
  }
});

test('water typed in the water field gives the coffee dose at the recipe ratio, or null when unusable (POUR-38)', () => {
  const hoffmann = { ...recipe, coffee: 30, water: 500 };
  const cases = [['250', 15], ['350', 21], ['333', 20], ['500', 30], ['', null], ['abc', null], ['0', null], ['-10', null], ['20000', null]];
  for (const [text, expected] of cases) assert.equal(doseForWater(hoffmann, String(text)), expected, `"${text}" ml`);
});
