// One browser history entry per screen (POUR-57), so Back and Android back move between screens instead of leaving the app.
// Entries name the screen and its recipe only; the brew itself stays in memory (POUR-17).
import { recipePath } from './recipe-links.js';

/**
 * What a history entry remembers: the screen and, for the recipe, brew and editor screens, which recipe.
 * @typedef {object} ScreenEntry
 * @property {string} screen
 * @property {string | null} recipeId
 * @property {boolean} duplicate The editor opened as a copy.
 */

/** Screens whose address is the recipe's own link, so a reload reopens the recipe. */
const RECIPE_SCREENS = new Set(['detail', 'brew']);
/** Screens that need to know their recipe; home and the library do not. */
const SCREENS_WITH_RECIPE = new Set([...RECIPE_SCREENS, 'editor']);

/**
 * The entry and address for a screen.
 * @param {string} screen
 * @param {string | null} recipeId
 * @param {boolean} [duplicate]
 * @returns {{ entry: ScreenEntry, url: string }}
 */
export function screenEntry(screen, recipeId, duplicate = false) {
  const id = SCREENS_WITH_RECIPE.has(screen) ? recipeId : null;
  const url = RECIPE_SCREENS.has(screen) && id ? recipePath(id) : '/';
  return { entry: { screen, recipeId: id, duplicate }, url };
}

/**
 * Whether showing `screen` adds a history entry or rewrites the current one.
 * The first screen, a re-render of the same screen and a screen shown for Back or Forward rewrite.
 * Leaving the editor rewrites too, so Back after saving goes to where the editor was opened from, not to the form again.
 * @param {{ screen: string, shownScreen: string, entryScreen: string, restoring: boolean }} change
 * @returns {'push' | 'replace'}
 */
export function historyMode({ screen, shownScreen, entryScreen, restoring }) {
  if (restoring || shownScreen === '' || screen === shownScreen || entryScreen === 'editor') return 'replace';
  return 'push';
}

/**
 * Reads an entry from `history.state`; anything else (an entry from before this version) counts as home.
 * @param {unknown} state
 * @returns {ScreenEntry}
 */
export function readScreenEntry(state) {
  const value = /** @type {Partial<ScreenEntry> | null} */ (state && typeof state === 'object' ? state : null);
  return {
    screen: typeof value?.screen === 'string' ? value.screen : 'home',
    recipeId: typeof value?.recipeId === 'string' ? value.recipeId : null,
    duplicate: value?.duplicate === true,
  };
}
