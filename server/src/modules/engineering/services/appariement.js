// Plan d'ingénierie : entre emplacements équivalents (même groupe, même taille, mêmes restrictions), l'ordre des modules
// ne compte pas. Un plan qui veut un multicanon en A et un laser en B est satisfait par un laser en A et un multicanon
// en B : les cibles sont redistribuées vers les emplacements où le module est déjà monté. Entre modules identiques, la
// modification non plus n'est pas liée à l'emplacement : un plan qui veut cinq boosters « Résistance augmentée » et deux
// « Robuste » est satisfait quels que soient les deux boosters qui portent « Robuste ». Calcul pur, testé seul.

const bas = (s) => String(s || '').toLowerCase();
// Fin du nom d'une modification, sans casse : le journal et les données de référence ne l'écrivent pas pareil
const fin = (b) => bas(b).split('_').pop();
/** Même modification, d'où que vienne son nom (journal ou données de référence) ; fausse si l'une manque. */
export const memeModif = (a, b) => Boolean(a) && Boolean(b) && fin(a) === fin(b);

/** Classe d'un emplacement : ceux d'une même classe acceptent exactement les mêmes modules. */
export const classeDe = (s) => `${s.group}|${s.size}|${s.restriction || ''}|${(s.eligible || []).join(',')}`;

/**
 * Redistribue les cibles d'un plan entre emplacements équivalents.
 * @param {object[]} slots emplacements du vaisseau ({ key, group, size, restriction, eligible, current })
 * @param {Map<string, object>} targets cible de chaque emplacement ({ module, blueprint, … }), absente : pas de cible
 * @returns {Map<string, object>} nouvelles cibles par emplacement (mêmes objets, peut-être déplacés)
 *
 * Dans chaque classe, chaque cible va, par ordre de préférence : là où le module porte déjà sa modification (son
 * emplacement d'abord) ; à son emplacement si le module y est, sans autre modification ; vers un autre emplacement qui
 * porte le module, vierge de préférence ; le reste garde l'ordre du plan.
 */
export function apparierCibles(slots = [], targets = new Map()) {
  const out = new Map(targets);
  const classes = new Map();
  for (const s of slots) {
    const k = classeDe(s);
    if (!classes.has(k)) classes.set(k, []);
    classes.get(k).push(s);
  }
  for (const membres of classes.values()) {
    if (membres.length < 2) continue;
    const reste = membres.filter((s) => targets.get(s.key)?.module).map((s) => ({ de: s, t: targets.get(s.key) })); // cibles à placer, dans l'ordre du plan
    if (!reste.length) continue;
    const libres = new Set(membres);
    const place = new Map(); // emplacement → cible
    const module = (s, t) => bas(s.current?.module) === bas(t.module);
    const modif = (s, t) => memeModif(s.current?.blueprint, t.blueprint);
    const vierge = (s) => !s.current?.blueprint;
    /** Une passe : chaque cible encore à placer prend le premier emplacement libre que `choix` accepte. */
    const passe = (choix) => {
      for (const x of [...reste]) {
        const s = membres.find((m) => libres.has(m) && choix(m, x));
        if (!s) continue;
        place.set(s.key, x.t);
        libres.delete(s);
        reste.splice(reste.indexOf(x), 1);
      }
    };
    passe((s, x) => s === x.de && module(s, x.t) && modif(s, x.t));
    passe((s, x) => module(s, x.t) && modif(s, x.t));
    passe((s, x) => s === x.de && module(s, x.t) && (vierge(s) || !x.t.blueprint));
    passe((s, x) => module(s, x.t) && vierge(s));
    passe((s, x) => s === x.de && module(s, x.t));
    passe((s, x) => module(s, x.t));
    passe((s, x) => s === x.de);
    passe(() => true);
    if ([...place].every(([k, t]) => targets.get(k) === t)) continue; // chaque cible est restée chez elle
    for (const s of membres) out.delete(s.key);
    for (const [k, t] of place) out.set(k, { ...t, slot: k });
  }
  return out;
}

/**
 * Tâches d'un itinéraire calculé plus tôt, replacées sur les emplacements d'aujourd'hui. Une tâche reste à son
 * emplacement tant que la cible appariée y vise encore sa modification ; sinon elle suit cette cible là où
 * l'appariement l'a mise depuis (un autre emplacement de la même classe).
 * @param {{ slot, blueprint }[]} taches tâches d'un même plan (tout l'itinéraire)
 * @param {Map<string, object>} cibles cibles appariées du plan (apparierCibles)
 * @param {object[]} slots emplacements du vaisseau
 * @returns {Map<string, string>} emplacement d'une tâche → emplacement d'aujourd'hui
 */
export function replacerTaches(taches = [], cibles = new Map(), slots = []) {
  const classe = new Map(slots.map((s) => [s.key, classeDe(s)]));
  const voulu = new Map();
  for (const t of taches) if (t.slot != null && t.blueprint && !voulu.has(t.slot)) voulu.set(t.slot, t.blueprint);
  const vers = new Map();
  const pris = new Set();
  for (const [slot, bp] of voulu) {
    if (!memeModif(cibles.get(slot)?.blueprint, bp)) continue;
    vers.set(slot, slot);
    pris.add(slot);
  }
  for (const [slot, bp] of voulu) {
    if (vers.has(slot)) continue;
    const possible = ([k, c]) => !pris.has(k) && classe.has(k) && classe.get(k) === classe.get(slot) && memeModif(c.blueprint, bp);
    // De préférence un emplacement qu'une autre tâche quitte (l'échange se fait entre modules qui ont du travail)
    const autre = [...cibles].find((x) => voulu.has(x[0]) && possible(x)) || [...cibles].find(possible);
    const k = autre ? autre[0] : slot;
    vers.set(slot, k);
    pris.add(k);
  }
  return vers;
}
