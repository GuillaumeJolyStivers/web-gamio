// Ce que le joueur fait avec Iris dans les menus : sauces à cuisiner sur le garde-manger
// partagé, leçons, emplacements de la chaîne et builds. Aucun rendu.

import type { SaveData } from '../core/save';
import { canAfford } from './collection';
import { caidsBeaten, type IrisBuild } from './profile';
import type { IrisRule } from './iris';
import {
  MAX_CHAIN, SAUCES, gainSauceXp, sauceLessonCost, sauceLessonXp, sauceLevel, uniqueSauceChain, type SauceId,
} from './sauces';
import { MAX_LEVEL } from './mastery';
import { IRIS_SLOTS, type GearSlot } from './gear';
import { ING_TYPES, type IngType } from './ingredients';
import { pointsFor, validTalents, type Points } from './talents';
import type { IrisTalentId } from './talents-iris';

/** Prix en pièces des 4e au 9e emplacement de sauce. */
export const IRIS_SLOT_COSTS = [150_000, 3_000_000, 80_000_000, 300e6, 800e6, 2e9];

export const irisPoints = (s: SaveData): Points => pointsFor(caidsBeaten(s), s.heroes.iris.sauces, s.heroes.iris.mastery, s.heroes.iris.talents, 'iris', s);

const pay = (s: SaveData, needs: Partial<Record<IngType, number>>) => {
  for (const t of ING_TYPES) s.ingredients[t] -= needs[t] ?? 0;
};

/** Sauces dont Iris a la fiche et qu'elle n'a pas encore préparées. */
export const sauceTodo = (s: SaveData): SauceId[] => s.heroes.iris.sheets.filter((id) => !s.heroes.iris.sauces.includes(id));

export const sauceReady = (s: SaveData): boolean => sauceTodo(s).some((id) => canAfford(s.ingredients, SAUCES[id].recipe));

export function cookSauce(s: SaveData, id: SauceId): boolean {
  const iris = s.heroes.iris;
  if (!sauceTodo(s).includes(id) || !canAfford(s.ingredients, SAUCES[id].recipe)) return false;
  pay(s, SAUCES[id].recipe);
  iris.sauces.push(id);
  return true;
}

/** Leçon payante ; renvoie le nouveau niveau, `null` s'il ne change pas, `false` si refusée. */
export function lessonSauce(s: SaveData, id: SauceId): number | null | false {
  const iris = s.heroes.iris;
  const level = sauceLevel(iris.mastery, id);
  const cost = sauceLessonCost(id, level);
  if (level >= MAX_LEVEL || !iris.sauces.includes(id) || !canAfford(s.ingredients, cost)) return false;
  pay(s, cost);
  return gainSauceXp(iris.mastery, id, sauceLessonXp(level));
}

export function buySauceSlot(s: SaveData): boolean {
  const iris = s.heroes.iris;
  const price = IRIS_SLOT_COSTS[iris.slots - 3];
  if (price === undefined || iris.slots >= MAX_CHAIN || s.coins < price) return false;
  s.coins -= price;
  iris.slots++;
  // Le nouvel emplacement prend une sauce connue encore inutilisée.
  const spare = iris.sauces.find((id) => !iris.chain.includes(id));
  if (spare && iris.chain.length < iris.slots) iris.chain.push(spare);
  return true;
}

const copyRules = (r: (IrisRule | null)[]) => r.map((x) => (x ? { cond: x.cond, act: { ...x.act } } : null));

export const irisSnapshot = (s: SaveData, name: string): IrisBuild => {
  const equipped: NonNullable<IrisBuild['equipped']> = {};
  for (const sl of IRIS_SLOTS) {
    const it = s.items.find((i) => i.id === s.heroes.iris.equipped[sl]);
    if (it) equipped[sl] = { id: it.id, name: it.name };
  }
  return {
    name,
    chain: [...s.heroes.iris.chain],
    rules: copyRules(s.heroes.iris.rules),
    talents: [...s.heroes.iris.talents],
    equipped,
  };
};

/** Ce que donnerait le build aujourd'hui, sans rien modifier. */
export function irisResolve(s: SaveData, b: IrisBuild): {
  chain: SauceId[];
  rules: (IrisRule | null)[];
  talents: IrisTalentId[];
  equipped: Partial<Record<GearSlot, number>>;
} {
  const iris = s.heroes.iris;
  // Un objet vendu depuis est remplacé par celui qu'elle porte.
  const equipped = { ...iris.equipped };
  for (const sl of IRIS_SLOTS) {
    const ref = b.equipped?.[sl];
    if (ref && s.items.some((i) => i.id === ref.id && i.slot === sl)) equipped[sl] = ref.id;
  }
  return {
    equipped,
    chain: uniqueSauceChain(b.chain, iris.sauces, iris.slots),
    rules: copyRules(b.rules),
    talents: validTalents<IrisTalentId>(b.talents, irisPoints(s).total, 'iris'),
  };
}
