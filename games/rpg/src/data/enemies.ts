import type { Element } from './skills';

/** Bestiaire (créatures originales nées de la Brume Muette). */
export interface AiMove {
  skill: string;
  weight: number;
  /** Condition simple : PV sous ce ratio. */
  hpBelow?: number;
  /** Ne pas répéter si le bonus est déjà actif. */
  unlessStatus?: string;
}

export interface EnemyDef {
  id: string;
  name: string;
  hp: number;
  atk: number;
  def: number;
  mag: number;
  res: number;
  spd: number;
  xp: number;
  gold: number;
  weak: Element[];
  resist: Element[];
  ai: AiMove[];
  sprite: 'blob' | 'wisp' | 'plant' | 'wolf' | 'golem' | 'bat' | 'frog' | 'fish' | 'armor' | 'shade' | 'heart';
  /** Teinte de base (variante de couleur du sprite). */
  tint?: string;
  /** Butin possible : [objet, probabilité]. */
  drops?: Array<[string, number]>;
  boss?: boolean;
}

export const ENEMIES: Record<string, EnemyDef> = {
  brumelin: {
    id: 'brumelin', name: 'Brumelin', hp: 70, atk: 16, def: 5, mag: 14, res: 8, spd: 9, xp: 8, gold: 5,
    weak: ['braise'], resist: ['brume'], sprite: 'blob',
    ai: [{ skill: 'attaque', weight: 3 }, { skill: 'souffle_brume', weight: 1 }],
    drops: [['rosee', 0.2]],
  },
  lueur: {
    id: 'lueur', name: 'Lueur errante', hp: 54, atk: 9, def: 4, mag: 19, res: 14, spd: 14, xp: 10, gold: 6,
    weak: ['givre'], resist: ['braise'], sprite: 'wisp',
    ai: [{ skill: 'etincelle', weight: 2 }, { skill: 'attaque', weight: 1 }],
    drops: [['braise_flacon', 0.15]],
  },
  ronce: {
    id: 'ronce', name: 'Ronce-chuchote', hp: 100, atk: 18, def: 9, mag: 6, res: 6, spd: 5, xp: 12, gold: 8,
    weak: ['braise'], resist: ['givre'], sprite: 'plant',
    ai: [{ skill: 'epines', weight: 2 }, { skill: 'attaque', weight: 1 }, { skill: 'fouet_ronces', weight: 2, hpBelow: 0.6 }],
    drops: [['sel_clair', 0.2]],
  },
  loup: {
    id: 'loup', name: 'Loup de brume', hp: 145, atk: 24, def: 8, mag: 4, res: 7, spd: 16, xp: 18, gold: 12,
    weak: ['foudre'], resist: [], sprite: 'wolf',
    ai: [{ skill: 'attaque', weight: 2 }, { skill: 'morsure', weight: 1 }, { skill: 'hurlement', weight: 1, unlessStatus: 'atk_up' }],
    drops: [['rosee', 0.3]],
  },
  gardien: {
    id: 'gardien', name: 'Gardien moussu', hp: 580, atk: 27, def: 15, mag: 18, res: 12, spd: 7, xp: 120, gold: 80,
    weak: ['foudre'], resist: ['brume', 'givre'], sprite: 'golem', boss: true,
    ai: [
      { skill: 'poing_pierre', weight: 3 },
      { skill: 'eboulis', weight: 2 },
      { skill: 'mousse', weight: 2, hpBelow: 0.5 },
    ],
    drops: [['meche', 1]],
  },
  // ---- Grotte des Échos (niv. 4-5)
  chauve_echo: {
    id: 'chauve_echo', name: 'Chauve-écho', hp: 145, atk: 30, def: 8, mag: 21, res: 10, spd: 20, xp: 10, gold: 10,
    weak: ['foudre'], resist: ['brume'], sprite: 'bat',
    ai: [{ skill: 'attaque', weight: 2 }, { skill: 'cri_echo', weight: 1 }],
    drops: [['rosee', 0.2]],
  },
  gravillon: {
    id: 'gravillon', name: 'Gravillon', hp: 245, atk: 32, def: 18, mag: 7, res: 8, spd: 5, xp: 14, gold: 14,
    weak: ['foudre'], resist: ['braise'], sprite: 'blob', tint: '#9a9284',
    ai: [{ skill: 'attaque', weight: 2 }, { skill: 'roule', weight: 1 }],
    drops: [['sel_clair', 0.2]],
  },
  feu_glace: {
    id: 'feu_glace', name: 'Feu-follet glacé', hp: 155, atk: 12, def: 8, mag: 32, res: 20, spd: 16, xp: 12, gold: 12,
    weak: ['braise'], resist: ['givre'], sprite: 'wisp', tint: '#8fd0ff',
    ai: [{ skill: 'givre_souffle', weight: 2 }, { skill: 'attaque', weight: 1 }],
    drops: [['eau_vive', 0.12]],
  },
  echo: {
    id: 'echo', name: 'Écho-sans-voix', hp: 1500, atk: 30, def: 16, mag: 32, res: 18, spd: 12, xp: 100, gold: 200,
    weak: ['braise'], resist: ['brume'], sprite: 'shade', tint: '#4a5a8e', boss: true,
    ai: [
      { skill: 'cri_echo', weight: 2 },
      { skill: 'griffe_ombre', weight: 2 },
      { skill: 'silence_sommeil', weight: 1, hpBelow: 0.5 },
    ],
    drops: [['grande_rosee', 1]],
  },

  // ---- Marais des Pilotis (niv. 5-7)
  crapaud: {
    id: 'crapaud', name: 'Crapaud-brume', hp: 285, atk: 37, def: 14, mag: 23, res: 12, spd: 9, xp: 10, gold: 16,
    weak: ['givre'], resist: ['brume'], sprite: 'frog',
    ai: [{ skill: 'attaque', weight: 2 }, { skill: 'langue', weight: 1 }, { skill: 'crachat', weight: 1 }],
    drops: [['rosee', 0.25]],
  },
  vasard: {
    id: 'vasard', name: 'Vasard', hp: 235, atk: 34, def: 12, mag: 28, res: 14, spd: 8, xp: 9, gold: 14,
    weak: ['braise'], resist: ['givre'], sprite: 'blob', tint: '#6f7f4a',
    ai: [{ skill: 'attaque', weight: 2 }, { skill: 'engluer', weight: 1 }, { skill: 'souffle_brume', weight: 1 }],
    drops: [['sel_clair', 0.2]],
  },
  ronce_marais: {
    id: 'ronce_marais', name: 'Ronce des vases', hp: 275, atk: 39, def: 14, mag: 9, res: 8, spd: 6, xp: 10, gold: 15,
    weak: ['braise'], resist: ['givre'], sprite: 'plant', tint: '#4a7a6a',
    ai: [{ skill: 'epines', weight: 2 }, { skill: 'attaque', weight: 1 }, { skill: 'fouet_ronces', weight: 2, hpBelow: 0.6 }],
    drops: [['rosee', 0.2]],
  },
  crapaud_roi: {
    id: 'crapaud_roi', name: 'Crapaud-roi', hp: 1900, atk: 44, def: 18, mag: 36, res: 16, spd: 10, xp: 120, gold: 260,
    weak: ['givre'], resist: ['brume'], sprite: 'frog', tint: '#b89a3a', boss: true,
    ai: [
      { skill: 'langue', weight: 2 },
      { skill: 'crachat', weight: 1 },
      { skill: 'coassement', weight: 2 },
      { skill: 'gonfle', weight: 1, unlessStatus: 'atk_up' },
    ],
    drops: [['elixir', 1]],
  },

  // ---- Tour Engloutie (niv. 7-8)
  armure_vide: {
    id: 'armure_vide', name: 'Armure vide', hp: 365, atk: 48, def: 26, mag: 7, res: 10, spd: 8, xp: 11, gold: 24,
    weak: ['foudre'], resist: ['brume'], sprite: 'armor',
    ai: [{ skill: 'attaque', weight: 2 }, { skill: 'coup_lance', weight: 1 }],
    drops: [['grande_rosee', 0.1]],
  },
  silure: {
    id: 'silure', name: 'Silure de brume', hp: 310, atk: 46, def: 16, mag: 34, res: 16, spd: 15, xp: 10, gold: 22,
    weak: ['foudre'], resist: ['givre'], sprite: 'fish',
    ai: [{ skill: 'morsure', weight: 2 }, { skill: 'vague', weight: 1 }],
    drops: [['eau_vive', 0.15]],
  },
  noye: {
    id: 'noye', name: 'Noyé errant', hp: 300, atk: 34, def: 14, mag: 44, res: 20, spd: 12, xp: 11, gold: 22,
    weak: ['braise'], resist: ['givre', 'brume'], sprite: 'shade', tint: '#3a6a74',
    ai: [{ skill: 'souffle_brume', weight: 2 }, { skill: 'etreinte', weight: 1 }],
    drops: [['sel_clair', 0.25]],
  },
  capitaine: {
    id: 'capitaine', name: 'Capitaine noyé', hp: 2800, atk: 56, def: 28, mag: 42, res: 22, spd: 13, xp: 160, gold: 400,
    weak: ['foudre'], resist: ['givre'], sprite: 'armor', tint: '#3f7a7a', boss: true,
    ai: [
      { skill: 'coup_lance', weight: 3 },
      { skill: 'vague', weight: 2 },
      { skill: 'maree_haute', weight: 1, unlessStatus: 'def_up' },
      { skill: 'ancre', weight: 2, hpBelow: 0.6 },
    ],
    drops: [['elixir', 1]],
  },

  // ---- Côte des Brisants (niv. 8-9)
  loup_embrun: {
    id: 'loup_embrun', name: 'Loup des embruns', hp: 390, atk: 53, def: 18, mag: 9, res: 14, spd: 20, xp: 12, gold: 26,
    weak: ['foudre'], resist: ['givre'], sprite: 'wolf', tint: '#8aa6c0',
    ai: [{ skill: 'attaque', weight: 2 }, { skill: 'morsure', weight: 1 }, { skill: 'hurlement', weight: 1, unlessStatus: 'atk_up' }],
    drops: [['grande_rosee', 0.15]],
  },
  murene: {
    id: 'murene', name: 'Murène des brisants', hp: 365, atk: 55, def: 20, mag: 23, res: 16, spd: 16, xp: 12, gold: 26,
    weak: ['foudre'], resist: ['givre'], sprite: 'fish', tint: '#7a6a3e',
    ai: [{ skill: 'morsure', weight: 2 }, { skill: 'attaque', weight: 1 }],
    drops: [['rosee', 0.3]],
  },
  lueur_salee: {
    id: 'lueur_salee', name: 'Lueur salée', hp: 285, atk: 14, def: 14, mag: 51, res: 26, spd: 18, xp: 12, gold: 28,
    weak: ['givre'], resist: ['braise'], sprite: 'wisp', tint: '#ffcf8a',
    ai: [{ skill: 'etincelle', weight: 2 }, { skill: 'attaque', weight: 1 }],
    drops: [['braise_flacon', 0.25]],
  },

  // ---- Sanctuaire Muet (niv. 10-12)
  ombre_muette: {
    id: 'ombre_muette', name: 'Ombre muette', hp: 470, atk: 46, def: 22, mag: 60, res: 30, spd: 16, xp: 14, gold: 34,
    weak: ['braise'], resist: ['brume'], sprite: 'shade',
    ai: [{ skill: 'souffle_brume', weight: 2 }, { skill: 'griffe_ombre', weight: 2 }, { skill: 'silence_sommeil', weight: 1 }],
    drops: [['eau_vive', 0.2]],
  },
  sentinelle: {
    id: 'sentinelle', name: 'Sentinelle muette', hp: 600, atk: 67, def: 36, mag: 12, res: 16, spd: 10, xp: 15, gold: 36,
    weak: ['foudre'], resist: ['brume'], sprite: 'armor', tint: '#9a90b8',
    ai: [{ skill: 'coup_lance', weight: 2 }, { skill: 'ancre', weight: 1 }],
    drops: [['grande_rosee', 0.2]],
  },
  aile_silence: {
    id: 'aile_silence', name: 'Aile-silence', hp: 390, atk: 57, def: 18, mag: 46, res: 20, spd: 26, xp: 13, gold: 32,
    weak: ['foudre'], resist: ['brume'], sprite: 'bat', tint: '#3a3458',
    ai: [{ skill: 'attaque', weight: 2 }, { skill: 'cri_echo', weight: 1 }],
    drops: [['rosee', 0.3]],
  },
  colosse_sel: {
    id: 'colosse_sel', name: 'Colosse de sel', hp: 2600, atk: 64, def: 34, mag: 20, res: 20, spd: 8, xp: 150, gold: 320,
    weak: ['givre'], resist: ['braise', 'brume'], sprite: 'golem', tint: '#d8d2c4', boss: true,
    ai: [
      { skill: 'poing_pierre', weight: 3 },
      { skill: 'eboulis', weight: 2 },
      { skill: 'cristallise', weight: 1, hpBelow: 0.5 },
    ],
    drops: [['elixir', 1]],
  },
  coeur: {
    id: 'coeur', name: 'Cœur de la Brume Muette', hp: 4000, atk: 70, def: 30, mag: 80, res: 30, spd: 14, xp: 0, gold: 0,
    weak: ['braise'], resist: ['brume', 'givre'], sprite: 'heart', boss: true,
    ai: [
      { skill: 'souffle_abime', weight: 2 },
      { skill: 'fil_brume', weight: 2 },
      { skill: 'etreinte', weight: 2 },
      { skill: 'silence_sommeil', weight: 1 },
      { skill: 'reconstitue', weight: 1, hpBelow: 0.4 },
    ],
  },
};
