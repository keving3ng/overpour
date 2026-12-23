import { itemAt } from './item-at.js';
import { fmt, parseTime } from './format.js';

/** @typedef {import('./types.js').BrewState} BrewState */
/** @typedef {import('./types.js').Recipe} Recipe */

export const TICK_MS = 50;
export const COUNTDOWN_STEP_MS = 700;
export const START_COUNTDOWN_SECONDS = 3;
export const PHASE_PREVIEW_SECONDS = 10;
const SHORT_STEP_PREVIEW_SHARE = 0.5;
const MS_PER_SECOND = 1000;
export const STEP_VIBRATION_MS = 200;
export const COMPLETE_VIBRATION_MS = 700;

/**
 * @typedef {object} ClockReading
 * @property {number} wallMs
 * @property {number} monoMs
 */
/**
 * @typedef {object} BrewClock
 * @property {number} sleptMs
 * @property {ClockReading | null} hiddenAt
 */

/** @returns {BrewClock} */
export function createBrewClock() {
  return { sleptMs: 0, hiddenAt: null };
}

/** @param {BrewClock} clock @param {ClockReading} reading @returns {number} */
export function brewClockMs(clock, reading) {
  return reading.monoMs + sleptThrough(clock, reading);
}

/** @param {BrewClock} clock @param {ClockReading} reading @returns {number} */
function sleptThrough(clock, reading) {
  if (!clock.hiddenAt) return clock.sleptMs;
  const wallGapMs = reading.wallMs - clock.hiddenAt.wallMs;
  const monoGapMs = reading.monoMs - clock.hiddenAt.monoMs;
  return clock.sleptMs + Math.max(0, wallGapMs - monoGapMs);
}

/** @param {BrewClock} clock @param {ClockReading} reading @returns {BrewClock} */
export function hideBrewClock(clock, reading) {
  return { ...clock, hiddenAt: reading };
}

/** @param {BrewClock} clock @param {ClockReading} reading @returns {BrewClock} */
export function showBrewClock(clock, reading) {
  if (!clock.hiddenAt) return clock;
  const wallGapMs = reading.wallMs - clock.hiddenAt.wallMs;
  const monoGapMs = reading.monoMs - clock.hiddenAt.monoMs;
  return { sleptMs: clock.sleptMs + Math.max(0, wallGapMs - monoGapMs), hiddenAt: null };
}

/** @param {BrewClock} clock @param {ClockReading} reading @returns {BrewClock} */
export function countSleepSoFar(clock, reading) {
  return clock.hiddenAt ? hideBrewClock(showBrewClock(clock, reading), reading) : clock;
}

/** @returns {BrewState} */
export function createBrewState() {
  return { activeStep: 0, elapsed: 0, running: false, startCountdown: null, runBase: 0, runStartedAt: 0 };
}

/**
 * @param {BrewState} state
 * @param {Recipe} recipe
 * @param {number} nowMs
 * @returns {number}
 */
export function elapsedAt(state, recipe, nowMs) {
  if (!state.running) return state.elapsed;
  const clockElapsed = state.runBase + (nowMs - state.runStartedAt) / MS_PER_SECOND;
  return Math.min(parseTime(recipe.time), Math.max(state.elapsed, clockElapsed));
}

/** @param {BrewState} state @param {number} nowMs @returns {boolean} */
function clockWentBack(state, nowMs) {
  return state.running && state.runBase + (nowMs - state.runStartedAt) / MS_PER_SECOND < state.elapsed;
}

/** @param {number} stepAt @param {number} elapsed @returns {string} */
export function timeUntilStep(stepAt, elapsed) {
  return fmt(Math.max(0, Math.ceil(stepAt - elapsed)));
}

/** @param {Recipe} recipe @param {number} seconds @returns {number} */
export function stepIndexAtElapsed(recipe, seconds) {
  let index = 0;
  while (index + 1 < recipe.steps.length && itemAt(recipe.steps, index + 1).at <= seconds) index++;
  return index;
}

/** @param {number} stepSeconds @returns {number} */
function previewSeconds(stepSeconds) {
  return stepSeconds > PHASE_PREVIEW_SECONDS ? PHASE_PREVIEW_SECONDS : stepSeconds * SHORT_STEP_PREVIEW_SHARE;
}

/**
 * @param {BrewState} state
 * @param {Recipe} recipe
 * @returns {number}
 */
export function visibleStepIndex(state, recipe) {
  const timedIndex = stepIndexAtElapsed(recipe, state.elapsed);
  const nextIndex = timedIndex + 1;
  if (!state.running || nextIndex >= recipe.steps.length) return state.activeStep;
  const nextAt = itemAt(recipe.steps, nextIndex).at;
  return nextAt - state.elapsed <= previewSeconds(nextAt - itemAt(recipe.steps, timedIndex).at) ? nextIndex : state.activeStep;
}

/** @param {BrewState} state @param {Recipe} recipe @returns {boolean} */
export function isBrewComplete(state, recipe) {
  const duration = parseTime(recipe.time);
  return !state.running && state.startCountdown === null && duration > 0 && state.elapsed >= duration;
}

/** @param {BrewState} state @returns {boolean} */
export function canStartCountdown(state) {
  return !state.running && state.startCountdown === null && state.elapsed === 0;
}

/** @param {BrewState} state @returns {boolean} */
export function shouldHoldWakeLock(state) {
  return state.running || state.startCountdown !== null;
}

/** @param {BrewState} state @returns {BrewState} */
export function beginCountdown(state) {
  return { ...state, startCountdown: START_COUNTDOWN_SECONDS };
}

/** @param {BrewState} state @returns {BrewState} */
export function decrementCountdown(state) {
  return state.startCountdown === null ? state : { ...state, startCountdown: state.startCountdown - 1 };
}

/** @param {BrewState} state @returns {BrewState} */
export function cancelStartCountdown(state) {
  return { ...state, startCountdown: null };
}

/**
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
 * @param {BrewState} state
 * @param {Recipe} recipe
 * @param {number} nowMs
 * @returns {{ state: BrewState, stepChanged: boolean }}
 */
export function tick(state, recipe, nowMs) {
  if (clockWentBack(state, nowMs)) return { state: rebaseRun(state, nowMs), stepChanged: false };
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
 * @param {BrewState} state
 * @param {Recipe} recipe
 * @param {number} nowMs
 * @returns {BrewState}
 */
export function leaveBrew(state, recipe, nowMs) {
  const elapsed = state.running ? elapsedAt(state, recipe, nowMs) : state.elapsed;
  return { ...state, startCountdown: null, elapsed, running: false };
}

/** @param {BrewState} state @param {Recipe} recipe @returns {boolean} */
export function isBrewPaused(state, recipe) {
  const stopped = !state.running && state.startCountdown === null;
  return stopped && state.elapsed > 0 && state.elapsed < parseTime(recipe.time);
}

/** @param {BrewState} state @param {number} nowMs @returns {BrewState} */
export function rebaseRun(state, nowMs) {
  return { ...state, runBase: state.elapsed, runStartedAt: nowMs };
}

/**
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
