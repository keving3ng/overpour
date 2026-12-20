import { appState, rebuildRecipes, setNotice } from './app-state.js';
import {
  loadCopiesRemoved, loadPreferredId, loadRecipes, loadSetAsideRecipes, removeLegacyBrew, saveCopiesRemoved, savePreferredId, saveRecipes,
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
    useStoredRecipes(kept);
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
    useStoredRecipes(saved.value);
    removeSavedCopies();
    return;
  }
  logStorageFailure(saved);
  setNotice('Could not read saved recipes on this device. Built-in recipes still work.');
}

/** @typedef {import('./types.js').Recipe} Recipe */

/** @param {Recipe[]} recipes */
function useStoredRecipes(recipes) {
  appState.customRecipes = recipes;
  appState.lastStoredRecipes = recipes;
  rebuildRecipes();
  countSetAsideRecipes();
}

function countSetAsideRecipes() {
  const setAside = loadSetAsideRecipes();
  if (setAside.ok) appState.setAsideRecipes = setAside.value.length;
  else logStorageFailure(setAside);
}

/** @param {Recipe} left @param {Recipe} right @returns {boolean} */
function sameRecipe(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

/**
 * @param {Recipe[]} base
 * @param {Recipe[]} local
 * @param {Recipe[]} stored
 * @returns {Recipe[]}
 */
function mergeRecipeChanges(base, local, stored) {
  const baseById = new Map(base.map(recipe => [recipe.id, recipe]));
  const localById = new Map(local.map(recipe => [recipe.id, recipe]));
  const deletedHere = new Set(base.filter(recipe => !localById.has(recipe.id)).map(recipe => recipe.id));
  const changedHere = local.filter(recipe => {
    const before = baseById.get(recipe.id);
    return !before || !sameRecipe(before, recipe);
  });
  const changedById = new Map(changedHere.map(recipe => [recipe.id, recipe]));
  const merged = stored.filter(recipe => !deletedHere.has(recipe.id)).map(recipe => changedById.get(recipe.id) ?? recipe);
  const mergedIds = new Set(merged.map(recipe => recipe.id));
  return [...merged, ...changedHere.filter(recipe => !mergedIds.has(recipe.id))];
}

/** @returns {boolean} */
export function persistRecipes() {
  const stored = loadRecipes(isValidStoredRecipe);
  if (!stored.ok) {
    logStorageFailure(stored);
    return false;
  }
  const merged = mergeRecipeChanges(appState.lastStoredRecipes, appState.customRecipes, stored.value);
  const result = saveRecipes(merged);
  if (!result.ok) {
    logStorageFailure(result);
    return false;
  }
  useStoredRecipes(merged);
  return true;
}

export function reloadSavedRecipes() {
  const saved = loadRecipes(isValidStoredRecipe);
  if (saved.ok) return useStoredRecipes(saved.value);
  logStorageFailure(saved);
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
