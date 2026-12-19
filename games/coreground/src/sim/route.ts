// Tracés d'épreuve : un parcours qui enchaîne plusieurs routes de la ville,
// raccordées à leurs carrefours. Le tracé est une polyligne (axe de la route)
// avec altitude, demi-largeur, distance cumulée et courbure en chaque point.

import type { CityLayout } from './city';

export interface RouteStep {
  /** Nom de la route. */
  road: string;
  /** Sens sur une route fermée (anneau, rond-point) : +1 ou -1 ; sinon déduit. */
  dir?: number;
}

export interface RouteSpec {
  steps: RouteStep[];
  /** Fraction (0..1) de départ sur la première route. */
  start: number;
  /** Fraction d'arrivée sur la dernière route (sprints). */
  end?: number;
  /** Boucle : la dernière route rejoint le point de départ (circuits). */
  loop?: boolean;
}

export interface Route {
  x: number[];
  z: number[];
  y: number[];
  /** Tangente unitaire. */
  tx: number[];
  tz: number[];
  /** Demi-largeur de chaussée. */
  hw: number[];
  /** Distance cumulée depuis le départ (m). */
  s: number[];
  /** Rayon de courbure local (m, grand en ligne droite). */
  radius: number[];
  length: number;
  loop: boolean;
}

/** Indices d'une route entre deux points, dans un sens donné (route fermée : modulo). */
function span(n: number, closed: boolean, from: number, to: number, dir: number): number[] {
  const out: number[] = [];
  if (!closed) {
    const d = to >= from ? 1 : -1;
    for (let i = from; i !== to + d; i += d) out.push(i);
    return out;
  }
  let i = from;
  out.push(i);
  let guard = 0;
  while (i !== to && guard++ < n + 2) {
    i = (i + dir + n) % n;
    out.push(i);
  }
  return out;
}

export function buildRoute(city: CityLayout, spec: RouteSpec): Route {
  const roadIdx = spec.steps.map((st) => {
    const i = city.roads.findIndex((r) => r.name === st.road);
    if (i < 0) throw new Error(`Route inconnue : ${st.road}`);
    return i;
  });
  /**
   * Carrefour par lequel on quitte la route a pour la route b : le prochain dans
   * le sens de marche (route fermée) ou le plus proche hors point d'entrée.
   */
  const link = (a: number, b: number, entry: number, dir: number): { ia: number; ib: number } => {
    let best: { ia: number; ib: number } | null = null;
    let bestD = Infinity;
    const na = city.roads[a].points.length;
    const closed = city.roads[a].closed;
    for (const j of city.junctions) {
      const la = j.links.filter((l) => l.road === a);
      const lb = j.links.filter((l) => l.road === b);
      for (const x of la) for (const y of lb) {
        let d: number;
        if (closed) d = dir ? (((x.index - entry) * dir) % na + na) % na : Math.min((x.index - entry + na) % na, (entry - x.index + na) % na);
        else d = Math.abs(x.index - entry);
        if (d < 3) continue; // pas le carrefour par lequel on est entré
        if (d < bestD) { bestD = d; best = { ia: x.index, ib: y.index }; }
      }
    }
    if (!best) throw new Error(`Pas de carrefour entre ${city.roads[a].name} et ${city.roads[b].name}`);
    return best;
  };

  const idx: { road: number; i: number }[] = [];
  const first = city.roads[roadIdx[0]];
  let entry = Math.min(first.points.length - 1, Math.floor(first.points.length * spec.start));
  const startEntry = entry;
  for (let k = 0; k < roadIdx.length; k++) {
    const ri = roadIdx[k];
    const r = city.roads[ri];
    const n = r.points.length;
    let exit: number;
    let nextEntry = 0;
    if (k < roadIdx.length - 1) {
      const l = link(ri, roadIdx[k + 1], entry, spec.steps[k].dir ?? 0);
      exit = l.ia;
      nextEntry = l.ib;
    } else if (spec.loop) {
      exit = roadIdx[k] === roadIdx[0] ? startEntry : link(ri, roadIdx[0], entry, spec.steps[k].dir ?? 0).ia;
    } else {
      exit = Math.min(n - 1, Math.floor(n * (spec.end ?? 1)));
    }
    let dir = spec.steps[k].dir ?? 0;
    if (r.closed && dir === 0) {
      // Sens le plus court.
      const fwd = (exit - entry + n) % n;
      dir = fwd <= n - fwd ? 1 : -1;
    }
    let ids = span(n, r.closed, entry, exit, dir);
    if (r.closed && ids.length === 1 && spec.loop && roadIdx.length === 1) {
      // Tour complet d'une route fermée.
      ids = [];
      for (let m = 0; m <= n; m++) ids.push((entry + dir * m + n * 4) % n);
    }
    for (const i of ids) idx.push({ road: ri, i });
    entry = nextEntry;
  }
  // Retire les doublons consécutifs (même point au carrefour) et les points trop proches.
  const pts: { road: number; i: number }[] = [];
  for (const p of idx) {
    const r = city.roads[p.road].points[p.i];
    const last = pts[pts.length - 1];
    if (last) {
      const q = city.roads[last.road].points[last.i];
      if ((q.x - r.x) ** 2 + (q.z - r.z) ** 2 < 1) continue;
    }
    pts.push(p);
  }
  if (spec.loop && pts.length > 2) {
    const a = city.roads[pts[0].road].points[pts[0].i];
    const b = city.roads[pts[pts.length - 1].road].points[pts[pts.length - 1].i];
    if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 < 4) pts.pop();
  }

  const route: Route = { x: [], z: [], y: [], tx: [], tz: [], hw: [], s: [], radius: [], length: 0, loop: !!spec.loop };
  for (const p of pts) {
    const r = city.roads[p.road];
    route.x.push(r.points[p.i].x);
    route.z.push(r.points[p.i].z);
    route.y.push(r.heights[p.i]);
    route.hw.push(r.width / 2);
  }
  const n = route.x.length;
  let s = 0;
  for (let i = 0; i < n; i++) {
    if (i > 0) s += Math.sqrt((route.x[i] - route.x[i - 1]) ** 2 + (route.z[i] - route.z[i - 1]) ** 2);
    route.s.push(s);
    const a = route.loop ? (i - 1 + n) % n : Math.max(0, i - 1);
    const b = route.loop ? (i + 1) % n : Math.min(n - 1, i + 1);
    const dx = route.x[b] - route.x[a], dz = route.z[b] - route.z[a];
    const len = Math.sqrt(dx * dx + dz * dz) || 1;
    route.tx.push(dx / len);
    route.tz.push(dz / len);
  }
  route.length = route.loop ? s + Math.sqrt((route.x[0] - route.x[n - 1]) ** 2 + (route.z[0] - route.z[n - 1]) ** 2) : s;
  // Courbure : variation d'angle de la tangente sur ±3 points.
  for (let i = 0; i < n; i++) {
    const a = route.loop ? (i - 3 + n) % n : Math.max(0, i - 3);
    const b = route.loop ? (i + 3) % n : Math.min(n - 1, i + 3);
    const dot = route.tx[a] * route.tx[b] + route.tz[a] * route.tz[b];
    const ang = Math.sqrt(Math.max(0, 2 - 2 * (dot > 1 ? 1 : dot))); // ≈ angle pour de petits angles
    const ds = Math.abs((route.s[b] - route.s[a]) || 1);
    route.radius.push(ang > 1e-4 ? ds / ang : 1e4);
  }
  return route;
}

/**
 * Point du tracé le plus proche de (x, z), cherché autour de l'indice `hint`
 * (± window points). Renvoie l'indice et la distance latérale signée (+ à droite).
 */
export function projectOnRoute(route: Route, x: number, z: number, hint: number, window = 40): { i: number; lateral: number } {
  const n = route.x.length;
  let best = Infinity, bi = hint;
  for (let k = -window; k <= window; k++) {
    let i = hint + k;
    if (route.loop) i = ((i % n) + n) % n;
    else if (i < 0 || i >= n) continue;
    const d = (route.x[i] - x) ** 2 + (route.z[i] - z) ** 2;
    if (d < best) { best = d; bi = i; }
  }
  // Latéral : projection sur la droite du sens de marche, (-tz, tx).
  const lateral = (x - route.x[bi]) * -route.tz[bi] + (z - route.z[bi]) * route.tx[bi];
  return { i: bi, lateral };
}

/** Recherche globale (première projection ou après une remise en piste). */
export function projectGlobal(route: Route, x: number, z: number): number {
  let best = Infinity, bi = 0;
  for (let i = 0; i < route.x.length; i++) {
    const d = (route.x[i] - x) ** 2 + (route.z[i] - z) ** 2;
    if (d < best) { best = d; bi = i; }
  }
  return bi;
}
