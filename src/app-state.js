import { createBrewIntervals, createBrewState } from './brew-timer.js';
import { itemAt } from './item-at.js';
import { builtInRecipes } from './recipes.js';

/** @typedef {import('./types.js').BrewState} BrewState */
/** @typedef {import('./types.js').Recipe} Recipe */
/** @typedef {import('./brew-timer.js').BrewIntervals} BrewIntervals */
/** @typedef {import('./offline-status.js').OfflineStatus} OfflineStatus */

/**
 * @typedef {object} AppState
 * @property {Recipe[]} customRecipes
 * @property {Recipe[]} lastStoredRecipes
 * @property {number} setAsideRecipes
 * @property {Recipe[]} recipes
 * @property {Recipe} currentRecipe
 * @property {string} notice
 * @property {string} page
 * @property {BrewState} brew
 * @property {BrewIntervals} intervals
 * @property {StoragePersistence} storagePersistence
 * @property {boolean} showInstallHint
 * @property {boolean} restoringHistory
 * @property {OfflineStatus} offlineStatus
 */
/** @typedef {'not-requested' | 'persistent' | 'best-effort' | 'unsupported'} StoragePersistence */

/** @type {AppState} */
export const appState = {
  customRecipes: [],
  lastStoredRecipes: [],
  setAsideRecipes: 0,
  recipes: [...builtInRecipes],
  currentRecipe: itemAt(builtInRecipes, 0),
  notice: '',
  page: '',
  brew: createBrewState(),
  intervals: createBrewIntervals(),
  storagePersistence: 'not-requested',
  showInstallHint: false,
  restoringHistory: false,
  offlineStatus: 'checking',
};

/** @param {string} message */
export function setNotice(message) {
  appState.notice = message;
}

export function rebuildRecipes() {
  appState.recipes = [...builtInRecipes, ...appState.customRecipes.map(recipe => ({ ...recipe, builtIn: false }))];
}
