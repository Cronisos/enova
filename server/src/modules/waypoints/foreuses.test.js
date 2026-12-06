import { test } from 'node:test';
import assert from 'node:assert/strict';
import { foreusesAuPlus, fourchetteForeuses } from './foreuses.js';

test('foreuses : un nombre, ou une fourchette de deux nombres qui se suivent', () => {
  assert.deepEqual(fourchetteForeuses(3), { drills: 3, drillsMax: null });
  assert.deepEqual(fourchetteForeuses('4'), { drills: 4, drillsMax: null });
  assert.deepEqual(fourchetteForeuses(2, 3), { drills: 2, drillsMax: 3 });
  for (const texte of ['2-3', ' 2 - 3 ', '2 à 3', '2/3', '2 ou 3', '2–3']) assert.deepEqual(fourchetteForeuses(texte), { drills: 2, drillsMax: 3 }, texte);
  // Pas deux nombres qui se suivent : le plus petit seul
  assert.deepEqual(fourchetteForeuses(2, 5), { drills: 2, drillsMax: null });
  assert.deepEqual(fourchetteForeuses('2-5'), { drills: 2, drillsMax: null });
  assert.deepEqual(fourchetteForeuses(3, 2), { drills: 3, drillsMax: null });
  for (const rien of [null, undefined, '', 'beaucoup', 0, -1, 1.5, 1000, {}, []]) assert.deepEqual(fourchetteForeuses(rien, 4), { drills: null, drillsMax: null });
  assert.deepEqual(fourchetteForeuses(3, { valueOf: () => 4 }), { drills: 3, drillsMax: null });
});

test('foreuses au plus : le haut de la fourchette', () => {
  assert.equal(foreusesAuPlus({ drills: 2, drillsMax: 3 }), 3);
  assert.equal(foreusesAuPlus({ drills: 4, drillsMax: null }), 4);
  assert.equal(foreusesAuPlus({ drills: null }), null);
});
