import { appState } from '../app-state.js';
import { fmt, ratio } from '../recipe-validation.js';
import { ACTIVE_DESIGN_ID, MORNING_ENDS_BEFORE_HOUR, MORNING_LINE, SUMMARY_DESIGNS, SUMMARY_LINES } from '../summary-art.js';
import { esc, requireElement } from './dom.js';
import { routes } from './routes.js';
import { shell } from './shell.js';

export function thanksLine(now = new Date()) {
  if (now.getHours() < MORNING_ENDS_BEFORE_HOUR) return MORNING_LINE;
  return SUMMARY_LINES[Math.floor(Math.random() * SUMMARY_LINES.length)] ?? SUMMARY_LINES[0];
}

export function activeDesign() {
  return SUMMARY_DESIGNS.find(design => design.id === ACTIVE_DESIGN_ID) ?? SUMMARY_DESIGNS[0];
}

function summaryMarkup(recipe, elapsedSeconds) {
  return [
    `<header class="detail-header"><button class="icon-button" id="summary-back" type="button" aria-label="Back to recipe">←</button>`,
    `<span>SUMMARY</span><span></span></header>`,
    `<section class="detail-hero">`,
    `<p class="eyebrow">${esc(recipe.brewer).toUpperCase()}</p><h1>${esc(recipe.name)}</h1>`,
    `<p class="recipe-description">Finished in ${fmt(elapsedSeconds)} against a target of ${esc(recipe.time)}.</p>`,
    `</section>`,
    `<figure class="summary-art" aria-hidden="true">${activeDesign().svg}</figure>`,
    `<p class="summary-thanks" id="summary-thanks">${esc(thanksLine())}</p>`,
    `<section class="metrics" aria-label="Brew measurements">`,
    `<div><strong>${esc(recipe.coffee)}g</strong><span>COFFEE</span></div><div><strong>${esc(recipe.water)}g</strong><span>WATER</span></div>`,
    `<div><strong>${ratio(recipe)}</strong><span>RATIO</span></div><div><strong>${esc(recipe.time)}</strong><span>TIME</span></div></section>`,
    `<div class="sticky-action">`,
    `<button class="primary-button" id="summary-brew-again" type="button">Brew again</button>`,
    `<button class="favorite-button" id="summary-recipes" type="button">Back to recipes</button></div>`,
  ].join('');
}

export function renderSummary() {
  const { brew, currentRecipe } = appState;
  shell(summaryMarkup(currentRecipe, brew.elapsed), 'summary');
  requireElement('#summary-back').onclick = () => routes().detail();
  requireElement('#summary-brew-again').onclick = () => routes().beginBrew();
  requireElement('#summary-recipes').onclick = () => routes().library();
}
