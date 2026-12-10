// Loads and saves the user's settings through src/storage.js. A failure is logged and the setting falls back to its default.
import { loadSoundEnabled, saveSoundEnabled } from './storage.js';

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
