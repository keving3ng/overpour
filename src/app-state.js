import { createBrewClock, createBrewIntervals, createBrewState } from './brew-timer.js';
import { itemAt } from './item-at.js';
import { builtInRecipes } from './recipes.js';

/** @typedef {import('./types.js').BrewState} BrewState */
/** @typedef {import('./types.js').Recipe} Recipe */
/** @typedef {import('./brew-timer.js').BrewIntervals} BrewIntervals */
/** @typedef {import('./brew-timer.js').BrewClock} BrewClock */
/** @typedef {import('./offline-status.js').OfflineStatus} OfflineStatus */

/**
 * @typedef {object} AppState
 * @property {Recipe[]} recipes
 * @property {Recipe} currentRecipe
 * @property {string} notice
 * @property {string} page
 * @property {BrewState} brew
 * @property {BrewIntervals} intervals
 * @property {BrewClock} brewClock
 * @property {boolean} restoringHistory
 * @property {number} scrollSavedAt
 * @property {OfflineStatus} offlineStatus
 * @property {number} beepRequests
 */

/** @type {AppState} */
export const appState = {
  recipes: [...builtInRecipes],
  currentRecipe: itemAt(builtInRecipes, 0),
  notice: '',
  page: '',
  brew: createBrewState(),
  intervals: createBrewIntervals(),
  brewClock: createBrewClock(),
  restoringHistory: false,
  scrollSavedAt: 0,
  offlineStatus: 'checking',
  beepRequests: 0,
};

/** @param {string} message */
export function setNotice(message) {
  appState.notice = message;
}
