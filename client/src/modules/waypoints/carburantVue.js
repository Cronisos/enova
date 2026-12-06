// Carburant du SRV dans le bandeau de minage : sa case, et l'alerte de la ligne du bas (voir srvFuel.js, serveur).

/** Case « Carburant » du bandeau, ou null hors du SRV. Verte, contour rouge sous 40 %, rouge clignotant en alerte. */
export function caseCarburant(f) {
  if (!f) return null;
  return {
    label: 'Carburant',
    value: `${f.pct} %`,
    color: f.alerte ? '#ff4d4d' : '#5fd38d',
    centerValue: true,
    sub: f.boucliers ? '' : 'sans boucliers',
    alert: Boolean(f.alerte),
    warn: Boolean(f.attention),
  };
}

/** Texte de l'alerte, ou null. */
export function alerteCarburant(f) {
  if (f?.alerte === 'carburant') {
    return f.pct <= 0
      ? 'Rhino à sec : plein par synthèse, tout de suite'
      : `Carburant du Rhino : ${f.pct} %${f.boucliers ? '' : ', boucliers tombés'}. Plein par synthèse, ou retour au vaisseau`;
  }
  if (f?.alerte === 'boucliers') return 'Boucliers du Rhino tombés : dégâts, ou carburant qui manque';
  return null;
}
