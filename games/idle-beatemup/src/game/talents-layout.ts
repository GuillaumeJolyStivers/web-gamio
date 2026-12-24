// La forme commune des six arbres : 26 cases par branche (les 6 talents d'origine au
// milieu, 20 autour), leurs prérequis, les choix exclusifs, le sommet et les passerelles
// entre branches voisines. Les effets sont décrits dans talents-gaspard.ts et talents-iris.ts.

import { describe, type Effect } from './talent-effects';

export interface Talent<Id extends string = string> {
  id: Id;
  name: string;
  /** Ce que ça fait au premier rang, en jeu. */
  effect: string;
  /** De la voix du héros. */
  quip: string;
  /** Points par rang. */
  cost: number;
  ranks: number;
  major?: boolean;
  summit?: boolean;
  /** Un seul de ces talents au premier rang au moins (liste vide : racine). */
  req: Id[];
  /** Choix exclusif : un seul talent par groupe. */
  excl?: string;
  /** Points à avoir dépensés dans la branche. */
  gate?: number;
  /** Place dans la branche : colonne 0 à 4, rangée 0 à 10. */
  col: number;
  row: number;
  /** Effets décrits en données (vide : talent d'origine, écrit dans le combat). */
  fx: Effect[];
}

export interface Branch<Id extends string = string> {
  id: string;
  name: string;
  pitch: string;
  color: string;
  talents: Talent<Id>[];
}

/** Points à dépenser dans la branche avant de pouvoir prendre son sommet. */
export const SUMMIT_GATE = 30;

/** Les cases, dans l'ordre de l'arbre. `old` : rang du talent d'origine (0 à 5). */
const SLOTS = {
  s1: { col: 2, row: 0, old: 0 },
  a: { col: 1, row: 1, ranks: 5, req: ['s1'] },
  s2: { col: 2, row: 1, old: 1, req: ['s1'] },
  b: { col: 3, row: 1, ranks: 5, req: ['s1'] },
  c: { col: 0, row: 2, ranks: 4, req: ['a'], left: 'f' },
  d: { col: 1, row: 2, cost: 2, req: ['a', 's2'] },
  e: { col: 3, row: 2, cost: 2, req: ['s2', 'b'] },
  f: { col: 4, row: 2, ranks: 4, req: ['b'], right: 'c' },
  s3: { col: 2, row: 3, old: 2, req: ['s2', 'd', 'e'] },
  g: { col: 0, row: 3, cost: 2, req: ['c', 'd'] },
  h: { col: 4, row: 3, cost: 2, req: ['f', 'e'] },
  s4: { col: 2, row: 4, old: 3, req: ['s3'] },
  M2: { col: 1, row: 4, cost: 3, major: true, excl: 'M', req: ['d', 'g', 's3'] },
  M3: { col: 3, row: 4, cost: 3, major: true, excl: 'M', req: ['e', 'h', 's3'] },
  i: { col: 0, row: 5, ranks: 3, req: ['g', 'M2'], left: 'j' },
  j: { col: 4, row: 5, ranks: 3, req: ['h', 'M3'], right: 'i' },
  s5: { col: 2, row: 6, old: 4, req: ['s4'] },
  k: { col: 1, row: 6, cost: 2, req: ['M2', 'i'] },
  l: { col: 3, row: 6, cost: 2, req: ['M3', 'j'] },
  s6: { col: 2, row: 7, old: 5, req: ['s5'] },
  m: { col: 0, row: 7, ranks: 3, req: ['i'], left: 'n' },
  n: { col: 4, row: 7, ranks: 3, req: ['j'], right: 'm' },
  C: { col: 1, row: 8, cost: 2, excl: 'C', req: ['k', 's6'] },
  D: { col: 3, row: 8, cost: 2, excl: 'C', req: ['l', 's6'] },
  z: { col: 2, row: 9, ranks: 5, req: ['C', 'D'] },
  S: { col: 2, row: 10, cost: 5, major: true, summit: true, gate: SUMMIT_GATE, req: ['z'] },
} as const;

type SlotName = keyof typeof SLOTS;
/** Les cases dans l'ordre des talents d'une branche. */
export const SLOT_NAMES: string[] = Object.keys(SLOTS);
/** Les 20 cases nouvelles, dans l'ordre où les arbres les décrivent. */
export const NEW_SLOTS = ['a', 'b', 'c', 'f', 'd', 'e', 'g', 'h', 'M2', 'M3', 'i', 'j', 'k', 'l', 'm', 'n', 'C', 'D', 'z', 'S'] as const;

/** Un talent nouveau : identifiant, nom, effets, réplique. */
export type NewDef<Id extends string> = [id: Id, name: string, fx: Effect[], quip: string];

export interface BranchDef<Id extends string> {
  id: string;
  name: string;
  pitch: string;
  color: string;
  /** Les six talents d'origine : identifiant, nom, effet, réplique (le sixième est majeur). */
  old: [Id, string, string, string][];
  /** Les vingt nouveaux, dans l'ordre de `NEW_SLOTS`. */
  more: NewDef<Id>[];
  /** Les six de la colonne du milieu sont tous des majeurs (Noé). */
  allMajor?: boolean;
}

interface Slot {
  col: number;
  row: number;
  old?: number;
  ranks?: number;
  cost?: number;
  major?: boolean;
  summit?: boolean;
  gate?: number;
  excl?: string;
  req?: readonly string[];
  left?: string;
  right?: string;
}

export function buildBranches<Id extends string>(defs: BranchDef<Id>[]): Branch<Id>[] {
  const idOf = (b: BranchDef<Id>, name: string): Id => {
    const s = SLOTS[name as SlotName] as Slot;
    return s.old !== undefined ? b.old[s.old][0] : b.more[NEW_SLOTS.indexOf(name as (typeof NEW_SLOTS)[number])][0];
  };
  return defs.map((b, bi) => ({
    id: b.id, name: b.name, pitch: b.pitch, color: b.color,
    talents: (Object.keys(SLOTS) as SlotName[]).map((name): Talent<Id> => {
      const s = SLOTS[name] as Slot;
      const req = (s.req ?? []).map((r) => idOf(b, r));
      // Passerelles : la colonne du bord se rejoint aussi depuis la branche voisine.
      if (s.left && defs[bi - 1]) req.push(idOf(defs[bi - 1], s.left));
      if (s.right && defs[bi + 1]) req.push(idOf(defs[bi + 1], s.right));
      const base = {
        req, col: s.col, row: s.row, excl: s.excl ? `${b.id}-${s.excl}` : undefined, gate: s.gate, summit: s.summit, ranks: s.ranks ?? 1,
      };
      if (s.old !== undefined) {
        const [id, n, effect, quip] = b.old[s.old];
        const last = s.old === 5;
        return { ...base, id, name: n, effect, quip, fx: [], cost: last ? 3 : 1, major: last || !!b.allMajor };
      }
      const [id, n, fx, quip] = b.more[NEW_SLOTS.indexOf(name as (typeof NEW_SLOTS)[number])];
      return { ...base, id, name: n, effect: describe(fx), quip, fx, cost: s.cost ?? 1, major: s.major };
    }),
  }));
}
