import assert from 'node:assert/strict';
import test from 'node:test';
import { brewLevels, pourBars, waterToAdd } from '../src/brew-shape.js';
import { parseTime } from '../src/format.js';
import { builtInRecipes } from '../src/recipes.js';

const SAMPLE_SECONDS = 0.5;
const SETTLED = 1e-9;

test('POUR-132 the drawn cup only fills, the cone never overflows, and every recipe ends drained into a full cup', () => {
  for (const recipe of builtInRecipes) {
    const total = parseTime(recipe.time);
    let cupBefore = 0;
    for (let elapsed = 0; elapsed <= total; elapsed += SAMPLE_SECONDS) {
      const { cone, cup } = brewLevels(recipe, elapsed);
      assert.ok(cone >= 0 && cone <= 1, `${recipe.id} cone at ${elapsed}s is ${cone}`);
      assert.ok(cup >= cupBefore && cup <= 1 + SETTLED, `${recipe.id} cup at ${elapsed}s is ${cup}, was ${cupBefore}`);
      cupBefore = cup;
    }
    const end = brewLevels(recipe, total);
    assert.ok(end.cone < SETTLED && end.cup > 1 - SETTLED && !end.isPouring, `${recipe.id} ends with ${JSON.stringify(end)}`);
  }
});

test('POUR-132 the kettle pours as a pour starts, stops before the next one, and never pours in a step without water', () => {
  for (const recipe of builtInRecipes) {
    recipe.steps.forEach((step, index) => {
      const expected = waterToAdd(recipe, index) > 0;
      assert.equal(brewLevels(recipe, step.at).isPouring, expected, `${recipe.id} ${step.title}`);
      if (index > 0) assert.equal(brewLevels(recipe, step.at - SAMPLE_SECONDS).isPouring, false, `${recipe.id} just before ${step.title}`);
    });
  }
});

test('POUR-132 pour bars span the whole brew, with the largest pour at full height and dry steps at none', () => {
  for (const recipe of builtInRecipes) {
    const bars = pourBars(recipe);
    assert.equal(bars.reduce((sum, bar) => sum + bar.seconds, 0), parseTime(recipe.time), recipe.id);
    assert.equal(Math.max(...bars.map(bar => bar.height)), 1, recipe.id);
  }
  const hoffmann = builtInRecipes.find(recipe => recipe.id === 'v60-30-500');
  assert.deepEqual(pourBars(hoffmann).map(bar => bar.height), [0.25, 1, 200 / 240, 0, 0, 0]);
});
