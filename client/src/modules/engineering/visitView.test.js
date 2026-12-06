// Phrases de la fiche « Chez l'ingénieur » (visitView.js).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aboardText, avancement, bandeaux, costLine, emptyText, footText, groupesVisite, manques, perimeText, planLine, replacesText, taskLine, visitTitle } from './visitView.js';

test('fiche : titre, raisons, plan, tâches, avertissement R7, coût, bilan', () => {
  assert.equal(visitTitle({ host: { name: 'Broo Tarquin' } }), '🔧 Chez Broo Tarquin');
  assert.equal(emptyText({ reason: 'sans tâche', host: { name: 'Broo Tarquin' } }), 'Rien de prévu chez Broo Tarquin pour les plans validés.');
  assert.equal(emptyText({ reason: null }), null);
  assert.equal(planLine({ planName: 'Krait', done: { done: 1, total: 2 }, manual: true }), 'Plan « Krait » · choisi à la main');
  assert.equal(taskLine({ kind: 'grades', blueprintLabel: 'Efficace', grades: [{ grade: 1, state: 'fait' }, { grade: 2, state: 'en-cours' }, { grade: 3, state: 'a-faire' }] }), 'Efficace : G1 ✓ · ▸G2 · G3');
  assert.equal(taskLine({ kind: 'effet', blueprintLabel: 'Efficace', experimentalLabel: 'Désossage', state: 'verrouille' }), 'Effet « Désossage » : 🔒 après le G1 de Efficace (sinon effacé)');
  assert.equal(replacesText({ blueprintLabel: 'Allégé', currentLabel: 'Efficace', replaces: { blueprint: 'Weapon_Efficient', grade: 3, experimental: 'x', experimentalLabel: 'Désossage', engineer: 'The Dweller' } }), '⚠ Porte Efficace G3 + effet « Désossage » (The Dweller) : effacé au 1er G1 de Allégé, sans retour.');
  assert.equal(replacesText({ replaces: null }), null);
  assert.equal(aboardText({ aboard: 'pilote' }), 'sur le vaisseau piloté');
  assert.equal(aboardText({ aboard: 'plan' }), null);
  assert.equal(costLine({ label: 'Carbone', need: 5, owned: 2, missing: 3 }), 'Carbone 5 (en stock 2, manque 3)');
  assert.equal(costLine({ label: 'Carbone', need: 5, owned: 9, missing: 0 }), 'Carbone 5 ✓');
  assert.equal(footText({ done: { all: true } }), '✓ Tout est fait ici pour ce plan.');
  assert.equal(footText({ done: { all: false }, cost: { missingCount: 2 } }), '2 matériaux à compléter pour finir');
});

const g = (slot, etats) => ({ planId: 4, slot, kind: 'grades', moduleLabel: '0A Booster de boucliers', blueprintLabel: 'Résistance augmentée', aboard: 'plan', grades: etats.map((state, i) => ({ grade: i + 1, state })), done: etats.every((e) => e === 'fait') });
const e = (slot, state, extra = {}) => ({ planId: 4, slot, kind: 'effet', moduleLabel: '0A Booster de boucliers', blueprintLabel: 'Résistance augmentée', experimentalLabel: 'Armature renforcée', aboard: 'plan', state, done: state === 'fait', ...extra });

test('travaux regroupés : modules identiques sur une ligne, un carré par module, avancement de l’escale', () => {
  const modules = [
    g('hp-7', ['fait', 'fait']), e('hp-7', 'fait'),
    g('hp-8', ['fait', 'en-cours']), e('hp-8', 'a-faire'),
    g('hp-9', ['a-faire', 'a-faire']), e('hp-9', 'verrouille'),
    e('int-0', 'verrouille', { moduleLabel: '8C Générateur de boucliers bi-tissés', blueprintLabel: 'Renforcé', experimentalLabel: 'Faible consommation' }),
  ];
  const gr = groupesVisite(modules);
  assert.deepEqual(gr.map((x) => [x.nombre, x.faits, x.module, x.travail, x.etats, x.enCours, x.verrou]), [
    [3, 1, '0A Booster de boucliers', 'Résistance augmentée G1→G2 + effet Armature renforcée', ['fait', 'en-cours', 'a-faire'], 'G2', null],
    [1, 0, '8C Générateur de boucliers bi-tissés', 'effet Faible consommation', ['a-faire'], null, '🔒 effet à poser après le G1 de Renforcé (sinon effacé)'],
  ]);
  assert.deepEqual(avancement(modules), { faits: 1, total: 4, pct: 40, texte: '1/4 modules · 40 %' });
  assert.deepEqual(groupesVisite(), []);
  // Grades finis, effet restant : en cours, sur l'effet
  assert.equal(groupesVisite([g('a', ['fait']), e('a', 'a-faire')])[0].enCours, 'effet');
});

test('matériaux, bandeaux et plan périmé', () => {
  assert.deepEqual(manques({ materials: [{ label: 'Carbone', need: 5, missing: 3 }, { label: 'Fer', need: 1, missing: 0 }] }), { ok: false, texte: 'Manque : Carbone 3' });
  assert.deepEqual(manques({ materials: [{ label: 'Fer', need: 1, missing: 0 }] }), { ok: true, texte: '✓ Matériaux réunis' });
  assert.equal(manques(null), null);
  assert.deepEqual(bandeaux({ depart: { reste: 2 }, cost: { missingCount: 1 }, modules: [{ aboard: 'plan' }] }), ['⚠ Départ avec 2 modules encore à faire ici (matériaux manquants).']);
  assert.equal(bandeaux({ modules: [{ aboard: 'ailleurs' }] }).length, 1);
  assert.deepEqual(bandeaux({ modules: [{ aboard: 'ailleurs' }, { aboard: 'pilote' }] }), []);
  assert.equal(perimeText({ stale: [{ planId: 4, name: 'Cutter' }] }), 'Plan modifié depuis la validation : « Cutter ». L’itinéraire ne le suit plus.');
  assert.equal(perimeText({ stale: [] }), null);
  assert.equal(footText({ done: { all: false }, depart: { reste: 1 } }), 'Fermeture au prochain saut');
});
