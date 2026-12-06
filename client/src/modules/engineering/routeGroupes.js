// Itinéraire, vue courte : les tâches d'une escale regroupées par travail identique (« 7 × Booster de boucliers :
// Résistance augmentée G1→G5 + effet Armature renforcée »), le résumé d'une escale en une ligne, et les tâches à
// distance regroupées de la même façon. Données pures : testé seul.

import { gradesSpan } from './routeView.js';

/** Nom d'un module sans classe ni note : « 0A Booster de boucliers » → « Booster de boucliers ». */
export const sansClasse = (label) => String(label || '').replace(/^\d+[A-I]\s+/, '');

const estFait = (done, id) => done?.[id] === 'fait';

/**
 * Travaux d'une escale : un par module (grades et effet réunis), puis les modules au travail identique réunis.
 * @param {object[]} tasks tâches de l'escale (kind : 'grades', 'effet', 'reference')
 * @param {object} done état en direct (id de tâche → 'fait', 'en-cours')
 * @returns {{ lignes: { cle, module, modif, grades, effet, nombre, faits, appl }[], references: object[], total: number, faits: number }}
 */
export function travaux(tasks = [], done = {}) {
  const parModule = new Map();
  const references = [];
  for (const t of tasks) {
    if (t.kind === 'reference') {
      references.push(t);
      continue;
    }
    const k = `${t.planId}/${t.slot}`;
    if (!parModule.has(k)) parModule.set(k, { module: t.labels?.moduleLabel ?? t.label, modif: null, grades: '', effet: null, appl: 0, fait: true });
    const m = parModule.get(k);
    if (t.kind === 'effet') m.effet = t.labels?.experimentalLabel ?? t.experimental ?? 'effet';
    else {
      m.modif = t.labels?.blueprintLabel ?? t.blueprint;
      m.grades = gradesSpan(t.grades);
      m.appl += t.rolls || 0;
    }
    if (!estFait(done, t.id)) m.fait = false;
  }
  const groupes = new Map();
  for (const m of parModule.values()) {
    const cle = [m.module, m.modif ?? '', m.grades, m.effet ?? ''].join('|');
    if (!groupes.has(cle)) groupes.set(cle, { cle, module: m.module, modif: m.modif, grades: m.grades, effet: m.effet, nombre: 0, faits: 0, appl: 0 });
    const g = groupes.get(cle);
    g.nombre += 1;
    g.appl += m.appl;
    if (m.fait) g.faits += 1;
  }
  const lignes = [...groupes.values()];
  return { lignes, references, total: parModule.size, faits: [...parModule.values()].filter((m) => m.fait).length };
}

/** « 7 × 0A Booster de boucliers : Résistance augmentée G1→G5 + effet Armature renforcée ». */
export function texteTravail(l) {
  const quoi = [l.modif ? `${l.modif} ${l.grades}`.trim() : null, l.effet ? `effet ${l.effet}` : null].filter(Boolean).join(' + ');
  return `${l.nombre > 1 ? `${l.nombre} × ` : ''}${l.module} : ${quoi}`;
}

/** Résumé d'une escale en une ligne : « 7 Booster de boucliers · 1 Générateur de boucliers bi-tissés » (3 types au plus). */
export function resumeEscale(tasks = []) {
  const parType = new Map();
  const vus = new Set();
  for (const t of tasks) {
    if (t.kind === 'reference') continue;
    const k = `${t.planId}/${t.slot}`;
    if (vus.has(k)) continue;
    vus.add(k);
    const nom = sansClasse(t.labels?.moduleLabel ?? t.label);
    parType.set(nom, (parType.get(nom) || 0) + 1);
  }
  const tri = [...parType].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr'));
  const vus3 = tri.slice(0, 3).map(([nom, n]) => `${n} ${nom}`);
  const reste = tri.slice(3).reduce((a, [, n]) => a + n, 0);
  if (!vus3.length) return tasks.some((t) => t.kind === 'reference') ? 'Monter son rang pour une référence' : '';
  return vus3.join(' · ') + (reste ? ` · + ${reste} ${reste > 1 ? 'autres' : 'autre'}` : '');
}

/**
 * Tâches à distance regroupées : même module, même modification, même ingénieur, même moment.
 * @returns {{ cle, texte, quand, nombre, faits }[]}
 */
export function groupesDistance(remote = [], done = {}, names = new Map()) {
  const groupes = new Map();
  for (const t of remote) {
    const qui = t.labels?.engineerName ?? names.get(t.engineer) ?? 'un ingénieur';
    const avant = t.split && t.continuesAt != null ? t.continuesAt : t.before ?? null;
    const module = t.labels?.moduleLabel ?? t.label;
    const modif = `${t.labels?.blueprintLabel ?? t.blueprint} ${gradesSpan(t.grades)}`.trim();
    const cle = [module, modif, qui, avant ?? ''].join('|');
    if (!groupes.has(cle)) groupes.set(cle, { cle, module, modif, qui, avant, nombre: 0, faits: 0 });
    const g = groupes.get(cle);
    g.nombre += 1;
    if (estFait(done, t.id)) g.faits += 1;
  }
  return [...groupes.values()].map((g) => ({
    cle: g.cle,
    texte: `${g.nombre > 1 ? `${g.nombre} × ` : ''}${g.module} : ${g.modif}`,
    quand: `épingle chez ${g.qui}${g.avant != null ? ` · avant l’escale ${g.avant}` : ''}`,
    nombre: g.nombre,
    faits: g.faits,
  }));
}

/**
 * Carte du trajet (core/carteRoute/RouteMap.jsx) : le départ, puis une étape par escale. L'escale en cours est la
 * première qui a encore du travail ; le vaisseau y est quand la position du joueur est dans son système, sinon il est
 * en route depuis la précédente.
 * @param {object[]} stops escales dans l'ordre ; engs : id → { name, system, systemAddress }
 * @returns {{ steps, progress: { index, frac }, enRoute, legende, fini }}
 */
export function carteTrajet(stops = [], { engs = new Map(), done = {}, depart = '', position = null } = {}) {
  const etats = stops.map((s) => {
    const t = travaux(s.tasks, done);
    const reste = t.total - t.faits + t.references.length;
    return { fini: reste === 0, frac: t.total ? t.faits / t.total : 0 };
  });
  const steps = [{ name: depart || 'Départ', lignes: ['Départ', depart || ''], titre: `Départ : ${depart}` }, ...stops.map((s) => {
    const e = engs.get(s.engineer);
    return { name: e?.system ?? String(s.engineer), lignes: [e?.name ?? '?', e?.system ?? ''], titre: `${s.n}. ${e?.name ?? ''} · ${e?.system ?? ''}` };
  })];
  const k = etats.findIndex((x) => !x.fini);
  if (k < 0) return { steps, progress: { index: steps.length, frac: 1 }, enRoute: false, legende: stops.length ? 'TOUTES LES ESCALES SONT FAITES' : '', fini: true };
  const e = engs.get(stops[k].engineer);
  const surPlace = position?.systemAddress != null && e?.systemAddress === position.systemAddress;
  const nom = (e?.name ?? '').toUpperCase();
  return {
    steps,
    progress: { index: k + 1, frac: etats[k].frac },
    enRoute: !surPlace,
    legende: surPlace ? `CHEZ ${nom} · ${Math.round(etats[k].frac * 100)} %` : `PROCHAINE ESCALE : ${nom} · ${(e?.system ?? '').toUpperCase()}`,
    fini: false,
  };
}
