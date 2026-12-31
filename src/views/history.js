import { appState } from '../app-state.js';
import { isBrewComplete } from '../brew-timer.js';
import { RECIPE_SCREENS, historyMode, readScreenEntry, screenEntry } from '../screen-history.js';
import { routes } from './routes.js';

const SCROLL_SAVE_INTERVAL_MS = 250;

/** @param {string} screen */
export function recordScreen(screen) {
  const { entry, url } = screenEntry(screen, appState.currentRecipe.id);
  const entryScreen = readScreenEntry(window.history.state).screen;
  const mode = historyMode({ screen, shownScreen: appState.page, entryScreen, restoring: appState.restoringHistory });
  if (mode === 'push') {
    window.history.replaceState({ ...window.history.state, scrollY: window.scrollY }, '');
    window.history.pushState({ ...entry, openedFrom: appState.page }, '', url);
    return;
  }
  const { openedFrom, scrollY } = window.history.state ?? {};
  window.history.replaceState(appState.restoringHistory ? { ...entry, openedFrom, scrollY } : { ...entry, openedFrom }, '', url);
}

export function goHome() {
  if (window.history.state?.openedFrom === 'home') window.history.back();
  else routes().home();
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
  if (screen === 'brew' && sameRecipe) return routes().resumeBrew();
  if (screen === 'summary' && sameRecipe && isBrewComplete(appState.brew, appState.currentRecipe)) return routes().summary();
  if (RECIPE_SCREENS.has(screen) && known) return sameRecipe ? routes().detail() : routes().selectRecipe(recipeId);
  routes().home();
}

/** @param {PopStateEvent} event */
function onPopState(event) {
  if (appState.page === 'brew') routes().leaveBrew();
  appState.restoringHistory = true;
  try {
    showEntry(readScreenEntry(event.state));
  } finally {
    appState.restoringHistory = false;
  }
  window.scrollTo(0, Number(event.state?.scrollY) || 0);
}

function saveScrollPosition() {
  window.history.replaceState({ ...window.history.state, scrollY: window.scrollY }, '');
}

/** @param {Event} event */
function onScroll(event) {
  if (event.timeStamp - appState.scrollSavedAt < SCROLL_SAVE_INTERVAL_MS) return;
  appState.scrollSavedAt = event.timeStamp;
  saveScrollPosition();
}

export function installBackNavigation() {
  window.history.scrollRestoration = 'manual';
  window.addEventListener('popstate', onPopState);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('scrollend', saveScrollPosition);
}
