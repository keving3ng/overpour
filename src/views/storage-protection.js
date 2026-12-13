// POUR-45: keeps local recipes from vanishing. Asks the browser for persistent storage and offers a one-time Add to Home Screen hint.
// WebKit deletes script-writable storage (localStorage included) after 7 days of Safari use without a visit, but exempts
// Home Screen web apps (https://webkit.org/tracking-prevention/#7-day-cap-on-all-script-writeable-storage), and grants
// persist() by heuristics such as being opened from the Home Screen (https://webkit.org/blog/14403/updates-to-storage-policy/).
import { appState } from '../app-state.js';
import { installHintShown, markInstallHintShown } from '../settings-store.js';

/**
 * Asks once per session for storage the browser will not clear on its own, and records the answer in `appState.storagePersistence`.
 * Called only once the user has recipes of their own, because Firefox asks the user and an empty library is not worth a prompt.
 * @returns {Promise<void>}
 */
export async function requestPersistentStorage() {
  if (appState.storagePersistence !== 'not-requested') return;
  const storage = navigator.storage;
  if (typeof storage?.persist !== 'function') {
    appState.storagePersistence = 'unsupported';
    return;
  }
  appState.storagePersistence = 'best-effort';
  try {
    const granted = await storage.persisted() || await storage.persist();
    appState.storagePersistence = granted ? 'persistent' : 'best-effort';
  } catch (error) {
    console.warn('Persistent storage request failed; storage stays best-effort', error);
  }
}

/** @returns {boolean} Whether the app runs from the Home Screen (or as an installed app), where the hint has nothing to add. */
function runsInstalled() {
  const iosStandalone = /** @type {{ standalone?: boolean }} */ (navigator).standalone === true;
  return iosStandalone || window.matchMedia('(display-mode: standalone)').matches;
}

/** After the first recipe of the user's own is saved: protect storage and, once ever, queue the Add to Home Screen hint. */
export function protectFirstRecipe() {
  requestPersistentStorage();
  if (runsInstalled() || installHintShown()) return;
  if (markInstallHintShown()) appState.showInstallHint = true;
}

/** @returns {string} The hint, shown once; empty when it is not due. Showing it uses it up. */
export function installHintMarkup() {
  if (!appState.showInstallHint) return '';
  appState.showInstallHint = false;
  return [
    `<aside class="install-hint" id="install-hint" aria-label="Keep your recipes"><p><strong>Keep your recipes safe</strong>`,
    `Your recipes live only in this browser. Add Overpour to your Home Screen so they are kept:`,
    ` on iPhone, Safari may clear them after about a week without a visit. Tap Share, then Add to Home Screen.</p>`,
    `<button class="text-button" id="dismiss-install-hint" type="button">Dismiss</button></aside>`,
  ].join('');
}

export function wireInstallHint() {
  document.querySelector('#dismiss-install-hint')?.addEventListener('click', () => document.querySelector('#install-hint')?.remove());
}
