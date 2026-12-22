// Fiche d'un héros telle que le Vestiaire la garde : talents, trois builds, apparence,
// attitudes et ton. La chaîne, l'équipement et les règles « en cours » de Gaspard
// restent à la racine de la sauvegarde ; chaque héros aura sa fiche dans `heroes`.

import {
  CAIDS_REGION1, DEFAULT_ATTITUDES, lookKeys, progressFrom, type AttitudeChoice, type Category, type Cosmetic, type HeroId,
  type LookChoice, type Progress,
} from '../content/cosmetics';
import { BAR_SKINS } from '../ui/healthbar';
import { SLOTS, type GearSlot, type Item } from './gear';
import { uniqueChain } from './collection';
import { pointsFor, validTalents, type Points, type TalentId } from './talents';
import { STAGES_PER_CYCLE } from './waves';
import type { AttackMove } from './moves';
import type { Rule } from './rules';
import type { MasteryXp } from './mastery';
import type { Tone } from './lines';

export const BUILD_SLOTS = 3;
export const BUILD_NAME_MAX = 24;

export interface Build {
  name: string;
  chain: AttackMove[];
  /** Objet retenu par emplacement ; le nom sert à le désigner une fois vendu. */
  equipped: Partial<Record<GearSlot, { id: number; name: string }>>;
  rules: (Rule | null)[];
  talents: TalentId[];
}

export interface HeroProfile {
  talents: TalentId[];
  builds: (Build | null)[];
  look: LookChoice;
  attitudes: AttitudeChoice;
  tone: Tone;
  /** Habillage de la barre de vie (ui/healthbar.ts). */
  bar: string;
}

export function defaultProfile(): HeroProfile {
  return { talents: [], builds: Array(BUILD_SLOTS).fill(null), look: {}, attitudes: { ...DEFAULT_ATTITUDES }, tone: 'las', bar: BAR_SKINS[0].id };
}

/** Les barres de vie vues comme des pièces du Vestiaire (mêmes conditions, même « nouveau »). */
export const BARS: Cosmetic[] = BAR_SKINS.map((s) => ({
  id: `barre:${s.id}`, hero: 'gaspard', category: 'barre' as Category, name: s.name, desc: s.description, unlock: s.unlock,
}));

export type Profiles = { gaspard: HeroProfile } & Partial<Record<HeroId, HeroProfile>>;

/** La part de la sauvegarde dont le Vestiaire se sert. */
export interface WardrobeState {
  items: Item[];
  equipped: Partial<Record<GearSlot, number>>;
  chain: AttackMove[];
  slots: number;
  moves: AttackMove[];
  mastery: MasteryXp;
  rules: (Rule | null)[];
  bestStage: number;
  prestiges: number;
  totalKills: number;
  looks: string[];
  caids: string[];
  seen: string[];
  heroes: Profiles;
}

export function progressOf(s: WardrobeState): Progress {
  return progressFrom({ items: s.items, looks: s.looks, caids: s.caids, bestStage: s.bestStage, prestiges: s.prestiges, totalKills: s.totalKills });
}

/** Retient les looks d'un objet, pour toujours (même vendu aussitôt). */
export function rememberLooks(s: { looks: string[] }, it: Item): void {
  for (const k of lookKeys(it)) if (!s.looks.includes(k)) s.looks.push(k);
}

/** Caïds différents battus : ceux notés, plus ceux que prouve le meilleur stage. */
export function caidsBeaten(s: { caids: readonly string[]; bestStage: number }): number {
  const all = new Set(s.caids);
  CAIDS_REGION1.slice(0, Math.min(s.bestStage, STAGES_PER_CYCLE)).forEach((id) => all.add(id));
  return all.size;
}

export function pointsOf(s: WardrobeState): Points {
  return pointsFor(caidsBeaten(s), s.moves, s.mastery, s.heroes.gaspard.talents);
}

/** Objets retenus par au moins un build : id → noms des builds. */
export function lockedItems(s: { heroes: Profiles }): Map<number, string[]> {
  const out = new Map<number, string[]>();
  for (const b of s.heroes.gaspard.builds) {
    if (!b) continue;
    for (const sl of SLOTS) {
      const ref = b.equipped[sl];
      if (ref) out.set(ref.id, [...(out.get(ref.id) ?? []), b.name]);
    }
  }
  return out;
}

/** Instantané de la configuration en cours. */
export function snapshot(s: WardrobeState, name: string): Build {
  const equipped: Build['equipped'] = {};
  for (const sl of SLOTS) {
    const it = s.items.find((i) => i.id === s.equipped[sl]);
    if (it) equipped[sl] = { id: it.id, name: it.name };
  }
  return {
    name, chain: [...s.chain], equipped,
    rules: s.rules.map((r) => (r ? { cond: r.cond, act: { ...r.act } } : null)),
    talents: [...s.heroes.gaspard.talents],
  };
}

export interface Loaded {
  chain: AttackMove[];
  equipped: Partial<Record<GearSlot, number>>;
  rules: (Rule | null)[];
  talents: TalentId[];
  /** Objets du build qui ne sont plus là : l'objet porté reste. */
  missing: { slot: GearSlot; name: string }[];
}

/** Ce que donnerait le build aujourd'hui, sans rien modifier. */
export function resolveBuild(s: WardrobeState, b: Build): Loaded {
  const equipped = { ...s.equipped };
  const missing: Loaded['missing'] = [];
  for (const sl of SLOTS) {
    const ref = b.equipped[sl];
    if (!ref) continue;
    if (s.items.some((i) => i.id === ref.id && i.slot === sl)) equipped[sl] = ref.id;
    else missing.push({ slot: sl, name: ref.name });
  }
  const p = pointsOf(s);
  return {
    chain: uniqueChain(b.chain, s.moves, s.slots),
    equipped,
    rules: b.rules.map((r) => (r && (r.act.kind !== 'move' || s.moves.includes(r.act.move)) ? { cond: r.cond, act: { ...r.act } } : null)),
    talents: validTalents(b.talents, p.total),
    missing,
  };
}

