// Les neuf secondes formes d'Iris (COUPS.md §1) : même sauce, mêmes réactions, autre
// livraison. Une sauce ne figure jamais sous ses deux formes : on choisit (`heroes.iris.form`).
// Données, fiches et contrat avec le rendu ; aucun rendu ici.
//
// DÉCRIRE UN TIR (game/iris.ts, `IrisShot`)
//   forme : 2 (absent : forme de base, rien ne change) ;
//   cibles : identifiants des ennemis visés, la principale (= targetId) en premier ;
//   coups : nombre d'impacts. Le rendu en donne les instants, le jeu appelle
//           `brain.impact(tir, k)` à chacun, k de 0 à coups − 1.
// CE QUE LE RENDU FOURNIT : `FormeFx`, sur SauceFx (les méthodes absentes sont ignorées).

import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { SauceTarget } from '../render/sauce-fx';
import type { IngType } from './ingredients';
import type { IrisProfile } from './profile';
import type { SauceId } from './sauces';

export type ZoneGenre = 'flaque' | 'rideau';

export interface FormeFx {
  /** Jette la seconde forme ; renvoie l'instant (s) de chaque impact, dans l'ordre. */
  tirForme?(sauce: SauceId, depart: Vector3, cibles: SauceTarget[], bec?: () => Vector3): number[];
  /** Zone au sol (une seule à la fois), puis sa fin. */
  zone?(genre: ZoneGenre, centre: Vector3, rayon: number, duree: number): void;
  zoneFin?(genre: ZoneGenre): void;
  /** Praline : collée sur la cible, elle éclate dans `delai` secondes. */
  bombe?(cible: SauceTarget, delai: number): void;
  eclate?(cible: SauceTarget, voisins: SauceTarget[]): void;
}

/** Sons des secondes formes, sur SauceSfx (absents : ceux du tir de base). */
export interface FormeSfx {
  forme?(sauce: SauceId): void;
  formeImpact?(sauce: SauceId, k: number): void;
  eclate?(): void;
}

export interface FormeDef {
  sauce: SauceId;
  name: string;
  /** Ce qu'on voit, et l'effet propre affiché au joueur. */
  vu: string;
  effet: string;
  /** Caïd qui donne la fiche, à cette version ou plus haute. */
  caid: string;
  caidName: string;
  version: number;
  recette: Partial<Record<IngType, number>>;
  /** Dégâts directs de chaque impact, en multiple de l'attaque d'Iris (avant maîtrise). */
  dmg: number[];
  /** Dégâts aux voisins d'une explosion. */
  voisins?: number;
  cadence: number;
  range: number;
  /** Cibles au plus, la principale comprise. */
  cibles: number;
}

export const FORMES: Record<SauceId, FormeDef> = {
  piquante: {
    sauce: 'piquante', name: 'La Fontaine à Regrets', vu: 'Un filet rouge qui ne s’arrête pas et grossit.',
    effet: 'Cinq impacts sur la même cible, de plus en plus forts ; les cinq au but : brûlure +25 %.',
    caid: 'marquis-matsutake', caidName: 'le Marquis Matsutake', version: 1, recette: { legume: 40, lipide: 20, epice: 3 },
    dmg: [0.08, 0.1, 0.12, 0.14, 0.18], cadence: 1, range: 5.5, cibles: 1,
  },
  acide: {
    sauce: 'acide', name: 'La Rondelle Ricochet', vu: 'Une goutte plate qui rebondit d’aliment en aliment.',
    effet: 'Rebondit sur trois ennemis, qu’elle corrode.',
    caid: 'grand-pere-lambi', caidName: 'Grand-Père Lambi', version: 1, recette: { proteine: 40, fruit: 20, epice: 3 },
    dmg: [0.4, 0.29, 0.2], cadence: 0.75, range: 6.5, cibles: 3,
  },
  grasse: {
    sauce: 'grasse', name: 'Le Parquet au Beurre', vu: 'Une flaque dorée qui s’étale devant la mêlée.',
    effet: 'Trois ennemis, puis la flaque reste 3 s : qui y entre devient glissant.',
    caid: 'dame-kinchaku', caidName: 'Dame Kinchaku', version: 1, recette: { lipide: 40, glucide: 20, epice: 3 },
    dmg: [0.5], cadence: 0.85, range: 5, cibles: 3,
  },
  sucree: {
    sauce: 'sucree', name: 'La Praline à Retardement', vu: 'Une boule de caramel qui colle, gonfle et éclate.',
    effet: 'Éclate après 1,2 s : deux voisins touchés et collants ; la réaction a lieu à l’éclatement.',
    caid: 'veuve-tourment', caidName: 'La Veuve Tourment d’Amour', version: 1, recette: { glucide: 40, fruit: 20, epice: 3 },
    dmg: [1.25], voisins: 0.65, cadence: 1, range: 6, cibles: 3,
  },
  salee: {
    sauce: 'salee', name: 'L’Averse de Gros Sel', vu: 'Une gerbe blanche monte et retombe en grains.',
    effet: 'Quatre ennemis, la ligne arrière d’abord : les soutiens sont atteints.',
    caid: 'pere-saumure', caidName: 'le Père Saumure', version: 2, recette: { legume: 60, proteine: 25, epice: 5 },
    dmg: [0.27], cadence: 1, range: 8, cibles: 4,
  },
  mousse: {
    sauce: 'mousse', name: 'Le Cumulus Savant', vu: 'Un petit nuage qui dérive le long de la file.',
    effet: 'Gonfle tous ceux qu’il traverse (quatre au plus).',
    caid: 'colonel-caille', caidName: 'le Colonel Caillé', version: 2, recette: { proteine: 60, glucide: 25, epice: 5 },
    dmg: [0.17, 0.17, 0.17, 0.17], cadence: 1.2, range: 7, cibles: 4,
  },
  chien: {
    sauce: 'chien', name: 'Le Confetti d’Oignon-Pays', vu: 'Trois giclées vertes et des brins qui volent.',
    effet: 'Trois ennemis. Mordant : trois coups sur la cible principale, un sur les autres.',
    caid: 'grand-dessale', caidName: 'le Grand Dessalé', version: 2, recette: { proteine: 60, legume: 25, epice: 5 },
    dmg: [0.48, 0.48, 0.48], cadence: 0.8, range: 4.5, cibles: 3,
  },
  cocoGivree: {
    sauce: 'cocoGivree', name: 'La Boule Polaire à Roulettes', vu: 'Une boule blanche qui roule, grossit et laisse du givre.',
    effet: 'Trois ennemis en ligne givrés, mèches éteintes.',
    caid: 'quartier-maitre-coco', caidName: 'le Quartier-Maître Coco', version: 2, recette: { fruit: 60, lipide: 25, epice: 5 },
    dmg: [0.7, 0.55, 0.45], cadence: 1.1, range: 6.5, cibles: 3,
  },
  boucanee: {
    sauce: 'boucanee', name: 'Le Rideau Qui Pique', vu: 'Un mur de fumée ambrée devant la mêlée.',
    effet: 'Rideau de 3 s : qui est dedans est enfumé (défensif).',
    caid: 'boucan-fume', caidName: 'Boucan le Fumé', version: 2, recette: { proteine: 60, lipide: 25, epice: 5 },
    dmg: [0.38], cadence: 1.2, range: 4, cibles: 4,
  },
};

export type Formes = Partial<Record<SauceId, 2>>;

/** Ce qui fait chaque forme, hors du tableau ci-dessous. */
export const RF = {
  /** Praline : délai avant l'éclatement, et rayon de ses éclats. */
  pralineS: 1.2,
  pralineR: 1.5,
  /** Parquet au beurre : rayon (les trois cibles y tiennent) et durée. */
  flaqueR: 1.2,
  flaqueS: 3,
  /** Rideau : profondeur et durée. */
  rideauR: 1.4,
  rideauS: 3,
  /** Fontaine : brûlure en plus quand les cinq impacts touchent la même cible. */
  fontaineBrulure: 1.25,
  /** Boule polaire : écart de profondeur encore « en ligne ». */
  ligneZ: 1,
};

/** Dégâts par seconde en multiple de l'attaque : sur la cible principale, et si tout touche. */
export function parSeconde(f: FormeDef): { une: number; tout: number } {
  const sum = f.dmg.reduce((a, b) => a + b, 0);
  if (f.cibles === 1) return { une: sum / f.cadence, tout: sum / f.cadence };
  if (f.dmg.length > 1) return { une: f.dmg[0] / f.cadence, tout: sum / f.cadence };
  return { une: f.dmg[0] / f.cadence, tout: (f.dmg[0] + (f.voisins ?? f.dmg[0]) * (f.cibles - 1)) / f.cadence };
}

/** La fiche que ce caïd lui doit (rien de rétroactif : il faut le battre avec elle). */
export function grantFormeSheet(p: IrisProfile, caid: string, version: number): SauceId | null {
  const f = Object.values(FORMES).find((x) => x.caid === caid && version >= x.version && !p.sheets2.includes(x.sauce) && !p.forms2.includes(x.sauce));
  if (!f) return null;
  p.sheets2.push(f.sauce);
  return f.sauce;
}

/** Grande Tournée : les fiches restent, la cuisine est à refaire. */
export function tourFormes(p: IrisProfile): void {
  for (const id of p.forms2) if (!p.sheets2.includes(id)) p.sheets2.push(id);
  p.forms2 = [];
  p.form = {};
}
