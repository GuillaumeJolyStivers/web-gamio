// Les neuf sauces d'Iris « Ravigote » et les types communs de la V3 (SauceId, ReactionId),
// importés par le modèle, les effets et les sons. Données et fonctions pures : aucun rendu.
//
// Comment brancher
// ----------------
// 1. Modèle, effets, sons : importer `SauceId`, `ReactionId` et `SAUCES[id].color` d'ici.
// 2. Sauvegarde (fiche `heroes.iris`) : `known: SauceId[]`, `sheets: SauceId[]`,
//    `chain: SauceId[]` (nettoyée par `uniqueSauceChain`), `mastery: SauceMasteryXp`.
// 3. Collection : à la première victoire sur un caïd, `SAUCE_SHEETS` donne la fiche ;
//    la cuisine se fait avec `SAUCES[id].recipe` (même `canAfford`/paiement que les coups).
// 4. Arrivée d'Iris après le Pot-au-feu Suprême avec `STARTING_SAUCES`.
// 5. Le moteur d'états est dans `reactions.ts`, Iris elle-même dans `iris.ts`.

import { ING_TYPES, type IngType } from './ingredients';
import { MAX_LEVEL, DMG_PER_LEVEL, masteryOf, xpToNext } from './mastery';

/** Les six formes de jet (et sons de tir) : render/sauce-fx.ts, core/sauce-sfx.ts. */
export type SauceGeste = 'piquante' | 'acide' | 'grasse' | 'sucree' | 'salee' | 'mousse';
export type SauceId = SauceGeste | 'chien' | 'cocoGivree' | 'boucanee';
export type ReactionId =
  | 'huilePimentee' | 'caramelisation' | 'effervescence' | 'emulsion' | 'marinade'
  | 'chocThermique' | 'boucanage' | 'bonneMorsure';

export interface SauceDef {
  id: SauceId;
  name: string;
  /** Couleur de la sauce : embout, cartouchière, projectile, taches, interface. */
  color: string;
  /** Dégâts directs d'un tir, en multiple de l'attaque d'Iris. */
  dmg: number;
  /** Durée d'un tir (s) à vitesse 1 : la cadence. */
  cadence: number;
  /** Portée devant Iris (m). */
  range: number;
  /** Durée de la sauce posée (s). */
  duration: number;
  /** Nom de l'effet posé et ce qu'il fait, affiché au joueur. */
  effectName: string;
  effect: string;
  /** Multiplicateurs par type d'ingrédient (dégâts et force de l'effet) ; 1 par défaut. */
  sens: Partial<Record<IngType, number>>;
  /** Réplique d'Iris quand on consulte la sauce. */
  quip: string;
  /** Le principe réel, en une phrase. */
  principle: string;
  /** Ingrédients par type (vide : sauce connue dès l'arrivée). */
  recipe: Partial<Record<IngType, number>>;
  /**
   * Forme du jet et son du tir : la sauce a les siens (son identifiant) ou emprunte la plus
   * proche des six. Le geste d'Iris, lui, est propre à chacune (render/iris-tirs.ts).
   */
  geste?: SauceGeste;
}

/** Réglages des effets posés (lus par reactions.ts) : un seul endroit à retoucher. */
export const S = {
  /** Piquante : brûlure, en multiple de l'attaque par seconde. */
  burnDps: 0.2,
  burnTick: 0.5,
  /** Acide : part de la garde et du bouclier de soutien qui reste. */
  corrosionKeep: 0.65,
  /** Grasse : chute (étourdi), et temps avant de pouvoir retomber. */
  fallStun: 1,
  fallStunBoss: 0.4,
  fallCd: 6,
  fallCdBoss: 12,
  /** Sucrée : vitesse de marche et d'attaque qui restent. */
  slowMove: 0.55,
  slowMoveBoss: 0.8,
  slowAttack: 0.85,
  slowAttackBoss: 0.92,
  /** Salée : dégâts subis en plus, soins reçus et donnés qui restent. */
  dryTaken: 1.04,
  dryHeal: 0.4,
  /** Mousse : l'ennemi flotte sur place et attaque moins vite. */
  puffAttack: 0.6,
  puffAttackBoss: 0.8,
  puffFloatS: 2,
  puffImmune: 3,
  /** Chien : « Mordant », les prochains coups de Gaspard font plus mal. */
  biteHits: 3,
  biteMul: 1.2,
  biteS: 8,
  /** Coco givrée : part de la cadence d'attaque qui reste (et mèches éteintes). */
  chillAttack: 0.6,
  chillAttackBoss: 0.8,
  /** Boucanée : part des coups de l'ennemi enfumé qui tombent à côté. */
  smokeMiss: 0.25,
  smokeMissBoss: 0.15,
};

/** La forme de jet de cette sauce. */
export const gesteDe = (id: SauceId): SauceGeste => SAUCES[id].geste ?? (id as SauceGeste);

export const SAUCES: Record<SauceId, SauceDef> = {
  piquante: {
    id: 'piquante', name: 'Piquante', color: '#e03a20', dmg: 0.56, cadence: 0.75, range: 7, duration: 4,
    effectName: 'Brûlure', effect: 'Brûle pendant 4 s, sans se soucier de la garde.',
    sens: { lipide: 1.3, fruit: 0.85 },
    quip: 'Huit mille sur l’échelle de Scoville. Je les ai comptés, un par un.',
    principle: 'La capsaïcine du piment active les capteurs de chaleur de la peau et de la langue : le cerveau croit à une brûlure.',
    recipe: {},
  },
  acide: {
    id: 'acide', name: 'Acide', color: '#c9e23a', dmg: 0.46, cadence: 0.7, range: 6.5, duration: 5,
    effectName: 'Corrosion', effect: 'La garde des gros et les boucliers fondent d’un tiers ; ronge les carapaces.',
    sens: { proteine: 1.3, fruit: 0.85 },
    quip: 'Vinaigre et citron. pH deux et demi. Je suis très fière de ce demi.',
    principle: 'L’acide dénature les protéines : elles se déplient, comme un poisson cru qui blanchit dans le jus de citron.',
    recipe: {},
  },
  grasse: {
    id: 'grasse', name: 'Grasse', color: '#f2bc3c', dmg: 0.65, cadence: 0.5, range: 6, duration: 6,
    effectName: 'Glissant', effect: 'Au prochain pas ou au prochain coup de Gaspard, l’ennemi tombe sur place (étourdi 1 s, une fois). Inflammable.',
    sens: { legume: 1.2, lipide: 0.85 },
    quip: 'Beurre clarifié. C’est scientifique. Et délicieux. Surtout scientifique.',
    principle: 'Une fine couche de gras empêche deux surfaces de s’accrocher : c’est un lubrifiant.',
    recipe: {},
  },
  sucree: {
    id: 'sucree', name: 'Sucrée', color: '#b96a1c', dmg: 0.8, cadence: 0.65, range: 6, duration: 4,
    effectName: 'Collant', effect: 'Ralentit la marche et un peu les attaques.',
    sens: { glucide: 1.3, lipide: 0.9 },
    quip: 'Sirop à soixante-cinq pour cent. Personne ne court dans du miel.',
    principle: 'Plus un sirop contient de sucre, plus il est visqueux : il coule lentement et il colle.',
    recipe: { glucide: 25, fruit: 8, epice: 2 },
  },
  salee: {
    id: 'salee', name: 'Salée', color: '#7a4524', dmg: 0.52, cadence: 0.65, range: 7, duration: 6,
    effectName: 'Desséché', effect: 'Soins reçus et donnés divisés, résistance entamée (+4 % de dégâts subis).',
    sens: { legume: 1.3, glucide: 0.9 },
    quip: 'Saumure maison. Pas de panique, je ne resalerai pas. Si, un peu.',
    principle: 'Par osmose, l’eau sort des cellules vers le côté le plus salé : voilà pourquoi le sel fait dégorger le concombre.',
    recipe: { legume: 30, proteine: 25, epice: 3 },
  },
  mousse: {
    id: 'mousse', name: 'Mousse au bicarbonate', color: '#e9f0f8', dmg: 0.6, cadence: 0.85, range: 5.5, duration: 3,
    effectName: 'Gonflé', effect: 'Enfle et flotte sur place 2 s ; attaque 40 % moins vite. Nettoie l’encre.',
    sens: { fruit: 1.3, proteine: 0.9 },
    quip: 'Bicarbonate, blanc d’œuf, air. Le nuage le plus savant du quartier.',
    principle: 'Le bicarbonate est une base : au contact d’un acide, il libère du dioxyde de carbone, un gaz qui fait des bulles.',
    recipe: { lipide: 18, glucide: 30, fruit: 12, epice: 4 },
  },
  // --- La Cambuse (région 3). Gestes voulus, à dessiner avec ceux d'Iris : ------
  // chien      : à genoux, elle secoue le bocal à deux mains puis le lance d'un coup
  //              de poignet bas, comme on jette une poignée d'herbes (repli : salée).
  // cocoGivree : elle tourne la manivelle d'une sorbetière à la hanche, puis tire bras
  //              tendu en détournant la tête du froid (repli : mousse).
  // boucanee   : elle souffle dans l'embout comme sur des braises, puis balaie de
  //              gauche à droite en reculant, l'autre main chassant la fumée (repli : sucrée).
  chien: {
    id: 'chien', name: 'Chien', color: '#4f9a2e', dmg: 0.62, cadence: 0.65, range: 6.5, duration: 6, geste: 'salee',
    effectName: 'Mordant', effect: 'Les 3 prochains coups de Gaspard sur la cible font 20 % de plus.',
    sens: { proteine: 1.3, glucide: 0.9 },
    quip: 'Sauce chien. Aucun chien. Je précise à chaque fois.',
    principle: 'Versées sur les herbes hachées, l’huile et l’eau chaudes libèrent leurs arômes sans les cuire.',
    recipe: { legume: 34, proteine: 20, lipide: 10, epice: 3 },
  },
  cocoGivree: {
    id: 'cocoGivree', name: 'Coco givrée', color: '#eef6f4', dmg: 0.74, cadence: 0.75, range: 6, duration: 4, geste: 'mousse',
    effectName: 'Givré', effect: 'Attaque 40 % moins vite ; mèche et feu éteints sur lui.',
    sens: { fruit: 1.3, lipide: 0.85 },
    quip: 'Moins six degrés. Mes doigts aussi.',
    principle: 'Le sel abaisse la température de fusion de la glace : la sorbetière descend sous zéro et le lait de coco prend.',
    recipe: { fruit: 30, lipide: 18, glucide: 14, epice: 3 },
  },
  boucanee: {
    id: 'boucanee', name: 'Boucanée', color: '#a8652a', dmg: 0.68, cadence: 0.65, range: 6.5, duration: 5, geste: 'sucree',
    effectName: 'Enfumé', effect: 'Ne voit plus la bourse ni les soins ; frappe à côté une fois sur quatre.',
    sens: { lipide: 1.2, legume: 0.9 },
    quip: 'Fumée de bagasse. Toussez, c’est artisanal.',
    principle: 'La fumée de bois dépose des composés aromatiques qui parfument et aident à conserver.',
    recipe: { proteine: 32, lipide: 20, legume: 16, epice: 4 },
  },
};

export const SAUCE_IDS = Object.keys(SAUCES) as SauceId[];

/** Sauces d'Iris à son arrivée, et sa chaîne de départ. */
export const STARTING_SAUCES: SauceId[] = ['piquante', 'acide', 'grasse'];
export const DEFAULT_SAUCE_CHAIN: SauceId[] = ['grasse', 'piquante', 'acide'];
export const MIN_CHAIN = 3;
export const MAX_CHAIN = 9;

/** Fiche offerte par un caïd de l'izakaya ou de la Cambuse (id de famille) à la première victoire. */
export const SAUCE_SHEETS: [family: string, sauce: SauceId, boss: string][] = [
  ['poissons', 'sucree', 'le Capitaine Daurade'],
  ['saumure', 'salee', 'le Père Saumure'],
  ['soja', 'mousse', 'le Colonel Caillé'],
  ['morue', 'chien', 'le Grand Dessalé'],
  ['fruits', 'cocoGivree', 'le Quartier-Maître Coco'],
  ['boucaniere', 'boucanee', 'Boucan le Fumé'],
];

export const sensitivity = (sauce: SauceId, ing: IngType): number => SAUCES[sauce].sens[ing] ?? 1;

export interface ReactionDef {
  id: ReactionId;
  name: string;
  /** Ordre qui donne l'effet plein : `first` posée, puis `second` tirée. */
  first: SauceId;
  second: SauceId;
  color: string;
  effect: string;
  principle: string;
}

export const REACTIONS: Record<ReactionId, ReactionDef> = {
  huilePimentee: {
    id: 'huilePimentee', name: 'Huile pimentée', first: 'grasse', second: 'piquante', color: '#ff7a1a',
    effect: 'Brûlure forte et longue, qui gagne les voisins.',
    principle: 'La capsaïcine se dissout bien dans le gras et très mal dans l’eau : l’huile l’emporte et l’étale.',
  },
  caramelisation: {
    id: 'caramelisation', name: 'Caramélisation', first: 'sucree', second: 'piquante', color: '#d98a1c',
    effect: 'L’ennemi durcit sur place ; le prochain coup lourd de Gaspard le casse.',
    principle: 'Chauffé vers 170 °C, le sucre fond, brunit en caramel, puis durcit en refroidissant.',
  },
  effervescence: {
    id: 'effervescence', name: 'Effervescence', first: 'mousse', second: 'acide', color: '#d8f6ff',
    effect: 'Explosion de mousse en zone.',
    principle: 'Un acide et le bicarbonate donnent de l’eau, un sel et du dioxyde de carbone : le gaz fait tout mousser.',
  },
  emulsion: {
    id: 'emulsion', name: 'Émulsion', first: 'acide', second: 'grasse', color: '#eee27a',
    effect: 'Corrosion et glissade passent aux voisins ; personne n’est déplacé.',
    principle: 'Une émulsion disperse de fines gouttes d’un liquide dans un autre avec lequel il ne se mélange pas, comme l’huile dans le vinaigre.',
  },
  marinade: {
    id: 'marinade', name: 'Marinade', first: 'salee', second: 'acide', color: '#c9854a',
    effect: 'Chair attendrie : dégâts subis et critiques de Gaspard en hausse.',
    principle: 'Dans une marinade, le sel aide la chair à retenir son eau et l’acide détend les protéines de surface : elle devient tendre.',
  },
  chocThermique: {
    id: 'chocThermique', name: 'Choc thermique', first: 'cocoGivree', second: 'piquante', color: '#8fe0ff',
    effect: 'Craquement : deux fois l’attaque d’Iris sur la cible et deux voisins.',
    principle: 'Un brusque changement de température dilate un côté avant l’autre : la matière craque.',
  },
  boucanage: {
    id: 'boucanage', name: 'Boucanage', first: 'salee', second: 'boucanee', color: '#d09048',
    effect: 'Plus aucun soin reçu et 10 % de dégâts subis en plus.',
    principle: 'Saler puis fumer retire l’eau et dépose des composés qui freinent les microbes : la vieille conservation des marins.',
  },
  bonneMorsure: {
    id: 'bonneMorsure', name: 'Bonne morsure', first: 'grasse', second: 'chien', color: '#7ac038',
    effect: 'Le Mordant saute sur trois voisins.',
    principle: 'Beaucoup d’arômes se dissolvent mieux dans le gras que dans l’eau : l’huile les porte partout.',
  },
};

export const REACTION_IDS = Object.keys(REACTIONS) as ReactionId[];

/** La réaction entre une sauce déjà posée et la suivante ; `full` : dans le bon ordre. */
export function reactionFor(posed: SauceId, shot: SauceId): { id: ReactionId; full: boolean } | null {
  for (const r of Object.values(REACTIONS)) {
    if (r.first === posed && r.second === shot) return { id: r.id, full: true };
    if (r.first === shot && r.second === posed) return { id: r.id, full: false };
  }
  return null;
}

/** Un seul exemplaire de chaque sauce, connues seulement, au plus `slots`. */
export function uniqueSauceChain(chain: readonly unknown[], known: readonly SauceId[], slots = MAX_CHAIN): SauceId[] {
  const out = [...new Set(chain.filter((x): x is SauceId => known.includes(x as SauceId)))];
  for (const s of known) {
    if (out.length >= Math.min(MIN_CHAIN, known.length)) break;
    if (!out.includes(s)) out.push(s);
  }
  return out.slice(0, Math.max(MIN_CHAIN, Math.min(MAX_CHAIN, slots)));
}

// --- Maîtrise : mêmes courbes que les coups (mastery.ts), 1 point par tir qui touche. ---

export type SauceMasteryXp = Partial<Record<SauceId, number>>;

export const sauceLevel = (xp: SauceMasteryXp, id: SauceId): number => masteryOf(xp[id] ?? 0).level;

export function gainSauceXp(xp: SauceMasteryXp, id: SauceId, n = 1): number | null {
  const before = sauceLevel(xp, id);
  if (before >= MAX_LEVEL) return null;
  xp[id] = (xp[id] ?? 0) + n;
  const after = sauceLevel(xp, id);
  return after > before ? after : null;
}

export interface TunedSauce {
  dmg: number;
  cadence: number;
  duration: number;
  /** Force de l'effet posé (niveau 6). */
  potency: number;
}

/** Paliers : niv. 3 effet plus long, niv. 6 effet plus fort, niv. 10 tir plus rapide. */
export const SAUCE_PERKS: [string, string, string] = ['Effet 25 % plus long', 'Effet 15 % plus fort', 'Tir 8 % plus rapide'];

export function tunedSauce(id: SauceId, level: number): TunedSauce {
  const d = SAUCES[id];
  return {
    dmg: d.dmg * (1 + DMG_PER_LEVEL * (level - 1)),
    cadence: d.cadence * (level >= 10 ? 0.92 : 1),
    duration: d.duration * (level >= 3 ? 1.25 : 1),
    potency: level >= 6 ? 1.15 : 1,
  };
}

/** Leçon payante : épices et un peu du type qui fait la force de la sauce. */
export function sauceLessonCost(id: SauceId, level: number): Partial<Record<IngType, number>> {
  const main = ING_TYPES.find((t) => (SAUCES[id].sens[t] ?? 1) > 1) ?? 'legume';
  // Même échelle que les leçons de Gaspard (mastery.ts) : quelques dizaines.
  return { epice: Math.ceil(level / 3), [main]: 4 * level };
}

export const sauceLessonXp = (level: number): number => Math.ceil(xpToNext(level) * 0.25);
