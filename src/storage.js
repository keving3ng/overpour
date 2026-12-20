const RECIPES_KEY = 'overpour.recipes.v1';
const SET_ASIDE_KEY = 'overpour.recipes-set-aside.v1';
const PREFERRED_KEY = 'overpour.preferred.v1';
const SOUND_KEY = 'overpour.sound.v1';
const COUNT_BREWS_KEY = 'overpour.count-brews.v1';
const FILTERS_KEY = 'overpour.filters.v1';
const INSTALL_HINT_KEY = 'overpour.install-hint.v1';
const COPIES_REMOVED_KEY = 'overpour.copies-removed.v1';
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
 * @template T
 * @param {(value: unknown) => value is T} isValid
 * @returns {LoadResult<T[]>}
 */
export function loadRecipes(isValid) {
  const result = readJson(RECIPES_KEY);
  if (!result.ok) return result;
  if (result.value === undefined) return { ok: true, value: [] };
  const entries = Array.isArray(result.value) ? result.value : [result.value];
  const valid = entries.filter(isValid);
  if (valid.length === entries.length) return { ok: true, value: valid };
  const setAside = loadSetAsideRecipes();
  if (!setAside.ok) return setAside;
  const moved = writeJson(SET_ASIDE_KEY, withSetAside(setAside.value, entries.filter(entry => !isValid(entry))));
  if (!moved.ok) return moved;
  const saved = writeJson(RECIPES_KEY, valid);
  if (!saved.ok) return saved;
  return { ok: true, value: valid };
}

/** @returns {LoadResult<unknown[]>} */
export function loadSetAsideRecipes() {
  const result = readJson(SET_ASIDE_KEY);
  if (!result.ok) return result;
  return { ok: true, value: Array.isArray(result.value) ? result.value : [] };
}

/**
 * @param {unknown} existing
 * @param {unknown[]} entries
 * @returns {unknown[]}
 */
export function withSetAside(existing, entries) {
  const kept = Array.isArray(existing) ? existing : [];
  const seen = new Set(kept.map(entry => JSON.stringify(entry)));
  const added = entries.filter(entry => {
    const text = JSON.stringify(entry);
    if (seen.has(text)) return false;
    seen.add(text);
    return true;
  });
  return [...kept, ...added];
}

/** @param {string | null} key @returns {boolean} */
export function mayChangeRecipes(key) {
  return key === null || key === RECIPES_KEY;
}

/**
 * @param {unknown[]} recipes
 * @returns {SaveResult}
 */
export function saveRecipes(recipes) {
  return writeJson(RECIPES_KEY, recipes);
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

/** @returns {LoadResult<boolean>} */
export function loadInstallHintShown() {
  const result = readJson(INSTALL_HINT_KEY);
  if (!result.ok) return result;
  return { ok: true, value: result.value === true };
}

/** @returns {SaveResult} */
export function saveInstallHintShown() {
  return writeJson(INSTALL_HINT_KEY, true);
}

/** @returns {LoadResult<boolean>} */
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
 * @typedef {object} StoredData
 * @property {unknown} recipes
 * @property {unknown} preferredId
 * @property {unknown} soundEnabled
 * @property {unknown} libraryFilters
 * @property {unknown} setAside
 */

/** @type {Record<keyof StoredData, string>} */
const BACKUP_KEYS = {
  recipes: RECIPES_KEY, preferredId: PREFERRED_KEY, soundEnabled: SOUND_KEY, libraryFilters: FILTERS_KEY, setAside: SET_ASIDE_KEY,
};

/** @returns {LoadResult<StoredData>} */
export function readStoredData() {
  /** @type {StoredData} */
  const data = { recipes: undefined, preferredId: undefined, soundEnabled: undefined, libraryFilters: undefined, setAside: undefined };
  for (const field of /** @type {Array<keyof StoredData>} */ (Object.keys(BACKUP_KEYS))) {
    const result = readJson(BACKUP_KEYS[field]);
    if (!result.ok) return result;
    data[field] = result.value;
  }
  return { ok: true, value: data };
}

/**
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
