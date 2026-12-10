import { appState, setNotice } from '../app-state.js';
import { clearBrew } from '../brew-session.js';
import { fmt, ratio } from '../recipe-validation.js';
import { padTwoDigits } from '../format.js';
import { preferredRecipeId, savePreferredRecipeId } from '../recipe-store.js';
import { esc, noticeMarkup, requireElement } from './dom.js';
import { routes } from './routes.js';
import { shell } from './shell.js';

/** @typedef {import('../types.js').Recipe} Recipe */

/** @param {Recipe} recipe @returns {string} */
function prepMarkup(recipe) {
  if (!recipe.prep?.length) return '';
  return `<section class="recipe-prep"><p class="eyebrow">PREP</p><ul>${recipe.prep.map(note => `<li>${esc(note)}</li>`).join('')}</ul></section>`;
}

/** @param {Recipe} recipe @returns {string} */
function sourceMarkup(recipe) {
  if (!recipe.source) return '';
  return [
    `<section class="recipe-prep recipe-source"><p class="eyebrow">SOURCE</p>`,
    `<ul><li>Posted by <a href="${esc(recipe.source.url)}" target="_blank" rel="noopener noreferrer">${esc(recipe.source.author)}</a></li></ul>`,
    `</section>`,
  ].join('');
}

/** @param {Recipe} recipe @returns {string} */
function methodMarkup(recipe) {
  const steps = recipe.steps.map((step, index) => [
    `<div class="method-step"><span>${padTwoDigits(index + 1)}</span>`,
    `<div><strong>${esc(step.title)}</strong><p>${esc(step.note)}</p></div><small>${fmt(step.at)}</small></div>`,
  ].join(''));
  return `<section class="method"><p class="eyebrow">METHOD</p>${steps.join('')}</section>`;
}

export function renderDetail() {
  const recipe = appState.currentRecipe;
  const editButton = recipe.builtIn
    ? '<button class="text-button edit-recipe" id="duplicate">Make a copy</button>'
    : '<button class="text-button edit-recipe" id="edit">Edit recipe</button>';
  const isDefault = preferredRecipeId() === recipe.id;
  shell([
    `<header class="detail-header"><button class="icon-button back" aria-label="Back">←</button><span>RECIPE</span>${editButton}</header>`,
    `<section class="detail-hero"><div class="coffee-orb large ${esc(recipe.color || 'terracotta')}" aria-hidden="true">☕</div>`,
    `<p class="eyebrow">${esc(recipe.brewer).toUpperCase()}</p><h1>${esc(recipe.name)}</h1>`,
    `${recipe.description ? `<p class="recipe-description">${esc(recipe.description)}</p>` : ''}</section>`,
    `<section class="metrics" aria-label="Recipe measurements">`,
    `<div><strong>${esc(recipe.coffee)}g</strong><span>COFFEE</span></div><div><strong>${esc(recipe.water)}g</strong><span>WATER</span></div>`,
    `<div><strong>${ratio(recipe)}</strong><span>RATIO</span></div><div><strong>${esc(recipe.time)}</strong><span>TIME</span></div></section>`,
    prepMarkup(recipe),
    sourceMarkup(recipe),
    methodMarkup(recipe),
    `<div class="sticky-action"><button class="primary-button" id="begin">Brew this recipe <span aria-hidden="true">→</span></button>`,
    `<button class="favorite-button" id="favorite">${isDefault ? '★ Default recipe' : '☆ Set as default'}</button></div>`,
    noticeMarkup(),
  ].join(''), 'detail');
  requireElement('.back').onclick = routes().library;
  requireElement('#begin').onclick = routes().beginBrew;
  document.querySelector('#duplicate')?.addEventListener('click', () => routes().editor(recipe.id, true));
  document.querySelector('#edit')?.addEventListener('click', () => routes().editor(recipe.id));
  requireElement('#favorite').onclick = () => {
    if (!savePreferredRecipeId(recipe.id)) setNotice('Could not save default recipe.');
    renderDetail();
  };
}

/** Makes a recipe current and shows it; shows the library when the recipe no longer exists. @param {string} id */
export function selectRecipe(id) {
  setNotice('');
  const selected = appState.recipes.find(item => item.id === id);
  if (!selected) return routes().library();
  if (selected.id !== appState.currentRecipe.id) clearBrew();
  appState.currentRecipe = selected;
  renderDetail();
}
