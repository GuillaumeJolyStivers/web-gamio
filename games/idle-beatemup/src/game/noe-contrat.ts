// CONTRAT DU TROISIÈME HÉROS (Noé « Sifflet ») : les types que les lots suivants
// implémentent, et les réglages déjà tranchés (HEROS3.md §3 à §7, coups/COUPS.md §7).
// Aucun comportement ici : le cerveau (lot 3) écrit `game/noe.ts`, `gestes.ts`, `pare.ts`.
//
// BRANCHEMENT
// - `game/noe.ts` implémente `Ally` (team.ts) et s'ajoute par `combat.addAlly`.
// - Saut : sa position est à lui (`Ally.position`). En l'air, `standing` faux : il est
//   intouchable et aucun tir ne le vise. Il choisit sa cible dans `world.foes()`.
// - « Il se retourne contre lui » : `world.claim(id, noé, { slap: 0.6 })` pour un tireur,
//   `{ share: 0.25 }` pour le caïd, `claim(id, noé)` pour un seul ennemi de la file.
// - Appuis : dans `hurt(dégâts, effet, info)`. Contact et tirs s'esquivent ; `wash` non.
//   Esquive parfaite : `info.heavy`, puis riposte par `world.hurtFoe(info.foe, …)`.
// - Paré : `foeTaken`, `guardKeep`, `gaspardHit` (« Mise à nu »). Les crans d'un ennemi
//   mort ou passé mutin s'effacent (`foeDies`, et il quitte `world.foes()`).
//   Acide d'Iris : `world.sauces(id)`. Mèche, perroquet, bourse : `world.intel`, `snuff`,
//   `scareParrot`, `unpocket`.
// - Équilibre (lot 8) : `foeHpMul` (1,1 au premier stage puis 1,25) et `waveRoles` (un
//   tireur à la place d'un sbire aux vagues 6 et 9).
// - Sauvegarde : `save.heroes.noe` (game/profile.ts, `NoeProfile`), déjà migrée.

/** Les cinq familles de couteaux : un geste se prend avec l'une et finit avec une autre. */
export type Famille = 'eminceur' | 'petit' | 'pain' | 'desosseur' | 'filet';

export interface Geste {
  id: string;
  name: string;
  prend: Famille;
  finit: Famille;
  /** Nombre de petits coups et dégâts de chacun, en multiple de son attaque. */
  hits: number;
  dmg: number;
  targets: number;
}

/** Deux gestes s'enchaînent si le suivant commence avec le couteau tenu. */
export const raccorde = (a: Pick<Geste, 'finit'>, b: Pick<Geste, 'prend'>): boolean => a.finit === b.prend;

/** Les réglages tranchés. */
export const NOE = {
  /** Coefficient unique de son attaque, calé en simulation : 1,35 fois le duo. Gaspard cumule
   * maîtrise, synergies et talents que Noé n’a pas : ce coefficient les remplace. */
  atkMul: 6,
  hpMul: 0.5,
  slotsMin: 4,
  slotsMax: 10,
  /** Enchaînement cassé : il rengaine et dégaine (s) ; la Cadence retombe. */
  draw: 0.35,
  cadence: { bonus: 0.08, max: 5 },
  jumpS: 0.45,
  /** Portée à laquelle un tireur le gifle au lieu de tirer. */
  slap: 0.6,
} as const;

/** « Paré » : la réduction de défense. */
export const PARE = {
  /** Coups de Noé par cran. */
  every: 4,
  max: 10,
  /** SON moteur : dégâts de SES coups en plus par cran (contre un caïd : `ownBoss`). */
  own: 0.025,
  ownBoss: 0.015,
  /** Ce que Gaspard et Iris en tirent, par cran. */
  per: 0.01,
  boss: 0.006,
  /** Garde des costauds et caïds perdue par cran. */
  guard: 0.03,
  /** Sans coup pendant `idle` secondes, l'ennemi repousse de `decay` crans par seconde. */
  idle: 4,
  decay: 2,
  /** Plafond de tous les bonus de « dégâts subis » confondus. */
  cap: 0.5,
  capBoss: 0.25,
  /** Ripostes et ultime : part des PV d'un caïd au plus. */
  bossHit: 0.06,
} as const;

export interface Pare {
  /** Un coup de Noé a porté (`bonus` : crans offerts par le geste). */
  hit(foe: number, bonus?: number): void;
  crans(foe: number): number;
  update(dt: number): void;
  forget(foe: number): void;
}

/** Les appuis d'esquive : un coup évité en dépense un, aucun hasard. */
export interface Appuis {
  readonly n: number;
  readonly max: number;
  /** Secondes pour en retrouver un (3 au moins). */
  readonly recharge: number;
  /** Vrai : le coup est évité. */
  spend(): boolean;
  gain(n: number): void;
  /** `links` : liens de nouilles, chacun ralentit la recharge de 25 %. */
  update(dt: number, links: number): void;
  reset(): void;
}
/** Qui il va chercher d'abord : réglage du joueur (éditeur de gestes). */
export const CONSIGNES = ['tireurs', 'soutiens', 'caid', 'gaspard'] as const;
export type Consigne = (typeof CONSIGNES)[number];

/**
 * Variété de sa chaîne (HEROS3 §6), de la forme de `varietyMul` : chaque geste en plus compte,
 * et davantage encore au-delà du sixième. La meilleure chaîne prend tous les emplacements.
 */
export const NOE_VARIETY = { short: 0.1, long: 0.12 } as const;
export const noeVarietyMul = (length: number): number =>
  1 + NOE_VARIETY.short * Math.min(3, Math.max(0, length - 3)) + NOE_VARIETY.long * Math.max(0, length - 6);

export const APPUIS = { max: 3, ceil: 4, recharge: 6, floor: 3, linkSlow: 0.25, riposte: { hits: 4, pare: 2, cd: 3 }, downS: 10, revive: 0.5, reviveAppuis: 2 } as const;
