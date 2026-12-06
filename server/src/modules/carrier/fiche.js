// Fiche du porte-vaisseaux du commandant, d'après le journal : où il est, son tritium, sa soute, ses finances, ce que
// coûte son entretien et combien de semaines son solde le paie.
// Le jeu écrit l'état complet (CarrierStats) à l'ouverture de la gestion du porte-vaisseaux, en jeu : entre deux
// ouvertures, la fiche suit les événements isolés (dépôt de tritium, virement, service, saut) ; « statsAt » date le
// dernier état complet.
// Le jeu n'écrit pas le coût d'entretien : il est recalculé avec le barème ci-dessous. Vérifié sur les journaux de nov.
// 2026 : 5 M + chantier naval 6,5 M + 100 000 par saut retrouve les prélèvements du jeudi à 100 cr près, puis avec
// ravitaillement, réparation, réarmement, bureau de primes, cartographie, Vista Genomics et bar. Non vérifiés faute de
// journal : équipement, entrepôt sécurisé, Pioneer Supplies, et tous les tarifs « en pause ». Un service installé en
// cours de semaine est facturé au prorata par le jeu la première fois : la fiche donne le tarif plein.
// Tritium d'un saut : 5 + distance × (25 000 + soute occupée + tritium du réservoir) / 200 000, arrondi au-dessus
// (vérifié : Deciat → Muang, 201,8 al, 40 t ; Wyrd → Deciat, 138,1 al, 29 t).

export const FICHE_EVENTS = [
  'CarrierBuy', 'CarrierStats', 'CarrierLocation', 'CarrierJump', 'CarrierJumpRequest', 'CarrierJumpCancelled', 'CarrierDepositFuel',
  'CarrierFinance', 'CarrierBankTransfer', 'CarrierCrewServices', 'CarrierTradeOrder', 'CarrierDockingPermission', 'CarrierNameChanged',
  'CarrierDecommission', 'CarrierCancelDecommission',
];

export const UPKEEP_BASE = 5_000_000;
export const UPKEEP_PER_JUMP = 100_000;
export const FUEL_CAPACITY = 1000;
export const MAX_JUMP_LY = 500;

/** Services, dans l'ordre d'affichage : entretien par semaine, en service et en pause. Les trois premiers sont offerts. */
export const SERVICES = Object.freeze({
  Captain: { name: 'Capitaine', active: 0, paused: 0 },
  Commodities: { name: 'Marché', active: 0, paused: 0 },
  CarrierFuel: { name: 'Dépôt de tritium', active: 0, paused: 0 },
  Refuel: { name: 'Ravitaillement', active: 1_500_000, paused: 750_000 },
  Repair: { name: 'Réparation', active: 1_500_000, paused: 750_000 },
  Rearm: { name: 'Réarmement', active: 1_500_000, paused: 750_000 },
  Shipyard: { name: 'Chantier naval', active: 6_500_000, paused: 1_800_000 },
  Outfitting: { name: 'Équipement', active: 5_000_000, paused: 1_500_000 },
  VoucherRedemption: { name: 'Bureau de primes', active: 1_850_000, paused: 850_000 },
  Exploration: { name: 'Universal Cartographics', active: 1_850_000, paused: 700_000 },
  VistaGenomics: { name: 'Vista Genomics', active: 1_500_000, paused: 700_000 },
  PioneerSupplies: { name: 'Pioneer Supplies', active: 5_000_000, paused: 1_500_000 },
  Bartender: { name: 'Bar', active: 1_750_000, paused: 1_250_000 },
  BlackMarket: { name: 'Entrepôt sécurisé', active: 2_000_000, paused: 1_250_000 },
});

const WEEK_MS = 7 * 86_400_000;
const num = (v) => (Number.isFinite(v) ? v : null);
const text = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);

/** Dernier prélèvement de l'entretien : le jeudi à 7 h UTC, à cette heure ou avant. */
export function weekStart(now = Date.now()) {
  const d = new Date(now);
  const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 7);
  const back = (d.getUTCDay() - 4 + 7) % 7; // jours depuis jeudi
  const start = t - back * 86_400_000;
  return start > now ? start - WEEK_MS : start;
}

/** Tritium d'un saut de « ly » années-lumière, soute occupée « used » t et réservoir « fuel » t. */
export function jumpFuel(ly, used, fuel) {
  return Math.ceil(5 + (ly * (25_000 + used + fuel)) / 200_000 - 1e-9);
}

/** Sauts à portée maximale que le réservoir permet, et distance totale (le dernier saut, plus court, compris). */
export function fuelRange(fuel, used, maxLy = MAX_JUMP_LY) {
  let left = fuel;
  let jumps = 0;
  while (jumps < 100) {
    const cost = jumpFuel(maxLy, used, left);
    if (cost > left) break;
    left -= cost;
    jumps += 1;
  }
  const last = left > 5 ? Math.min(maxLy, Math.floor(((left - 5) * 200_000) / (25_000 + used + left))) : 0;
  return { jumps, range: jumps * maxLy + last };
}

export class CarrierFiche {
  constructor() {
    this.c = null; // le porte-vaisseaux personnel (CarrierType « FleetCarrier »), ou null
  }

  /** L'événement concerne-t-il le porte-vaisseaux personnel ? Le premier vu (achat ou état) fixe lequel. */
  own(ev) {
    if (ev.CarrierType && ev.CarrierType !== 'FleetCarrier') return false;
    const id = ev.CarrierID;
    if (!Number.isSafeInteger(id)) return false;
    if (!this.c || this.c.id !== id) {
      // Un nouvel identifiant n'est adopté que sur une preuve de propriété (achat, état complet)
      if (ev.CarrierType !== 'FleetCarrier' || !['CarrierBuy', 'CarrierStats'].includes(ev.event)) return false;
      this.c = {
        id, name: null, callsign: null, dockingAccess: null, allowNotorious: null, pendingDecommission: false, bought: null,
        location: null, request: null, jumps: [], fuel: null, jumpRange: null, space: null, finance: null, crew: new Map(),
        orders: new Map(), statsAt: null, updatedAt: null,
      };
    }
    return true;
  }

  moved(system, body, at) {
    const c = this.c;
    if (!text(system)) return;
    if (c.location && c.location.system !== system) c.jumps.push(at);
    if (!c.location || c.location.system !== system) c.location = { system, body: null, since: at };
    const b = text(body) ?? (c.request?.system === system ? c.request.body : null);
    if (b && b !== system) c.location.body = b;
    if (c.request?.system === system && Date.parse(at) >= Date.parse(c.request.departure) - 60_000) c.request = null;
  }

  /** Un événement du journal ; rend vrai si la fiche a changé. */
  apply(ev) {
    const at = typeof ev?.timestamp === 'string' ? ev.timestamp : null;
    if (!at) return false;
    if (ev.event === 'CarrierJump') {
      // À bord pendant le saut : pas de CarrierID, le MarketID de la station (absent à pied)
      if (!this.c || ev.MarketID !== this.c.id) return false;
      this.moved(ev.StarSystem, ev.Body, at);
      this.c.updatedAt = at;
      return true;
    }
    if (!this.own(ev)) return false;
    const c = this.c;
    switch (ev.event) {
      case 'CarrierBuy':
        c.bought = { at, price: num(ev.Price), system: text(ev.Location) };
        c.callsign = text(ev.Callsign) ?? c.callsign;
        this.moved(ev.Location, null, at);
        break;
      case 'CarrierStats': {
        Object.assign(c, {
          name: text(ev.Name) ?? c.name, callsign: text(ev.Callsign) ?? c.callsign, dockingAccess: text(ev.DockingAccess),
          allowNotorious: ev.AllowNotorious === true, pendingDecommission: ev.PendingDecommission === true,
          fuel: num(ev.FuelLevel), jumpRange: num(ev.JumpRangeCurr), statsAt: at,
        });
        const s = ev.SpaceUsage;
        if (s) c.space = { total: num(s.TotalCapacity), crew: num(s.Crew), cargo: num(s.Cargo), reserved: num(s.CargoSpaceReserved), shipPacks: num(s.ShipPacks), modulePacks: num(s.ModulePacks), free: num(s.FreeSpace) };
        if (ev.Finance) this.money(ev.Finance, at);
        if (Array.isArray(ev.Crew)) {
          c.crew = new Map(ev.Crew.filter((x) => x?.Activated && text(x.CrewRole)).map((x) => [x.CrewRole, { enabled: x.Enabled !== false, crewName: text(x.CrewName) }]));
        }
        break;
      }
      case 'CarrierLocation':
        this.moved(ev.StarSystem, null, at);
        break;
      case 'CarrierJumpRequest':
        c.request = {
          system: text(ev.SystemName), body: text(ev.Body),
          departure: ev.DepartureTime || new Date(Date.parse(at) + 15 * 60_000).toISOString(), requestedAt: at,
        };
        break;
      case 'CarrierJumpCancelled':
        c.request = null;
        break;
      case 'CarrierDepositFuel':
        if (num(ev.Total) == null) return false;
        c.fuel = ev.Total;
        break;
      case 'CarrierFinance':
        this.money(ev, at);
        break;
      case 'CarrierBankTransfer': {
        const balance = num(ev.CarrierBalance);
        if (balance == null) return false;
        const f = c.finance ?? { balance: 0, reserve: 0, available: 0, reservePercent: null, taxes: [] };
        c.finance = { ...f, available: f.available == null ? null : Math.max(0, f.available + balance - (f.balance ?? 0)), balance, at };
        break;
      }
      case 'CarrierCrewServices': {
        const role = text(ev.CrewRole);
        if (!role) return false;
        const cur = c.crew.get(role) ?? { enabled: true, crewName: null };
        if (ev.Operation === 'Deactivate') c.crew.delete(role);
        else c.crew.set(role, { enabled: ev.Operation === 'Pause' ? false : ev.Operation === 'Resume' || ev.Operation === 'Activate' ? true : cur.enabled, crewName: text(ev.CrewName) ?? cur.crewName });
        break;
      }
      case 'CarrierTradeOrder': {
        const key = text(ev.Commodity);
        if (!key) return false;
        if (ev.CancelTrade === true) c.orders.delete(key);
        else c.orders.set(key, { commodity: key, name: text(ev.Commodity_Localised) ?? key, buy: num(ev.PurchaseOrder), sell: num(ev.SaleOrder), price: num(ev.Price), blackMarket: ev.BlackMarket === true, at });
        break;
      }
      case 'CarrierDockingPermission':
        c.dockingAccess = text(ev.DockingAccess) ?? c.dockingAccess;
        c.allowNotorious = ev.AllowNotorious === true;
        break;
      case 'CarrierNameChanged':
        c.name = text(ev.Name) ?? c.name;
        c.callsign = text(ev.Callsign) ?? c.callsign;
        break;
      case 'CarrierDecommission':
        c.pendingDecommission = true;
        break;
      case 'CarrierCancelDecommission':
        c.pendingDecommission = false;
        break;
      default:
        return false;
    }
    c.updatedAt = at;
    return true;
  }

  money(f, at) {
    const taxes = Object.entries(f).filter(([k, v]) => k.startsWith('TaxRate_') && Number.isFinite(v)).map(([k, v]) => ({ service: k.slice(8), rate: v }));
    this.c.finance = { balance: num(f.CarrierBalance), reserve: num(f.ReserveBalance), available: num(f.AvailableBalance), reservePercent: num(f.ReservePercent), taxes, at };
  }

  /** Entretien par semaine, sauts de la semaine en cours, et semaines que le solde paie. */
  upkeep(now = Date.now()) {
    const c = this.c;
    const services = [...c.crew].map(([role, s]) => {
      const ref = SERVICES[role];
      return { role, name: ref?.name ?? role, enabled: s.enabled, crewName: s.crewName, cost: ref ? (s.enabled ? ref.active : ref.paused) : null };
    }).sort((a, b) => Object.keys(SERVICES).indexOf(a.role) - Object.keys(SERVICES).indexOf(b.role));
    const weekly = UPKEEP_BASE + services.reduce((s, x) => s + (x.cost ?? 0), 0);
    const start = weekStart(now);
    const jumpsThisWeek = c.jumps.filter((t) => Date.parse(t) >= start).length;
    const balance = c.finance?.balance;
    const nextPayment = start + WEEK_MS;
    // Le prochain prélèvement compte les sauts de la semaine ; les suivants, l'entretien seul
    const first = weekly + jumpsThisWeek * UPKEEP_PER_JUMP;
    const weeks = balance == null ? null : balance < first ? 0 : 1 + Math.floor((balance - first) / weekly);
    return {
      base: UPKEEP_BASE, services, weekly, jumpsThisWeek, jumpsCost: jumpsThisWeek * UPKEEP_PER_JUMP, thisWeek: first,
      nextPayment: new Date(nextPayment).toISOString(), weeks,
      paidUntil: weeks ? new Date(nextPayment + (weeks - 1) * WEEK_MS).toISOString() : null,
    };
  }

  /** La fiche, ou null sans porte-vaisseaux connu. */
  view(now = Date.now()) {
    const c = this.c;
    if (!c) return null;
    const used = c.space?.total != null && c.space.free != null ? c.space.total - c.space.free : null;
    const request = c.request && now <= Date.parse(c.request.departure) + 2 * 60_000 ? c.request : null;
    return {
      id: c.id, name: c.name, callsign: c.callsign, dockingAccess: c.dockingAccess, allowNotorious: c.allowNotorious,
      pendingDecommission: c.pendingDecommission, bought: c.bought, location: c.location, jump: request,
      fuel: c.fuel == null ? null : {
        level: c.fuel, capacity: FUEL_CAPACITY, jumpRange: c.jumpRange ?? MAX_JUMP_LY,
        ...(used == null ? { maxJumpCost: null, jumps: null, range: null } : { maxJumpCost: jumpFuel(c.jumpRange ?? MAX_JUMP_LY, used, c.fuel), ...fuelRange(c.fuel, used, c.jumpRange ?? MAX_JUMP_LY) }),
      },
      space: c.space, finance: c.finance, upkeep: this.upkeep(now),
      orders: [...c.orders.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr')),
      statsAt: c.statsAt, updatedAt: c.updatedAt,
    };
  }
}

export function buildFiche(events) {
  const f = new CarrierFiche();
  for (const ev of events) f.apply(ev);
  return f;
}
