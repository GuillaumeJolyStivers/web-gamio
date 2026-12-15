import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CELL, Cell, cellAt, type Level } from './levelgen';
import type { RoomTheme } from '../data/themes';
import type { Rng } from '../core/rng';
import { wallFaces } from './decor';

// Traces de l'abandon : taches de sang au sol et aux murs, cadavres d'équipage ou de colons.
// Avec parcimonie dans la plupart des salles ; les cantines et salles de contrôle, où la
// Dérive a frappé en premier, sont de véritables bains de sang. Rien n'a de collision.

type Style = 'station' | 'colonie' | 'ruche' | 'cite' | 'puits';

/** Tache de sang : flaque centrale, éclaboussures et gouttes (canvas, alpha). */
function splatTexture(rng: Rng, drip: boolean) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const col = (a: number) => `rgba(${130 + rng.int(0, 50)},${6 + rng.int(0, 12)},${8 + rng.int(0, 10)},${a})`;
  if (drip) {
    // traînée murale : main qui glisse, coulures vers le bas
    g.fillStyle = col(0.85);
    for (let k = 0; k < 7; k++) {
      const x = 30 + k * 10 + rng.range(-4, 4);
      const w = rng.range(4, 9);
      g.fillRect(x, 10 + rng.range(0, 20), w, rng.range(30, 60));
      g.beginPath();
      g.arc(x + w / 2, 10 + rng.range(40, 100), w * 0.6, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = col(0.6);
    for (let k = 0; k < 12; k++) g.fillRect(rng.range(10, 118), rng.range(0, 110), rng.range(1, 3), rng.range(6, 30));
  } else {
    const n = 5 + rng.int(0, 5);
    for (let k = 0; k < n; k++) {
      g.fillStyle = col(rng.range(0.6, 0.9));
      g.beginPath();
      g.ellipse(64 + rng.range(-18, 18), 64 + rng.range(-18, 18), rng.range(10, 30), rng.range(8, 24), rng.range(0, Math.PI), 0, Math.PI * 2);
      g.fill();
    }
    for (let k = 0; k < 40; k++) {
      const a = rng.range(0, Math.PI * 2);
      const r = rng.range(30, 60);
      g.fillStyle = col(rng.range(0.5, 0.9));
      g.beginPath();
      g.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, rng.range(0.8, 3.5), 0, Math.PI * 2);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  return t;
}

/** Corps étendu, membres en désordre (géométrie fusionnée, origine au sol). */
function corpseGeometry(rng: Rng, cocoon: boolean) {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0, rz = 0) => {
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    parts.push(g.index ? g.toNonIndexed() : g);
  };
  if (cocoon) {
    // corps pris dans la résine de la Ruche
    add(new THREE.CapsuleGeometry(0.28, 1.2, 3, 6).rotateZ(Math.PI / 2), 0, 0.22, 0);
    add(new THREE.SphereGeometry(0.2, 6, 4), 0.85, 0.2, 0.05);
  } else {
    add(new THREE.BoxGeometry(0.62, 0.2, 0.36), 0, 0.12, 0); // torse
    add(new THREE.BoxGeometry(0.22, 0.2, 0.24), 0.46, 0.13, rng.range(-0.06, 0.06), rng.range(-0.4, 0.4)); // tête
    for (const s of [-1, 1]) {
      const a = rng.range(0.2, 1.2) * s;
      add(new THREE.BoxGeometry(0.5, 0.11, 0.11), 0.12 + Math.cos(a) * 0.1, 0.08, s * 0.24 + Math.sin(a) * 0.22, a); // bras
      const l = rng.range(-0.35, 0.35);
      add(new THREE.BoxGeometry(0.72, 0.14, 0.14), -0.62, 0.08, s * 0.1 + l * 0.4, l); // jambes
    }
  }
  const g = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return g;
}

export interface GoreOpts {
  level: Level;
  style: Style;
  group: THREE.Group;
  rng: Rng;
  track: <T extends { dispose(): void }>(o: T) => T;
  themeOfRoom: (rid: number) => RoomTheme | null;
}

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();

/** Matériaux et géométries partagés par les niveaux et l'extérieur de la station. */
export function goreKit(rng: Rng, style: Style, track: GoreOpts['track']) {
  const splats = [0, 1, 2].map(() => track(splatTexture(rng, false)));
  const drip = track(splatTexture(rng, true));
  const decal = (map: THREE.Texture) =>
    track(new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const suit = style === 'colonie' ? 0xc0702e : style === 'ruche' ? 0x8a7a5a : style === 'cite' ? 0xd06a1e : style === 'puits' ? 0x6a6478 : 0x9aa6b8;
  return {
    floorMats: splats.map(decal),
    wallMat: decal(drip),
    plane: track(new THREE.PlaneGeometry(1, 1)),
    bodies: [0, 1, 2].map(() => track(corpseGeometry(rng, false))),
    cocoon: track(corpseGeometry(rng, true)),
    bodyMat: track(new THREE.MeshLambertMaterial({ color: suit, flatShading: true })),
    cocoonMat: track(new THREE.MeshLambertMaterial({ color: 0x6f7a3a, flatShading: true })),
  };
}

export function buildGore(o: GoreOpts) {
  const { level, style, group, rng, track, themeOfRoom } = o;
  const kit = goreKit(rng, style, track);
  const floorSpots: { x: number; z: number; s: number; r: number; v: number }[] = [];
  const wallSpots: { x: number; z: number; y: number; rotY: number; nx: number; nz: number; s: number }[] = [];
  const bodies: { x: number; z: number; r: number; v: number; cocoon: boolean }[] = [];
  const freeCells = (rid: number) => {
    const r = level.rooms[rid];
    const out: { i: number; j: number }[] = [];
    for (let j = r.y; j < r.y + r.h; j++)
      for (let i = r.x; i < r.x + r.w; i++) if (cellAt(level, i, j) === Cell.Floor) out.push({ i, j });
    return rng.shuffle(out);
  };
  const excluded = (x: number, z: number) =>
    Math.hypot(level.exit.x - x, level.exit.z - z) < 2.5 ||
    level.teleporters.some(t => Math.hypot(t.x - x, t.z - z) < 1.8) ||
    level.specials.some(t => Math.hypot(t.x - x, t.z - z) < 2) ||
    (level.ziplines ?? []).some(z2 => [z2.a, z2.b].some(e => Math.hypot(e.x - x, e.z - z) < 1.8));
  const faces = wallFaces(level);
  for (const room of level.rooms) {
    if (room.type === 'start' || room.type === 'boss') continue;
    const th = themeOfRoom(room.id);
    const massacre = !!th?.gore;
    if (!massacre && !rng.chance(0.2)) continue;
    const area = room.w * room.h;
    const nBodies = massacre ? Math.min(12, 4 + Math.floor(area / 7)) : 1 + (rng.chance(0.3) ? 1 : 0);
    const nSplats = massacre ? Math.min(34, 10 + Math.floor(area / 2)) : 1 + rng.int(0, 2);
    const cells = freeCells(room.id);
    let c = 0;
    for (let k = 0; k < nBodies && c < cells.length; k++, c++) {
      const x = (cells[c].i + 0.5) * CELL + rng.range(-1.2, 1.2);
      const z = (cells[c].j + 0.5) * CELL + rng.range(-1.2, 1.2);
      if (excluded(x, z)) continue;
      bodies.push({ x, z, r: rng.range(0, Math.PI * 2), v: rng.int(0, 2), cocoon: style === 'ruche' && rng.chance(0.6) });
      floorSpots.push({ x: x + rng.range(-0.4, 0.4), z: z + rng.range(-0.4, 0.4), s: rng.range(2.2, 3.4), r: rng.range(0, 6.28), v: rng.int(0, 2) });
    }
    for (let k = 0; k < nSplats && c < cells.length; k++, c++) {
      const x = (cells[c].i + 0.5) * CELL + rng.range(-1.5, 1.5);
      const z = (cells[c].j + 0.5) * CELL + rng.range(-1.5, 1.5);
      if (excluded(x, z)) continue;
      floorSpots.push({ x, z, s: massacre ? rng.range(1.4, 3.2) : rng.range(0.9, 2.2), r: rng.range(0, 6.28), v: rng.int(0, 2) });
    }
    // murs : traînées et projections
    const rf = faces.filter(f => f.room === room.id);
    const nWall = massacre ? Math.min(rf.length, 5 + rng.int(0, 5)) : rng.chance(0.4) ? 1 : 0;
    for (const f of rng.shuffle(rf).slice(0, nWall)) {
      const off = rng.range(-1.2, 1.2);
      wallSpots.push({ x: f.x - f.nz * off + f.nx * 0.04, z: f.z + f.nx * off + f.nz * 0.04, y: rng.range(0.7, 1.6), rotY: f.rotY, nx: f.nx, nz: f.nz, s: rng.range(1, 1.8) });
    }
  }
  // couloirs : quelques traînées isolées
  for (let j = 1; j < level.h - 1; j++)
    for (let i = 1; i < level.w - 1; i++) {
      const k = j * level.w + i;
      if (level.cells[k] !== Cell.Floor || level.roomOf[k] !== -1 || !rng.chance(0.03)) continue;
      floorSpots.push({ x: (i + 0.5) * CELL + rng.range(-1, 1), z: (j + 0.5) * CELL + rng.range(-1, 1), s: rng.range(0.7, 1.6), r: rng.range(0, 6.28), v: rng.int(0, 2) });
    }

  // cadavres fouillés par les charognards de couloir : large flaque, traînée de sang
  for (const c of level.carcasses ?? []) {
    bodies.push({ x: c.x, z: c.z, r: c.r, v: rng.int(0, 2), cocoon: false });
    floorSpots.push({ x: c.x, z: c.z, s: rng.range(3, 3.8), r: rng.range(0, 6.28), v: rng.int(0, 2) });
    const ax = Math.cos(c.r);
    const az = -Math.sin(c.r);
    const dir = rng.chance(0.5) ? 1 : -1;
    for (let k = 1; k <= 3; k++)
      floorSpots.push({ x: c.x + ax * dir * k * 1.3, z: c.z + az * dir * k * 1.3, s: rng.range(0.9, 1.5) / (0.6 + k * 0.25), r: rng.range(0, 6.28), v: rng.int(0, 2) });
  }

  // instanciation
  for (let v = 0; v < 3; v++) {
    const list = floorSpots.filter(s => s.v === v);
    if (!list.length) continue;
    const m = new THREE.InstancedMesh(kit.plane, kit.floorMats[v], list.length);
    list.forEach((s, k) => {
      tmpQ.setFromEuler(tmpE.set(-Math.PI / 2, 0, s.r));
      m.setMatrixAt(k, tmpM.compose(tmpP.set(s.x, 0.02 + k * 0.0004, s.z), tmpQ, tmpS.set(s.s, s.s, 1)));
    });
    m.renderOrder = 1;
    group.add(m);
  }
  if (wallSpots.length) {
    const m = new THREE.InstancedMesh(kit.plane, kit.wallMat, wallSpots.length);
    wallSpots.forEach((s, k) => {
      tmpQ.setFromEuler(tmpE.set(0, s.rotY, 0));
      m.setMatrixAt(k, tmpM.compose(tmpP.set(s.x, s.y, s.z), tmpQ, tmpS.set(s.s, s.s * 1.3, 1)));
    });
    group.add(m);
  }
  const byGeo = new Map<THREE.BufferGeometry, typeof bodies>();
  for (const b of bodies) {
    const geo = b.cocoon ? kit.cocoon : kit.bodies[b.v];
    if (!byGeo.has(geo)) byGeo.set(geo, []);
    byGeo.get(geo)!.push(b);
  }
  for (const [geo, list] of byGeo) {
    const m = new THREE.InstancedMesh(geo, geo === kit.cocoon ? kit.cocoonMat : kit.bodyMat, list.length);
    list.forEach((b, k) => {
      tmpQ.setFromEuler(tmpE.set(0, b.r, 0));
      m.setMatrixAt(k, tmpM.compose(tmpP.set(b.x, 0, b.z), tmpQ, tmpS.set(1, 1, 1)));
    });
    group.add(m);
  }
  return { bodies: bodies.length, splats: floorSpots.length + wallSpots.length };
}
