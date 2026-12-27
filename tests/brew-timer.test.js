import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import {
  COUNTDOWN_STEP_MS, TICK_MS, countSleepSoFar, beginCountdown, canStartCountdown, cancelStartCountdown, createBrewIntervals, createBrewState, decrementCountdown, isBrewComplete, isBrewPaused,
  brewClockMs, createBrewClock, hideBrewClock, showBrewClock, elapsedAt, leaveBrew, rebaseRun, shouldHoldWakeLock, stepIndexAtElapsed, syncElapsed, tick, toggleRun, cueForTick, timeUntilStep, vibrationForTick, visibleStepIndex, STEP_VIBRATION_MS, COMPLETE_VIBRATION_MS,
} from '../src/brew-timer.js';
import { builtInRecipes } from '../src/recipes.js';

const START = 1_000_000;
const MS = 1000;
const recipe = builtInRecipes[0];
if (!recipe) throw new Error('The first built-in recipe is missing');

function runningBrew() {
  return toggleRun(createBrewState(), recipe, START).state;
}

test('each step starts exactly at its time, and the last step holds to the end', () => {
  const boundaries = [[0, 0], [44.9, 0], [45, 1], [89, 1], [90, 2], [129.9, 2], [130, 3], [160, 4], [209, 4], [210, 5], [9999, 5]];
  for (const [seconds, step] of boundaries) assert.equal(stepIndexAtElapsed(recipe, seconds), step, `${seconds} s`);
});

test('the next step is previewed during the 10 s before it starts, only while running', () => {
  const at = elapsed => ({ ...createBrewState(), running: true, elapsed });
  assert.equal(visibleStepIndex(at(34), recipe), 0);
  assert.equal(visibleStepIndex(at(35), recipe), 1);
  assert.equal(visibleStepIndex({ ...at(36), running: false }, recipe), 0);
  assert.equal(visibleStepIndex({ ...at(205), activeStep: 4 }, recipe), 5);
  assert.equal(visibleStepIndex({ ...at(215), activeStep: 5 }, recipe), 5);
});

test('POUR-89 every step of every recipe is shown as the current step, however soon the next one follows', () => {
  for (const brewed of builtInRecipes) {
    let state = toggleRun(createBrewState(), brewed, START).state;
    const shown = new Set([visibleStepIndex(state, brewed)]);
    for (let now = START; state.running; now += TICK_MS) {
      state = tick(state, brewed, now).state;
      if (visibleStepIndex(state, brewed) === state.activeStep) shown.add(state.activeStep);
    }
    assert.deepEqual([...shown], brewed.steps.map((_, index) => index), brewed.id);
  }
});

test('a brew starts after the 3-2-1 countdown, advances through steps, pauses, resumes and finishes at the recipe time', () => {
  let state = createBrewState();
  assert.equal(canStartCountdown(state), true);
  state = beginCountdown(state);
  assert.equal(state.startCountdown, 3);
  assert.equal(canStartCountdown(state), false);
  state = decrementCountdown(decrementCountdown(state));
  assert.equal(state.startCountdown, 1);

  const started = toggleRun(state, recipe, START);
  assert.equal(started.state.running, true);
  assert.equal(started.state.startCountdown, null);

  const preview = tick(started.state, recipe, START + 36 * MS);
  assert.equal(preview.state.activeStep, 0);
  assert.equal(visibleStepIndex(preview.state, recipe), 1);

  const stepOne = tick(preview.state, recipe, START + 45 * MS);
  assert.deepEqual([stepOne.state.activeStep, stepOne.stepChanged], [1, true]);

  const paused = toggleRun(stepOne.state, recipe, START + 50 * MS);
  assert.deepEqual([paused.state.running, paused.state.elapsed], [false, 50]);
  assert.equal(canStartCountdown(paused.state), false);

  const resumed = toggleRun(paused.state, recipe, START + 60 * MS);
  const finished = tick(resumed.state, recipe, START + 60 * MS + 500 * MS);
  assert.deepEqual([finished.state.running, finished.state.elapsed, finished.state.activeStep], [false, 210, 5]);
});

test('elapsed time comes from the clock while running, capped at the recipe time, and is frozen otherwise', () => {
  const running = runningBrew();
  assert.equal(elapsedAt(running, recipe, START + 12 * MS), 12);
  assert.equal(elapsedAt(running, recipe, START + 9999 * MS), 210);
  assert.equal(elapsedAt({ ...running, running: false, elapsed: 7 }, recipe, START + 99 * MS), 7);
  const rebased = syncElapsed(running, recipe, START + 20 * MS);
  assert.deepEqual([rebased.elapsed, rebased.runBase, rebased.runStartedAt], [20, 20, START + 20 * MS]);
  assert.equal(elapsedAt(rebaseRun(rebased, START + 30 * MS), recipe, START + 35 * MS), 25);
});

test('POUR-3 leaving the brew during the 3-2-1 countdown cancels it, so no start can follow', () => {
  const counting = decrementCountdown(beginCountdown(createBrewState()));
  const left = leaveBrew(counting, recipe, START);
  assert.equal(left.startCountdown, null);
  assert.equal(left.running, false);
  assert.equal(left.elapsed, 0);
  assert.equal(cancelStartCountdown(counting).startCountdown, null);
  assert.deepEqual([leaveBrew(runningBrew(), recipe, START + 20 * MS).elapsed, leaveBrew(runningBrew(), recipe, START).running], [20, false]);
});

test('POUR-3 stopping the intervals during the countdown means its callback never fires again', () => {
  mock.timers.enable({ apis: ['setInterval'] });
  try {
    const intervals = createBrewIntervals();
    let steps = 0;
    intervals.startCountdown(() => { steps += 1; });
    mock.timers.tick(COUNTDOWN_STEP_MS * 2);
    assert.equal(steps, 2);
    intervals.stopAll();
    mock.timers.tick(COUNTDOWN_STEP_MS * 10);
    assert.equal(steps, 2);
  } finally {
    mock.timers.reset();
  }
});

test('starting the countdown or the tick again replaces the running interval instead of adding a second one', () => {
  mock.timers.enable({ apis: ['setInterval'] });
  try {
    const intervals = createBrewIntervals();
    let ticks = 0;
    intervals.startTicking(() => { ticks += 1; });
    intervals.startTicking(() => { ticks += 1; });
    mock.timers.tick(TICK_MS * 4);
    assert.equal(ticks, 4);
    intervals.stopTicking();
    mock.timers.tick(TICK_MS * 4);
    assert.equal(ticks, 4);
  } finally {
    mock.timers.reset();
  }
});

test('POUR-91 a brew is complete only once stopped at or past the recipe time, not while running, counting down or for a recipe with no time', () => {
  const stopped = elapsed => ({ ...createBrewState(), elapsed });
  const cases = [
    ['fresh brew', stopped(0), recipe, false],
    ['paused just before the end', stopped(209.9), recipe, false],
    ['stopped at the recipe time', stopped(210), recipe, true],
    ['stopped past the recipe time', stopped(211), recipe, true],
    ['running at the recipe time', { ...stopped(210), running: true }, recipe, false],
    ['counting down at the recipe time', { ...stopped(210), startCountdown: 1 }, recipe, false],
    ['recipe with no time', stopped(210), { ...recipe, time: '0:00' }, false],
    ['finished by the ticks', tick(runningBrew(), recipe, START + 999 * MS).state, recipe, true],
  ];
  for (const [name, state, brewed, expected] of cases) assert.equal(isBrewComplete(state, brewed), expected, name);
});

test('POUR-95 a brew can be returned to only when it has begun, is not running and is not finished', () => {
  const running = toggleRun(createBrewState(), recipe, START).state;
  const cases = [
    ['fresh brew', createBrewState(), false],
    ['counting down', beginCountdown(createBrewState()), false],
    ['running', running, false],
    ['left at 1:35', leaveBrew(running, recipe, START + 95 * MS), true],
    ['finished', tick(running, recipe, START + 999 * MS).state, false],
  ];
  for (const [name, state, expected] of cases) assert.equal(isBrewPaused(state, recipe), expected, name);
});

test('the screen is held awake during the start countdown and while running, and not otherwise (POUR-35)', () => {
  const fresh = createBrewState();
  const running = runningBrew();
  const cases = [
    ['fresh brew', fresh, false],
    ['counting down', beginCountdown(fresh), true],
    ['running', running, true],
    ['paused', toggleRun(running, recipe, START + MS).state, false],
    ['finished', tick(running, recipe, START + 999 * MS).state, false],
    ['left the screen', leaveBrew(running, recipe, START + MS), false],
  ];
  for (const [name, state, expected] of cases) assert.equal(shouldHoldWakeLock(state), expected, name);
});

test('a brew cues and buzzes briefly when a step starts and longer when it finishes, and is silent between (POUR-37 POUR-41)', () => {
  const running = runningBrew();
  const cases = [
    ['mid step', 10, null, null],
    ['next step starts at 0:45', 45, 'step', STEP_VIBRATION_MS],
    ['brew reaches its total time', 999, 'complete', COMPLETE_VIBRATION_MS],
  ];
  for (const [name, seconds, cue, vibration] of cases) {
    const { state, stepChanged } = tick(running, recipe, START + seconds * MS);
    assert.equal(cueForTick(running, state, stepChanged), cue, name);
    assert.equal(vibrationForTick(running, state, stepChanged), vibration, name);
  }
});

test('POUR-88 setting the phone clock back neither rewinds nor freezes a running brew', () => {
  const at20 = tick(runningBrew(), recipe, START + 20 * MS).state;
  for (const secondsBack of [5, 60]) {
    const changedAt = START + (20 - secondsBack) * MS;
    assert.equal(elapsedAt(at20, recipe, changedAt), 20, `${secondsBack} s back`);
    const adjusted = tick(at20, recipe, changedAt).state;
    assert.equal(tick(adjusted, recipe, changedAt + 3 * MS).state.elapsed, 23, `${secondsBack} s back, 3 s later`);
  }
});

test('POUR-88 the time until a step and the time shown as elapsed always add up to the step time', () => {
  for (const [elapsed, shown] of /** @type {[number, string][]} */ ([[35, '0:10'], [35.5, '0:10'], [44, '0:01'], [44.95, '0:01'], [45, '0:00'], [46, '0:00']])) {
    assert.equal(timeUntilStep(45, elapsed), shown, `${elapsed} s`);
  }
});

test('POUR-92 the brew clock follows the monotonic clock and adds only the time a device lost while the page was hidden', () => {
  const cases = [
    { name: 'hidden, both clocks moved together', wallGap: 30 * MS, monoGap: 30 * MS, slept: 0 },
    { name: 'hidden, wall clock set back', wallGap: -600 * MS, monoGap: 5 * MS, slept: 0 },
    { name: 'hidden, device slept and the monotonic clock paused', wallGap: 60 * MS, monoGap: 2 * MS, slept: 58 * MS },
  ];
  for (const { name, wallGap, monoGap, slept } of cases) {
    const hidden = hideBrewClock(createBrewClock(), { wallMs: START, monoMs: START });
    const shownAt = { wallMs: START + wallGap, monoMs: START + monoGap };
    assert.equal(brewClockMs(showBrewClock(hidden, shownAt), shownAt), START + monoGap + slept, name);
  }
});

test('POUR-99 sleep before the brew starts is not added to a brew that starts while the page is hidden', () => {
  const lockedAt = { wallMs: START, monoMs: START };
  const startedAt = { wallMs: START + 62 * MS, monoMs: START + 2 * MS };
  const shownAt = { wallMs: startedAt.wallMs + 30 * MS, monoMs: startedAt.monoMs + MS };
  const atStart = countSleepSoFar(hideBrewClock(createBrewClock(), lockedAt), startedAt);
  const atUnlock = showBrewClock(atStart, shownAt);
  assert.equal(brewClockMs(atUnlock, shownAt) - brewClockMs(atStart, startedAt), 30 * MS);
  assert.deepEqual(countSleepSoFar(createBrewClock(), startedAt), createBrewClock());
});

test('POUR-110 a clock read while the page is still hidden after a sleep counts the sleep', () => {
  const hidden = hideBrewClock(createBrewClock(), { wallMs: 1000, monoMs: 1000 });
  const wokenStillHidden = { wallMs: 1000 + 40_000, monoMs: 1000 + 2_000 };
  assert.equal(brewClockMs(hidden, wokenStillHidden), 3000 + 38_000);
});

test('POUR-125 every step keeps its own card for at least the first half of its time', () => {
  for (const built of builtInRecipes) {
    built.steps.slice(1).forEach((next, index) => {
      const at = built.steps[index]?.at ?? 0;
      const elapsed = at + (next.at - at) / 2 - TICK_MS / MS;
      const state = { ...createBrewState(), running: true, elapsed, activeStep: stepIndexAtElapsed(built, elapsed) };
      assert.equal(visibleStepIndex(state, built), index, `${built.id} step ${index + 1} at ${elapsed} s`);
    });
  }
});
