// The only module that touches localStorage. Every function returns a result the caller must check,
// so a storage failure always reaches the user (via setNotice or a form error) instead of vanishing.

const RECIPES_KEY = 'overpour.recipes.v1';
const PREFERRED_KEY = 'overpour.preferred.v1';
const SOUND_KEY = 'overpour.sound.v1';
const FILTERS_KEY = 'overpour.filters.v1';
// Older versions saved the brew in progress under this key. Brews are session-scoped now; it is only ever removed.
const LEGACY_BREW_KEY = 'overpour.brew.v1';

/**
 * @template T
 * @typedef {{ ok: true, value: T } | { ok: false, message: string }} LoadResult
 */
/** @typedef {{ ok: true } | { ok: false, message: string }} SaveResult */

/** @param {unknown} error @returns {string} */
function describeError(error) {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Reads a JSON value, or `undefined` when the key has never been written.
 * @param {string} key
 * @returns {LoadResult<unknown>}
 */
function readJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return { ok: true, value: raw === null || raw === '' ? undefined : JSON.parse(raw) };
  } catch (error) {
    return { ok: false, message: `Could not read ${key}: ${describeError(error)}` };
  }
}

/**
 * @param {string} key
 * @param {unknown} value
 * @returns {SaveResult}
 */
function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (error) {
    return { ok: false, message: `Could not write ${key}: ${describeError(error)}` };
  }
}

/**
 * Loads saved custom recipes, dropping entries that fail `isValid`. A missing key is an empty list.
 * @template T
 * @param {(value: unknown) => value is T} isValid
 * @returns {LoadResult<T[]>}
 */
export function loadRecipes(isValid) {
  const result = readJson(RECIPES_KEY);
  if (!result.ok) return result;
  return { ok: true, value: Array.isArray(result.value) ? result.value.filter(isValid) : [] };
}

/**
 * @param {unknown[]} recipes
 * @returns {SaveResult}
 */
export function saveRecipes(recipes) {
  return writeJson(RECIPES_KEY, recipes);
}

/**
 * @param {string} fallbackId Returned when nothing valid has been saved.
 * @returns {LoadResult<string>}
 */
export function loadPreferredId(fallbackId) {
  const result = readJson(PREFERRED_KEY);
  if (!result.ok) return result;
  return { ok: true, value: typeof result.value === 'string' ? result.value : fallbackId };
}

/**
 * @param {string} id
 * @returns {SaveResult}
 */
export function savePreferredId(id) {
  return writeJson(PREFERRED_KEY, id);
}

/** @returns {LoadResult<boolean>} Whether sound cues are on; off when nothing has been saved. */
export function loadSoundEnabled() {
  const result = readJson(SOUND_KEY);
  if (!result.ok) return result;
  return { ok: true, value: result.value === true };
}

/**
 * @param {boolean} enabled
 * @returns {SaveResult}
 */
export function saveSoundEnabled(enabled) {
  return writeJson(SOUND_KEY, enabled);
}

/** @returns {LoadResult<unknown>} The saved library filters as stored (undefined when none), for the caller to validate. */
export function loadLibraryFilters() {
  return readJson(FILTERS_KEY);
}

/**
 * @param {unknown} filters
 * @returns {SaveResult}
 */
export function saveLibraryFilters(filters) {
  return writeJson(FILTERS_KEY, filters);
}

/** One-time cleanup of the brew state that older versions persisted. @returns {SaveResult} */
export function removeLegacyBrew() {
  try {
    localStorage.removeItem(LEGACY_BREW_KEY);
    return { ok: true };
  } catch (error) {
    return { ok: false, message: `Could not remove ${LEGACY_BREW_KEY}: ${describeError(error)}` };
  }
}
