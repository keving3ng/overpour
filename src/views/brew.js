import { appState } from '../app-state.js';
import {
  beginCountdown, brewClockMs, canStartCountdown, countSleepSoFar, hideBrewClock, showBrewClock,
  createBrewState, isBrewComplete, isBrewPaused, decrementCountdown, leaveBrew, syncElapsed, tick, toggleRun,
  cueForTick, timeUntilStep, upcomingStepIndex, vibrationForTick,
} from '../brew-timer.js';
import { itemAt } from '../item-at.js';
import { fmt, padTwoDigits, parseTime } from '../format.js';
import { esc, optionalElement, requireElement } from './dom.js';
import { BREW_STEP_MS, BREW_STEP_STAGGER_MS, COUNTDOWN_NUMBER_MS, popIn, slideUpIn } from './motion.js';
import { buzz } from './haptics.js';
import { brewHasOwnEntry } from './history.js';
import { routes } from './routes.js';
import { shell } from './shell.js';
import { playCue, prepareAudio } from './sound.js';
import { reportPour } from './pour-counter.js';
import { syncWakeLock } from './wake-lock.js';

/** @typedef {import('../types.js').BrewState} BrewState */
/** @typedef {import('../types.js').Recipe} Recipe */

const PERCENT = 100;
const FULL_CIRCLE_DEGREES = 360;
const STEP_SLIDE_PX = 8;
const FOCUS_HANDOFF = new Map([['timer-start', 'timer-ring'], ['timer-ring', 'pause'], ['pause', 'finish-brew']]);
const ENTRY_FOCUS = '#timer-start, #pause, #finish-brew';

/**
 * @typedef {object} BrewView
 * @property {number | null} upcomingIndex
 * @property {number} duration
 * @property {boolean} isUnstarted
 * @property {boolean} isCountingDown
 * @property {boolean} isPaused
 * @property {boolean} isComplete
 */

/** @param {BrewState} brew @param {Recipe} recipe @returns {BrewView} */
function describeBrew(brew, recipe) {
  const duration = parseTime(recipe.time);
  const stopped = !brew.running && brew.startCountdown === null;
  return {
    upcomingIndex: upcomingStepIndex(brew, recipe),
    duration,
    isUnstarted: stopped && brew.elapsed === 0,
    isCountingDown: brew.startCountdown !== null,
    isPaused: isBrewPaused(brew, recipe),
    isComplete: isBrewComplete(brew, recipe),
  };
}

/** @param {BrewState} brew @param {BrewView} view @returns {string} */
function timerLabel(brew, view) {
  if (brew.running) return 'ELAPSED';
  if (view.isCountingDown) return 'GET READY';
  if (view.isComplete) return 'COMPLETE';
  return view.isPaused ? 'PAUSED' : 'BREW TIMER';
}

/** @param {BrewState} brew @param {BrewView} view @returns {string} */
function statusText(brew, view) {
  if (brew.running) return 'Timer running';
  if (view.isCountingDown) return `Starting in ${brew.startCountdown}…`;
  if (view.isComplete) return 'Brew complete';
  return view.isPaused ? 'Timer paused' : 'Tap Start to begin';
}

/** @param {BrewState} brew @param {Recipe} recipe @returns {string} */
function spokenElapsed(brew, recipe) {
  return `${fmt(Math.floor(brew.elapsed))} elapsed of ${recipe.time}`;
}

/** @param {BrewState} brew @param {Recipe} recipe @param {BrewView} view @returns {string} */
function timerRingMarkup(brew, recipe, view) {
  const progress = view.duration ? (brew.elapsed / view.duration) * PERCENT : 0;
  const ringClasses = [
    view.isUnstarted ? 'is-unstarted' : '',
    view.isCountingDown ? 'is-counting' : '',
    brew.running ? 'is-running' : '',
    view.isPaused ? 'is-paused' : '',
  ].join(' ');
  const markers = recipe.steps.map((phase, index) => {
    const angle = view.duration ? (phase.at / view.duration) * FULL_CIRCLE_DEGREES : 0;
    const classes = `phase-marker ${index <= brew.activeStep ? 'phase-done' : ''} ${index === brew.activeStep ? 'phase-current' : ''}`;
    return `<i class="${classes}" style="--angle:${angle}deg" aria-hidden="true"></i>`;
  }).join('');
  const startButton = view.isUnstarted
    ? '<button class="timer-start" id="timer-start" type="button" aria-label="Start brew timer">Start</button>'
    : '';
  const reading = view.isCountingDown ? brew.startCountdown : fmt(Math.floor(brew.elapsed));
  return [
    `<section class="timer-stage"><div class="progress-ring ${ringClasses}" id="timer-ring" tabindex="-1" style="--progress:${progress}%" role="timer"`,
    ` aria-label="${esc(spokenElapsed(brew, recipe))}">${markers}${startButton}`,
    `<div class="timer-inner ${view.isCountingDown ? 'is-counting' : ''}"><span>${timerLabel(brew, view)}</span>`,
    `<strong id="elapsed">${reading}</strong>`,
    `<small>${view.isCountingDown ? 'starting shortly' : `of ${esc(recipe.time)}`}</small></div></div></section>`,
  ].join('');
}

/** @param {Recipe} recipe @param {number} index @returns {number} */
function waterToAdd(recipe, index) {
  const previousTarget = index > 0 ? Number(itemAt(recipe.steps, index - 1).target) : 0;
  return Math.max(0, Number(itemAt(recipe.steps, index).target) - previousTarget);
}

/** @param {Recipe} recipe @param {BrewView} view @returns {string} */
function hintText(recipe, view) {
  if (view.upcomingIndex !== null) {
    return waterToAdd(recipe, view.upcomingIndex) === 0
      ? 'Next step is coming up. No water to add.'
      : 'Next pour is coming up. Get your kettle ready.';
  }
  if (view.isComplete) return 'All done. Enjoy your coffee.';
  return view.isPaused ? 'Steps wait until you resume.' : 'Steps advance automatically.';
}

/** @param {BrewView} view @returns {string} */
function phaseLabel(view) {
  return view.isUnstarted || view.isCountingDown ? 'FIRST PHASE' : 'CURRENT PHASE';
}

/** @param {BrewState} brew @param {Recipe} recipe @param {BrewView} view @returns {string} */
function stepMetaMarkup(brew, recipe, view) {
  if (view.upcomingIndex === null) {
    const { at } = itemAt(recipe.steps, brew.activeStep);
    const started = view.isUnstarted || view.isCountingDown ? 'NOT STARTED' : `STARTED ${fmt(at)}`;
    return `<div class="step-meta"><span>${started}</span><b>AT ${fmt(at)}</b></div>`;
  }
  const next = itemAt(recipe.steps, view.upcomingIndex);
  const target = waterToAdd(recipe, view.upcomingIndex) > 0 ? `<strong>${esc(next.target)}g</strong> ` : '';
  return [
    `<div class="step-meta step-next"><span>UP NEXT ${target}${esc(next.title)}</span>`,
    `<b>IN <span id="phase-countdown">${timeUntilStep(next.at, brew.elapsed)}</span></b></div>`,
  ].join('');
}

/** @param {BrewState} brew @param {Recipe} recipe @param {BrewView} view @returns {string} */
function stepCardMarkup(brew, recipe, view) {
  const { activeStep } = brew;
  const step = itemAt(recipe.steps, activeStep);
  const phaseAmount = waterToAdd(recipe, activeStep);
  const dots = recipe.steps.map((_, index) => {
    const state = index === activeStep ? 'active' : index < activeStep ? 'done' : '';
    return `<i class="${state}" aria-hidden="true"></i>`;
  }).join('');
  return [
    `<section class="step-card" data-step="${activeStep}" data-next="${view.upcomingIndex ?? ''}">`,
    `<div class="step-count">${phaseLabel(view)} `,
    `<span>· ${padTwoDigits(activeStep + 1)} / ${padTwoDigits(recipe.steps.length)}</span></div>`,
    `<h1>${esc(step.title)}</h1>`,
    `<div class="water-target"><span>GOAL TOTAL</span><strong>${esc(step.target)}<small>g</small></strong>`,
    `<b>${phaseAmount ? `+${phaseAmount}g TO ADD THIS PHASE` : 'NO ADDITIONAL POUR'}</b></div>`,
    `${stepMetaMarkup(brew, recipe, view)}<p>${esc(step.note)}</p></section>`,
    `<section class="step-dots" aria-label="Step ${activeStep + 1} of ${recipe.steps.length}">${dots}</section>`,
    `<p class="timer-hint">${hintText(recipe, view)}</p>`,
  ].join('');
}

/** @param {BrewState} brew @param {BrewView} view @returns {string} */
function controlsMarkup(brew, view) {
  const { running } = brew;
  const pauseButton = running || view.isPaused ? [
    `<button class="pause-button ${running ? 'is-running' : 'is-paused'}" id="pause" type="button"`,
    ` aria-label="${running ? 'Pause timer' : 'Resume timer'}">`,
    `<span class="pause-icon" aria-hidden="true">${running ? 'Ⅱ' : '▶'}</span><span>${running ? 'Pause' : 'Resume'}</span></button>`,
  ].join('') : '';
  const finishButton = view.isComplete ? '<button class="pause-button is-running" id="finish-brew" type="button">Finish</button>' : '';
  return `<div class="brew-controls"><span class="timer-status">${statusText(brew, view)}</span>${pauseButton}${finishButton}</div>`;
}

/** @param {Recipe} recipe @returns {string} */
function brewHeaderMarkup(recipe) {
  return [
    `<header class="brew-header"><button class="icon-button" id="exit-brew" type="button" aria-label="Return to recipe">×</button>`,
    `<div><span>BREWING</span><strong>${esc(recipe.name)}</strong></div>`,
    `<button class="icon-button reset" id="reset" type="button" aria-label="Restart brew">↻</button></header>`,
  ].join('');
}

/** @param {boolean} animateStep @param {boolean} isCountingDown */
function playBrewAnimations(animateStep, isCountingDown) {
  if (animateStep) {
    document.querySelectorAll('.step-card, .step-dots').forEach((element, index) => slideUpIn(element, {
      fromOpacity: 0, offsetPx: STEP_SLIDE_PX, durationMs: BREW_STEP_MS, delayMs: index * BREW_STEP_STAGGER_MS,
    }));
  }
  if (isCountingDown) popIn(document.querySelector('#elapsed'), COUNTDOWN_NUMBER_MS);
}

/** @param {BrewState} brew @param {Recipe} recipe @param {BrewView} view @returns {string} */
function stepAnnouncement(brew, recipe, view) {
  const index = view.upcomingIndex ?? brew.activeStep;
  const step = itemAt(recipe.steps, index);
  const position = `Step ${index + 1} of ${recipe.steps.length}: ${step.title}. ${step.note}`;
  if (view.upcomingIndex === null) return brew.running ? `Now. ${position}` : position;
  const seconds = Math.ceil(step.at - brew.elapsed);
  return `Up next in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}. ${position}`;
}

/** @param {BrewState} brew @param {Recipe} recipe @param {BrewView} view @param {boolean} entering */
function announceBrew(brew, recipe, view, entering) {
  const announcer = requireElement('#brew-announcer');
  if (entering) {
    delete announcer.dataset.step;
    delete announcer.dataset.status;
  }
  const step = view.upcomingIndex === null ? `${brew.activeStep} current` : `${view.upcomingIndex} upcoming`;
  const status = statusText(brew, view);
  const changes = [
    announcer.dataset.status === status ? '' : status,
    announcer.dataset.step === step ? '' : stepAnnouncement(brew, recipe, view),
  ].filter(Boolean);
  announcer.dataset.step = step;
  announcer.dataset.status = status;
  if (changes.length > 0) announcer.textContent = changes.join(' ');
}

/** @param {string} focusedId */
function restoreFocus(focusedId) {
  if (!focusedId) return;
  const handoffId = FOCUS_HANDOFF.get(focusedId);
  const handoff = handoffId ? document.getElementById(handoffId) : null;
  (handoff ?? document.getElementById(focusedId))?.focus();
}

/** @param {string} markup */
function updateBrewScreen(markup) {
  const main = requireElement('#app main');
  main.classList.remove('page-enter');
  const template = document.createElement('template');
  template.innerHTML = markup;
  const shown = Array.from(main.children);
  Array.from(template.content.children).forEach((section, index) => {
    if (!shown[index]?.isEqualNode(section)) shown[index]?.replaceWith(section);
  });
}

/** @param {boolean} [animateStep] */
function renderBrew(animateStep = false) {
  appState.intervals.stopTicking();
  const { brew, currentRecipe } = appState;
  const view = describeBrew(brew, currentRecipe);
  const entering = appState.page !== 'brew';
  const focusedId = entering ? '' : document.activeElement?.id ?? '';
  const markup = [
    brewHeaderMarkup(currentRecipe),
    timerRingMarkup(brew, currentRecipe, view),
    stepCardMarkup(brew, currentRecipe, view),
    controlsMarkup(brew, view),
  ].join('');
  if (entering) shell(markup, 'brew');
  else updateBrewScreen(markup);
  if (entering) optionalElement(ENTRY_FOCUS)?.focus({ preventScroll: true });
  else restoreFocus(focusedId);
  announceBrew(brew, currentRecipe, view, entering);
  playBrewAnimations(animateStep, view.isCountingDown);
  requireElement('#exit-brew').onclick = exitBrew;
  requireElement('#reset').onclick = resetBrew;
  const startButton = optionalElement('#timer-start');
  if (startButton) startButton.onclick = startWithCountdown;
  const finishButton = optionalElement('#finish-brew');
  if (finishButton) finishButton.onclick = () => routes().summary();
  const pauseButton = optionalElement('#pause');
  if (pauseButton) {
    pauseButton.onclick = () => {
      prepareAudio();
      toggleTimer();
    };
  }
  if (brew.running) appState.intervals.startTicking(tickBrew);
  syncWakeLock();
}

export function beginBrew() {
  appState.intervals.stopAll();
  appState.brew = createBrewState();
  renderBrew();
}

function toggleTimer() {
  const nowMs = brewNowMs();
  appState.intervals.stopCountdown();
  if (appState.brew.running) {
    const reachedStep = advanceBrew(nowMs);
    if (!appState.brew.running) {
      renderBrew(reachedStep);
      return;
    }
  }
  const { state, stepChanged } = toggleRun(appState.brew, appState.currentRecipe, nowMs);
  appState.brew = state;
  if (!state.running) appState.intervals.stopTicking();
  renderBrew(stepChanged);
}

function startWithCountdown() {
  prepareAudio();
  if (!canStartCountdown(appState.brew)) return;
  appState.brew = beginCountdown(appState.brew);
  renderBrew();
  appState.intervals.startCountdown(onCountdownStep);
}

function onCountdownStep() {
  const { brew } = appState;
  if (appState.page !== 'brew' || brew.startCountdown === null) {
    appState.intervals.stopCountdown();
    return;
  }
  if (brew.startCountdown > 1) {
    appState.brew = decrementCountdown(brew);
    renderBrew();
    return;
  }
  appState.intervals.stopCountdown();
  appState.brewClock = countSleepSoFar(appState.brewClock, readClock());
  toggleTimer();
}

export function leaveBrewScreen() {
  const nowMs = brewNowMs();
  appState.intervals.stopCountdown();
  if (appState.brew.running) advanceBrew(nowMs);
  appState.brew = leaveBrew(appState.brew, appState.currentRecipe, nowMs);
  appState.intervals.stopTicking();
  syncWakeLock();
}

function exitBrew() {
  leaveBrewScreen();
  if (brewHasOwnEntry()) window.history.back();
  else routes().detail();
}

export function resumeBrew() {
  renderBrew();
}

function resetBrew() {
  appState.intervals.stopAll();
  appState.brew = createBrewState();
  renderBrew();
}

function updateTimerReadout() {
  const { brew, currentRecipe } = appState;
  const duration = parseTime(currentRecipe.time);
  const timeLabel = document.querySelector('#elapsed');
  const ring = optionalElement('.progress-ring');
  if (timeLabel) timeLabel.textContent = fmt(Math.floor(brew.elapsed));
  if (ring) {
    ring.style.setProperty('--progress', `${(brew.elapsed / duration) * PERCENT}%`);
    ring.setAttribute('aria-label', spokenElapsed(brew, currentRecipe));
  }
  const phaseCountdown = document.querySelector('#phase-countdown');
  const upcomingIndex = upcomingStepIndex(brew, currentRecipe);
  if (phaseCountdown && upcomingIndex !== null) {
    phaseCountdown.textContent = timeUntilStep(itemAt(currentRecipe.steps, upcomingIndex).at, brew.elapsed);
  }
}

/** @param {number} nowMs @returns {boolean} */
function advanceBrew(nowMs) {
  const { state, stepChanged } = tick(appState.brew, appState.currentRecipe, nowMs);
  buzz(vibrationForTick(appState.brew, state, stepChanged));
  const cue = cueForTick(appState.brew, state, stepChanged);
  playCue(cue);
  if (cue === 'complete') reportPour(appState.currentRecipe);
  appState.brew = state;
  if (!state.running) appState.intervals.stopTicking();
  return stepChanged;
}

function tickBrew() {
  const stepChanged = advanceBrew(brewNowMs());
  const state = appState.brew;
  const shownNext = optionalElement('.step-card')?.dataset.next;
  const previewChanged = shownNext !== String(upcomingStepIndex(state, appState.currentRecipe) ?? '');
  if (stepChanged || previewChanged || !state.running) renderBrew(stepChanged);
  else updateTimerReadout();
}

/** @returns {import('../brew-timer.js').ClockReading} */
function readClock() {
  return { wallMs: Date.now(), monoMs: performance.now() };
}

function brewNowMs() {
  return brewClockMs(appState.brewClock, readClock());
}

export function handleVisibilityChange() {
  if (document.visibilityState === 'hidden') {
    if (appState.brew.running) appState.brew = syncElapsed(appState.brew, appState.currentRecipe, brewNowMs());
    appState.brewClock = hideBrewClock(appState.brewClock, readClock());
  }
  if (document.visibilityState === 'visible') appState.brewClock = showBrewClock(appState.brewClock, readClock());
  if (document.visibilityState !== 'visible' || appState.page !== 'brew') return;
  syncWakeLock();
  if (appState.brew.running) prepareAudio();
}
