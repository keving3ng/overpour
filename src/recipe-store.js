import { appState, setNotice } from './app-state.js';
import { loadPreferredId, loadSavedRecipes, removeLegacyBrew, savePreferredId } from './storage.js';
import { DEFAULT_RECIPE_ID } from './recipes.js';

/** @param {{ ok: false, message: string }} failure */
function logStorageFailure(failure) {
  console.warn(failure.message);
}

export function forgetLegacyBrew() {
  const removed = removeLegacyBrew();
  if (!removed.ok) logStorageFailure(removed);
}

/** @returns {unknown[]} */
export function savedRecipes() {
  const saved = loadSavedRecipes();
  if (saved.ok) return saved.value;
  logStorageFailure(saved);
  return [];
}

/** @returns {string} */
export function preferredRecipeId() {
  const result = loadPreferredId(DEFAULT_RECIPE_ID);
  if (result.ok) return appState.recipes.some(recipe => recipe.id === result.value) ? result.value : DEFAULT_RECIPE_ID;
  logStorageFailure(result);
  if (!appState.notice) setNotice('Could not read your default recipe on this device.');
  return DEFAULT_RECIPE_ID;
}

/** @param {string} id @returns {boolean} */
export function savePreferredRecipeId(id) {
  const result = savePreferredId(id);
  if (!result.ok) logStorageFailure(result);
  return result.ok;
}
