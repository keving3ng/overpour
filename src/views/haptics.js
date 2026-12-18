/** @param {number | null} milliseconds */
export function buzz(milliseconds) {
  if (milliseconds === null || !('vibrate' in navigator)) return;
  navigator.vibrate(milliseconds);
}
