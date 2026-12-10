// Haptic cues for the brew. Browsers without the Vibration API (such as iOS Safari) simply get no buzz.

/** @param {number | null} milliseconds How long to buzz; null means no cue. */
export function buzz(milliseconds) {
  if (milliseconds === null || !('vibrate' in navigator)) return;
  navigator.vibrate(milliseconds);
}
