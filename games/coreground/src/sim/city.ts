// Génération du quartier « centre-ville néon » à partir d'une graine.
//
// Plan dessiné (pas de quadrillage) : un boulevard en anneau aux courbes amples,
// un rond-point central d'où partent quatre branches sinueuses (Grande Avenue
// nord et sud, Rue de la Gare est et ouest), des rues de liaison courbes qui se
// raccordent en T, et une aire de glisse circulaire. Les angles droits
// n'existent qu'aux carrefours. La graine fait varier les courbes, les
// immeubles et le mobilier.
//
// Tout est calculé avec le générateur à graine, + - * / et Math.sqrt : la même
// graine donne exactement la même ville chez tous les joueurs.
//
// Repère : x vers l'est, z vers le nord, en mètres.

import { CollisionGrid } from './collisionGrid';
import { PI, createRng, datan2, dcos, dsin } from './dmath';
import type { Circle, DrivableArea, LaneSegment, WorldCollision } from './types';

/** Largeur du trottoir entre la chaussée et les façades. */
export const SIDEWALK = 5;
/** Pas d'échantillonnage des routes (mètres). */
export const STEP = 3;
/** Hauteur du trottoir au-dessus de la chaussée. */
export const KERB = 0.15;

export type RoadKind = 'boulevard' | 'avenue' | 'street' | 'roundabout' | 'access' | 'highway';

export interface Pt { x: number; z: number }

export interface Road {
  name: string;
  kind: RoadKind;
  width: number;
  closed: boolean;
  /** Axe de la route, échantillonné tous les ~3 m. */
  points: Pt[];
  /** Tangentes unitaires en chaque point. */
  tangents: Pt[];
  /** Altitude de la chaussée en chaque point. */
  heights: number[];
}

export interface Junction {
  x: number;
  z: number;
  /** Rayon de la zone de carrefour (chaussée élargie, sans marquage). */
  r: number;
  /** Routes qui s'y rejoignent, avec l'indice du point le plus proche. */
  links: { road: number; index: number }[];
  /** Feux tricolores (carrefours en T, pas le rond-point ni les accès). */
  signals: boolean;
  /** Altitude du carrefour. */
  y: number;
}

export type PadKind = 'drift' | 'island' | 'belvedere';

/** Zone circulaire : aire de glisse et belvédère (roulables) ou îlot du rond-point (décor). */
export interface Pad { x: number; z: number; r: number; kind: PadKind; y: number }

export interface Lot {
  /** Centre, dimensions (w le long de la rue, d en profondeur), axe u (le long de la rue). */
  cx: number; cz: number; w: number; d: number; ux: number; uz: number;
  height: number;
  /** 0 bureaux, 1 brique, 2 béton. */
  style: number;
  /** Côté qui donne sur la rue : -1 (côté -v), +1 (côté +v) ou 0 (aucun). v = (-uz, ux). */
  front: number;
  seed: number;
}

export type PropKind = 'lamp' | 'signal' | 'tree' | 'cone' | 'fountain';

export interface Prop {
  kind: PropKind;
  x: number;
  z: number;
  /** Orientation : (sin rot, cos rot) = vers la chaussée (lampadaire) ou vers les voitures qui arrivent (feu). */
  rot: number;
  /** Altitude du pied. */
  y: number;
  /** Groupe de phase des feux tricolores (0 ou 1). */
  group?: number;
}

export interface RoadEdge { road: number; from: number; to: number; a: number; b: number }

export interface CityLayout {
  seed: number;
  roads: Road[];
  junctions: Junction[];
  pads: Pad[];
  lots: Lot[];
  props: Prop[];
  /** Graphe routier : nœuds = carrefours, arêtes = portions de route entre deux carrefours. */
  edges: RoadEdge[];
  collision: WorldCollision;
  spawn: { x: number; z: number; heading: number; y: number };
  bounds: { x0: number; x1: number; z0: number; z1: number };
  /** Altitude du terrain naturel. */
  terrain: (x: number, z: number) => number;
  /** Bosses de saut (centre, rayon, hauteur), pour la carte. */
  bumps: { x: number; z: number; r: number; h: number }[];
}

// ---------------------------------------------------------------------------
// Courbes

function catmull(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const t2 = t * t, t3 = t2 * t;
  const f = (a: number, b: number, c: number, d: number) =>
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return { x: f(p0.x, p1.x, p2.x, p3.x), z: f(p0.z, p1.z, p2.z, p3.z) };
}

/** Courbe lisse passant par les points de contrôle, rééchantillonnée tous les STEP mètres. */
function spline(ctrl: Pt[], closed: boolean): Pt[] {
  const n = ctrl.length;
  const get = (i: number): Pt => {
    if (closed) return ctrl[((i % n) + n) % n];
    if (i < 0) return { x: 2 * ctrl[0].x - ctrl[1].x, z: 2 * ctrl[0].z - ctrl[1].z };
    if (i >= n) return { x: 2 * ctrl[n - 1].x - ctrl[n - 2].x, z: 2 * ctrl[n - 1].z - ctrl[n - 2].z };
    return ctrl[i];
  };
  const dense: Pt[] = [];
  const spans = closed ? n : n - 1;
  for (let i = 0; i < spans; i++) {
    for (let k = 0; k < 24; k++) dense.push(catmull(get(i - 1), get(i), get(i + 1), get(i + 2), k / 24));
  }
  dense.push(closed ? { ...ctrl[0] } : { ...ctrl[n - 1] });
  // Rééchantillonnage à pas constant.
  const out: Pt[] = [dense[0]];
  let carry = 0;
  for (let i = 1; i < dense.length; i++) {
    const a = dense[i - 1], b = dense[i];
    const dx = b.x - a.x, dz = b.z - a.z;
    const len = Math.sqrt(dx * dx + dz * dz);
    if (len < 1e-9) continue;
    let t = STEP - carry;
    while (t <= len) {
      out.push({ x: a.x + (dx * t) / len, z: a.z + (dz * t) / len });
      t += STEP;
    }
    carry = len - (t - STEP);
  }
  const last = dense[dense.length - 1];
  const tail = out[out.length - 1];
  if (closed) {
    const dx = tail.x - out[0].x, dz = tail.z - out[0].z;
    if (dx * dx + dz * dz < (STEP * 0.5) * (STEP * 0.5)) out.pop();
  } else if ((tail.x - last.x) * (tail.x - last.x) + (tail.z - last.z) * (tail.z - last.z) > 0.25) {
    out.push({ ...last });
  }
  return out;
}

function tangentsOf(points: Pt[], closed: boolean): Pt[] {
  const n = points.length;
  return points.map((_, i) => {
    const a = points[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const b = points[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const dx = b.x - a.x, dz = b.z - a.z;
    const len = Math.sqrt(dx * dx + dz * dz) || 1;
    return { x: dx / len, z: dz / len };
  });
}

function nearestIndex(points: Pt[], p: Pt): number {
  let best = Infinity, bi = 0;
  points.forEach((q, i) => {
    const d = (q.x - p.x) * (q.x - p.x) + (q.z - p.z) * (q.z - p.z);
    if (d < best) { best = d; bi = i; }
  });
  return bi;
}

const sq = (v: number) => v * v;

// ---------------------------------------------------------------------------

export function generateCity(seed: number): CityLayout {
  const rng = createRng(seed);
  const jit = (v: number) => (rng() * 2 - 1) * v;
  const roads: Road[] = [];
  const addRoad = (name: string, kind: RoadKind, width: number, ctrl: Pt[], closed = false): number => {
    const points = spline(ctrl, closed);
    roads.push({ name, kind, width, closed, points, tangents: tangentsOf(points, closed), heights: [] });
    return roads.length - 1;
  };
  type Attach = { road: number; index: number; x: number; z: number };
  const attachTo = (road: number, near: Pt): Attach => {
    const index = nearestIndex(roads[road].points, near);
    const p = roads[road].points[index];
    return { road, index, x: p.x, z: p.z };
  };

  // ---- Boulevard des Néons : anneau irrégulier ----
  const ringCtrl: Pt[] = [];
  for (let k = 0; k < 12; k++) {
    const a = ((k + 0.5) / 12) * PI * 2;
    const rr = 1 + jit(0.07);
    ringCtrl.push({ x: dcos(a) * 440 * rr, z: dsin(a) * 360 * rr });
  }
  const ring = addRoad('Boulevard des Néons', 'boulevard', 22, ringCtrl, true);

  // ---- Rond-point central ----
  const rb = { x: jit(15), z: jit(15) };
  const RB = 34;
  const rbCtrl: Pt[] = [];
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * PI * 2;
    rbCtrl.push({ x: rb.x + dcos(a) * RB, z: rb.z + dsin(a) * RB });
  }
  const roundabout = addRoad('Rond-point de la Fontaine', 'roundabout', 13, rbCtrl, true);
  const rbPoint = (a: number) => ({ x: rb.x + dcos(a) * RB, z: rb.z + dsin(a) * RB });

  // ---- Branches qui partent du rond-point jusqu'au boulevard ----
  const ringNear = (p: Pt) => attachTo(ring, p);
  const branch = (name: string, kind: RoadKind, width: number, start: Pt, mids: Pt[], ringGuess: Pt) => {
    const end = ringNear(ringGuess);
    const road = addRoad(name, kind, width, [start, ...mids.map((m) => ({ x: m.x + jit(12), z: m.z + jit(12) })), { x: end.x, z: end.z }]);
    return { road, end };
  };
  const south = branch('Grande Avenue Sud', 'avenue', 24, rbPoint(-PI / 2),
    [{ x: rb.x + 4, z: rb.z - 85 }, { x: rb.x + 70, z: rb.z - 165 }, { x: rb.x + 40, z: rb.z - 255 }], { x: 60, z: -380 });
  const north = branch('Grande Avenue Nord', 'avenue', 24, rbPoint(PI / 2),
    [{ x: rb.x - 8, z: rb.z + 90 }, { x: rb.x - 80, z: rb.z + 170 }, { x: rb.x - 50, z: rb.z + 260 }], { x: -40, z: 380 });
  const west = branch('Rue de la Gare Ouest', 'street', 16, rbPoint(PI),
    [{ x: rb.x - 90, z: rb.z + 8 }, { x: rb.x - 175, z: rb.z - 40 }, { x: rb.x - 280, z: rb.z - 10 }], { x: -460, z: 15 });
  const east = branch('Rue de la Gare Est', 'street', 16, rbPoint(0),
    [{ x: rb.x + 95, z: rb.z - 5 }, { x: rb.x + 180, z: rb.z + 50 }, { x: rb.x + 290, z: rb.z + 30 }], { x: 460, z: 0 });

  // ---- Rues de liaison, raccordées en T ----
  const connector = (name: string, from: Attach, mids: Pt[], to: Attach) =>
    addRoad(name, 'street', 15, [{ x: from.x, z: from.z }, ...mids.map((m) => ({ x: m.x + jit(10), z: m.z + jit(10) })), { x: to.x, z: to.z }]);
  const neFrom = ringNear({ x: 310, z: 260 });
  const neTo = attachTo(east.road, { x: rb.x + 185, z: rb.z + 50 });
  const lanternes = connector('Rue des Lanternes', neFrom, [{ x: 255, z: 195 }, { x: 225, z: 125 }], neTo);
  const swFrom = ringNear({ x: -310, z: -255 });
  const swTo = attachTo(west.road, { x: rb.x - 175, z: rb.z - 40 });
  const marche = connector('Rue du Marché', swFrom, [{ x: -255, z: -185 }, { x: -215, z: -115 }], swTo);
  const nwFrom = ringNear({ x: -310, z: 240 });
  const nwTo = attachTo(north.road, { x: rb.x - 75, z: rb.z + 165 });
  const theatres = connector('Rue des Théâtres', nwFrom, [{ x: -240, z: 205 }, { x: -175, z: 160 }], nwTo);

  // ---- Aire de glisse (cercle roulable) et ses deux accès ----
  const drift: Pad = { x: 225 + jit(10), z: -205 + jit(10), r: 40, kind: 'drift', y: 0 };
  const dEdge = (a: number): Pt => ({ x: drift.x + dcos(a) * (drift.r - 4), z: drift.z + dsin(a) * (drift.r - 4) });
  const accW = attachTo(south.road, { x: rb.x + 70, z: rb.z - 165 });
  const accessW = addRoad('Accès ouest de l\u2019aire de glisse', 'access', 14,
    [{ x: accW.x, z: accW.z }, { x: (accW.x + drift.x - drift.r) / 2, z: (accW.z + drift.z) / 2 - 12 }, dEdge(PI)]);
  const accE = ringNear({ x: 345, z: -235 });
  const accessE = addRoad('Accès est de l\u2019aire de glisse', 'access', 14,
    [{ x: accE.x, z: accE.z }, { x: (accE.x + drift.x + drift.r) / 2, z: (accE.z + drift.z) / 2 + 8 }, dEdge(0)]);

  // ---- Voie Express : viaduc à 9 m qui traverse le quartier en diagonale ----
  const hwFrom = ringNear({ x: -440, z: 70 });
  const hwTo = ringNear({ x: 400, z: -175 });
  const highway = addRoad('Voie Express', 'highway', 18, [
    { x: hwFrom.x, z: hwFrom.z },
    ...[{ x: -330, z: 98 }, { x: -200, z: 122 }, { x: -70, z: 70 }, { x: 60, z: -30 }, { x: 200, z: -105 }, { x: 305, z: -150 }]
      .map((m) => ({ x: m.x + jit(8), z: m.z + jit(8) })),
    { x: hwTo.x, z: hwTo.z },
  ]);

  // ---- Colline du nord-ouest : Montée du Belvédère ----
  const belvedere: Pad = { x: -150 + jit(8), z: 262 + jit(8), r: 24, kind: 'belvedere', y: 0 };
  const belFrom = attachTo(north.road, { x: rb.x - 52, z: rb.z + 268 });
  const montee = addRoad('Montée du Belvédère', 'street', 13, [
    { x: belFrom.x, z: belFrom.z }, { x: (belFrom.x + belvedere.x) / 2 + 6, z: belvedere.z + 30 }, { x: belvedere.x + belvedere.r - 4, z: belvedere.z + 4 },
  ]);

  // ---- Allée des Arcades : de la Rue des Lanternes à la Grande Avenue Nord ----
  const arcFrom = attachTo(lanternes, { x: 238, z: 150 });
  const arcTo = attachTo(north.road, { x: rb.x - 72, z: rb.z + 205 });
  const arcades = connector('Allée des Arcades', arcFrom, [{ x: 150, z: 178 }, { x: 55, z: 205 }], arcTo);

  // ---- Rue des Docks : de la Grande Avenue Sud à la Rue du Marché ----
  const dockFrom = attachTo(south.road, { x: rb.x + 42, z: rb.z - 250 });
  const dockTo = attachTo(marche, { x: -240, z: -160 });
  const docks = connector('Rue des Docks', dockFrom, [{ x: -60, z: -285 }, { x: -170, z: -235 }], dockTo);

  // ---- Carrefours ----
  const junctions: Junction[] = [];
  const addJunction = (p: Pt, links: { road: number; index: number }[], signals: boolean) => {
    const maxHw = Math.max(...links.map((l) => roads[l.road].width / 2));
    junctions.push({ x: p.x, z: p.z, r: maxHw + 4, links, signals, y: 0 });
  };
  const endOf = (road: number) => ({ road, index: roads[road].points.length - 1 });
  const startOf = (road: number) => ({ road, index: 0 });
  for (const b of [south, north, west, east]) {
    const s = roads[b.road].points[0];
    addJunction(s, [startOf(b.road), { road: roundabout, index: nearestIndex(roads[roundabout].points, s) }], false);
    const e = roads[b.road].points[roads[b.road].points.length - 1];
    addJunction(e, [endOf(b.road), { road: ring, index: b.end.index }], true);
  }
  for (const [road, from, to] of [[lanternes, neFrom, neTo], [marche, swFrom, swTo], [theatres, nwFrom, nwTo]] as const) {
    addJunction({ x: from.x, z: from.z }, [startOf(road), { road: from.road, index: from.index }], true);
    addJunction({ x: to.x, z: to.z }, [endOf(road), { road: to.road, index: to.index }], true);
  }
  addJunction({ x: accW.x, z: accW.z }, [startOf(accessW), { road: accW.road, index: accW.index }], false);
  addJunction({ x: accE.x, z: accE.z }, [startOf(accessE), { road: accE.road, index: accE.index }], false);
  addJunction({ x: hwFrom.x, z: hwFrom.z }, [startOf(highway), { road: ring, index: hwFrom.index }], false);
  addJunction({ x: hwTo.x, z: hwTo.z }, [endOf(highway), { road: ring, index: hwTo.index }], false);
  addJunction({ x: belFrom.x, z: belFrom.z }, [startOf(montee), { road: north.road, index: belFrom.index }], true);
  for (const [road, from, to] of [[arcades, arcFrom, arcTo], [docks, dockFrom, dockTo]] as const) {
    addJunction({ x: from.x, z: from.z }, [startOf(road), { road: from.road, index: from.index }], true);
    addJunction({ x: to.x, z: to.z }, [endOf(road), { road: to.road, index: to.index }], true);
  }

  const pads: Pad[] = [drift, { x: rb.x, z: rb.z, r: RB - 13 / 2 - 0.5, kind: 'island', y: 0 }, belvedere];

  // ---- Relief : collines douces (le centre et l'aire de glisse restent plats) ----
  const bump = (d2: number, r: number) => (d2 < r * r ? sq(1 - d2 / (r * r)) : 0);
  const hills = [
    { x: -175 + jit(10), z: 255 + jit(10), r: 235, h: 20 },
    { x: 310 + jit(10), z: 290 + jit(10), r: 170, h: 11 },
    { x: -340 + jit(10), z: -300 + jit(10), r: 180, h: 8 },
  ];
  // Bosses de saut sur quelques routes, loin des carrefours.
  const bumps: { x: number; z: number; r: number; h: number }[] = [];
  const addBump = (road: number, f: number, h: number) => {
    const r = roads[road];
    const p = r.points[Math.floor(r.points.length * f)];
    bumps.push({ x: p.x, z: p.z, r: 11, h });
  };
  addBump(west.road, 0.62, 1.5);
  addBump(docks, 0.5, 1.6);
  addBump(east.road, 0.78, 1.3);
  const terrainRaw = (x: number, z: number): number => {
    let h = 0;
    for (const k of hills) h += k.h * bump(sq(x - k.x) + sq(z - k.z), k.r);
    for (const k of bumps) h += k.h * bump(sq(x - k.x) + sq(z - k.z), k.r);
    return h;
  };
  // Aires (glisse, belvédère, îlot) à plat : terrain nivelé, raccord doux de 34 m.
  // Les carrefours, eux, suivent simplement le terrain (pas de marche).
  const flats = pads.map((p) => ({ x: p.x, z: p.z, r: p.r + 2, y: terrainRaw(p.x, p.z) }));
  const terrain = (x: number, z: number): number => {
    let h = terrainRaw(x, z);
    for (const f of flats) {
      const d = Math.sqrt(sq(x - f.x) + sq(z - f.z));
      if (d >= f.r + 34) continue;
      const t = d <= f.r ? 0 : (d - f.r) / 34;
      const w = t * t * (3 - 2 * t);
      h = f.y + (h - f.y) * w;
    }
    return h;
  };
  // Altitude des routes : le terrain ; la Voie Express a un profil lissé, toujours
  // au moins 6 m au-dessus du sol une fois en haut des rampes.
  roads.forEach((r) => {
    const n = r.points.length;
    if (r.kind !== 'highway') {
      r.heights = r.points.map((p) => terrain(p.x, p.z));
      return;
    }
    const y0 = terrain(r.points[0].x, r.points[0].z), y1 = terrain(r.points[n - 1].x, r.points[n - 1].z);
    // Pied de rampe : à plat tant que la voie chevauche une autre chaussée.
    const clear = (i: number): boolean => roads.every((o) => o === r
      || o.points.every((q) => sq(q.x - r.points[i].x) + sq(q.z - r.points[i].z) > sq(o.width / 2 + r.width / 2 + 3)));
    let i0 = 0, i1 = n - 1;
    while (i0 < n / 4 && !clear(i0)) i0++;
    while (i1 > (3 * n) / 4 && !clear(i1)) i1--;
    /** Distance parcourue depuis le pied de rampe le plus proche (0 à plat). */
    const run = (i: number) => Math.max(0, Math.min(i - i0, i1 - i)) * STEP;
    const lift = r.points.map((_, i) => {
      const s = run(i);
      const t = s >= 150 ? 1 : s / 150;
      return t * t * (3 - 2 * t);
    });
    const floor = r.points.map((p, i) => terrain(p.x, p.z) + 7 * lift[i]);
    // Enveloppe haute du terrain (fenêtre de ±36 m), puis lissage : un tablier sans bosses.
    let hs = r.points.map((_, i) => {
      let m = y0 + ((y1 - y0) * i) / (n - 1) + 9 * lift[i];
      if (lift[i] < 0.999) return m; // rampes : profil simple
      for (let k = -12; k <= 12; k++) {
        const j = i + k;
        if (j >= 0 && j < n && lift[j] >= 0.999) m = Math.max(m, floor[j]);
      }
      return i === 0 ? y0 : i === n - 1 ? y1 : m;
    });
    for (let pass = 0; pass < 6; pass++) {
      hs = hs.map((v, i) => {
        if (i < 1 || i > n - 2) return v;
        let sum = 0, cnt = 0;
        for (let k = -6; k <= 6; k++) {
          const j = Math.max(0, Math.min(n - 1, i + k));
          sum += hs[j];
          cnt++;
        }
        return sum / cnt;
      });
    }
    // Raccord exact au sol : la voie quitte le terrain en douceur sur 30 m.
    r.heights = hs.map((v, i) => {
      const t = Math.min(1, run(i) / 30);
      const g = terrain(r.points[i].x, r.points[i].z);
      return g + (v - g) * t * t * (3 - 2 * t);
    });
  });
  for (const j of junctions) j.y = terrain(j.x, j.z);
  for (const p of pads) p.y = terrain(p.x, p.z);

  // ---- Zone roulable ----
  const lanes: LaneSegment[] = [];
  roads.forEach((r, road) => {
    const n = r.points.length;
    const segs = r.closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const a = r.points[i], b = r.points[(i + 1) % n];
      const ya = r.heights[i], yb = r.heights[(i + 1) % n];
      const lift = r.kind === 'highway' ? Math.max(ya - terrain(a.x, a.z), yb - terrain(b.x, b.z)) : 0;
      lanes.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, hw: r.width / 2, ya, yb, road, follow: lift < 1e-6, ground: lift < 0.25 });
    }
  });
  const areas: DrivableArea[] = [
    ...junctions.map((j) => ({ x: j.x, z: j.z, r: j.r, y: j.y })),
    ...pads.filter((p) => p.kind !== 'island').map((p) => ({ x: p.x, z: p.z, r: p.r, y: p.y })),
  ];
  /** Distance signée au bord de la chaussée (négative sur la route). */
  const edgeDist = (x: number, z: number): number => {
    let best = Infinity;
    for (const l of lanes) {
      const dx = l.bx - l.ax, dz = l.bz - l.az;
      const len2 = dx * dx + dz * dz;
      let t = len2 > 0 ? ((x - l.ax) * dx + (z - l.az) * dz) / len2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = x - (l.ax + dx * t), pz = z - (l.az + dz * t);
      const d = Math.sqrt(px * px + pz * pz) - l.hw;
      if (d < best) best = d;
    }
    for (const a of areas) {
      const d = Math.sqrt(sq(x - a.x) + sq(z - a.z)) - a.r;
      if (d < best) best = d;
    }
    return best;
  };
  /** Direction (unitaire) de la route la plus proche : aligne les immeubles d'arrière-plan. */
  const nearestDir = (x: number, z: number): Pt => {
    let best = Infinity, ux = 1, uz = 0;
    for (const l of lanes) {
      const dx = l.bx - l.ax, dz = l.bz - l.az;
      const len2 = dx * dx + dz * dz;
      let t = len2 > 0 ? ((x - l.ax) * dx + (z - l.az) * dz) / len2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = sq(x - (l.ax + dx * t)) + sq(z - (l.az + dz * t));
      if (d < best && len2 > 0) { best = d; const len = Math.sqrt(len2); ux = dx / len; uz = dz / len; }
    }
    return { x: ux, z: uz };
  };
  const nearJunction = (x: number, z: number, margin: number) =>
    junctions.some((j) => sq(x - j.x) + sq(z - j.z) < sq(j.r + margin));

  // ---- Immeubles ----
  const lots: Lot[] = [];
  const maxDist = 470;
  const corners = (l: Lot): Pt[] => {
    const vx = -l.uz, vz = l.ux;
    const hw = l.w / 2, hd = l.d / 2;
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: l.cx + l.ux * hw * a + vx * hd * b, z: l.cz + l.uz * hw * a + vz * hd * b }));
  };
  const overlaps = (a: Lot, b: Lot): boolean => {
    // Axes séparateurs (rectangles orientés).
    const ca = corners(a), cb = corners(b);
    for (const [ux, uz] of [[a.ux, a.uz], [-a.uz, a.ux], [b.ux, b.uz], [-b.uz, b.ux]]) {
      let amin = Infinity, amax = -Infinity, bmin = Infinity, bmax = -Infinity;
      for (const p of ca) { const v = p.x * ux + p.z * uz; if (v < amin) amin = v; if (v > amax) amax = v; }
      for (const p of cb) { const v = p.x * ux + p.z * uz; if (v < bmin) bmin = v; if (v > bmax) bmax = v; }
      if (amax < bmin + 0.3 || bmax < amin + 0.3) return false;
    }
    return true;
  };
  const cellSize = 40;
  const lotCells = new Map<string, number[]>();
  const tryLot = (l: Lot, minEdge: number): boolean => {
    for (const p of [...corners(l), { x: l.cx, z: l.cz }]) if (edgeDist(p.x, p.z) < minEdge) return false;
    // Ni sur l'aire de glisse, ni sur l'îlot du rond-point.
    for (const p of pads) if (Math.sqrt(sq(l.cx - p.x) + sq(l.cz - p.z)) < p.r + 10 + Math.max(l.w, l.d) / 2) return false;
    const cx = Math.floor(l.cx / cellSize), cz = Math.floor(l.cz / cellSize);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const k of lotCells.get(`${cx + i},${cz + j}`) ?? []) if (overlaps(l, lots[k])) return false;
    }
    lots.push(l);
    const key = `${cx},${cz}`;
    const list = lotCells.get(key);
    if (list) list.push(lots.length - 1); else lotCells.set(key, [lots.length - 1]);
    return true;
  };
  const heightAt = (x: number, z: number, scale: number) => {
    const d = Math.min(1, Math.sqrt(x * x + z * z) / maxDist);
    const base = 14 + (1 - d) * (1 - d) * 62;
    return Math.max(3, Math.round((base * (0.6 + rng() * 0.8) * scale) / 3.6)) * 3.6;
  };
  const styleAt = (x: number, z: number) => {
    const d = Math.sqrt(x * x + z * z) / maxDist;
    return d < 0.35 ? (rng() < 0.65 ? 0 : 2) : Math.floor(rng() * 3);
  };

  // Façades le long des rues, des deux côtés : elles suivent les courbes.
  roads.forEach((r) => {
    if (r.kind === 'roundabout' || r.kind === 'highway') return;
    const hw = r.width / 2;
    const n = r.points.length;
    for (const side of [-1, 1]) {
      let i = 2;
      while (i < n - 2) {
        const w = 14 + Math.floor(rng() * 4) * 4;
        const span = Math.max(1, Math.round(w / STEP));
        const mid = Math.min(n - 1, i + Math.floor(span / 2));
        const p = r.points[mid], t = r.tangents[mid];
        const vx = -t.z, vz = t.x; // normale (côté +1)
        const d = 16 + Math.floor(rng() * 4) * 4;
        const off = hw + SIDEWALK + d / 2;
        const l: Lot = {
          cx: p.x + vx * off * side, cz: p.z + vz * off * side, w: w - 0.6, d, ux: t.x, uz: t.z,
          height: 0, style: 0, front: -side, seed: Math.floor(rng() * 1e9),
        };
        l.height = heightAt(l.cx, l.cz, 1);
        l.style = styleAt(l.cx, l.cz);
        tryLot(l, SIDEWALK - 0.6);
        i += span;
      }
    }
  });
  // Arrière-plan : immeubles plus massifs entre les rues (sans vitrine).
  for (let x = -560; x <= 560; x += 34) {
    for (let z = -470; z <= 470; z += 34) {
      const px = x + jit(6), pz = z + jit(6);
      const e = edgeDist(px, pz);
      if (e < 24 || e > 110) continue;
      const w = 20 + rng() * 12, d = 20 + rng() * 12;
      const u = nearestDir(px, pz);
      tryLot({
        cx: px, cz: pz, w, d, ux: u.x, uz: u.z,
        height: heightAt(px, pz, 1.3), style: styleAt(px, pz), front: 0, seed: Math.floor(rng() * 1e9),
      }, SIDEWALK + 6);
    }
  }

  // ---- Mobilier : lampadaires et arbres le long des rues ----
  const props: Prop[] = [];
  roads.forEach((r) => {
    const hw = r.width / 2;
    const n = r.points.length;
    const every = Math.round(30 / STEP);
    const tree = r.kind === 'boulevard' || r.kind === 'avenue';
    for (const side of [-1, 1]) {
      for (let i = side > 0 ? 4 : 4 + Math.floor(every / 2); i < n - 3; i += every) {
        const p = r.points[i], t = r.tangents[i];
        const vx = -t.z * side, vz = t.x * side; // vers l'extérieur de la route
        // Sur le viaduc, les lampadaires sont fixés sur le parapet.
        const off = r.kind === 'highway' ? hw - 0.3 : hw + 1.0;
        const lx = p.x + vx * off, lz = p.z + vz * off;
        if (nearJunction(lx, lz, 6) || (r.kind !== 'highway' && edgeDist(lx, lz) < 0.6)) continue;
        props.push({ kind: 'lamp', x: lx, z: lz, rot: datan2(-vx, -vz), y: r.kind === 'highway' ? r.heights[i] : terrain(lx, lz) + KERB });
        if (tree) {
          const k = Math.min(n - 1, i + Math.floor(every / 2));
          const q = r.points[k], u = r.tangents[k];
          const tx = q.x - u.z * side * (hw + 2.6), tz = q.z + u.x * side * (hw + 2.6);
          if (!nearJunction(tx, tz, 6) && edgeDist(tx, tz) > 2) props.push({ kind: 'tree', x: tx, z: tz, rot: 0, y: terrain(tx, tz) + KERB });
        }
      }
    }
  });
  // Îlot du rond-point : fontaine et couronne d'arbres.
  const island = pads[1];
  props.push({ kind: 'fountain', x: island.x, z: island.z, rot: 0, y: island.y });
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * PI * 2;
    props.push({ kind: 'tree', x: island.x + dcos(a) * (island.r - 4), z: island.z + dsin(a) * (island.r - 4), rot: a, y: island.y });
  }
  // Belvédère : lampadaires en couronne.
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * PI * 2 + 0.3;
    const lx = belvedere.x + dcos(a) * (belvedere.r + 1), lz = belvedere.z + dsin(a) * (belvedere.r + 1);
    if (edgeDist(lx, lz) < 0.6) continue;
    props.push({ kind: 'lamp', x: lx, z: lz, rot: datan2(belvedere.x - lx, belvedere.z - lz), y: terrain(lx, lz) + KERB });
  }
  // Aire de glisse : petit cercle de plots au centre (on glisse autour).
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * PI * 2;
    props.push({ kind: 'cone', x: drift.x + dcos(a) * 6, z: drift.z + dsin(a) * 6, rot: 0, y: drift.y });
  }
  // Feux tricolores : sur chaque branche d'un carrefour équipé, à droite des voitures qui arrivent.
  junctions.forEach((j) => {
    if (!j.signals) return;
    j.links.forEach((link, li) => {
      const r = roads[link.road];
      const n = r.points.length;
      const hw = r.width / 2;
      const dirs: number[] = [];
      if (r.closed || link.index > 0) dirs.push(-1);
      if (r.closed || link.index < n - 1) dirs.push(1);
      for (const dir of dirs) {
        const k = Math.round((j.r + 3) / STEP);
        const idx = r.closed ? (link.index + dir * k + n * 4) % n : Math.max(0, Math.min(n - 1, link.index + dir * k));
        const p = r.points[idx], t = r.tangents[idx];
        // d : direction qui s'éloigne du carrefour ; les voitures arrivent en sens -d.
        const dx = t.x * dir, dz = t.z * dir;
        // Droite d'un conducteur roulant vers (-dx, -dz) : (dz, -dx).
        const rx = dz, rz = -dx;
        const gx = p.x + rx * (hw + 1.3), gz = p.z + rz * (hw + 1.3);
        props.push({ kind: 'signal', x: gx, z: gz, rot: datan2(dx, dz), y: terrain(gx, gz) + KERB, group: li % 2 });
      }
    });
  });

  // ---- Graphe routier : chaque route est coupée à ses carrefours ----
  const edges: RoadEdge[] = [];
  roads.forEach((r, ri) => {
    const cuts: { index: number; junction: number }[] = [];
    junctions.forEach((j, ji) => j.links.forEach((l) => { if (l.road === ri) cuts.push({ index: l.index, junction: ji }); }));
    cuts.sort((a, b) => a.index - b.index);
    if (cuts.length < 2 && !r.closed) return;
    const m = cuts.length;
    const count = r.closed ? m : m - 1;
    for (let k = 0; k < count; k++) {
      const a = cuts[k], b = cuts[(k + 1) % m];
      edges.push({ road: ri, from: a.index, to: b.index, a: a.junction, b: b.junction });
    }
  });

  const obstacles: Circle[] = props.filter((p) => p.kind === 'cone').map((p) => ({ x: p.x, z: p.z, r: 0.32 }));
  const grid = CollisionGrid.build(lanes, areas, obstacles);

  // Départ : Grande Avenue Sud, voie de droite, en direction du rond-point.
  const sr = roads[south.road];
  const si = Math.floor(sr.points.length * 0.8);
  const sp = sr.points[si], st = sr.tangents[si];
  const hx = -st.x, hz = -st.z; // sens de marche (vers le début de la route)
  const lane = sr.width * 0.22;
  // Droite du conducteur roulant vers (hx, hz) : (-hz, hx).
  const spawn = { x: sp.x - hz * lane, z: sp.z + hx * lane, heading: datan2(hx, hz), y: sr.heights[si] };

  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const r of roads) for (const p of r.points) {
    if (p.x < x0) x0 = p.x;
    if (p.x > x1) x1 = p.x;
    if (p.z < z0) z0 = p.z;
    if (p.z > z1) z1 = p.z;
  }

  return {
    seed, roads, junctions, pads, lots, props, edges,
    collision: { lanes, areas, obstacles, grid, terrain },
    terrain, bumps,
    spawn, bounds: { x0, x1, z0, z1 },
  };
}

/** Altitude de la chaussée d'une route en (x, z), près de son point d'indice i. */
export function roadY(city: CityLayout, road: number, i: number, x: number, z: number): number {
  const r = city.roads[road];
  return r.kind === 'highway' ? r.heights[i] : city.terrain(x, z);
}

/**
 * Distance signée au bord de la zone roulable au niveau du sol (négative sur la
 * chaussée), limitée à `max`. C'est exactement la zone qui retient les voitures.
 */
export function groundDist(world: WorldCollision, x: number, z: number, max: number, skipRoad = -1): number {
  let best = max;
  world.grid.forEachNear(x, z, max,
    (l) => {
      if (!l.ground || l.road === skipRoad) return;
      const dx = l.bx - l.ax, dz = l.bz - l.az;
      const len2 = dx * dx + dz * dz;
      let t = len2 > 0 ? ((x - l.ax) * dx + (z - l.az) * dz) / len2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = Math.sqrt(sq(x - (l.ax + dx * t)) + sq(z - (l.az + dz * t))) - l.hw;
      if (d < best) best = d;
    },
    (c) => {
      const d = Math.sqrt(sq(x - c.x) + sq(z - c.z)) - c.r;
      if (d < best) best = d;
    },
    () => {},
  );
  return best;
}

/** Point de route le plus proche, en tenant compte de l'altitude (viaduc / rue dessous). */
export function nearestRoadPoint(city: CityLayout, x: number, z: number, y: number): { road: number; index: number } {
  let best = Infinity, road = 0, index = 0;
  city.roads.forEach((r, ri) => {
    r.points.forEach((p, i) => {
      const d = sq(p.x - x) + sq(p.z - z) + sq((r.heights[i] - y) * 4);
      if (d < best) { best = d; road = ri; index = i; }
    });
  });
  return { road, index };
}
