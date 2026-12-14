import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../worker/www-redirect.js';

test('POUR-51 www.overpour.cafe answers 301 to overpour.cafe with the same path and query', () => {
  const cases = [
    ['https://www.overpour.cafe/', 'https://overpour.cafe/'],
    ['https://www.overpour.cafe/r/v60-30-500?x=1', 'https://overpour.cafe/r/v60-30-500?x=1'],
    ['http://www.overpour.cafe/api/pours/today', 'https://overpour.cafe/api/pours/today'],
  ];
  for (const [from, to] of cases) {
    const response = worker.fetch(new Request(from));
    assert.equal(response.status, 301, from);
    assert.equal(response.headers.get('location'), to, from);
  }
});
