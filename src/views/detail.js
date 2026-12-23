import cupArt from '../art/cup.svg?raw';
import { appState, setNotice } from '../app-state.js';
import { clearBrew } from '../brew-session.js';
import { isBrewPaused } from '../brew-timer.js';
import { fmt, padTwoDigits, ratio } from '../format.js';
import { preferredRecipeId, savePreferredRecipeId } from '../recipe-store.js';
import { saveSoundCues, soundCuesEnabled } from '../settings-store.js';
import { esc, isSwitchOn, noticeMarkup, requireElement, showNotice, showSwitch } from './dom.js';
import { routes } from './routes.js';
import { shell } from './shell.js';
import { shareRecipe } from './share.js';
import { playConfirmation } from './sound.js';
import { countBrewsMarkup, refreshCountBrews, wireCountBrews } from './pour-counter.js';

/** @typedef {import('../types.js').Recipe} Recipe */

/** @param {Recipe} recipe @returns {string} */
function prepMarkup(recipe) {
  if (!recipe.prep?.length) return '';
  return `<section class="recipe-prep"><h2 class="eyebrow">PREP</h2><ul>${recipe.prep.map(note => `<li>${esc(note)}</li>`).join('')}</ul></section>`;
}

/** @param {Recipe} recipe @returns {string} */
function sourceMarkup(recipe) {
  if (!recipe.source) return '';
  return [
    `<section class="recipe-prep recipe-source"><h2 class="eyebrow">SOURCE</h2>`,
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

function toggleSound() {
  showNotice(saveSoundCues(!isSwitchOn('#sound-toggle')) ? '' : 'Could not save the sound setting.');
  const on = soundCuesEnabled();
  showSwitch('#sound-toggle', on);
  if (on) playConfirmation();
}

/** @param {Recipe} recipe @returns {string} */
function favoriteLabel(recipe) {
  return preferredRecipeId() === recipe.id ? '★ Default recipe' : '☆ Set as default';
}

export function showSettingsFromOtherTab() {
  if (appState.page !== 'detail') return;
  showSwitch('#sound-toggle', soundCuesEnabled());
  requireElement('#favorite').textContent = favoriteLabel(appState.currentRecipe);
  refreshCountBrews(appState.currentRecipe);
}

/** @returns {string} */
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
  return `<section class="method"><h2 class="eyebrow">METHOD</h2>${steps.join('')}</section>`;
}

export function renderDetail() {
  const recipe = appState.currentRecipe;
  const isPaused = isBrewPaused(appState.brew, recipe);
  const beginLabel = isPaused ? `Return to brew · ${fmt(Math.floor(appState.brew.elapsed))}` : 'Brew this recipe';
  shell([
    `<header class="detail-header"><button class="icon-button back" aria-label="Back">←</button><span>RECIPE</span>`,
    `<span class="header-spacer" aria-hidden="true"></span></header>`,
    `<section class="detail-hero"><div class="coffee-orb large ${esc(recipe.color || 'terracotta')}" aria-hidden="true">${cupArt}</div>`,
    `<p class="eyebrow">${esc(recipe.brewer).toUpperCase()}</p><h1>${esc(recipe.name)}</h1>`,
    `${recipe.description ? `<p class="recipe-description">${esc(recipe.description)}</p>` : ''}`,
    shareMarkup(),
    `</section>`,
    metricsMarkup(recipe),
    soundToggleMarkup(soundCuesEnabled()),
    countBrewsMarkup(),
    prepMarkup(recipe),
    sourceMarkup(recipe),
    methodMarkup(recipe),
    `<div class="sticky-action"><button class="primary-button" id="begin">${beginLabel} <span aria-hidden="true">→</span></button>`,
    `<button class="favorite-button" id="favorite">${favoriteLabel(recipe)}</button></div>`,
    noticeMarkup(),
  ].join(''), 'detail');
  requireElement('.back').onclick = routes().library;
  requireElement('#begin').onclick = isPaused ? routes().resumeBrew : routes().beginBrew;
  requireElement('#sound-toggle').addEventListener('click', toggleSound);
  wireCountBrews(recipe);
  requireElement('#share').addEventListener('click', () => shareRecipe(recipe.id));
  requireElement('#favorite').onclick = () => {
    if (!savePreferredRecipeId(recipe.id)) setNotice('Could not save default recipe.');
    renderDetail();
  };
}

/** @param {string} id */
export function selectRecipe(id) {
  const selected = appState.recipes.find(item => item.id === id);
  if (!selected) return routes().library();
  if (selected.id !== appState.currentRecipe.id) clearBrew();
  appState.currentRecipe = selected;
  renderDetail();
}
