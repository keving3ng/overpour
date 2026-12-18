import { parseStoredFilters } from './recipe-filter.js';
import {
  loadCountBrews, loadInstallHintShown, loadLibraryFilters, loadSoundEnabled, saveInstallHintShown, saveCountBrews, saveLibraryFilters, saveSoundEnabled,
} from './storage.js';

/** @typedef {import('./recipe-filter.js').LibraryFilters} LibraryFilters */

/** @returns {boolean} */
export function soundCuesEnabled() {
  const result = loadSoundEnabled();
  if (result.ok) return result.value;
  console.warn(result.message);
  return false;
}

/** @param {boolean} enabled @returns {boolean} */
export function saveSoundCues(enabled) {
  const result = saveSoundEnabled(enabled);
  if (!result.ok) console.warn(result.message);
  return result.ok;
}

/** @returns {LibraryFilters} */
export function savedLibraryFilters() {
  const result = loadLibraryFilters();
  if (result.ok) return parseStoredFilters(result.value);
  console.warn(result.message);
  return { water: null, coffee: null };
}

/** @param {LibraryFilters} filters @returns {boolean} */
export function saveLibraryFilterChoice(filters) {
  const result = saveLibraryFilters(filters);
  if (!result.ok) console.warn(result.message);
  return result.ok;
}

/** @returns {boolean} */
export function installHintShown() {
  const result = loadInstallHintShown();
  if (result.ok) return result.value;
  console.warn(result.message);
  return true;
}

/** @returns {boolean} */
export function markInstallHintShown() {
  const result = saveInstallHintShown();
  if (!result.ok) console.warn(result.message);
  return result.ok;
}

/** @returns {boolean} */
export function brewCountingEnabled() {
  const result = loadCountBrews();
  if (result.ok) return result.value;
  console.warn(result.message);
  return false;
}

/** @param {boolean} enabled @returns {boolean} */
export function saveBrewCounting(enabled) {
  const result = saveCountBrews(enabled);
  if (!result.ok) console.warn(result.message);
  return result.ok;
}
