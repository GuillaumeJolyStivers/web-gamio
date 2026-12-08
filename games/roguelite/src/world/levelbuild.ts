import * as THREE from 'three';
import { CELL, CRATE_HEIGHT, Cell, cellAt, type Level } from './levelgen';
import type { ZoneDef } from '../data/zones';
import { Rng } from '../core/rng';
import { buildDecor, type Decor } from './decor';
import { crateTexture, floorTexture, glowSprite, skyTexture, wallTexture } from './textures';

export interface LevelVisuals {
  group: THREE.Group;
  exitMesh: THREE.Group;
  exitBeam: THREE.Mesh;
  exitRing: THREE.Mesh;
  lampAnchors: THREE.Vector3[];
  animated: { mesh: THREE.Object3D; kind: 'spin' | 'pulse'; phase: number }[];
  dust: THREE.Points | null;
  sky: THREE.Texture | null;
  decor: Decor;
  dispose(): void;
}

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();
const tmpE = new THREE.Euler();

export function buildLevel(level: Level, zone: ZoneDef, seed: number): LevelVisuals {
  const group = new THREE.Group();
  const rng = new Rng(seed ^ 0xabcdef);
  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(o: T) => {
    disposables.push(o);
    return o;
  };
  let sky: THREE.Texture | null = null;
  const W = level.w * CELL;
  const H = level.h * CELL;
  const wallH = zone.wallHeight;

  // --- Sol
  const floorTex = track(floorTexture(zone.style, zone.floor, zone.floorLine, seed));
  floorTex.repeat.set(level.w, level.h);
  const floorMat = track(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.75, metalness: zone.style === 'station' ? 0.5 : 0.1 }));
  const floorGeo = track(new THREE.PlaneGeometry(W, H));
  floorGeo.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.set(W / 2, 0, H / 2);
  group.add(floor);

  // --- Plafond
  if (zone.ceiling) {
    const ceilTex = track(floorTexture(zone.style, zone.wall, zone.wallLine, seed + 3));
    ceilTex.repeat.set(level.w, level.h);
    const ceilMat = track(new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.9, metalness: 0.2, color: 0x8899aa }));
    const ceilGeo = track(new THREE.PlaneGeometry(W, H));
    ceilGeo.rotateX(Math.PI / 2);
    const ceil = new THREE.Mesh(ceilGeo, ceilMat);
    ceil.position.set(W / 2, wallH, H / 2);
    group.add(ceil);
  } else {
    // ciel de surface
    // ciel en arrière-plan de scène : jamais coupé par le plan lointain de la caméra
    sky = track(skyTexture(zone.sky, zone.fog, seed));
    // terrain extérieur
    const outGeo = track(new THREE.PlaneGeometry(W * 6, H * 6, 40, 40));
    outGeo.rotateX(-Math.PI / 2);
    const pos = outGeo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k);
      const z = pos.getZ(k);
      const r = Math.hypot(x, z);
      const hgt = r > W * 0.7 ? Math.sin(x * 0.03) * Math.cos(z * 0.025) * 12 + (r - W * 0.7) * 0.15 : -0.05;
      pos.setY(k, hgt);
    }
    outGeo.computeVertexNormals();
    const outMat = track(new THREE.MeshStandardMaterial({ color: 0x3a2418, roughness: 1, flatShading: true }));
    const out = new THREE.Mesh(outGeo, outMat);
    out.position.set(W / 2, -0.02, H / 2);
    group.add(out);
  }

  // --- Murs (seulement les cases solides visibles)
  const wallTex = track(wallTexture(zone.style, zone.wall, zone.wallLine, zone.neon, seed + 1));
  const wallMat = track(new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.8, metalness: zone.style === 'station' ? 0.45 : 0.15, flatShading: zone.style === 'ruche' }));
  const visibleWalls: { i: number; j: number }[] = [];
  for (let j = 0; j < level.h; j++)
    for (let i = 0; i < level.w; i++) {
      if (cellAt(level, i, j) !== Cell.Wall) continue;
      let exposed = false;
      for (let dj = -1; dj <= 1 && !exposed; dj++)
        for (let di = -1; di <= 1; di++) {
          const c = cellAt(level, i + di, j + dj);
          if (c !== Cell.Wall && i + di >= 0 && j + dj >= 0 && i + di < level.w && j + dj < level.h) { exposed = true; break; }
        }
      if (exposed) visibleWalls.push({ i, j });
    }
  const wallGeo = track(new THREE.BoxGeometry(CELL, 1, CELL));
  wallGeo.translate(0, 0.5, 0);
  // UV : répéter verticalement selon la hauteur
  const walls = new THREE.InstancedMesh(wallGeo, wallMat, visibleWalls.length);
  visibleWalls.forEach((c, k) => {
    let hgt = wallH;
    if (zone.style === 'colonie') hgt = wallH * (0.85 + rng.next() * 0.9);
    tmpS.set(1, hgt, 1);
    tmpP.set((c.i + 0.5) * CELL, 0, (c.j + 0.5) * CELL);
    tmpM.compose(tmpP, tmpQ.identity(), tmpS);
    walls.setMatrixAt(k, tmpM);
  });
  group.add(walls);

  // Ruche : rochers organiques en saillie le long des murs
  if (zone.style === 'ruche') {
    const rockGeo = track(new THREE.IcosahedronGeometry(1, 1));
    const p = rockGeo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) {
      const s = 0.75 + Math.sin(p.getX(k) * 5 + p.getY(k) * 3) * 0.15 + Math.cos(p.getZ(k) * 4) * 0.12;
      p.setXYZ(k, p.getX(k) * s, p.getY(k) * s, p.getZ(k) * s);
    }
    rockGeo.computeVertexNormals();
    const rockMat = track(new THREE.MeshStandardMaterial({ color: zone.wall, roughness: 0.95, flatShading: true }));
    const n = Math.min(visibleWalls.length, 600);
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, n);
    for (let k = 0; k < n; k++) {
      const c = visibleWalls[Math.floor(rng.next() * visibleWalls.length)];
      tmpP.set((c.i + 0.5) * CELL + rng.range(-1.6, 1.6), rng.range(0, wallH), (c.j + 0.5) * CELL + rng.range(-1.6, 1.6));
      tmpE.set(rng.next() * 6, rng.next() * 6, rng.next() * 6);
      tmpQ.setFromEuler(tmpE);
      const s = rng.range(1.2, 2.4);
      tmpS.set(s, s * rng.range(0.7, 1.3), s);
      tmpM.compose(tmpP, tmpQ, tmpS);
      rocks.setMatrixAt(k, tmpM);
    }
    group.add(rocks);
  }

  // --- Piliers
  const pillarCells: { i: number; j: number }[] = [];
  const crateCells: { i: number; j: number }[] = [];
  for (let j = 0; j < level.h; j++)
    for (let i = 0; i < level.w; i++) {
      const c = cellAt(level, i, j);
      if (c === Cell.Pillar) pillarCells.push({ i, j });
      else if (c === Cell.Crate) crateCells.push({ i, j });
    }
  const neonMat = track(new THREE.MeshBasicMaterial({ color: zone.neon }));
  const neon2Mat = track(new THREE.MeshBasicMaterial({ color: zone.neon2 }));
  if (pillarCells.length) {
    const sides = zone.style === 'ruche' ? 7 : 6;
    const pg = track(new THREE.CylinderGeometry(CELL * 0.42, CELL * 0.5, wallH, sides));
    pg.translate(0, wallH / 2, 0);
    const pillars = new THREE.InstancedMesh(pg, wallMat, pillarCells.length);
    const rg = track(new THREE.TorusGeometry(CELL * 0.47, 0.06, 4, sides));
    rg.rotateX(Math.PI / 2);
    const rings = new THREE.InstancedMesh(rg, neonMat, pillarCells.length * 2);
    pillarCells.forEach((c, k) => {
      tmpP.set((c.i + 0.5) * CELL, 0, (c.j + 0.5) * CELL);
      tmpM.compose(tmpP, tmpQ.identity(), tmpS.set(1, 1, 1));
      pillars.setMatrixAt(k, tmpM);
      tmpP.y = 0.4;
      tmpM.compose(tmpP, tmpQ, tmpS);
      rings.setMatrixAt(k * 2, tmpM);
      tmpP.y = wallH - 0.4;
      tmpM.compose(tmpP, tmpQ, tmpS);
      rings.setMatrixAt(k * 2 + 1, tmpM);
    });
    group.add(pillars, rings);
  }

  // --- Caisses
  if (crateCells.length) {
    const ct = track(crateTexture(zone.style, zone.wallLine, zone.neon2));
    const cm = track(new THREE.MeshStandardMaterial({ map: ct, roughness: 0.7, metalness: 0.3 }));
    const cg = track(new THREE.BoxGeometry(CELL * 0.94, CRATE_HEIGHT, CELL * 0.94));
    cg.translate(0, CRATE_HEIGHT / 2, 0);
    const crates = new THREE.InstancedMesh(cg, cm, crateCells.length);
    crateCells.forEach((c, k) => {
      tmpP.set((c.i + 0.5) * CELL, 0, (c.j + 0.5) * CELL);
      tmpQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (rng.next() - 0.5) * 0.08);
      tmpM.compose(tmpP, tmpQ, tmpS.set(1, 1, 1));
      crates.setMatrixAt(k, tmpM);
    });
    group.add(crates);
  }

  // --- Bandes néon au pied des murs
  type Strip = { x: number; z: number; rotY: number; room: number };
  const strips: Strip[] = [];
  for (let j = 0; j < level.h; j++)
    for (let i = 0; i < level.w; i++) {
      if (cellAt(level, i, j) !== Cell.Floor) continue;
      const room = level.roomOf[j * level.w + i];
      const cx = (i + 0.5) * CELL;
      const cz = (j + 0.5) * CELL;
      if (cellAt(level, i + 1, j) === Cell.Wall) strips.push({ x: cx + CELL / 2 - 0.03, z: cz, rotY: Math.PI / 2, room });
      if (cellAt(level, i - 1, j) === Cell.Wall) strips.push({ x: cx - CELL / 2 + 0.03, z: cz, rotY: Math.PI / 2, room });
      if (cellAt(level, i, j + 1) === Cell.Wall) strips.push({ x: cx, z: cz + CELL / 2 - 0.03, rotY: 0, room });
      if (cellAt(level, i, j - 1) === Cell.Wall) strips.push({ x: cx, z: cz - CELL / 2 + 0.03, rotY: 0, room });
    }
  const stripGeo = track(new THREE.BoxGeometry(CELL * 0.98, 0.07, 0.05));
  const stripsA = strips.filter(s => s.room >= 0 ? s.room % 3 !== 0 : true);
  const stripsB = strips.filter(s => s.room >= 0 && s.room % 3 === 0);
  const placeStrips = (list: Strip[], mat: THREE.Material, y: number) => {
    const m = new THREE.InstancedMesh(stripGeo, mat, Math.max(1, list.length));
    m.count = list.length;
    list.forEach((s, k) => {
      tmpP.set(s.x, y, s.z);
      tmpQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.rotY);
      tmpM.compose(tmpP, tmpQ, tmpS.set(1, 1, 1));
      m.setMatrixAt(k, tmpM);
    });
    group.add(m);
  };
  placeStrips(stripsA, neonMat, 0.25);
  placeStrips(stripsB, neon2Mat, 0.25);
  if (zone.style === 'station') placeStrips(strips.filter((_, k) => k % 3 === 0), neonMat, wallH - 0.5);

  // --- Lampes (repères des lumières dynamiques)
  const lampAnchors: THREE.Vector3[] = [];
  const lampMat = track(new THREE.MeshBasicMaterial({ color: zone.lamp }));
  const lampGeo = zone.style === 'ruche'
    ? track(new THREE.SphereGeometry(0.35, 8, 6))
    : track(new THREE.BoxGeometry(1.6, 0.1, 0.5));
  const lamps = new THREE.InstancedMesh(lampGeo, lampMat, level.lights.length);
  level.lights.forEach((l, k) => {
    const y = zone.ceiling ? wallH - 0.08 : 3.2;
    lampAnchors.push(new THREE.Vector3(l.x, y - 0.4, l.z));
    tmpP.set(l.x, y, l.z);
    tmpM.compose(tmpP, tmpQ.identity(), tmpS.set(1, 1, 1));
    lamps.setMatrixAt(k, tmpM);
  });
  group.add(lamps);
  // Lampadaires en surface
  if (!zone.ceiling) {
    const poleGeo = track(new THREE.CylinderGeometry(0.08, 0.12, 3.2, 6));
    poleGeo.translate(0, 1.6, 0);
    const poleMat = track(new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.6 }));
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, level.lights.length);
    level.lights.forEach((l, k) => {
      tmpP.set(l.x + 0.6, 0, l.z);
      tmpM.compose(tmpP, tmpQ.identity(), tmpS.set(1, 1, 1));
      poles.setMatrixAt(k, tmpM);
    });
    group.add(poles);
  }

  const animated: LevelVisuals['animated'] = [];

  // --- Décor : consoles / cocons / antennes (non bloquant, collés aux murs)
  {
    const deco: { x: number; z: number; rotY: number }[] = [];
    for (const r of level.rooms) {
      for (let n = 0; n < 2; n++) {
        const side = rng.int(0, 3);
        const i = side < 2 ? rng.int(r.x, r.x + r.w - 1) : side === 2 ? r.x : r.x + r.w - 1;
        const j = side >= 2 ? rng.int(r.y, r.y + r.h - 1) : side === 0 ? r.y : r.y + r.h - 1;
        if (cellAt(level, i, j) !== Cell.Floor) continue;
        const cx = (i + 0.5) * CELL;
        const cz = (j + 0.5) * CELL;
        if (side === 0 && cellAt(level, i, j - 1) === Cell.Wall) deco.push({ x: cx, z: cz - CELL / 2 + 0.45, rotY: 0 });
        if (side === 1 && cellAt(level, i, j + 1) === Cell.Wall) deco.push({ x: cx, z: cz + CELL / 2 - 0.45, rotY: Math.PI });
        if (side === 2 && cellAt(level, i - 1, j) === Cell.Wall) deco.push({ x: cx - CELL / 2 + 0.45, z: cz, rotY: Math.PI / 2 });
        if (side === 3 && cellAt(level, i + 1, j) === Cell.Wall) deco.push({ x: cx + CELL / 2 - 0.45, z: cz, rotY: -Math.PI / 2 });
      }
    }
    if (deco.length) {
      let geo: THREE.BufferGeometry;
      let screenGeo: THREE.BufferGeometry;
      if (zone.style === 'ruche') {
        geo = track(new THREE.SphereGeometry(0.55, 7, 5));
        geo.scale(1, 1.6, 1);
        geo.translate(0, 0.9, 0);
        screenGeo = track(new THREE.SphereGeometry(0.25, 6, 4));
        screenGeo.translate(0, 1.0, 0.35);
      } else {
        geo = track(new THREE.BoxGeometry(1.4, 1.1, 0.6));
        geo.translate(0, 0.55, 0);
        screenGeo = track(new THREE.PlaneGeometry(1.1, 0.5));
        screenGeo.rotateX(-0.5);
        screenGeo.translate(0, 1.12, 0.12);
      }
      const decoMat = track(new THREE.MeshStandardMaterial({ color: zone.wallLine, roughness: 0.6, metalness: 0.4, flatShading: true }));
      const screenMat = track(new THREE.MeshBasicMaterial({ color: zone.neon2, side: THREE.DoubleSide }));
      const bodies = new THREE.InstancedMesh(geo, decoMat, deco.length);
      const screens = new THREE.InstancedMesh(screenGeo, screenMat, deco.length);
      deco.forEach((d, k) => {
        tmpP.set(d.x, 0, d.z);
        tmpQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), d.rotY);
        tmpM.compose(tmpP, tmpQ, tmpS.set(1, 1, 1));
        bodies.setMatrixAt(k, tmpM);
        screens.setMatrixAt(k, tmpM);
      });
      group.add(bodies, screens);
    }
  }

  // --- Sortie : plateforme d'ascenseur / portail
  const exitMesh = new THREE.Group();
  exitMesh.position.set(level.exit.x, 0, level.exit.z);
  const padGeo = track(new THREE.CylinderGeometry(1.5, 1.7, 0.15, 24));
  const padMat = track(new THREE.MeshStandardMaterial({ color: 0x111418, metalness: 0.8, roughness: 0.3 }));
  const pad = new THREE.Mesh(padGeo, padMat);
  pad.position.y = 0.075;
  const ringGeo = track(new THREE.TorusGeometry(1.5, 0.08, 6, 32));
  ringGeo.rotateX(Math.PI / 2);
  const exitRingMat = track(new THREE.MeshBasicMaterial({ color: 0x3dff8b }));
  const exitRing = new THREE.Mesh(ringGeo, exitRingMat);
  exitRing.position.y = 0.2;
  const beamGeo = track(new THREE.CylinderGeometry(1.3, 1.3, wallH, 24, 1, true));
  // faisceau : dégradé vertical (intense en bas, s'efface vers le haut)
  const bc = document.createElement('canvas');
  bc.width = 4;
  bc.height = 128;
  const bg = bc.getContext('2d')!;
  const grad = bg.createLinearGradient(0, 0, 0, 128);
  // alphaMap lit le canal vert : dégradé opaque du noir (haut) au blanc (bas)
  grad.addColorStop(0, '#000');
  grad.addColorStop(0.7, '#555');
  grad.addColorStop(1, '#fff');
  bg.fillStyle = grad;
  bg.fillRect(0, 0, 4, 128);
  const beamTex = track(new THREE.CanvasTexture(bc));
  const beamMat = track(new THREE.MeshBasicMaterial({ color: 0x3dff8b, alphaMap: beamTex, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const exitBeam = new THREE.Mesh(beamGeo, beamMat);
  exitBeam.position.y = wallH / 2;
  exitMesh.add(pad, exitRing, exitBeam);
  group.add(exitMesh);
  animated.push({ mesh: exitRing, kind: 'spin', phase: 0 });

  // --- Poussière / spores en suspension
  let dust: THREE.Points | null = null;
  {
    const n = zone.style === 'colonie' ? 1600 : 700;
    const pos = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      pos[k * 3] = rng.range(0, W);
      pos[k * 3 + 1] = rng.range(0.2, wallH);
      pos[k * 3 + 2] = rng.range(0, H);
    }
    const g = track(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const sprite = track(glowSprite(zone.style === 'ruche' ? '#9fffcf' : zone.style === 'colonie' ? '#ffb27a' : '#a0d8ff'));
    const m = track(new THREE.PointsMaterial({ size: 0.12, map: sprite, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    dust = new THREE.Points(g, m);
    dust.frustumCulled = false;
    group.add(dust);
  }

  const decor = buildDecor(level, zone, group, rng, track, dust);

  return {
    group,
    decor,
    exitMesh,
    exitBeam,
    exitRing,
    lampAnchors,
    animated,
    dust,
    sky,
    dispose() {
      for (const d of disposables) d.dispose();
      group.traverse(o => {
        if (o instanceof THREE.InstancedMesh) o.dispose();
      });
    },
  };
}
