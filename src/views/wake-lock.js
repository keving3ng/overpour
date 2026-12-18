import { appState } from '../app-state.js';
import { shouldHoldWakeLock } from '../brew-timer.js';

/** @type {WakeLockSentinel | null} */
let sentinel = null;
let requestPending = false;

function releaseWakeLock() {
  const held = sentinel;
  sentinel = null;
  if (held) held.release().catch(error => console.warn('Could not release the screen wake lock', error));
}

async function acquireWakeLock() {
  if (!('wakeLock' in navigator) || sentinel || requestPending) return;
  requestPending = true;
  try {
    const acquired = await navigator.wakeLock.request('screen');
    acquired.addEventListener('release', () => { if (sentinel === acquired) sentinel = null; });
    sentinel = acquired;
  } catch (error) {
    console.warn('Could not keep the screen awake', error);
  } finally {
    requestPending = false;
  }
  if (sentinel && !shouldHoldWakeLock(appState.brew)) releaseWakeLock();
}

export function syncWakeLock() {
  if (shouldHoldWakeLock(appState.brew)) {
    void acquireWakeLock();
    return;
  }
  releaseWakeLock();
}
