// Tableau de bord : pièces à changer d'un plan (modules à acheter et monter avant de modifier), regroupées.
// Données pures : testé seul.

/**
 * Pièces identiques réunies : « 5 × 0A Booster de boucliers ».
 * @param {{ slot, emplacement, module, label, actuel }[]} pieces
 * @returns {{ module, label, nombre, emplacements: string[], remplace: string[] }[]} les plus nombreuses d'abord
 */
export function groupePieces(pieces = []) {
  const par = new Map();
  for (const p of pieces) {
    const k = String(p.module).toLowerCase();
    if (!par.has(k)) par.set(k, { module: p.module, label: p.label, nombre: 0, emplacements: [], remplace: [] });
    const g = par.get(k);
    g.nombre += 1;
    g.emplacements.push(p.emplacement);
    if (p.actuel && !g.remplace.includes(p.actuel)) g.remplace.push(p.actuel);
  }
  return [...par.values()].sort((a, b) => b.nombre - a.nombre || String(a.label).localeCompare(String(b.label), 'fr', { numeric: true }));
}

/** « à la place de 2G Laser à impulsion » / « emplacement vide » / rien quand les deux cas se mêlent sans nom. */
export function texteRemplace(g) {
  if (!g.remplace.length) return g.nombre > 1 ? 'emplacements vides' : 'emplacement vide';
  return `à la place de ${g.remplace.join(', ')}`;
}

/** Noms du jeu des pièces, pour la recherche d'équipement (un par module différent). */
export const modulesDe = (pieces = []) => [...new Set(pieces.map((p) => String(p.module).toLowerCase()))];

/**
 * Pièces à acheter d'après les emplacements d'un plan (page du plan) : le module visé n'est pas celui qui est à bord.
 * Même règle que piecesAChanger du serveur (tableau de bord). Rend leurs noms du jeu, un par module différent.
 */
export function modulesAMonter(slots = []) {
  const bas = (s) => String(s || '').toLowerCase();
  return [...new Set(slots.filter((s) => s.target?.module && bas(s.current?.module) !== bas(s.target.module)).map((s) => bas(s.target.module)))];
}
