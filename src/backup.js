import { appState, rebuildRecipes } from './app-state.js';
import { parseStoredFilters } from './recipe-filter.js';
import { isValidStoredRecipe } from './recipe-validation.js';
import { builtInRecipes, DEFAULT_RECIPE_ID } from './recipes.js';
import { loadRecipes, loadSetAsideRecipes, readStoredData, withSetAside, writeStoredData } from './storage.js';

export const BACKUP_FORMAT = 'overpour-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 2_000_000;
const ISO_DATE_LENGTH = 10;

/** @typedef {import('./types.js').Recipe} Recipe */
/** @typedef {import('./recipe-filter.js').LibraryFilters} LibraryFilters */
/**
 * @typedef {object} BackupSettings
 * @property {string} defaultRecipeId
 * @property {boolean} soundCues
 * @property {LibraryFilters} libraryFilters
 */
/**
 * @typedef {object} Backup
 * @property {typeof BACKUP_FORMAT} format
 * @property {number} version
 * @property {string} exportedAt
 * @property {Recipe[]} recipes
 * @property {unknown[]} setAside
 * @property {BackupSettings} settings
 */
/**
 * @template T
 * @typedef {{ ok: true, value: T } | { ok: false, message: string }} Result
 */

const BUILT_IN_IDS = new Set(builtInRecipes.map(recipe => recipe.id));

/** @param {unknown} value @returns {value is Record<string, unknown>} */
function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** @param {Recipe} recipe @returns {Recipe} */
function storedForm(recipe) {
  const stored = { ...recipe };
  delete stored.builtIn;
  return stored;
}

/**
 * @param {Date} now
 * @returns {Result<Backup>}
 */
export function createBackup(now) {
  const stored = readStoredData();
  if (!stored.ok) return stored;
  const { recipes, preferredId, soundEnabled, libraryFilters, setAside } = stored.value;
  const storedRecipes = Array.isArray(recipes) ? recipes : [];
  return {
    ok: true,
    value: {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: now.toISOString(),
      recipes: storedRecipes.filter(isValidStoredRecipe).map(storedForm),
      setAside: withSetAside(setAside, storedRecipes.filter(recipe => !isValidStoredRecipe(recipe))),
      settings: {
        defaultRecipeId: typeof preferredId === 'string' ? preferredId : DEFAULT_RECIPE_ID,
        soundCues: soundEnabled === true,
        libraryFilters: parseStoredFilters(libraryFilters),
      },
    },
  };
}

/** @param {Date} now @returns {string} */
export function backupFileName(now) {
  return `overpour-backup-${now.toISOString().slice(0, ISO_DATE_LENGTH)}.json`;
}

/** @param {unknown} settings @returns {settings is BackupSettings} */
function isValidSettings(settings) {
  return isRecord(settings) && typeof settings.defaultRecipeId === 'string' && typeof settings.soundCues === 'boolean' &&
    isRecord(settings.libraryFilters);
}

/** @param {unknown[]} recipes @returns {string} */
function recipeProblem(recipes) {
  const badIndex = recipes.findIndex(recipe => !isValidStoredRecipe(recipe));
  if (badIndex >= 0) return `recipe ${badIndex + 1} is incomplete or damaged`;
  const ids = recipes.map(recipe => String(/** @type {Record<string, unknown>} */ (recipe).id));
  if (ids.some(id => BUILT_IN_IDS.has(id))) return 'it lists a built-in recipe as your own';
  if (new Set(ids).size !== ids.length) return 'two recipes share one id';
  return '';
}

/**
 * @param {string} text
 * @returns {Result<Backup>}
 */
export function parseBackup(text) {
  const reject = (/** @type {string} */ reason) => ({ ok: /** @type {const} */ (false), message: `This file cannot be imported: ${reason}.` });
  if (text.length > MAX_BACKUP_BYTES) return reject('it is too large to be an Overpour backup');
  /** @type {unknown} */
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    console.warn('Backup is not JSON', error);
    return reject('it is not an Overpour backup');
  }
  if (!isRecord(data) || data.format !== BACKUP_FORMAT) return reject('it is not an Overpour backup');
  if (typeof data.version !== 'number' || !Number.isInteger(data.version) || data.version < 1) return reject('its version is missing');
  if (data.version > BACKUP_VERSION) return reject('it was made by a newer version of Overpour');
  if (!Array.isArray(data.recipes)) return reject('it has no recipe list');
  const problem = recipeProblem(data.recipes);
  if (problem) return reject(problem);
  if (!isValidSettings(data.settings)) return reject('its settings are missing or damaged');
  const { settings } = data;
  return {
    ok: true,
    value: {
      format: BACKUP_FORMAT,
      version: data.version,
      exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : '',
      recipes: /** @type {Recipe[]} */ (data.recipes).map(storedForm),
      setAside: Array.isArray(data.setAside) ? data.setAside : [],
      settings: { ...settings, libraryFilters: parseStoredFilters(settings.libraryFilters) },
    },
  };
}

/**
 * @param {Backup} backup
 * @returns {Result<{ imported: number }>}
 */
export function restoreBackup(backup) {
  const stored = loadRecipes(isValidStoredRecipe);
  if (!stored.ok) return stored;
  const importedIds = new Set(backup.recipes.map(recipe => recipe.id));
  const kept = stored.value.filter(recipe => !importedIds.has(recipe.id)).map(storedForm);
  const recipes = [...kept, ...backup.recipes];
  const storedSetAside = loadSetAsideRecipes();
  if (!storedSetAside.ok) return storedSetAside;
  const setAside = withSetAside(storedSetAside.value, backup.setAside);
  const { defaultRecipeId, soundCues, libraryFilters } = backup.settings;
  const written = writeStoredData({ recipes, preferredId: defaultRecipeId, soundEnabled: soundCues, libraryFilters, setAside });
  if (!written.ok) return written;
  appState.customRecipes = recipes;
  appState.lastStoredRecipes = recipes;
  appState.setAsideRecipes = setAside.length;
  rebuildRecipes();
  return { ok: true, value: { imported: backup.recipes.length } };
}
