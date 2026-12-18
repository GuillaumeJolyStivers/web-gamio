import type { ZoneStyle } from './zones';

// Cycle jour/nuit des zones à ciel ouvert : chaque étage avance d'une période (matin, midi,
// après-midi, début de soirée, nuit), puis le cycle reprend. Les boss (étages 5, 10…) se
// combattent donc toujours de nuit.
// Colonie : un vrai soleil derrière la tempête de rouille. Cité : un cristal géant pris dans
// la voûte de roche, que les Bâtisseurs allumaient et éteignaient comme un soleil ; à la nuit,
// seuls brillent les minerais de la voûte, comme des étoiles.

export interface DayLook {
  id: 'matin' | 'midi' | 'apresmidi' | 'soir' | 'nuit';
  name: string;
  /** Position de l'astre dans le ciel équirectangulaire : u (0..1, azimut) et hauteur (degrés). */
  sunU: number;
  sunElev: number;
  sunColor: string;
  /** Intensité de la lumière directionnelle de l'astre. */
  sunInt: number;
  /** Éclat de l'astre peint dans le ciel (0..1). */
  sunGlow: number;
  /** Étoiles (colonie) ou minerais luisants (cité), 0..1. */
  stars: number;
  /** Multiplicateur de la lumière d'ambiance. */
  hemiMul: number;
  /** Lampes et réverbères : 0 éteints, 1 pleine puissance. */
  lamps: number;
  /** Ciel (haut, horizon), brouillard et ambiance de la période. */
  sky: string;
  horizon: string;
  fog: string;
  ambient: string;
}

export const COLONIE: DayLook[] = [
  { id: 'matin', name: 'Matin', sunU: 0.28, sunElev: 12, sunColor: '#ffb27a', sunInt: 1.3, sunGlow: 0.8, stars: 0.15, hemiMul: 0.85, lamps: 0.5, sky: '#3a2c3e', horizon: '#c0663a', fog: '#3a1e14', ambient: '#4a3030' },
  { id: 'midi', name: 'Midi', sunU: 0.4, sunElev: 62, sunColor: '#ffe4c0', sunInt: 2.2, sunGlow: 1, stars: 0, hemiMul: 1.15, lamps: 0.15, sky: '#6a3a24', horizon: '#d08a52', fog: '#4a2a1a', ambient: '#5a3a26' },
  { id: 'apresmidi', name: 'Après-midi', sunU: 0.56, sunElev: 34, sunColor: '#ffc480', sunInt: 1.8, sunGlow: 0.95, stars: 0, hemiMul: 1.05, lamps: 0.25, sky: '#5a2a1a', horizon: '#d8733a', fog: '#42200f', ambient: '#523220' },
  { id: 'soir', name: 'Début de soirée', sunU: 0.68, sunElev: 6, sunColor: '#ff6a3a', sunInt: 0.9, sunGlow: 0.85, stars: 0.5, hemiMul: 0.75, lamps: 1, sky: '#221020', horizon: '#a8401f', fog: '#2a120c', ambient: '#3a2018' },
  { id: 'nuit', name: 'Nuit', sunU: 0.9, sunElev: 40, sunColor: '#7e8cc0', sunInt: 0.35, sunGlow: 0, stars: 1, hemiMul: 0.55, lamps: 1, sky: '#05040a', horizon: '#1c0e12', fog: '#0c0608', ambient: '#1c1424' },
];

export const CITE: DayLook[] = [
  { id: 'matin', name: 'Matin', sunU: 0.3, sunElev: 52, sunColor: '#bfe0ff', sunInt: 0.9, sunGlow: 0.55, stars: 0.4, hemiMul: 0.95, lamps: 0.7, sky: '#141a26', horizon: '#2a3448', fog: '#0c1220', ambient: '#202c44' },
  { id: 'midi', name: 'Midi', sunU: 0.3, sunElev: 52, sunColor: '#eaf6ff', sunInt: 1.6, sunGlow: 1, stars: 0.15, hemiMul: 1.15, lamps: 0.35, sky: '#1e2636', horizon: '#3a4a64', fog: '#121a2a', ambient: '#28364e' },
  { id: 'apresmidi', name: 'Après-midi', sunU: 0.3, sunElev: 52, sunColor: '#ffe6bc', sunInt: 1.2, sunGlow: 0.8, stars: 0.25, hemiMul: 1.05, lamps: 0.5, sky: '#1e1c22', horizon: '#4a3e34', fog: '#141210', ambient: '#2e2a26' },
  { id: 'soir', name: 'Début de soirée', sunU: 0.3, sunElev: 52, sunColor: '#c4a4ff', sunInt: 0.6, sunGlow: 0.4, stars: 0.7, hemiMul: 0.85, lamps: 1, sky: '#100c1c', horizon: '#261c36', fog: '#0a0812', ambient: '#1e1a30' },
  { id: 'nuit', name: 'Nuit', sunU: 0.3, sunElev: 52, sunColor: '#5a74b0', sunInt: 0.15, sunGlow: 0.08, stars: 1, hemiMul: 0.7, lamps: 1, sky: '#04050a', horizon: '#0a0e18', fog: '#05070d', ambient: '#141c30' },
];

/** Période du jour d'un étage (étage 1 : matin … étage 5 : nuit, puis le cycle reprend). */
export function dayLook(style: ZoneStyle, floor: number): DayLook | null {
  const list = style === 'colonie' ? COLONIE : style === 'cite' ? CITE : null;
  return list ? list[(Math.max(1, floor) - 1) % list.length] : null;
}

/** Direction (vers l'astre) correspondant à une position du ciel équirectangulaire de three.js. */
export function skyDir(u: number, elevDeg: number): [number, number, number] {
  const phi = (u - 0.5) * Math.PI * 2;
  const e = (elevDeg * Math.PI) / 180;
  return [Math.cos(phi) * Math.cos(e), Math.sin(e), Math.sin(phi) * Math.cos(e)];
}
