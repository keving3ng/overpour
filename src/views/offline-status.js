import { appState } from '../app-state.js';
import { offlineLabel, offlineStatus } from '../offline-status.js';

const SERVICE_WORKER_URL = '/sw.js';
const LIBRARY_OFFLINE_LINE = 'Every recipe works offline.';

/** @returns {string} */
export function offlineLabelContent() {
  const label = offlineLabel(appState.offlineStatus);
  return appState.offlineStatus === 'ready' ? `<i></i> ${label}` : label;
}

/** @returns {string} */
export function libraryOfflineLine() {
  return appState.offlineStatus === 'ready' ? LIBRARY_OFFLINE_LINE : '';
}

/** @param {{ activeWorker?: boolean, failed?: boolean }} facts */
function showOfflineStatus({ activeWorker = false, failed = false }) {
  appState.offlineStatus = offlineStatus({ supported: true, activeWorker, failed });
  const label = document.querySelector('.offline-label');
  if (label) label.innerHTML = offlineLabelContent();
  const libraryLine = document.querySelector('#library-offline-line');
  if (libraryLine) libraryLine.textContent = libraryOfflineLine();
}

/** @param {ServiceWorker | null} worker */
function reportFailedInstall(worker) {
  worker?.addEventListener('statechange', () => {
    if (worker.state === 'redundant' && appState.offlineStatus !== 'ready') showOfflineStatus({ failed: true });
  });
}

/** @param {ServiceWorkerContainer} container */
async function registerServiceWorker(container) {
  try {
    const registration = await container.register(SERVICE_WORKER_URL, { updateViaCache: 'none' });
    if (!registration) throw new Error('No service worker registration was returned');
    reportFailedInstall(registration.installing);
    await container.ready;
    showOfflineStatus({ activeWorker: true });
  } catch (error) {
    console.warn('Service worker registration failed', error);
    showOfflineStatus({ failed: true });
  }
}

export function watchOfflineStatus() {
  const container = /** @type {ServiceWorkerContainer | undefined} */ (navigator.serviceWorker);
  appState.offlineStatus = offlineStatus({ supported: Boolean(container), activeWorker: Boolean(container?.controller), failed: false });
  if (container) window.addEventListener('load', () => registerServiceWorker(container));
}
