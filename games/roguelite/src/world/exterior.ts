import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Rng } from '../core/rng';
import type { Zipline } from './levelgen';
import type { ZoneDef } from '../data/zones';
import { goreKit } from './gore';
import { buildEnemyModel, type EnemyModel } from '../game/enemyModels';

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
  /** Animation légère (rondes des ennemis, néons qui grésillent). */
  update(t: number): void;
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

export function buildExterior(W: number, H: number, roofY: number, rng: Rng, track: Track, lines: Zipline[], zone: ZoneDef, hullMat: THREE.Material): Exterior {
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

  // --- matériaux
  const metal = track(new THREE.MeshStandardMaterial({ color: 0x7a8496, metalness: 0.35, roughness: 0.55 }));
  const white = track(new THREE.MeshStandardMaterial({ color: 0xd8dde6, metalness: 0.1, roughness: 0.7 }));
  const solarTex = track(canvasTex(64, 64, g => {
    g.fillStyle = '#0d1a4a';
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#1d3a8a';
    for (let y = 1; y < 64; y += 8) for (let x = 1; x < 64; x += 8) g.fillRect(x, y, 6, 6);
    g.fillStyle = '#9aa6b8';
    g.fillRect(0, 31, 64, 2);
    g.fillRect(31, 0, 2, 64);
  }));
  const solar = track(new THREE.MeshStandardMaterial({ map: solarTex, metalness: 0.8, roughness: 0.25, emissive: 0x050a22 }));
  const glass = track(new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.16, metalness: 0.9, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide }));
  const strip = track(new THREE.MeshBasicMaterial({ color: 0xbfe6ff }));
  const stripRed = track(new THREE.MeshBasicMaterial({ color: 0xff3344 }));
  const port = track(new THREE.MeshBasicMaterial({ color: 0xffd9a0 }));
  const floorMat = track(new THREE.MeshStandardMaterial({ color: 0x4a5260, metalness: 0.3, roughness: 0.7, emissive: 0x0a0c10 }));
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

  // --- modules d'habitat : cylindres couchés autour du pont courant
  const modules: { x: number; z: number; y: number; r: number; len: number; ry: number }[] = [];
  const nMod = 9 + rng.int(0, 4);
  for (let k = 0, tries = 0; k < nMod && tries < nMod * 10; tries++) {
    // une partie autour du pont, le reste au-dessus, surélevé sur pylônes (on passe dessous)
    const over = k % 3 !== 0;
    const a = rng.range(0, Math.PI * 2);
    const R = Math.max(W, H) * 0.5 + M + rng.range(6, 26);
    const x = over ? rng.range(0, W) : W / 2 + Math.cos(a) * R;
    const z = over ? rng.range(0, H) : H / 2 + Math.sin(a) * R;
    if (over && modules.some(m => Math.hypot(m.x - x, m.z - z) < 24)) continue;
    k++;
    const r = rng.range(4, 7);
    const len = rng.range(22, 44);
    const y = over ? roofY + 9 + r + rng.range(0, 12) : roofY + rng.range(-4, 14);
    const ry = over ? rng.range(0, Math.PI) : a + Math.PI / 2 + rng.range(-0.3, 0.3);
    modules.push({ x, z, y, r, len, ry });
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
    // pylône vers la coque (ou vers les ponts inférieurs), jamais à travers un câble
    const foot = over ? roofY : roofY - 40;
    if (!over || segDist(x, z) > 4) put(metalGeos, new THREE.BoxGeometry(1.6, y - foot, 1.6), x, (y + foot) / 2, z);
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
  }
  for (let k = 0, tries = 0; k < 3 && tries < 40; tries++) {
    const len = rng.range(16, 30);
    const ang = rng.chance(0.5) ? 0 : Math.PI / 2;
    const x = rng.range(0, W);
    const z = rng.range(0, H);
    const bx = x + Math.cos(ang) * len;
    const bz = z + Math.sin(ang) * len;
    if (!clear(x, z, bx, bz, 7)) continue;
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

  // --- ailes de panneaux solaires : poutre + grands panneaux, hors des câbles
  const nWing = 4 + rng.int(0, 3);
  for (let k = 0, tries = 0; k < nWing && tries < 40; tries++) {
    const outside = rng.chance(0.6);
    const a = rng.range(0, Math.PI * 2);
    const R = Math.max(W, H) * 0.5 + M + rng.range(8, 30);
    const x = outside ? W / 2 + Math.cos(a) * R : rng.range(0, W);
    const z = outside ? H / 2 + Math.sin(a) * R : rng.range(0, H);
    const len = rng.range(24, 48);
    const ry = rng.range(0, Math.PI);
    const y = roofY + (outside ? rng.range(4, 18) : rng.range(9, 13));
    if (!outside && !clear(x - Math.sin(ry) * len / 2, z - Math.cos(ry) * len / 2, x + Math.sin(ry) * len / 2, z + Math.cos(ry) * len / 2, 8)) continue;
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
    // mât de soutien vers la coque (seulement au-dessus du pont)
    if (!outside) put(metalGeos, new THREE.BoxGeometry(0.5, y - roofY, 0.5), x, (y + roofY) / 2, z);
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

  const mesh = (list: THREE.BufferGeometry[], mat: THREE.Material, order = 0) => {
    if (!list.length) return;
    const g = track(mergeGeometries(list));
    for (const x of list) x.dispose();
    const m = new THREE.Mesh(g, mat);
    m.renderOrder = order;
    group.add(m);
  };
  mesh(hullGeos, hullMat);
  mesh(metalGeos, metal);
  mesh(whiteGeos, white);
  mesh(solarGeos, solar);
  mesh(portGeos, port);
  mesh(floorGeos, floorMat);
  mesh(stripGeos, strip);
  mesh(redGeos, stripRed);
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
  mesh(glassGeos, glass, 5);

  // --- ennemis qui errent dans les couloirs vitrés (modèles des niveaux, sans IA)
  const kinds = ['rusher', 'gunner', 'heavy'] as const;
  const enemies: EnemyModel[] = [];
  const walkers = enemySpots.map((sp, k) => {
    const em = buildEnemyModel(kinds[k % kinds.length], zone, false);
    em.root.position.set(sp.x, sp.y, sp.z);
    group.add(em.root);
    enemies.push(em);
    return { em, sp };
  });

  return {
    group,
    enemies,
    corridors,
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
  };
}
