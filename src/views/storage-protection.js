import { appState } from '../app-state.js';
import { installHintShown, markInstallHintShown } from '../settings-store.js';

/**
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

/** @returns {boolean} */
function runsInstalled() {
  const iosStandalone = /** @type {{ standalone?: boolean }} */ (navigator).standalone === true;
  return iosStandalone || window.matchMedia('(display-mode: standalone)').matches;
}

export function protectFirstRecipe() {
  requestPersistentStorage();
  if (runsInstalled() || installHintShown()) return;
  if (markInstallHintShown()) appState.showInstallHint = true;
}

/** @returns {string} */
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
