// Profil du joueur : crédits, voitures possédées (améliorations et apparence),
// records des épreuves, statistiques. Une seule sauvegarde locale, versionnée,
// qui reprend les anciennes clés du prototype la première fois.

import type { CarLook } from '../render/carMesh';
import { CAR_CATALOG } from '../sim/cars';
import { MAX_LEVEL, stockTune, type Tune, type UpgradeKey } from '../sim/upgrades';

export const SAVE_KEY = 'web-gamio:coreground:save';
const SAVE_VERSION = 1;

export interface OwnedCar {
  tune: Tune;
  look: CarLook;
}

export interface EventRecord {
  medal: number;
  /** Meilleur temps en ticks (courses), -1 sinon. */
  time: number;
  /** Meilleur score (glisse). */
  score: number;
}

export interface Profile {
  version: number;
  money: number;
  current: string;
  cars: Record<string, OwnedCar>;
  events: Record<string, EventRecord>;
  bestChain: number;
  stats: { races: number; wins: number; earned: number };
}

/** Prix d'achat des voitures (la Sora est offerte). */
export const CAR_PRICES: Record<string, number> = { sora: 0, pulse: 9000, bastion: 15000, lumen: 26000 };
/** Prix des niveaux 1, 2 et 3 d'une amélioration. */
export const UPGRADE_PRICES = [1500, 3500, 7000];
export const COSMETIC_PRICES = { paint: 500, rim: 800, wing: 1200, scoop: 600, neon: 1500 };
export const START_MONEY = 3000;

/** Gain de base par épreuve (or). Argent 60 %, bronze 40 %, participation 15 %. */
export const EVENT_REWARDS: Record<string, number> = {
  anneau: 4000, centre: 3500, express: 3000, belvedere: 2500, aire: 2500, lacets: 2500,
};
const MEDAL_SHARE = [0.15, 0.4, 0.6, 1];

export function eventPayout(id: string, medal: number): number {
  return Math.round(((EVENT_REWARDS[id] ?? 2000) * MEDAL_SHARE[medal]) / 50) * 50;
}

/** Crédits gagnés pour une chaîne de glisse encaissée en balade libre. */
export function chainPayout(points: number): number {
  return Math.floor(points / 10);
}

export const PAINTS = [
  '#1f4fd8', '#d81f3a', '#f2f2f4', '#101014', '#f5c400', '#ff6a00', '#19a35b', '#7b2fd8',
  '#00b8d9', '#ff3d9a', '#8a8f99', '#6b3b1f', '#0d2a52', '#b8e04a',
];
export const RIMS = ['#e8ebf2', '#16171b', '#d4a537', '#a86a3c', '#f6f6f6', '#ff3d7f'];
export const NEONS = ['#38e8ff', '#ff3d7f', '#9d4dff', '#40ff7a', '#ffb020', '#ffffff'];

function defaultProfile(): Profile {
  return {
    version: SAVE_VERSION,
    money: START_MONEY,
    current: 'sora',
    cars: { sora: { tune: stockTune(), look: {} } },
    events: {},
    bestChain: 0,
    stats: { races: 0, wins: 0, earned: 0 },
  };
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Nettoie un profil lu (champs manquants, valeurs hors bornes). */
function sanitize(raw: Partial<Profile>): Profile {
  const p = defaultProfile();
  if (typeof raw.money === 'number' && raw.money >= 0) p.money = Math.floor(raw.money);
  if (raw.cars && typeof raw.cars === 'object') {
    for (const entry of CAR_CATALOG) {
      const c = raw.cars[entry.id];
      if (!c) continue;
      const tune = stockTune();
      for (const k of Object.keys(tune) as UpgradeKey[]) {
        const v = Number(c.tune?.[k]);
        tune[k] = Number.isFinite(v) ? Math.max(0, Math.min(MAX_LEVEL, Math.floor(v))) : 0;
      }
      p.cars[entry.id] = { tune, look: c.look && typeof c.look === 'object' ? { ...c.look } : {} };
    }
  }
  if (typeof raw.current === 'string' && p.cars[raw.current]) p.current = raw.current;
  if (raw.events && typeof raw.events === 'object') p.events = { ...raw.events };
  if (typeof raw.bestChain === 'number') p.bestChain = raw.bestChain;
  if (raw.stats) p.stats = { ...p.stats, ...raw.stats };
  return p;
}

export function loadProfile(): Profile {
  const saved = read(SAVE_KEY);
  if (saved) {
    try {
      return sanitize(JSON.parse(saved));
    } catch {
      /* sauvegarde illisible : on repart d'un profil neuf */
    }
  }
  // Première fois : reprise des clés du prototype (record de chaîne, épreuves).
  const p = defaultProfile();
  p.bestChain = Number(read('web-gamio:coreground:best-chain')) || 0;
  try {
    const ev = JSON.parse(read('web-gamio:coreground:events') ?? '{}');
    if (ev && typeof ev === 'object') p.events = ev;
  } catch {
    /* ignoré */
  }
  return p;
}

export function saveProfile(p: Profile): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(p));
  } catch {
    /* stockage indisponible : la partie continue sans sauvegarde */
  }
}

export function resetProfile(): Profile {
  try {
    for (const k of ['save', 'best-chain', 'events', 'car']) localStorage.removeItem(`web-gamio:coreground:${k}`);
  } catch {
    /* ignoré */
  }
  return defaultProfile();
}

/** Ajoute des crédits (gains) et met à jour les statistiques. */
export function earn(p: Profile, amount: number): void {
  if (amount <= 0) return;
  p.money += amount;
  p.stats.earned += amount;
}

/** Dépense si possible ; renvoie false si le solde est insuffisant. */
export function spend(p: Profile, amount: number): boolean {
  if (amount > p.money) return false;
  p.money -= amount;
  return true;
}

export function upgradePrice(level: number): number | null {
  return level >= MAX_LEVEL ? null : UPGRADE_PRICES[level];
}

export function fmtMoney(n: number): string {
  return `${n.toLocaleString('fr-FR')} cr`;
}
