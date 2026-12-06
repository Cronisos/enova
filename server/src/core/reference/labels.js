// Libellés français : groupes de modules, modifications, effets expérimentaux, éléments.
// Ce qui n'est pas traduit ici garde son nom anglais d'origine (coriolis-data).

export const GROUP_LABELS = {
  bh: 'Blindage', pp: 'Générateur', t: 'Propulseurs', fsd: 'Réacteur FSD', ls: 'Support vital',
  pd: 'Distributeur de puissance', s: 'Détecteurs', ft: 'Réservoir', sg: 'Générateur de boucliers',
  psg: 'Générateur de boucliers prismatiques', bsg: 'Générateur de boucliers bi-tissés', sb: 'Booster de boucliers',
  scb: 'Banque de cellules de bouclier', hr: 'Renfort de coque', mrp: 'Renfort de modules', fs: 'Collecteur de carburant',
  fi: 'Intercepteur FSD', cr: 'Soute', crl: 'Grande soute', ch: 'Lance-paillettes', ec: 'Contre-mesure électronique',
  hs: 'Lance-dissipateurs', pd_: 'Défense ponctuelle', po: 'Défense ponctuelle', kw: 'Scanner d\'avis de recherche',
  cs: 'Scanner de cargaison', ws: 'Scanner de sillage', pl: 'Laser à impulsion', ul: 'Laser à rafale', bl: 'Laser à faisceau',
  mc: 'Multicanon', c: 'Canon', fc: 'Canon à fragmentation', rg: 'Canon électrique', pa: 'Accélérateur plasma',
  mr: 'Lance-missiles', tp: 'Lance-torpilles', nl: 'Lance-mines', ml: 'Laser minier', am: 'Maintenance automatique',
  rf: 'Raffinerie', dc: 'Ordinateur d\'appontage', sc: 'Scanner de surface', pv: 'Hangar SRV', fh: 'Hangar à chasseurs',
};

export const BLUEPRINT_LABELS = {
  'Increased range': 'Portée augmentée', 'Faster boot sequence': 'Démarrage rapide', Shielded: 'Blindé',
  'Dirty drives': 'Propulseurs bricolés', 'Clean drives': 'Propulseurs propres', 'Drive strengthening': 'Propulseurs renforcés',
  Overcharged: 'Surchargé', Armoured: 'Blindé', 'Low emissions': 'Faibles émissions', 'Charge enhanced': 'Charge améliorée',
  'Engine focused': 'Axé propulseurs', 'Weapon focused': 'Axé armement', 'System focused': 'Axé systèmes',
  'High charge capacity': 'Capacité de charge élevée', Lightweight: 'Allégé', Reinforced: 'Renforcé', 'Heavy duty': 'Robuste',
  'Thermal resistant': 'Résistance thermique', 'Kinetic resistant': 'Résistance cinétique', 'Blast resistant': 'Résistance explosive',
  'Resistance augmented': 'Résistance augmentée', 'Enhanced low power': 'Basse consommation améliorée',
  'Expanded radius': 'Rayon étendu', 'Long range': 'Longue portée', 'Wide angle': 'Grand angle', Efficient: 'Efficace',
  Focused: 'Focalisé', 'Short range': 'Courte portée', Sturdy: 'Robuste', 'High capacity': 'Grande capacité',
  'Double shot': 'Double tir', 'Rapid fire': 'Tir rapide', 'Fast scan': 'Analyse rapide', 'Ammo capacity': 'Capacité de munitions',
  'Light weight mount': 'Support allégé', 'Rapid charge': 'Charge rapide', 'Specialised': 'Spécialisé',
  'Kinetic Resistant': 'Résistance cinétique', 'Thermal Resistant': 'Résistance thermique', 'Blast Resistant': 'Résistance explosive',
  'Lightweight armour': 'Blindage allégé', 'Heavy duty armour': 'Blindage robuste', 'Advanced plating': 'Blindage avancé',
};

Object.assign(BLUEPRINT_LABELS, {
  Clean: 'Propulseurs propres', Dirty: 'Propulseurs bricolés', 'Expanded Capacity': 'Capacité étendue',
  'Expanded Probe Scanning Radius': 'Rayon de sondage étendu', 'Expanded capture arc': 'Arc de capture étendu',
});

/**
 * Modifications, par clé : le nom que le jeu affiche à l'atelier (en français), pour que l'app et l'écran du jeu disent
 * la même chose. Prioritaire sur BLUEPRINT_LABELS (noms courts d'avant, gardés pour ce que le jeu ne nous a pas donné).
 * Source : les libellés du jeu repris par ED-Board (ed-board.net/fr), vérifiés sur 18 effets expérimentaux que le jeu
 * écrit dans le journal (ExperimentalEffect_Localised) : 18 identiques.
 */
export const BLUEPRINT_KEY_LABELS = {
  AFM_Shielded: 'Protégé', Armour_Advanced: 'Blindage ultraléger', Armour_Explosive: 'Blindage anti-explosion',
  Armour_HeavyDuty: 'Blindage lourd', Armour_Kinetic: 'Blindage anti-cinétique',
  Armour_Thermic: 'Blindage résistant à la chaleur', Misc_LightWeight: 'Léger', Misc_Reinforced: 'Renforcé',
  Misc_Shielded: 'Protégé', CollectionLimpet_LightWeight: 'Léger', CollectionLimpet_Reinforced: 'Renforcé',
  CollectionLimpet_Shielded: 'Protégé', FuelTransferLimpet_LightWeight: 'Léger',
  FuelTransferLimpet_Reinforced: 'Renforcé', FuelTransferLimpet_Shielded: 'Protégé',
  HatchBreakerLimpet_LightWeight: 'Léger', HatchBreakerLimpet_Reinforced: 'Renforcé',
  HatchBreakerLimpet_Shielded: 'Protégé', ProspectingLimpet_LightWeight: 'Léger',
  ProspectingLimpet_Reinforced: 'Renforcé', ProspectingLimpet_Shielded: 'Protégé', LifeSupport_LightWeight: 'Léger',
  LifeSupport_Reinforced: 'Renforcé', LifeSupport_Shielded: 'Protégé', Misc_ChaffCapacity: 'Chargeur grande capacité',
  Misc_HeatSinkCapacity: 'Chargeur grande capacité', Misc_PointDefenseCapacity: 'Chargeur grande capacité',
  Engine_Dirty: 'Optimisation de réacteur détériorante', Engine_Reinforced: 'Renforcement du réacteur',
  Engine_Tuned: 'Optimisation de réacteur propre', FSD_FastBoot: 'Démarrage accéléré du réacteur FSD',
  FSD_LongRange: 'Portée FSD améliorée', FSD_Shielded: 'FSD protégé',
  FSDinterdictor_Expanded: 'Intercepteur FSD à angle de capture augmenté',
  FSDinterdictor_LongRange: 'Intercepteur FSD longue portée', FuelScoop_Shielded: 'Protégé',
  Refineries_Shielded: 'Protégé', HullReinforcement_Advanced: 'Renforts de coque ultraléger',
  HullReinforcement_Explosive: 'Renforts de coque anti-explosion',
  HullReinforcement_HeavyDuty: 'Renforts de coque lourd',
  HullReinforcement_Kinetic: 'Renforts de coque anti-cinétique',
  HullReinforcement_Thermic: 'Renforts de coque antithermique',
  PowerDistributor_HighCapacity: 'Répartiteur de puissance capacité accrue',
  PowerDistributor_HighFrequency: 'Répartiteur de puissance rapide',
  PowerDistributor_PriorityEngines: 'Répartiteur de puissance optimisé moteur',
  PowerDistributor_PrioritySystems: 'Répartiteur de puissance optimisé systèmes',
  PowerDistributor_PriorityWeapons: 'Répartiteur de puissance optimisé armes',
  PowerDistributor_Shielded: 'Répartiteur de puissance protégé', PowerPlant_Armoured: 'Générateur blindé',
  PowerPlant_Boosted: 'Générateur surchargé', PowerPlant_Stealth: 'Générateur à faibles émissions',
  Sensor_FastScan: 'Détecteur analyse rapide', Scanner_LongRange: 'Scanner longue portée',
  Scanner_WideAngle: 'Détecteur grand-angle', Sensor_LightWeight: 'Détecteur allégé',
  Sensor_LongRange: 'Scanner longue portée', Sensor_WideAngle: 'Détecteur grand-angle',
  Sensor_Expanded: 'Rayon d’analyse de sonde augmenté',
  ShieldBooster_Explosive: 'Survolteur de bouclier anti-explosion',
  ShieldBooster_HeavyDuty: 'Survolteur de bouclier lourd',
  ShieldBooster_Kinetic: 'Survolteur de bouclier anti-cinétique',
  ShieldBooster_Resistive: 'Survolteur de bouclier à résistance améliorée',
  ShieldBooster_Thermic: 'Survolteur de bouclier antithermique',
  ShieldCellBank_Rapid: 'Réserve de cellules d’énergie à chargement rapide',
  ShieldCellBank_Specialised: 'Réserve de cellules d’énergie spécialisée',
  ShieldGenerator_Kinetic: 'Bouclier anti-cinétique', ShieldGenerator_Reinforced: 'Bouclier renforcé',
  ShieldGenerator_Thermic: 'Bouclier antithermique', Weapon_DoubleShot: 'Tir double',
  Weapon_Efficient: 'Arme efficace', Weapon_Focused: 'Tir concentré', Weapon_HighCapacity: 'Chargeur grande capacité',
  Weapon_LightWeight: 'Support ultraléger', Weapon_LongRange: 'Arme à longue portée',
  MC_Overcharged: 'Arme surchargée', Weapon_Overcharged: 'Arme surchargée', Weapon_RapidFire: 'Tir rapide',
  Weapon_ShortRange: 'Tir à courte portée', Weapon_Sturdy: 'Support robuste',
};

/**
 * Effets expérimentaux, par nom anglais : le nom que le jeu affiche (même source, même vérification). Complète
 * SPECIAL_NAME_LABELS ci-dessous, qui garde les noms maison des effets que la source ne donne pas.
 */
export const SPECIAL_GAME_LABELS = {
  'Auto loader': 'Rechargement automatique', 'Concordant sequence': 'Séquence concordante',
  'Corrosive shell': 'Obus corrosif', 'Dazzle shell': 'Obus aveuglant', 'Dispersal field': 'Champ de dispersion',
  'Inertial impact': 'Impact inertiel', 'Emissive munitions': 'Munitions à émissions',
  'Force shell': 'Munition surpuissante', 'High yield shell': 'Obus à fragmentation',
  'Incendiary rounds': 'Munitions incendiaires', 'Mass lock munition': 'Munitions à champ gravitationnel',
  'Overload munitions': 'Munitions à surcharge', 'Penetrator payload': 'Charge explosive perforante',
  'Phasing sequence': 'Séquence de phase', 'Radiant Canister': 'Cartouche irradiante',
  'Regeneration sequence': 'Séquence de régénération', 'Reverberating cascade': 'Réverbération en série',
  'Scramble spectrum': 'Spectre de brouillage', 'Screening shell': 'Obus de criblage',
  'Smart rounds': 'Munitions intelligentes', 'Target lock breaker': 'Interrupteur de verrouillage de cible',
  'Thermal cascade': 'Réverbération thermique', 'Thermal conduit': 'Décupleur thermique',
  'Thermal vent': 'Ventilation thermique', 'Thermal shock': 'Choc thermique',
  'Feedback Cascade': 'Réverbération énergétique', 'Super Penetrator': 'Munitions ultra perforantes',
  'Plasma Slug': 'Munitions à plasma', 'Penetrator Payload': 'Charge explosive perforante',
  'Mass Lock Munition': 'Munitions à champ gravitationnel', 'Fast Charge': 'Chargement rapide',
  'Multi-weave': 'Filaments multiples', 'Lo-draw': 'Consommation réduite', 'Thermo Block': 'Blocage thermique',
  'Force Block': 'Blocage de force', 'Double Braced': 'Armature renforcée', 'Stripped Down': 'Désossage',
  'Thermal Spread': 'Répartition thermique', 'Drive Distributors': 'Répartiteurs de réacteur',
  'Drag Drives': 'Débridage des réacteurs', 'Deep Charge': 'Charge profonde', 'Mass Manager': 'Gestionnaire de masse',
  Monstered: 'Modèle XXL', 'Flow Control': 'Contrôle du flux', 'Boss Cells': 'Cellules XXL', Oversized: 'Arme XXL',
  'Reflective Plating': 'Blindage réfléchissant', 'Angled Plating': 'Blindage anguleux',
  'Layered Plating': 'Blindage à couches', 'Deep Plating': 'Blindage épais', 'Blast Block': 'Blocage d’explosion',
  'Cluster Capacitors': 'Batterie de condensateurs', 'Super Conduits': 'Super conduits',
};

/**
 * Effets expérimentaux, par nom anglais (le même nom sert à plusieurs modules).
 * Les noms français écrits par le jeu dans le journal sont prioritaires (voir refdata).
 */
export const SPECIAL_NAME_LABELS = {
  'Double Braced': 'Double renfort', 'Stripped Down': 'Allégé', 'Thermal Spread': 'Dispersion thermique',
  'Flow Control': 'Contrôle du flux', 'Mass Manager': 'Gestionnaire de masse', 'Deep Charge': 'Charge profonde',
  'Drive Distributors': 'Distributeurs de propulsion', 'Drag Drives': 'Propulseurs de traînée', Monstered: 'Monstrueux',
  'Cluster Capacitors': 'Condensateurs en grappe', 'Super Conduits': 'Super conduits', 'Recycling Cell': 'Cellule de recyclage',
  'Boss Cells': 'Cellules boss', Oversized: 'Surdimensionné', 'Multi-servos': 'Multi-servos',
  'Reflective Plating': 'Blindage réfléchissant', 'Angled Plating': 'Blindage incliné', 'Layered Plating': 'Blindage stratifié',
  'Deep Plating': 'Blindage profond', 'Thermo Block': 'Bloc thermique', 'Force Block': 'Bloc de force',
  'Blast Block': 'Bloc anti-explosion', 'Super Capacitors': 'Super condensateurs', 'Fast Charge': 'Charge rapide',
  'Multi-weave': 'Multi-tissage', 'Hi-Cap': 'Haute capacité', 'Lo-draw': 'Faible consommation',
  'Auto loader': 'Chargeur automatique', 'Phasing sequence': 'Séquence de phase', 'Incendiary rounds': 'Munitions incendiaires',
  'Thermal shock': 'Choc thermique', 'Thermal conduit': 'Conduit thermique', 'Thermal vent': 'Évent thermique',
  'Thermal cascade': 'Cascade thermique', 'Emissive munitions': 'Munitions émissives', 'Corrosive shell': 'Obus corrosif',
  'High yield shell': 'Obus à haut rendement', 'Smart rounds': 'Munitions intelligentes', 'Scramble spectrum': 'Spectre brouillé',
  'Concordant sequence': 'Séquence concordante', 'Regeneration sequence': 'Séquence de régénération',
  'Inertial impact': 'Impact inertiel', 'Drag munitions': 'Munitions de traînée', 'Dispersal field': 'Champ de dispersion',
  'Force shell': 'Obus de force', 'Screening shell': "Obus d'écran", 'FSD interrupt': 'Interruption FSD',
  'Ion disruptor': 'Perturbateur ionique', 'Overload munitions': 'Munitions de surcharge', 'Penetrator payload': 'Charge pénétrante',
  'Target lock breaker': 'Brise-verrouillage', 'Mass lock munition': 'Munition de blocage de masse',
};

export const SPECIAL_LABELS = {};

export const RAW_LABELS = {
  iron: 'Fer', nickel: 'Nickel', sulphur: 'Soufre', carbon: 'Carbone', phosphorus: 'Phosphore', chromium: 'Chrome',
  manganese: 'Manganèse', zinc: 'Zinc', germanium: 'Germanium', vanadium: 'Vanadium', arsenic: 'Arsenic',
  niobium: 'Niobium', tungsten: 'Tungstène', selenium: 'Sélénium', zirconium: 'Zirconium', boron: 'Bore',
  mercury: 'Mercure', molybdenum: 'Molybdène', cadmium: 'Cadmium', tin: 'Étain', polonium: 'Polonium',
  ruthenium: 'Ruthénium', technetium: 'Technétium', tellurium: 'Tellure', yttrium: 'Yttrium', antimony: 'Antimoine',
  lead: 'Plomb', rhenium: 'Rhénium',
};

export const TYPE_LABELS = { Raw: 'Matière première', Manufactured: 'Manufacturé', Encoded: 'Données' };

export const STANDARD_SLOTS = [
  { key: 'std-pp', journal: 'PowerPlant', grp: 'pp', label: 'Générateur' },
  { key: 'std-t', journal: 'MainEngines', grp: 't', label: 'Propulseurs' },
  { key: 'std-fsd', journal: 'FrameShiftDrive', grp: 'fsd', label: 'Réacteur FSD' },
  { key: 'std-ls', journal: 'LifeSupport', grp: 'ls', label: 'Support vital' },
  { key: 'std-pd', journal: 'PowerDistributor', grp: 'pd', label: 'Distributeur de puissance' },
  { key: 'std-s', journal: 'Radar', grp: 's', label: 'Détecteurs' },
  { key: 'std-ft', journal: 'FuelTank', grp: 'ft', label: 'Réservoir' },
];

export const HARDPOINT_SIZES = { 4: 'Huge', 3: 'Large', 2: 'Medium', 1: 'Small', 0: 'Tiny' };
export const HARDPOINT_LABELS = { 4: 'Énorme', 3: 'Grand', 2: 'Moyen', 1: 'Petit', 0: 'Utilitaire' };

/** Modification « la plus courante » par groupe, pour le raccourci « tout en G5 ». */
export const DEFAULT_BLUEPRINTS = {
  bh: 'Armour_HeavyDuty', pp: 'PowerPlant_Boosted', t: 'Engine_Dirty', fsd: 'FSD_LongRange',
  ls: 'LifeSupport_LightWeight', pd: 'PowerDistributor_HighFrequency', s: 'Sensor_LongRange', sg: 'ShieldGenerator_Reinforced',
  sb: 'ShieldBooster_HeavyDuty', hr: 'HullReinforcement_HeavyDuty', scb: 'ShieldCellBank_Rapid', fi: 'FSDinterdictor_LongRange',
  mc: 'MC_Overcharged', c: 'Weapon_Overcharged', pl: 'Weapon_Efficient', bl: 'Weapon_Efficient', ul: 'Weapon_Focused',
  rg: 'Weapon_ShortRange', pa: 'Weapon_Focused', fc: 'Weapon_DoubleShot', mr: 'Weapon_HighCapacity',
};

Object.assign(SPECIAL_NAME_LABELS, SPECIAL_GAME_LABELS);
