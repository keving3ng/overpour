import wordmark from '../art/wordmark.svg?raw';
import { appState } from '../app-state.js';
import { chooseRecipe } from '../brew-session.js';
import { isBrewPaused } from '../brew-timer.js';
import { fmt, parseTime } from '../format.js';
import { itemAt } from '../item-at.js';
import { coffeeDoses, recipesWithDose } from '../recipe-filter.js';
import { preferredRecipeId } from '../recipe-store.js';
import { saveDose, savedDose } from '../settings-store.js';
import { esc, noticeMarkup, queryAll, requireElement, showNotice } from './dom.js';
import { offlineLine } from './offline-status.js';
import { countBrewsMarkup, refreshCountBrews, wireCountBrews } from './pour-counter.js';
import { recipeRow } from './recipe-row.js';
import { routes } from './routes.js';
import { shell } from './shell.js';

/** @typedef {import('../types.js').Recipe} Recipe */

/** @returns {{ recipe: Recipe, isPaused: boolean }} */
function heroRecipe() {
  const { brew, currentRecipe, recipes } = appState;
  if (isBrewPaused(brew, currentRecipe)) return { recipe: currentRecipe, isPaused: true };
  const preferredId = preferredRecipeId();
  return { recipe: recipes.find(item => item.id === preferredId) ?? itemAt(recipes, 0), isPaused: false };
}

/** @param {{ recipe: Recipe, isPaused: boolean }} hero @returns {string} */
function heroMarkup({ recipe, isPaused }) {
  return [
    `<p class="usual-label">${isPaused ? 'Paused brew' : 'Your usual'}</p>`,
    `<button class="usual-open" type="button" id="usual-open" data-open="${esc(recipe.id)}" aria-label="Open ${esc(recipe.name)} recipe">`,
    `<strong>${esc(recipe.name)}</strong>`,
    `<span>${recipe.coffee} g coffee · ${recipe.water} g water · ${esc(recipe.time)}</span></button>`,
    `<button class="main-button" id="usual-brew" type="button">`,
    `${isPaused ? `Return to brew · ${fmt(Math.floor(appState.brew.elapsed))}` : 'Brew'}</button>`,
  ].join('');
}

/** @param {string} within */
function wireOpenButtons(within) {
  queryAll(`${within} [data-open]`).forEach(button => button.addEventListener('click', () => routes().selectRecipe(button.dataset.open ?? '')));
}

/** @param {{ recipe: Recipe, isPaused: boolean }} hero */
function showHero(hero) {
  requireElement('#usual').innerHTML = heroMarkup(hero);
  wireOpenButtons('#usual');
  requireElement('#usual-brew').onclick = () => {
    if (hero.isPaused) return routes().resumeBrew();
    chooseRecipe(hero.recipe);
    routes().beginBrew();
  };
}

/** @param {number | null} dose */
function showRecipes(dose) {
  const { recipes } = appState;
  const matching = recipesWithDose(recipes, dose);
  const longestSeconds = Math.max(...recipes.map(recipe => parseTime(recipe.time)));
  queryAll('[data-dose]').forEach(chip => chip.setAttribute('aria-pressed', String(chip.dataset.dose === String(dose ?? ''))));
  requireElement('#recipe-list').innerHTML = matching.map(recipe => recipeRow(recipe, longestSeconds)).join('');
  wireOpenButtons('#recipe-list');
}

/** @param {string | undefined} chosen */
function chooseDose(chosen) {
  const dose = chosen ? Number(chosen) : null;
  showRecipes(dose);
  const shown = recipesWithDose(appState.recipes, dose).length;
  requireElement('#recipe-count').textContent = `${shown} ${shown === 1 ? 'recipe' : 'recipes'}`;
  showNotice(saveDose(dose) ? '' : 'Could not save the filter.');
}

export function showHomeSettingsFromOtherTab() {
  if (appState.page !== 'home') return;
  const focusedId = document.activeElement?.id ?? '';
  const hero = heroRecipe();
  showHero(hero);
  document.getElementById(focusedId)?.focus({ preventScroll: true });
  refreshCountBrews(hero.recipe);
}

export function renderHome() {
  const doses = coffeeDoses(appState.recipes);
  const chips = doses.map(dose => `<button class="chip" type="button" data-dose="${dose}" aria-pressed="false">${dose} g</button>`);
  const hero = heroRecipe();
  shell([
    `<section class="home-hero"><h1>${wordmark}</h1><div class="usual" id="usual"></div></section>`,
    `<section class="home-recipes"><h2 class="visually-hidden">Recipes</h2>`,
    `<div class="chips" role="group" aria-label="Coffee dose">`,
    `<button class="chip" type="button" data-dose="" aria-pressed="false">All</button>${chips.join('')}</div>`,
    `<p class="visually-hidden" id="recipe-count" role="status"></p>`,
    `<div id="recipe-list"></div>`,
    `<footer class="home-footer">${countBrewsMarkup()}<p id="offline-line">${offlineLine()}</p></footer></section>`,
    noticeMarkup(),
  ].join(''), 'home');
  showHero(hero);
  showRecipes(savedDose(doses));
  queryAll('[data-dose]').forEach(chip => chip.addEventListener('click', () => chooseDose(chip.dataset.dose)));
  wireCountBrews(() => heroRecipe().recipe);
}
