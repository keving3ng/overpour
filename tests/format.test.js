import assert from 'node:assert/strict';
import test from 'node:test';
import { fmt, parseTime, ratio } from '../src/format.js';

test('times parse and format as m:ss, and ratios print to one decimal without a trailing .0', () => {
  const parses = [['3:30', 210], ['0:45', 45], [' 12:05 ', 725], ['3:65', NaN], ['3:5', NaN], ['invalid', NaN], ['', NaN]];
  for (const [text, seconds] of parses) assert.equal(parseTime(text), seconds, text);
  assert.equal(fmt(210), '3:30');
  assert.equal(fmt(45), '0:45');
  assert.equal(fmt(0), '0:00');
  assert.equal(ratio({ coffee: 20, water: 300 }), '1:15');
  assert.equal(ratio({ coffee: 15, water: 250 }), '1:16.7');
});
