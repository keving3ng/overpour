import { appState } from '../app-state.js';

let pageAtFirstTap = '';

/** @param {MouseEvent} event */
function ignoreSecondTapOnNewScreen(event) {
  if (event.detail <= 1) {
    pageAtFirstTap = appState.page;
    return;
  }
  if (appState.page === pageAtFirstTap) return;
  event.preventDefault();
  event.stopPropagation();
}

export function installDoubleTapGuard() {
  document.addEventListener('click', ignoreSecondTapOnNewScreen, { capture: true });
}
