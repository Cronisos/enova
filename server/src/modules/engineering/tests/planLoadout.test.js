import test from 'node:test';
import assert from 'node:assert/strict';
import { planToLoadout } from '../services/planLoadout.js';

const ref = { journalShip: new Map([['federation_corvette', { key: 'federal_corvette', name: 'Federal Corvette' }]]) };
const slots = [
  { key: 'std-bh', group: 'standard' },
  { key: 'std-pp', group: 'standard', journal: 'PowerPlant' },
  { key: 'hp-0', group: 'hardpoint', size: 4 },
  { key: 'hp-1', group: 'hardpoint', size: 4 },
  { key: 'hp-2', group: 'utility', size: 0 },
  { key: 'int-0', group: 'internal', size: 7 },
  { key: 'int-1', group: 'internal', size: 5, restriction: 'Military' },
  { key: 'int-2', group: 'internal', size: 5 },
  { key: 'int-3', group: 'internal', size: 1, restriction: 'PlanetaryApproachSuite' },
];
const plan = {
  name: 'Vaisseau Test · Federal Corvette',
  shipType: 'federal_corvette',
  modules: [
    { slot: 'std-bh', module: 'federation_corvette_armour_grade3', blueprint: 'Armour_HeavyDuty', grade: 5, experimental: 'special_armour_chunky' },
    { slot: 'std-pp', module: 'int_powerplant_size8_class5', blueprint: null, grade: 0, experimental: null },
    { slot: 'hp-0', module: null },
    { slot: 'hp-1', module: 'hpt_multicannon_gimbal_huge', blueprint: 'MC_Overcharged', grade: 5, experimental: null },
    { slot: 'hp-2', module: 'hpt_shieldbooster_size0_class5', blueprint: null },
    { slot: 'int-1', module: 'int_hullreinforcement_size5_class2', blueprint: null },
    { slot: 'int-2', module: 'int_fuelscoop_size5_class5', blueprint: null },
  ],
};

test('plan → Loadout : nom du journal du vaisseau, nom du build, un module par emplacement visé', () => {
  const lo = planToLoadout(ref, plan, slots);
  assert.equal(lo.Ship, 'federation_corvette');
  assert.equal(lo.ShipName, 'Vaisseau Test');
  assert.deepEqual(lo.Modules.map((m) => m.Slot), ['Armour', 'PowerPlant', 'HugeHardpoint2', 'TinyHardpoint1', 'Military01', 'Slot02_Size5']);
  assert.deepEqual(lo.Modules[0].Engineering, { BlueprintName: 'Armour_HeavyDuty', Level: 5, ExperimentalEffect: 'special_armour_chunky' });
  assert.equal(lo.Modules[1].Engineering, undefined, 'module sans modification : pas de bloc Engineering');
  assert.deepEqual(lo.Modules[2].Engineering, { BlueprintName: 'MC_Overcharged', Level: 5 });
});

test('plan → Loadout : les noms connus du journal sont gardés, les noms fabriqués ne les doublent pas', () => {
  const connus = slots.map((s) => (s.key === 'int-0' ? { ...s, journalSlot: 'Slot01_Size7' } : s));
  const lo = planToLoadout(ref, { ...plan, modules: [{ slot: 'int-0', module: 'a' }, { slot: 'int-2', module: 'b' }] }, connus);
  assert.deepEqual(lo.Modules.map((m) => m.Slot), ['Slot01_Size7', 'Slot01_Size5']);
});
