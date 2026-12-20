import assert from 'node:assert/strict';
import test from 'node:test';
import { offlineLabel, offlineStatus } from '../src/offline-status.js';

const CASES = [
  { facts: { supported: true, activeWorker: true, failed: false }, status: 'ready', label: 'Offline ready' },
  { facts: { supported: true, activeWorker: true, failed: true }, status: 'ready', label: 'Offline ready' },
  { facts: { supported: true, activeWorker: false, failed: false }, status: 'checking', label: '' },
  { facts: { supported: true, activeWorker: false, failed: true }, status: 'unavailable', label: 'Not yet available offline' },
  { facts: { supported: false, activeWorker: false, failed: false }, status: 'unavailable', label: 'Not yet available offline' },
];

for (const { facts, status, label } of CASES) {
  test(`POUR-64 offline label claims offline support only with an active service worker: ${JSON.stringify(facts)}`, () => {
    assert.equal(offlineStatus(facts), status);
    assert.equal(offlineLabel(offlineStatus(facts)), label);
  });
}
