import * as THREE from 'three';
import { BOSS_CEILING, CELL, Cell, bossRoomId, cellAt, ceilingAt, type Level } from './levelgen';
import type { ZoneDef } from '../data/zones';
import { Rng } from '../core/rng';
import { buildDecor, wallFaces, type Decor } from './decor';
import { crateTexture, floorTexture, glowSprite, overlayTexture, skyTexture, wallTexture } from './textures';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { themeById, type RoomTheme } from '../data/themes';
import { buildGore } from './gore';
import { buildCiteWalls } from './citeWalls';
import { buildGate, type Gate } from './gates';
import { archModel, centerModel, crateModel, pillarModel, propModel, propTextures, type MatKey, type Part } from './props';
import { buildPuitsShaft, holedFloorGeometry } from './puits';

export interface LevelVisuals {
  group: THREE.Group;
  exitMesh: THREE.Group;
  exitBeam: THREE.Mesh;
  exitRing: THREE.Mesh;
  lampAnchors: THREE.Vector3[];
  lampColors: THREE.Color[];
  animated: { mesh: THREE.Object3D; kind: 'spin' | 'pulse'; phase: number }[];
  dust: THREE.Points | null;
  sky: THREE.Texture | null;
  decor: Decor;
  /** Puits (v3.0) : enveloppe de l'impulsion (0–1) et de l'onde du signal (0–1). */
  setSignal(beat: number, wave: number): void;
  /** Puits : dissout la membrane de la niche `k` (level.secrets). */
  openSecret(k: number): void;
  /** Portes murales (zones à ciel ouvert) : sortie et arrivée. */
  exitGate?: Gate;
  entryGate?: Gate;
  dispose(): void;
}

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();
const tmpE = new THREE.Euler();
const UP = new THREE.Vector3(0, 1, 0);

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
  // arène du boss sous plafond : plafond relevé (BOSS_CEILING), murs et linteaux montés jusqu'à lui
  const arena = zone.ceiling ? bossRoomId(level) : -1;
  const inArena = (i: number, j: number) => arena >= 0 && i >= 0 && j >= 0 && i < level.w && j < level.h && level.roomOf[j * level.w + i] === arena;

  // --- Sol
  const floorTex = track(floorTexture(zone.style, zone.floor, zone.floorLine, seed));
  // Puits : sol percé au-dessus du vide central (UV en cases, texture répétée 1×1)
  floorTex.repeat.set(level.void ? 1 : level.w, level.void ? 1 : level.h);
  const floorMat = track(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.75, metalness: zone.style === 'station' ? 0.5 : 0.1 }));
  const floorGeo = track(level.void ? holedFloorGeometry(level) : new THREE.PlaneGeometry(W, H));
  if (!level.void) floorGeo.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  if (!level.void) floor.position.set(W / 2, 0, H / 2);
  group.add(floor);

  // --- Plafond
  if (zone.ceiling) {
    const ceilTex = track(floorTexture(zone.style, zone.wall, zone.wallLine, seed + 3));
    ceilTex.repeat.set(level.w, level.h);
    const ceilMat = track(new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.9, metalness: 0.2, color: 0x8899aa }));
    if (arena < 0) {
      const ceilGeo = track(new THREE.PlaneGeometry(W, H));
      ceilGeo.rotateX(Math.PI / 2);
      const ceil = new THREE.Mesh(ceilGeo, ceilMat);
      ceil.position.set(W / 2, wallH, H / 2);
      group.add(ceil);
    } else {
      // une dalle par case (texture répétée une fois par case), relevée au-dessus de l'arène
      const pos: number[] = [];
      const uv: number[] = [];
      const idx: number[] = [];
      for (let j = 0; j < level.h; j++)
        for (let i = 0; i < level.w; i++) {
          const y = inArena(i, j) ? BOSS_CEILING : wallH;
          const x0 = i * CELL, z0 = j * CELL, x1 = x0 + CELL, z1 = z0 + CELL;
          const b = pos.length / 3;
          pos.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1);
          uv.push(i / level.w, 1 - j / level.h, (i + 1) / level.w, 1 - j / level.h, (i + 1) / level.w, 1 - (j + 1) / level.h, i / level.w, 1 - (j + 1) / level.h);
          idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
        }
      const ceilGeo = track(new THREE.BufferGeometry());
      ceilGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      ceilGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      ceilGeo.setIndex(idx);
      ceilGeo.computeVertexNormals();
      group.add(new THREE.Mesh(ceilGeo, ceilMat));
    }
  } else {
    // ciel de surface
    // ciel en arrière-plan de scène : jamais coupé par le plan lointain de la caméra
    sky = track(skyTexture(zone.sky, zone.fog, seed, zone.style, zone.day));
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
    const outMat = track(new THREE.MeshStandardMaterial({ color: zone.style === 'cite' ? 0x24221e : zone.style === 'puits' ? 0x120c18 : 0x3a2418, roughness: 1, flatShading: true }));
    const out = new THREE.Mesh(outGeo, outMat);
    out.position.set(W / 2, -0.02, H / 2);
    // Puits : pas de terrain sous la carte (il boucherait le vide central)
    if (zone.style !== 'puits') group.add(out);
  }

  // --- Murs (seulement les cases solides visibles)
  const wallTex = track(wallTexture(zone.style, zone.wall, zone.wallLine, zone.neon, seed + 1));
  const wallMat = track(new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.8, metalness: zone.style === 'station' ? 0.45 : 0.15, flatShading: zone.style === 'ruche' }));
  const visibleWalls: { i: number; j: number }[] = [];
  for (let j = 0; j < level.h; j++)
    for (let i = 0; i < level.w; i++) {
      if (cellAt(level, i, j) !== Cell.Wall) continue;
      if (level.secrets?.some(q => q.i === i && q.j === j)) continue; // membrane du Puits (puits.ts)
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
  const wallHeights = new Float32Array(visibleWalls.length);
  visibleWalls.forEach((c, k) => {
    let hgt = wallH;
    // murs de l'arène relevée : jusqu'au plafond haut
    let nearArena = false;
    for (let dj = -1; dj <= 1 && !nearArena; dj++) for (let di = -1; di <= 1; di++) if (inArena(c.i + di, c.j + dj)) nearArena = true;
    if (nearArena) hgt = BOSS_CEILING;
    else if (zone.style === 'colonie') hgt = wallH * (0.85 + rng.next() * 0.9);
    // Cité : la plupart des murs sont des façades ; certaines montent en tours (la ville verticale)
    else if (zone.style === 'cite') hgt = wallH * (rng.chance(0.14) ? 1.6 + rng.next() * 1.6 : 1 + rng.next() * 0.25);
    // Puits : parois hautes et inégales (on est au fond d'une gorge), quelques aiguilles
    else if (zone.style === 'puits') hgt = wallH * (rng.chance(0.1) ? 2.2 + rng.next() * 1.4 : 1.3 + rng.next() * 0.7);
    wallHeights[k] = hgt;
    tmpS.set(1, hgt, 1);
    tmpP.set((c.i + 0.5) * CELL, 0, (c.j + 0.5) * CELL);
    tmpM.compose(tmpP, tmpQ.identity(), tmpS);
    walls.setMatrixAt(k, tmpM);
  });
  group.add(walls);
  // linteaux : au-dessus de chaque ouverture de l'arène, un pan de mur entre le plafond bas et le haut
  if (arena >= 0) {
    const lintels: THREE.BufferGeometry[] = [];
    const lh = BOSS_CEILING - wallH;
    for (let j = 0; j < level.h; j++)
      for (let i = 0; i < level.w; i++) {
        if (!inArena(i, j)) continue;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const ni = i + di, nj = j + dj;
          if (inArena(ni, nj) || cellAt(level, ni, nj) === Cell.Wall) continue;
          const g = new THREE.BoxGeometry(di ? 0.3 : CELL, lh, dj ? 0.3 : CELL);
          g.translate((i + 0.5 + di * 0.5) * CELL, wallH + lh / 2, (j + 0.5 + dj * 0.5) * CELL);
          lintels.push(g);
        }
      }
    if (lintels.length) {
      const lg = track(mergeGeometries(lintels));
      for (const g of lintels) g.dispose();
      group.add(new THREE.Mesh(lg, wallMat));
    }
  }

  // Cité : corniche massive au sommet de chaque mur, fenêtres éclairées sur les tours
  const citeUpdate = zone.style === 'cite' ? buildCiteWalls(level, group, visibleWalls, wallHeights, wallH, zone, rng, track) : null;

  // Ruche (et Puits) : rochers organiques en saillie le long des murs
  if (zone.style === 'ruche' || zone.style === 'puits') {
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

  // --- Thèmes de salle : matériaux, modèles instanciés par (modèle, thème)
  const style = zone.style;
  const themeOfRoom = (rid: number): RoomTheme | null => (rid >= 0 ? themeById(style, level.rooms[rid]?.theme) : null);
  const themeAt = (i: number, j: number) => themeOfRoom(level.roomOf[j * level.w + i]);
  // teinte des murs selon la salle voisine
  {
    const col = new THREE.Color();
    visibleWalls.forEach((c, k) => {
      let th = themeAt(c.i, c.j);
      for (let dj = -1; dj <= 1 && !th; dj++)
        for (let di = -1; di <= 1 && !th; di++) {
          const ni = c.i + di;
          const nj = c.j + dj;
          if (ni >= 0 && nj >= 0 && ni < level.w && nj < level.h) th = themeAt(ni, nj);
        }
      walls.setColorAt(k, col.set(th?.tint ?? '#ffffff'));
    });
    if (walls.instanceColor) walls.instanceColor.needsUpdate = true;
  }
  const crateTex = track(crateTexture(zone.style, zone.wallLine, zone.neon2));
  const matCache = new Map<string, THREE.Material>();
  const blinkMats: THREE.MeshBasicMaterial[] = [];
  const pulseMats: { m: THREE.Material & { opacity: number }; base: number }[] = [];
  const material = (key: MatKey, th: RoomTheme | null): THREE.Material => {
    const accent = th?.accent ?? zone.neon;
    const id = `${key}|${accent}`;
    const hit = matCache.get(id);
    if (hit) return hit;
    let m: THREE.Material;
    const PTX = propTextures();
    switch (key) {
      case 'body': m = new THREE.MeshStandardMaterial({ map: PTX.body, color: zone.wallLine, roughness: 0.5, metalness: 0.5, flatShading: true }); break;
      case 'dark': m = new THREE.MeshStandardMaterial({ map: PTX.dark, color: 0x343a46, roughness: 0.6, metalness: 0.5, flatShading: true }); break;
      case 'accent': m = new THREE.MeshBasicMaterial({ color: accent }); break;
      case 'blink': {
        const b = new THREE.MeshBasicMaterial({ color: accent });
        blinkMats.push(b);
        m = b;
        break;
      }
      case 'screen': m = new THREE.MeshBasicMaterial({ color: new THREE.Color(accent).multiplyScalar(0.55), side: THREE.DoubleSide }); break;
      case 'glass': m = new THREE.MeshStandardMaterial({ color: 0x9fd0ff, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }); break;
      case 'fluid': {
        const f = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        pulseMats.push({ m: f, base: 0.3 });
        m = f;
        break;
      }
      case 'additive': {
        const f = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        pulseMats.push({ m: f, base: 0.22 });
        m = f;
        break;
      }
      case 'crystal': m = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.1, flatShading: true, transparent: true, opacity: 0.88 }); break;
      case 'plant': m = new THREE.MeshStandardMaterial({ map: PTX.plant, color: style === 'colonie' ? 0x6a7a2c : 0x2f7a3c, roughness: 0.8, flatShading: true }); break;
      case 'bone': m = new THREE.MeshStandardMaterial({ map: PTX.bone, color: 0xd2c6a8, roughness: 0.85, flatShading: true }); break;
      case 'organic': m = new THREE.MeshStandardMaterial({ map: PTX.organic, color: new THREE.Color(zone.wall).multiplyScalar(1.6), roughness: 0.9, flatShading: true }); break;
      case 'soil': m = new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 1 }); break;
      case 'crate': m = new THREE.MeshStandardMaterial({ map: crateTex, roughness: 0.7, metalness: 0.3 }); break;
      default: m = wallMat;
    }
    if (m !== wallMat) track(m);
    matCache.set(id, m);
    return m;
  };
  type Placement = { x: number; z: number; rotY: number; s?: number };
  const groups = new Map<string, { parts: Part[]; th: RoomTheme | null; list: Placement[] }>();
  const partCache = new Map<string, Part[]>();
  const placeModel = (kind: string, build: () => Part[], th: RoomTheme | null, pl: Placement) => {
    const key = `${kind}|${th?.accent ?? '-'}`;
    let gr = groups.get(key);
    if (!gr) {
      let parts = partCache.get(kind);
      if (!parts) {
        parts = build();
        for (const q of parts) track(q.geo);
        partCache.set(kind, parts);
      }
      gr = { parts, th, list: [] };
      groups.set(key, gr);
    }
    gr.list.push(pl);
  };

  // --- Piliers et caisses (modèle selon le thème de la salle)
  for (let j = 0; j < level.h; j++)
    for (let i = 0; i < level.w; i++) {
      const c = cellAt(level, i, j);
      if (c !== Cell.Pillar && c !== Cell.Crate) continue;
      const th = themeAt(i, j);
      const at = { x: (i + 0.5) * CELL, z: (j + 0.5) * CELL, rotY: (((i * 7 + j * 13) % 4) * Math.PI) / 2 };
      if (c === Cell.Pillar) {
        const m = th?.pillar ?? 'column';
        placeModel(`p:${m}`, () => pillarModel(m, wallH), th, at);
      } else {
        const m = th?.crate ?? 'crate';
        placeModel(`c:${m}`, () => crateModel(m), th, { ...at, rotY: m === 'crate' ? (rng.next() - 0.5) * 0.08 : at.rotY });
      }
    }

  // --- Accessoires muraux des salles thématiques
  const faces = wallFaces(level);
  level.obstacles = [];
  const footprint = new Map<string, THREE.Box3 | null>();
  for (const f of faces) {
    const th = themeOfRoom(f.room);
    if (!th || !th.props.length || !rng.chance(0.2)) continue;
    const m = th.props[rng.int(0, th.props.length - 1)];
    // pas d'accessoire sur un pad de tyrolienne
    if ((level.ziplines ?? []).some(z => [z.a, z.b].some(e => Math.hypot(e.x - (f.x + f.nx * 2), e.z - (f.z + f.nz * 2)) < 1))) continue;
    placeModel(`w:${m}`, () => propModel(m, wallH), th, { x: f.x, z: f.z, rotY: f.rotY });
    (level.wallClutter ??= []).push({ x: f.x, z: f.z });
    // collision : emprise au sol des accessoires qui dépassent du mur (lits, casiers, bacs…)
    if (!footprint.has(m)) {
      const box = new THREE.Box3();
      for (const q of partCache.get(`w:${m}`) ?? []) {
        q.geo.computeBoundingBox();
        // seules les pièces qui partent du sol gênent le passage
        if (q.geo.boundingBox!.min.y < 1.0) box.union(q.geo.boundingBox!);
      }
      footprint.set(m, !box.isEmpty() && box.max.z > 0.25 && box.max.y > 0.35 ? box : null);
    }
    const b = footprint.get(m);
    if (!b) continue;
    const c = Math.cos(f.rotY);
    const s = Math.sin(f.rotY);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [lx, lz] of [[b.min.x, 0], [b.max.x, 0], [b.min.x, b.max.z], [b.max.x, b.max.z]]) {
      const wx = f.x + lx * c + lz * s;
      const wz = f.z - lx * s + lz * c;
      x0 = Math.min(x0, wx);
      x1 = Math.max(x1, wx);
      z0 = Math.min(z0, wz);
      z1 = Math.max(z1, wz);
    }
    level.obstacles.push({ x0, z0, x1, z1, h: b.max.y });
  }

  // --- Élément central (salles de combat et de ravitaillement sans téléporteur)
  for (const r of level.rooms) {
    const th = themeOfRoom(r.id);
    if (!th || th.center === 'none' || (r.type !== 'combat' && r.type !== 'loot')) continue;
    const ci = Math.floor(r.x + r.w / 2);
    const cj = Math.floor(r.y + r.h / 2);
    const x = (ci + 0.5) * CELL;
    const z = (cj + 0.5) * CELL;
    if (level.teleporters.some(t => Math.abs(t.x - x) < 1 && Math.abs(t.z - z) < 1)) continue;
    if (Math.abs(level.exit.x - x) < 1 && Math.abs(level.exit.z - z) < 1) continue;
    placeModel(`m:${th.center}`, () => centerModel(th.center, wallH), th, { x, z, rotY: 0 });
  }

  // --- Arches rythmant les couloirs droits
  const doorSet = new Set(level.doors.map(d => d.j * level.w + d.i));
  for (let j = 1; j < level.h - 1; j++)
    for (let i = 1; i < level.w - 1; i++) {
      const k = j * level.w + i;
      if (cellAt(level, i, j) !== Cell.Floor || level.roomOf[k] !== -1 || doorSet.has(k) || (i * 3 + j * 5) % 4 !== 0) continue;
      const wallX = cellAt(level, i - 1, j) === Cell.Wall && cellAt(level, i + 1, j) === Cell.Wall;
      const wallZ = cellAt(level, i, j - 1) === Cell.Wall && cellAt(level, i, j + 1) === Cell.Wall;
      if (wallX === wallZ) continue;
      placeModel('arch', () => archModel(style, wallH), null, { x: (i + 0.5) * CELL, z: (j + 0.5) * CELL, rotY: wallX ? 0 : Math.PI / 2 });
    }

  for (const gr of groups.values())
    for (const part of gr.parts) {
      const m = new THREE.InstancedMesh(part.geo, material(part.mat, gr.th), gr.list.length);
      gr.list.forEach((pl, k) => {
        tmpP.set(pl.x, 0, pl.z);
        tmpQ.setFromAxisAngle(UP, pl.rotY);
        tmpM.compose(tmpP, tmpQ, tmpS.setScalar(pl.s ?? 1));
        m.setMatrixAt(k, tmpM);
      });
      group.add(m);
    }

  // --- Revêtements de sol par salle (une géométrie fusionnée par type)
  {
    const byKind = new Map<string, { th: RoomTheme; geos: THREE.BufferGeometry[] }>();
    for (const r of level.rooms) {
      const th = themeOfRoom(r.id);
      if (!th || th.floor === 'none') continue;
      const g = new THREE.PlaneGeometry(r.w * CELL - 0.1, r.h * CELL - 0.1);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * r.w, uv.getY(k) * r.h);
      g.rotateX(-Math.PI / 2);
      g.translate((r.x + r.w / 2) * CELL, 0.012, (r.y + r.h / 2) * CELL);
      const key = `${th.floor}|${th.accent}`;
      if (!byKind.has(key)) byKind.set(key, { th, geos: [] });
      byKind.get(key)!.geos.push(g);
    }
    for (const { th, geos } of byKind.values()) {
      const geo = track(mergeGeometries(geos)!);
      for (const g of geos) g.dispose();
      const tex = track(overlayTexture(th.floor, th.accent));
      const alpha = th.floor === 'moss' || th.floor === 'acid' || th.floor === 'sand';
      const mat = track(th.floor === 'acid'
        ? new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
        : new THREE.MeshStandardMaterial({ map: tex, transparent: alpha, depthWrite: !alpha, roughness: 0.7, metalness: th.floor === 'grate' || th.floor === 'plates' ? 0.6 : 0.15, polygonOffset: true, polygonOffsetFactor: -2 }));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 1;
      group.add(mesh);
    }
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
  const stripMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const stripCol = new THREE.Color();
  const placeStrips = (list: Strip[], y: number) => {
    const m = new THREE.InstancedMesh(stripGeo, stripMat, Math.max(1, list.length));
    m.count = list.length;
    list.forEach((s, k) => {
      tmpP.set(s.x, y, s.z);
      tmpQ.setFromAxisAngle(UP, s.rotY);
      tmpM.compose(tmpP, tmpQ, tmpS.set(1, 1, 1));
      m.setMatrixAt(k, tmpM);
      // salles thématiques : couleur d'accent ; couloirs : néon de zone
      m.setColorAt(k, stripCol.set(themeOfRoom(s.room)?.accent ?? (s.room >= 0 && s.room % 3 === 0 ? zone.neon2 : zone.neon)));
    });
    group.add(m);
  };
  placeStrips(strips, 0.25);
  if (zone.style === 'station') placeStrips(strips.filter((_, k) => k % 3 === 0), wallH - 0.5);

  // --- Lampes (repères des lumières dynamiques)
  const lampAnchors: THREE.Vector3[] = [];
  const lampColors: THREE.Color[] = [];
  const lampMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const lampGeo = zone.style === 'ruche' || zone.style === 'cite' || zone.style === 'puits'
    ? track(new THREE.SphereGeometry(0.35, 8, 6))
    : track(new THREE.BoxGeometry(1.6, 0.1, 0.5));
  const lamps = new THREE.InstancedMesh(lampGeo, lampMat, level.lights.length);
  level.lights.forEach((l, k) => {
    const y = zone.ceiling ? ceilingAt(level, wallH, l.x, l.z) - 0.08 : 3.2;
    // la lumière reste à la hauteur ordinaire (sa portée est réglée pour elle), même sous le plafond relevé
    lampAnchors.push(new THREE.Vector3(l.x, Math.min(y, zone.ceiling ? wallH - 0.08 : y) - 0.4, l.z));
    const lc = new THREE.Color(themeOfRoom(l.room)?.light ?? zone.lamp);
    lampColors.push(lc);
    tmpP.set(l.x, y, l.z);
    tmpM.compose(tmpP, tmpQ.identity(), tmpS.set(1, 1, 1));
    lamps.setMatrixAt(k, tmpM);
    lamps.setColorAt(k, lc);
  });
  group.add(lamps);
  // --- Faisceaux de lumière sous les lampes : cônes additifs en dégradé (poussière en suspension)
  {
    const top = zone.ceiling ? wallH - 0.15 : 3.1;
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 64;
    const g2 = c.getContext('2d')!;
    const lg = g2.createLinearGradient(0, 0, 0, 64);
    lg.addColorStop(0, 'rgb(255,255,255)');
    lg.addColorStop(0.35, 'rgb(120,120,120)');
    lg.addColorStop(1, 'rgb(0,0,0)');
    g2.fillStyle = lg;
    g2.fillRect(0, 0, 4, 64);
    const shaftTex = track(new THREE.CanvasTexture(c));
    const shaftGeo = track(new THREE.CylinderGeometry(zone.style === 'ruche' ? 0.3 : 0.6, zone.style === 'ruche' ? 1.4 : 2.1, top, 14, 1, true));
    shaftGeo.translate(0, -top / 2, 0);
    const shaftMat = track(new THREE.MeshBasicMaterial({ alphaMap: shaftTex, transparent: true, opacity: zone.style === 'colonie' ? 0.07 : 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const shafts = new THREE.InstancedMesh(shaftGeo, shaftMat, Math.max(1, level.lights.length));
    shafts.count = level.lights.length;
    level.lights.forEach((l, k) => {
      const ty = zone.ceiling ? ceilingAt(level, wallH, l.x, l.z) - 0.15 : top;
      tmpP.set(l.x, ty, l.z);
      tmpM.compose(tmpP, tmpQ.identity(), tmpS.set(1, ty / top, 1));
      shafts.setMatrixAt(k, tmpM);
      shafts.setColorAt(k, lampColors[k]);
    });
    shafts.renderOrder = 2;
    shafts.name = 'gfx-shafts';
    group.add(shafts);
  }
  // Lampadaires en surface (au Puits, les lueurs flottent : pas de poteau)
  if (!zone.ceiling && zone.style !== 'puits') {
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
    for (const d of deco) (level.wallClutter ??= []).push({ x: d.x, z: d.z });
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
  const exitRingMat = track(new THREE.MeshBasicMaterial({ color: level.exitColor ?? 0x3dff8b }));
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
  const beamMat = track(new THREE.MeshBasicMaterial({ color: level.exitColor ?? 0x3dff8b, alphaMap: beamTex, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const exitBeam = new THREE.Mesh(beamGeo, beamMat);
  exitBeam.position.y = wallH / 2;
  let exitGate: Gate | undefined;
  let entryGate: Gate | undefined;
  let ring: THREE.Mesh = exitRing;
  let beam: THREE.Mesh = exitBeam;
  if (level.exitDoor) {
    // porte murale : le voyant et la lueur du passage remplacent l'anneau et le faisceau
    exitGate = buildGate(zone.style, level.exitDoor, track, level.exitColor ?? 0x3dff8b);
    group.add(exitGate.group);
    ring = exitGate.status;
    beam = exitGate.glow;
    exitMesh.visible = false;
  } else {
    exitMesh.add(pad, exitRing, exitBeam);
    animated.push({ mesh: exitRing, kind: 'spin', phase: 0 });
  }
  group.add(exitMesh);
  if (level.entryDoor) {
    entryGate = buildGate(zone.style, level.entryDoor, track, 0x8a94a6);
    entryGate.setOpen(1);
    group.add(entryGate.group);
  }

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
    const sprite = track(glowSprite(zone.style === 'ruche' ? '#9fffcf' : zone.style === 'colonie' ? '#ffb27a' : zone.style === 'puits' ? '#ffb8dc' : '#a0d8ff'));
    const m = track(new THREE.PointsMaterial({ size: 0.12, map: sprite, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    dust = new THREE.Points(g, m);
    dust.frustumCulled = false;
    group.add(dust);
  }

  const decor = buildDecor(level, zone, group, rng, track, dust);
  // Puits : le conduit central, qui bat au rythme du signal (enveloppes posées par la partie)
  const shaft = zone.style === 'puits' ? buildPuitsShaft(level, zone, group, new Rng(seed ^ 0x5e1f), track, wallTex) : null;
  const sig = { beat: 0, wave: 0 };
  // traces de l'abandon : sang et cadavres (tirage séparé)
  if (!level.clean) buildGore({ level, style, group, rng: new Rng(seed ^ 0x6b1d), track, themeOfRoom });
  // animation des matériaux de thème : voyants clignotants, fluides pulsants
  const baseUpdate = decor.update.bind(decor);
  const blinkBase = blinkMats.map(m => m.color.clone());
  decor.update = (t, dt, eye) => {
    baseUpdate(t, dt, eye);
    citeUpdate?.(t);
    shaft?.update(t, sig.beat, sig.wave);
    blinkMats.forEach((m, k) => m.color.copy(blinkBase[k]).multiplyScalar(Math.sin(t * (5 + k * 1.3) + k) > 0.2 ? 1 : 0.15));
    for (const p of pulseMats) p.m.opacity = p.base * (0.75 + 0.25 * Math.sin(t * 1.6));
  };

  return {
    group,
    decor,
    openSecret(k: number) {
      shaft?.openSecret(k);
    },
    setSignal(beat: number, wave: number) {
      sig.beat = beat;
      sig.wave = wave;
    },
    exitMesh,
    exitBeam: beam,
    exitRing: ring,
    exitGate,
    entryGate,
    lampAnchors,
    lampColors,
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
