import { appState } from '../app-state.js';
import { itemAt } from '../item-at.js';
import { ratio } from '../recipe-validation.js';
import { ANYTIME_LINES, MORNING_END_HOUR, MORNING_LINES, MORNING_START_HOUR, SUMMARY_SCENE } from '../summary-art.js';
import { esc, requireElement } from './dom.js';
import { routes } from './routes.js';
import { shell } from './shell.js';

/** @typedef {import('../types.js').Recipe} Recipe */
/** @typedef {import('../summary-art.js').SummaryLine} SummaryLine */

/** @param {Date} now @returns {SummaryLine} */
function pickLine(now) {
  const hour = now.getHours();
  const isMorning = hour >= MORNING_START_HOUR && hour < MORNING_END_HOUR;
  const lines = isMorning ? [...MORNING_LINES, ...ANYTIME_LINES] : ANYTIME_LINES;
  return itemAt(lines, Math.floor(Math.random() * lines.length));
}

/** @param {Recipe} recipe @param {SummaryLine} line @returns {string} */
function summaryMarkup(recipe, line) {
  return [
    `<figure class="summary-art" aria-hidden="true">${SUMMARY_SCENE}</figure>`,
    `<button class="icon-button summary-back" id="summary-back" type="button" aria-label="Back to recipe">←</button>`,
    `<section class="summary-copy"><h1>${esc(line.start)} <em>${esc(line.emphasis)}</em></h1>`,
    `<p>${esc(recipe.name)} · ${esc(recipe.brewer)}</p></section>`,
    `<section class="metrics" aria-label="Brew measurements">`,
    `<div><strong>${esc(recipe.coffee)}g</strong><span>COFFEE</span></div><div><strong>${esc(recipe.water)}g</strong><span>WATER</span></div>`,
    `<div><strong>${ratio(recipe)}</strong><span>RATIO</span></div><div><strong>${esc(recipe.time)}</strong><span>TIME</span></div></section>`,
    `<div class="sticky-action">`,
    `<button class="primary-button" id="summary-brew-again" type="button">Brew again</button>`,
    `<button class="favorite-button" id="summary-recipes" type="button">Back to recipes</button></div>`,
  ].join('');
}

/** Shows the page a finished brew leads to. */
export function renderSummary() {
  shell(summaryMarkup(appState.currentRecipe, pickLine(new Date())), 'summary');
  requireElement('#summary-back').onclick = () => routes().detail();
  requireElement('#summary-brew-again').onclick = () => routes().beginBrew();
  requireElement('#summary-recipes').onclick = () => routes().library();
}
