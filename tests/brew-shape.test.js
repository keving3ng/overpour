import assert from 'node:assert/strict';
import test from 'node:test';
import { brewLevels, stepNote, waterToAdd } from '../src/brew-shape.js';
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

test('POUR-132 the kettle pours as a pour starts, stops before the next one unless one runs into the other, and never pours in a step without water', () => {
  for (const recipe of builtInRecipes) {
    recipe.steps.forEach((step, index) => {
      const expected = waterToAdd(recipe, index) > 0;
      assert.equal(brewLevels(recipe, step.at).isPouring, expected, `${recipe.id} ${step.title}`);
      const runsOn = recipe.steps[index - 1]?.until === step.at;
      if (index > 0 && !runsOn) assert.equal(brewLevels(recipe, step.at - SAMPLE_SECONDS).isPouring, false, `${recipe.id} just before ${step.title}`);
    });
  }
});

test('the dripper holds water halfway through every pour, also when one pour runs into the next', () => {
  for (const recipe of builtInRecipes) {
    recipe.steps.forEach((step, index) => {
      if (waterToAdd(recipe, index) === 0) return;
      let end = step.at;
      while (brewLevels(recipe, end).isPouring && end < (recipe.steps[index + 1]?.at ?? parseTime(recipe.time))) end += SAMPLE_SECONDS;
      assert.ok(brewLevels(recipe, (step.at + end) / 2).cone > 0.1, `${recipe.id} ${step.title}`);
    });
  }
});

test('a step says when to finish its pour, and the kettle stops then', () => {
  const hoffmann = builtInRecipes.find(recipe => recipe.id === 'v60-30-500');
  const pour = hoffmann.steps[2];
  assert.equal(stepNote(pour), 'Finish this pour by 1:45. Pour a little more gently.');
  assert.equal(stepNote({ title: '', at: 0, note: 'Swirl.', target: 50 }), 'Swirl.');
  const joe = builtInRecipes.find(recipe => recipe.id === 'chemex-60-1000');
  assert.deepEqual([74, 75].map(elapsed => brewLevels(joe, elapsed).isPouring), [true, false]);
});
