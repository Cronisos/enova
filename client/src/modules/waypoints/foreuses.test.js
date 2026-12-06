import { test } from 'node:test';
import assert from 'node:assert/strict';
import { choisirForeuses, foreuseChoisie, nombreForeuses, texteForeuses } from './foreuses.js';

test('foreuses : nombre ou fourchette, accordé', () => {
  assert.equal(nombreForeuses({ drills: 3 }), '3');
  assert.equal(nombreForeuses({ drills: 2, drillsMax: 3 }), '2-3');
  assert.equal(nombreForeuses({ drills: null, drillsMax: 3 }), '');
  assert.equal(texteForeuses({ drills: 1 }), '1 foreuse');
  assert.equal(texteForeuses({ drills: 4, drillsMax: null }), '4 foreuses');
  assert.equal(texteForeuses({ drills: 1, drillsMax: 2 }), '1-2 foreuses');
  assert.equal(texteForeuses({ drills: 2, drillsMax: 3 }, 'forage'), '2-3 forages');
  assert.equal(texteForeuses({}), '');
});

test('pavé des foreuses : deux chiffres voisins font une fourchette', () => {
  const rien = { drills: null, drillsMax: null };
  assert.deepEqual(choisirForeuses(rien, 2), { drills: 2, drillsMax: null });
  assert.deepEqual(choisirForeuses({ drills: 2, drillsMax: null }, 3), { drills: 2, drillsMax: 3 });
  assert.deepEqual(choisirForeuses({ drills: 3, drillsMax: null }, 2), { drills: 2, drillsMax: 3 }, 'dans un sens ou dans l’autre');
  assert.deepEqual(choisirForeuses({ drills: 2, drillsMax: null }, 2), rien, 'le même chiffre l’efface');
  assert.deepEqual(choisirForeuses({ drills: 2, drillsMax: null }, 5), { drills: 5, drillsMax: null }, 'pas voisin : remplacé');
  assert.deepEqual(choisirForeuses({ drills: 2, drillsMax: 3 }, 3), { drills: 3, drillsMax: null }, 'une fourchette se remplace');
  assert.deepEqual(choisirForeuses(undefined, 4), { drills: 4, drillsMax: null });
  assert.equal(foreuseChoisie({ drills: 2, drillsMax: 3 }, 3), true);
  assert.equal(foreuseChoisie({ drills: 2, drillsMax: null }, 3), false);
  assert.equal(foreuseChoisie(rien, 1), false);
});
