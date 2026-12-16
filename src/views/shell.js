import { appState } from '../app-state.js';
import { stopBrewActivity } from '../brew-session.js';
import { requireElement } from './dom.js';
import { recordScreen } from './history.js';

/**
 * Replaces the whole screen. Leaving the brew screen stops the brew's intervals so nothing keeps running unseen.
 * Each new screen gets its own browser history entry, so Back returns to the screen before (POUR-57).
 * @param {string} content
 * @param {string} [page]
 * @param {{ recipeId?: string | null, duplicate?: boolean }} [route] What the history entry remembers; defaults to the current recipe.
 */
export function shell(content, page = 'home', route = {}) {
  if (page !== 'brew') stopBrewActivity();
  recordScreen(page, route);
  const enterClass = page !== appState.page ? ' page-enter' : '';
  appState.page = page;
  requireElement('#app').innerHTML = `<main class="phone ${page}${enterClass}">${content}</main>`;
}
