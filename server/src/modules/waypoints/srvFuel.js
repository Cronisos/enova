// Carburant du SRV. Le jeu ne l'écrit pas dans le journal : en SRV, Status.json donne le niveau de son réservoir
// (Fuel.FuelReservoir, en tonnes ; FuelMain vaut 0, le vaisseau n'y est pas). À sec, le SRV perd ses boucliers puis
// se détruit, pilote compris (30 nov. 2026 : boucliers tombés à 19 h 49, SRV détruit à 19 h 51, 2 h 39 après le plein).
//
// Mesures du 1er déc. 2026, VRS Rhino : 0,600 t au lancement, 0,5949 t après 1 min 26 puis 0,5813 t 3 min 35 plus
// tard, soit 0,23 t/h en roulant : 2 h 38 pour un plein, ce que confirme la panne de la veille.

const FLAG_SHIELDS_UP = 1 << 3;
const FLAG_IN_SRV = 1 << 26;

/** Réservoir plein, par type de SRV (t). Un type inconnu prend le plus haut niveau vu depuis son lancement. */
export const CAPACITES = { mev_rhino: 0.6 };
const CAPACITE_DEFAUT = 0.6; // type pas encore vu (app lancée en cours de route) : le mode est celui du Rhino
export const SEUIL_ALERTE = 25; // % : en dessous, alerte rouge (40 min de route environ pour un Rhino)
export const SEUIL_ATTENTION = 40; // % : en dessous, avertissement discret

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export class SrvFuel {
  type = null;
  vu = null; // plus haut niveau vu depuis le lancement

  /** LaunchSRV : le SRV sort du vaisseau, plein fait. */
  launch(type) {
    this.type = typeof type === 'string' ? type.toLowerCase() : null;
    this.vu = null;
  }

  /**
   * État du carburant d'après Status.json, ou null hors du SRV (ou sans niveau lisible).
   * `alerte` : 'carburant' (sous le seuil), 'boucliers' (tombés alors que le niveau paraît bon), sinon null.
   * @returns {{ niveau, capacite, pct, boucliers, alerte, attention }|null}
   */
  view(st) {
    if (!st || !((st.Flags || 0) & FLAG_IN_SRV)) return null;
    const niveau = num(st.Fuel?.FuelReservoir);
    if (niveau == null || niveau < 0) return null;
    this.vu = Math.max(this.vu ?? 0, niveau);
    const connue = this.type && Object.hasOwn(CAPACITES, this.type) ? CAPACITES[this.type] : null;
    const capacite = Math.max(connue ?? (this.type ? 0 : CAPACITE_DEFAUT), this.vu) || CAPACITE_DEFAUT;
    const pct = Math.max(0, Math.min(100, Math.round((niveau / capacite) * 100)));
    const boucliers = Boolean(st.Flags & FLAG_SHIELDS_UP);
    const alerte = pct < SEUIL_ALERTE ? 'carburant' : !boucliers ? 'boucliers' : null;
    return { niveau, capacite, pct, boucliers, alerte, attention: !alerte && pct < SEUIL_ATTENTION };
  }
}
