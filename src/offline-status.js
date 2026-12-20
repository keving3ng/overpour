/** @typedef {'checking' | 'ready' | 'unavailable'} OfflineStatus */

/** @type {Record<OfflineStatus, string>} */
const OFFLINE_LABELS = {
  checking: '',
  ready: 'Offline ready',
  unavailable: 'Not yet available offline',
};

/**
 * @param {{ supported: boolean, activeWorker: boolean, failed: boolean }} facts
 * @returns {OfflineStatus}
 */
export function offlineStatus({ supported, activeWorker, failed }) {
  if (supported && activeWorker) return 'ready';
  if (!supported || failed) return 'unavailable';
  return 'checking';
}

/**
 * @param {OfflineStatus} status
 * @returns {string}
 */
export function offlineLabel(status) {
  return OFFLINE_LABELS[status];
}
