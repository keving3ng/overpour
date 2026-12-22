import { appState } from '../app-state.js';
import { itemAt } from '../item-at.js';
import { ANYTIME_LINES, MORNING_END_HOUR, MORNING_LINES, MORNING_START_HOUR, SUMMARY_SCENES } from '../summary-art.js';
import { esc, requireElement } from './dom.js';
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
    `<button class="icon-button summary-back" id="summary-back" type="button" aria-label="Back to recipe">←</button>`,
    `<section class="summary-copy"><h1>${esc(line.start)} <em>${esc(line.emphasis)}</em></h1>`,
    `<p>${esc(recipe.name)} · ${esc(recipe.time)}</p></section>`,
    `<div class="sticky-action">`,
    `<button class="primary-button" id="summary-brew-again" type="button">Brew again</button>`,
    `<button class="favorite-button" id="summary-recipes" type="button">Back to recipes</button></div>`,
  ].join('');
}

export function renderSummary() {
  shell(summaryMarkup(appState.currentRecipe, pickLine(new Date()), pickRandom(SUMMARY_SCENES)), 'summary');
  requireElement('#summary-back').onclick = () => window.history.back();
  requireElement('#summary-brew-again').onclick = () => routes().beginBrew();
  requireElement('#summary-recipes').onclick = () => routes().library();
}
