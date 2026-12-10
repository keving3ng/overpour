// The brew timer: a state machine made of pure functions over a BrewState, plus the only timers (intervals) in the app.
// Nothing here touches the DOM or storage, so it can be imported and tested in Node.
import { itemAt } from './item-at.js';
import { parseTime } from './recipe-validation.js';

/** @typedef {import('./types.js').BrewState} BrewState */
/** @typedef {import('./types.js').Recipe} Recipe */

export const TICK_MS = 50;
export const COUNTDOWN_STEP_MS = 700;
export const START_COUNTDOWN_SECONDS = 3;
export const PHASE_PREVIEW_SECONDS = 10;
const MS_PER_SECOND = 1000;
export const STEP_VIBRATION_MS = 200;
export const COMPLETE_VIBRATION_MS = 700;

/** @returns {BrewState} */
export function createBrewState() {
  return { activeStep: 0, elapsed: 0, running: false, startCountdown: null, runBase: 0, runStartedAt: 0 };
}

/**
 * Seconds brewed at `nowMs`; while running this is derived from the clock and capped at the recipe's total time.
 * @param {BrewState} state
 * @param {Recipe} recipe
 * @param {number} nowMs
 * @returns {number}
 */
export function elapsedAt(state, recipe, nowMs) {
  if (!state.running) return state.elapsed;
  return Math.min(parseTime(recipe.time), state.runBase + (nowMs - state.runStartedAt) / MS_PER_SECOND);
}

/** The step a given elapsed time falls in. @param {Recipe} recipe @param {number} seconds @returns {number} */
export function stepIndexAtElapsed(recipe, seconds) {
  let index = 0;
  while (index + 1 < recipe.steps.length && itemAt(recipe.steps, index + 1).at <= seconds) index++;
  return index;
}

/**
 * The step to show: the next step is previewed during the last PHASE_PREVIEW_SECONDS before it starts.
 * @param {BrewState} state
 * @param {Recipe} recipe
 * @returns {number}
 */
export function visibleStepIndex(state, recipe) {
  const nextIndex = stepIndexAtElapsed(recipe, state.elapsed) + 1;
  if (state.running && nextIndex < recipe.steps.length && itemAt(recipe.steps, nextIndex).at - state.elapsed <= PHASE_PREVIEW_SECONDS) {
    return nextIndex;
  }
  return state.activeStep;
}

/** The countdown may only start from a fresh, stopped brew. @param {BrewState} state @returns {boolean} */
export function canStartCountdown(state) {
  return !state.running && state.startCountdown === null && state.elapsed === 0;
}

/** The screen should stay on while the start countdown or the timer is running. @param {BrewState} state @returns {boolean} */
export function shouldHoldWakeLock(state) {
  return state.running || state.startCountdown !== null;
}

/** @param {BrewState} state @returns {BrewState} */
export function beginCountdown(state) {
  return { ...state, startCountdown: START_COUNTDOWN_SECONDS };
}

/** One tick of the 3-2-1 countdown that is not the last. @param {BrewState} state @returns {BrewState} */
export function decrementCountdown(state) {
  return state.startCountdown === null ? state : { ...state, startCountdown: state.startCountdown - 1 };
}

/** @param {BrewState} state @returns {BrewState} */
export function cancelStartCountdown(state) {
  return { ...state, startCountdown: null };
}

/**
 * Pauses a running brew, or starts or resumes a stopped one. Always cancels the start countdown.
 * `stepChanged` is true when resuming moved the brew on to a later step.
 * @param {BrewState} state
 * @param {Recipe} recipe
 * @param {number} nowMs
 * @returns {{ state: BrewState, stepChanged: boolean }}
 */
export function toggleRun(state, recipe, nowMs) {
  if (state.running) {
    return { state: { ...state, startCountdown: null, elapsed: elapsedAt(state, recipe, nowMs), running: false }, stepChanged: false };
  }
  const timedStep = stepIndexAtElapsed(recipe, state.elapsed);
  const stepChanged = timedStep > state.activeStep;
  const resumed = {
    ...state,
    startCountdown: null,
    activeStep: stepChanged ? timedStep : state.activeStep,
    runBase: state.elapsed,
    runStartedAt: nowMs,
    running: true,
  };
  return { state: resumed, stepChanged };
}

/**
 * Advances a running brew to `nowMs`; finishes it when the recipe's total time is reached.
 * @param {BrewState} state
 * @param {Recipe} recipe
 * @param {number} nowMs
 * @returns {{ state: BrewState, stepChanged: boolean }}
 */
export function tick(state, recipe, nowMs) {
  const duration = parseTime(recipe.time);
  const elapsed = Math.min(duration, elapsedAt(state, recipe, nowMs));
  const finished = elapsed >= duration;
  const timedStep = stepIndexAtElapsed(recipe, elapsed);
  const stepChanged = timedStep > state.activeStep;
  const next = {
    ...state,
    elapsed,
    running: finished ? false : state.running,
    activeStep: stepChanged ? timedStep : state.activeStep,
  };
  return { state: next, stepChanged };
}

/**
 * The cue to give after a tick: 'complete' when the brew just finished, 'step' when a new step just started, otherwise none.
 * @param {BrewState} before
 * @param {BrewState} after
 * @param {boolean} stepChanged
 * @returns {'step' | 'complete' | null}
 */
export function cueForTick(before, after, stepChanged) {
  if (before.running && !after.running) return 'complete';
  return stepChanged ? 'step' : null;
}

/**
 * How long to vibrate after a tick: a long buzz when the brew just finished, a short one when a new step just started, otherwise none.
 * @param {BrewState} before
 * @param {BrewState} after
 * @param {boolean} stepChanged
 * @returns {number | null}
 */
export function vibrationForTick(before, after, stepChanged) {
  const cue = cueForTick(before, after, stepChanged);
  if (cue === null) return null;
  return cue === 'complete' ? COMPLETE_VIBRATION_MS : STEP_VIBRATION_MS;
}

/**
 * Freezes the elapsed time and stops, as when the user leaves the brew screen.
 * @param {BrewState} state
 * @param {Recipe} recipe
 * @param {number} nowMs
 * @returns {BrewState}
 */
export function leaveBrew(state, recipe, nowMs) {
  const elapsed = state.running ? elapsedAt(state, recipe, nowMs) : state.elapsed;
  return { ...state, startCountdown: null, elapsed, running: false };
}

/** Re-bases a running brew on `elapsed` so the clock restarts from this render. @param {BrewState} state @param {number} nowMs @returns {BrewState} */
export function rebaseRun(state, nowMs) {
  return { ...state, runBase: state.elapsed, runStartedAt: nowMs };
}

/**
 * Brings `elapsed` up to date and re-bases, for when the page is hidden and timers may stop.
 * @param {BrewState} state
 * @param {Recipe} recipe
 * @param {number} nowMs
 * @returns {BrewState}
 */
export function syncElapsed(state, recipe, nowMs) {
  const elapsed = elapsedAt(state, recipe, nowMs);
  return { ...state, elapsed, runBase: elapsed, runStartedAt: nowMs };
}

/**
 * The two intervals a brew uses: the 3-2-1 countdown and the running tick. These are the only timers in the app.
 * @typedef {object} BrewIntervals
 * @property {(onStep: () => void) => void} startCountdown
 * @property {() => void} stopCountdown
 * @property {(onTick: () => void) => void} startTicking
 * @property {() => void} stopTicking
 * @property {() => void} stopAll
 */

/** @returns {BrewIntervals} */
export function createBrewIntervals() {
  /** @type {ReturnType<typeof setInterval> | undefined} */
  let countdownId;
  /** @type {ReturnType<typeof setInterval> | undefined} */
  let tickId;
  const stopCountdown = () => {
    if (countdownId) clearInterval(countdownId);
    countdownId = undefined;
  };
  const stopTicking = () => {
    if (tickId) clearInterval(tickId);
    tickId = undefined;
  };
  return {
    startCountdown(onStep) { stopCountdown(); countdownId = setInterval(onStep, COUNTDOWN_STEP_MS); },
    stopCountdown,
    startTicking(onTick) { stopTicking(); tickId = setInterval(onTick, TICK_MS); },
    stopTicking,
    stopAll() { stopCountdown(); stopTicking(); },
  };
}
