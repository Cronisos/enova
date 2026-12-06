// Échangeur de matériaux (tableau de bord) : le verdict en tête. Si je fais tous les échanges proposés, est-ce qu'il me
// manquera encore quelque chose ? Données pures : testé seul.

import { TYPES, rangEchangeur } from './materiauxVue.js';

/**
 * Propositions rangées par type d'échangeur (matières premières, manufacturés, données), puis par catégorie et par
 * grade, dans l'ordre de l'échangeur ; ce qui ne relève d'aucun échangeur (gardien, thargoïde…) à la fin.
 * @returns [{ type, titre, items }] sans les groupes vides
 */
export function groupesEchanges(propositions) {
  const props = propositions || [];
  const connus = new Set(TYPES.map(([t]) => t));
  const tri = (l) => [...l].sort((a, b) => rangEchangeur(a) - rangEchangeur(b) || String(a.label).localeCompare(String(b.label), 'fr'));
  return [
    ...TYPES.map(([type, titre]) => ({ type, titre, items: tri(props.filter((p) => p.type === type)) })),
    { type: 'Autres', titre: 'Hors échangeur', items: tri(props.filter((p) => !connus.has(p.type))) },
  ].filter((g) => g.items.length);
}

/**
 * @param propositions planEchanges (serveur) : [{ label, grade, manque, reste, echanges, echangeable, plusieursPassages }]
 * @returns {{ total, couverts, suffit, restants: [{ key, label, grade, reste, raison }], passages }}
 *   suffit : les échanges couvrent tout ce qui manque ;
 *   restants : ce qu'il faudra encore aller chercher, avec la raison (« ne s'échange pas », « rien à donner »,
 *   « pas assez à donner ») ;
 *   passages : des matériaux couverts seulement en plusieurs passages (plafond du stock).
 */
export function bilanEchanges(propositions) {
  const props = propositions || [];
  const restants = props.filter((p) => p.reste > 0).map((p) => ({
    key: p.key,
    label: p.label,
    grade: p.grade,
    reste: p.reste,
    raison: !p.echangeable ? 'ne s’échange pas' : p.echanges.length ? 'pas assez à donner' : 'rien à donner',
  }));
  return {
    total: props.length,
    couverts: props.length - restants.length,
    suffit: props.length > 0 && !restants.length,
    restants,
    passages: props.filter((p) => p.plusieursPassages).length,
  };
}
