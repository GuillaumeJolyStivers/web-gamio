/** Éléments, altérations, compétences et objets utilisables en combat. */

export type Element = 'braise' | 'givre' | 'foudre' | 'brume';
export const ELEMENT_NAMES: Record<Element, string> = { braise: 'Braise', givre: 'Givre', foudre: 'Foudre', brume: 'Brume' };
export const ELEMENT_COLORS: Record<Element | 'phys' | 'soin', string> = {
  braise: '#ff8a3c', givre: '#9fd8ff', foudre: '#ffe066', brume: '#b8a0ff', phys: '#ffffff', soin: '#a8ffb8',
};

export type StatusId = 'brulure' | 'poison' | 'saignement' | 'gel' | 'sommeil' | 'sonne' | 'provoc' | 'def_up' | 'atk_up' | 'regen';

export interface StatusDef {
  name: string;
  /** Lettre affichée sur l'icône. */
  short: string;
  color: string;
  /** Dégâts par tour, en fraction des PV max. */
  dot?: number;
  /** Soin par tour, en fraction des PV max. */
  hot?: number;
  /** Fait sauter le tour. */
  skip?: boolean;
  /** Bonus (pas une altération : non retiré par Purification). */
  buff?: boolean;
  turns: number;
}

export const STATUSES: Record<StatusId, StatusDef> = {
  brulure: { name: 'Brûlure', short: 'B', color: '#ff8a3c', dot: 0.08, turns: 3 },
  poison: { name: 'Poison', short: 'P', color: '#9be36a', dot: 0.06, turns: 4 },
  saignement: { name: 'Saignement', short: 'S', color: '#ff5a6a', dot: 0.07, turns: 3 },
  gel: { name: 'Gel', short: 'G', color: '#9fd8ff', skip: true, turns: 1 },
  sommeil: { name: 'Sommeil', short: 'Z', color: '#b8a0ff', skip: true, turns: 3 },
  sonne: { name: 'Sonné', short: '*', color: '#ffe066', skip: true, turns: 1 },
  provoc: { name: 'Provocation', short: '!', color: '#ffb347', buff: true, turns: 3 },
  def_up: { name: 'Rempart', short: 'D', color: '#8fb8ff', buff: true, turns: 3 },
  atk_up: { name: 'Rage', short: 'A', color: '#ff7a5a', buff: true, turns: 3 },
  regen: { name: 'Régénération', short: 'R', color: '#8ef0b0', buff: true, hot: 0.08, turns: 4 },
};

export type TargetKind = 'enemy' | 'allEnemies' | 'ally' | 'allyKO' | 'allAllies' | 'self';

export interface SkillDef {
  id: string;
  name: string;
  desc: string;
  cost: number;
  target: TargetKind;
  kind: 'phys' | 'mag' | 'heal' | 'buff' | 'cure' | 'revive';
  power?: number;
  hits?: number;
  element?: Element;
  status?: { id: StatusId; chance: number };
  /** Pour les ennemis : soin en fraction des PV max. */
  selfHeal?: number;
}

export const SKILLS: Record<string, SkillDef> = {
  attaque: { id: 'attaque', name: 'Attaque', desc: 'Frappe simple.', cost: 0, target: 'enemy', kind: 'phys', power: 1 },
  // Veilleur
  provocation: { id: 'provocation', name: 'Provocation', desc: 'Attire les coups ennemis sur soi (3 tours).', cost: 4, target: 'self', kind: 'buff', status: { id: 'provoc', chance: 1 } },
  rempart: { id: 'rempart', name: 'Rempart', desc: 'Défense accrue pour tout le groupe (3 tours).', cost: 7, target: 'allAllies', kind: 'buff', status: { id: 'def_up', chance: 1 } },
  coup_bouclier: { id: 'coup_bouclier', name: 'Coup de bouclier', desc: 'Frappe lourde, peut sonner.', cost: 5, target: 'enemy', kind: 'phys', power: 1.15, status: { id: 'sonne', chance: 0.35 } },
  // Lame-Vent
  double_entaille: { id: 'double_entaille', name: 'Double entaille', desc: 'Deux coups rapides.', cost: 5, target: 'enemy', kind: 'phys', power: 0.75, hits: 2 },
  lame_saignante: { id: 'lame_saignante', name: 'Lame saignante', desc: 'Entaille qui fait saigner.', cost: 6, target: 'enemy', kind: 'phys', power: 1, status: { id: 'saignement', chance: 0.65 } },
  bourrasque: { id: 'bourrasque', name: 'Bourrasque', desc: 'Tourbillon de lames sur tous les ennemis.', cost: 9, target: 'allEnemies', kind: 'phys', power: 0.62 },
  // Tisseuse de Lueur
  soin: { id: 'soin', name: 'Soin', desc: 'Rend des PV à un allié.', cost: 5, target: 'ally', kind: 'heal', power: 1.7 },
  lueur_partagee: { id: 'lueur_partagee', name: 'Lueur partagée', desc: 'Soigne tout le groupe.', cost: 12, target: 'allAllies', kind: 'heal', power: 0.95 },
  purification: { id: 'purification', name: 'Purification', desc: 'Retire les altérations d’un allié.', cost: 4, target: 'ally', kind: 'cure' },
  ravivage: { id: 'ravivage', name: 'Ravivage', desc: 'Relève un allié tombé.', cost: 15, target: 'allyKO', kind: 'revive', power: 0.35 },
  // Chante-Brume
  braise: { id: 'braise', name: 'Braise', desc: 'Flamme sur un ennemi, peut brûler.', cost: 5, target: 'enemy', kind: 'mag', power: 1.3, element: 'braise', status: { id: 'brulure', chance: 0.25 } },
  givre: { id: 'givre', name: 'Givre', desc: 'Éclats glacés, peuvent geler.', cost: 6, target: 'enemy', kind: 'mag', power: 1.2, element: 'givre', status: { id: 'gel', chance: 0.25 } },
  foudre: { id: 'foudre', name: 'Foudre', desc: 'Éclairs sur tous les ennemis.', cost: 10, target: 'allEnemies', kind: 'mag', power: 0.85, element: 'foudre' },
  berceuse: { id: 'berceuse', name: 'Berceuse de brume', desc: 'Peut endormir tous les ennemis.', cost: 8, target: 'allEnemies', kind: 'mag', power: 0.2, element: 'brume', status: { id: 'sommeil', chance: 0.45 } },
  // Nouvelles compétences de l'arbre
  frappe_sismique: { id: 'frappe_sismique', name: 'Frappe sismique', desc: 'Le sol tremble sous tous les ennemis, peut sonner.', cost: 10, target: 'allEnemies', kind: 'phys', power: 0.7, status: { id: 'sonne', chance: 0.15 } },
  concentration: { id: 'concentration', name: 'Concentration', desc: 'Augmente sa propre attaque (3 tours).', cost: 4, target: 'self', kind: 'buff', status: { id: 'atk_up', chance: 1 } },
  tempete_lames: { id: 'tempete_lames', name: 'Tempête de lames', desc: 'Quatre coups rapides sur un ennemi.', cost: 12, target: 'enemy', kind: 'phys', power: 0.5, hits: 4 },
  regeneration: { id: 'regeneration', name: 'Régénération', desc: 'Un allié regagne des PV chaque tour.', cost: 6, target: 'ally', kind: 'buff', status: { id: 'regen', chance: 1 } },
  benediction: { id: 'benediction', name: 'Bénédiction', desc: 'Tout le groupe se régénère.', cost: 16, target: 'allAllies', kind: 'buff', status: { id: 'regen', chance: 1 } },
  nova_braise: { id: 'nova_braise', name: 'Nova de braise', desc: 'Flammes sur tous les ennemis, peuvent brûler.', cost: 14, target: 'allEnemies', kind: 'mag', power: 0.85, element: 'braise', status: { id: 'brulure', chance: 0.2 } },
  eclat_givre: { id: 'eclat_givre', name: 'Éclat de givre', desc: 'Pluie de glace sur tous les ennemis.', cost: 13, target: 'allEnemies', kind: 'mag', power: 0.8, element: 'givre', status: { id: 'gel', chance: 0.12 } },
  // Ennemis
  souffle_brume: { id: 'souffle_brume', name: 'Souffle de brume', desc: '', cost: 0, target: 'enemy', kind: 'mag', power: 1, element: 'brume' },
  etincelle: { id: 'etincelle', name: 'Étincelle froide', desc: '', cost: 0, target: 'enemy', kind: 'mag', power: 1.1, element: 'braise', status: { id: 'brulure', chance: 0.2 } },
  epines: { id: 'epines', name: 'Épines', desc: '', cost: 0, target: 'enemy', kind: 'phys', power: 1, status: { id: 'poison', chance: 0.4 } },
  fouet_ronces: { id: 'fouet_ronces', name: 'Fouet de ronces', desc: '', cost: 0, target: 'allEnemies', kind: 'phys', power: 0.55 },
  morsure: { id: 'morsure', name: 'Morsure', desc: '', cost: 0, target: 'enemy', kind: 'phys', power: 1.3, status: { id: 'saignement', chance: 0.4 } },
  hurlement: { id: 'hurlement', name: 'Hurlement', desc: '', cost: 0, target: 'self', kind: 'buff', status: { id: 'atk_up', chance: 1 } },
  poing_pierre: { id: 'poing_pierre', name: 'Poing de pierre', desc: '', cost: 0, target: 'enemy', kind: 'phys', power: 1.3, status: { id: 'sonne', chance: 0.25 } },
  eboulis: { id: 'eboulis', name: 'Éboulis', desc: '', cost: 0, target: 'allEnemies', kind: 'phys', power: 0.7 },
  mousse: { id: 'mousse', name: 'Mousse ancienne', desc: '', cost: 0, target: 'self', kind: 'heal', selfHeal: 0.12 },
  // Ennemis (étape 8)
  cri_echo: { id: 'cri_echo', name: 'Cri en écho', desc: '', cost: 0, target: 'allEnemies', kind: 'mag', power: 0.6, element: 'brume', status: { id: 'sonne', chance: 0.1 } },
  roule: { id: 'roule', name: 'Roulé-boulé', desc: '', cost: 0, target: 'enemy', kind: 'phys', power: 1.4, status: { id: 'sonne', chance: 0.2 } },
  givre_souffle: { id: 'givre_souffle', name: 'Souffle de givre', desc: '', cost: 0, target: 'enemy', kind: 'mag', power: 1.1, element: 'givre', status: { id: 'gel', chance: 0.15 } },
  griffe_ombre: { id: 'griffe_ombre', name: 'Griffe d’ombre', desc: '', cost: 0, target: 'enemy', kind: 'phys', power: 1.3, status: { id: 'saignement', chance: 0.3 } },
  silence_sommeil: { id: 'silence_sommeil', name: 'Grand silence', desc: '', cost: 0, target: 'allEnemies', kind: 'mag', power: 0.4, element: 'brume', status: { id: 'sommeil', chance: 0.25 } },
  langue: { id: 'langue', name: 'Coup de langue', desc: '', cost: 0, target: 'enemy', kind: 'phys', power: 1.25 },
  crachat: { id: 'crachat', name: 'Crachat de vase', desc: '', cost: 0, target: 'enemy', kind: 'mag', power: 0.9, status: { id: 'poison', chance: 0.45 } },
  engluer: { id: 'engluer', name: 'Engluement', desc: '', cost: 0, target: 'enemy', kind: 'mag', power: 0.8, element: 'brume', status: { id: 'sonne', chance: 0.2 } },
  coassement: { id: 'coassement', name: 'Coassement royal', desc: '', cost: 0, target: 'allEnemies', kind: 'mag', power: 0.7, element: 'brume', status: { id: 'sonne', chance: 0.12 } },
  gonfle: { id: 'gonfle', name: 'Se gonfler', desc: '', cost: 0, target: 'self', kind: 'buff', status: { id: 'atk_up', chance: 1 } },
  coup_lance: { id: 'coup_lance', name: 'Coup de lance', desc: '', cost: 0, target: 'enemy', kind: 'phys', power: 1.4 },
  vague: { id: 'vague', name: 'Vague froide', desc: '', cost: 0, target: 'allEnemies', kind: 'mag', power: 0.6, element: 'givre', status: { id: 'gel', chance: 0.08 } },
  etreinte: { id: 'etreinte', name: 'Étreinte noyée', desc: '', cost: 0, target: 'enemy', kind: 'mag', power: 1.2, element: 'brume', status: { id: 'sommeil', chance: 0.2 } },
  maree_haute: { id: 'maree_haute', name: 'Marée haute', desc: '', cost: 0, target: 'self', kind: 'buff', status: { id: 'def_up', chance: 1 } },
  ancre: { id: 'ancre', name: 'Coup d’ancre', desc: '', cost: 0, target: 'allEnemies', kind: 'phys', power: 0.8, status: { id: 'sonne', chance: 0.15 } },
  cristallise: { id: 'cristallise', name: 'Cristallisation', desc: '', cost: 0, target: 'self', kind: 'heal', selfHeal: 0.1 },
  souffle_abime: { id: 'souffle_abime', name: 'Souffle de l’abîme', desc: '', cost: 0, target: 'allEnemies', kind: 'mag', power: 0.75, element: 'brume' },
  fil_brume: { id: 'fil_brume', name: 'Fil de brume', desc: '', cost: 0, target: 'enemy', kind: 'phys', power: 1.4, status: { id: 'saignement', chance: 0.35 } },
  reconstitue: { id: 'reconstitue', name: 'La brume se referme', desc: '', cost: 0, target: 'self', kind: 'heal', selfHeal: 0.07 },
};

export interface ItemDef {
  id: string;
  name: string;
  desc: string;
  price: number;
  /** Objet de quête : ni utilisable ni vendable. */
  key?: boolean;
  target: TargetKind;
  heal?: number;
  /** Lueur rendue. */
  mp?: number;
  cure?: boolean;
  revive?: number;
  damage?: { power: number; element: Element };
}

export const ITEMS: Record<string, ItemDef> = {
  rosee: { id: 'rosee', name: 'Fiole de rosée', desc: 'Rend 60 PV.', price: 20, target: 'ally', heal: 60 },
  sel_clair: { id: 'sel_clair', name: 'Sel clair', desc: 'Retire les altérations.', price: 30, target: 'ally', cure: true },
  meche: { id: 'meche', name: 'Mèche ravivée', desc: 'Relève un allié (40 % des PV).', price: 120, target: 'allyKO', revive: 0.4 },
  braise_flacon: { id: 'braise_flacon', name: 'Braise en flacon', desc: 'Inflige 45 dégâts de braise.', price: 40, target: 'enemy', damage: { power: 45, element: 'braise' } },
  eau_vive: { id: 'eau_vive', name: 'Eau vive', desc: 'Rend 25 points de Lueur.', price: 60, target: 'ally', mp: 25 },
  grande_rosee: { id: 'grande_rosee', name: 'Grande rosée', desc: 'Rend 150 PV.', price: 70, target: 'ally', heal: 150 },
  elixir: { id: 'elixir', name: 'Élixir de lanterne', desc: 'Rend tous les PV et la Lueur.', price: 300, target: 'ally', heal: 9999, mp: 999 },
  // Objets de quête
  toupie: { id: 'toupie', name: 'Toupie de Pipo', desc: 'Une toupie en bois peint, un peu ébréchée.', price: 0, target: 'self', key: true },
  herbe_lune: { id: 'herbe_lune', name: 'Herbe de lune', desc: 'Pousse dans les marais, luit faiblement la nuit.', price: 0, target: 'self', key: true },
  roue: { id: 'roue', name: 'Roue de carriole', desc: 'Une roue cerclée de fer. Orrin la cherche.', price: 0, target: 'self', key: true },
  huile: { id: 'huile', name: 'Huile de phare', desc: 'Une jarre d’huile claire, scellée à la cire.', price: 0, target: 'self', key: true },
};
