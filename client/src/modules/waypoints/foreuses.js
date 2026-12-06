// Nombre de foreuses d'un repère, à l'affichage et à la saisie : un nombre, ou une fourchette de deux nombres qui se
// suivent (« 2-3 ») quand la place a été estimée à l'œil. `drills` est le plus petit, `drillsMax` vaut drills + 1.

/** « 3 », « 2-3 », ou '' si rien n'est dit. */
export function nombreForeuses(w) {
  if (w?.drills == null) return '';
  return w.drillsMax != null ? `${w.drills}-${w.drillsMax}` : String(w.drills);
}

/** « 1 foreuse », « 4 foreuses », « 2-3 foreuses », ou '' si rien n'est dit. */
export function texteForeuses(w, mot = 'foreuse') {
  const n = nombreForeuses(w);
  return n ? `${n} ${mot}${(w.drillsMax ?? w.drills) > 1 ? 's' : ''}` : '';
}

/**
 * Clic sur un chiffre du pavé. Rien de choisi : ce chiffre. Un chiffre choisi : le même l'efface, son voisin fait la
 * fourchette (« 2 » puis « 3 » : 2-3), un autre le remplace. Une fourchette choisie : le chiffre cliqué la remplace.
 */
export function choisirForeuses(sel, n) {
  const seul = { drills: n, drillsMax: null };
  if (sel?.drills == null || sel.drillsMax != null) return seul;
  if (sel.drills === n) return { drills: null, drillsMax: null };
  if (Math.abs(sel.drills - n) === 1) return { drills: Math.min(sel.drills, n), drillsMax: Math.max(sel.drills, n) };
  return seul;
}

/** Le chiffre fait-il partie du choix (bouton allumé) ? */
export const foreuseChoisie = (sel, n) => sel?.drills != null && (sel.drills === n || sel.drillsMax === n);
