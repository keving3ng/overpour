import { appState } from './app-state.js';
import { cancelStartCountdown, createBrewState } from './brew-timer.js';

export function stopBrewActivity() {
  appState.intervals.stopAll();
  appState.brew = cancelStartCountdown(appState.brew);
}

export function clearBrew() {
  appState.intervals.stopAll();
  appState.brew = createBrewState();
}
