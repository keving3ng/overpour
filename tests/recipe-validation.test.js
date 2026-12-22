import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FORM_ERROR_NO_STEPS, FORM_ERROR_TOO_MANY_STEPS,
  fmt, isValidStoredRecipe, parseTime, ratio, validateRecipeForm,
} from '../src/recipe-validation.js';

const VALID_FORM = {
  name: 'Test V60', brewer: 'V60', coffee: 18, water: 300, time: '3:00', description: 'Sweet and clean', prep: ['Rinse filter', '93C water'],
  stepTitles: ['Bloom', 'Main Pour', 'Drawdown'], stepTimes: ['0:00', '0:45', '1:45'], stepTargets: [50, 300, 300],
  stepNotes: ['Swirl gently', 'Pour in circles', 'Let drain'],
};

test('times parse and format as m:ss, and ratios print to one decimal without a trailing .0', () => {
  const parses = [['3:30', 210], ['0:45', 45], [' 12:05 ', 725], ['3:65', NaN], ['3:5', NaN], ['invalid', NaN], ['', NaN]];
  for (const [text, seconds] of parses) assert.equal(parseTime(text), seconds, text);
  assert.equal(fmt(210), '3:30');
  assert.equal(fmt(45), '0:45');
  assert.equal(fmt(0), '0:00');
  assert.equal(ratio({ coffee: 20, water: 300 }), '1:15');
  assert.equal(ratio({ coffee: 15, water: 250 }), '1:16.7');
});

test('a valid form returns the cleaned recipe fields with steps in seconds', () => {
  const result = validateRecipeForm(VALID_FORM);
  assert.equal(result.ok, true);
  assert.deepEqual(result.ok && result.value.steps, [
    { title: 'Bloom', at: 0, note: 'Swirl gently', target: 50 },
    { title: 'Main Pour', at: 45, note: 'Pour in circles', target: 300 },
    { title: 'Drawdown', at: 105, note: 'Let drain', target: 300 },
  ]);
  assert.deepEqual(result.ok && result.value.prep, ['Rinse filter', '93C water']);
});

test('POUR-65 each rejected form names the step and field that is wrong, and the field to open', () => {
  const rejected = [
    ['blank name', { name: '' }, 'Name: add a name for the recipe.', ['name', 0]],
    ['blank brewer', { brewer: '' }, 'Brewer: add the brewer you use.', ['brewer', 0]],
    ['zero coffee', { coffee: 0 }, 'Coffee (g): enter more than 0 g.', ['coffee', 0]],
    ['non-numeric water', { water: NaN }, 'Water (g): enter more than 0 g.', ['water', 0]],
    ['total time under 0:30', { time: '0:29' }, 'Total time: enter at least 0:30 as minutes:seconds.', ['time', 0]],
    ['no steps', { stepTitles: [], stepTimes: [], stepTargets: [], stepNotes: [] }, FORM_ERROR_NO_STEPS, null],
    ['more than 8 steps', manySteps(9), FORM_ERROR_TOO_MANY_STEPS, null],
    ['blank step name', { stepTitles: ['Bloom', '', 'Drawdown'] }, 'Step 2, Step name: add a name for this step.', ['stepTitle', 1]],
    ['blank step note', { stepNotes: ['Swirl gently', 'Pour in circles', ''] }, 'Step 3, What to do: say how to pour in this step.', ['stepNote', 2]],
    ['step target above the recipe water', { stepTargets: [50, 400, 400] }, 'Step 2, Pour to (g): enter more than 0 g and no more than the 300 g of water.', ['stepTarget', 1]],
    ['unparseable step time', { stepTimes: ['soon', '0:45', '1:45'] }, 'Step 1, Starts at: enter minutes:seconds, like 0:45.', ['stepAt', 0]],
    ['step times that do not increase', { stepTimes: ['0:00', '0:45', '0:45'] }, 'Step 3, Starts at: start after step 2 at 0:45.', ['stepAt', 2]],
    ['step after the total time', { stepTimes: ['0:00', '3:01', '3:30'] }, 'Step 2, Starts at: start by the total time, 3:00.', ['stepAt', 1]],
    ['water targets that fall', { stepTargets: [50, 300, 250] }, "Step 3, Pour to (g): pour to at least step 2's 300 g.", ['stepTarget', 2]],
    ['last target short of the full water', { stepTargets: [50, 200, 250] }, 'Step 3, Pour to (g): the last step pours to the full 300 g of water.', ['stepTarget', 2]],
  ];
  for (const [label, change, message, field] of rejected) {
    const expected = field ? { ok: false, message, field: { name: field[0], index: field[1] } } : { ok: false, message };
    assert.deepEqual(validateRecipeForm({ ...VALID_FORM, ...change }), expected, label);
  }
});

test('eight steps, the most a recipe may have, are accepted', () => {
  assert.equal(validateRecipeForm({ ...VALID_FORM, ...manySteps(8) }).ok, true);
});

test('stored recipes from older versions are accepted only when every required field is well formed', () => {
  const stored = { id: 'a', name: 'A', brewer: 'B', coffee: 15, water: 250, time: '2:30', steps: [{ title: 'Bloom', at: 0, note: 'Wet', target: 250 }] };
  assert.equal(isValidStoredRecipe(stored), true);
  const invalid = [
    null, 'text', { ...stored, id: 7 }, { ...stored, coffee: 0 }, { ...stored, time: 'long' }, { ...stored, steps: [] },
    { ...stored, steps: [{ title: 'Bloom', at: 'soon', note: 'Wet', target: 250 }] }, { ...stored, prep: [1] }, { ...stored, description: 5 },
  ];
  for (const recipe of invalid) assert.equal(isValidStoredRecipe(recipe), false, JSON.stringify(recipe));
});

test('POUR-79 stored recipes need steps in time order, starting within the total time', () => {
  const recipeWithSteps = (...times) => ({
    id: 'a', name: 'A', brewer: 'B', coffee: 15, water: 250, time: '2:30',
    steps: times.map(at => ({ title: 'Pour', at, note: 'Pour', target: 250 })),
  });
  const cases = [
    ['in order', recipeWithSteps(0, 45, 150), true],
    ['out of order', recipeWithSteps(0, 90, 45), false],
    ['two steps at once', recipeWithSteps(0, 45, 45), false],
    ['past the total time', recipeWithSteps(0, 151), false],
    ['before the start', recipeWithSteps(-5, 45), false],
  ];
  for (const [label, recipe, valid] of cases) assert.equal(isValidStoredRecipe(recipe), valid, label);
});

function manySteps(count) {
  const indexes = [...Array(count).keys()];
  return {
    stepTitles: indexes.map(index => `Step ${index + 1}`),
    stepTimes: indexes.map(index => `0:${String(index * 5).padStart(2, '0')}`),
    stepTargets: indexes.map(index => (index === count - 1 ? 300 : 30 + index)),
    stepNotes: indexes.map(() => 'Pour'),
  };
}
