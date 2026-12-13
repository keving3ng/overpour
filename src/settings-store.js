// Loads and saves the user's settings through src/storage.js. A failure is logged and the setting falls back to its default.
import { parseStoredFilters } from './recipe-filter.js';
import {
  loadCountBrews, loadInstallHintShown, loadLibraryFilters, loadSoundEnabled, saveInstallHintShown, saveCountBrews, saveLibraryFilters, saveSoundEnabled,
} from './storage.js';

/** @typedef {import('./recipe-filter.js').LibraryFilters} LibraryFilters */

/** @returns {boolean} Whether sound cues are on. Off by default and when the setting cannot be read. */
export function soundCuesEnabled() {
  const result = loadSoundEnabled();
  if (result.ok) return result.value;
  console.warn(result.message);
  return false;
}

/** @param {boolean} enabled @returns {boolean} Whether the setting was saved. */
export function saveSoundCues(enabled) {
  const result = saveSoundEnabled(enabled);
  if (!result.ok) console.warn(result.message);
  return result.ok;
}

/** @returns {LibraryFilters} The library filters last chosen on this device; "any" for both when none are saved or they cannot be read. */
export function savedLibraryFilters() {
  const result = loadLibraryFilters();
  if (result.ok) return parseStoredFilters(result.value);
  console.warn(result.message);
  return { water: null, coffee: null };
}

/** @param {LibraryFilters} filters @returns {boolean} Whether the filters were saved. */
export function saveLibraryFilterChoice(filters) {
  const result = saveLibraryFilters(filters);
  if (!result.ok) console.warn(result.message);
  return result.ok;
}

/** @returns {boolean} Whether the Add to Home Screen hint was shown before. Unreadable storage counts as shown, so the hint never nags. */
export function installHintShown() {
  const result = loadInstallHintShown();
  if (result.ok) return result.value;
  console.warn(result.message);
  return true;
}

/** Records that the Add to Home Screen hint has been shown. @returns {boolean} Whether that was saved. */
export function markInstallHintShown() {
  const result = saveInstallHintShown();
  if (!result.ok) console.warn(result.message);
  return result.ok;
}

/** @returns {boolean} Whether finished brews are counted anonymously. On by default; off when the setting cannot be read, so nothing is sent by mistake. */
export function brewCountingEnabled() {
  const result = loadCountBrews();
  if (result.ok) return result.value;
  console.warn(result.message);
  return false;
}

/** @param {boolean} enabled @returns {boolean} Whether the setting was saved. */
export function saveBrewCounting(enabled) {
  const result = saveCountBrews(enabled);
  if (!result.ok) console.warn(result.message);
  return result.ok;
}
