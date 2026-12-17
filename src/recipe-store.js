// Loads and saves the user's recipes and default recipe through src/storage.js, reporting failures to the log and, where it helps, the user.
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

// "Make a copy" (removed in POUR-69) saved a built-in recipe under its name followed by " copy".
const COPY_NAMES = new Set(builtInRecipes.map(recipe => `${recipe.name} copy`));

/**
 * POUR-70: deletes, once per device, the recipe copies saved from built-in recipes before POUR-69.
 * The flag is set only after the deletion is saved, so a failed save is retried on the next start.
 */
function removeSavedCopies() {
  const done = loadCopiesRemoved();
  if (!done.ok || done.value) return;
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

/** Startup: drops the brew that older versions saved, then loads saved recipes. */
export function loadSavedRecipes() {
  // If storage is unavailable, loadRecipes below fails too and tells the user.
  removeLegacyBrew();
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

/** @returns {boolean} Whether the custom recipes were saved; on success `recipes` is rebuilt. */
export function persistRecipes() {
  const result = saveRecipes(appState.customRecipes);
  if (!result.ok) {
    logStorageFailure(result);
    return false;
  }
  rebuildRecipes();
  return true;
}

/** @returns {string} The saved default recipe id, or the built-in default when it cannot be read. */
export function preferredRecipeId() {
  const result = loadPreferredId(DEFAULT_RECIPE_ID);
  if (result.ok) return result.value;
  logStorageFailure(result);
  if (!appState.notice) setNotice('Could not read your default recipe on this device.');
  return DEFAULT_RECIPE_ID;
}

/** @param {string} id @returns {boolean} Whether the default recipe was saved. */
export function savePreferredRecipeId(id) {
  const result = savePreferredId(id);
  if (!result.ok) logStorageFailure(result);
  return result.ok;
}
