// Pièces à changer du tableau de bord : regroupement et textes.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupePieces, modulesDe, texteRemplace, modulesAMonter } from './piecesVue.js';

const P = [
  { slot: 'hp-7', emplacement: 'Utilitaire', module: 'Hpt_ShieldBooster_Size0_Class5', label: '0A Booster de boucliers', actuel: null },
  { slot: 'hp-8', emplacement: 'Utilitaire', module: 'hpt_shieldbooster_size0_class5', label: '0A Booster de boucliers', actuel: '0E Booster de boucliers' },
  { slot: 'int-0', emplacement: 'Interne', module: 'int_shieldgenerator_size8_class3_fast', label: '8C Générateur de boucliers bi-tissés', actuel: '8A Générateur de boucliers' },
  { slot: 'hp-9', emplacement: 'Utilitaire', module: 'hpt_heatsinklauncher_turret_tiny', label: '0I Lance-dissipateurs', actuel: null },
];

test('pièces identiques réunies, les plus nombreuses d’abord ; ce qu’elles remplacent', () => {
  const g = groupePieces(P);
  assert.deepEqual(g.map((x) => [x.nombre, x.label]), [[2, '0A Booster de boucliers'], [1, '0I Lance-dissipateurs'], [1, '8C Générateur de boucliers bi-tissés']]);
  assert.equal(texteRemplace(g[0]), 'à la place de 0E Booster de boucliers');
  assert.equal(texteRemplace(g[1]), 'emplacement vide');
  assert.equal(texteRemplace(g[2]), 'à la place de 8A Générateur de boucliers');
  assert.deepEqual(groupePieces(), []);
});

test('noms du jeu pour la recherche : un par module, sans casse', () => {
  assert.deepEqual(modulesDe(P), ['hpt_shieldbooster_size0_class5', 'int_shieldgenerator_size8_class3_fast', 'hpt_heatsinklauncher_turret_tiny']);
});

test('pièces à acheter d’un plan : seulement les modules visés qui ne sont pas à bord, sans doublon', () => {
  const slots = [
    { current: { module: 'federation_corvette_armour_grade3' }, target: { module: 'Federation_Corvette_Armour_Reactive' } },
    { current: { module: 'Hpt_ShieldBooster_Size0_Class5' }, target: { module: 'hpt_shieldbooster_size0_class5' } },
    { current: null, target: { module: 'hpt_heatsinklauncher_turret_tiny' } },
    { current: { module: 'x' }, target: { module: 'hpt_heatsinklauncher_turret_tiny' } },
    { current: { module: 'int_fueltank_size5_class3' }, target: null },
  ];
  assert.deepEqual(modulesAMonter(slots), ['federation_corvette_armour_reactive', 'hpt_heatsinklauncher_turret_tiny']);
  assert.deepEqual(modulesAMonter(), []);
});
