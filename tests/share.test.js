import assert from 'node:assert/strict';
import test from 'node:test';
import { shareOrCopyLink } from '../src/share-link.js';

const LINK = { title: 'Daily · Overpour', text: 'A daily pour-over', url: 'https://overpour.cafe/r/daily' };

/** @param {string} name */
const rejectWith = name => () => Promise.reject(new DOMException('share failed', name));

function clipboard() {
  /** @type {string[]} */
  const copied = [];
  return { copied, copy: async (/** @type {string} */ text) => { copied.push(text); } };
}

test('POUR-119: a second Share tap while the share sheet is still open copies nothing', async () => {
  const { copied, copy } = clipboard();
  let open = false;
  const share = () => {
    if (open) return Promise.reject(new DOMException('A share is already in progress', 'InvalidStateError'));
    open = true;
    return new Promise(() => {});
  };
  const first = shareOrCopyLink(LINK, { share, copy });
  assert.equal(await shareOrCopyLink(LINK, { share, copy }), 'shared');
  assert.deepEqual(copied, []);
  assert.equal(await Promise.race([first, Promise.resolve('pending')]), 'pending');
});

test('POUR-119: share sheet outcomes decide whether the link is copied', async () => {
  const failingCopy = () => Promise.reject(new DOMException('denied', 'NotAllowedError'));
  const cases = [
    { name: 'share sheet completes', share: async () => {}, copyFails: false, outcome: 'shared' },
    { name: 'person closes the share sheet', share: rejectWith('AbortError'), copyFails: false, outcome: 'shared' },
    { name: 'share not allowed', share: rejectWith('NotAllowedError'), copyFails: false, outcome: 'copied' },
    { name: 'no share sheet', share: undefined, copyFails: false, outcome: 'copied' },
    { name: 'no share sheet and clipboard refused', share: undefined, copyFails: true, outcome: 'not-copied' },
  ];
  for (const { name, share, copyFails, outcome } of cases) {
    const { copied, copy } = clipboard();
    assert.equal(await shareOrCopyLink(LINK, { share, copy: copyFails ? failingCopy : copy }), outcome, name);
    assert.deepEqual(copied, outcome === 'copied' ? [LINK.url] : [], name);
  }
});
