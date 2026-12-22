import { appState } from '../app-state.js';
import { stopBrewActivity } from '../brew-session.js';
import { requireElement } from './dom.js';
import { recordScreen } from './history.js';

/**
 * @param {string} content
 * @param {string} [page]
 * @param {{ recipeId?: string | null }} [route]
 */
export function shell(content, page = 'home', route = {}) {
  if (page !== 'brew') stopBrewActivity();
  recordScreen(page, route);
  const opening = page !== appState.page;
  const enterClass = opening ? ' page-enter' : '';
  appState.page = page;
  requireElement('#app').innerHTML = `<main class="phone ${page}${enterClass}">${content}</main>`;
  if (opening) window.scrollTo(0, 0);
}
