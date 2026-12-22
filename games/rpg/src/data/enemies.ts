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
  sprite: 'blob' | 'wisp' | 'plant' | 'wolf' | 'golem';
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
};
