// Sol du quartier d'un seul tenant : chaussées, trottoirs et bordures.
//
// - Toutes les chaussées au niveau du sol épousent le terrain : rubans, carrefours
//   et aires sont une seule et même surface, sans marche entre eux.
// - Le trottoir est découpé suivant le contour exact de la zone roulable (celle
//   qui retient les voitures), et la bordure est posée sur ce contour : ni trou,
//   ni bordure en travers d'une route, quel que soit le dessin des carrefours.
// - Le bitume déborde sous le trottoir, et un fond passe sous l'ensemble.

import * as THREE from 'three';
import { KERB, groundDist, type CityLayout, type Road } from '../sim/city';

/** Débord du bitume sous le trottoir (m). */
const SPILL = 1.2;
const CURB_W = 0.3;

type V3 = [number, number, number];

/** Décalages transversaux des colonnes de sommets d'une route (environ tous les 2,5 m). */
function columns(r: Road): number[] {
  const hw = r.width / 2;
  const n = Math.ceil(r.width / 2.5);
  const cols = Array.from({ length: n + 1 }, (_, k) => -hw + (r.width * k) / n);
  return r.kind === 'highway' ? cols : [-hw - SPILL, ...cols, hw + SPILL];
}

/** Altitude du bitume affiché au point i d'une route, à `off` mètres de l'axe. */
export function roadSurfaceY(city: CityLayout, r: Road, i: number, off: number): number {
  if (r.kind === 'highway') return r.heights[i];
  const hw = r.width / 2, n = Math.ceil(r.width / 2.5), step = r.width / n;
  const p = r.points[i], t = r.tangents[i];
  const at = (o: number) => city.terrain(p.x - t.z * o, p.z + t.x * o);
  const k = Math.max(0, Math.min(n - 1, Math.floor((off + hw) / step)));
  const o0 = -hw + k * step;
  const f = (off - o0) / step;
  return at(o0) * (1 - f) + at(o0 + step) * f;
}

export interface Asphalt {
  geometry: THREE.BufferGeometry;
  /** Parties planes au niveau 0, dans le plan (x, -z) : support des reflets. */
  flat: number[];
  /** Force du reflet par sommet : s'efface à l'approche d'une pente. */
  fade: number[];
}

export function buildAsphalt(city: CityLayout, tile: number): Asphalt {
  const pos: number[] = [], uv: number[] = [], flat: number[] = [], fade: number[] = [];
  const level = (x: number, z: number): number => {
    let m = 0;
    for (const [dx, dz] of [[14, 0], [-14, 0], [0, 14], [0, -14], [7, 7], [-7, 7], [7, -7], [-7, -7]]) m = Math.max(m, Math.abs(city.terrain(x + dx, z + dz)));
    return Math.max(0, 1 - m / 0.25);
  };
  const tri = (a: V3, b: V3, c: V3) => {
    // Face vers le haut.
    const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    const pts = up >= 0 ? [a, b, c] : [a, c, b];
    for (const p of pts) { pos.push(...p); uv.push(p[0] / tile, p[2] / tile); }
    if (pts.every((p) => Math.abs(p[1]) < 0.01)) for (const p of pts) { flat.push(p[0], -p[2], 0); fade.push(level(p[0], p[2])); }
  };
  const quad = (a: V3, b: V3, c: V3, d: V3) => { tri(a, b, c); tri(a, c, d); };

  for (const r of city.roads) {
    const n = r.points.length;
    const cols = columns(r);
    const row = (i: number): V3[] => {
      const p = r.points[i], t = r.tangents[i];
      return cols.map((o) => {
        const x = p.x - t.z * o, z = p.z + t.x * o;
        return [x, r.kind === 'highway' ? r.heights[i] : city.terrain(x, z), z];
      });
    };
    let prev = row(0);
    for (let k = 1; k < (r.closed ? n + 1 : n); k++) {
      const cur = row(k % n);
      for (let c = 0; c < cols.length - 1; c++) quad(prev[c], cur[c], cur[c + 1], prev[c + 1]);
      prev = cur;
    }
  }
  const discs = [...city.junctions, ...city.pads.filter((p) => p.kind !== 'island')];
  for (const d of discs) {
    const R = d.r + SPILL, rings = Math.ceil(R / 2.5), segs = 48;
    const at = (ring: number, s: number): V3 => {
      const a = (s / segs) * Math.PI * 2, rr = (R * ring) / rings;
      const x = d.x + Math.cos(a) * rr, z = d.z + Math.sin(a) * rr;
      return [x, city.terrain(x, z), z];
    };
    for (let s = 0; s < segs; s++) {
      tri(at(0, 0), at(1, s), at(1, s + 1));
      for (let k = 1; k < rings; k++) quad(at(k, s), at(k + 1, s), at(k + 1, s + 1), at(k, s + 1));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const nrm = new Float32Array(pos.length);
  for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  return { geometry: g, flat, fade };
}

/** Trottoirs et terrain (tout ce qui n'est pas chaussée), et bordures sur le contour. */
export function buildSidewalks(city: CityLayout, size: number): { land: THREE.BufferGeometry; curbs: THREE.BufferGeometry } {
  const ROOT = 16, MIN = 2, MAXD = 13;
  const { terrain, collision } = city;
  const pos: number[] = [], uv: number[] = [];
  const curb: number[] = [];
  const cache = new Map<number, number>();
  const half = size / 2;
  const dist = (x: number, z: number): number => {
    // Coordonnées multiples de 1 m : clé entière.
    const key = Math.round(x + half) * 4096 + Math.round(z + half);
    let d = cache.get(key);
    if (d === undefined) cache.set(key, (d = groundDist(collision, x, z, MAXD)));
    return d;
  };
  type P = { x: number; z: number; d: number };
  const emit = (poly: P[]) => {
    for (let k = 1; k < poly.length - 1; k++) {
      for (const p of [poly[0], poly[k], poly[k + 1]]) {
        pos.push(p.x, terrain(p.x, p.z) + KERB, p.z);
        uv.push(p.x / 3, p.z / 3);
      }
    }
  };
  /** Normale du contour, vers le trottoir. */
  const outward = (p: P): [number, number] => {
    const e = 0.15;
    const gx = groundDist(collision, p.x + e, p.z, 3) - groundDist(collision, p.x - e, p.z, 3);
    const gz = groundDist(collision, p.x, p.z + e, 3) - groundDist(collision, p.x, p.z - e, 3);
    const l = Math.hypot(gx, gz) || 1;
    return [gx / l, gz / l];
  };
  const addCurb = (a: P, b: P) => {
    if (Math.hypot(a.x - b.x, a.z - b.z) < 1e-4) return;
    const na = outward(a), nb = outward(b);
    const v = (p: P, n: [number, number], off: number, h: number): V3 =>
      [p.x + n[0] * off, terrain(p.x, p.z) + h, p.z + n[1] * off];
    const quad = (p: V3, q: V3, r: V3, s: V3) => curb.push(...p, ...q, ...r, ...p, ...r, ...s);
    const T = KERB + 0.02;
    quad(v(a, na, 0, -0.35), v(b, nb, 0, -0.35), v(b, nb, 0, T), v(a, na, 0, T));
    quad(v(a, na, 0, T), v(b, nb, 0, T), v(b, nb, CURB_W, T), v(a, na, CURB_W, T));
    quad(v(a, na, CURB_W, T), v(b, nb, CURB_W, T), v(b, nb, CURB_W, 0), v(a, na, CURB_W, 0));
  };
  /** Garde la partie d >= 0 du triangle ; la coupe donne un tronçon de bordure. */
  const clip = (t: P[]) => {
    const out: P[] = [], cut: P[] = [];
    for (let i = 0; i < 3; i++) {
      const a = t[i], b = t[(i + 1) % 3];
      if (a.d >= 0) out.push(a);
      if ((a.d >= 0) !== (b.d >= 0)) {
        const f = a.d / (a.d - b.d);
        const p = { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, d: 0 };
        out.push(p);
        cut.push(p);
      }
    }
    if (out.length > 2) emit(out);
    if (cut.length === 2) addCurb(cut[0], cut[1]);
  };
  const nearBump = (x: number, z: number, s: number) =>
    city.bumps.some((b) => Math.hypot(b.x - x, b.z - z) < b.r + s);
  const visit = (x: number, z: number, s: number) => {
    const cx = x + s / 2, cz = z + s / 2;
    const c = dist(cx, cz);
    const reach = s * 0.7072;
    if (c < -reach) return; // entièrement sur la chaussée
    const corner = (dx: number, dz: number): P => ({ x: x + dx, z: z + dz, d: s === MIN ? dist(x + dx, z + dz) : 1 });
    // Ordre (x, z) -> (x, z + s) -> ... : faces vers le haut.
    if (c > reach) {
      // Relief : on affine tant que la case plate s'écarte du terrain.
      const mean = (terrain(x, z) + terrain(x + s, z) + terrain(x, z + s) + terrain(x + s, z + s)) / 4;
      const relief = s > 4 && Math.abs(mean - terrain(cx, cz)) > 0.03;
      if (s === MIN || (!relief && !nearBump(cx, cz, s))) {
        emit([corner(0, 0), corner(0, s), corner(s, s), corner(s, 0)]);
        return;
      }
    } else if (s === MIN) {
      const p = [corner(0, 0), corner(0, s), corner(s, s), corner(s, 0)];
      clip([p[0], p[1], p[2]]);
      clip([p[0], p[2], p[3]]);
      return;
    }
    const h = s / 2;
    visit(x, z, h); visit(x + h, z, h); visit(x, z + h, h); visit(x + h, z + h, h);
  };
  for (let x = -half; x < half; x += ROOT) for (let z = -half; z < half; z += ROOT) visit(x, z, ROOT);

  const land = new THREE.BufferGeometry();
  land.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  land.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  // Normales du terrain (lisses d'une case à l'autre).
  const nrm: number[] = [];
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], z = pos[i + 2];
    const gx = (terrain(x + 1, z) - terrain(x - 1, z)) / 2, gz = (terrain(x, z + 1) - terrain(x, z - 1)) / 2;
    const l = Math.sqrt(gx * gx + gz * gz + 1);
    nrm.push(-gx / l, 1 / l, -gz / l);
  }
  land.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  const curbs = new THREE.BufferGeometry();
  curbs.setAttribute('position', new THREE.Float32BufferAttribute(curb, 3));
  curbs.computeVertexNormals();
  return { land, curbs };
}

/** Fond sous l'ensemble : aucune fissure ne peut laisser voir le vide. */
export function buildBacking(city: CityLayout, size: number): THREE.BufferGeometry {
  const n = Math.round(size / 10);
  const g = new THREE.PlaneGeometry(size, size, n, n);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, city.terrain(x, z) - 1);
    uv.setXY(i, x / 3, z / 3);
  }
  return g;
}

/** Halos des lampadaires, drapés sur la chaussée et le trottoir (ou sur le viaduc). */
export function buildLampPools(city: CityLayout, size: number): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [];
  const N = 6;
  const decks = city.collision.lanes.filter((l) => city.roads[l.road].kind === 'highway');
  /** Au-dessus du trottoir et des bordures : le halo n'est jamais coupé par le relief. */
  const LIFT = KERB + 0.05;
  for (const p of city.props) {
    if (p.kind !== 'lamp') continue;
    const cx = p.x + Math.sin(p.rot) * 2.6, cz = p.z + Math.cos(p.rot) * 2.6;
    const deck = Math.abs(p.y - city.terrain(p.x, p.z) - KERB) > 1e-6
      ? decks.filter((l) => Math.hypot((l.ax + l.bx) / 2 - cx, (l.az + l.bz) / 2 - cz) < size * 1.5) : null;
    const drape = (x: number, z: number): V3 => {
      if (!deck) return [x, city.terrain(x, z) + LIFT, z];
      // Viaduc : ramené au bord du tablier s'il en déborde.
      let best = Infinity, out: V3 = [x, p.y, z];
      for (const l of deck) {
        const dx = l.bx - l.ax, dz = l.bz - l.az;
        const t = Math.max(0, Math.min(1, ((x - l.ax) * dx + (z - l.az) * dz) / (dx * dx + dz * dz)));
        const px = l.ax + dx * t, pz = l.az + dz * t;
        const d = Math.hypot(x - px, z - pz);
        if (d >= best) continue;
        best = d;
        const k = d > l.hw ? l.hw / d : 1;
        out = [px + (x - px) * k, l.ya + (l.yb - l.ya) * t + 0.03, pz + (z - pz) * k];
      }
      return out;
    };
    const grid: V3[][] = [];
    for (let i = 0; i <= N; i++) {
      grid.push([]);
      for (let j = 0; j <= N; j++) grid[i].push(drape(cx + (i / N - 0.5) * size, cz + (j / N - 0.5) * size));
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      for (const [a, b] of [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]]) {
        const v = grid[a][b];
        pos.push(...v);
        uv.push((v[0] - cx) / size + 0.5, (v[2] - cz) / size + 0.5);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
