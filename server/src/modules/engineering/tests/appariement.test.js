// Emplacements équivalents : l'ordre des modules ne compte pas.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apparierCibles, replacerTaches } from '../services/appariement.js';

const hp = (key, module, blueprint = null, size = 2) => ({ key, group: 'hardpoints', size, restriction: null, eligible: null, current: module ? { module, blueprint } : null });
const cible = (slot, module, blueprint = null) => [slot, { slot, module, blueprint, grade: blueprint ? 5 : 0 }];
const MC = 'hpt_multicannon_gimbal_medium';
const BL = 'hpt_beamlaser_gimbal_medium';
const PL = 'hpt_pulselaser_gimbal_medium';

test('deux armes de même taille inversées : les cibles suivent les modules, plus rien à changer', () => {
  const slots = [hp('hp-5', MC), hp('hp-6', BL)];
  const r = apparierCibles(slots, new Map([cible('hp-5', BL, 'Weapon_Efficient'), cible('hp-6', MC, 'MC_HighCapacity')]));
  assert.deepEqual([r.get('hp-5').module, r.get('hp-5').blueprint, r.get('hp-5').slot], [MC, 'MC_HighCapacity', 'hp-5']);
  assert.deepEqual([r.get('hp-6').module, r.get('hp-6').blueprint], [BL, 'Weapon_Efficient']);
});

test('cible déjà en place : elle ne bouge pas ; le reste garde l’ordre du plan', () => {
  const slots = [hp('a', BL), hp('b', PL), hp('c', PL)];
  const r = apparierCibles(slots, new Map([cible('a', BL), cible('b', MC), cible('c', BL)]));
  assert.deepEqual(['a', 'b', 'c'].map((k) => r.get(k).module), [BL, MC, BL]);
});

test('deux modules identiques à bord : la cible va d’abord vers celui qui porte déjà la bonne modification', () => {
  const slots = [hp('a', PL), hp('b', MC, 'weapon_overcharged'), hp('c', MC, 'MC_HighCapacity')];
  const r = apparierCibles(slots, new Map([cible('a', MC, 'MC_HighCapacity'), cible('b', MC, 'MC_Overcharged'), cible('c', PL)]));
  assert.equal(r.get('b').blueprint, 'MC_Overcharged');
  assert.deepEqual([r.get('c').module, r.get('c').blueprint], [MC, 'MC_HighCapacity']);
  assert.equal(r.get('a').module, PL);
});

test('tailles différentes, classe d’un seul emplacement, emplacement sans cible : rien n’est déplacé', () => {
  const slots = [hp('a', MC, null, 2), hp('b', BL, null, 3), hp('c', null, null, 3)];
  const t = new Map([cible('a', BL), cible('b', MC)]);
  const r = apparierCibles(slots, t);
  assert.deepEqual([r.get('a').module, r.get('b').module, r.has('c')], [BL, MC, false]);
});

test('cible vers un emplacement vide de la même classe : elle y reste si rien ne correspond ailleurs', () => {
  const slots = [hp('a', null), hp('b', MC)];
  const r = apparierCibles(slots, new Map([cible('a', MC), cible('b', BL)]));
  assert.deepEqual([r.get('a').module, r.get('b').module], [BL, MC]);
});

test('modules identiques : la modification suit le module qui la porte, pas l’emplacement', () => {
  const B = 'hpt_shieldbooster_size0_class5';
  const b = (key, blueprint = null) => ({ key, group: 'utility', size: 0, restriction: null, eligible: null, current: { module: B, blueprint } });
  // Plan : « Résistance augmentée » en a et b, « Robuste » en c et d. À bord : « Robuste » posé sur b.
  const plan = new Map([cible('a', B, 'ShieldBooster_Resistive'), cible('b', B, 'ShieldBooster_Resistive'), cible('c', B, 'ShieldBooster_HeavyDuty'), cible('d', B, 'ShieldBooster_HeavyDuty')]);
  const slots = [b('a', 'ShieldBooster_Resistive'), b('b', 'shieldbooster_heavyduty'), b('c'), b('d')];
  const r = apparierCibles(slots, plan);
  assert.deepEqual(['a', 'b', 'c', 'd'].map((k) => r.get(k).blueprint), ['ShieldBooster_Resistive', 'ShieldBooster_HeavyDuty', 'ShieldBooster_Resistive', 'ShieldBooster_HeavyDuty']);
  // Rien de posé, ou tout posé comme le plan : rien ne bouge (les mêmes objets)
  assert.equal(apparierCibles([b('a'), b('b'), b('c'), b('d')], plan).get('c'), plan.get('c'));
  // Une tâche calculée avant l'échange (« Robuste » en c) suit sa cible en b ; celle de b (« Résistance augmentée ») va en c
  const vers = replacerTaches([{ slot: 'b', blueprint: 'ShieldBooster_Resistive' }, { slot: 'c', blueprint: 'ShieldBooster_HeavyDuty' }, { slot: 'c', blueprint: 'ShieldBooster_HeavyDuty' }, { slot: 'd', blueprint: 'ShieldBooster_HeavyDuty' }], r, slots);
  assert.deepEqual([...vers].sort(), [['b', 'c'], ['c', 'b'], ['d', 'd']]);
  assert.deepEqual([...replacerTaches([{ slot: 'x', blueprint: 'Inconnue' }], r, slots)], [['x', 'x']]);
});
