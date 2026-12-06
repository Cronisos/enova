// Fiche « Chez l'ingénieur » (services/visit.js) : ouverture à quai chez un ingénieur qui a des tâches, cases en direct,
// choix du plan, module monté sur le vaisseau piloté, alertes R7 et « autre module », fermeture au départ et par ✕.
// Service factice : rien du journal réel, aucun nom de joueur.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Visit, gradeState, effectState, replaces } from '../services/visit.js';
import { fingerprintOf } from '../services/validation.js';

const BROO = 300030;
const MARKET = 128674695;

test('grades, effet et ce qu’une autre modification efface', () => {
  const cur = { module: 'hpt_x', blueprint: 'Weapon_Efficient', grade: 2, quality: 0.4, experimental: null };
  assert.equal(gradeState(cur, 'weapon_efficient', 1), 'fait');
  assert.equal(gradeState(cur, 'Weapon_Efficient', 2), 'en-cours');
  assert.equal(gradeState(cur, 'Weapon_Efficient', 3), 'a-faire');
  assert.equal(gradeState({ ...cur, quality: 1 }, 'Weapon_Efficient', 2), 'fait');
  assert.equal(gradeState(cur, 'Weapon_LightWeight', 1), 'a-faire');
  assert.equal(effectState(cur, 'Weapon_Efficient', 'special_x'), 'a-faire');
  assert.equal(effectState({ ...cur, blueprint: 'Weapon_Sturdy' }, 'Weapon_Efficient', 'special_x'), 'verrouille', 'posé avant le plan, il serait effacé (R7)');
  assert.equal(effectState({ ...cur, experimental: 'special_x' }, 'Weapon_Efficient', 'special_x'), 'fait');
  assert.equal(replaces(cur, 'Weapon_Efficient'), null);
  assert.deepEqual(replaces({ ...cur, experimental: 'special_y', experimentalLabel: 'Y', engineer: 'The Dweller' }, 'Weapon_LightWeight'), { blueprint: 'Weapon_Efficient', grade: 2, experimental: 'special_y', experimentalLabel: 'Y', engineer: 'The Dweller' });
  assert.equal(replaces({ module: 'x', blueprint: null, grade: 0 }, 'Weapon_Efficient'), null);
});

function banc() {
  const plan = { id: 1, name: 'Krait chasse', shipId: 5, shipType: 'krait_mkii', modules: [{ slot: 'hp1', module: 'hpt_x', blueprint: 'Weapon_Efficient', grade: 3, experimental: 'special_x' }] };
  const other = { id: 2, name: 'Python mineur', shipId: 6, shipType: 'python', modules: [{ slot: 'hp2', module: 'hpt_y', blueprint: 'Weapon_Efficient', grade: 2, experimental: null }] };
  const ships = { 5: { current: { module: 'hpt_x', blueprint: null, grade: 0, quality: 0, experimental: null } }, 6: { current: { module: 'hpt_y', blueprint: null, grade: 0, quality: 0, experimental: null } }, 9: { current: { module: 'hpt_x', blueprint: null, grade: 0, quality: 0, experimental: null } } };
  const tasks = [
    { planId: 1, slot: 'hp1', kind: 'grades', blueprint: 'Weapon_Efficient', grades: [1, 2, 3], label: 'Point d’emport 1' },
    { planId: 1, slot: 'hp1', kind: 'effet', blueprint: 'Weapon_Efficient', experimental: 'special_x' },
    { planId: 2, slot: 'hp2', kind: 'grades', blueprint: 'Weapon_Efficient', grades: [1, 2], label: 'Point d’emport 2' },
  ];
  const fleet = { currentShipId: 5, ships: new Map([[5, { shipId: 5, type: 'krait_mkii' }], [6, { shipId: 6, type: 'python' }], [9, { shipId: 9, type: 'anaconda' }]]) };
  const svc = {
    engIdx: { byMarketId: new Map([[MARKET, { id: BROO, name: 'Broo Tarquin' }]]), byStation: new Map() },
    itin: {
      route: { read: () => ({ result: { parts: [{ stops: [{ engineer: BROO, tasks, materials: [{ key: 'carbon', label: 'Carbone', need: 5 }] }] }] } }) },
      validated: { read: () => ({ plans: { 1: { fingerprint: fingerprintOf(plan) }, 2: { fingerprint: fingerprintOf(other) } } }) },
    },
    prisma: { engineeringPlan: { findMany: async () => [plan, other] } },
    shipSlots: (type, id) => (ships[id] ? [{ key: id === 9 ? 'x9' : id === 6 ? 'hp2' : 'hp1', journalSlot: 'SmallHardpoint1', current: ships[id].current }] : []),
    fleet,
    inventory: { count: (k) => (k === 'carbon' ? 2 : 0) },
    ref: null,
  };
  const ouvertures = [];
  const v = new Visit(svc, { overlay: { setExtra: (page, on) => ouvertures.push([page, on]) }, delayMs: 0 });
  return { v, ships, fleet, ouvertures };
}

const docked = { event: 'Docked', MarketID: MARKET, StationName: 'Broo’s Legacy', StationType: 'CraterOutpost', StarSystem: 'Muang', SystemAddress: 1 };

test('à quai chez l’ingénieur : fiche ouverte, tâches du plan piloté, coût comparé à l’inventaire ; départ : fermée', async () => {
  const { v, ships, ouvertures } = banc();
  assert.equal((await v.state()).reason, 'pas à quai');
  v.onEvent(docked);
  let s = await v.publish();
  assert.equal(s.open, true);
  assert.deepEqual(ouvertures, [['engineering-visit', true]]);
  assert.equal(s.host.name, 'Broo Tarquin');
  assert.equal(s.planId, 1, 'le plan du vaisseau piloté');
  assert.deepEqual(s.plans.map((p) => [p.planId, p.tasks]), [[1, 2], [2, 1]]);
  assert.deepEqual(s.modules[0].grades.map((g) => g.state), ['a-faire', 'a-faire', 'a-faire']);
  assert.equal(s.modules[1].state, 'verrouille');
  assert.deepEqual(s.cost.materials, [{ key: 'carbon', label: 'Carbone', need: 5, owned: 2, missing: 3 }]);
  // Le G1 puis le G2 en cours : cases cochées en direct (l'état du module vient de la flotte)
  ships[5].current = { module: 'hpt_x', blueprint: 'Weapon_Efficient', grade: 2, quality: 0.5, experimental: null };
  s = await v.state();
  assert.deepEqual(s.modules[0].grades.map((g) => g.state), ['fait', 'en-cours', 'a-faire']);
  assert.equal(s.modules[1].state, 'a-faire');
  ships[5].current = { ...ships[5].current, grade: 3, quality: 1, experimental: 'special_x' };
  s = await v.state();
  assert.deepEqual(s.done, { done: 2, total: 2, all: true });
  // Choix à la main d'un autre plan, puis départ
  s = await v.choosePlan(2);
  assert.deepEqual([s.planId, s.manual, s.modules.length], [2, true, 1]);
  v.onEvent({ event: 'Undocked' });
  s = await v.publish();
  assert.deepEqual([s.open, s.reason], [false, 'pas à quai']);
  assert.deepEqual(ouvertures.at(-1), ['engineering-visit', false]);
});

test('jamais ouverte à la seule relecture, ni sans tâche ; ✕ la ferme jusqu’au prochain amarrage', async () => {
  const { v } = banc();
  v.dock = { marketId: 42, station: 'Ailleurs', systemAddress: 2 };
  assert.equal((await v.state()).reason, 'pas une base d’ingénieur');
  v.onEvent(docked);
  v.close();
  assert.deepEqual([(await v.state()).open, (await v.state()).reason], [false, 'fermée']);
  v.onEvent({ event: 'Undocked' });
  v.onEvent(docked);
  assert.equal((await v.state()).open, true);
});

test('modules du plan montés sur le vaisseau piloté : lus là, et la fiche le dit', async () => {
  const { v, ships, fleet } = banc();
  fleet.currentShipId = 9; // un autre vaisseau, qui porte le module hpt_x du plan
  ships[9].current = { module: 'hpt_x', blueprint: 'Weapon_Efficient', grade: 1, quality: 1, experimental: null };
  v.onEvent(docked);
  const s = await v.state();
  assert.equal(s.planId, 1, 'aucun plan pour le vaisseau piloté : le premier');
  assert.equal(s.modules[0].aboard, 'pilote');
  assert.equal(s.modules[0].grades[0].state, 'fait');
});

test('plan du n° 5 d’un autre commandant (audit M7) : piloter TON n° 5 n’est pas être à bord du vaisseau du plan', async () => {
  const { v, fleet } = banc();
  fleet.currentShipId = 5; // ton n° 5 ; le plan 1 vise le n° 5 du compte principal (svc.ownShipId : pas à toi)
  v.svc.ownShipId = (p) => (p.id === 1 ? null : p.shipId);
  v.onEvent(docked);
  const s = await v.state();
  assert.equal(s.planId, 1, 'aucun plan pour le vaisseau piloté : le premier');
  assert.notEqual(s.modules[0].aboard, 'plan', 'avant : « à bord du vaisseau du plan », sur la foi du seul numéro');
});

test('alertes : remplacement prévu, effet effacé (R7), application sur un autre module', async () => {
  const { v, ships } = banc();
  v.onEvent(docked);
  await v.state(); // tâches connues
  ships[5].current = { module: 'hpt_x', blueprint: 'Weapon_Sturdy', grade: 3, quality: 1, experimental: null };
  v.onEvent({ event: 'EngineerCraft', Slot: 'SmallHardpoint1', BlueprintName: 'Weapon_Efficient', Level: 1 });
  assert.equal(v.alerts.at(-1).kind, 'remplace-prevu');
  ships[5].current = { module: 'hpt_x', blueprint: 'Weapon_Efficient', grade: 2, quality: 1, experimental: 'special_z', experimentalLabel: 'Z', engineer: 'Broo Tarquin' };
  v.onEvent({ event: 'EngineerCraft', Slot: 'SmallHardpoint1', BlueprintName: 'Weapon_LightWeight', Level: 1 });
  assert.equal(v.alerts.at(-1).kind, 'effet-efface');
  assert.match(v.alerts.at(-1).text, /Effet « Z » perdu/);
  ships[5].current = { module: 'hpt_autre', blueprint: null, grade: 0, quality: 0, experimental: null };
  v.onEvent({ event: 'EngineerCraft', Slot: 'SmallHardpoint1', BlueprintName: 'Weapon_Efficient', Level: 1 });
  assert.equal(v.alerts.at(-1).kind, 'autre-module');
  const id = v.alerts[0].id;
  v.dismiss(id);
  assert.ok(!v.alerts.some((a) => a.id === id));
});

test('erreurs signalées : autre modification que celle du plan, grade au-delà du plan, autre effet ; une seule fois', async () => {
  const { v, ships } = banc();
  v.onEvent(docked);
  await v.state();
  // Module du plan, sans rien dessus : une modification qui n'est pas celle du plan
  v.onEvent({ event: 'EngineerCraft', Slot: 'SmallHardpoint1', BlueprintName: 'Weapon_LightWeight', Level: 1 });
  assert.equal(v.alerts.at(-1).kind, 'mauvaise-modif');
  assert.match(v.alerts.at(-1).text, /ce n’est pas la modification du plan\. Le plan prévoit Weapon_Efficient\./);
  v.onEvent({ event: 'EngineerCraft', Slot: 'SmallHardpoint1', BlueprintName: 'Weapon_LightWeight', Level: 1 });
  assert.equal(v.alerts.length, 1, 'la même erreur répétée : une alerte');
  // Le plan s'arrête au G3
  ships[5].current = { module: 'hpt_x', blueprint: 'Weapon_Efficient', grade: 3, quality: 1, experimental: null };
  v.onEvent({ event: 'EngineerCraft', Slot: 'SmallHardpoint1', BlueprintName: 'weapon_efficient', Level: 4 });
  assert.deepEqual([v.alerts.at(-1).kind, /G4 appliqué .* le plan s’arrête au G3/.test(v.alerts.at(-1).text)], ['grade-depasse', true]);
  // Effet posé : pas celui du plan ; celui du plan : rien
  v.onEvent({ event: 'EngineerCraft', Slot: 'SmallHardpoint1', BlueprintName: 'Weapon_Efficient', Level: 3, ApplyExperimentalEffect: 'special_z', ExperimentalEffect_Localised: 'Zèle' });
  assert.deepEqual([v.alerts.at(-1).kind, v.alerts.at(-1).text.includes('Effet « Zèle » posé')], ['mauvais-effet', true]);
  const n = v.alerts.length;
  v.onEvent({ event: 'EngineerCraft', Slot: 'SmallHardpoint1', BlueprintName: 'Weapon_Efficient', Level: 3, ApplyExperimentalEffect: 'Special_X' });
  assert.equal(v.alerts.length, n);
});

test('départ avec du travail restant : la fiche reste et le dit, jusqu’au saut ; tout fait : fermée au départ', async () => {
  const { v, ships, ouvertures } = banc();
  v.onEvent(docked);
  await v.publish();
  v.onEvent({ event: 'Undocked', timestamp: '2026-01-01T00:00:00Z' });
  let s = await v.publish();
  assert.deepEqual([s.open, s.depart], [true, { at: '2026-01-01T00:00:00Z', reste: 1 }]);
  v.onEvent({ event: 'FSDJump' });
  s = await v.publish();
  assert.deepEqual([s.open, s.reason, ouvertures.at(-1)], [false, 'pas à quai', ['engineering-visit', false]]);
  // ✕ avant de partir : rien au départ
  v.onEvent(docked);
  await v.publish();
  v.close();
  v.onEvent({ event: 'Undocked' });
  assert.equal((await v.publish()).open, false);
  // Tout est fait sur le vaisseau piloté : départ sans bandeau (le plan 2 vise un autre vaisseau)
  ships[5].current = { module: 'hpt_x', blueprint: 'Weapon_Efficient', grade: 3, quality: 1, experimental: 'special_x' };
  v.onEvent(docked);
  await v.publish();
  v.onEvent({ event: 'Undocked' });
  assert.deepEqual([(await v.publish()).open, v.depart], [false, null]);
});

test('plan modifié depuis sa validation : la fiche s’ouvre pour le dire, au lieu de rester fermée', async () => {
  const { v } = banc();
  v.svc.itin.validated = { read: () => ({ plans: { 1: { fingerprint: 'autre' }, 2: { fingerprint: 'autre' } } }) };
  v.onEvent(docked);
  const s = await v.publish();
  assert.deepEqual([s.open, s.reason, s.stale, s.modules.length], [true, 'plan modifié', [{ planId: 1, name: 'Krait chasse' }, { planId: 2, name: 'Python mineur' }], 0]);
});

test('serveur relancé à quai : l’amarrage relu est repris, la fiche s’ouvre au premier événement en direct', async () => {
  const { v } = banc();
  v.seed({ marketId: MARKET, station: 'Broo’s Legacy', systemAddress: 1 });
  assert.deepEqual([(await v.state()).open, (await v.state()).reason], [false, 'jeu pas vu en marche']);
  v.onEvent({ event: 'Music' });
  assert.equal((await v.state()).open, true);
  v.seed({ marketId: 42 });
  assert.equal(v.dock.marketId, MARKET, 'en direct : l’amarrage relu ne remplace plus rien');
});

test('emplacements équivalents : la tâche lit la cible appariée, pas celle enregistrée à cet emplacement', async () => {
  const { v } = banc();
  const plan = { id: 1, name: 'Krait chasse', shipId: 5, shipType: 'krait_mkii', modules: [{ slot: 'a', module: 'hpt_y', blueprint: 'Weapon_Sturdy', grade: 1, experimental: null }, { slot: 'b', module: 'hpt_x', blueprint: 'Weapon_Efficient', grade: 2, experimental: 'special_x' }] };
  v.svc.prisma = { engineeringPlan: { findMany: async () => [plan] } };
  v.svc.itin.validated = { read: () => ({ plans: { 1: { fingerprint: fingerprintOf(plan) } } }) };
  // À bord : le module hpt_x est en « a », hpt_y en « b » (inversés) ; l'itinéraire a donc mis la tâche de hpt_x en « a »
  const hp = (key, module) => ({ key, journalSlot: key, group: 'hardpoints', size: 2, restriction: null, eligible: null, current: { module, blueprint: null, grade: 0, quality: 0, experimental: null } });
  v.svc.shipSlots = () => [hp('a', 'hpt_x'), hp('b', 'hpt_y')];
  v.svc.itin.route = { read: () => ({ result: { parts: [{ stops: [{ engineer: BROO, tasks: [{ planId: 1, slot: 'a', kind: 'grades', blueprint: 'Weapon_Efficient', grades: [1, 2] }] }] }] } }) };
  v.onEvent(docked);
  const s = await v.state();
  assert.deepEqual([s.modules[0].module, v.lastTasks[0].experimental, v.lastTasks[0].top], ['hpt_x', 'special_x', 2]);
});

test('modules identiques : poser sur l’un la modification prévue pour l’autre n’est pas une erreur, et la fiche suit', async () => {
  const { v } = banc();
  const B = 'hpt_b';
  const plan = { id: 1, name: 'Krait chasse', shipId: 5, shipType: 'krait_mkii', modules: [{ slot: 'a', module: B, blueprint: 'Booster_Resistive', grade: 1, experimental: null }, { slot: 'b', module: B, blueprint: 'Booster_HeavyDuty', grade: 1, experimental: null }] };
  v.svc.prisma = { engineeringPlan: { findMany: async () => [plan] } };
  v.svc.itin.validated = { read: () => ({ plans: { 1: { fingerprint: fingerprintOf(plan) } } }) };
  const etat = { a: null, b: null };
  const hp = (key) => ({ key, journalSlot: `Tiny${key}`, group: 'utility', size: 0, restriction: null, eligible: null, current: { module: B, blueprint: etat[key], grade: etat[key] ? 1 : 0, quality: etat[key] ? 1 : 0, experimental: null } });
  v.svc.shipSlots = () => [hp('a'), hp('b')];
  const tache = (slot, blueprint) => ({ planId: 1, slot, kind: 'grades', blueprint, grades: [1] });
  v.svc.itin.route = { read: () => ({ result: { parts: [{ stops: [{ engineer: BROO, tasks: [tache('a', 'Booster_Resistive'), tache('b', 'Booster_HeavyDuty')] }] }], remote: [] } }) };
  v.onEvent(docked);
  await v.state();
  // « Robuste » posé sur a, où le plan écrivait « Résistance augmentée » : le plan en veut un, aucun n'est posé
  v.onEvent({ event: 'EngineerCraft', Slot: 'Tinya', BlueprintName: 'booster_heavyduty', Level: 1 });
  assert.deepEqual(v.alerts, []);
  etat.a = 'booster_heavyduty';
  const s = await v.state();
  assert.deepEqual(s.modules.map((m) => [m.slot, m.blueprint, m.done, m.replaces]), [['b', 'Booster_Resistive', false, null], ['a', 'Booster_HeavyDuty', true, null]]);
  // Un second « Robuste » : le plan n'en veut qu'un
  v.onEvent({ event: 'EngineerCraft', Slot: 'Tinyb', BlueprintName: 'booster_heavyduty', Level: 1 });
  assert.equal(v.alerts.at(-1)?.kind, 'mauvaise-modif');
});

test('coût : ce qu’il reste à payer ici, pas ce qui est déjà dépensé', async () => {
  const { v, ships } = banc();
  v.svc.ref = {
    gradeComponents: (bp, g) => [{ key: 'carbon', count: g }],
    specialComponents: () => [{ key: 'iron', count: 5 }],
    engineersFor: () => [],
    materialLabel: (k) => (k === 'carbon' ? 'Carbone' : 'Fer'),
  };
  v.svc.inventory = { count: (k) => (k === 'iron' ? 2 : 100) };
  v.onEvent(docked);
  let s = await v.state();
  assert.equal(s.cost.reste, true);
  assert.ok(s.cost.materials.find((m) => m.key === 'carbon').need > 0);
  // Grades finis, il reste l'effet : seul l'effet coûte encore
  ships[5].current = { module: 'hpt_x', blueprint: 'Weapon_Efficient', grade: 3, quality: 1, experimental: null };
  s = await v.state();
  assert.deepEqual(s.cost.materials, [{ key: 'iron', label: 'Fer', need: 5, owned: 2, missing: 3 }]);
  ships[5].current.experimental = 'special_x';
  assert.deepEqual((await v.state()).cost.materials, []);
});
