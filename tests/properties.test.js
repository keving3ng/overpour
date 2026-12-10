// Property-based tests (fast-check). The seed is fixed so every run, locally and in CI, sees the same cases; a failure prints the seed and counterexample.
import assert from 'node:assert/strict';
import test from 'node:test';
import fc from 'fast-check';
import {
  beginCountdown, createBrewState, decrementCountdown, elapsedAt, leaveBrew, rebaseRun, stepIndexAtElapsed, syncElapsed, tick, toggleRun,
} from '../src/brew-timer.js';
import { builtInRecipes } from '../src/recipes.js';
import { fmt, isValidStoredRecipe, parseTime } from '../src/recipe-validation.js';

const SEED = 20261210;
const RUNS = 300;
const MAX_FORMATTED_SECONDS = 6000;
const MAX_CLOCK_JUMP_MS = 2_000_000;
const CLOCK_START_MS = 1_000_000;
const MS_PER_SECOND = 1000;
const OPTIONS = { seed: SEED, numRuns: RUNS };

/** A valid recipe: steps start at 0 and strictly increase, and the total time is at or after the last step. */
const recipeArbitrary = fc.record({
  gaps: fc.array(fc.integer({ min: 1, max: 90 }), { minLength: 0, maxLength: 7 }),
  tail: fc.integer({ min: 0, max: 120 }),
}).map(({ gaps, tail }) => {
  const starts = gaps.reduce((times, gap) => [...times, (times.at(-1) ?? 0) + gap], [0]);
  const steps = starts.map((at, index) => ({ title: `Step ${index}`, at, note: 'Pour', target: (index + 1) * 10 }));
  const water = steps.at(-1)?.target ?? 10;
  return { id: 'generated', name: 'Generated', brewer: 'V60', coffee: 15, water, time: fmt((starts.at(-1) ?? 0) + tail + 1), steps };
});

test('formatting seconds as m:ss and parsing it back gives the same seconds', () => {
  fc.assert(fc.property(fc.integer({ min: 0, max: MAX_FORMATTED_SECONDS - 1 }), seconds => parseTime(fmt(seconds)) === seconds), OPTIONS);
});

test('parseTime rejects out-of-range seconds and text that is not m:ss', () => {
  const outOfRangeSeconds = fc.tuple(fc.integer({ min: 0, max: 99 }), fc.integer({ min: 60, max: 99 })).map(([m, s]) => `${m}:${s}`);
  fc.assert(fc.property(outOfRangeSeconds, text => Number.isNaN(parseTime(text))), OPTIONS);
  const notMinutesAndSeconds = fc.string().filter(text => !/^\s*\d{1,2}:[0-5]\d\s*$/.test(text));
  fc.assert(fc.property(notMinutesAndSeconds, text => Number.isNaN(parseTime(text))), OPTIONS);
});

test('isValidStoredRecipe never throws on arbitrary data and accepts every built-in recipe', () => {
  fc.assert(fc.property(fc.anything(), value => typeof isValidStoredRecipe(value) === 'boolean'), OPTIONS);
  fc.assert(fc.property(fc.jsonValue(), value => typeof isValidStoredRecipe(value) === 'boolean'), OPTIONS);
  fc.assert(fc.property(fc.constantFrom(...builtInRecipes), recipe => isValidStoredRecipe(recipe)), OPTIONS);
});

test('the step index never decreases as elapsed time grows and always names a real step', () => {
  const seconds = fc.double({ min: -10, max: 10_000, noNaN: true });
  fc.assert(fc.property(recipeArbitrary, seconds, seconds, (recipe, a, b) => {
    const [earlier, later] = a <= b ? [a, b] : [b, a];
    const earlierIndex = stepIndexAtElapsed(recipe, earlier);
    const laterIndex = stepIndexAtElapsed(recipe, later);
    return earlierIndex <= laterIndex && earlierIndex >= 0 && laterIndex <= recipe.steps.length - 1;
  }), OPTIONS);
});

/** One thing the user or the clock can do to a brew, with how far the clock moves first. */
const commandArbitrary = fc.record({
  action: fc.constantFrom('toggle', 'tick', 'leave', 'sync', 'rebase', 'countdown', 'decrement'),
  jumpMs: fc.integer({ min: 0, max: MAX_CLOCK_JUMP_MS }),
});

/** @param {ReturnType<typeof createBrewState>} state @param {string} action @param {typeof builtInRecipes[number]} recipe @param {number} now */
function apply(state, action, recipe, now) {
  switch (action) {
    case 'toggle': return toggleRun(state, recipe, now).state;
    case 'tick': return state.running ? tick(state, recipe, now).state : state;
    case 'leave': return leaveBrew(state, recipe, now);
    case 'sync': return syncElapsed(state, recipe, now);
    case 'rebase': return rebaseRun(state, now);
    case 'countdown': return beginCountdown(state);
    default: return decrementCountdown(state);
  }
}

test('whatever the user does and however the clock jumps, the brew never passes its last step or its total time', () => {
  fc.assert(fc.property(recipeArbitrary, fc.array(commandArbitrary, { maxLength: 40 }), (recipe, commands) => {
    const total = parseTime(recipe.time);
    let state = createBrewState();
    let now = CLOCK_START_MS;
    for (const { action, jumpMs } of commands) {
      now += jumpMs;
      state = apply(state, action, recipe, now);
      assert.ok(state.activeStep >= 0 && state.activeStep <= recipe.steps.length - 1, `active step ${state.activeStep} after ${action}`);
      assert.ok(state.elapsed >= 0 && state.elapsed <= total, `elapsed ${state.elapsed} of ${total} after ${action}`);
      assert.ok(elapsedAt(state, recipe, now + jumpMs * MS_PER_SECOND) <= total, 'the clock-derived elapsed time passed the total');
    }
  }), OPTIONS);
});
