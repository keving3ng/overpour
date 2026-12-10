import assert from 'node:assert/strict';
import test from 'node:test';

// These tests import the domain modules directly, with no DOM stubs: if one of them touched document or window at import time, they would fail.

test('POUR-18 recipes, recipe-validation and brew-timer import in Node without any DOM globals', async () => {
  assert.equal(typeof document, 'undefined');
  assert.equal(typeof window, 'undefined');
  const { builtInRecipes } = await import('../src/recipes.js');
  const { parseTime } = await import('../src/recipe-validation.js');
  const { createBrewState, createBrewIntervals } = await import('../src/brew-timer.js');
  assert.equal(builtInRecipes.length, 8);
  assert.equal(parseTime('3:30'), 210);
  assert.deepEqual(createBrewState(), { activeStep: 0, elapsed: 0, running: false, startCountdown: null, runBase: 0, runStartedAt: 0 });
  createBrewIntervals().stopAll();
});

test('POUR-18 the brew timer reducer runs a whole brew from a fake clock', async () => {
  const { builtInRecipes } = await import('../src/recipes.js');
  const timer = await import('../src/brew-timer.js');
  const recipe = builtInRecipes[0];
  assert.ok(recipe);
  const start = 1_000_000;

  let state = timer.createBrewState();
  assert.equal(timer.canStartCountdown(state), true);
  state = timer.beginCountdown(state);
  assert.equal(timer.canStartCountdown(state), false);
  state = timer.decrementCountdown(state);
  assert.equal(state.startCountdown, 2);

  const started = timer.toggleRun(state, recipe, start);
  assert.equal(started.state.running, true);
  assert.equal(started.state.startCountdown, null);
  state = started.state;

  // 36 s in: still on step 0, but step 1 (at 45 s) is previewed.
  const earlyPreview = timer.tick(state, recipe, start + 36_000);
  assert.equal(earlyPreview.state.activeStep, 0);
  assert.equal(timer.visibleStepIndex(earlyPreview.state, recipe), 1);

  // 45 s in: step 1 is now active.
  const stepOne = timer.tick(earlyPreview.state, recipe, start + 45_000);
  assert.equal(stepOne.state.activeStep, 1);
  assert.equal(stepOne.stepChanged, true);

  // Pausing freezes the elapsed time; resuming continues from it.
  const paused = timer.toggleRun(stepOne.state, recipe, start + 50_000);
  assert.equal(paused.state.running, false);
  assert.equal(paused.state.elapsed, 50);
  const resumed = timer.toggleRun(paused.state, recipe, start + 60_000);
  const finished = timer.tick(resumed.state, recipe, start + 60_000 + 500_000);
  assert.equal(finished.state.running, false);
  assert.equal(finished.state.elapsed, 210);
  assert.equal(finished.state.activeStep, recipe.steps.length - 1);
});

test('POUR-18 recipe form validation returns the message to show, or the cleaned recipe fields', async () => {
  const validation = await import('../src/recipe-validation.js');
  const form = {
    name: 'Test V60', brewer: 'V60', coffee: 18, water: 300, time: '3:00', description: '', prep: [],
    stepTitles: ['Bloom', 'Pour'], stepTimes: ['0:00', '0:45'], stepTargets: [50, 300], stepNotes: ['Wet', 'Pour'],
  };
  const valid = validation.validateRecipeForm(form);
  assert.equal(valid.ok, true);
  assert.deepEqual(valid.ok && valid.value.steps.map(step => step.at), [0, 45]);

  const cases = [
    [{ name: '' }, validation.FORM_ERROR_RECIPE_FIELDS],
    [{ time: '0:20' }, validation.FORM_ERROR_RECIPE_FIELDS],
    [{ stepNotes: ['Wet', ''] }, validation.FORM_ERROR_STEP_FIELDS],
    [{ stepTimes: ['0:00', '0:00'] }, validation.FORM_ERROR_STEP_TIMES],
    [{ stepTargets: [50, 250] }, validation.FORM_ERROR_WATER_TARGETS],
  ];
  for (const [change, message] of cases) {
    assert.deepEqual(validation.validateRecipeForm({ ...form, ...change }), { ok: false, message });
  }
});
