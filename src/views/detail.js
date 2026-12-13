import { appState, setNotice } from '../app-state.js';
import { clearBrew } from '../brew-session.js';
import { fmt, ratio } from '../recipe-validation.js';
import { padTwoDigits } from '../format.js';
import { MAX_DOSE_GRAMS, MIN_DOSE_GRAMS, doseForWater, parseDose, scaleRecipe } from '../recipe-scale.js';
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
    `<section class="metrics" id="recipe-metrics" aria-label="Recipe measurements">`,
    `<div><strong>${esc(recipe.coffee)}g</strong><span>COFFEE</span></div><div><strong>${esc(recipe.water)}g</strong><span>WATER</span></div>`,
    `<div><strong>${ratio(recipe)}</strong><span>RATIO</span></div><div><strong>${esc(recipe.time)}</strong><span>TIME</span></div></section>`,
  ].join('');
}

/** @param {Recipe} recipe @returns {string} */
function doseFieldMarkup(recipe) {
  const attributes = `type="number" inputmode="decimal" min="${MIN_DOSE_GRAMS}" step="0.1"`;
  return [
    `<div class="dose-fields"><div class="dose-field"><label for="dose">Coffee dose (g)</label>`,
    `<input id="dose" ${attributes} max="${MAX_DOSE_GRAMS}" value="${esc(recipe.coffee)}"></div>`,
    `<div class="dose-field"><label for="water">Water (g)</label>`,
    `<input id="water" ${attributes} value="${esc(recipe.water)}"></div>`,
    `<small>Type either one: the other, the pour targets and the measurements scale to match. Not saved.</small></div>`,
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
  return `<section class="method" id="recipe-method"><p class="eyebrow">METHOD</p>${steps.join('')}</section>`;
}

/**
 * Re-shows the measurements and method for a coffee dose (null means the recipe's own), without re-rendering the screen so the typed field keeps focus.
 * @param {number | null} dose
 * @returns {Recipe | null} The recipe now shown, or null when it no longer exists.
 */
function applyDose(dose) {
  const base = appState.recipes.find(item => item.id === appState.currentRecipe.id);
  if (!base) return null;
  const recipe = dose === null || dose === base.coffee ? base : scaleRecipe(base, dose);
  appState.currentRecipe = recipe;
  requireElement('#recipe-metrics').outerHTML = metricsMarkup(recipe);
  requireElement('#recipe-method').outerHTML = methodMarkup(recipe);
  return recipe;
}

/** @param {Event} event @returns {string} */
function typedText(event) {
  return /** @type {HTMLInputElement} */ (event.target).value;
}

/** Typing a dose rewrites the water field to match. @param {Event} event */
function onDoseInput(event) {
  const dose = parseDose(typedText(event));
  const recipe = applyDose(dose);
  if (recipe && dose !== null) /** @type {HTMLInputElement} */ (requireElement('#water')).value = String(recipe.water);
}

/** Typing a water amount rewrites the dose field to match. @param {Event} event */
function onWaterInput(event) {
  const base = appState.recipes.find(item => item.id === appState.currentRecipe.id);
  if (!base) return;
  const dose = doseForWater(base, typedText(event));
  applyDose(dose);
  if (dose !== null) /** @type {HTMLInputElement} */ (requireElement('#dose')).value = String(dose);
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
    `${recipe.description ? `<p class="recipe-description">${esc(recipe.description)}</p>` : ''}`,
    isShareable(recipe.id) ? shareMarkup() : '',
    `</section>`,
    installHintMarkup(),
    metricsMarkup(recipe),
    doseFieldMarkup(recipe),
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
  document.querySelector('#duplicate')?.addEventListener('click', () => routes().editor(recipe.id, true));
  document.querySelector('#edit')?.addEventListener('click', () => routes().editor(recipe.id));
  requireElement('#dose').addEventListener('input', onDoseInput);
  requireElement('#water').addEventListener('input', onWaterInput);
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
