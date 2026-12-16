// Browser Back and Forward between screens (POUR-57). shell() records each screen; popstate shows the screen of the entry Back or Forward lands on.
import { appState, setNotice } from '../app-state.js';
import { historyMode, readScreenEntry, screenEntry } from '../screen-history.js';
import { routes } from './routes.js';

/**
 * Adds or rewrites the history entry for the screen about to show. Call before `appState.page` changes.
 * @param {string} screen
 * @param {{ recipeId?: string | null, duplicate?: boolean }} [route] Defaults to the current recipe.
 */
export function recordScreen(screen, route = {}) {
  const { entry, url } = screenEntry(screen, route.recipeId === undefined ? appState.currentRecipe.id : route.recipeId, route.duplicate);
  const entryScreen = readScreenEntry(window.history.state).screen;
  const mode = historyMode({ screen, shownScreen: appState.page, entryScreen, restoring: appState.restoringHistory });
  if (mode === 'push') window.history.pushState(entry, '', url);
  else window.history.replaceState(entry, '', url);
}

/** Whether the current entry is the brew screen's own, so going back from it lands on its recipe. @returns {boolean} */
export function brewHasOwnEntry() {
  return readScreenEntry(window.history.state).screen === 'brew';
}

/** @param {import('../screen-history.js').ScreenEntry} entry */
function showEntry(entry) {
  const { screen, recipeId } = entry;
  const known = recipeId !== null && appState.recipes.some(recipe => recipe.id === recipeId);
  const sameRecipe = recipeId === appState.currentRecipe.id;
  if (screen === 'library') return routes().library();
  if (screen === 'editor') return routes().editor(recipeId, entry.duplicate);
  if (screen === 'brew' && sameRecipe) return routes().resumeBrew();
  if ((screen === 'detail' || screen === 'brew') && known) return sameRecipe ? routes().detail() : routes().selectRecipe(recipeId);
  if (screen === 'detail' || screen === 'brew') return routes().library();
  routes().home();
}

/** Back from the brew screen does what its exit button does: the brew pauses and the recipe shows. @param {PopStateEvent} event */
function onPopState(event) {
  if (appState.page === 'brew') routes().leaveBrew();
  setNotice('');
  appState.restoringHistory = true;
  try {
    showEntry(readScreenEntry(event.state));
  } finally {
    appState.restoringHistory = false;
  }
}

export function installBackNavigation() {
  window.addEventListener('popstate', onPopState);
}
