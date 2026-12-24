// Équipement de Gaspard : couteau, bandana, tablier. Cinq raretés, bonus en
// pourcentage (ils restent utiles quelle que soit la puissance des améliorations),
// noms et descriptions générés, de la voix de Gaspard. Ce qu'il porte se voit sur lui.
// Iris a ses trois emplacements à elle (pistolets, lunettes, manteau : game/iris-items.ts),
// mêmes raretés, même sac.

import type { Role } from '../content/types';
import type { HeroStats } from './combat';
import {
  IRIS_CAMBUSE_NAMES, IRIS_DESCS, IRIS_ITEM_COLORS, IRIS_METAL, IRIS_MODELS, IRIS_PROFILES, IRIS_QUAL, IRIS_SLOTS, isIrisSlot, type IrisSlot,
} from './iris-items';

export { IRIS_SLOTS, isIrisSlot, type IrisSlot };
import {
  NOE_CAMBUSE_NAMES, NOE_DESCS, NOE_ITEM_COLORS, NOE_METAL, NOE_MODELS, NOE_PROFILES, NOE_QUAL, NOE_SLOTS, isNoeSlot, type NoeSlot,
} from './noe-items';

export { NOE_SLOTS, isNoeSlot, type NoeSlot };

export type GaspardSlot = 'couteau' | 'bandana' | 'tablier';
export type GearSlot = GaspardSlot | IrisSlot | NoeSlot;
/** Les quatre derniers n'existent que sur les objets d'Iris. */
export type AffixKey = 'atk' | 'hp' | 'crit' | 'critMul' | 'rate' | 'regen' | 'coins' | 'reduc' | 'reaction' | 'duree' | 'precis' | 'carapace'
  /** Sur les objets de Noé. */
  | 'pare' | 'draw' | 'appui' | 'riposte';

export interface Affix {
  k: AffixKey;
  v: number;
}

export interface Item {
  id: number;
  slot: GearSlot;
  /** Index du modèle de base (nom, forme de lame). */
  base: number;
  rarity: number;
  /** Niveau d'objet = niveau (game/versions.ts) du stage où il est tombé. */
  ilvl: number;
  affixes: Affix[];
  /** Couleur : bandana et tablier ; métal de la lame pour un couteau. */
  color: string;
  name: string;
  desc: string;
  isNew?: boolean;
  /** Posé par `capItem` sur une copie bridée : le niveau qui compte. Jamais sauvegardé. */
  bridled?: number;
}

/** Les emplacements de Gaspard ; ceux d'Iris : `IRIS_SLOTS`. */
export const SLOTS: GearSlot[] = ['couteau', 'bandana', 'tablier'];
export const ALL_SLOTS: GearSlot[] = [...SLOTS, ...IRIS_SLOTS, ...NOE_SLOTS];
export const SLOT_LABEL: Record<GearSlot, string> = {
  couteau: 'Couteau', bandana: 'Bandana', tablier: 'Tablier', pistolets: 'Pistolets', lunettes: 'Lunettes', manteau: 'Manteau',
  paire: 'Couteaux', harnais: 'Harnais', chaussures: 'Chaussures',
};
/** Nombre de modèles d'un emplacement (contrôle des sauvegardes). */
export const baseCount = (slot: GearSlot): number => (isIrisSlot(slot) ? IRIS_MODELS[slot].length : isNoeSlot(slot) ? NOE_MODELS[slot].length : slot === 'couteau' ? KNIVES.length : 100);

export const RARITY = [
  { name: 'Commun', color: '#c9c3b6', mult: 1, extra: 0 },
  { name: 'Peu commun', color: '#7ed36b', mult: 1.5, extra: 1 },
  { name: 'Rare', color: '#5fb4ff', mult: 2.2, extra: 1 },
  { name: 'Épique', color: '#c58bff', mult: 3.2, extra: 2 },
  { name: 'Légendaire', color: '#ffc93c', mult: 4.5, extra: 3 },
];

export const INVENTORY_SIZE = 24;
/** Sac commun quand Iris est là : ses butins s'y rangent aussi. */
export const DUO_INVENTORY_SIZE = 40;
/** Et avec Noé. */
export const TRIO_INVENTORY_SIZE = 56;

// --- Modèles de base ----------------------------------------------------------

/** Forme de lame : 0 = couteau de chef, 1 = hachoir, 2 = santoku. */
export const KNIVES = [
  { name: 'Couteau de chef', shape: 0, handle: '#231b18' },
  { name: 'Hachoir', shape: 1, handle: '#4a2e1c' },
  { name: 'Santoku', shape: 2, handle: '#1d2a33' },
  { name: 'Couteau à désosser', shape: 0, handle: '#3a3330' },
  { name: 'Feuille de boucher', shape: 1, handle: '#2b2b2b' },
];
const BANDANAS = ['Bandana', 'Foulard', 'Bandeau', 'Fichu'];
const APRONS = ['Tablier de toile', 'Tablier de cuir', 'Tablier de boucher', 'Tablier à bavette'];
/** Ramassés à la Cambuse : mêmes modèles (même rang, même forme), noms d'ici. */
const CAMBUSE_KNIVES = ['Surin de cambuse', 'Fendoir à giraumon', 'Sabre à boudin', 'Cure-lambi', 'Machette de marché'];
const CAMBUSE_BANDANAS = ['Madras de quart', 'Mouchoir de flibuste', 'Serre-tête d’abordage', 'Torchon de pirate'];
const CAMBUSE_APRONS = ['Tablier en hamac', 'Devantier de calfat', 'Tablier à écailles', 'Plastron à morue'];

const COLORS: { hex: string; name: string; fem: string }[] = [
  { hex: '#c8321f', name: 'rouge tomate', fem: 'rouge tomate' },
  { hex: '#3f7a2b', name: 'vert poireau', fem: 'vert poireau' },
  { hex: '#22408a', name: 'bleu marine', fem: 'bleu marine' },
  { hex: '#d9a21c', name: 'jaune moutarde', fem: 'jaune moutarde' },
  { hex: '#1d1c1f', name: 'noir charbon', fem: 'noir charbon' },
  { hex: '#7a1641', name: 'violet betterave', fem: 'violet betterave' },
  { hex: '#e6dccb', name: 'blanc cassé', fem: 'blanc cassé' },
  { hex: '#7a4a2a', name: 'brun cuir', fem: 'brun cuir' },
];

/** Métal de la lame selon la rareté. */
const BLADE = ['#98a0a6', '#c9d1d7', '#b8d2ee', '#c9b2ec', '#f0cf72'];

const KNIFE_QUAL = ['émoussé', 'bien affûté', 'forgé main', 'damassé', 'du Grand Chef'];
const KNIFE_QUAL_F = ['émoussée', 'bien affûtée', 'forgée main', 'damassée', 'du Grand Chef'];
const CLOTH_QUAL = ['de cantine', 'de brigade', 'de second', 'de chef', 'étoilé'];

const DESCS: Record<GaspardSlot, string[][]> = {
  couteau: [
    ['Il coupe. Parfois. Quand il veut bien.', 'Trouvé au fond d’un tiroir. Le tiroir le regrette pas.'],
    ['Correct. Comme un menu du midi.', 'Il a de la tenue. Plus que la stagiaire.'],
    ['Équilibré. Pas comme moi.', 'Je l’ai affûté trois heures. On ne me rendra pas ces heures.'],
    ['Les motifs sur la lame, c’est de l’art. Le reste, c’est de la violence.', 'Il chante quand il coupe. Je n’aime pas qu’il chante.'],
    ['Il a un nom. Je ne le dirai pas, il est timide.', 'Avec ça, même le céleri a peur. Le céleri n’a jamais peur.'],
  ],
  bandana: [
    ['Ça tient les cheveux. C’est déjà ça.', 'Il sent l’oignon. Tout sent l’oignon.'],
    ['Pas mal. La couleur me va, paraît-il.', 'Noué serré. Comme mon budget.'],
    ['Avec ça, je vois venir les coups. Enfin, certains.', 'Un bandana qui a vécu. Plus que moi.'],
    ['Quand je le noue, les carottes reculent.', 'Il paraît que ça fait chef de bande. Je suis chef de cuisine. C’est pareil.'],
    ['On raconte qu’il a nourri un régiment. Je ne pose pas de questions.', 'Le jour où je l’enlève, la cuisine tremble.'],
  ],
  tablier: [
    ['Ça protège des éclaboussures. Pas des coups.', 'Il a des taches. Je ne veux pas savoir lesquelles.'],
    ['Solide. Comme ma mauvaise humeur.', 'Les poches sont pratiques pour les pièces des légumes.'],
    ['Épais. La betterave peut taper, je ne sens rien.', 'Cousu double. Je ne sais pas coudre, on me l’a offert.'],
    ['Il a arrêté un coup de poireau. Respect.', 'Je pourrais dormir dedans. J’y ai déjà dormi.'],
    ['Un tablier de légende. Il a sa propre fiche de paie.', 'Rien ne le tache. Même pas la betterave. Surtout pas la betterave.'],
  ],
};

// --- Bonus --------------------------------------------------------------------

const AFFIX_BASE: Record<AffixKey, number> = {
  atk: 0.08, hp: 0.1, crit: 0.012, critMul: 0.08, rate: 0.025, regen: 0.0012, coins: 0.06, reduc: 0.015,
  reaction: 0.06, duree: 0.035, precis: 0.05, carapace: 0.05,
  pare: 0.04, draw: 0.05, appui: 0.03, riposte: 0.04,
};
const AFFIX_CAP: Partial<Record<AffixKey, number>> = { crit: 0.12, rate: 0.25, reduc: 0.18, regen: 0.012, duree: 0.35, precis: 0.6, carapace: 0.5, pare: 0.4, draw: 0.5, appui: 0.3, riposte: 0.5 };

const PRIMARY: Record<GearSlot, AffixKey> = { couteau: 'atk', bandana: 'crit', tablier: 'hp', pistolets: 'atk', lunettes: 'crit', manteau: 'hp', paire: 'atk', harnais: 'hp', chaussures: 'appui' };
/** Bonus qu'un objet de Gaspard ne porte jamais. */
export const IRIS_ONLY: AffixKey[] = ['reaction', 'duree', 'precis', 'carapace'];
/** Bonus que seuls les objets de Noé portent. */
export const NOE_ONLY: AffixKey[] = ['pare', 'draw', 'appui', 'riposte'];
const SECONDARY: Record<GearSlot, AffixKey[]> = {
  couteau: ['critMul', 'rate', 'crit', 'coins'],
  bandana: ['rate', 'coins', 'critMul', 'atk'],
  tablier: ['regen', 'reduc', 'coins', 'atk'],
  pistolets: ['reaction', 'precis', 'carapace', 'critMul', 'rate'],
  lunettes: ['precis', 'reaction', 'duree', 'critMul', 'rate'],
  manteau: ['duree', 'regen', 'reduc', 'reaction', 'atk'],
  paire: ['critMul', 'crit', 'pare', 'rate'],
  harnais: ['rate', 'draw', 'atk', 'critMul'],
  chaussures: ['riposte', 'regen', 'hp', 'rate'],
};

export const AFFIX_LABEL: Record<AffixKey, string> = {
  atk: 'Attaque', hp: 'PV', crit: 'Critique', critMul: 'Dégâts critiques', rate: 'Vitesse',
  regen: 'Régénération', coins: 'Pièces', reduc: 'Encaissement',
  reaction: 'Réactions', duree: 'Durée des sauces', precis: 'Sauce précise', carapace: 'Casse-carapace',
  pare: 'Paré', draw: 'Dégainage', appui: 'Recharge d’appui', riposte: 'Riposte',
};

/**
 * Depuis les statistiques fixes, les bonus d'attaque et de PV comptent pour 65 % de la
 * valeur sauvegardée : c'est la valeur réelle qu'on affiche.
 */
export const BONUS_SHARE = 0.65;
const SCALED: AffixKey[] = ['atk', 'hp'];
export const bonusValue = (a: Affix): number => (SCALED.includes(a.k) ? a.v * BONUS_SHARE : a.v);

export function affixText(raw: Affix): string {
  const a = { k: raw.k, v: bonusValue(raw) };
  switch (a.k) {
    case 'crit':
      return `+${(a.v * 100).toFixed(1)} pts`;
    case 'critMul':
      return `+×${a.v.toFixed(2)}`;
    case 'regen':
      return `+${(a.v * 100).toFixed(2)} % des PV/s`;
    case 'reduc':
      return `−${(a.v * 100).toFixed(1)} % de dégâts`;
    case 'draw':
    case 'appui':
      return `−${(a.v * 100).toFixed(1)} %`;
    default:
      return `+${(a.v * 100).toFixed(1)} %`;
  }
}

function affixValue(k: AffixKey, rarity: number, ilvl: number): number {
  const scale = RARITY[rarity].mult * (1 + 0.07 * (ilvl - 1)) * (0.85 + Math.random() * 0.3);
  const v = AFFIX_BASE[k] * scale;
  const cap = AFFIX_CAP[k];
  return cap !== undefined ? Math.min(cap, v) : v;
}

// --- Génération -------------------------------------------------------------------

const DROP_CHANCE: Record<Role, number> = { sbire: 0.015, rapide: 0.015, tireur: 0.02, soutien: 0.03, costaud: 0.06, caid: 1 };

function pickRarity(boss: boolean): number {
  const w = boss ? [0, 0, 60, 30, 10] : [60, 26, 10, 3.5, 0.5];
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) {
    r -= w[i];
    if (r <= 0) return i;
  }
  return 0;
}

function pick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

/** Tire (ou non) un objet à la mort d'un ennemi. */
/** Iris là : les ennemis lâchent davantage, et cette part des butins est pour elle. */
export const DUO_DROPS = 1.7;
export const HER_SHARE = 0.4;

/** Noé en plus d'Iris : chance des ennemis et parts (Gaspard, puis Iris ; le reste à Noé). */
export const TRIO_DROPS = 2.4;
export const TRIO_SHARES = [0.43, 0.29];

/** Les emplacements visés par un butin. Sans Noé : le tirage d'avant, à l'identique. */
function dropSlots(duo: boolean, noe: boolean): GearSlot[] {
  if (!noe) return duo && Math.random() < HER_SHARE ? (IRIS_SLOTS as GearSlot[]) : SLOTS;
  const r = Math.random();
  if (!duo) return r < HER_SHARE ? (NOE_SLOTS as GearSlot[]) : SLOTS;
  return r < TRIO_SHARES[0] ? SLOTS : ((r < TRIO_SHARES[0] + TRIO_SHARES[1] ? IRIS_SLOTS : NOE_SLOTS) as GearSlot[]);
}

export function rollDrop(role: Role, stage: number, nextId: number, chanceMul = 1, duo = false, cambuse = false, noe = false): Item | null {
  if (Math.random() >= DROP_CHANCE[role] * chanceMul * (duo && noe ? TRIO_DROPS : duo || noe ? DUO_DROPS : 1)) return null;
  // Gaspard garde ainsi à peu près ses butins d'avant ; sans compagnon, rien ne change.
  const slots = dropSlots(duo, noe);
  return makeItem(pick(slots), pickRarity(role === 'caid'), stage, nextId, cambuse);
}

/** Sur ses objets, ces bonus pèsent moins qu'ailleurs : ses petits coups nombreux les multiplient
 * (calage en simulation : pièces et améliorations ensemble, environ ×1,35 en fin de région 3). */
const NOE_SCALE: Partial<Record<AffixKey, number>> = { atk: 0.15, crit: 0.4, critMul: 0.4, rate: 0.3 };

export function makeItem(slot: GearSlot, rarity: number, ilvl: number, id: number, cambuse = false): Item {
  const affixes: Affix[] = [{ k: PRIMARY[slot], v: affixValue(PRIMARY[slot], rarity, ilvl) }];
  const pool = [...SECONDARY[slot]];
  for (let i = 0; i < RARITY[rarity].extra && pool.length; i++) {
    const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    affixes.push({ k, v: affixValue(k, rarity, ilvl) * 0.7 });
  }
  if (isNoeSlot(slot)) for (const a of affixes) a.v *= NOE_SCALE[a.k] ?? 1;
  let base = 0;
  let name: string;
  let color: string;
  if (isNoeSlot(slot)) {
    base = Math.floor(Math.random() * NOE_MODELS[slot].length);
    const model = (cambuse ? NOE_CAMBUSE_NAMES : NOE_MODELS)[slot][base];
    if (slot === 'paire') {
      color = NOE_METAL[rarity];
      name = `${model} ${NOE_QUAL[rarity]}`;
    } else {
      const c = pick(NOE_ITEM_COLORS);
      color = c.hex;
      name = `${model} ${c.name} ${NOE_QUAL[rarity]}`;
    }
  } else if (isIrisSlot(slot)) {
    base = Math.floor(Math.random() * IRIS_MODELS[slot].length);
    const model = cambuse ? IRIS_CAMBUSE_NAMES[slot][base] : IRIS_MODELS[slot][base].name;
    name = `${model} ${IRIS_QUAL[slot][rarity]}`;
    if (slot === 'pistolets') color = IRIS_METAL[rarity];
    else {
      const c = pick(IRIS_ITEM_COLORS);
      color = c.hex;
      name = `${model} ${c.name} ${IRIS_QUAL[slot][rarity]}`;
    }
  } else if (slot === 'couteau') {
    base = Math.floor(Math.random() * KNIVES.length);
    const k = KNIVES[base];
    // Accord : « Feuille de boucher » est féminin.
    name = `${cambuse ? CAMBUSE_KNIVES[base] : k.name} ${(base === 4 ? KNIFE_QUAL_F : KNIFE_QUAL)[rarity]}`;
    color = BLADE[rarity];
  } else {
    const c = pick(COLORS);
    color = c.hex;
    if (slot === 'bandana') {
      base = Math.floor(Math.random() * BANDANAS.length);
      name = `${(cambuse ? CAMBUSE_BANDANAS : BANDANAS)[base]} ${c.name} ${CLOTH_QUAL[rarity]}`;
    } else {
      base = Math.floor(Math.random() * APRONS.length);
      name = `${(cambuse ? CAMBUSE_APRONS : APRONS)[base]} ${c.name} ${CLOTH_QUAL[rarity]}`;
    }
  }
  const desc = pick((isNoeSlot(slot) ? NOE_DESCS[slot] : isIrisSlot(slot) ? IRIS_DESCS[slot] : DESCS[slot])[rarity]);
  return { id, slot, base, rarity, ilvl, affixes, color, name, desc, isNew: true };
}

// --- Bride du niveau d'objet ----------------------------------------------------
// Même mécanisme que les statistiques fixes (`itemStats(it, cap)`) : `cap` est le stage atteint
// dans le service en cours, et un objet compte au plus au niveau `cap + CAP_MARGIN`. Après une
// Grande Tournée, les bonus en % sont bridés de la même façon (`capItem`).

export const CAP_MARGIN = 2;

export const cappedLevel = (ilvl: number, cap: number): number => Math.min(ilvl, cap + CAP_MARGIN);

/** Croissance des bonus avec le niveau d'objet (voir `affixValue`). */
const ilvlScale = (ilvl: number) => 1 + 0.07 * (ilvl - 1);

/** Copie aux bonus bridés ; `ilvl` reste le vrai niveau, `bridled` celui qui compte. */
export function capItem(it: Item, cap: number): Item {
  const level = cappedLevel(it.ilvl, cap);
  if (level >= it.ilvl) return it;
  const k = ilvlScale(level) / ilvlScale(it.ilvl);
  return { ...it, bridled: level, affixes: it.affixes.map((a) => ({ k: a.k, v: a.v * k })) };
}

// --- Statistiques -----------------------------------------------------------------
// Valeurs fixes tirées du modèle, du niveau et de la rareté : rien n'est sauvegardé,
// les objets déjà possédés en ont donc aussi. Elles s'ajoutent à la base et aux
// améliorations AVANT les bonus en % : (base + améliorations + statistiques) × (1 + bonus).

export interface ItemStats {
  atk?: number;
  hp?: number;
  /** Vitesse des coups (0,05 = +0,05), négative pour les lames lourdes. */
  rate?: number;
  crit?: number;
  /** Récupération en PV/s. */
  regen?: number;
  /** Pièces (0,08 = +8 %). */
  coins?: number;
  /** Armure : réduit les dégâts reçus, de moins en moins contre des ennemis plus forts. */
  armor?: number;
  /** Affinités de la lame : dégâts en plus des coups lourds, rapides, et sur les gros gabarits. */
  heavy?: number;
  quick?: number;
  vsBig?: number;
}
export type StatKey = keyof ItemStats;
export const STAT_KEYS: StatKey[] = ['atk', 'hp', 'armor', 'regen', 'rate', 'crit', 'coins', 'heavy', 'quick', 'vsBig'];
export const STAT_LABEL: Record<StatKey, string> = {
  atk: 'Dégâts', hp: 'PV', armor: 'Armure', regen: 'Récupération', rate: 'Vitesse', crit: 'Critique', coins: 'Pièces',
  heavy: 'Coups lourds', quick: 'Coups rapides', vsBig: 'Sur les gros',
};

/** Qualité selon la rareté. */
const QUALITY = [0.75, 0.88, 1, 1.12, 1.26];

/** Ce que valent à peu près les améliorations quand on atteint ce stage (3 niveaux par stage). */
function reference(stage: number): { atk: number; hp: number; regen: number } {
  const l = 3 * (Math.max(1, stage) - 1);
  const m = 2 ** (Math.max(0, l - 12) / 25);
  return { atk: (10 + 3 * l) * m, hp: (120 + 25 * l) * m, regen: (1 + 0.3 * l) * m };
}

/** Parts de la valeur de référence (atk, hp, regen, armure) ; le reste en valeurs directes. */
type Profile = ItemStats & { line: string };

export const PROFILES: Record<GearSlot, Profile[]> = {
  ...IRIS_PROFILES,
  ...NOE_PROFILES,
  couteau: [
    { atk: 0.17, rate: 0.01, crit: 0.008, line: 'Bon à tout. Comme moi un lundi.' },
    { atk: 0.2, rate: -0.035, heavy: 0.06, line: 'Lourd et lent. Pour les grands coups.' },
    { atk: 0.14, rate: 0.045, crit: 0.008, quick: 0.06, line: 'Léger et vif. Pour les gens pressés.' },
    { atk: 0.145, crit: 0.03, line: 'Précis. Il trouve le point faible, même le mien.' },
    { atk: 0.21, rate: -0.06, heavy: 0.03, vsBig: 0.08, line: 'Très lourde. Pour les gros. Surtout les gros.' },
  ],
  bandana: [
    { hp: 0.05, crit: 0.012, line: 'Noué serré, on vise mieux.' },
    { hp: 0.05, regen: 0.25, line: 'Il éponge la fatigue. Pas toute.' },
    { hp: 0.05, rate: 0.025, line: 'Les cheveux hors des yeux. Ça va plus vite.' },
    { hp: 0.05, coins: 0.06, line: 'Il a une poche. Les légumes ont de la monnaie.' },
  ],
  tablier: [
    { hp: 0.09, armor: 0.02, rate: 0.015, line: 'Léger. On court mieux qu’on n’encaisse.' },
    { hp: 0.1, armor: 0.07, line: 'Du cuir. Les radis s’y cassent les dents.' },
    { hp: 0.12, armor: 0.045, line: 'Ni trop, ni trop peu. Le tablier du milieu.' },
    { hp: 0.17, armor: 0.018, line: 'Du coffre. De la bavette. De la réserve.' },
  ],
};

export const profileOf = (it: Pick<Item, 'slot' | 'base'>): Profile => PROFILES[it.slot][it.base % PROFILES[it.slot].length];

/**
 * Statistiques d'un objet. `cap` : stage atteint dans le service en cours ; après une
 * fermeture, un vieil objet puissant est bridé à ce niveau (+ 2), ses bonus restent.
 */
export function itemStats(it: Pick<Item, 'slot' | 'base' | 'ilvl' | 'rarity'>, cap = Infinity): ItemStats {
  const p = profileOf(it);
  const ref = reference(cappedLevel(it.ilvl, cap));
  const q = QUALITY[it.rarity] ?? 1;
  const out: ItemStats = {};
  if (p.atk) out.atk = p.atk * q * ref.atk;
  if (p.hp) out.hp = p.hp * q * ref.hp;
  if (p.armor) out.armor = p.armor * q * ref.hp;
  if (p.regen) out.regen = p.regen * q * ref.regen;
  for (const k of ['rate', 'crit', 'coins', 'heavy', 'quick', 'vsBig'] as const) {
    const v = p[k];
    // Un défaut (vitesse négative) ne grandit pas avec la qualité.
    if (v) out[k] = v > 0 ? v * q : v;
  }
  return out;
}

/** Part des dégâts arrêtée par l'armure face aux ennemis d'un stage. */
export const armorReduction = (armor: number, stage: number): number => (armor > 0 ? armor / (armor + reference(stage).hp) : 0);

export function sumStats(items: readonly (Item | undefined)[], cap?: number): Required<ItemStats> {
  const t = Object.fromEntries(STAT_KEYS.map((k) => [k, 0])) as Required<ItemStats>;
  for (const it of items) {
    if (!it) continue;
    const s = itemStats(it, cap);
    for (const k of STAT_KEYS) t[k] += s[k] ?? 0;
  }
  return t;
}

// --- Effets ---------------------------------------------------------------------


export interface GearTotals {
  atk: number;
  hp: number;
  crit: number;
  critMul: number;
  rate: number;
  regen: number;
  coins: number;
  reduc: number;
  reaction: number;
  duree: number;
  precis: number;
  carapace: number;
  pare: number;
  draw: number;
  appui: number;
  riposte: number;
}

export function totals(items: (Item | undefined)[]): GearTotals {
  const t: GearTotals = { atk: 0, hp: 0, crit: 0, critMul: 0, rate: 0, regen: 0, coins: 0, reduc: 0, reaction: 0, duree: 0, precis: 0, carapace: 0, pare: 0, draw: 0, appui: 0, riposte: 0 };
  for (const it of items) if (it) for (const a of it.affixes) t[a.k] += a.v;
  t.reduc = Math.min(0.5, t.reduc);
  return t;
}

/** (base + statistiques) × (1 + bonus), les bonus comptant pour `BONUS_SHARE`. */
export function applyGear(base: HeroStats, t: GearTotals, f: Required<ItemStats> = sumStats([])): HeroStats {
  const s = BONUS_SHARE;
  const mix = (b: number, fixed: number, bonus: number) => (b + fixed) * (1 + s * bonus);
  return {
    atk: mix(base.atk, f.atk, t.atk),
    maxHp: Math.round(mix(base.maxHp, f.hp, t.hp)),
    rate: (base.rate + f.rate) * (1 + t.rate),
    crit: Math.min(0.75, base.crit + f.crit + t.crit),
    critMul: base.critMul + t.critMul,
    regen: base.regen + f.regen,
    regenPct: (base.regenPct ?? 0) + t.regen,
    reduc: t.reduc,
    armor: f.armor,
    heavy: f.heavy,
    quick: f.quick,
    vsBig: f.vsBig,
  };
}

/** Puissance globale (comparaison d'objets) : dégâts × √(survie) × pièces^0,3. */
export function power(st: HeroStats, coinMul: number, stage = 1): number {
  // Les affinités ne servent qu'à une partie des coups : comptées pour moitié.
  const style = 1 + 0.5 * ((st.heavy ?? 0) + (st.quick ?? 0)) + 0.35 * (st.vsBig ?? 0);
  const dps = st.atk * st.rate * style * (1 + st.crit * (st.critMul - 1));
  const reduc = Math.min(0.5, (st.reduc ?? 0) + armorReduction(st.armor ?? 0, stage));
  const ehp = st.maxHp / (1 - reduc) * (1 + 30 * (st.regen / st.maxHp + (st.regenPct ?? 0)));
  return dps * Math.sqrt(ehp) * coinMul ** 0.3;
}

export function sellValue(it: Item, coinsAt: (stage: number) => number): number {
  return Math.ceil(coinsAt(it.ilvl) * 4 * (it.rarity + 1) ** 2);
}
