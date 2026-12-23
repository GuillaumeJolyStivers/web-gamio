// Versions des restaurants : chaque restaurant se rejoue en V2, V3… depuis la carte.
//
// Deux nombres à ne pas confondre :
// - le STAGE (`save.stage`, `enc.stage`) désigne un lieu : restaurant, version, étape 1 à 13 ;
// - le NIVEAU (`levelOf(stage)`) mesure la difficulté et la récompense : PV et dégâts des
//   ennemis, pièces, niveau des objets, `runBest`, `bestStage` et donc les étoiles.
// En V1 les deux sont égaux (bistrot 1-13, izakaya 14-26).
//
// Une version vaut 13 niveaux : le bistrot V2 est au niveau de l'izakaya V1 (14-26), le
// bistrot V3 et l'izakaya V2 aux niveaux 27-39, etc.

/** Écart entre deux versions dans le numéro de stage (laisse la place à de futures régions). */
export const VERSION_STRIDE = 1000;
export const STEPS = 13;
export const MAX_VERSION = 99;

export interface Place {
  region: number;
  /** 1 pour la V1. */
  version: number;
  /** 1 à 13. */
  step: number;
}

export function placeOf(stage: number): Place {
  const s = Math.max(1, Math.floor(stage)) - 1;
  const inWorld = s % VERSION_STRIDE;
  return { region: Math.floor(inWorld / STEPS), version: Math.floor(s / VERSION_STRIDE) + 1, step: (inWorld % STEPS) + 1 };
}

export const stageAt = (region: number, version = 1, step = 1): number => (version - 1) * VERSION_STRIDE + region * STEPS + step;

/** Niveau de difficulté et de récompense d'un stage. */
export function levelOf(stage: number): number {
  const p = placeOf(stage);
  return (p.version - 1 + p.region) * STEPS + p.step;
}

/** Stages libérés (0 à 13) par restaurant puis par version : `cleared[region][version - 1]`. */
export type Cleared = number[][];

export const clearedIn = (c: Cleared, region: number, version: number): number => c[region]?.[version - 1] ?? 0;
export const isVersionDone = (c: Cleared, region: number, version: number): boolean => clearedIn(c, region, version) >= STEPS;

/** Version la plus haute ouverte (0 : restaurant verrouillé). La V1 s'ouvre quand le restaurant d'avant est libéré en V1. */
export function openVersion(c: Cleared, region: number): number {
  if (region > 0 && !isVersionDone(c, region - 1, 1) && !clearedIn(c, region, 1)) return 0;
  let v = 1;
  while (v < MAX_VERSION && isVersionDone(c, region, v)) v++;
  return v;
}

/** Où « Jouer » dépose Gaspard : première étape pas encore libérée, ou le début si la version est finie. */
export function entryStage(c: Cleared, region: number, version: number): number {
  const done = clearedIn(c, region, version);
  return stageAt(region, version, done >= STEPS ? 1 : done + 1);
}

/**
 * Stage suivant quand l'avancée est automatique. Après une Passe en V1 : le restaurant suivant
 * s'il n'est pas encore libéré ; sinon le même restaurant, version suivante.
 * `c` doit déjà compter le stage qui vient d'être libéré.
 */
export function nextStage(stage: number, c: Cleared, regions: number): number {
  const p = placeOf(stage);
  if (p.step < STEPS) return stage + 1;
  if (p.version === 1 && p.region + 1 < regions && !isVersionDone(c, p.region + 1, 1)) return entryStage(c, p.region + 1, 1);
  return stageAt(p.region, Math.min(MAX_VERSION, p.version + 1));
}

/** Marque un stage comme libéré ; vrai si la version vient d'être finie pour la première fois. */
export function clearStage(c: Cleared, stage: number): boolean {
  const p = placeOf(stage);
  const row = (c[p.region] ??= []);
  const before = row[p.version - 1] ?? 0;
  while (row.length < p.version) row.push(0);
  row[p.version - 1] = Math.max(before, p.step);
  return before < STEPS && p.step === STEPS;
}

/** Bonus propres à la version, en plus de ceux du niveau (pièces et niveau des objets). */
export const versionLoot = (version: number): { ingredients: number; itemChance: number } => ({
  ingredients: 1 + 0.5 * (version - 1),
  itemChance: 1 + 0.25 * (version - 1),
});

/** Ancien numéro (avant les versions : tours du monde de 26 stages) vers un stage de même niveau. */
export function fromLinear(old: number): number {
  const s = Math.max(1, Math.floor(old)) - 1;
  const tour = Math.floor(s / 26);
  const region = Math.floor((s % 26) / STEPS);
  return stageAt(region, Math.min(MAX_VERSION, 2 * tour + 1), (s % STEPS) + 1);
}
