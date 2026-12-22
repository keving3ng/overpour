import assert from 'node:assert/strict';
import test from 'node:test';
import { gramsToAdd } from '../src/format.js';

test('POUR-82 the amount to add has no floating-point noise and is never negative', () => {
  const cases = [[120, 50, 70], [100.3, 50.1, 50.2], [250.5, 210, 40.5], [300, 300, 0], [100, 120, 0]];
  for (const [total, previous, expected] of cases) assert.equal(gramsToAdd(total, previous), expected, `${previous} to ${total}`);
});
