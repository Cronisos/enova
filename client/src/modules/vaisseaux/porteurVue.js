// Ce que montre la page du porte-vaisseaux, calculé à part de l'affichage (testé sans navigateur).

const ACCES = { all: 'Tous', none: 'Personne', friends: 'Amis', squadron: 'Escadron', squadronfriends: 'Escadron et amis' };
const TAXES = { shipyard: 'Chantier naval', rearm: 'Réarmement', refuel: 'Ravitaillement', repair: 'Réparation', outfitting: 'Équipement', pioneersupplies: 'Pioneer Supplies' };

export const accesTexte = (a) => ACCES[String(a ?? '').toLowerCase()] ?? '—';

/** Taxes non nulles : [{ nom, taux }]. */
export const taxesMontrees = (taxes = []) => taxes.filter((t) => t.rate > 0).map((t) => ({ nom: TAXES[t.service] ?? t.service, taux: t.rate }));

/** Couleur des semaines payées : rouge sous 2, orange sous 5, vert au-delà. */
export const tonSemaines = (n) => (n == null ? '' : n < 2 ? 'bad' : n < 5 ? 'warn' : 'good');

/** Couleur du tritium : rouge s'il ne paie plus un saut à portée maximale, orange s'il en paie un seul. */
export const tonTritium = (fuel) => (fuel?.jumps == null ? '' : fuel.jumps < 1 ? 'bad' : fuel.jumps < 2 ? 'warn' : '');

/** Parts de la soute, dans l'ordre de la barre, sans les parts vides : [{ id, nom, tonnes, part }]. */
export function partsSoute(space) {
  if (!space?.total) return [];
  return [
    ['services', 'Services', space.crew], ['cargaison', 'Cargaison', space.cargo], ['reserve', 'Réservé aux achats', space.reserved],
    ['vaisseaux', 'Lots de vaisseaux', space.shipPacks], ['modules', 'Lots de modules', space.modulePacks],
  ].filter(([, , t]) => t > 0).map(([id, nom, tonnes]) => ({ id, nom, tonnes, part: tonnes / space.total }));
}

/** Nom d'une marchandise sans traduction (« thorium ») : première lettre en capitale. */
export const nomMarchandise = (n) => (typeof n === 'string' && n ? n[0].toUpperCase() + n.slice(1) : '—');

/** Cargaison estimée (les plus grosses d'abord, déjà triée par le serveur) et tonnes que l'estimation n'explique pas. */
export function cargaison(hold, space) {
  const lignes = (hold?.cargo ?? []).map((x) => ({ id: x.symbol, nom: nomMarchandise(x.name), tonnes: x.count }));
  const reel = space?.cargo ?? null;
  const inconnu = reel == null ? null : Math.max(0, reel - (hold?.total ?? 0));
  return { lignes, inconnu };
}
