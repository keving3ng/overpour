// POUR-45: export and import of the user's recipes and settings as one versioned JSON file, read and written through src/storage.js.
// The file shape is meant to double as a future sync blob: a format tag, a schema version, and the data with no device-only state.
import { appState, rebuildRecipes } from './app-state.js';
import { parseStoredFilters } from './recipe-filter.js';
import { isValidStoredRecipe } from './recipe-validation.js';
import { builtInRecipes, DEFAULT_RECIPE_ID } from './recipes.js';
import { readStoredData, writeStoredData } from './storage.js';

export const BACKUP_FORMAT = 'overpour-backup';
export const BACKUP_VERSION = 1;
/** Far above any real library; stops a wrong file (a photo, say) from being parsed. */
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
 * @property {string} exportedAt ISO 8601 time the file was made.
 * @property {Recipe[]} recipes The user's own recipes; built-in recipes are never included.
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

/** A stored recipe without the in-memory `builtIn` flag. @param {Recipe} recipe @returns {Recipe} */
function storedForm(recipe) {
  const stored = { ...recipe };
  delete stored.builtIn;
  return stored;
}

/**
 * Builds the backup of everything saved on this device.
 * @param {Date} now
 * @returns {Result<Backup>}
 */
export function createBackup(now) {
  const stored = readStoredData();
  if (!stored.ok) return stored;
  const { recipes, preferredId, soundEnabled, libraryFilters } = stored.value;
  return {
    ok: true,
    value: {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: now.toISOString(),
      recipes: Array.isArray(recipes) ? recipes.filter(isValidStoredRecipe).map(storedForm) : [],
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

/** @param {unknown[]} recipes @returns {string} Why the recipes cannot be imported, or '' when they can. */
function recipeProblem(recipes) {
  const badIndex = recipes.findIndex(recipe => !isValidStoredRecipe(recipe));
  if (badIndex >= 0) return `recipe ${badIndex + 1} is incomplete or damaged`;
  const ids = recipes.map(recipe => String(/** @type {Record<string, unknown>} */ (recipe).id));
  if (ids.some(id => BUILT_IN_IDS.has(id))) return 'it lists a built-in recipe as your own';
  if (new Set(ids).size !== ids.length) return 'two recipes share one id';
  return '';
}

/**
 * Reads a backup file's text. Rejects the whole file when anything in it is wrong, so an import never half-applies.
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
      settings: { ...settings, libraryFilters: parseStoredFilters(settings.libraryFilters) },
    },
  };
}

/**
 * Saves a parsed backup on this device. Its recipes replace saved ones with the same id and join the rest; its settings replace the current ones.
 * @param {Backup} backup
 * @returns {Result<{ imported: number }>}
 */
export function restoreBackup(backup) {
  const importedIds = new Set(backup.recipes.map(recipe => recipe.id));
  const kept = appState.customRecipes.filter(recipe => !importedIds.has(recipe.id)).map(storedForm);
  const recipes = [...kept, ...backup.recipes];
  const { defaultRecipeId, soundCues, libraryFilters } = backup.settings;
  const written = writeStoredData({ recipes, preferredId: defaultRecipeId, soundEnabled: soundCues, libraryFilters });
  if (!written.ok) return written;
  appState.customRecipes = recipes;
  rebuildRecipes();
  return { ok: true, value: { imported: backup.recipes.length } };
}
