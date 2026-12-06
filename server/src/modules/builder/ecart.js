// Écart entre la configuration actuelle d'un vaisseau et un build (« ce qu'il te faut », fiche de Mes vaisseaux) :
// emplacement par emplacement (l'ordre ne compte pas entre emplacements de même taille), les modules à acheter, à retirer, et les modifications d'ingénierie à faire. Fonction
// pure : les données EDSY et les libellés sont passés par l'appelant (index.js), testée par ecart.test.js.

import { GROUPS } from '../../core/reference/edsy.js';

const meme = (a, b) => (a?.modid ?? null) === (b?.modid ?? null);
const memeIngenierie = (a, b) => (a?.bpid ?? null) === (b?.bpid ?? null) && (a?.bpid ? (a.grade ?? 0) === (b.grade ?? 0) : true) && (a?.expid ?? null) === (b?.expid ?? null);

/**
 * Emplacements équivalents d'un groupe (même taille) : l'ordre des modules n'y compte pas. Le build qui veut un
 * multicanon en A et un laser en B est déjà monté si le vaisseau porte le laser en A et le multicanon en B : les
 * modules du build sont redistribués vers les emplacements qui les portent déjà (de préférence avec la même
 * modification), le reste garde l'ordre du build.
 * @param tailles taille de chaque emplacement du groupe (ship.slots[groupe]) ; absente : rien n'est déplacé
 */
export function apparier(a = [], c = [], tailles = []) {
  const out = c.slice();
  const classes = new Map();
  for (let i = 0; i < Math.max(a.length, c.length); i++) {
    if (tailles[i] == null) continue;
    if (!classes.has(tailles[i])) classes.set(tailles[i], []);
    classes.get(tailles[i]).push(i);
  }
  for (const idx of classes.values()) {
    if (idx.length < 2) continue;
    const libres = idx.filter((i) => !meme(a[i]?.modid ? a[i] : null, c[i]?.modid ? c[i] : null));
    if (libres.length < 2) continue;
    const attente = libres.map((i) => c[i] ?? null);
    const places = new Set(libres);
    const pose = new Map();
    const placer = (garde) => {
      for (let k = 0; k < attente.length; k++) {
        const t = attente[k];
        if (!t?.modid || pose.has(k)) continue;
        const i = [...places].find((x) => a[x]?.modid === t.modid && garde(a[x], t));
        if (i == null) continue;
        pose.set(k, i);
        places.delete(i);
      }
    };
    placer((x, t) => (x.bpid ?? null) === (t.bpid ?? null));
    placer(() => true);
    const reste = [...places];
    attente.forEach((t, k) => {
      out[pose.has(k) ? pose.get(k) : reste.shift()] = t;
    });
  }
  return out;
}

/**
 * @param o.eddb, o.ship données EDSY et vaisseau
 * @param o.actuel, o.cible builds { slots: { groupe: [{ modid, bpid, grade, expid } | null] } }, même vaisseau
 * @param o.libelles { emplacement(g, i), module(m), plan(bp), effet(x) }
 * @param o.moduleOf (eddb, ship, modid) → fiche du module (prix « cost »)
 * @returns { lignes: [{ groupe, emplacement, type, actuel, cible, ingenierie }], achats, retraits, ingenierie, cout, identique }
 *   type : « acheter » (autre module), « retirer » (vide dans le build), « ingenierie » (même module, autre
 *   modification), « sans-modif » (ton module est modifié, celui du build non : rien à faire, pour information) ;
 *   ingenierie : { plan, grade, depuis, effet } à faire sur le module du build
 */
export function ecartBuild({ eddb, ship, actuel, cible, libelles, moduleOf }) {
  const lignes = [];
  let cout = 0;
  const nom = (s) => {
    if (!s?.modid) return null;
    const m = moduleOf(eddb, ship, s.modid);
    return m ? libelles.module(m) : String(s.modid);
  };
  const modif = (s) => {
    const bp = s?.bpid ? eddb.blueprint[s.bpid] : null;
    if (!bp) return null;
    const ex = s.expid ? eddb.expeffect[s.expid] : null;
    return { plan: libelles.plan(bp), grade: s.grade ?? 0, effet: ex ? libelles.effet(ex) : null };
  };
  for (const g of GROUPS) {
    const a = actuel?.slots?.[g] || [];
    const c = apparier(a, cible?.slots?.[g] || [], ship?.slots?.[g] || []);
    const n = Math.max(a.length, c.length);
    for (let i = 0; i < n; i++) {
      const sa = a[i]?.modid ? a[i] : null;
      const sc = c[i]?.modid ? c[i] : null;
      if (!sa && !sc) continue;
      const base = { groupe: g, emplacement: libelles.emplacement(g, i), actuel: nom(sa), cible: nom(sc), actuelModif: modif(sa) };
      if (!meme(sa, sc)) {
        if (!sc) {
          lignes.push({ ...base, type: 'retirer', ingenierie: null });
          continue;
        }
        const m = moduleOf(eddb, ship, sc.modid);
        cout += Number(m?.cost) || 0;
        lignes.push({ ...base, type: 'acheter', ingenierie: modif(sc) });
      } else if (!memeIngenierie(sa, sc)) {
        const voulu = modif(sc);
        if (!voulu) {
          lignes.push({ ...base, type: 'sans-modif', ingenierie: null });
          continue;
        }
        const avant = modif(sa);
        lignes.push({ ...base, type: 'ingenierie', ingenierie: { ...voulu, depuis: avant && avant.plan === voulu.plan ? avant.grade : 0 } });
      }
    }
  }
  return {
    lignes,
    achats: lignes.filter((l) => l.type === 'acheter').length,
    retraits: lignes.filter((l) => l.type === 'retirer').length,
    ingenierie: lignes.filter((l) => l.ingenierie).length,
    cout,
    // Rien à faire : aucune ligne, ou seulement des modules déjà mieux modifiés que le build
    identique: lignes.every((l) => l.type === 'sans-modif'),
  };
}
