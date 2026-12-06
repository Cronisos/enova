// Constructeur : prévenir quand un grade visé ne se fait pas dans la Bulle (seulement à Colonia, à 22 000 al).
// Données pures : testé seul. La liste vient de l'ingénierie (GET /modules/engineering/portee), faits publics.

// Le jeu nomme certaines modifications d'un nom générique (« Misc_LightWeight » pour le support vital) : seule la fin
// compte, avec le groupe d'ingénierie du module
const fin = (s) => String(s || '').toLowerCase().split('_').pop();
const cle = (grp, s) => `${grp || ''}|${fin(s)}`;
const al = (n) => Math.round(n).toLocaleString('fr-FR');

/** Index par groupe d'ingénierie et fin du nom de la modification (sans casse). */
export function indexPortee(liste) {
  const out = new Map();
  for (const p of Array.isArray(liste) ? liste : []) {
    out.set(cle(p.grp, p.blueprint), p);
  }
  return out;
}

/**
 * Avertissement pour une modification à un grade donné, ou null quand la Bulle suffit.
 * @returns {{ bulleMax: number, court: string, texte: string }|null}
 */
export function avertissementPortee(index, grp, fdname, grade) {
  const p = index?.get(cle(grp, fdname));
  if (!p || !(grade > p.bulleMax)) return null;
  const qui = p.ailleurs.filter((q) => q.maxGrade >= grade);
  const q = qui[0] || p.ailleurs[0];
  if (!q) return null;
  const ou = `${q.region} (${qui.length > 1 ? qui.map((x) => x.name).join(', ') : q.name}, à ${al(q.al)} al de la Bulle)`;
  const ici = p.bulleMax > 0 ? `Dans la Bulle : G${p.bulleMax} au mieux.` : 'Personne ne la propose dans la Bulle.';
  return { bulleMax: p.bulleMax, court: `${q.region} seulement`, texte: `G${grade} possible seulement à ${ou}. ${ici}` };
}

/** Grade le plus haut que la Bulle propose pour une modification (null : pas de limite connue). */
export const gradeBulle = (index, grp, fdname) => index?.get(cle(grp, fdname))?.bulleMax ?? null;
