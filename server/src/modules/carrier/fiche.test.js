// Tests de la fiche du porte-vaisseaux : entretien et tritium recalculés (chiffres des journaux de nov. 2026).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildFiche, fuelRange, jumpFuel, weekStart } from './fiche.js';

const ID = 3700000001;
const base = { CarrierID: ID, CarrierType: 'FleetCarrier' };
const stats = (timestamp, plus = {}) => ({
  ...base, event: 'CarrierStats', timestamp, Name: 'PORTEUR 1', Callsign: 'TST-001', DockingAccess: 'all', AllowNotorious: true, FuelLevel: 428,
  JumpRangeCurr: 500, PendingDecommission: false,
  SpaceUsage: { TotalCapacity: 25000, Crew: 4420, Cargo: 2813, CargoSpaceReserved: 1097, ShipPacks: 0, ModulePacks: 0, FreeSpace: 16670 },
  Finance: { CarrierBalance: 411500634, ReserveBalance: 67646128, AvailableBalance: 329591312, ReservePercent: 16, TaxRate_shipyard: 5 },
  Crew: [
    { CrewRole: 'BlackMarket', Activated: false }, { CrewRole: 'Captain', Activated: true, Enabled: true, CrewName: 'Testeur' },
    ...['Refuel', 'Repair', 'Rearm', 'Commodities', 'VoucherRedemption', 'Exploration', 'Shipyard', 'CarrierFuel', 'VistaGenomics', 'Bartender'].map((CrewRole) => ({ CrewRole, Activated: true, Enabled: true })),
  ],
  ...plus,
});
const lieu = (timestamp, StarSystem) => ({ ...base, event: 'CarrierLocation', timestamp, StarSystem });
const now = Date.parse('2026-11-25T12:00:00Z'); // un mercredi

test('semaine d’entretien : du jeudi 7 h UTC au jeudi suivant', () => {
  assert.equal(new Date(weekStart(now)).toISOString(), '2026-11-19T07:00:00.000Z');
  assert.equal(new Date(weekStart(Date.parse('2026-11-26T06:59:00Z'))).toISOString(), '2026-11-19T07:00:00.000Z');
  assert.equal(new Date(weekStart(Date.parse('2026-11-26T07:00:00Z'))).toISOString(), '2026-11-26T07:00:00.000Z');
});

test('tritium d’un saut : les deux sauts relevés dans le journal', () => {
  assert.equal(jumpFuel(201.8, 8330, 428), 40); // Deciat → Muang
  assert.equal(jumpFuel(138.1, 8330, 457), 29); // Wyrd → Deciat
  assert.deepEqual(fuelRange(312, 8330), { jumps: 3, range: 1733 });
  assert.deepEqual(fuelRange(4, 8330), { jumps: 0, range: 0 });
});

test('entretien : 5 M + services + 100 000 par saut de la semaine, comme le prélèvement du 26 nov. (23 650 030 cr)', () => {
  const sauts = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((s, i) => lieu(i === 0 ? '2026-11-19T06:00:00Z' : `2026-11-20T1${i}:00:00Z`, `Système Test ${s}`));
  const u = buildFiche([stats('2026-11-19T05:00:00Z'), ...sauts]).view(now).upkeep;
  assert.equal(u.weekly, 22_950_000);
  assert.equal(u.jumpsThisWeek, 7); // le premier relevé n'est pas un saut, et il précède la semaine
  assert.equal(u.thisWeek, 23_650_000);
  assert.equal(u.nextPayment, '2026-11-26T07:00:00.000Z');
  assert.equal(u.weeks, 17); // 23,65 M puis 16 × 22,95 M
  assert.equal(u.paidUntil, '2027-03-18T07:00:00.000Z');
  assert.deepEqual(u.services.slice(0, 4).map((s) => s.role), ['Captain', 'Commodities', 'CarrierFuel', 'Refuel']);
});

test('entre deux états complets : dépôt de tritium, virement, service en pause puis retiré, ordre posé puis annulé', () => {
  const f = buildFiche([
    { ...base, event: 'CarrierBuy', timestamp: '2026-10-30T12:58:04Z', Location: 'Système Test', Price: 5000000000, Callsign: 'TST-001' },
    stats('2026-11-01T10:00:00Z'),
    { CarrierID: ID, event: 'CarrierDepositFuel', timestamp: '2026-11-01T10:05:00Z', Amount: 72, Total: 500 },
    { ...base, event: 'CarrierBankTransfer', timestamp: '2026-11-01T10:06:00Z', Deposit: 1000000, CarrierBalance: 412500634 },
    { ...base, event: 'CarrierCrewServices', timestamp: '2026-11-01T10:07:00Z', CrewRole: 'Shipyard', Operation: 'Pause' },
    { ...base, event: 'CarrierCrewServices', timestamp: '2026-11-01T10:08:00Z', CrewRole: 'Bartender', Operation: 'Deactivate' },
    { ...base, event: 'CarrierTradeOrder', timestamp: '2026-11-01T10:09:00Z', Commodity: 'thorium', PurchaseOrder: 1097, Price: 13002, BlackMarket: false },
    { ...base, event: 'CarrierTradeOrder', timestamp: '2026-11-01T10:10:00Z', Commodity: 'steel', SaleOrder: 10, Price: 5000, BlackMarket: false },
    { ...base, event: 'CarrierTradeOrder', timestamp: '2026-11-01T10:11:00Z', Commodity: 'steel', CancelTrade: true, BlackMarket: false },
    { ...base, event: 'CarrierJumpRequest', timestamp: '2026-11-01T10:12:00Z', SystemName: 'Système Test B', Body: 'Système Test B 2', DepartureTime: '2026-11-01T10:28:00Z' },
  ]).view(Date.parse('2026-11-01T10:20:00Z'));
  assert.equal(f.fuel.level, 500);
  assert.equal(f.finance.balance, 412500634);
  assert.equal(f.finance.available, 330591312);
  assert.equal(f.upkeep.weekly, 22_950_000 - 6_500_000 + 1_800_000 - 1_750_000);
  assert.deepEqual(f.orders.map((o) => [o.commodity, o.buy, o.price]), [['thorium', 1097, 13002]]);
  assert.deepEqual(f.location, { system: 'Système Test', body: null, since: '2026-10-30T12:58:04Z' });
  assert.equal(f.jump.system, 'Système Test B');
  assert.equal(f.statsAt, '2026-11-01T10:00:00Z');
});

test('arrivée : le saut programmé s’efface, le corps visé devient la position', () => {
  const f = buildFiche([
    stats('2026-11-01T10:00:00Z'), lieu('2026-11-01T10:01:00Z', 'Système Test'),
    { ...base, event: 'CarrierJumpRequest', timestamp: '2026-11-01T10:12:00Z', SystemName: 'Système Test B', Body: 'Système Test B 2', DepartureTime: '2026-11-01T10:28:00Z' },
    lieu('2026-11-01T10:29:00Z', 'Système Test B'),
  ]).view(Date.parse('2026-11-01T10:30:00Z'));
  assert.equal(f.jump, null);
  assert.deepEqual(f.location, { system: 'Système Test B', body: 'Système Test B 2', since: '2026-11-01T10:29:00Z' });
});

test('porteur d’escadron et porteur inconnu : ignorés ; aucun porte-vaisseaux : null', () => {
  const autre = { ...stats('2026-11-01T10:00:00Z'), CarrierID: 3700000002, CarrierType: 'SquadronCarrier' };
  assert.equal(buildFiche([autre, { CarrierID: 3700000003, event: 'CarrierDepositFuel', timestamp: '2026-11-01T10:05:00Z', Total: 9 }]).view(now), null);
  const f = buildFiche([stats('2026-11-01T10:00:00Z'), autre, { ...lieu('2026-11-01T11:00:00Z', 'Ailleurs'), CarrierID: 3700000002, CarrierType: 'SquadronCarrier' }]).view(now);
  assert.equal(f.id, ID);
  assert.equal(f.location, null);
});
