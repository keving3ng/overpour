import { appState } from '../app-state.js';
import { itemAt } from '../item-at.js';
import { ANYTIME_LINES, MORNING_END_HOUR, MORNING_LINES, MORNING_START_HOUR, SUMMARY_SCENES } from '../summary-art.js';
import { esc, requireElement } from './dom.js';
import { goHome } from './history.js';
import { iconButton } from './icons.js';
import { routes } from './routes.js';
import { shell } from './shell.js';

/** @typedef {import('../types.js').Recipe} Recipe */
/** @typedef {import('../summary-art.js').SummaryLine} SummaryLine */

/**
 * @template T
 * @param {T[]} options
 * @returns {T}
 */
function pickRandom(options) {
  return itemAt(options, Math.floor(Math.random() * options.length));
}

/** @param {Date} now @returns {SummaryLine} */
function pickLine(now) {
  const hour = now.getHours();
  const isMorning = hour >= MORNING_START_HOUR && hour < MORNING_END_HOUR;
  return pickRandom(isMorning ? [...MORNING_LINES, ...ANYTIME_LINES] : ANYTIME_LINES);
}

/** @param {Recipe} recipe @param {SummaryLine} line @param {string} scene @returns {string} */
function summaryMarkup(recipe, line, scene) {
  return [
    `<figure class="summary-art" aria-hidden="true">${scene}</figure>`,
    `<header class="top-bar">${iconButton({ id: 'summary-back', icon: 'back', label: 'Back' })}</header>`,
    `<section class="summary-copy"><h1><b class="visually-hidden">Brew complete. </b>${esc(line.start)} <span>${esc(line.emphasis)}</span></h1>`,
    `<p>${esc(recipe.name)} · ${esc(recipe.time)}</p>`,
    `<button class="main-button" id="summary-done" type="button">Done</button>`,
    `<button class="quiet-button" id="summary-brew-again" type="button">Brew again</button></section>`,
  ].join('');
}

export function renderSummary() {
  shell(summaryMarkup(appState.currentRecipe, pickLine(new Date()), pickRandom(SUMMARY_SCENES)), 'summary');
  requireElement('#summary-back').onclick = () => window.history.back();
  requireElement('#summary-brew-again').onclick = () => routes().beginBrew();
  requireElement('#summary-done').onclick = goHome;
}
