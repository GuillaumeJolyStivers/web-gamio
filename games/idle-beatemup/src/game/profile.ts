// Fiche d'un héros telle que le Vestiaire la garde : talents, trois builds, apparence,
// attitudes et ton. La chaîne, l'équipement et les règles « en cours » de Gaspard
// restent à la racine de la sauvegarde ; chaque héros aura sa fiche dans `heroes`.

import {
  CAIDS_REGION1, DEFAULT_ATTITUDES, lookKeys, progressFrom, type AttitudeChoice, type Category, type Cosmetic,
  type LookChoice, type Progress,
} from '../content/cosmetics';
import { BAR_SKINS } from '../ui/healthbar';
import { IRIS_SLOTS, NOE_SLOTS, SLOTS, type GearSlot, type Item } from './gear';
import type { Formes } from './formes';
import { emptyIrisLevels, emptyNoeLevels, type IrisLevels, type NoeLevels } from './economy';
import { uniqueChain } from './collection';
import { NOE, type Consigne } from './noe-contrat';
import { pointsFor, validTalents, type Points, type TalentId } from './talents';
import { STAGES_PER_CYCLE } from './waves';
import type { AttackMove } from './moves';
import type { Cleared } from './versions';
import type { Rule } from './rules';
import type { MasteryXp } from './mastery';
import type { Tone } from './lines';
import { DEFAULT_SAUCE_CHAIN, MIN_CHAIN, SAUCE_SHEETS, STARTING_SAUCES, type ReactionId, type SauceId, type SauceMasteryXp } from './sauces';
import type { IrisRule } from './iris';
import type { IrisTalentId } from './talents-iris';
import { IRIS_DEFAULT_ATTITUDES } from '../content/cosmetics-iris';
import type { IrisTone } from '../content/lines-iris';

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

// --- Iris ---------------------------------------------------------------------

export interface IrisBuild {
  name: string;
  chain: SauceId[];
  rules: (IrisRule | null)[];
  talents: IrisTalentId[];
  /** Sauces jouées sous leur seconde forme (game/formes.ts). */
  form?: Formes;
  /** Objets retenus ; absent d'un build d'avant son équipement : rien ne change. */
  equipped?: Build['equipped'];
}

/** Fiche d'Iris : la même que celle de Gaspard, plus sa chaîne de sauces et sa collection. */
export interface IrisProfile {
  talents: IrisTalentId[];
  builds: (IrisBuild | null)[];
  look: LookChoice;
  attitudes: AttitudeChoice;
  tone: IrisTone;
  bar: string;
  /** Chaîne de sauces en cours, emplacements (3 à 6). */
  chain: SauceId[];
  slots: number;
  /** Sauces connues (cuisinées), et fiches obtenues. */
  sauces: SauceId[];
  sheets: SauceId[];
  mastery: SauceMasteryXp;
  /** Règles « si… alors… » (même nombre d'emplacements que Gaspard). */
  rules: (IrisRule | null)[];
  /** Carnet de chimie : réactions déjà provoquées, et pages déjà consultées. */
  reactions: ReactionId[];
  read: string[];
  /** La scène d'arrivée a été jouée. */
  met: boolean;
  /** Ses améliorations (game/economy.ts) et ce qu'elle porte (le sac est commun). */
  levels: IrisLevels;
  equipped: Partial<Record<GearSlot, number>>;
  /** Secondes formes : fiches reçues, cuisinées, et choisies (game/formes.ts). */
  sheets2: SauceId[];
  forms2: SauceId[];
  form: Formes;
}

export function defaultIrisProfile(): IrisProfile {
  return {
    talents: [], builds: Array(BUILD_SLOTS).fill(null), look: {}, attitudes: { ...IRIS_DEFAULT_ATTITUDES }, tone: 'exaltee',
    bar: BAR_SKINS[0].id, chain: [...DEFAULT_SAUCE_CHAIN], slots: MIN_CHAIN, sauces: [...STARTING_SAUCES], sheets: [], mastery: {},
    rules: [], reactions: [], read: [], met: false, levels: emptyIrisLevels(), equipped: {}, sheets2: [], forms2: [], form: {},
  };
}

/**
 * Iris a rejoint l'équipe : le Pot-au-feu Suprême est vaincu dans ce monde (après une
 * Grande Tournée, elle revient quand il retombe). Sa fiche, elle, est toujours là.
 */
export const irisUnlocked = (s: { won: readonly string[] }): boolean => s.won.includes('pot-au-feu');

export type Profiles = { gaspard: HeroProfile; iris: IrisProfile; noe: NoeProfile };

// --- Noé -----------------------------------------------------------------------

/**
 * Fiche du troisième héros (game/noe-contrat.ts). L'emplacement existe avant lui : rien
 * ne s'en sert encore. Les identifiants sont gardés tels quels tant qu'ils sont bien
 * formés ; le lot 3 les filtrera sur sa liste de gestes.
 */
export interface NoeProfile {
  /** Il est déjà venu, puis une Grande Tournée l'a fait repartir : à son retour, juste une réplique. */
  parti?: boolean;
  /** Qui il va chercher d'abord, et ses trois builds. */
  consigne: Consigne;
  builds: (NoeBuild | null)[];
  /** La scène d'arrivée a été jouée. */
  met: boolean;
  /** Gestes connus, chaîne en cours (dominos) et emplacements (4 à 10). */
  gestes: string[];
  /** Fiches reçues, pas encore cuisinées. */
  sheets: string[];
  chain: string[];
  slots: number;
  mastery: Record<string, number>;
  talents: string[];
  /** Tenues, attitudes, ton et habillage de sa barre. */
  look: Record<string, string>;
  attitudes: Record<string, string>;
  tone: string;
  bar: string;
  /** Ses améliorations (game/economy.ts) et ce qu'il porte (le sac est commun). */
  levels: NoeLevels;
  equipped: Partial<Record<GearSlot, number>>;
}

export interface NoeBuild {
  name: string;
  chain: string[];
  consigne: Consigne;
  talents: string[];
  equipped?: Build['equipped'];
}

export function defaultNoeProfile(): NoeProfile {
  return { consigne: 'tireurs', builds: Array(BUILD_SLOTS).fill(null), met: false, gestes: [], sheets: [], chain: [], slots: NOE.slotsMin, mastery: {}, talents: [], look: {}, attitudes: {}, tone: '', bar: BAR_SKINS[0].id, levels: emptyNoeLevels(), equipped: {} };
}

/** Caïd de l'izakaya dont la victoire donne chaque fiche de sauce (voir `SAUCE_SHEETS`). */
export const SHEET_CAID: Record<string, string> = {
  poissons: 'capitaine-daurade', saumure: 'pere-saumure', soja: 'colonel-caille',
  morue: 'grand-dessale', fruits: 'quartier-maitre-coco', boucaniere: 'boucan-fume',
};

/** Donne les fiches des caïds déjà battus ; renvoie les nouvelles (à annoncer). */
export function grantSauceSheets(s: { caids: readonly string[]; heroes: Profiles }): SauceId[] {
  const out: SauceId[] = [];
  const her = s.heroes.iris;
  for (const [family, sauce] of SAUCE_SHEETS) {
    if (!s.caids.includes(SHEET_CAID[family]) || her.sheets.includes(sauce) || her.sauces.includes(sauce)) continue;
    her.sheets.push(sauce);
    out.push(sauce);
  }
  return out;
}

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
  /** Ce qui donne aussi des points de talent (game/talents.ts). */
  won?: string[];
  grands?: number;
  cleared?: Cleared;
  honors?: Cleared;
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
  return pointsFor(caidsBeaten(s), s.moves, s.mastery, s.heroes.gaspard.talents, 'gaspard', s);
}

/** Objets retenus par au moins un build : id → noms des builds. */
export function lockedItems(s: { heroes: Profiles }): Map<number, string[]> {
  const out = new Map<number, string[]>();
  for (const b of [...s.heroes.gaspard.builds, ...s.heroes.iris.builds, ...s.heroes.noe.builds]) {
    if (!b?.equipped) continue;
    for (const sl of [...SLOTS, ...IRIS_SLOTS, ...NOE_SLOTS]) {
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

