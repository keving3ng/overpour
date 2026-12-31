import { appState } from './app-state.js';
import { cancelStartCountdown, createBrewState } from './brew-timer.js';

export function stopBrewActivity() {
  appState.intervals.stopAll();
  appState.brew = cancelStartCountdown(appState.brew);
}

/** @param {import('./types.js').Recipe} recipe */
export function chooseRecipe(recipe) {
  if (recipe.id === appState.currentRecipe.id) return;
  appState.intervals.stopAll();
  appState.brew = createBrewState();
  appState.currentRecipe = recipe;
}
