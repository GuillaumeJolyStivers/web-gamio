// Économie : pièces, améliorations de Gaspard, gains hors ligne.
// Courbe calée par simulation (voir DESIGN.md) : la région 1 se boucle en ~1 h de
// jeu actif, puis la progression ralentit jusqu'au mur qui appellera le prestige.

import type { Role } from '../content/types';
import type { HeroStats } from './combat';

export type UpgradeId = 'affutage' | 'endurance' | 'cadence' | 'oeil' | 'recup' | 'pourboire';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  /** Description de la voix de Gaspard. */
  desc: string;
  base: number;
  growth: number;
  max?: number;
  /** Unité écrite après la valeur. */
  unit?: string;
  /** Valeur affichée pour un niveau donné. */
  show: (lvl: number) => string;
  /** Le gain de `n` niveaux, montré quand les deux valeurs s'écrivent pareil (grands nombres). */
  gain?: (lvl: number, n: number) => string;
}

/** Nombre à la française, au plus `d` décimales. */
const dec = (n: number, d = 1) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });

/** Palier : ×2 tous les 25 niveaux d'affûtage et d'endurance. */
const milestone = (lvl: number) => 2 ** Math.floor(lvl / 25);

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'affutage', name: 'Affûtage', base: 10, growth: 1.145,
    desc: 'Une lame qui coupe, ça change la vie. Surtout la leur.',
    show: (l) => `Attaque ${fmt(atkOf(l))}`,
    gain: (l, n) => `+${dec((atkOf(l + n) / atkOf(l) - 1) * 100)} %`,
  },
  {
    id: 'endurance', name: 'Endurance', base: 10, growth: 1.145,
    desc: 'Quinze ans de coups de feu. Je ne sens plus rien. Pratique.',
    show: (l) => `PV ${fmt(hpOf(l))}`,
    gain: (l, n) => `+${dec((hpOf(l + n) / hpOf(l) - 1) * 100)} %`,
  },
  {
    id: 'cadence', name: 'Cadence', base: 40, growth: 1.3, max: 50,
    desc: 'Le rythme du service. Plus vite. Toujours plus vite.',
    show: (l) => `Vitesse ×${(1 + 0.04 * l).toFixed(2)}`,
  },
  {
    id: 'oeil', name: 'Œil du chef', base: 60, growth: 1.28, max: 42,
    desc: 'Je vois la faille. Dans la carotte comme dans la vie.',
    show: (l) => `Critique ${Math.round((0.08 + 0.01 * l) * 100)} % · ×${(2 + 0.05 * l).toFixed(2)}`,
  },
  {
    id: 'recup', name: 'Récupération', base: 30, growth: 1.22, unit: ' PV/s',
    desc: "Un verre d'eau entre deux vagues. Le luxe.",
    show: (l) => `Récupération ${recupOf(l) < 1000 ? dec(recupOf(l)) : fmt(recupOf(l))}`,
    gain: (l, n) => `+${dec((recupOf(l + n) / recupOf(l) - 1) * 100)} %`,
  },
  {
    id: 'pourboire', name: 'Pourboires', base: 80, growth: 1.32,
    desc: 'Les légumes ont de la monnaie. Je ne pose pas de questions.',
    show: (l) => `Pièces ×${(1 + 0.1 * l).toFixed(1)}`,
  },
];

export const UPGRADE_BY_ID = Object.fromEntries(UPGRADES.map((u) => [u.id, u])) as Record<UpgradeId, UpgradeDef>;

export type Levels = Record<UpgradeId, number>;

// --- Iris ---------------------------------------------------------------------------
// Ses améliorations à elle, payées dans la même bourse. Ce sont des pourcentages PAR-DESSUS
// sa base commune (part des statistiques de Gaspard, game/iris.ts), sauf la Convalescence.

export type IrisUpgradeId = 'pression' | 'blouse' | 'debit' | 'dosage' | 'chimie' | 'convalescence';
export type AnyUpgradeId = UpgradeId | IrisUpgradeId | NoeUpgradeId;
export type IrisLevels = Record<IrisUpgradeId, number>;

export function emptyIrisLevels(): IrisLevels {
  return { pression: 0, blouse: 0, debit: 0, dosage: 0, chimie: 0, convalescence: 0 };
}

/** Réglages chiffrés (par niveau). */
export const IU = {
  atk: 0.04, hp: 0.03, rate: 0.0125, crit: 0.005, critMul: 0.03, reaction: 0.025, duree: 0.008,
  /** Relève plus rapide par niveau de Convalescence (s), et plancher. */
  down: 0.1, downMin: 4,
};

/** PV/s fixes en plus, avec les paliers des autres statistiques (×2 tous les 25 niveaux). */
const herRegen = (l: number) => (0.4 * l) * milestone(l);

export interface IrisBoost {
  atk: number;
  hp: number;
  rate: number;
  crit: number;
  critMul: number;
  reaction: number;
  duree: number;
  regen: number;
  /** Secondes à terre. */
  down: number;
}

export function irisBoost(l: IrisLevels, downS = 8): IrisBoost {
  return {
    atk: 1 + IU.atk * l.pression,
    hp: 1 + IU.hp * l.blouse,
    rate: 1 + IU.rate * l.debit,
    crit: IU.crit * l.dosage,
    critMul: IU.critMul * l.dosage,
    reaction: IU.reaction * l.chimie,
    duree: IU.duree * l.chimie,
    regen: herRegen(l.convalescence),
    down: Math.max(IU.downMin, downS - IU.down * l.convalescence),
  };
}

export interface IrisUpgradeDef extends Omit<UpgradeDef, 'id'> {
  id: IrisUpgradeId;
  /** Ce qu'elle lance parfois quand on l'achète. */
  lines: string[];
}

const times = (n: number) => `×${n.toFixed(2)}`;

export const IRIS_UPGRADES: IrisUpgradeDef[] = [
  {
    id: 'pression', name: 'Pression des pompes', base: 60, growth: 1.19, max: 100,
    desc: 'Plus de bars, plus de sauce, plus de science !',
    show: (l) => `Attaque ${times(1 + IU.atk * l)}`,
    lines: ['Ça gicle à travers la salle !', 'Manomètre dans le rouge. Parfait !'],
  },
  {
    id: 'blouse', name: 'Tablier de labo', base: 50, growth: 1.19, max: 100,
    desc: 'Doublé, matelassé, homologué par moi.',
    show: (l) => `PV ${times(1 + IU.hp * l)}`,
    lines: ['Même pas mal ! Enfin, moins mal.', 'Une couche de plus. Je ressemble à une papillote.'],
  },
  {
    id: 'debit', name: 'Débit', base: 150, growth: 1.28, max: 40,
    desc: 'Deux mains, deux pompes, aucune pause.',
    show: (l) => `Cadence ${times(1 + IU.rate * l)}`,
    lines: ['Tir continu ! Mes poignets protestent !', 'Plus vite ! La réaction n’attend pas !'],
  },
  {
    id: 'dosage', name: 'Dosage', base: 200, growth: 1.28, max: 40,
    desc: 'La juste dose, dans l’œil. Des critiques plus fréquentes, et plus salées.',
    show: (l) => `Critique +${(IU.crit * l * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`,
    lines: ['Au microgramme près !', 'En plein dans le mille. Je le note.'],
  },
  {
    id: 'chimie', name: 'Chimie', base: 100, growth: 1.23, max: 60,
    desc: 'Les réactions plus fortes, les sauces qui restent.',
    show: (l) => `Réactions ${times(1 + IU.reaction * l)}`,
    lines: ['J’ai compris un truc ! Reculez !', 'Exothermique ! Mon mot préféré !'],
  },
  {
    id: 'convalescence', name: 'Convalescence', base: 30, growth: 1.21, max: 100, unit: ' PV/s',
    desc: 'Un sirop maison : je récupère mieux et me relève plus vite. Ne demandez pas la recette.',
    show: (l) => `Soin +${herRegen(l) < 100 ? dec(herRegen(l)) : fmt(herRegen(l))}`,
    lines: ['Debout ! Enfin, bientôt.', 'Goût affreux. Efficacité remarquable.'],
  },
];

// --- Noé ----------------------------------------------------------------------------
// Trois améliorations à lui (HEROS3 §6), dans la même bourse. Il arrive vers le niveau 30 :
// ses prix sont à cette échelle.

export type NoeUpgradeId = 'fil' | 'jambes' | 'poches';
export type NoeLevels = Record<NoeUpgradeId, number>;
export const emptyNoeLevels = (): NoeLevels => ({ fil: 0, jambes: 0, poches: 0 });

/** Réglages chiffrés (par niveau). Doux : sa part est déjà calée sans aucun achat. */
export const NU = { atk: 0.003, appui: 0.008, degainage: 0.015, vitesse: 0.001 };

export function noeBoost(l: NoeLevels): { atk: number; appui: number; degainage: number; vitesse: number } {
  return { atk: 1 + NU.atk * l.fil, appui: 1 - NU.appui * l.jambes, degainage: 1 - NU.degainage * l.poches, vitesse: 1 + NU.vitesse * l.poches };
}

export interface NoeUpgradeDef extends Omit<UpgradeDef, 'id'> {
  id: NoeUpgradeId;
}

export const NOE_UPGRADES: NoeUpgradeDef[] = [
  {
    id: 'fil', name: 'Fil', base: 200_000, growth: 1.3, max: 60,
    desc: 'Affûté. Encore. Toujours.',
    show: (l) => `Attaque +${dec(NU.atk * l * 100)} %`,
  },
  {
    id: 'jambes', name: 'Jambes', base: 300_000, growth: 1.35, max: 30,
    desc: 'Derrière avant qu’on le sache. Les appuis reviennent plus vite.',
    show: (l) => `Recharge −${dec(NU.appui * l * 100)} %`,
  },
  {
    id: 'poches', name: 'Poches', base: 100_000, growth: 1.35, max: 30,
    desc: 'Le bon couteau, tout de suite. Et des gestes un peu plus vifs.',
    show: (l) => `Dégainage −${dec(NU.degainage * l * 100)} %`,
  },
];

const ALL_UPGRADES = Object.fromEntries([...UPGRADES, ...IRIS_UPGRADES, ...NOE_UPGRADES].map((u) => [u.id, u])) as unknown as Record<
  AnyUpgradeId,
  Pick<UpgradeDef, 'base' | 'growth' | 'max'>
>;

export function emptyLevels(): Levels {
  return { affutage: 0, endurance: 0, cadence: 0, oeil: 0, recup: 0, pourboire: 0 };
}

function atkOf(l: number): number {
  return (10 + 3 * l) * milestone(l);
}

/** PV rendus par seconde : mêmes paliers que l'Endurance. */
function recupOf(l: number): number {
  return (1 + 0.5 * l) * milestone(l);
}

function hpOf(l: number): number {
  return (120 + 25 * l) * milestone(l);
}

export function statsFrom(l: Levels): HeroStats {
  return {
    atk: atkOf(l.affutage),
    maxHp: hpOf(l.endurance),
    rate: 1 + 0.04 * l.cadence,
    crit: 0.08 + 0.01 * l.oeil,
    critMul: 2 + 0.05 * l.oeil,
    regen: recupOf(l.recup),
    regenPct: 0,
  };
}

export function coinMul(l: Levels): number {
  return 1 + 0.1 * l.pourboire;
}

export function cost(id: AnyUpgradeId, lvl: number): number {
  const u = ALL_UPGRADES[id];
  return Math.ceil(u.base * u.growth ** lvl);
}

/** Combien de niveaux on peut acheter (jusqu'à `want`, ou le maximum si `want` = Infinity). */
export function affordable(id: AnyUpgradeId, lvl: number, coins: number, want: number): { n: number; price: number } {
  const u = ALL_UPGRADES[id];
  let n = 0;
  let price = 0;
  while (n < want && (u.max === undefined || lvl + n < u.max)) {
    const c = cost(id, lvl + n);
    if (price + c > coins) break;
    price += c;
    n++;
    if (n > 1000) break;
  }
  return { n, price };
}

/** Prix de `n` niveaux (affichage, même si on ne peut pas payer). */
export function priceOf(id: AnyUpgradeId, lvl: number, n: number): number {
  const u = ALL_UPGRADES[id];
  let p = 0;
  for (let i = 0; i < n && (u.max === undefined || lvl + i < u.max); i++) p += cost(id, lvl + i);
  return p;
}

const ROLE_COIN: Record<Role, number> = { sbire: 2, rapide: 2, tireur: 3, costaud: 6, soutien: 4, caid: 40 };
export const COIN_GROWTH = 1.47;

export function coinsFor(role: Role, stage: number, l: Levels): number {
  return ROLE_COIN[role] * COIN_GROWTH ** (stage - 1) * coinMul(l);
}

/** Gains hors ligne : au plus 12 h, à 60 % du rythme mesuré en jeu. */
export const OFFLINE_CAP_S = 12 * 3600;
export const OFFLINE_EFFICIENCY = 0.6;

/** Notation compacte des grands nombres (1.2K, 3.4M, 5.6B, 7.8T, puis aa, ab…). */
export function fmt(n: number): string {
  if (!Number.isFinite(n)) return '∞';
  if (n < 1000) return String(Math.floor(n));
  const units = ['K', 'M', 'B', 'T'];
  let u = -1;
  let v = n;
  while (v >= 1000 && u < 700) {
    v /= 1000;
    u++;
  }
  let suffix: string;
  if (u < units.length) suffix = units[u];
  else {
    const k = u - units.length;
    suffix = String.fromCharCode(97 + Math.floor(k / 26)) + String.fromCharCode(97 + (k % 26));
  }
  return `${v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v)}${suffix}`;
}
