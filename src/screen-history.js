import { recipePath } from './recipe-links.js';

/**
 * @typedef {object} ScreenEntry
 * @property {string} screen
 * @property {string | null} recipeId
 */

export const RECIPE_SCREENS = new Set(['detail', 'brew', 'summary']);

/**
 * @param {string} screen
 * @param {string | null} recipeId
 * @returns {{ entry: ScreenEntry, url: string }}
 */
export function screenEntry(screen, recipeId) {
  const id = RECIPE_SCREENS.has(screen) ? recipeId : null;
  const url = id ? recipePath(id) : '/';
  return { entry: { screen, recipeId: id }, url };
}

/**
 * @param {{ screen: string, shownScreen: string, entryScreen: string, restoring: boolean }} change
 * @returns {'push' | 'replace'}
 */
export function historyMode({ screen, shownScreen, entryScreen, restoring }) {
  if (restoring || shownScreen === '' || screen === shownScreen) return 'replace';
  if (screen === 'summary' || entryScreen === 'summary') return 'replace';
  return 'push';
}

/**
 * @param {unknown} state
 * @returns {ScreenEntry}
 */
export function readScreenEntry(state) {
  const value = /** @type {Partial<ScreenEntry> | null} */ (state && typeof state === 'object' ? state : null);
  return {
    screen: typeof value?.screen === 'string' ? value.screen : 'home',
    recipeId: typeof value?.recipeId === 'string' ? value.recipeId : null,
  };
}
