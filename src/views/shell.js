import { appState } from '../app-state.js';
import { stopBrewActivity } from '../brew-session.js';
import { requireElement } from './dom.js';

/**
 * Replaces the whole screen. Leaving the brew screen stops the brew's intervals so nothing keeps running unseen.
 * @param {string} content
 * @param {string} [page]
 */
export function shell(content, page = 'home') {
  if (page !== 'brew') stopBrewActivity();
  const enterClass = page !== appState.page ? ' page-enter' : '';
  const focusedId = document.activeElement instanceof HTMLElement ? document.activeElement.id : '';
  appState.page = page;
  requireElement('#app').innerHTML = `<main class="phone ${page}${enterClass}">${content}</main>`;
  if (focusedId) document.getElementById(focusedId)?.focus();
}
