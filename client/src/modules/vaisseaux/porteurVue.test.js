import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accesTexte, cargaison, partsSoute, taxesMontrees, tonSemaines, tonTritium } from './porteurVue.js';

test('soute : seules les parts occupées, en proportion de la capacité', () => {
  const parts = partsSoute({ total: 25000, crew: 4420, cargo: 2813, reserved: 1097, shipPacks: 0, modulePacks: 0, free: 16670 });
  assert.deepEqual(parts.map((p) => p.id), ['services', 'cargaison', 'reserve']);
  assert.equal(parts[0].part, 4420 / 25000);
  assert.deepEqual(partsSoute(null), []);
});

test('cargaison estimée : ce que l’estimation n’explique pas est compté à part, jamais négatif', () => {
  const c = cargaison({ cargo: [{ symbol: 'tritium', name: 'Tritium', count: 2000 }, { symbol: 'steel', name: 'steel', count: 13 }], total: 2013 }, { cargo: 2813 });
  assert.deepEqual(c.lignes, [{ id: 'tritium', nom: 'Tritium', tonnes: 2000 }, { id: 'steel', nom: 'Steel', tonnes: 13 }]);
  assert.equal(c.inconnu, 800);
  assert.equal(cargaison({ cargo: [], total: 5000 }, { cargo: 100 }).inconnu, 0);
  assert.deepEqual(cargaison(null, null), { lignes: [], inconnu: null });
});

test('couleurs et textes : semaines payées, tritium, accès, taxes non nulles', () => {
  assert.deepEqual([0, 1, 2, 4, 5, null].map(tonSemaines), ['bad', 'bad', 'warn', 'warn', 'good', '']);
  assert.deepEqual([{ jumps: 0 }, { jumps: 1 }, { jumps: 3 }, null].map(tonTritium), ['bad', 'warn', '', '']);
  assert.equal(accesTexte('squadronFriends'), 'Escadron et amis');
  assert.deepEqual(taxesMontrees([{ service: 'shipyard', rate: 5 }, { service: 'rearm', rate: 0 }]), [{ nom: 'Chantier naval', taux: 5 }]);
});
