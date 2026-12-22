// Cycle jour / nuit : l'heure (0..24) donne une ambiance complète, interpolée
// entre des moments clés. Purement visuel : la simulation n'en dépend pas.

import * as THREE from 'three';

/** Lever et coucher du soleil (heures). */
export const SUNRISE = 5.6;
export const SUNSET = 19.4;

export type TimeMode = 'cycle' | 'jour' | 'soir' | 'nuit';
/** Heure fixe des modes sans cycle. */
export const FIXED_HOURS: Record<Exclude<TimeMode, 'cycle'>, number> = { jour: 13, soir: 18.6, nuit: 23 };

interface Mood {
  h: number;
  /** Ciel : zénith, milieu, horizon. */
  top: string; mid: string; low: string;
  fog: string; fogD: number;
  hemi: string; ground: string; hemiI: number;
  /** Soleil ou lune. */
  light: string; lightI: number;
  env: number; exposure: number;
  /** Éclairage public, phares (0..1) et fenêtres (0..1). */
  lamps: number; windows: number;
  /** Force des reflets de la chaussée, du halo lumineux et son seuil. */
  wet: number; bloom: number; threshold: number;
  stars: number;
}

const NIGHT: Omit<Mood, 'h'> = {
  top: '#03040b', mid: '#15183a', low: '#3b2440', fog: '#191630', fogD: 0.0035,
  hemi: '#4a5a9a', ground: '#1a1220', hemiI: 0.9, light: '#9fb4ff', lightI: 1.3,
  env: 0.55, exposure: 1.15, lamps: 1, windows: 1, wet: 1, bloom: 0.6, threshold: 0.9, stars: 1,
};

const MOODS: Mood[] = [
  { h: 0, ...NIGHT },
  { h: 4.4, ...NIGHT },
  // Fin de nuit : la lune s'éteint, le soleil prend le relais (lumière à 0 au passage).
  { h: SUNRISE, top: '#101a3c', mid: '#3a4a80', low: '#d98a6a', fog: '#4a4668', fogD: 0.0033, hemi: '#7080b8', ground: '#3a3038', hemiI: 2.3, light: '#ffb080', lightI: 0, env: 0.8, exposure: 1.2, lamps: 0.9, windows: 0.8, wet: 0.8, bloom: 0.5, threshold: 1.0, stars: 0.25 },
  { h: 6.6, top: '#2c5596', mid: '#7f9fc8', low: '#ffc890', fog: '#b8a49c', fogD: 0.0028, hemi: '#a8b8dc', ground: '#4a4038', hemiI: 1.7, light: '#ffc48c', lightI: 2.4, env: 0.7, exposure: 1.0, lamps: 0, windows: 0.35, wet: 0.45, bloom: 0.3, threshold: 1.6, stars: 0 },
  { h: 9, top: '#1f5cb0', mid: '#6aa4dc', low: '#cfe0ea', fog: '#b4c8d8', fogD: 0.0021, hemi: '#c4d8f4', ground: '#6a645c', hemiI: 2.1, light: '#fff0d8', lightI: 3.6, env: 0.55, exposure: 0.92, lamps: 0, windows: 0.08, wet: 0.2, bloom: 0.2, threshold: 2.2, stars: 0 },
  { h: 13, top: '#1a56b0', mid: '#5c9ce0', low: '#c8e0f0', fog: '#b0c8dc', fogD: 0.0019, hemi: '#c8dcf8', ground: '#706a60', hemiI: 2.2, light: '#fff8ec', lightI: 4.0, env: 0.55, exposure: 0.9, lamps: 0, windows: 0.05, wet: 0.15, bloom: 0.2, threshold: 2.4, stars: 0 },
  { h: 16.5, top: '#2256a4', mid: '#74a4d4', low: '#e8dcc0', fog: '#c0c0bc', fogD: 0.0021, hemi: '#c4d0e8', ground: '#6c6054', hemiI: 2.0, light: '#ffe8c0', lightI: 3.6, env: 0.55, exposure: 0.94, lamps: 0, windows: 0.1, wet: 0.25, bloom: 0.25, threshold: 2.0, stars: 0 },
  { h: 18.5, top: '#2c3f80', mid: '#a06a88', low: '#ff9c50', fog: '#b07c68', fogD: 0.0026, hemi: '#a890b0', ground: '#4c3830', hemiI: 1.6, light: '#ff9a50', lightI: 3.0, env: 0.75, exposure: 1.02, lamps: 0.25, windows: 0.5, wet: 0.6, bloom: 0.4, threshold: 1.4, stars: 0 },
  { h: SUNSET, top: '#161e4c', mid: '#5a4078', low: '#f07048', fog: '#5c4460', fogD: 0.0031, hemi: '#7070ac', ground: '#40303a', hemiI: 2.3, light: '#ff8050', lightI: 0, env: 0.8, exposure: 1.2, lamps: 0.9, windows: 0.9, wet: 0.9, bloom: 0.55, threshold: 1.0, stars: 0.15 },
  { h: 20.6, ...NIGHT },
  { h: 24, ...NIGHT },
];

const COLORS = ['top', 'mid', 'low', 'fog', 'hemi', 'ground', 'light'] as const;
const NUMS = ['fogD', 'hemiI', 'lightI', 'env', 'exposure', 'lamps', 'windows', 'wet', 'bloom', 'threshold', 'stars'] as const;

/** Moments clés avec couleurs prêtes à interpoler. */
const KEYS = MOODS.map((m) => ({ m, c: Object.fromEntries(COLORS.map((k) => [k, new THREE.Color(m[k])])) as Record<(typeof COLORS)[number], THREE.Color> }));

/** Direction de la lune (fixe) : celle de l'éclairage de nuit d'origine. */
const MOON = new THREE.Vector3(30, 60, -20).normalize();

export class Ambience {
  readonly color = Object.fromEntries(COLORS.map((k) => [k, new THREE.Color()])) as Record<(typeof COLORS)[number], THREE.Color>;
  readonly num = Object.fromEntries(NUMS.map((k) => [k, 0])) as Record<(typeof NUMS)[number], number>;
  /** Vers le soleil (peut être sous l'horizon) et vers la lune. */
  readonly sun = new THREE.Vector3();
  readonly moon = MOON;
  /** Vers la source qui éclaire et projette les ombres. */
  readonly lightDir = new THREE.Vector3();
  hour = 0;

  set(hour: number): void {
    const h = ((hour % 24) + 24) % 24;
    this.hour = h;
    let k = 0;
    while (k < KEYS.length - 2 && KEYS[k + 1].m.h <= h) k++;
    const a = KEYS[k], b = KEYS[k + 1];
    const t = Math.min(1, Math.max(0, (h - a.m.h) / (b.m.h - a.m.h)));
    for (const c of COLORS) this.color[c].lerpColors(a.c[c], b.c[c], t);
    for (const n of NUMS) this.num[n] = a.m[n] + (b.m[n] - a.m[n]) * t;
    // Course du soleil : lever à l'est (+x), passage au sud (-z), coucher à l'ouest.
    const ang = ((h - SUNRISE) / (SUNSET - SUNRISE)) * Math.PI;
    this.sun.set(Math.cos(ang), Math.sin(ang) * 1.1, -0.55).normalize();
    if (h > SUNRISE && h < SUNSET) {
      // Ombres longues mais pas infinies au ras de l'horizon.
      this.lightDir.copy(this.sun);
      this.lightDir.y = Math.max(this.lightDir.y, 0.2);
      this.lightDir.normalize();
    } else this.lightDir.copy(MOON);
  }
}

/** Heures de jeu par seconde réelle : ~4 min de jour, ~3 min d'aube et de soir, ~5 min de nuit. */
export function hourRate(hour: number): number {
  if (hour >= 7.5 && hour < 17) return 9.5 / 240;
  if ((hour >= 4.5 && hour < 7.5) || (hour >= 17 && hour < 20.5)) return 6.5 / 180;
  return 8 / 300;
}

/** « 18:35 » */
export function clockText(hour: number): string {
  const m = Math.floor(hour * 60) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
