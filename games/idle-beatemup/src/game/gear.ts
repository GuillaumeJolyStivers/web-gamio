// Équipement de Gaspard : couteau, bandana, tablier. Cinq raretés, bonus en
// pourcentage (ils restent utiles quelle que soit la puissance des améliorations),
// noms et descriptions générés, de la voix de Gaspard. Ce qu'il porte se voit sur lui.

import type { Role } from '../content/types';
import type { HeroStats } from './combat';

export type GearSlot = 'couteau' | 'bandana' | 'tablier';
export type AffixKey = 'atk' | 'hp' | 'crit' | 'critMul' | 'rate' | 'regen' | 'coins' | 'reduc';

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
  /** Niveau d'objet = stage où il est tombé. */
  ilvl: number;
  affixes: Affix[];
  /** Couleur : bandana et tablier ; métal de la lame pour un couteau. */
  color: string;
  name: string;
  desc: string;
  isNew?: boolean;
}

export const SLOTS: GearSlot[] = ['couteau', 'bandana', 'tablier'];
export const SLOT_LABEL: Record<GearSlot, string> = { couteau: 'Couteau', bandana: 'Bandana', tablier: 'Tablier' };

export const RARITY = [
  { name: 'Commun', color: '#c9c3b6', mult: 1, extra: 0 },
  { name: 'Peu commun', color: '#7ed36b', mult: 1.5, extra: 1 },
  { name: 'Rare', color: '#5fb4ff', mult: 2.2, extra: 1 },
  { name: 'Épique', color: '#c58bff', mult: 3.2, extra: 2 },
  { name: 'Légendaire', color: '#ffc93c', mult: 4.5, extra: 3 },
];

export const INVENTORY_SIZE = 24;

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

const DESCS: Record<GearSlot, string[][]> = {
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
};
const AFFIX_CAP: Partial<Record<AffixKey, number>> = { crit: 0.12, rate: 0.25, reduc: 0.18, regen: 0.012 };

const PRIMARY: Record<GearSlot, AffixKey> = { couteau: 'atk', bandana: 'crit', tablier: 'hp' };
const SECONDARY: Record<GearSlot, AffixKey[]> = {
  couteau: ['critMul', 'rate', 'crit', 'coins'],
  bandana: ['rate', 'coins', 'critMul', 'atk'],
  tablier: ['regen', 'reduc', 'coins', 'atk'],
};

export const AFFIX_LABEL: Record<AffixKey, string> = {
  atk: 'Attaque', hp: 'PV', crit: 'Critique', critMul: 'Dégâts critiques', rate: 'Vitesse',
  regen: 'Régénération', coins: 'Pièces', reduc: 'Encaissement',
};

export function affixText(a: Affix): string {
  switch (a.k) {
    case 'crit':
      return `+${(a.v * 100).toFixed(1)} pts`;
    case 'critMul':
      return `+×${a.v.toFixed(2)}`;
    case 'regen':
      return `+${(a.v * 100).toFixed(2)} % des PV/s`;
    case 'reduc':
      return `−${(a.v * 100).toFixed(1)} % de dégâts`;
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
export function rollDrop(role: Role, stage: number, nextId: number, chanceMul = 1): Item | null {
  if (Math.random() >= DROP_CHANCE[role] * chanceMul) return null;
  return makeItem(pick(SLOTS), pickRarity(role === 'caid'), stage, nextId);
}

export function makeItem(slot: GearSlot, rarity: number, ilvl: number, id: number): Item {
  const affixes: Affix[] = [{ k: PRIMARY[slot], v: affixValue(PRIMARY[slot], rarity, ilvl) }];
  const pool = [...SECONDARY[slot]];
  for (let i = 0; i < RARITY[rarity].extra && pool.length; i++) {
    const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    affixes.push({ k, v: affixValue(k, rarity, ilvl) * 0.7 });
  }
  let base = 0;
  let name: string;
  let color: string;
  if (slot === 'couteau') {
    base = Math.floor(Math.random() * KNIVES.length);
    const k = KNIVES[base];
    // Accord : « Feuille de boucher » est féminin.
    name = `${k.name} ${(base === 4 ? KNIFE_QUAL_F : KNIFE_QUAL)[rarity]}`;
    color = BLADE[rarity];
  } else {
    const c = pick(COLORS);
    color = c.hex;
    if (slot === 'bandana') {
      base = Math.floor(Math.random() * BANDANAS.length);
      name = `${BANDANAS[base]} ${c.name} ${CLOTH_QUAL[rarity]}`;
    } else {
      base = Math.floor(Math.random() * APRONS.length);
      name = `${APRONS[base]} ${c.name} ${CLOTH_QUAL[rarity]}`;
    }
  }
  return { id, slot, base, rarity, ilvl, affixes, color, name, desc: pick(DESCS[slot][rarity]), isNew: true };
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
}

export function totals(items: (Item | undefined)[]): GearTotals {
  const t: GearTotals = { atk: 0, hp: 0, crit: 0, critMul: 0, rate: 0, regen: 0, coins: 0, reduc: 0 };
  for (const it of items) if (it) for (const a of it.affixes) t[a.k] += a.v;
  t.reduc = Math.min(0.5, t.reduc);
  return t;
}

export function applyGear(base: HeroStats, t: GearTotals): HeroStats {
  return {
    atk: base.atk * (1 + t.atk),
    maxHp: Math.round(base.maxHp * (1 + t.hp)),
    rate: base.rate * (1 + t.rate),
    crit: Math.min(0.75, base.crit + t.crit),
    critMul: base.critMul + t.critMul,
    regen: base.regen,
    regenPct: (base.regenPct ?? 0) + t.regen,
    reduc: t.reduc,
  };
}

/** Puissance globale (comparaison d'objets) : dégâts × √(survie) × pièces^0,3. */
export function power(st: HeroStats, coinMul: number): number {
  const dps = st.atk * st.rate * (1 + st.crit * (st.critMul - 1));
  const ehp = st.maxHp / (1 - (st.reduc ?? 0)) * (1 + 30 * (st.regen / st.maxHp + (st.regenPct ?? 0)));
  return dps * Math.sqrt(ehp) * coinMul ** 0.3;
}

export function sellValue(it: Item, coinsAt: (stage: number) => number): number {
  return Math.ceil(coinsAt(it.ilvl) * 4 * (it.rarity + 1) ** 2);
}
