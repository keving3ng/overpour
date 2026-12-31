import { appState, setNotice } from '../app-state.js';
import { stopBrewActivity } from '../brew-session.js';
import { requireElement, wireNoticeClose } from './dom.js';
import { recordScreen } from './history.js';
import { setTone } from './tone.js';

const APP_TITLE = 'Overpour — Pour-over coffee';

/** @param {string} page @returns {string} */
function screenTitle(page) {
  const { name } = appState.currentRecipe;
  /** @type {Record<string, string>} */
  const names = { detail: name, brew: `Brewing ${name}`, summary: `Finished ${name}` };
  return names[page] ? `${names[page]} · Overpour` : APP_TITLE;
}

function focusHeading() {
  const heading = /** @type {HTMLElement | null} */ (document.querySelector('#app h1'));
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

/**
 * @param {string} content
 * @param {string} [page]
 */
export function shell(content, page = 'home') {
  if (page !== 'brew') {
    setTone(page === 'summary' ? 'ink' : 'paper');
    stopBrewActivity();
    requireElement('#brew-announcer').textContent = '';
  }
  recordScreen(page);
  const title = screenTitle(page);
  const opening = page !== appState.page || document.title !== title;
  const firstScreen = appState.page === '';
  const enterClass = opening ? ' page-enter' : '';
  const focusedId = opening ? '' : document.activeElement?.id ?? '';
  appState.page = page;
  requireElement('#app').innerHTML = `<main class="screen ${page}${enterClass}">${content}</main>`;
  wireNoticeClose();
  setNotice('');
  if (!opening) {
    document.getElementById(focusedId)?.focus({ preventScroll: true });
    return;
  }
  document.title = title;
  window.scrollTo(0, 0);
  if (!firstScreen && page !== 'brew') focusHeading();
}
