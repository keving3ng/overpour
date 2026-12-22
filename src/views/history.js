import { appState, setNotice } from '../app-state.js';
import { RECIPE_SCREENS, historyMode, readScreenEntry, screenEntry } from '../screen-history.js';
import { routes } from './routes.js';
import { mayLeaveEditor } from './unsaved-changes.js';

/** @type {import('../screen-history.js').ScreenEntry | null} */
let editorEntry = null;

/**
 * @param {string} screen
 * @param {{ recipeId?: string | null }} [route]
 */
export function recordScreen(screen, route = {}) {
  const { entry, url } = screenEntry(screen, route.recipeId === undefined ? appState.currentRecipe.id : route.recipeId);
  if (screen === 'editor') editorEntry = entry;
  const entryScreen = readScreenEntry(window.history.state).screen;
  const mode = historyMode({ screen, shownScreen: appState.page, entryScreen, restoring: appState.restoringHistory });
  if (mode === 'push') {
    window.history.replaceState({ ...window.history.state, scrollY: window.scrollY }, '');
    window.history.pushState(entry, '', url);
  }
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
  if (RECIPE_SCREENS.has(screen) && known) return sameRecipe ? routes().detail() : routes().selectRecipe(recipeId);
  if (RECIPE_SCREENS.has(screen)) return routes().library();
  routes().home();
}

/** @param {PopStateEvent} event */
function onPopState(event) {
  if (appState.page === 'editor' && !mayLeaveEditor()) {
    window.history.pushState(editorEntry, '', '/');
    return;
  }
  if (appState.page === 'brew') routes().leaveBrew();
  setNotice('');
  appState.restoringHistory = true;
  try {
    showEntry(readScreenEntry(event.state));
  } finally {
    appState.restoringHistory = false;
  }
  window.scrollTo(0, Number(event.state?.scrollY) || 0);
}

export function installBackNavigation() {
  window.history.scrollRestoration = 'manual';
  window.addEventListener('popstate', onPopState);
}
