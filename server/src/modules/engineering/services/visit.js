// Fiche « Chez l'ingénieur » (itinéraire, lot 3) : à quai à la base d'un ingénieur qui a des tâches pour tes plans
// validés, « ici tu dois faire ça, ça, ça, et ça te coûte ça », cochée en direct à chaque application, avec le choix du
// plan à la main et les alertes (modification qui efface des grades ou un effet, application sur un autre module).
//
// Version simple, sans suivi des modules d'un vaisseau à l'autre ni des entrepôts : les tâches viennent du dernier
// itinéraire calculé (engineering-route.json : escales, tâches, matériaux, libellés). L'état d'un module est lu sur le
// vaisseau du plan ; si tu pilotes un autre vaisseau (modules montés dessus pour sauter plus loin), le même module à bord
// du vaisseau piloté est pris à la place, et la fiche le dit. Rien n'est écrit sur le disque : tout tient jusqu'au départ.
//
// Ouverture de la fenêtre en jeu, toutes ces conditions : un événement en direct (jamais à la seule relecture du
// journal), à quai, base d'un ingénieur reconnue (MarketID, sinon nom de station et système), au moins une tâche chez lui
// pour un plan validé et non modifié du dernier itinéraire, pas fermée par ✕ pendant cet amarrage. Fermeture : départ,
// chargement de partie, arrêt du jeu, mort.
//
// Deux cas où elle s'ouvre pour prévenir : un plan de l'itinéraire a changé depuis sa validation (la fiche ne peut plus
// le suivre : elle le dit et propose de le revalider, au lieu de rester fermée sans un mot) ; un départ alors qu'il reste
// des modules à faire ici sur le vaisseau piloté (elle reste ouverte, bandeau rouge, jusqu'au saut ou à ✕).
//
// Erreurs signalées après une application (checkCraft) : modification ou effet posé sur un module du plan qui n'est pas
// celui du plan, grade au-delà du plan, grades ou effet effacés, application sur un module que rien ne vise ici.

import { dockOf, hostOf } from './workshop.js';
import { fingerprintOf } from './validation.js';
import { apparierCibles, replacerTaches } from './appariement.js';
import { moduleNeeds } from './calc.js';

export const VISIT_PAGE = 'engineering-visit';
export const VISIT_EVENTS = ['Docked', 'Undocked', 'Location', 'LoadGame', 'Shutdown', 'Died', 'EngineerCraft', 'Loadout', 'ShipyardSwap'];
const LEAVE = new Set(['Undocked', 'LoadGame', 'Shutdown', 'Died']);
// Changement de système : la fiche gardée ouverte après un départ avec du travail restant se ferme
const JUMP = new Set(['FSDJump', 'CarrierJump']);
const DONE_QUALITY = 0.99;
const MAX_ALERTS = 20;

const low = (v) => String(v ?? '').toLowerCase();
// Même modification : le journal et les données de référence ne la nomment pas toujours pareil (« weapon_overcharged »
// et « MC_Overcharged ») ; sur un même module, la fin du nom suffit.
const fin = (b) => low(b).split('_').pop();
const sameBp = (a, b) => Boolean(a) && Boolean(b) && (low(a) === low(b) || fin(a) === fin(b));

/** État d'un grade g du plan B sur un module : fait, en cours (qualité partielle), à faire. */
export function gradeState(cur, blueprint, g) {
  if (!cur || !sameBp(cur.blueprint, blueprint)) return 'a-faire';
  if (cur.grade > g || (cur.grade === g && cur.quality >= DONE_QUALITY)) return 'fait';
  if (cur.grade === g) return 'en-cours';
  return 'a-faire';
}

/** Effet : fait, à faire, ou verrouillé tant que le module ne porte pas le plan B (le poser serait effacé, R7). */
export function effectState(cur, blueprint, experimental) {
  if (cur && low(cur.experimental) === low(experimental)) return 'fait';
  if (!cur || !sameBp(cur.blueprint, blueprint) || !(cur.grade >= 1)) return 'verrouille';
  return 'a-faire';
}

/** Ce que l'application de B efface sur ce module (R7), ou null. */
export function replaces(cur, blueprint) {
  if (!cur?.blueprint || sameBp(cur.blueprint, blueprint)) return null;
  if (!(cur.grade > 0) && !cur.experimental) return null;
  return { blueprint: cur.blueprint, grade: cur.grade, experimental: cur.experimental, experimentalLabel: cur.experimentalLabel, engineer: cur.engineer };
}

export class Visit {
  /**
   * @param svc EngineeringService (flotte, itinéraire, plans, inventaire, données des ingénieurs)
   * @param o.overlay ctx.overlay (setExtra) ; o.broadcast diffusion temps réel
   */
  constructor(svc, { overlay = null, broadcast = () => {}, delayMs = 250 } = {}) {
    this.svc = svc;
    this.overlay = overlay;
    this.broadcast = broadcast;
    this.delayMs = delayMs;
    this.reset();
    this.live = false;
    this.lastKey = null;
    this.timer = null;
    this.open = false;
  }

  reset() {
    this.dock = null;
    this.closed = false;
    this.manualPlan = null;
    this.alerts = [];
    this.crafts = 0;
    this.nextAlert = 1;
    this.depart = null; // { at } : parti avec du travail restant ici
    this.reste = 0; // modules à bord du vaisseau piloté qui ont encore du travail ici
    this.lastTasks = [];
  }

  /**
   * Amarrage connu à la relecture du journal (serveur relancé à quai) : la fiche le reprend, sans s'ouvrir avant le
   * premier événement en direct.
   */
  seed(dock) {
    if (this.live || this.dock || !dock) return;
    this.dock = dock;
  }

  /** Événement du journal en direct. À appeler AVANT que la flotte n'applique l'événement (état d'avant pour les alertes). */
  onEvent(ev) {
    if (!ev || typeof ev !== 'object') return;
    this.live = true;
    if (ev.event === 'Docked' || (ev.event === 'Location' && ev.Docked)) {
      this.reset();
      this.dock = dockOf(ev);
    } else if (ev.event === 'Undocked' && this.dock && !this.closed && this.reste > 0) {
      // Départ avec du travail restant : la fiche reste, pour le dire
      this.depart = { at: typeof ev.timestamp === 'string' ? ev.timestamp : null };
    } else if (ev.event === 'Location' || LEAVE.has(ev.event) || (JUMP.has(ev.event) && (this.depart || !this.dock))) {
      this.reset();
    } else if (ev.event === 'EngineerCraft' && this.dock) {
      this.crafts += 1;
      this.checkCraft(ev);
    }
    this.schedule();
  }

  host() {
    return this.dock && this.svc.engIdx ? hostOf(this.dock, this.svc.engIdx) : null;
  }

  /**
   * Module à l'emplacement `slot` (clé du plan) d'un vaisseau, ou null. commanderId : commandant du vaisseau (celui du
   * plan ; undefined : le commandant chargé), un ShipID n'étant unique que pour un commandant.
   */
  slotOf(shipType, shipId, slot, commanderId = undefined) {
    try {
      return this.svc.shipSlots(shipType, shipId, commanderId).find((s) => s.key === slot) || null;
    } catch {
      return null;
    }
  }

  /** ShipID du plan s'il vise un vaisseau du commandant chargé, sinon null (vaisseau d'un autre compte). */
  planShip(plan) {
    return typeof this.svc.ownShipId === 'function' ? this.svc.ownShipId(plan) : plan.shipId ?? null;
  }

  /** Vaisseau piloté : { shipId, shipType } d'après la flotte (celle du commandant chargé). */
  piloted() {
    const id = this.svc.fleet?.currentShipId;
    const s = id != null ? this.svc.fleet.ships.get(id) : null;
    return s ? { shipId: s.shipId, shipType: s.type, name: s.name || null } : null;
  }

  /**
   * Module d'une tâche : sur le vaisseau du plan ; si tu en pilotes un autre et qu'il porte à un emplacement de même
   * groupe le même module (même objet), c'est celui-là (modules montés sur un autre vaisseau).
   */
  moduleOf(plan, slot, targetModule) {
    const pil = this.piloted();
    const own = this.slotOf(plan.shipType, plan.shipId, slot, plan.commanderId ?? null);
    const mine = this.planShip(plan); // même numéro chez un autre commandant : pas le vaisseau piloté
    if (pil && pil.shipId !== mine && targetModule) {
      try {
        const there = this.svc.shipSlots(pil.shipType, pil.shipId).find((s) => s.current && low(s.current.module) === low(targetModule));
        if (there) return { cur: there.current, aboard: 'pilote', slot: there.journalSlot || there.key };
      } catch {
        // vaisseau piloté inconnu des données de référence : on reste sur celui du plan
      }
    }
    return { cur: own?.current || null, aboard: pil && mine != null && pil.shipId === mine ? 'plan' : 'ailleurs', slot: own?.journalSlot || slot };
  }

  /** Alertes d'une application (état du module d'avant). */
  checkCraft(ev) {
    const pil = this.piloted();
    if (!pil) return;
    let slots;
    try {
      slots = this.svc.shipSlots(pil.shipType, pil.shipId);
    } catch {
      return;
    }
    const before = slots.find((s) => low(s.journalSlot) === low(ev.Slot))?.current || null;
    const posed = ev.BlueprintName;
    const tasks = this.lastTasks || [];
    // Tâches d'ici pour ce module : par son emplacement à bord ; à défaut par son type (module monté ailleurs)
    const ici = tasks.filter((t) => t.aboard !== 'ailleurs' && t.journalSlot && low(t.journalSlot) === low(ev.Slot) && (!before || !t.module || low(t.module) === low(before.module)));
    const vises = ici.length ? ici : tasks.filter((t) => before && low(t.module) === low(before.module));
    const planned = vises.find((t) => sameBp(t.blueprint, posed));
    const label = (bp) => this.svc.ref?.blueprintLabel?.(this.svc.ref.blueprintKey?.(bp) || bp) || bp;
    const effet = (x) => this.svc.ref?.specialLabel?.(x) || x;
    const nom = ici[0]?.moduleLabel || before?.label || ev.Slot;
    // Entre modules identiques, la modification n'est pas liée à l'emplacement : celle-ci n'est une erreur que si le plan
    // n'en veut pas une de plus sur ce type de module
    const cibles = ici.length ? [...(this.cibles?.get(ici[0].planId)?.values() || [])].filter((t) => before && low(t.module) === low(before.module)) : [];
    const voulues = cibles.filter((t) => sameBp(t.blueprint, posed)).length;
    const portees = slots.filter((s) => before && low(s.current?.module) === low(before.module) && sameBp(s.current.blueprint, posed)).length;
    // Autre modification que celle du plan sur un module du plan (emplacement reconnu seulement : jamais sur un doute)
    const autre = ici.length && !planned && voulues <= portees ? ici[0] : null;
    const prevu = autre ? ` Le plan prévoit ${label(autre.blueprint)}.` : '';
    const lost = replaces(before, posed);
    if (lost) {
      if (planned) this.alert('remplace-prevu', `✓ ${label(posed)} posé : ${label(lost.blueprint)} G${lost.grade}${lost.experimentalLabel ? ` et « ${lost.experimentalLabel} »` : ''} remplacés, comme prévu.`);
      else if (lost.experimental) this.alert('effet-efface', `⚠ Effet « ${lost.experimentalLabel || lost.experimental} » perdu : ${label(posed)} a remplacé ${label(lost.blueprint)} G${lost.grade}${lost.engineer ? ` (${lost.engineer})` : ''} sur ${ev.Slot}.${prevu}`);
      else this.alert('grades-effaces', `⚠ ${label(posed)} a remplacé ${label(lost.blueprint)} G${lost.grade}${lost.engineer ? ` (${lost.engineer})` : ''} sur ${ev.Slot} : ses grades sont perdus.${prevu}`);
    } else if (autre) this.alert('mauvaise-modif', `⚠ ${label(posed)} posé sur ${nom} : ce n’est pas la modification du plan.${prevu}`);
    // Grade au-delà du plan
    if (planned && Number.isInteger(ev.Level) && Number.isInteger(planned.top) && ev.Level > planned.top) {
      this.alert('grade-depasse', `⚠ G${ev.Level} appliqué sur ${nom} : le plan s’arrête au G${planned.top}.`);
    }
    // Effet expérimental qui n'est pas celui du plan
    const pose = ev.ApplyExperimentalEffect;
    const voulu = ici.find((t) => t.experimental)?.experimental || null;
    if (pose && ici.length && voulu && low(pose) !== low(voulu) && !cibles.some((t) => low(t.experimental) === low(pose))) {
      this.alert('mauvais-effet', `⚠ Effet « ${ev.ExperimentalEffect_Localised || effet(pose)} » posé sur ${nom} : le plan prévoit « ${effet(voulu)} ».`);
    }
    // Application sur un module qu'aucune tâche d'ici ne vise, alors qu'une tâche du même plan reste à faire
    const aimed = vises.length > 0;
    const open = tasks.find((t) => sameBp(t.blueprint, posed) && !t.done);
    if (!aimed && open) this.alert('autre-module', `⚠ Application sur ${ev.Slot} du vaisseau piloté : ce n'est pas le module du plan « ${open.planName} » (${open.label}).`);
  }

  /** Une alerte ; la même phrase n'est pas répétée (cinq applications de la même erreur : une alerte). */
  alert(kind, text) {
    if (this.alerts.some((a) => a.text === text)) return;
    this.alerts.push({ id: `a${this.nextAlert++}`, kind, text, at: new Date().toISOString() });
    if (this.alerts.length > MAX_ALERTS) this.alerts.splice(0, this.alerts.length - MAX_ALERTS);
  }

  dismiss(id) {
    const before = this.alerts.length;
    this.alerts = this.alerts.filter((a) => a.id !== id);
    if (this.alerts.length !== before) this.schedule();
    return { ok: true };
  }

  close() {
    this.closed = true;
    this.schedule();
    return { ok: true };
  }

  async choosePlan(planId) {
    this.manualPlan = planId == null ? null : Number(planId);
    this.schedule();
    return this.state();
  }

  /** État complet de la fiche (GET /visit). */
  async state() {
    const dock = this.dock;
    const host = this.host();
    const base = { dock, host, open: false, reason: null, plans: [], planId: null, manual: this.manualPlan != null, modules: [], cost: null, alerts: this.alerts, done: null, piloted: this.piloted(), stale: [], depart: null };
    this.reste = 0;
    if (!dock) return { ...base, reason: 'pas à quai' };
    if (!host) return { ...base, reason: 'pas une base d’ingénieur' };
    const result = this.svc.itin?.route.read().result;
    const stops = (result?.parts || []).flatMap((p) => p.stops || []).filter((s) => s.engineer === host.id);
    if (!stops.length) {
      this.lastTasks = [];
      return { ...base, reason: result ? 'sans tâche' : 'aucun itinéraire calculé' };
    }
    const plans = await this.svc.prisma.engineeringPlan.findMany({ include: { modules: true } });
    const byId = new Map(plans.map((p) => [p.id, p]));
    const validated = this.svc.itin.validated.read().plans;
    const ok = (id) => byId.has(id) && Object.hasOwn(validated, String(id)) && validated[String(id)].fingerprint === fingerprintOf(byId.get(id));
    const ici = stops.flatMap((s) => s.tasks || []).filter((t) => t.planId != null && (t.kind === 'grades' || t.kind === 'effet'));
    const tasks = ici.filter((t) => ok(t.planId));
    // Plans de l'itinéraire modifiés depuis leur validation : plus suivis, et la fiche le dit
    const stale = [...new Set(ici.filter((t) => byId.has(t.planId) && !ok(t.planId) && Object.hasOwn(validated, String(t.planId))).map((t) => t.planId))]
      .map((id) => ({ planId: id, name: byId.get(id).name }));
    if (!tasks.length) {
      this.lastTasks = [];
      if (!stale.length) return { ...base, reason: 'sans tâche' };
      const open = this.live && !this.closed;
      return { ...base, stale, open, reason: 'plan modifié' };
    }
    const planIds = [...new Set(tasks.map((t) => t.planId))];
    const pil = this.piloted();
    const chosen = (this.manualPlan != null && planIds.includes(this.manualPlan) && this.manualPlan)
      || planIds.find((id) => this.planShip(byId.get(id)) != null && this.planShip(byId.get(id)) === pil?.shipId)
      || planIds[0];
    const plan = byId.get(chosen);
    const label = (bp) => this.svc.ref?.blueprintLabel?.(this.svc.ref.blueprintKey?.(bp) || bp) || bp;
    const all = [];
    const modules = [];
    // Cibles de chaque plan, appariées comme l'itinéraire (emplacements équivalents : l'ordre ne compte pas)
    const cibles = new Map();
    const vers = new Map(); // plan → (emplacement d'une tâche de l'itinéraire → emplacement d'aujourd'hui)
    const partout = [...(result.parts || []).flatMap((x) => x.stops || []).flatMap((s) => s.tasks || []), ...(result.remote || [])];
    const preparer = (p) => {
      if (cibles.has(p.id)) return;
      let slots = [];
      try {
        slots = this.svc.shipSlots(p.shipType, p.shipId, p.commanderId ?? null);
      } catch {
        // vaisseau inconnu des données de référence : cibles telles qu'enregistrées
      }
      cibles.set(p.id, apparierCibles(slots, new Map(p.modules.map((m) => [m.slot, m]))));
      vers.set(p.id, replacerTaches(partout.filter((x) => x.planId === p.id), cibles.get(p.id), slots));
    };
    this.cibles = cibles;
    const restes = new Map(); // module → ce qu'il lui reste à recevoir ici (pour le coût)
    for (const t of tasks) {
      const p = byId.get(t.planId);
      preparer(p);
      // Itinéraire calculé avant un échange entre modules identiques : la tâche suit sa cible
      const slot = vers.get(p.id).get(t.slot) ?? t.slot;
      const target = cibles.get(p.id).get(slot) || null;
      const where = this.moduleOf(p, slot, target?.module);
      const cur = where.cur;
      const r = restes.get(`${p.id}/${slot}`) || { module: target?.module || cur?.module || null, blueprint: t.blueprint, grp: t.grp ?? null, cur, top: null, effet: null };
      if (t.kind === 'grades') r.top = t.grades?.at(-1) ?? null;
      else r.effet = t.experimental || null;
      if (t.planId === chosen) restes.set(`${p.id}/${slot}`, r);
      const row = {
        planId: t.planId, planName: p.name, slot, module: target?.module || null, blueprint: t.blueprint, label: t.label || t.slot,
        moduleLabel: t.labels?.moduleLabel || null, journalSlot: where.slot, aboard: where.aboard,
        experimental: target?.experimental || null, top: Number.isInteger(target?.grade) ? target.grade : null,
      };
      if (t.kind === 'grades') {
        const grades = (t.grades || []).map((g) => ({ grade: g, state: gradeState(cur, t.blueprint, g) }));
        row.done = grades.every((g) => g.state === 'fait');
        if (t.planId === chosen) {
          modules.push({ ...row, kind: 'grades', aboard: where.aboard, journalSlot: where.slot, blueprintLabel: t.labels?.blueprintLabel || label(t.blueprint), grades, rolls: t.rolls ?? null, done: row.done, replaces: replaces(cur, t.blueprint), currentLabel: cur?.blueprint ? label(cur.blueprint) : null });
        }
      } else {
        const st = effectState(cur, t.blueprint, t.experimental);
        row.done = st === 'fait';
        if (t.planId === chosen) {
          modules.push({ ...row, kind: 'effet', aboard: where.aboard, journalSlot: where.slot, blueprintLabel: t.labels?.blueprintLabel || label(t.blueprint), experimental: t.experimental, experimentalLabel: t.labels?.experimentalLabel || t.experimental, state: st, done: row.done, replaces: replaces(cur, t.blueprint), currentLabel: cur?.blueprint ? label(cur.blueprint) : null });
        }
      }
      all.push(row);
    }
    this.lastTasks = all;
    // Modules à bord du vaisseau piloté qui ont encore du travail ici (un départ maintenant en laisserait)
    this.reste = new Set(all.filter((t) => !t.done && t.aboard !== 'ailleurs').map((t) => `${t.planId}/${t.slot}`)).size;
    // Coût : ce qu'il reste à payer ici pour le plan affiché (grades et effets pas encore faits, au rang 5), comparé à l'inventaire
    // d'aujourd'hui. Sans données de référence : les matériaux de l'escale tels que l'itinéraire les a calculés (ils
    // comptent alors aussi ce qui est déjà fait).
    const mats = new Map();
    const ref = this.svc.ref;
    let compte = false;
    if (typeof ref?.gradeComponents === 'function') {
      try {
        for (const r of restes.values()) {
          const porte = r.cur && sameBp(r.cur.blueprint, r.blueprint);
          const cible = { module: r.module, blueprint: r.blueprint, grade: r.top ?? (porte ? r.cur.grade : 0), experimental: r.effet };
          // Effet seul : le grade en place n'est pas à finir ici
          const cur = r.top == null && porte ? { ...r.cur, quality: 1 } : r.cur;
          for (const [key, need] of moduleNeeds(ref, cible, cur, r.grp).materials) {
            const x = mats.get(key) || { key, label: ref.materialLabel?.(key, this.svc.inventory?.items?.get(key)?.label) || key, need: 0 };
            x.need += need;
            mats.set(key, x);
          }
        }
        compte = true;
      } catch {
        mats.clear();
      }
    }
    if (!compte) {
      for (const s of stops) {
        for (const m of s.materials || []) {
          const x = mats.get(m.key) || { key: m.key, label: m.label || m.key, need: 0 };
          x.need += Number(m.need) || 0;
          mats.set(m.key, x);
        }
      }
    }
    const materials = [...mats.values()].filter((m) => m.need > 0).map((m) => {
      const owned = this.svc.inventory?.count?.(m.key) ?? 0;
      return { ...m, owned, missing: Math.max(0, m.need - owned) };
    });
    const doneCount = modules.filter((m) => m.done).length;
    const open = this.live && !this.closed;
    const shown = planIds.map((id) => ({ planId: id, name: byId.get(id).name, shipId: byId.get(id).shipId, tasks: all.filter((t) => t.planId === id).length, left: all.filter((t) => t.planId === id && !t.done).length }));
    return {
      ...base,
      stale,
      depart: this.depart ? { at: this.depart.at, reste: this.reste } : null,
      open,
      reason: open ? null : this.closed ? 'fermée' : 'jeu pas vu en marche',
      plans: shown,
      planId: chosen,
      planName: plan.name,
      planShipId: plan.shipId,
      modules,
      cost: { materials, missingCount: materials.filter((m) => m.missing > 0).length, reste: compte },
      done: { done: doneCount, total: modules.length, all: modules.length > 0 && doneCount === modules.length },
    };
  }

  /** Publication différée : fenêtre en jeu ouverte ou fermée, état diffusé s'il a changé. */
  schedule() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.publish().catch((err) => console.error(`Chez l'ingénieur : ${err.message}`)), this.delayMs);
    this.timer.unref?.();
  }

  async publish() {
    const s = await this.state();
    if (s.open !== this.open) {
      this.open = s.open;
      this.overlay?.setExtra?.(VISIT_PAGE, s.open);
    }
    const key = JSON.stringify(s);
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.broadcast('engineering:visit', s);
    }
    return s;
  }
}
