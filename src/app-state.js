// The app's mutable state in one object. Views and stores change it by assigning to its fields, so every mutation is visible at the call site.
import { createBrewIntervals, createBrewState } from './brew-timer.js';
import { itemAt } from './item-at.js';
import { builtInRecipes } from './recipes.js';

/** @typedef {import('./types.js').BrewState} BrewState */
/** @typedef {import('./types.js').Recipe} Recipe */
/** @typedef {import('./brew-timer.js').BrewIntervals} BrewIntervals */

/**
 * @typedef {object} AppState
 * @property {Recipe[]} customRecipes Recipes the user saved on this device.
 * @property {Recipe[]} recipes Built-in recipes followed by the custom ones; rebuilt by `rebuildRecipes`.
 * @property {Recipe} currentRecipe The recipe being viewed or brewed.
 * @property {string} notice One-line message shown on the current screen; empty for none.
 * @property {string} page Name of the screen on show, such as 'home' or 'brew'.
 * @property {BrewState} brew The brew in progress, replaced (never edited) by the pure functions in brew-timer.js.
 * @property {BrewIntervals} intervals The brew's countdown and tick intervals.
 * @property {StoragePersistence} storagePersistence What the browser answered to the persistent storage request (POUR-45).
 * @property {boolean} showInstallHint Whether the next recipe screen shows the one-time Add to Home Screen hint (POUR-45).
 * @property {boolean} restoringHistory True while Back or Forward shows a screen, so the screen rewrites its history entry instead of adding one (POUR-57).
 */
/** @typedef {'not-requested' | 'persistent' | 'best-effort' | 'unsupported'} StoragePersistence */

/** @type {AppState} */
export const appState = {
  customRecipes: [],
  recipes: [...builtInRecipes],
  currentRecipe: itemAt(builtInRecipes, 0),
  notice: '',
  page: '',
  brew: createBrewState(),
  intervals: createBrewIntervals(),
  storagePersistence: 'not-requested',
  showInstallHint: false,
  restoringHistory: false,
};

/** @param {string} message */
export function setNotice(message) {
  appState.notice = message;
}

/** Recomputes `recipes` after `customRecipes` changed. */
export function rebuildRecipes() {
  appState.recipes = [...builtInRecipes, ...appState.customRecipes.map(recipe => ({ ...recipe, builtIn: false }))];
}
