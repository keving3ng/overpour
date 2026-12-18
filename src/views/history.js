import { appState, setNotice } from '../app-state.js';
import { historyMode, readScreenEntry, screenEntry } from '../screen-history.js';
import { routes } from './routes.js';

/**
 * @param {string} screen
 * @param {{ recipeId?: string | null }} [route]
 */
export function recordScreen(screen, route = {}) {
  const { entry, url } = screenEntry(screen, route.recipeId === undefined ? appState.currentRecipe.id : route.recipeId);
  const entryScreen = readScreenEntry(window.history.state).screen;
  const mode = historyMode({ screen, shownScreen: appState.page, entryScreen, restoring: appState.restoringHistory });
  if (mode === 'push') window.history.pushState(entry, '', url);
  else window.history.replaceState(entry, '', url);
}

/** @returns {boolean} */
export function brewHasOwnEntry() {
  return readScreenEntry(window.history.state).screen === 'brew';
}

/** @param {import('../screen-history.js').ScreenEntry} entry */
function showEntry(entry) {
  const { screen, recipeId } = entry;
  const known = recipeId !== null && appState.recipes.some(recipe => recipe.id === recipeId);
  const sameRecipe = recipeId === appState.currentRecipe.id;
  if (screen === 'library') return routes().library();
  if (screen === 'editor') return routes().editor(recipeId);
  if (screen === 'brew' && sameRecipe) return routes().resumeBrew();
  if ((screen === 'detail' || screen === 'brew') && known) return sameRecipe ? routes().detail() : routes().selectRecipe(recipeId);
  if (screen === 'detail' || screen === 'brew') return routes().library();
  routes().home();
}

/** @param {PopStateEvent} event */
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
