import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SrvFuel } from './srvFuel.js';

const SRV = (1 << 26) | (1 << 3); // en SRV, boucliers levés
const st = (reservoir, flags = SRV) => ({ event: 'Status', Flags: flags, Fuel: { FuelMain: 0, FuelReservoir: reservoir } });

test('carburant du Rhino : pourcentage du réservoir de 0,6 t, seuils d’attention et d’alerte', () => {
  const f = new SrvFuel();
  f.launch('mev_rhino');
  assert.deepEqual(f.view(st(0.6)), { niveau: 0.6, capacite: 0.6, pct: 100, boucliers: true, alerte: null, attention: false });
  assert.equal(f.view(st(0.581261)).pct, 97);
  assert.deepEqual([f.view(st(0.23)).attention, f.view(st(0.23)).alerte], [true, null], '38 % : attention');
  assert.deepEqual([f.view(st(0.14)).pct, f.view(st(0.14)).alerte], [23, 'carburant']);
  assert.equal(f.view(st(0)).pct, 0);
});

test('boucliers tombés en SRV : alerte même si le niveau paraît bon ; le carburant bas prime', () => {
  const f = new SrvFuel();
  f.launch('mev_rhino');
  assert.equal(f.view(st(0.5, 1 << 26)).alerte, 'boucliers');
  assert.equal(f.view(st(0.05, 1 << 26)).alerte, 'carburant');
});

test('hors du SRV, ou sans niveau lisible : rien', () => {
  const f = new SrvFuel();
  assert.equal(f.view(st(16, (1 << 24) | (1 << 3))), null, 'en vaisseau');
  assert.equal(f.view(null), null);
  assert.equal(f.view({ Flags: SRV }), null);
  assert.equal(f.view(st('plein')), null);
});

test('type inconnu : Rhino supposé tant qu’aucun lancement n’est vu, sinon le plus haut niveau vu', () => {
  const f = new SrvFuel();
  assert.equal(f.view(st(0.3)).pct, 50, 'app lancée en cours de route');
  f.launch('testbuggy');
  assert.equal(f.view(st(0.45)).pct, 100, 'plein au lancement');
  assert.equal(f.view(st(0.09)).pct, 20);
  f.launch('mev_rhino');
  assert.equal(f.view(st(0.3)).pct, 50, 'le lancement oublie le niveau du SRV d’avant');
});
