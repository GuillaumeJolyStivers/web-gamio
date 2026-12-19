// Épreuves : définitions (tracés, adversaires, médailles) et état d'une épreuve
// en cours (compte à rebours, progression de chaque concurrent, classement).
// L'état est fait de nombres simples : il se copie et se sérialise.

import type { AiDriver } from './ai';
import { projectOnRoute, type Route, type RouteSpec } from './route';
import { TICK_RATE, type CarEntity } from './types';

export type EventKind = 'circuit' | 'sprint' | 'drift';

export interface EventDef {
  id: string;
  name: string;
  kind: EventKind;
  blurb: string;
  /** Tracé (courses, glisse sur route). Absent : glisse libre sur l'aire. */
  route?: RouteSpec;
  laps: number;
  opponents: number;
  /** Limite de temps en secondes (épreuves de glisse). */
  timeLimit?: number;
  /** Glisse : points pour or, argent, bronze. Courses : places 1, 2, 3. */
  medals: [number, number, number];
}

export const EVENTS: EventDef[] = [
  {
    id: 'anneau', name: 'Anneau des Néons', kind: 'circuit', laps: 2, opponents: 3, medals: [1, 2, 3],
    blurb: 'Deux tours du boulevard qui ceinture le quartier : longues courbes rapides.',
    route: { steps: [{ road: 'Boulevard des Néons', dir: 1 }], start: 0.03, loop: true },
  },
  {
    id: 'centre', name: 'Tour du Centre', kind: 'circuit', laps: 2, opponents: 3, medals: [1, 2, 3],
    blurb: 'Avenues, rues étroites et rond-point : il faut freiner juste.',
    route: {
      steps: [
        { road: 'Grande Avenue Nord' }, { road: 'Rue des Théâtres' }, { road: 'Boulevard des Néons', dir: 1 },
        { road: 'Rue du Marché' }, { road: 'Rue de la Gare Ouest' }, { road: 'Rond-point de la Fontaine', dir: -1 },
        { road: 'Grande Avenue Nord' },
      ],
      start: 0.12, loop: true,
    },
  },
  {
    id: 'express', name: 'Voie Express', kind: 'sprint', laps: 1, opponents: 3, medals: [1, 2, 3],
    blurb: 'Du boulevard ouest au centre-ville par le viaduc. Pied au plancher.',
    route: {
      steps: [
        { road: 'Boulevard des Néons', dir: 1 }, { road: 'Voie Express' }, { road: 'Boulevard des Néons', dir: -1 },
        { road: 'Grande Avenue Sud' }, { road: 'Rond-point de la Fontaine', dir: -1 }, { road: 'Rue de la Gare Est' },
      ],
      start: 0.393, end: 0.9,
    },
  },
  {
    id: 'belvedere', name: 'Descente du Belvédère', kind: 'sprint', laps: 1, opponents: 3, medals: [1, 2, 3],
    blurb: 'Départ en haut de la colline, arrivée près des docks.',
    route: {
      steps: [
        { road: 'Montée du Belvédère' }, { road: 'Grande Avenue Nord' }, { road: 'Rond-point de la Fontaine' },
        { road: 'Grande Avenue Sud' }, { road: 'Rue des Docks' }, { road: 'Rue du Marché' },
      ],
      start: 1, end: 0.05,
    },
  },
  {
    id: 'aire', name: 'Aire de glisse', kind: 'drift', laps: 1, opponents: 0, timeLimit: 60, medals: [16000, 9000, 4000],
    blurb: '60 secondes sur l’aire de glisse. Enchaîne sans toucher les plots.',
  },
  {
    id: 'lacets', name: 'Lacets des Théâtres', kind: 'drift', laps: 1, opponents: 0, timeLimit: 42, medals: [6000, 3500, 1500],
    blurb: 'Glisse le long de la Rue des Théâtres et de l’Allée des Arcades avant la fin du temps.',
    route: {
      steps: [{ road: 'Rue des Théâtres' }, { road: 'Grande Avenue Nord' }, { road: 'Allée des Arcades' }],
      start: 0.03, end: 0.04,
    },
  },
];

export function eventById(id: string): EventDef | undefined {
  return EVENTS.find((e) => e.id === id);
}

/** Durée du compte à rebours (ticks). */
export const COUNTDOWN = 3 * TICK_RATE;

/** Distance (m) entre la ligne de départ et le début du tracé. */
export const LINE_OFFSET = 45;

/** Sprints : distance (m) entre la ligne d'arrivée et le bout du tracé (dégagement). */
export const FINISH_RUNOFF = 70;

export interface RacerState {
  /** Indice de la voiture dans la simulation. */
  car: number;
  /** Indice courant sur le tracé. */
  idx: number;
  /** Distance parcourue depuis la ligne de départ (m), tours compris. */
  progress: number;
  /** Tick d'arrivée (temps de course) ou -1. */
  finish: number;
  /** Ticks passés en marche arrière sur le tracé (affichage « mauvais sens »). */
  wrong: number;
  /** Ticks quasi à l'arrêt (IA : remise en piste). */
  stuck: number;
}

export interface EventResult {
  position: number;
  /** Temps en ticks (course) ou -1. */
  time: number;
  score: number;
  /** 3 or, 2 argent, 1 bronze, 0 aucune. */
  medal: number;
  /** Raison d'un échec (temps écoulé…). */
  failed: string;
}

export interface EventState {
  id: string;
  /** 0 compte à rebours, 1 en cours, 2 terminé. */
  phase: number;
  /** Ticks depuis le début (compte à rebours compris). */
  t: number;
  racers: RacerState[];
  drivers: AiDriver[];
  /** Score de glisse du joueur au départ. */
  scoreStart: number;
  result: EventResult | null;
}

/** Ticks de course (après le compte à rebours). */
export function raceTicks(ev: EventState): number {
  return Math.max(0, ev.t - COUNTDOWN);
}

/** Longueur à parcourir (m). */
export function raceLength(def: EventDef, route: Route): number {
  return route.loop ? route.length * def.laps : route.length - LINE_OFFSET - FINISH_RUNOFF;
}

/** Indice du tracé dont l'abscisse curviligne est la plus proche de s (avec boucle). */
export function indexAt(route: Route, s: number): number {
  const L = route.length;
  if (route.loop) s = ((s % L) + L) % L;
  else s = Math.max(0, Math.min(route.s[route.s.length - 1], s));
  let lo = 0, hi = route.s.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (route.s[mid] < s) lo = mid + 1; else hi = mid;
  }
  return lo;
}

/** Met à jour la progression d'un concurrent. */
export function trackRacer(route: Route, r: RacerState, car: CarEntity): void {
  const s = car.state;
  const p = projectOnRoute(route, s.x, s.z, r.idx, 14);
  // Loin du tracé (raccourci, sortie de route) : la progression ne suit pas.
  if (Math.abs(p.lateral) > route.hw[p.i] + 25) return;
  let ds = route.s[p.i] - route.s[r.idx];
  if (route.loop) {
    if (ds < -route.length / 2) ds += route.length;
    if (ds > route.length / 2) ds -= route.length;
  }
  r.idx = p.i;
  r.progress += ds;
  // Sens de marche : vitesse projetée sur la tangente.
  const along = s.vx * route.tx[p.i] + s.vz * route.tz[p.i];
  r.wrong = along < -3 ? r.wrong + 1 : 0;
}

/** Classement : arrivés d'abord (par temps), puis par progression. */
export function standings(ev: EventState): RacerState[] {
  return [...ev.racers].sort((a, b) => {
    if (a.finish >= 0 && b.finish >= 0) return a.finish - b.finish;
    if (a.finish >= 0) return -1;
    if (b.finish >= 0) return 1;
    return b.progress - a.progress;
  });
}

export function medalFor(def: EventDef, position: number, score: number): number {
  if (def.kind === 'drift') {
    if (score >= def.medals[0]) return 3;
    if (score >= def.medals[1]) return 2;
    if (score >= def.medals[2]) return 1;
    return 0;
  }
  return position === 1 ? 3 : position === 2 ? 2 : position === 3 ? 1 : 0;
}
