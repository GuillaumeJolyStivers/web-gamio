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
}

/** Palier : ×2 tous les 25 niveaux d'affûtage et d'endurance. */
const milestone = (lvl: number) => 2 ** Math.floor(lvl / 25);

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'affutage', name: 'Affûtage', base: 10, growth: 1.145,
    desc: 'Une lame qui coupe, ça change la vie. Surtout la leur.',
    show: (l) => `Attaque ${fmt(atkOf(l))}`,
  },
  {
    id: 'endurance', name: 'Endurance', base: 10, growth: 1.145,
    desc: 'Quinze ans de coups de feu. Je ne sens plus rien. Pratique.',
    show: (l) => `PV ${fmt(hpOf(l))}`,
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
    show: (l) => `Récupération ${recupOf(l).toLocaleString('fr-FR', { maximumFractionDigits: 1 })}`,
  },
  {
    id: 'pourboire', name: 'Pourboires', base: 80, growth: 1.32,
    desc: 'Les légumes ont de la monnaie. Je ne pose pas de questions.',
    show: (l) => `Pièces ×${(1 + 0.1 * l).toFixed(1)}`,
  },
];

export const UPGRADE_BY_ID = Object.fromEntries(UPGRADES.map((u) => [u.id, u])) as Record<UpgradeId, UpgradeDef>;

export type Levels = Record<UpgradeId, number>;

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

export function cost(id: UpgradeId, lvl: number): number {
  const u = UPGRADE_BY_ID[id];
  return Math.ceil(u.base * u.growth ** lvl);
}

/** Combien de niveaux on peut acheter (jusqu'à `want`, ou le maximum si `want` = Infinity). */
export function affordable(id: UpgradeId, lvl: number, coins: number, want: number): { n: number; price: number } {
  const u = UPGRADE_BY_ID[id];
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
export function priceOf(id: UpgradeId, lvl: number, n: number): number {
  const u = UPGRADE_BY_ID[id];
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
