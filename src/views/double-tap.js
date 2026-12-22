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

/** @param {KeyboardEvent} event */
function ignoreHeldEnter(event) {
  if (event.repeat && event.key === 'Enter') event.preventDefault();
}

export function installDoubleTapGuard() {
  document.addEventListener('keydown', ignoreHeldEnter, { capture: true });
  document.addEventListener('click', ignoreSecondTapOnNewScreen, { capture: true });
}
