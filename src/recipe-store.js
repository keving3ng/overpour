import { appState, rebuildRecipes, setNotice } from './app-state.js';
import {
  loadCopiesRemoved, loadPreferredId, loadRecipes, removeLegacyBrew, saveCopiesRemoved, savePreferredId, saveRecipes,
} from './storage.js';
import { isValidStoredRecipe } from './recipe-validation.js';
import { builtInRecipes, DEFAULT_RECIPE_ID } from './recipes.js';

/** @param {{ ok: false, message: string }} failure */
function logStorageFailure(failure) {
  console.warn(failure.message);
}

const COPY_NAMES = new Set(builtInRecipes.map(recipe => `${recipe.name} copy`));

function removeSavedCopies() {
  const done = loadCopiesRemoved();
  if (!done.ok) return logStorageFailure(done);
  if (done.value) return;
  const removedIds = new Set(appState.customRecipes.filter(recipe => COPY_NAMES.has(recipe.name)).map(recipe => recipe.id));
  if (removedIds.size > 0) {
    const kept = appState.customRecipes.filter(recipe => !removedIds.has(recipe.id));
    const saved = saveRecipes(kept);
    if (!saved.ok) return logStorageFailure(saved);
    appState.customRecipes = kept;
    rebuildRecipes();
    const preferred = loadPreferredId(DEFAULT_RECIPE_ID);
    if (preferred.ok && removedIds.has(preferred.value)) savePreferredRecipeId(DEFAULT_RECIPE_ID);
  }
  const flagged = saveCopiesRemoved();
  if (!flagged.ok) logStorageFailure(flagged);
}

export function loadSavedRecipes() {
  const legacyRemoved = removeLegacyBrew();
  if (!legacyRemoved.ok) logStorageFailure(legacyRemoved);
  const saved = loadRecipes(isValidStoredRecipe);
  if (saved.ok) {
    appState.customRecipes = saved.value;
    rebuildRecipes();
    removeSavedCopies();
    return;
  }
  logStorageFailure(saved);
  setNotice('Could not read saved recipes on this device. Built-in recipes still work.');
}

/** @returns {boolean} */
export function persistRecipes() {
  const result = saveRecipes(appState.customRecipes);
  if (!result.ok) {
    logStorageFailure(result);
    return false;
  }
  rebuildRecipes();
  return true;
}

/** @returns {string} */
export function preferredRecipeId() {
  const result = loadPreferredId(DEFAULT_RECIPE_ID);
  if (result.ok) return result.value;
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
