import dripper from '../art/dripper.svg?raw';
import { appState } from '../app-state.js';
import { brewLevels, stepEnd, stepNote, stepProgress, waterToAdd } from '../brew-shape.js';
import {
  beginCountdown, brewClockMs, canStartCountdown, countSleepSoFar, hideBrewClock, showBrewClock,
  createBrewState, isBrewComplete, isBrewPaused, decrementCountdown, leaveBrew, syncElapsed, tick, toggleRun,
  cueForTick, timeUntilStep, upcomingStepIndex, vibrationForTick,
} from '../brew-timer.js';
import { itemAt } from '../item-at.js';
import { fmt, padTwoDigits } from '../format.js';
import { saveSoundCues, soundCuesEnabled } from '../settings-store.js';
import { esc, isSwitchOn, optionalElement, requireElement, showNotice, showSwitch } from './dom.js';
import { BREW_STEP_MS, COUNTDOWN_NUMBER_MS, popIn, slideUpIn } from './motion.js';
import { buzz } from './haptics.js';
import { brewHasOwnEntry } from './history.js';
import { routes } from './routes.js';
import { shell } from './shell.js';
import { playConfirmation, playCue, prepareAudio } from './sound.js';
import { reportPour } from './pour-counter.js';
import { iconButton } from './icons.js';
import { setTone } from './tone.js';
import { syncWakeLock } from './wake-lock.js';

/** @typedef {import('../types.js').BrewState} BrewState */
/** @typedef {import('../types.js').Recipe} Recipe */

const PERCENT = 100;
const FOUR_DIGITS = 1000;
const STEP_SLIDE_PX = 8;
const FOCUS_HANDOFF = new Map([['timer-start', 'brew-clock'], ['brew-clock', 'pause'], ['reset', 'timer-start']]);
const ENTRY_FOCUS = '#timer-start, #pause';

/**
 * @typedef {object} BrewView
 * @property {number | null} upcomingIndex
 * @property {boolean} isUnstarted
 * @property {boolean} isCountingDown
 * @property {boolean} isPaused
 */

/** @param {BrewState} brew @param {Recipe} recipe @returns {BrewView} */
function describeBrew(brew, recipe) {
  return {
    upcomingIndex: upcomingStepIndex(brew, recipe),
    isUnstarted: !brew.running && brew.startCountdown === null && brew.elapsed === 0,
    isCountingDown: brew.startCountdown !== null,
    isPaused: isBrewPaused(brew, recipe),
  };
}

/** @param {BrewState} brew @param {BrewView} view @returns {string} */
function statusText(brew, view) {
  if (brew.running) return 'Timer running';
  if (view.isCountingDown) return `Starting in ${brew.startCountdown}…`;
  return view.isPaused ? 'Timer paused' : 'Tap Start to begin';
}

/** @param {BrewState} brew @param {Recipe} recipe @returns {string} */
function spokenElapsed(brew, recipe) {
  return `${fmt(Math.floor(brew.elapsed))} elapsed of ${recipe.time}`;
}

/** @param {Recipe} recipe @param {number} index @returns {string} */
function goalMarkup(recipe, index) {
  const step = itemAt(recipe.steps, index);
  const water = waterToAdd(recipe, index);
  if (water === 0) return `<h1><span>No water</span> <strong class="is-words">${esc(step.title)}</strong></h1>`;
  const added = index > 0 ? ` · add ${water} g` : '';
  const size = step.target < FOUR_DIGITS ? '' : 'is-long';
  return `<h1><span>${esc(step.title)}${added}</span> <strong class="${size}">${step.target}<small>g</small></strong></h1>`;
}

/** @param {BrewState} brew @param {Recipe} recipe @param {BrewView} view @returns {string} */
function nextMarkup(brew, recipe, view) {
  const index = brew.activeStep + 1;
  const step = recipe.steps[index];
  const at = stepEnd(recipe, brew.activeStep);
  const amount = step && waterToAdd(recipe, index) > 0 ? `${step.target} g` : esc(step?.title);
  const label = step ? `${view.upcomingIndex === null ? 'Next' : 'Get ready'}: ${amount}` : 'Done';
  const time = view.isUnstarted || view.isCountingDown
    ? `at ${fmt(at)}`
    : `in <span id="next-countdown">${timeUntilStep(at, brew.elapsed)}</span>`;
  const soon = view.upcomingIndex === null ? '' : ' is-soon';
  return `<div class="brew-next${soon}"><span class="step-bar" aria-hidden="true"></span><p><span>${label}</span><span>${time}</span></p></div>`;
}

/** @param {BrewState} brew @param {Recipe} recipe @param {BrewView} view @returns {string} */
function stepMarkup(brew, recipe, view) {
  const { activeStep } = brew;
  const reading = view.isCountingDown ? `-0:${padTwoDigits(brew.startCountdown ?? 0)}` : fmt(Math.floor(brew.elapsed));
  return [
    `<section class="brew-step" data-step="${activeStep}" data-next="${view.upcomingIndex ?? ''}">`,
    `<p class="brew-count">Step ${activeStep + 1} of ${recipe.steps.length}</p>`,
    `<div class="brew-reading">${goalMarkup(recipe, activeStep)}`,
    `<div class="brew-clock" id="brew-clock" tabindex="-1" role="timer" aria-label="${esc(spokenElapsed(brew, recipe))}">`,
    `<span id="elapsed">${reading}</span></div></div>`,
    `<p class="brew-note">${esc(stepNote(itemAt(recipe.steps, activeStep)))}</p>`,
    `${nextMarkup(brew, recipe, view)}</section>`,
  ].join('');
}

/** @param {BrewState} brew @param {BrewView} view @returns {string} */
function controlsMarkup(brew, view) {
  if (view.isCountingDown) return `<div class="brew-controls"><p class="brew-wait">Get ready: ${brew.startCountdown}</p></div>`;
  if (view.isUnstarted) {
    return '<div class="brew-controls"><button class="main-button" id="timer-start" type="button" aria-label="Start brew timer">Start</button></div>';
  }
  const restart = view.isPaused ? '<button class="side-button" id="reset" type="button" aria-label="Restart brew">Restart</button>' : '';
  const action = brew.running ? 'Pause' : 'Resume';
  return `<div class="brew-controls">${restart}<button class="main-button" id="pause" type="button" aria-label="${action} timer">${action}</button></div>`;
}

/** @param {Recipe} recipe @returns {string} */
function brewHeaderMarkup(recipe) {
  return [
    `<header class="top-bar">${iconButton({ id: 'exit-brew', icon: 'close', label: 'Leave brew' })}<strong>${esc(recipe.name)}</strong>`,
    `${iconButton({ id: 'sound-toggle', icon: 'sound', label: 'Sound cues', state: `role="switch" aria-checked="${soundCuesEnabled()}"` })}</header>`,
  ].join('');
}

function toggleSound() {
  showNotice(saveSoundCues(!isSwitchOn('#sound-toggle')) ? '' : 'Could not save the sound setting.');
  const on = soundCuesEnabled();
  showSwitch('#sound-toggle', on);
  if (on) playConfirmation();
}

export function showSoundFromOtherTab() {
  if (appState.page === 'brew') showSwitch('#sound-toggle', soundCuesEnabled());
}

/** @param {boolean} animateStep @param {boolean} isCountingDown */
function playBrewAnimations(animateStep, isCountingDown) {
  if (animateStep) slideUpIn(document.querySelector('.brew-step'), { fromOpacity: 0, offsetPx: STEP_SLIDE_PX, durationMs: BREW_STEP_MS });
  if (isCountingDown) popIn(document.querySelector('.brew-wait'), COUNTDOWN_NUMBER_MS);
}

/** @param {Recipe} recipe @param {number} index @returns {string} */
function spokenStep(recipe, index) {
  const step = itemAt(recipe.steps, index);
  const water = waterToAdd(recipe, index) > 0 ? `Pour to ${step.target} grams.` : 'No water to add.';
  return `Step ${index + 1} of ${recipe.steps.length}: ${step.title}. ${water} ${stepNote(step)}`.trim();
}

/** @param {BrewState} brew @param {Recipe} recipe @param {BrewView} view @returns {string} */
function stepAnnouncement(brew, recipe, view) {
  if (view.upcomingIndex === null) return `${brew.running ? 'Now. ' : ''}${spokenStep(recipe, brew.activeStep)}`;
  const seconds = Math.ceil(itemAt(recipe.steps, view.upcomingIndex).at - brew.elapsed);
  return `Up next in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}. ${spokenStep(recipe, view.upcomingIndex)}`;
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

function drawBrew() {
  const { brew, currentRecipe } = appState;
  const { cone, cup, isPouring } = brewLevels(currentRecipe, brew.elapsed);
  const main = requireElement('#app main');
  main.style.setProperty('--cone', String(cone));
  main.style.setProperty('--cup', String(cup));
  main.style.setProperty('--step', `${stepProgress(currentRecipe, brew.activeStep, brew.elapsed) * PERCENT}%`);
  main.classList.toggle('is-pouring', brew.running && isPouring);
  main.classList.toggle('is-dripping', brew.running && cone > 0);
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
    `<figure class="brew-art" aria-hidden="true">${dripper}</figure>`,
    stepMarkup(brew, currentRecipe, view),
    controlsMarkup(brew, view),
  ].join('');
  if (entering) shell(markup, 'brew');
  else updateBrewScreen(markup);
  setTone(waterToAdd(currentRecipe, brew.activeStep) > 0 ? 'pour' : 'still');
  drawBrew();
  if (entering) optionalElement(ENTRY_FOCUS)?.focus({ preventScroll: true });
  else restoreFocus(focusedId);
  announceBrew(brew, currentRecipe, view, entering);
  playBrewAnimations(animateStep, view.isCountingDown);
  requireElement('#exit-brew').onclick = exitBrew;
  requireElement('#sound-toggle').onclick = toggleSound;
  const resetButton = optionalElement('#reset');
  if (resetButton) resetButton.onclick = resetBrew;
  const startButton = optionalElement('#timer-start');
  if (startButton) startButton.onclick = startWithCountdown;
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

/** @param {boolean} stepChanged */
function showFinishedOrStep(stepChanged) {
  if (!isBrewComplete(appState.brew, appState.currentRecipe)) return renderBrew(stepChanged);
  syncWakeLock();
  routes().summary();
}

function toggleTimer() {
  const nowMs = brewNowMs();
  appState.intervals.stopCountdown();
  if (appState.brew.running) {
    const reachedStep = advanceBrew(nowMs);
    if (!appState.brew.running) return showFinishedOrStep(reachedStep);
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
  showFinishedOrStep(false);
}

function resetBrew() {
  appState.intervals.stopAll();
  appState.brew = createBrewState();
  renderBrew();
}

function updateTimerReadout() {
  const { brew, currentRecipe } = appState;
  requireElement('#elapsed').textContent = fmt(Math.floor(brew.elapsed));
  requireElement('#brew-clock').setAttribute('aria-label', spokenElapsed(brew, currentRecipe));
  requireElement('#next-countdown').textContent = timeUntilStep(stepEnd(currentRecipe, brew.activeStep), brew.elapsed);
  drawBrew();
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
  const shownNext = optionalElement('.brew-step')?.dataset.next;
  const previewChanged = shownNext !== String(upcomingStepIndex(state, appState.currentRecipe) ?? '');
  if (stepChanged || previewChanged || !state.running) showFinishedOrStep(stepChanged);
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
