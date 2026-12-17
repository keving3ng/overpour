// The only module that touches localStorage. Every function returns a result the caller must check,
// so a storage failure always reaches the user (via setNotice or a form error) instead of vanishing.

const RECIPES_KEY = 'overpour.recipes.v1';
const PREFERRED_KEY = 'overpour.preferred.v1';
const SOUND_KEY = 'overpour.sound.v1';
const COUNT_BREWS_KEY = 'overpour.count-brews.v1';
const FILTERS_KEY = 'overpour.filters.v1';
const INSTALL_HINT_KEY = 'overpour.install-hint.v1';
const COPIES_REMOVED_KEY = 'overpour.copies-removed.v1';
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

/**
 * Whether finished brews are added to the anonymous counter (POUR-47); on unless the user switched it off.
 * @returns {{ ok: true, value: boolean } | { ok: false, message: string }}
 */
export function loadCountBrews() {
  const result = readJson(COUNT_BREWS_KEY);
  if (!result.ok) return result;
  return { ok: true, value: result.value !== false };
}

/** @param {boolean} enabled */
export function saveCountBrews(enabled) {
  return writeJson(COUNT_BREWS_KEY, enabled);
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

/** @returns {LoadResult<boolean>} Whether the Add to Home Screen hint has already been shown on this device (POUR-45). */
export function loadInstallHintShown() {
  const result = readJson(INSTALL_HINT_KEY);
  if (!result.ok) return result;
  return { ok: true, value: result.value === true };
}

/** @returns {SaveResult} */
export function saveInstallHintShown() {
  return writeJson(INSTALL_HINT_KEY, true);
}

/** @returns {LoadResult<boolean>} Whether the saved copies of built-in recipes have already been removed on this device (POUR-70). */
export function loadCopiesRemoved() {
  const result = readJson(COPIES_REMOVED_KEY);
  if (!result.ok) return result;
  return { ok: true, value: result.value === true };
}

/** @returns {SaveResult} */
export function saveCopiesRemoved() {
  return writeJson(COPIES_REMOVED_KEY, true);
}

/**
 * Everything a backup file carries, as stored (unvalidated). POUR-45.
 * @typedef {object} StoredData
 * @property {unknown} recipes
 * @property {unknown} preferredId
 * @property {unknown} soundEnabled
 * @property {unknown} libraryFilters
 */

/** @type {Record<keyof StoredData, string>} */
const BACKUP_KEYS = { recipes: RECIPES_KEY, preferredId: PREFERRED_KEY, soundEnabled: SOUND_KEY, libraryFilters: FILTERS_KEY };

/** Reads every value a backup carries, for the caller to validate. @returns {LoadResult<StoredData>} */
export function readStoredData() {
  /** @type {StoredData} */
  const data = { recipes: undefined, preferredId: undefined, soundEnabled: undefined, libraryFilters: undefined };
  for (const field of /** @type {Array<keyof StoredData>} */ (Object.keys(BACKUP_KEYS))) {
    const result = readJson(BACKUP_KEYS[field]);
    if (!result.ok) return result;
    data[field] = result.value;
  }
  return { ok: true, value: data };
}

/**
 * Writes every value of a restored backup. When any write fails, the values written so far are put back,
 * so a failed import never leaves a mix of old and new data.
 * @param {StoredData} data
 * @returns {SaveResult}
 */
export function writeStoredData(data) {
  /** @type {Array<[string, string | null]>} */
  const previous = [];
  try {
    for (const field of /** @type {Array<keyof StoredData>} */ (Object.keys(BACKUP_KEYS))) {
      const key = BACKUP_KEYS[field];
      previous.push([key, localStorage.getItem(key)]);
      localStorage.setItem(key, JSON.stringify(data[field]));
    }
    return { ok: true };
  } catch (error) {
    const rollback = restoreRawValues(previous);
    const suffix = rollback.ok ? '' : `; ${rollback.message}`;
    return { ok: false, message: `Could not write the imported data: ${describeError(error)}${suffix}` };
  }
}

/** @param {Array<[string, string | null]>} values @returns {SaveResult} */
function restoreRawValues(values) {
  try {
    values.forEach(([key, raw]) => raw === null ? localStorage.removeItem(key) : localStorage.setItem(key, raw));
    return { ok: true };
  } catch (error) {
    return { ok: false, message: `Could not put back the previous data: ${describeError(error)}` };
  }
}
