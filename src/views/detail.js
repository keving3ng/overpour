import { appState, setNotice } from '../app-state.js';
import { clearBrew } from '../brew-session.js';
import { fmt, ratio } from '../recipe-validation.js';
import { padTwoDigits } from '../format.js';
import { preferredRecipeId, savePreferredRecipeId } from '../recipe-store.js';
import { isShareable } from '../recipe-links.js';
import { saveSoundCues, soundCuesEnabled } from '../settings-store.js';
import { esc, noticeMarkup, requireElement } from './dom.js';
import { routes } from './routes.js';
import { shell } from './shell.js';
import { shareRecipe } from './share.js';
import { playConfirmation } from './sound.js';
import { countBrewsMarkup, wireCountBrews } from './pour-counter.js';
import { installHintMarkup, wireInstallHint } from './storage-protection.js';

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
function metricsMarkup(recipe) {
  return [
    `<section class="metrics" aria-label="Recipe measurements">`,
    `<div><strong>${esc(recipe.coffee)}g</strong><span>COFFEE</span></div><div><strong>${esc(recipe.water)}g</strong><span>WATER</span></div>`,
    `<div><strong>${ratio(recipe)}</strong><span>RATIO</span></div><div><strong>${esc(recipe.time)}</strong><span>TIME</span></div></section>`,
  ].join('');
}

/** @param {boolean} on @returns {string} */
function soundToggleMarkup(on) {
  return [
    `<button class="sound-toggle" id="sound-toggle" type="button" role="switch" aria-checked="${on}">`,
    `<span>Sound cues</span><b>${on ? 'On' : 'Off'}</b></button>`,
    `<p class="sound-help">A beep at each new pour and when the brew is done. For phones that cannot vibrate.</p>`,
  ].join('');
}

/** Flips the sound cues switch and saves it; the label always shows what is saved. */
function toggleSound() {
  const button = requireElement('#sound-toggle');
  const turnOn = button.getAttribute('aria-checked') !== 'true';
  if (!saveSoundCues(turnOn)) setNotice('Could not save the sound setting.');
  const on = soundCuesEnabled();
  button.setAttribute('aria-checked', String(on));
  requireElement('#sound-toggle b').textContent = on ? 'On' : 'Off';
  if (on) playConfirmation();
}

/** POUR-46: built-in recipes have a link that works in anyone's browser. @returns {string} */
function shareMarkup() {
  return [
    `<button class="share-button" id="share" type="button"><span aria-hidden="true">↗</span> Share recipe</button>`,
    `<p class="share-status" id="share-status" role="status" hidden></p>`,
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
  // Built-in recipes have no edit action (POUR-69); the spacer keeps the header label centred.
  const editButton = recipe.builtIn
    ? '<span class="header-spacer" aria-hidden="true"></span>'
    : '<button class="text-button edit-recipe" id="edit">Edit recipe</button>';
  const isDefault = preferredRecipeId() === recipe.id;
  shell([
    `<header class="detail-header"><button class="icon-button back" aria-label="Back">←</button><span>RECIPE</span>${editButton}</header>`,
    `<section class="detail-hero"><div class="coffee-orb large ${esc(recipe.color || 'terracotta')}" aria-hidden="true">☕</div>`,
    `<p class="eyebrow">${esc(recipe.brewer).toUpperCase()}</p><h1>${esc(recipe.name)}</h1>`,
    `${recipe.description ? `<p class="recipe-description">${esc(recipe.description)}</p>` : ''}`,
    isShareable(recipe.id) ? shareMarkup() : '',
    `</section>`,
    installHintMarkup(),
    metricsMarkup(recipe),
    soundToggleMarkup(soundCuesEnabled()),
    countBrewsMarkup(),
    prepMarkup(recipe),
    sourceMarkup(recipe),
    methodMarkup(recipe),
    `<div class="sticky-action"><button class="primary-button" id="begin">Brew this recipe <span aria-hidden="true">→</span></button>`,
    `<button class="favorite-button" id="favorite">${isDefault ? '★ Default recipe' : '☆ Set as default'}</button></div>`,
    noticeMarkup(),
  ].join(''), 'detail');
  requireElement('.back').onclick = routes().library;
  requireElement('#begin').onclick = routes().beginBrew;
  document.querySelector('#edit')?.addEventListener('click', () => routes().editor(recipe.id));
  requireElement('#sound-toggle').addEventListener('click', toggleSound);
  wireCountBrews(recipe);
  document.querySelector('#share')?.addEventListener('click', () => shareRecipe(recipe.id));
  wireInstallHint();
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
