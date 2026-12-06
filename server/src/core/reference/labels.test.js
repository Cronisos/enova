// Noms français des modifications et des effets expérimentaux : ceux que le jeu affiche à l'atelier.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BLUEPRINT_KEY_LABELS, SPECIAL_GAME_LABELS, SPECIAL_NAME_LABELS } from './labels.js';

test('modifications : le nom du jeu, par clé (deux boosters ne se confondent plus)', () => {
  assert.equal(BLUEPRINT_KEY_LABELS.ShieldBooster_Resistive, 'Survolteur de bouclier à résistance améliorée');
  assert.equal(BLUEPRINT_KEY_LABELS.ShieldBooster_Thermic, 'Survolteur de bouclier antithermique');
  assert.equal(BLUEPRINT_KEY_LABELS.ShieldBooster_HeavyDuty, 'Survolteur de bouclier lourd');
  assert.equal(BLUEPRINT_KEY_LABELS.FSD_LongRange, 'Portée FSD améliorée');
  assert.equal(BLUEPRINT_KEY_LABELS.Engine_Dirty, 'Optimisation de réacteur détériorante');
  assert.equal(BLUEPRINT_KEY_LABELS.MC_Overcharged, BLUEPRINT_KEY_LABELS.Weapon_Overcharged);
  for (const [k, v] of Object.entries(BLUEPRINT_KEY_LABELS)) assert.ok(typeof v === 'string' && v.length > 3 && v.length <= 60, k);
});

test('effets expérimentaux : les noms que le jeu écrit dans le journal', () => {
  // Relevés dans un journal (ExperimentalEffect_Localised)
  const vus = { 'Stripped Down': 'Désossage', 'Double Braced': 'Armature renforcée', 'Thermal vent': 'Ventilation thermique', 'Auto loader': 'Rechargement automatique', 'Lo-draw': 'Consommation réduite', 'Flow Control': 'Contrôle du flux', 'Thermal Spread': 'Répartition thermique', 'Drive Distributors': 'Répartiteurs de réacteur', 'Deep Plating': 'Blindage épais', 'Cluster Capacitors': 'Batterie de condensateurs', 'Mass Manager': 'Gestionnaire de masse' };
  for (const [en, fr] of Object.entries(vus)) assert.equal(SPECIAL_NAME_LABELS[en], fr, en);
  assert.ok(Object.keys(SPECIAL_GAME_LABELS).length >= 50);
});
