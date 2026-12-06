// Nombre de foreuses d'un repère : un nombre, ou une fourchette de deux nombres qui se suivent quand la place a été
// estimée à l'œil (« 2 ou 3 »). `drills` est toujours le plus petit ; `drillsMax`, quand il existe, vaut drills + 1.

const entier = (v) => {
  if (typeof v !== 'number' && !(typeof v === 'string' && /^\s*\d{1,3}\s*$/.test(v))) return null; // ni objet ni tableau
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 999 ? n : null;
};

/**
 * Saisie relue sans confiance : un nombre (3, « 3 »), une fourchette écrite (« 2-3 », « 2 à 3 », « 2/3 ») ou les deux
 * champs. Une fourchette qui n'est pas de deux nombres qui se suivent ne garde que le plus petit.
 * @returns {{ drills: number|null, drillsMax: number|null }}
 */
export function fourchetteForeuses(drills, drillsMax = null) {
  let bas = drills;
  let haut = drillsMax;
  if (typeof drills === 'string') {
    const m = drills.trim().match(/^(\d{1,3})\s*(?:-|–|à|\/|ou)\s*(\d{1,3})$/i);
    if (m) [, bas, haut] = m;
  }
  const n = entier(bas);
  if (n == null) return { drills: null, drillsMax: null };
  return { drills: n, drillsMax: entier(haut) === n + 1 ? n + 1 : null };
}

/** Le plus grand nombre de foreuses possible sur un repère (le haut de la fourchette), null si rien n'est dit. */
export const foreusesAuPlus = (w) => (w?.drills == null ? null : w.drillsMax ?? w.drills);
