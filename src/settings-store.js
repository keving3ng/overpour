import { parseStoredDose } from './recipe-filter.js';
import {
  loadCountBrews, loadFilters, loadSoundEnabled, saveCountBrews, saveFilters, saveSoundEnabled,
} from './storage.js';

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

/** @param {number[]} doses @returns {number | null} */
export function savedDose(doses) {
  const result = loadFilters();
  if (result.ok) return parseStoredDose(result.value, doses);
  console.warn(result.message);
  return null;
}

/** @param {number | null} coffee @returns {boolean} */
export function saveDose(coffee) {
  const result = saveFilters({ coffee });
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
