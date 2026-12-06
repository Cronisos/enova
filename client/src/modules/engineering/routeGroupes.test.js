// Vue courte de l'itinéraire : travaux regroupés, résumé d'une escale, tâches à distance regroupées.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupesDistance, resumeEscale, sansClasse, texteTravail, travaux } from './routeGroupes.js';

const booster = (slot, extra = {}) => ({ planId: 4, slot, labels: { moduleLabel: '0A Booster de boucliers', blueprintLabel: 'Résistance augmentée', experimentalLabel: 'Armature renforcée' }, ...extra });
const TACHES = [
  { id: 'a:g', kind: 'grades', grades: [1, 2, 3, 4, 5], rolls: 15, ...booster('hp-7') },
  { id: 'a:e', kind: 'effet', ...booster('hp-7') },
  { id: 'b:g', kind: 'grades', grades: [1, 2, 3, 4, 5], rolls: 15, ...booster('hp-8') },
  { id: 'b:e', kind: 'effet', ...booster('hp-8') },
  { id: 'c:e', kind: 'effet', planId: 4, slot: 'int-0', labels: { moduleLabel: '8C Générateur de boucliers bi-tissés', blueprintLabel: 'Résistance thermique', experimentalLabel: 'Faible consommation' } },
  { id: 'r', kind: 'reference', for: 300010 },
];

test('travaux : grades et effet d’un module réunis, modules identiques regroupés, référence à part', () => {
  const t = travaux(TACHES, { 'a:g': 'fait', 'a:e': 'fait', 'b:g': 'fait' });
  assert.deepEqual(t.lignes.map(texteTravail), [
    '2 × 0A Booster de boucliers : Résistance augmentée G1→G5 + effet Armature renforcée',
    '8C Générateur de boucliers bi-tissés : effet Faible consommation',
  ]);
  assert.deepEqual(t.lignes.map((l) => [l.nombre, l.faits, l.appl]), [[2, 1, 30], [1, 0, 0]]);
  assert.deepEqual([t.total, t.faits, t.references.length], [3, 1, 1]);
});

test('résumé d’une escale : par type de module, le plus nombreux d’abord, trois types au plus', () => {
  assert.equal(resumeEscale(TACHES), '2 Booster de boucliers · 1 Générateur de boucliers bi-tissés');
  const cinq = ['A', 'B', 'C', 'D', 'E'].map((n, i) => ({ id: n, kind: 'grades', planId: 1, slot: `s${i}`, labels: { moduleLabel: `3A Module ${n}` } }));
  assert.equal(resumeEscale(cinq), '1 Module A · 1 Module B · 1 Module C · + 2 autres');
  assert.equal(resumeEscale([{ id: 'r', kind: 'reference' }]), 'Monter son rang pour une référence');
  assert.equal(resumeEscale([]), '');
  assert.equal(sansClasse('Composite militaire'), 'Composite militaire');
});

test('à distance : même module, même modification, même ingénieur, même moment → une ligne', () => {
  const laser = (id, before) => ({ id, planId: 4, slot: id, engineer: 300030, grades: [1, 2, 3, 4, 5], before, labels: { moduleLabel: '2D Laser à faisceau (cardan)', blueprintLabel: 'Efficace' } });
  const g = groupesDistance([laser('x', 3), laser('y', 3), laser('z', 5)], { x: 'fait' }, new Map([[300030, 'Testeur']]));
  assert.deepEqual(g.map((l) => [l.texte, l.quand, l.nombre, l.faits]), [
    ['2 × 2D Laser à faisceau (cardan) : Efficace G1→G5', 'épingle chez Testeur · avant l’escale 3', 2, 1],
    ['2D Laser à faisceau (cardan) : Efficace G1→G5', 'épingle chez Testeur · avant l’escale 5', 1, 0],
  ]);
  assert.deepEqual(groupesDistance(), []);
});

test('carte du trajet : départ, escales, escale en cours, en route ou sur place', async () => {
  const { carteTrajet } = await import('./routeGroupes.js');
  const engs = new Map([[1, { name: 'Testeur Un', system: 'Système Test', systemAddress: 11 }], [2, { name: 'Testeur Deux', system: 'Autre Système', systemAddress: 22 }]]);
  const tache = (id, slot) => ({ id, kind: 'grades', planId: 1, slot, grades: [1], labels: { moduleLabel: '1A Module', blueprintLabel: 'Test' } });
  const stops = [{ n: 1, engineer: 1, tasks: [tache('a', 's1'), tache('b', 's2')] }, { n: 2, engineer: 2, tasks: [tache('c', 's3')] }];
  const enRoute = carteTrajet(stops, { engs, done: {}, depart: 'Sol', position: { systemAddress: 99 } });
  assert.deepEqual(enRoute.steps.map((s) => s.lignes), [['Départ', 'Sol'], ['Testeur Un', 'Système Test'], ['Testeur Deux', 'Autre Système']]);
  assert.deepEqual([enRoute.progress, enRoute.enRoute, enRoute.legende], [{ index: 1, frac: 0 }, true, 'PROCHAINE ESCALE : TESTEUR UN · SYSTÈME TEST']);
  const surPlace = carteTrajet(stops, { engs, done: { a: 'fait' }, depart: 'Sol', position: { systemAddress: 11 } });
  assert.deepEqual([surPlace.progress, surPlace.enRoute, surPlace.legende], [{ index: 1, frac: 0.5 }, false, 'CHEZ TESTEUR UN · 50 %']);
  const suivante = carteTrajet(stops, { engs, done: { a: 'fait', b: 'fait' }, depart: 'Sol', position: { systemAddress: 11 } });
  assert.deepEqual([suivante.progress.index, suivante.enRoute], [2, true]);
  const fini = carteTrajet(stops, { engs, done: { a: 'fait', b: 'fait', c: 'fait' }, depart: 'Sol' });
  assert.deepEqual([fini.progress.index, fini.fini, fini.legende], [3, true, 'TOUTES LES ESCALES SONT FAITES']);
});
