// Keeps the phone screen on while a brew is in progress, using the Screen Wake Lock API where the browser has it.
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
  // The brew may have paused or ended while the request was in flight.
  if (sentinel && !shouldHoldWakeLock(appState.brew)) releaseWakeLock();
}

/** Holds the wake lock exactly while a brew is counting down or running, and drops it otherwise. Safe to call as often as you like. */
export function syncWakeLock() {
  if (shouldHoldWakeLock(appState.brew)) {
    void acquireWakeLock();
    return;
  }
  releaseWakeLock();
}
