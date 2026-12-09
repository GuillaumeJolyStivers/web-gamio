import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Rng } from '../core/rng';
import type { Zipline } from './levelgen';
import type { ZoneDef } from '../data/zones';
import { goreKit } from './gore';
import { buildEnemyModel, type EnemyModel } from '../game/enemyModels';
import { PORTAL_ORDER, PORTAL_REF } from './space';
import type { WindowFace } from './decor';

// Extérieur de Kessler-9, vu depuis les tyroliennes : la station reste une station.
// Modules d'habitat cylindriques reliés par des couloirs vitrés (où l'on aperçoit des
// cadavres, du sang et quelques ennemis qui errent), ailes de panneaux solaires, radiateurs,
// antennes, et les ponts inférieurs en gradins. Rien de massif ne croise un câble.

type Track = <T extends { dispose(): void }>(o: T) => T;

export interface Exterior {
  group: THREE.Group;
  enemies: EnemyModel[];
  /** Couloirs vitrés (repères pour les tests). */
  corridors: { ax: number; az: number; bx: number; bz: number; y: number }[];
  /** Modules d'habitat (repères pour les tests). */
  modules: { x: number; z: number; y: number; r: number; len: number; ry: number; over: boolean }[];
  /** Animation légère (rondes des ennemis, néons qui grésillent). */
  update(t: number): void;
  /**
   * Vue par les vitres (true) : rendu limité aux pixels des baies vitrées (stencil), avec la
   * coque du pont courant ; dehors, sur une tyrolienne (false) : rendu normal.
   */
  setPortal(on: boolean): void;
}

// Éclairage précalculé : l'extérieur ignore les lumières de l'intérieur (et le brouillard).
const SUN = new THREE.Vector3(60, 45, -50).normalize();
function bake(geo: THREE.BufferGeometry, base: THREE.ColorRepresentation, amb = 0.26) {
  const c = new THREE.Color(base);
  const n = geo.attributes.normal as THREE.BufferAttribute;
  const out = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) {
    const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
    const sun = Math.max(0, nx * SUN.x + ny * SUN.y + nz * SUN.z);
    // reflet orangé de Thessa-IV par en dessous
    const planet = Math.max(0, -ny) * 0.22;
    const k = amb + 1.05 * sun;
    out[i * 3] = c.r * k + planet * 0.9;
    out[i * 3 + 1] = c.g * k + planet * 0.42;
    out[i * 3 + 2] = c.b * k + planet * 0.2;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(out, 3));
}

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();
const tmpE = new THREE.Euler();

/** Boîte dont les UV suivent les dimensions (motif de 32 m × 10 m). */
function sizedBox(w: number, h: number, d: number) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++)
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, (uv.getX(i) * dims[f][0]) / 32, (uv.getY(i) * dims[f][1]) / 10);
    }
  return geo;
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * `solid(i, j)` : la case appartient-elle au pont courant (sol, caisse…) ? Sert à tailler la coque
 * vue par les vitres à la forme réelle de l'étage.
 */
export function buildExterior(W: number, H: number, roofY: number, rng: Rng, track: Track, lines: Zipline[], zone: ZoneDef, hullMat: THREE.Material, solid: (i: number, j: number) => boolean, cell: number, windows: WindowFace[] = []): Exterior {
  const group = new THREE.Group();
  const M = 12;
  const segDist = (x: number, z: number) => {
    let best = Infinity;
    for (const l of lines) {
      const vx = l.b.x - l.a.x;
      const vz = l.b.z - l.a.z;
      const t = Math.max(0, Math.min(1, ((x - l.a.x) * vx + (z - l.a.z) * vz) / (vx * vx + vz * vz || 1)));
      best = Math.min(best, Math.hypot(x - l.a.x - vx * t, z - l.a.z - vz * t));
    }
    return best;
  };
  // un segment au sol (x0,z0)→(x1,z1) reste-t-il loin des câbles ?
  const clear = (x0: number, z0: number, x1: number, z1: number, r: number) => {
    for (let k = 0; k <= 8; k++) if (segDist(x0 + ((x1 - x0) * k) / 8, z0 + ((z1 - z0) * k) / 8) < r) return false;
    return true;
  };

  // --- matériaux (éclairage précalculé dans les couleurs de sommets)
  const lit = (map?: THREE.Texture | null) => track(new THREE.MeshBasicMaterial({ map: map ?? null, vertexColors: true, fog: false }));
  const metal = lit();
  const white = lit();
  const hullLit = lit((hullMat as THREE.MeshStandardMaterial).map);
  const solarTex = track(canvasTex(64, 64, g => {
    g.fillStyle = '#0d1a4a';
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#1d3a8a';
    for (let y = 1; y < 64; y += 8) for (let x = 1; x < 64; x += 8) g.fillRect(x, y, 6, 6);
    g.fillStyle = '#9aa6b8';
    g.fillRect(0, 31, 64, 2);
    g.fillRect(31, 0, 2, 64);
  }));
  const solar = lit(solarTex);
  const glass = track(new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const strip = track(new THREE.MeshBasicMaterial({ color: 0xbfe6ff, fog: false }));
  const stripRed = track(new THREE.MeshBasicMaterial({ color: 0xff3344, fog: false }));
  const port = track(new THREE.MeshBasicMaterial({ color: 0xffd9a0, fog: false }));
  const floorMat = lit();
  const hullGeos: THREE.BufferGeometry[] = [];
  const metalGeos: THREE.BufferGeometry[] = [];
  const whiteGeos: THREE.BufferGeometry[] = [];
  const solarGeos: THREE.BufferGeometry[] = [];
  const portGeos: THREE.BufferGeometry[] = [];
  const glassGeos: THREE.BufferGeometry[] = [];
  const floorGeos: THREE.BufferGeometry[] = [];
  const stripGeos: THREE.BufferGeometry[] = [];
  const redGeos: THREE.BufferGeometry[] = [];
  const put = (list: THREE.BufferGeometry[], g: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) => {
    if (rz) g.rotateZ(rz);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    list.push(g.index ? g.toNonIndexed() : g);
  };

  // --- ancrages : rien ne flotte. Chaque élément extérieur est relié à la coque de l'étage courant
  // (cases construites), à un module ou à une poutre.
  const nw = Math.round(W / cell);
  const nh = Math.round(H / cell);
  const solidCells: { i: number; j: number }[] = [];
  for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) if (solid(i, j)) solidCells.push({ i, j });
  /** Le point (x, z) est-il au-dessus d'une case construite (toit ou plancher présents) ? */
  const onDeck = (x: number, z: number) => solid(Math.floor(x / cell), Math.floor(z / cell));
  /** Point de la façade de l'étage le plus proche de (x, z). */
  const nearestFacade = (x: number, z: number) => {
    let bx = x;
    let bz = z;
    let bd = Infinity;
    for (const c of solidCells) {
      const px = Math.max(c.i * cell, Math.min(x, (c.i + 1) * cell));
      const pz = Math.max(c.j * cell, Math.min(z, (c.j + 1) * cell));
      const d = Math.hypot(x - px, z - pz);
      if (d < bd) {
        bd = d;
        bx = px;
        bz = pz;
      }
    }
    return { x: bx, z: bz, d: bd };
  };
  const randomDeckPoint = () => {
    const c = solidCells[rng.int(0, solidCells.length - 1)];
    return { x: (c.i + rng.range(0.2, 0.8)) * cell, z: (c.j + rng.range(0.2, 0.8)) * cell };
  };
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  const Z = new THREE.Vector3(0, 0, 1);
  /** Barre droite entre deux points. */
  const bar = (list: THREE.BufferGeometry[], ax: number, ay: number, az: number, bx: number, by: number, bz: number, t: number) => {
    tmpA.set(ax, ay, az);
    tmpB.set(bx, by, bz);
    const len = tmpA.distanceTo(tmpB);
    if (len < 0.05) return;
    const g = new THREE.BoxGeometry(t, t, len);
    g.applyQuaternion(tmpQ.setFromUnitVectors(Z, tmpB.sub(tmpA).normalize()));
    g.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    list.push(g.toNonIndexed());
    g.dispose();
  };
  /** Poutre en treillis horizontale ou oblique : deux longerons et des montants tous les 3 m. */
  const truss = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => {
    const len = Math.hypot(bx - ax, by - ay, bz - az);
    if (len < 0.5) return;
    bar(metalGeos, ax, ay, az, bx, by, bz, 0.45);
    bar(metalGeos, ax, ay + 1.3, az, bx, by + 1.3, bz, 0.35);
    for (let s = 0; s <= len; s += 3) {
      const k = s / len;
      const x = ax + (bx - ax) * k;
      const y = ay + (by - ay) * k;
      const z = az + (bz - az) * k;
      bar(metalGeos, x, y, z, x, y + 1.3, z, 0.18);
    }
  };

  // --- ponts inférieurs : gradins de coque (les étages déjà quittés ou à venir)
  for (let tier = 0; tier < 3; tier++) {
    const step = 10 + tier * 16;
    const top = roofY - 5 - tier * 12;
    const h = 18 + tier * 14;
    const x0 = -M - step;
    const x1 = W + M + step;
    const z0 = -M - step;
    const z1 = H + M + step;
    const d = 8 + tier * 6;
    put(hullGeos, sizedBox(x1 - x0, h, d), (x0 + x1) / 2, top - h / 2, z0 + d / 2 - 2);
    put(hullGeos, sizedBox(x1 - x0, h, d), (x0 + x1) / 2, top - h / 2, z1 - d / 2 + 2);
    put(hullGeos, sizedBox(d, h, z1 - z0 - d * 2), x0 + d / 2 - 2, top - h / 2, (z0 + z1) / 2);
    put(hullGeos, sizedBox(d, h, z1 - z0 - d * 2), x1 - d / 2 + 2, top - h / 2, (z0 + z1) / 2);
    // hublots épars sur la tranche de chaque pont
    for (let k = 0; k < 14; k++) {
      const side = rng.int(0, 3);
      const t = rng.range(0.1, 0.9);
      const px = side < 2 ? x0 + (x1 - x0) * t : side === 2 ? x0 - 2.05 : x1 + 2.05;
      const pz = side < 2 ? (side === 0 ? z0 - 2.05 : z1 + 2.05) : z0 + (z1 - z0) * t;
      if (side < 2) put(portGeos, new THREE.BoxGeometry(rng.range(3, 8), 0.5, 0.1), px, top - 2.5, pz);
      else put(portGeos, new THREE.BoxGeometry(0.1, 0.5, rng.range(3, 8)), px, top - 2.5, pz);
    }
  }

  // poutres porteuses entre le premier gradin et le pont courant (à hauteur du plancher)
  {
    const inner = -M - 10 + 8 - 2; // face intérieure du premier gradin (côté ouest / nord)
    const sides: [number, number, number, number][] = [];
    for (const t of [0.25, 0.5, 0.75]) {
      sides.push([inner, H * t, 1, 0], [W - inner, H * t, -1, 0], [W * t, inner, 0, 1], [W * t, H - inner, 0, -1]);
    }
    for (const [sx, sz, dx, dz] of sides) {
      // première case construite en partant du bord, sur la ligne de la poutre
      let hit: { x: number; z: number } | null = null;
      for (let d = 0; d < Math.max(W, H) + 40 && !hit; d += 1) {
        const x = sx + dx * d;
        const z = sz + dz * d;
        if (x >= 0 && z >= 0 && x < W && z < H && onDeck(x, z)) hit = { x, z };
      }
      if (!hit || !clear(sx, sz, hit.x, hit.z, 3)) continue;
      truss(sx, -2.4, sz, hit.x, -2.4, hit.z);
    }
  }

  // --- modules d'habitat : cylindres couchés autour du pont courant
  const modules: { x: number; z: number; y: number; r: number; len: number; ry: number; over: boolean; ends: number[] }[] = [];
  const nMod = 9 + rng.int(0, 4);
  for (let k = 0, tries = 0; k < nMod && tries < nMod * 10; tries++) {
    // une partie autour du pont, le reste au-dessus, surélevé sur pylônes (on passe dessous)
    const over = k % 3 !== 0;
    const a = rng.range(0, Math.PI * 2);
    const R = Math.max(W, H) * 0.5 + M + rng.range(6, 26);
    // au-dessus du pont : toujours au-dessus d'une case construite (le pylône a où se poser)
    const dp = over ? randomDeckPoint() : null;
    const x = dp ? dp.x : W / 2 + Math.cos(a) * R;
    const z = dp ? dp.z : H / 2 + Math.sin(a) * R;
    if (over && modules.some(m => Math.hypot(m.x - x, m.z - z) < 24)) continue;
    const r = rng.range(4, 7);
    const len = rng.range(22, 44);
    const y = over ? roofY + 9 + r + rng.range(0, 12) : roofY + rng.range(-4, 14);
    const ry = over ? rng.range(0, Math.PI) : a + Math.PI / 2 + rng.range(-0.3, 0.3);
    // attache, décidée avant de construire : pylône(s) sur le toit, ou poutre vers la façade
    let pylons: { x: number; z: number }[] = [];
    let arm: { x: number; z: number; ya: number; fx: number; fz: number } | null = null;
    if (over) {
      for (const s of [0, -len * 0.35, len * 0.35]) {
        const px = x + Math.cos(ry) * s;
        const pz = z - Math.sin(ry) * s;
        if (onDeck(px, pz) && segDist(px, pz) > 4) pylons.push({ x: px, z: pz });
      }
      if (!pylons.length) continue;
      if (pylons.length > 1 && pylons[0].x === x && pylons[0].z === z) pylons = [pylons[0]];
    } else {
      // la poutre part du bout du module le plus proche de la station
      const ends = [-1, 1].map(e => ({ x: x + Math.cos(ry) * (len / 2 - 2) * e, z: z - Math.sin(ry) * (len / 2 - 2) * e }));
      ends.sort((p, q) => nearestFacade(p.x, p.z).d - nearestFacade(q.x, q.z).d);
      for (const e of ends) {
        const f = nearestFacade(e.x, e.z);
        // un bout déjà au-dessus du pont chevaucherait la station : on cherche ailleurs
        if (f.d < 2 || f.d > 70 || !clear(e.x, e.z, f.x, f.z, 3)) continue;
        arm = { x: e.x, z: e.z, ya: Math.max(0.6, Math.min(roofY - 1.8, y)), fx: f.x, fz: f.z };
        break;
      }
      if (!arm) continue;
    }
    k++;
    modules.push({ x, z, y, r, len, ry, over, ends: [-1, 1] });
    const body = new THREE.CylinderGeometry(r, r, len, 16, 1, false);
    put(hullGeos, body, x, y, z, ry, 0, Math.PI / 2);
    // anneaux de structure, sas d'extrémité, hublots
    for (let s = -len / 2 + 3; s < len / 2; s += 6) {
      put(metalGeos, new THREE.TorusGeometry(r + 0.15, 0.25, 4, 16), x + Math.cos(ry) * s, y, z - Math.sin(ry) * s, ry + Math.PI / 2);
      for (const side of [-1, 1])
        if (rng.chance(0.5)) {
          const ox = Math.cos(ry) * (s + 1.5) + Math.sin(ry) * (r + 0.05) * side;
          const oz = -Math.sin(ry) * (s + 1.5) + Math.cos(ry) * (r + 0.05) * side;
          put(portGeos, new THREE.BoxGeometry(1.2, 0.7, 0.1), x + ox, y + 0.6, z + oz, ry);
        }
    }
    for (const e of [-1, 1]) put(metalGeos, new THREE.CylinderGeometry(r * 0.6, r * 0.8, 1.6, 12), x + Math.cos(ry) * (len / 2 + 0.8) * e, y, z - Math.sin(ry) * (len / 2 + 0.8) * e, ry, 0, Math.PI / 2);
    // radiateurs blancs en éventail
    if (rng.chance(0.7)) {
      const n = 4 + rng.int(0, 4);
      for (let f = 0; f < n; f++) {
        const s = -len / 3 + (f / n) * (len / 1.5);
        put(whiteGeos, new THREE.BoxGeometry(2.6, 0.12, 9), x + Math.cos(ry) * s, y + r + 4.5, z - Math.sin(ry) * s, ry, Math.PI / 2);
      }
    }
    // pylônes posés sur le toit (jamais à travers un câble)
    for (const pl of pylons) put(metalGeos, new THREE.BoxGeometry(1.6, y - roofY, 1.6), pl.x, (y + roofY) / 2, pl.z);
    // module autour du pont : jambe verticale jusqu'à la hauteur de la poutre, puis treillis vers la façade
    if (arm) {
      if (Math.abs(y - arm.ya) > 0.5) put(metalGeos, new THREE.BoxGeometry(1.4, Math.abs(y - arm.ya) + 1.3, 1.4), arm.x, (y + arm.ya + 1.3) / 2, arm.z);
      truss(arm.x, arm.ya, arm.z, arm.fx, arm.ya, arm.fz);
      // platine de fixation sur la façade
      put(metalGeos, new THREE.BoxGeometry(2.2, 2.4, 2.2), arm.fx, arm.ya + 0.65, arm.fz);
    }
  }

  // --- couloirs vitrés : entre modules voisins, et quelques-uns posés sur la coque
  const corridors: { ax: number; az: number; bx: number; bz: number; y: number }[] = [];
  // chaque module est relié à son plus proche voisin
  const linked = new Set<string>();
  for (let k = 0; k < modules.length; k++) {
    const a = modules[k];
    let best = -1;
    let bd = 70;
    for (let j = 0; j < modules.length; j++) {
      if (j === k) continue;
      const d = Math.hypot(modules[j].x - a.x, modules[j].z - a.z);
      if (d < bd) {
        bd = d;
        best = j;
      }
    }
    if (best < 0) continue;
    const key = k < best ? `${k}-${best}` : `${best}-${k}`;
    if (linked.has(key)) continue;
    linked.add(key);
    const b = modules[best];
    const y = Math.max(a.y, b.y) - Math.min(a.r, b.r) * 0.3;
    // assez haut pour passer au-dessus des câbles, sinon il doit les éviter
    if (y - 1.6 < roofY + 7 && !clear(a.x, a.z, b.x, b.z, 5)) continue;
    corridors.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, y });
    // modules à des hauteurs différentes : gaine verticale du module bas jusqu'au couloir
    const low = a.y < b.y ? a : b;
    if (y - low.y > low.r * 0.6) {
      put(hullGeos, sizedBox(3.6, y + 1.8 - low.y, 3.6), low.x, (y + 1.8 + low.y) / 2, low.z);
      for (let yy = low.y + low.r; yy < y; yy += 3) put(stripGeos, new THREE.BoxGeometry(3.7, 0.08, 0.3), low.x, yy, low.z);
    }
  }
  for (let k = 0, tries = 0; k < 3 && tries < 40; tries++) {
    const len = rng.range(16, 30);
    const ang = rng.chance(0.5) ? 0 : Math.PI / 2;
    const x = rng.range(0, W);
    const z = rng.range(0, H);
    const bx = x + Math.cos(ang) * len;
    const bz = z + Math.sin(ang) * len;
    if (!clear(x, z, bx, bz, 7)) continue;
    // posé sur le toit : chaque mètre du couloir doit être au-dessus d'une case construite
    let onRoof = true;
    for (let s = 0; s <= len && onRoof; s += 1.5) onRoof = onDeck(x + Math.cos(ang) * s, z + Math.sin(ang) * s);
    if (!onRoof) continue;
    corridors.push({ ax: x, az: z, bx, bz, y: roofY + 1.9 });
    k++;
  }
  const kit = goreKit(rng, zone.style, track);
  const corpses: { x: number; y: number; z: number; r: number }[] = [];
  const splats: { x: number; y: number; z: number; r: number; s: number }[] = [];
  const enemySpots: { x: number; y: number; z: number; ry: number; t: number; ax: number; az: number; bx: number; bz: number }[] = [];
  for (const c of corridors) {
    const dx = c.bx - c.ax;
    const dz = c.bz - c.az;
    const len = Math.hypot(dx, dz);
    if (len < 4) continue;
    const ry = Math.atan2(dx, dz);
    const mx = (c.ax + c.bx) / 2;
    const mz = (c.az + c.bz) / 2;
    put(floorGeos, new THREE.BoxGeometry(3.4, 0.3, len), mx, c.y - 1.6, mz, ry);
    put(glassGeos, new THREE.BoxGeometry(3.4, 3.2, len), mx, c.y, mz, ry);
    // nervures et éclairage (certains néons sont morts, d'autres en alerte)
    for (let s = -len / 2; s <= len / 2; s += 3) {
      const px = mx + Math.sin(ry) * s;
      const pz = mz + Math.cos(ry) * s;
      put(metalGeos, new THREE.BoxGeometry(3.6, 0.2, 0.2), px, c.y + 1.65, pz, ry);
      put(metalGeos, new THREE.BoxGeometry(0.2, 3.4, 0.2), px + Math.cos(ry) * 1.75, c.y, pz - Math.sin(ry) * 1.75, ry);
      put(metalGeos, new THREE.BoxGeometry(0.2, 3.4, 0.2), px - Math.cos(ry) * 1.75, c.y, pz + Math.sin(ry) * 1.75, ry);
      const roll = rng.next();
      if (roll < 0.55) put(stripGeos, new THREE.BoxGeometry(0.3, 0.06, 1.6), px, c.y + 1.5, pz, ry);
      else if (roll < 0.7) put(redGeos, new THREE.BoxGeometry(0.3, 0.06, 1.6), px, c.y + 1.5, pz, ry);
    }
    // traces de l'abandon dans le couloir
    for (let s = -len / 2 + 2; s < len / 2 - 2; s += rng.range(3, 7)) {
      const off = rng.range(-0.8, 0.8);
      const px = mx + Math.sin(ry) * s + Math.cos(ry) * off;
      const pz = mz + Math.cos(ry) * s - Math.sin(ry) * off;
      if (rng.chance(0.35)) corpses.push({ x: px, y: c.y - 1.45, z: pz, r: rng.range(0, 6.28) });
      if (rng.chance(0.7)) splats.push({ x: px + rng.range(-0.5, 0.5), y: c.y - 1.44, z: pz + rng.range(-0.5, 0.5), r: rng.range(0, 6.28), s: rng.range(1, 2.6) });
    }
    if (enemySpots.length < 4 && rng.chance(0.6)) enemySpots.push({ x: mx, y: c.y - 1.45, z: mz, ry, t: rng.range(0, 10), ax: c.ax, az: c.az, bx: c.bx, bz: c.bz });
  }

  // --- ailes de panneaux solaires : poutre + grands panneaux, hors des câbles. Dehors, elles
  // prolongent un module (montées sur son sas d'extrémité) ; au-dessus du pont, un mât les porte.
  const wing = (x: number, y: number, z: number, ry: number, len: number) => {
    put(metalGeos, new THREE.BoxGeometry(0.6, 0.6, len), x, y, z, ry);
    const tilt = rng.range(-0.4, 0.4);
    for (let s = -len / 2 + 3; s < len / 2 - 2; s += 6.4)
      for (const side of [-1, 1]) {
        const px = x + Math.sin(ry) * s + Math.cos(ry) * side * 4;
        const pz = z + Math.cos(ry) * s - Math.sin(ry) * side * 4;
        const geo = new THREE.BoxGeometry(6.6, 0.08, 6);
        geo.rotateX(tilt);
        put(solarGeos, geo, px, y, pz, ry + Math.PI / 2);
      }
  };
  const nWing = 4 + rng.int(0, 3);
  const usedEnds = new Set<string>();
  for (let k = 0, tries = 0; k < nWing && tries < 40; tries++) {
    const len = rng.range(24, 48);
    if (rng.chance(0.6)) {
      // sur un module : l'aile part de son extrémité et s'éloigne de la station
      const m = modules[rng.int(0, modules.length - 1)];
      if (!m) continue;
      const e = Math.hypot(m.x + Math.cos(m.ry) - W / 2, m.z - Math.sin(m.ry) - H / 2) > Math.hypot(m.x - Math.cos(m.ry) - W / 2, m.z + Math.sin(m.ry) - H / 2) ? 1 : -1;
      const id = `${modules.indexOf(m)}:${e}`;
      if (usedEnds.has(id)) continue;
      const ux = Math.cos(m.ry) * e;
      const uz = -Math.sin(m.ry) * e;
      const rx = m.x + ux * (m.len / 2 + 1.2);
      const rz = m.z + uz * (m.len / 2 + 1.2);
      const cx = rx + ux * len / 2;
      const cz = rz + uz * len / 2;
      if (!clear(rx, rz, rx + ux * len, rz + uz * len, 8)) continue;
      usedEnds.add(id);
      wing(cx, m.y, cz, Math.atan2(ux, uz), len);
      // collier sur le sas
      put(metalGeos, new THREE.CylinderGeometry(0.9, 0.9, 1.4, 8), rx, m.y, rz, Math.atan2(ux, uz), Math.PI / 2);
    } else {
      // au-dessus du pont : mât posé sur le toit, au centre de l'aile
      const dp = randomDeckPoint();
      const ry = rng.range(0, Math.PI);
      const y = roofY + rng.range(9, 13);
      if (!clear(dp.x - Math.sin(ry) * len / 2, dp.z - Math.cos(ry) * len / 2, dp.x + Math.sin(ry) * len / 2, dp.z + Math.cos(ry) * len / 2, 8)) continue;
      wing(dp.x, y, dp.z, ry, len);
      put(metalGeos, new THREE.BoxGeometry(0.5, y - roofY, 0.5), dp.x, (y + roofY) / 2, dp.z);
    }
    k++;
  }

  // --- antennes paraboliques
  for (let k = 0; k < 3; k++) {
    const m = modules[k % modules.length];
    if (!m) break;
    const dish = new THREE.SphereGeometry(4, 12, 6, 0, Math.PI * 2, 0, 0.9);
    put(whiteGeos, dish, m.x, m.y + m.r + 5, m.z, 0, rng.range(2.2, 2.8));
    put(metalGeos, new THREE.CylinderGeometry(0.3, 0.3, 5, 6), m.x, m.y + m.r + 2.5, m.z);
  }

  // --- coque du pont courant (vue par les vitres seulement) : dalle de plancher, dalle de
  // toit débordante et feux de position sur la tranche ; sur une tyrolienne, le toit de
  // la tyrolienne et ses superstructures prennent le relais
  const deck = new THREE.Group();
  const deckHull: THREE.BufferGeometry[] = [];
  const deckPorts: THREE.BufferGeometry[] = [];
  // la coque suit la forme de l'étage : une bande par suite de cases occupées, avec un
  // rebord de 1 m au-delà des murs (plancher en dessous, avant-toit au-dessus)
  const LIP = 1;
  for (let j = 0; j < nh; j++) {
    let i = 0;
    while (i < nw) {
      if (!solid(i, j)) {
        i++;
        continue;
      }
      const i0 = i;
      while (i < nw && solid(i, j)) i++;
      const x0 = i0 * cell - LIP;
      const x1 = i * cell + LIP;
      const z0 = j * cell - LIP;
      const z1 = (j + 1) * cell + LIP;
      put(deckHull, sizedBox(x1 - x0, 2.6, z1 - z0), (x0 + x1) / 2, -1.36, (z0 + z1) / 2);
      put(deckHull, sizedBox(x1 - x0, 0.9, z1 - z0), (x0 + x1) / 2, roofY - 0.52, (z0 + z1) / 2);
      // feux de position sur la tranche, du côté du vide
      for (const [zz, dz] of [[z0, -1], [z1, 1]] as const) {
        if (solid(Math.floor((x0 + x1) / 2 / cell), j + dz)) continue;
        if (rng.chance(0.5)) put(deckPorts, new THREE.BoxGeometry(Math.min(2.4, x1 - x0 - 1), 0.3, 0.1), (x0 + x1) / 2, -0.9, zz + dz * 0.05);
      }
    }
  }

  // façade extérieure : un panneau de coque par face de mur du contour de l'étage, tourné vers
  // l'extérieur (invisible de l'intérieur, donc il ne masque jamais la vitre d'où l'on regarde) ;
  // les baies vitrées y apparaissent comme des fenêtres éclairées, ou éteintes
  const deckWall: THREE.BufferGeometry[] = [];
  const deckWin: THREE.BufferGeometry[] = [];
  const key = (x: number, z: number) => `${Math.round(x * 4)},${Math.round(z * 4)}`;
  const winAt = new Map(windows.map(w => [key(w.x, w.z), w]));
  const wallBot = -0.1;
  const wallTop = roofY - 0.97; // sous l'avant-toit
  const wh = wallTop - wallBot;
  for (let j = 0; j < nh; j++)
    for (let i = 0; i < nw; i++) {
      if (!solid(i, j)) continue;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        if (solid(i + di, j + dj)) continue;
        const ex = (i + 0.5 + di * 0.5) * cell;
        const ez = (j + 0.5 + dj * 0.5) * cell;
        const ry = Math.atan2(di, dj);
        const g = new THREE.PlaneGeometry(cell, wh);
        const uv = g.attributes.uv as THREE.BufferAttribute;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (cell / 16) + i * 0.25 + j * 0.25, uv.getY(k) * (wh / 16));
        put(deckWall, g, ex + di * 0.05, wallBot + wh / 2, ez + dj * 0.05, ry);
        const w = winAt.get(key(ex, ez));
        if (w) {
          const pane = new THREE.PlaneGeometry(w.w, w.h);
          // une fenêtre sur trois est éteinte (secteurs sans courant)
          const lit = rng.chance(0.66) ? rng.range(0.8, 1.15) : rng.range(0.12, 0.25);
          const col = new Float32Array(pane.attributes.position.count * 3).fill(lit);
          pane.setAttribute('color', new THREE.BufferAttribute(col, 3));
          put(deckWin, pane, ex + di * 0.09, w.yc, ez + dj * 0.09, ry);
        }
      }
    }
  const winTex = track(canvasTex(64, 48, g => {
    // intérieur d'une salle vu du dehors : plafond éclairé, mur du fond, néon, consoles basses
    const grd = g.createLinearGradient(0, 0, 0, 48);
    grd.addColorStop(0, '#e8f6ff');
    grd.addColorStop(0.18, '#7fb6cc');
    grd.addColorStop(0.7, '#2c4a5c');
    grd.addColorStop(1, '#16242e');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 48);
    g.fillStyle = '#fff6e0';
    g.fillRect(10, 4, 16, 2);
    g.fillRect(38, 4, 16, 2);
    g.fillStyle = '#25d8ff';
    g.fillRect(0, 36, 64, 1);
    g.fillStyle = 'rgba(8,14,20,0.8)';
    g.fillRect(4, 38, 22, 10);
    g.fillRect(36, 40, 24, 8);
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.fillRect(44, 3, 3, 30);
    // cadre et meneau
    g.fillStyle = '#141a26';
    g.fillRect(0, 0, 64, 3);
    g.fillRect(0, 45, 64, 3);
    g.fillRect(0, 0, 3, 48);
    g.fillRect(61, 0, 3, 48);
    g.fillRect(31, 0, 2, 48);
  }, false));
  const winMat = track(new THREE.MeshBasicMaterial({ map: winTex, vertexColors: true, fog: false }));

  const mesh = (list: THREE.BufferGeometry[], mat: THREE.Material, base: THREE.ColorRepresentation | null, order = 0, parent: THREE.Object3D = group) => {
    if (!list.length) return;
    if (base !== null) for (const x of list) bake(x, base);
    const g = track(mergeGeometries(list));
    for (const x of list) x.dispose();
    const m = new THREE.Mesh(g, mat);
    m.renderOrder = order;
    parent.add(m);
  };
  mesh(hullGeos, hullLit, 0xaab4c4);
  mesh(metalGeos, metal, 0x7a8496);
  mesh(whiteGeos, white, 0xd8dde6);
  mesh(solarGeos, solar, 0xc8d0ff);
  mesh(portGeos, port, null);
  mesh(floorGeos, floorMat, 0x4a5260);
  mesh(stripGeos, strip, null);
  mesh(redGeos, stripRed, null);
  mesh(deckHull, hullLit, 0x9aa4b4, 0, deck);
  mesh(deckPorts, port, null, 0, deck);
  mesh(deckWall, hullLit, 0x8a94a4, 0, deck);
  mesh(deckWin, winMat, null, 0, deck);
  group.add(deck);
  // gore (instancié) puis verre en dernier (transparent)
  if (corpses.length) {
    const m = new THREE.InstancedMesh(kit.bodies[0], kit.bodyMat, corpses.length);
    corpses.forEach((c, k) => m.setMatrixAt(k, tmpM.compose(tmpP.set(c.x, c.y, c.z), tmpQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), c.r), tmpS.set(1, 1, 1))));
    group.add(m);
  }
  if (splats.length) {
    const m = new THREE.InstancedMesh(kit.plane, kit.floorMats[0], splats.length);
    splats.forEach((c, k) => m.setMatrixAt(k, tmpM.compose(tmpP.set(c.x, c.y, c.z), tmpQ.setFromEuler(tmpE.set(-Math.PI / 2, 0, c.r)), tmpS.set(c.s, c.s, 1))));
    group.add(m);
  }
  for (const m of [kit.bodyMat, kit.floorMats[0]]) m.fog = false;
  mesh(glassGeos, glass, null, 5);

  // --- ennemis qui errent dans les couloirs vitrés (modèles des niveaux, sans IA)
  const kinds = ['rusher', 'gunner', 'heavy'] as const;
  const enemies: EnemyModel[] = [];
  const walkers = enemySpots.map((sp, k) => {
    const em = buildEnemyModel(kinds[k % kinds.length], zone, false);
    for (const m of [...em.materials, em.glowMat]) m.fog = false;
    em.root.position.set(sp.x, sp.y, sp.z);
    group.add(em.root);
    enemies.push(em);
    return { em, sp };
  });

  return {
    group,
    enemies,
    corridors,
    modules,
    update(t: number) {
      for (const { em, sp } of walkers) {
        // ronde lente d'un bout à l'autre du couloir
        const u = 0.5 + 0.42 * Math.sin((t + sp.t) * 0.12);
        const x = sp.ax + (sp.bx - sp.ax) * u;
        const z = sp.az + (sp.bz - sp.az) * u;
        const dir = Math.cos((t + sp.t) * 0.12) > 0 ? 0 : Math.PI;
        em.root.position.set(x, sp.y, z);
        em.root.rotation.y = sp.ry + dir;
        em.legs.forEach((l, i) => (l.rotation.x = Math.sin(t * 4 + i * Math.PI) * 0.4));
      }
      stripRed.color.setHex(Math.sin(t * 7) > 0.3 ? 0xff3344 : 0x401018);
    },
    setPortal(on: boolean) {
      deck.visible = on;
      group.traverse(o => {
        const mesh = o as THREE.Mesh;
        if (!mesh.material) return;
        // vitres d'abord (masque + fond), puis l'extérieur, avant les objets transparents
        const base = (mesh.userData.baseOrder ??= mesh.renderOrder) as number;
        mesh.renderOrder = on ? PORTAL_ORDER.exterior + (base >= 5 ? 1 : 0) : base;
        for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          m.stencilWrite = on;
          m.stencilRef = PORTAL_REF;
          m.stencilFunc = THREE.EqualStencilFunc;
          m.stencilWriteMask = 0;
        }
      });
    },
  };
}
