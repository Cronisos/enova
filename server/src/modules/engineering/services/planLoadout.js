// Ce que vise un plan, au format Loadout du journal : de quoi refaire son build dans le Constructeur (qui sait lire ce
// format), sans que les deux modules s'importent. Un plan importé d'un lien EDSY n'a pas gardé le lien.

import { HARDPOINT_SIZES } from '../../../core/reference/labels.js';

const deux = (n) => String(n).padStart(2, '0');

/**
 * @param ref    données de référence (journalShip : nom du journal → vaisseau)
 * @param plan   plan avec ses modules ({ slot, module, blueprint, grade, experimental })
 * @param slots  emplacements du vaisseau (shipSlots), avec journalSlot quand la config du vaisseau est connue
 * @returns {{ Ship, ShipName, Modules }} Loadout : un module par emplacement visé
 */
export function planToLoadout(ref, plan, slots) {
  const cibles = new Map((plan.modules || []).map((m) => [m.slot, m]));
  const ship = [...(ref.journalShip?.entries() || [])].find(([, v]) => v.key === plan.shipType)?.[0] || plan.shipType;
  const compte = {};
  const suivant = (prefixe) => (compte[prefixe] = (compte[prefixe] || 0) + 1);
  // Noms du journal déjà pris par la config connue : un nom fabriqué ne doit pas tomber sur l'un d'eux
  const pris = new Set(slots.map((s) => s.journalSlot).filter(Boolean));
  const Modules = [];
  for (const s of slots) {
    // Le nom fabriqué avance pour chaque emplacement, visé ou non : le rang doit rester celui du vaisseau
    let nom;
    if (s.key === 'std-bh') nom = 'Armour';
    else if (s.group === 'standard') nom = s.journal;
    else if (s.group === 'hardpoint' || s.group === 'utility') nom = `${HARDPOINT_SIZES[s.size]}Hardpoint${suivant(HARDPOINT_SIZES[s.size])}`;
    else if (s.restriction === 'PlanetaryApproachSuite') nom = 'PlanetaryApproachSuite';
    else if (s.restriction === 'Military') nom = `Military${deux(suivant('Military'))}`;
    else if (s.group === 'internal') {
      nom = s.journalSlot;
      while (!nom || (nom !== s.journalSlot && pris.has(nom))) nom = `Slot${deux(suivant('Slot'))}_Size${s.size}`;
      if (nom !== s.journalSlot) pris.add(nom);
    }
    const t = cibles.get(s.key);
    if (!nom || !t?.module) continue;
    const m = { Slot: nom, Item: t.module };
    if (t.blueprint) {
      m.Engineering = { BlueprintName: t.blueprint, Level: t.grade || 1 };
      if (t.experimental) m.Engineering.ExperimentalEffect = t.experimental;
    }
    Modules.push(m);
  }
  return { Ship: ship, ShipName: String(plan.name || '').split(' · ')[0], Modules };
}
