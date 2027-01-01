import dripper from '../art/dripper.svg?raw';
import { appState } from '../app-state.js';
import { stepNote, waterToAdd } from '../brew-shape.js';
import { chooseRecipe } from '../brew-session.js';
import { isBrewPaused } from '../brew-timer.js';
import { fmt, ratio } from '../format.js';
import { preferredRecipeId, savePreferredRecipeId } from '../recipe-store.js';
import { esc, noticeMarkup, requireElement, showNotice } from './dom.js';
import { goHome } from './history.js';
import { iconButton } from './icons.js';
import { routes } from './routes.js';
import { shell } from './shell.js';
import { shareRecipe } from './share.js';

/** @typedef {import('../types.js').Recipe} Recipe */

/** @param {Recipe} recipe @returns {string} */
function factsMarkup(recipe) {
  const facts = [[`${recipe.coffee} g`, 'coffee'], [`${recipe.water} g`, 'water'], [ratio(recipe), 'ratio'], [recipe.time, 'total']];
  const items = facts.map(([value, name]) => `<div><strong>${esc(value)}</strong><span>${name}</span></div>`);
  return `<section class="facts" aria-label="Recipe measurements">${items.join('')}</section>`;
}

/** @param {Recipe} recipe @returns {string} */
function prepMarkup(recipe) {
  if (!recipe.prep?.length) return '';
  return `<section><h2>Prep</h2><ul class="prep">${recipe.prep.map(note => `<li>${esc(note)}</li>`).join('')}</ul></section>`;
}

/** @param {Recipe} recipe @returns {string} */
function stepsMarkup(recipe) {
  const steps = recipe.steps.map((step, index) => [
    `<li><span class="step-at">${fmt(step.at)}</span>`,
    `<div><strong>${esc(step.title)}</strong>${stepNote(step) ? `<p>${esc(stepNote(step))}</p>` : ''}</div>`,
    waterToAdd(recipe, index) > 0 ? `<b>${step.target} g</b></li>` : '</li>',
  ].join(''));
  return `<section><h2>Steps</h2><ol class="steps">${steps.join('')}</ol></section>`;
}

/** @param {Recipe} recipe @returns {string} */
function aboutMarkup(recipe) {
  const { description, source } = recipe;
  const credit = source
    ? `<p>Posted by <a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.author)}</a></p>`
    : '';
  return `<section class="about"><h2>About</h2><p>${esc(description)}</p>${credit}</section>`;
}

/** @param {Recipe} recipe @returns {string} */
function favoriteMarkup(recipe) {
  const isDefault = preferredRecipeId() === recipe.id;
  return iconButton({ id: 'favorite', icon: isDefault ? 'starred' : 'star', label: isDefault ? 'Default recipe' : 'Set as default' });
}

/** @param {Recipe} recipe */
function wireFavorite(recipe) {
  requireElement('#favorite').addEventListener('click', () => setAsDefault(recipe));
}

function showFavorite() {
  const button = requireElement('#favorite');
  const wasFocused = button === document.activeElement;
  button.outerHTML = favoriteMarkup(appState.currentRecipe);
  wireFavorite(appState.currentRecipe);
  if (wasFocused) requireElement('#favorite').focus({ preventScroll: true });
}

export function showDefaultFromOtherTab() {
  if (appState.page === 'detail') showFavorite();
}

/** @param {Recipe} recipe */
function setAsDefault(recipe) {
  const saved = savePreferredRecipeId(recipe.id);
  showFavorite();
  showNotice(saved ? `${recipe.name} is now your usual.` : 'Could not save default recipe.');
}

export function renderDetail() {
  const recipe = appState.currentRecipe;
  const isPaused = isBrewPaused(appState.brew, recipe);
  const beginLabel = isPaused ? `Return to brew · ${fmt(Math.floor(appState.brew.elapsed))}` : 'Brew';
  shell([
    `<section class="recipe-hero"><header class="top-bar">${iconButton({ id: 'back', icon: 'back', label: 'Back' })}<span></span>`,
    favoriteMarkup(recipe),
    `${iconButton({ id: 'share', icon: 'share', label: 'Share recipe' })}</header>`,
    `<h1>${esc(recipe.name)}</h1><p>${esc(recipe.brewer)}</p><figure class="recipe-art" aria-hidden="true">${dripper}</figure></section>`,
    `<div class="recipe-body">${factsMarkup(recipe)}${prepMarkup(recipe)}${stepsMarkup(recipe)}${aboutMarkup(recipe)}</div>`,
    `<div class="recipe-action"><button class="main-button" id="begin" type="button">${beginLabel}</button></div>`,
    noticeMarkup(),
  ].join(''), 'detail');
  wireFavorite(recipe);
  requireElement('#back').onclick = goHome;
  requireElement('#begin').onclick = isPaused ? routes().resumeBrew : routes().beginBrew;
  requireElement('#share').addEventListener('click', () => shareRecipe(recipe.id));
}

/** @param {string} id */
export function selectRecipe(id) {
  const selected = appState.recipes.find(item => item.id === id);
  if (!selected) return routes().home();
  chooseRecipe(selected);
  renderDetail();
}
