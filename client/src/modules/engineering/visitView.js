// Fiche « Chez l'ingénieur » côté interface : toutes les phrases de la fenêtre en jeu et de la page (fonctions pures,
// testées par visitView.test.js). L'état vient de GET /api/modules/engineering/visit (server/.../services/visit.js).

import { gradesSpan } from './routeView.js';

const nf = new Intl.NumberFormat('fr-FR');
const n = (v) => nf.format(v);

/** Titre : « 🔧 Chez Broo Tarquin » (ou « Chez l'ingénieur » sans hôte). */
export const visitTitle = (s) => (s?.host ? `🔧 Chez ${s.host.name}` : '🔧 Chez l’ingénieur');

/** Pourquoi rien n'est affiché (fenêtre fermée ou page). */
export function emptyText(s) {
  if (!s) return 'Chargement…';
  switch (s.reason) {
    case 'pas à quai': return 'Amarré nulle part.';
    case 'pas une base d’ingénieur': return 'Cette station n’est pas la base d’un ingénieur.';
    case 'aucun itinéraire calculé': return 'Rien de prévu ici : aucun itinéraire calculé (onglet Itinéraire).';
    case 'sans tâche': return `Rien de prévu chez ${s.host?.name || 'cet ingénieur'} pour les plans validés.`;
    default: return null;
  }
}

/** Ligne d'en-tête du plan affiché : « Plan « Krait chasse » » (+ « choisi à la main ») ; l'avancement est dans la barre. */
export function planLine(s) {
  if (!s?.planName) return '';
  return `Plan « ${s.planName} »${s.manual ? ' · choisi à la main' : ''}`;
}

/** Libellé d'un plan dans le choix : « Krait chasse (2 à faire) ». */
export const planOption = (p) => `${p.name} (${p.left ? `${p.left} à faire` : 'fait'})`;

/** Où est le module : vaisseau du plan, vaisseau piloté (modules montés dessus), ou ailleurs. */
export function aboardText(m) {
  if (m.aboard === 'pilote') return 'sur le vaisseau piloté';
  if (m.aboard === 'ailleurs') return 'pas à bord : amener le vaisseau du plan, ou monter ce module';
  return null;
}

/** Ligne d'une tâche de grades : « Efficace : G1 ✓ · ▸G2 · G3 » ; d'un effet : « Effet « Désossage » : à poser ». */
export function taskLine(m) {
  if (m.kind === 'grades') {
    const marks = m.grades.map((g) => (g.state === 'fait' ? `G${g.grade} ✓` : g.state === 'en-cours' ? `▸G${g.grade}` : `G${g.grade}`));
    return `${m.blueprintLabel} : ${marks.join(' · ')}`;
  }
  const st = m.state === 'fait' ? '✓ posé' : m.state === 'verrouille' ? `🔒 après le G1 de ${m.blueprintLabel} (sinon effacé)` : 'à poser';
  return `Effet « ${m.experimentalLabel} » : ${st}`;
}

/** Avertissement AVANT (R7) : ce que la 1re application efface, sans retour. */
export function replacesText(m) {
  const r = m.replaces;
  if (!r) return null;
  const what = `${m.currentLabel || r.blueprint} G${r.grade}${r.experimental ? ` + effet « ${r.experimentalLabel || r.experimental} »` : ''}`;
  return `⚠ Porte ${what}${r.engineer ? ` (${r.engineer})` : ''} : effacé au 1er G1 de ${m.blueprintLabel}, sans retour.`;
}

/** Coût : « Carbone 5 (tu en as 2, il en manque 3) ». */
export function costLine(x) {
  return x.missing > 0 ? `${x.label} ${n(x.need)} (en stock ${n(x.owned)}, manque ${n(x.missing)})` : `${x.label} ${n(x.need)} ✓`;
}

/** Bilan : tout est fait, ou combien de matériaux manquent. */
export function footText(s) {
  if (!s?.done) return '';
  if (s.depart) return 'Fermeture au prochain saut';
  if (s.done.all) return '✓ Tout est fait ici pour ce plan.';
  const miss = s.cost?.missingCount || 0;
  return miss ? `${miss} matériau${miss > 1 ? 'x' : ''} à compléter pour finir` : '';
}

/**
 * Travaux regroupés : grades et effet d'un même module réunis, puis les modules au travail identique réunis
 * (« 5 × 0A Booster de boucliers »). Un carré par module : fait, en cours, à faire.
 * @param {object[]} modules lignes de l'état (kind 'grades' | 'effet', une par tâche)
 * @returns {{ cle, nombre, faits, module, travail, etats: string[], ou: string|null, efface: string|null, verrou: string|null, enCours: string|null }[]}
 */
export function groupesVisite(modules = []) {
  const parModule = new Map();
  for (const m of modules) {
    const k = `${m.planId}/${m.slot}`;
    if (!parModule.has(k)) parModule.set(k, { nom: m.moduleLabel || m.label, modif: null, effet: null, pas: 0, pasFaits: 0, commence: false, enCours: null, ou: aboardText(m), efface: replacesText(m), verrou: null });
    const x = parModule.get(k);
    if (m.kind === 'grades') {
      x.modif = `${m.blueprintLabel} ${gradesSpan(m.grades.map((g) => g.grade))}`.trim();
      x.pas += m.grades.length;
      x.pasFaits += m.grades.filter((g) => g.state === 'fait').length;
      const suivant = m.grades.find((g) => g.state !== 'fait');
      if (m.grades.some((g) => g.state !== 'a-faire')) x.commence = true;
      if (suivant && x.commence) x.enCours = `G${suivant.grade}`;
    } else {
      x.effet = m.experimentalLabel;
      x.pas += 1;
      if (m.state === 'fait') x.pasFaits += 1;
      if (m.state === 'verrouille') x.verrou = `🔒 effet à poser après le G1 de ${m.blueprintLabel} (sinon effacé)`;
    }
  }
  const groupes = new Map();
  for (const x of parModule.values()) {
    // Un module qui a ses grades ici pose son effet à la suite : le verrou ne dit rien de plus
    if (x.modif) x.verrou = null;
    const travail = [x.modif, x.effet ? `effet ${x.effet}` : null].filter(Boolean).join(' + ');
    const etat = x.pasFaits >= x.pas ? 'fait' : x.pasFaits > 0 || x.commence ? 'en-cours' : 'a-faire';
    if (etat === 'en-cours' && !x.enCours) x.enCours = 'effet';
    const cle = [x.nom, travail, x.ou ?? '', x.efface ?? '', x.verrou ?? ''].join('|');
    if (!groupes.has(cle)) groupes.set(cle, { cle, nombre: 0, faits: 0, module: x.nom, travail, etats: [], ou: x.ou, efface: x.efface, verrou: x.verrou, enCours: null });
    const g = groupes.get(cle);
    g.nombre += 1;
    if (etat === 'fait') g.faits += 1;
    if (etat === 'en-cours' && !g.enCours) g.enCours = x.enCours;
    g.etats.push(etat);
  }
  const rang = { fait: 0, 'en-cours': 1, 'a-faire': 2 };
  for (const g of groupes.values()) g.etats.sort((a, b) => rang[a] - rang[b]);
  return [...groupes.values()];
}

/** Avancement de l'escale : modules finis, et part des étapes faites (chaque grade et chaque effet compte pour une). */
export function avancement(modules = []) {
  const mods = new Map();
  let pas = 0;
  let pasFaits = 0;
  for (const m of modules) {
    const k = `${m.planId}/${m.slot}`;
    mods.set(k, (mods.get(k) ?? true) && !!m.done);
    if (m.kind === 'grades') {
      pas += m.grades.length;
      pasFaits += m.grades.filter((g) => g.state === 'fait').length;
    } else {
      pas += 1;
      if (m.state === 'fait') pasFaits += 1;
    }
  }
  const faits = [...mods.values()].filter(Boolean).length;
  return { faits, total: mods.size, pct: pas ? Math.round((pasFaits / pas) * 100) : 0, texte: `${faits}/${mods.size} module${mods.size > 1 ? 's' : ''} · ${pas ? Math.round((pasFaits / pas) * 100) : 0} %` };
}

/** Matériaux : « ✓ Matériaux réunis », ou seulement ce qui manque (« Manque : Carbone 3 · Fer 2 »). */
export function manques(cost) {
  const m = (cost?.materials || []).filter((x) => x.missing > 0);
  if (!cost?.materials?.length) return null;
  return m.length ? { ok: false, texte: `Manque : ${m.map((x) => `${x.label} ${n(x.missing)}`).join(' · ')}` } : { ok: true, texte: '✓ Matériaux réunis' };
}

/** Bandeaux rouges de la fiche : départ avec du travail restant, vaisseau piloté qui n'est pas celui du plan. */
export function bandeaux(s) {
  const out = [];
  if (s?.depart?.reste > 0) out.push(`⚠ Départ avec ${s.depart.reste} module${s.depart.reste > 1 ? 's' : ''} encore à faire ici${s.cost?.missingCount ? ' (matériaux manquants)' : ''}.`);
  if (s?.modules?.length && s.modules.every((m) => m.aboard === 'ailleurs')) out.push(`⚠ Le vaisseau piloté ne porte aucun module de ce plan : rien à faire ici sans le vaisseau du plan.`);
  return out;
}

/** Plan de l'itinéraire modifié depuis sa validation : la fiche ne le suit plus. */
export function perimeText(s) {
  if (!s?.stale?.length) return null;
  const noms = s.stale.map((p) => `« ${p.name} »`).join(', ');
  return `${s.stale.length > 1 ? 'Plans modifiés' : 'Plan modifié'} depuis la validation : ${noms}. L’itinéraire ne ${s.stale.length > 1 ? 'les' : 'le'} suit plus.`;
}
