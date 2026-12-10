// Brew-level operations that combine the brew state with its intervals and need no screen.
import { appState } from './app-state.js';
import { cancelStartCountdown, createBrewState } from './brew-timer.js';

/** Stops both intervals and cancels a pending start countdown, as when leaving the brew screen. */
export function stopBrewActivity() {
  appState.intervals.stopAll();
  appState.brew = cancelStartCountdown(appState.brew);
}

/** Throws the brew away: stops the intervals and starts again from a fresh state. */
export function clearBrew() {
  appState.intervals.stopAll();
  appState.brew = createBrewState();
}
