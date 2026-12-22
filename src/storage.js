const RECIPES_KEY = 'overpour.recipes.v1';
const SET_ASIDE_KEY = 'overpour.recipes-set-aside.v1';
const PREFERRED_KEY = 'overpour.preferred.v1';
const SOUND_KEY = 'overpour.sound.v1';
const COUNT_BREWS_KEY = 'overpour.count-brews.v1';
const FILTERS_KEY = 'overpour.filters.v1';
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
 * @param {string} key
 * @returns {LoadResult<unknown[]>}
 */
function readList(key) {
  const result = readJson(key);
  if (!result.ok) return result;
  if (result.value === undefined) return { ok: true, value: [] };
  return { ok: true, value: Array.isArray(result.value) ? result.value : [result.value] };
}

/** @returns {LoadResult<unknown[]>} */
export function loadSavedRecipes() {
  const recipes = readList(RECIPES_KEY);
  if (!recipes.ok) return recipes;
  const setAside = readList(SET_ASIDE_KEY);
  if (!setAside.ok) return setAside;
  return { ok: true, value: [...recipes.value, ...setAside.value] };
}

/**
 * @param {string} fallbackId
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

/** @returns {LoadResult<boolean>} */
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

/** @returns {{ ok: true, value: boolean } | { ok: false, message: string }} */
export function loadCountBrews() {
  const result = readJson(COUNT_BREWS_KEY);
  if (!result.ok) return result;
  return { ok: true, value: result.value !== false };
}

/** @param {boolean} enabled */
export function saveCountBrews(enabled) {
  return writeJson(COUNT_BREWS_KEY, enabled);
}

/** @returns {LoadResult<unknown>} */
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

/** @returns {SaveResult} */
export function removeLegacyBrew() {
  try {
    localStorage.removeItem(LEGACY_BREW_KEY);
    return { ok: true };
  } catch (error) {
    return { ok: false, message: `Could not remove ${LEGACY_BREW_KEY}: ${describeError(error)}` };
  }
}
