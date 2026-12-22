import assert from 'node:assert/strict';
import test from 'node:test';
import { savedRecipesText } from '../src/saved-recipes.js';

const OWN_RECIPE = {
  id: 'own-1', name: 'Mine', brewer: 'V60', coffee: 15, water: 250, time: '2:30', description: 'Sweet', prep: ['Rinse the filter'],
  steps: [{ title: 'Bloom', at: 0, note: 'Swirl.', target: 50 }, { title: 'Pour', at: 45, note: 'Slowly.', target: 250 }],
};

test('POUR-85 the copy is readable text, and a damaged recipe is kept in it as it was stored', () => {
  assert.equal(savedRecipesText([OWN_RECIPE, { id: 'broken' }]), [
    'Mine',
    'V60 · 15g coffee · 250g water · 2:30',
    'Sweet',
    '- Rinse the filter',
    '0:00 Bloom, pour to 50g. Swirl.',
    '0:45 Pour, pour to 250g. Slowly.',
    '',
    '{',
    '  "id": "broken"',
    '}',
    '',
  ].join('\n'));
});
