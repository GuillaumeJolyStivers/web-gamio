// Rendu du quartier « centre-ville néon », construit à partir de la disposition
// générée par la simulation (sim/city.ts). Style « PS2 remasterisé » : détail
// dans les textures (façades, devantures, enseignes), formes travaillées pour le
// mobilier urbain, néons et cônes de lumière, peu d'appels de dessin (géométries
// fusionnées, instances, atlas).

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { type CityLayout, type Lot, type Prop } from '../sim/city';
import { createRng } from '../sim/dmath';
import {
  BLADE_NAMES, SIGN_NAMES, STOREFRONT_VARIANTS, billboardAtlas, pavementTexture, signAtlas, signUV, storefrontAtlas,
} from './cityTextures';
import { buildSky } from './environment';
import {
  asphaltTextures, beamTexture, coneTexture, facadeTextures, foliageTexture, glowTexture, type FacadeStyle,
} from './textures';

const SODIUM = new THREE.Color('#ffb15c');
const flat = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);

export interface CityVisual {
  group: THREE.Group;
  asphaltRoughness: THREE.Texture;
  /** Taille du sol (pour la chaussée mouillée). */
  groundSize: number;
  groundRepeat: number;
  /** Anime les feux tricolores. */
  update(time: number): void;
}

// ---------------------------------------------------------------------------
// Petit constructeur de quads fusionnés (devantures, enseignes, panneaux).

class QuadBatch {
  private readonly pos: number[] = [];
  private readonly uv: number[] = [];
  private readonly nrm: number[] = [];

  /**
   * Quad centré en c, axe horizontal r (unitaire), hauteur selon y, normale n.
   * uv = [u0, v0, u1, v1].
   */
  add(c: THREE.Vector3, r: THREE.Vector3, n: THREE.Vector3, w: number, h: number, uv: [number, number, number, number], up = new THREE.Vector3(0, 1, 0)): void {
    const hw = w / 2, hh = h / 2;
    const p = (sx: number, sy: number) => [c.x + r.x * hw * sx + up.x * hh * sy, c.y + r.y * hw * sx + up.y * hh * sy, c.z + r.z * hw * sx + up.z * hh * sy];
    const [u0, v0, u1, v1] = uv;
    const quad = [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, -1, u0, v0], [1, 1, u1, v1], [-1, 1, u0, v1]];
    for (const [sx, sy, u, v] of quad) {
      this.pos.push(...p(sx, sy));
      this.uv.push(u, v);
      this.nrm.push(n.x, n.y, n.z);
    }
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    return g;
  }

  get empty(): boolean {
    return this.pos.length === 0;
  }
}

/** Façade d'un immeuble donnant sur la rue : centre, droite du passant, normale, longueur. */
function frontFaces(l: Lot): { c: THREE.Vector3; r: THREE.Vector3; n: THREE.Vector3; len: number }[] {
  if (!l.front) return [];
  const vx = -l.uz, vz = l.ux;
  const n = new THREE.Vector3(vx * l.front, 0, vz * l.front);
  const c = new THREE.Vector3(l.cx + n.x * (l.d / 2), 0, l.cz + n.z * (l.d / 2));
  // Droite d'un passant qui regarde la façade depuis la rue : (nz, 0, -nx).
  const r = new THREE.Vector3(n.z, 0, -n.x);
  return [{ c, r, n, len: l.w }];
}

/** Remappe les UV d'une boîte en coordonnées monde (tuiles de `tile` mètres). */
function worldUV(g: THREE.BufferGeometry, tile: number): void {
  const pos = g.attributes.position as THREE.BufferAttribute;
  const nrm = g.attributes.normal as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i));
    if (ny > 0.5) uv.setXY(i, x / tile, z / tile);
    else if (nx > 0.5) uv.setXY(i, z / tile, y / tile);
    else uv.setXY(i, x / tile, y / tile);
  }
}

export function buildCity(city: CityLayout): CityVisual {
  const root = new THREE.Group();
  root.name = 'city';

  // ---- Sol : dalles de trottoir partout, la chaussée est posée dessus ----
  const groundSize = 1600;
  const groundRepeat = 55;
  const pave = pavementTexture();
  pave.repeat.set(groundSize / 3, groundSize / 3);
  // Le sol est 3 cm sous la chaussée (et repoussé en profondeur) : pas de scintillement au loin.
  const land = new THREE.Mesh(new THREE.PlaneGeometry(groundSize, groundSize), new THREE.MeshStandardMaterial({
    map: pave, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4,
  }));
  land.rotation.x = -Math.PI / 2;
  land.position.y = -0.03;
  land.receiveShadow = true;
  root.add(land);

  // ---- Chaussées : rubans qui suivent les courbes + carrefours arrondis ----
  const asphalt = asphaltTextures();
  const tile = groundSize / groundRepeat; // mètres par tuile de bitume
  const asphaltMat = new THREE.MeshStandardMaterial({ map: asphalt.map, roughnessMap: asphalt.roughness, roughness: 0.9, envMapIntensity: 0.6 });
  asphalt.map.repeat.set(1, 1);
  asphalt.roughness.repeat.set(1, 1);
  const roadGeos: THREE.BufferGeometry[] = [];
  const ROAD_Y = 0;
  for (const r of city.roads) {
    const n = r.points.length, hw = r.width / 2;
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    const count = r.closed ? n + 1 : n;
    for (let k = 0; k < count; k++) {
      const p = r.points[k % n], t = r.tangents[k % n];
      const vx = -t.z, vz = t.x;
      for (const side of [-1, 1]) {
        const x = p.x + vx * hw * side, z = p.z + vz * hw * side;
        pos.push(x, ROAD_Y, z);
        uv.push(x / tile, z / tile);
      }
      if (k > 0) {
        const a0 = (k - 1) * 2, b0 = k * 2;
        idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    // Orientation : normales vers le haut.
    const nrm = g.attributes.normal as THREE.BufferAttribute;
    if (nrm.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) { const tmp = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = tmp; } g.setIndex(idx); }
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill(0).flatMap(() => [0, 1, 0]), 3));
    roadGeos.push(flat(g));
  }
  const disc = (x: number, z: number, radius: number, y = ROAD_Y) => {
    const g = new THREE.CircleGeometry(radius, 40);
    g.rotateX(-Math.PI / 2);
    g.translate(x, y, z);
    const pa = g.attributes.position as THREE.BufferAttribute;
    const ua = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) ua.setXY(i, pa.getX(i) / tile, pa.getZ(i) / tile);
    return flat(g);
  };
  for (const j of city.junctions) roadGeos.push(disc(j.x, j.z, j.r));
  const drift = city.pads.find((p) => p.kind === 'drift')!;
  roadGeos.push(disc(drift.x, drift.z, drift.r));
  const roads = new THREE.Mesh(mergeGeometries(roadGeos), asphaltMat);
  roads.receiveShadow = true;
  root.add(roads);

  // ---- Bordures de trottoir : le long des chaussées, coupées aux carrefours ----
  root.add(buildCurbs(city));

  // ---- Îlot du rond-point (dalle surélevée) ----
  const island = city.pads.find((p) => p.kind === 'island')!;
  const slab = new THREE.CylinderGeometry(island.r, island.r, 0.18, 48);
  slab.translate(island.x, 0.09, island.z);
  worldUV(slab, 3);
  const islandMesh = new THREE.Mesh(slab, new THREE.MeshStandardMaterial({ map: pave, roughness: 0.8 }));
  islandMesh.receiveShadow = true;
  root.add(islandMesh);

  // ---- Marquages au sol ----
  root.add(buildMarkings(city));

  // ---- Immeubles ----
  root.add(buildBuildings(city));

  // ---- Mobilier urbain ----
  const props = buildProps(city);
  root.add(props.group);

  // ---- Décor lointain et ciel ----
  root.add(buildDistantSkyline(city));
  root.add(buildSky());

  const wetMask = asphaltTextures().roughness;
  wetMask.repeat.set(1, 1);
  return { group: root, asphaltRoughness: wetMask, groundSize, groundRepeat, update: props.update };
}

// ---------------------------------------------------------------------------

function buildMarkings(city: CityLayout): THREE.Group {
  const group = new THREE.Group();
  type Mark = { x: number; z: number; ang: number; w: number; l: number };
  const white: Mark[] = [];
  const yellow: Mark[] = [];
  const nearJunction = (x: number, z: number, margin: number) =>
    city.junctions.some((j) => (x - j.x) ** 2 + (z - j.z) ** 2 < (j.r + margin) ** 2);

  for (const r of city.roads) {
    const n = r.points.length, hw = r.width / 2;
    const segs = r.closed ? n : n - 1;
    const big = r.kind === 'boulevard' || r.kind === 'avenue';
    for (let i = 0; i < segs; i++) {
      const a = r.points[i], b = r.points[(i + 1) % n];
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      if (nearJunction(mx, mz, 1.5)) continue;
      const dx = b.x - a.x, dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      const ang = Math.atan2(dx, dz);
      const vx = -dz / len, vz = dx / len;
      const line = (arr: Mark[], off: number, w: number, l = len + 0.05) =>
        arr.push({ x: mx + vx * off, z: mz + vz * off, ang, w, l });
      line(white, hw - 0.55, 0.13);
      line(white, -hw + 0.55, 0.13);
      if (big) {
        line(yellow, 0.2, 0.14);
        line(yellow, -0.2, 0.14);
        if (i % 3 === 0) { line(white, hw / 2, 0.13, len * 1.2); line(white, -hw / 2, 0.13, len * 1.2); }
      } else if (i % 3 === 0) {
        line(white, 0, 0.13, len * 1.1);
      }
    }
  }
  // Passages piétons à l'entrée des carrefours équipés de feux.
  for (const j of city.junctions) {
    if (!j.signals) continue;
    for (const link of j.links) {
      const r = city.roads[link.road];
      const n = r.points.length, hw = r.width / 2;
      for (const dir of [-1, 1]) {
        if (!r.closed && (link.index + dir < 0 || link.index + dir >= n)) continue;
        const k = Math.round((j.r + 2.2) / 3);
        const idx = r.closed ? (link.index + dir * k + n * 4) % n : link.index + dir * k;
        if (idx < 0 || idx >= n) continue;
        const p = r.points[idx], t = r.tangents[idx];
        const ang = Math.atan2(t.x, t.z);
        for (let o = -hw + 1; o <= hw - 1; o += 1.1) {
          white.push({ x: p.x - t.z * o, z: p.z + t.x * o, ang, w: 0.55, l: 3 });
        }
      }
    }
  }
  // Aire de glisse : grand cercle peint et point central.
  const drift = city.pads.find((p) => p.kind === 'drift')!;
  for (let k = 0; k < 64; k++) {
    const a = (k / 64) * Math.PI * 2, b = ((k + 1) / 64) * Math.PI * 2;
    for (const [rad, arr] of [[drift.r - 2, white], [14, yellow]] as const) {
      const ax = drift.x + Math.cos(a) * rad, az = drift.z + Math.sin(a) * rad;
      const bx = drift.x + Math.cos(b) * rad, bz = drift.z + Math.sin(b) * rad;
      arr.push({ x: (ax + bx) / 2, z: (az + bz) / 2, ang: Math.atan2(bx - ax, bz - az), w: 0.25, l: Math.hypot(bx - ax, bz - az) + 0.05 });
    }
  }

  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const yAxis = new THREE.Vector3(0, 1, 0);
  for (const [arr, color, y] of [[white, 0xb8b6aa, 0.012], [yellow, 0xd9a521, 0.013]] as const) {
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.55 }), arr.length);
    arr.forEach((mk, i) => {
      q.setFromAxisAngle(yAxis, mk.ang);
      m.compose(new THREE.Vector3(mk.x, y, mk.z), q, new THREE.Vector3(mk.w, 1, mk.l));
      mesh.setMatrixAt(i, m);
    });
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

/** Bordures : le long de chaque bord de chaussée, sauf là où il est dans une autre chaussée. */
function buildCurbs(city: CityLayout): THREE.Mesh {
  const grid = city.collision.grid;
  /** Vrai si le point est franchement à l'intérieur de la zone roulable. */
  const inside = (x: number, z: number): boolean => {
    let best = Infinity;
    grid.forEachNear(x, z, 2,
      (l) => {
        const dx = l.bx - l.ax, dz = l.bz - l.az;
        const len2 = dx * dx + dz * dz;
        let t = len2 > 0 ? ((x - l.ax) * dx + (z - l.az) * dz) / len2 : 0;
        t = Math.max(0, Math.min(1, t));
        best = Math.min(best, Math.hypot(x - (l.ax + dx * t), z - (l.az + dz * t)) - l.hw);
      },
      (c) => { best = Math.min(best, Math.hypot(x - c.x, z - c.z) - c.r); },
      () => {},
    );
    return best < -0.25;
  };
  const pos: number[] = [];
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
  };
  const H = 0.15, W = 0.3;
  /** Bordure le long d'une polyligne d'arêtes, normale extérieure (ox, oz) par point. */
  const strip = (pts: { x: number; z: number; ox: number; oz: number }[], closed: boolean) => {
    const n = pts.length;
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      if (inside(a.x, a.z) || inside(b.x, b.z)) continue;
      const v = (p: typeof a, off: number, y: number) => new THREE.Vector3(p.x + p.ox * off, y, p.z + p.oz * off);
      // Face côté chaussée, puis dessus.
      quad(v(a, 0, 0), v(b, 0, 0), v(b, 0, H), v(a, 0, H));
      quad(v(a, 0, H), v(b, 0, H), v(b, W, H), v(a, W, H));
    }
  };
  for (const r of city.roads) {
    const hw = r.width / 2;
    for (const side of [-1, 1]) {
      strip(r.points.map((p, i) => {
        const t = r.tangents[i];
        const ox = -t.z * side, oz = t.x * side;
        return { x: p.x + ox * hw, z: p.z + oz * hw, ox, oz };
      }), r.closed);
    }
  }
  for (const c of [...city.junctions.map((j) => ({ x: j.x, z: j.z, r: j.r })), ...city.pads.filter((p) => p.kind === 'drift')]) {
    const pts = [];
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * Math.PI * 2;
      pts.push({ x: c.x + Math.cos(a) * c.r, z: c.z + Math.sin(a) * c.r, ox: Math.cos(a), oz: Math.sin(a) });
    }
    strip(pts, true);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // Les faces peuvent être dans un sens ou l'autre selon le côté : double face.
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x8f8c86, roughness: 0.8, side: THREE.DoubleSide }));
  mesh.receiveShadow = true;
  return mesh;
}

// ---------------------------------------------------------------------------

function buildBuildings(city: CityLayout): THREE.Group {
  const group = new THREE.Group();
  const styles: FacadeStyle[] = ['office', 'brick', 'concrete'];
  const buckets: THREE.BufferGeometry[][] = [[], [], []];
  const roofGeos: THREE.BufferGeometry[] = [];
  const awnings: THREE.BufferGeometry[] = [];
  const stores = new QuadBatch();
  const signs = new QuadBatch();
  const blades = new QuadBatch();
  const boards = new QuadBatch();
  const awningColors = ['#a3243b', '#1f6f73', '#c7862b', '#2f3f8f', '#6c2a7a', '#2e6b3a'];

  for (const l of city.lots) {
    const w = l.w, d = l.d, h = l.height;
    const rotY = Math.atan2(-l.uz, l.ux); // axe local x = sens de la rue
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const normal = g.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      const nx = Math.abs(normal.getX(i)), ny = Math.abs(normal.getY(i));
      const across = nx > 0.5 ? d : w;
      if (ny > 0.5) uv.setXY(i, 0.01, 0.995);
      else uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(across / 3)) / 3, uv.getY(i) * (h / 36));
    }
    g.translate(0, h / 2, 0);
    g.rotateY(rotY);
    g.translate(l.cx, 0, l.cz);
    buckets[l.style].push(g);
    // Toit : acrotère, locaux techniques, parfois un réservoir.
    const roofPart = (geo: THREE.BufferGeometry, lx: number, y: number, lz: number) => {
      geo.translate(lx, y, lz);
      geo.rotateY(rotY);
      geo.translate(l.cx, 0, l.cz);
      roofGeos.push(flat(geo));
    };
    roofPart(new THREE.BoxGeometry(w + 0.3, 0.9, d + 0.3), 0, h + 0.45, 0);
    const lr = createRng(l.seed);
    const k = 1 + Math.floor(lr() * 3);
    for (let i = 0; i < k; i++) {
      const bw = Math.min(w - 2, 2 + lr() * 5), bd = Math.min(d - 2, 2 + lr() * 5), bh = 1.5 + lr() * 2.5;
      if (bw < 1 || bd < 1) continue;
      roofPart(new THREE.BoxGeometry(bw, bh, bd), (lr() - 0.5) * (w - bw), h + bh / 2, (lr() - 0.5) * (d - bd));
    }
    if (lr() < 0.3 && w > 8 && d > 8) {
      roofPart(new THREE.CylinderGeometry(1.4, 1.4, 2.6, 10), (lr() - 0.5) * (w - 4), h + 3.4, (lr() - 0.5) * (d - 4));
    }

    // Rez-de-chaussée commerçant, enseignes, auvents.
    const faces = frontFaces(l);
    faces.forEach((f, fi) => {
      const n = Math.max(1, Math.round(f.len / 9));
      const pw = f.len / n;
      for (let p = 0; p < n; p++) {
        const along = -f.len / 2 + pw * (p + 0.5);
        const variant = Math.floor(lr() * STOREFRONT_VARIANTS);
        const vx = variant % 2, vy = Math.floor(variant / 2);
        const c = f.c.clone().addScaledVector(f.r, along).addScaledVector(f.n, 0.06);
        c.y = 2.25;
        stores.add(c, f.r, f.n, pw - 0.3, 4.5, [vx / 2, 1 - (vy + 1) / 4, (vx + 1) / 2, 1 - vy / 4]);
        const shutter = variant === 3 || variant === 7;
        if (!shutter && lr() < 0.7) {
          const sc = c.clone().addScaledVector(f.n, 0.1);
          sc.y = 5.1;
          const sw = Math.min(pw * 0.75, 6.4);
          signs.add(sc, f.r, f.n, sw, sw / 4, signUV(Math.floor(lr() * SIGN_NAMES.length), false));
        }
        if ((variant === 0 || variant === 1 || variant === 6) && lr() < 0.7) {
          const aw = new THREE.BoxGeometry(pw * 0.85, 0.08, 1.4);
          aw.rotateX(-0.28);
          aw.translate(0, 3.45, 0.75);
          // Oriente l'auvent : z local = normale de la façade.
          const ang = Math.atan2(f.n.x, f.n.z);
          aw.rotateY(ang);
          aw.translate(c.x, 0, c.z);
          const col = new THREE.Color(awningColors[Math.floor(lr() * awningColors.length)]);
          const colors = new Float32Array(aw.attributes.position.count * 3);
          for (let i = 0; i < colors.length; i += 3) { colors[i] = col.r; colors[i + 1] = col.g; colors[i + 2] = col.b; }
          aw.setAttribute('color', new THREE.BufferAttribute(colors, 3));
          awnings.push(flat(aw));
        }
      }
      // Enseigne verticale en drapeau à un angle de la façade.
      if (fi === 0 && h > 14 && lr() < 0.45) {
        const end = f.c.clone().addScaledVector(f.r, f.len / 2 - 1.2).addScaledVector(f.n, 0.95);
        end.y = 9.5;
        const bladeUV = signUV(Math.floor(lr() * BLADE_NAMES.length), true);
        blades.add(end, f.n, f.r, 1.3, 5.2, bladeUV);
      }
    });

    // Panneau publicitaire sur les toits hauts.
    if (h > 40 && lr() < 0.35 && faces.length) {
      const f = faces[0];
      const c = new THREE.Vector3(l.cx, h + 6.5, l.cz).addScaledVector(f.n, d / 2 - 2);
      const ad = Math.floor(lr() * 4);
      const ax = ad % 2, ay = Math.floor(ad / 2);
      boards.add(c, f.r, f.n, 13, 6.5, [ax / 2, 1 - (ay + 1) / 2, (ax + 1) / 2, 1 - ay / 2]);
      for (const s of [-4.5, 4.5]) {
        const leg = new THREE.BoxGeometry(0.3, 4, 0.3);
        const lp = c.clone().addScaledVector(f.r, s).addScaledVector(f.n, -0.4);
        leg.translate(lp.x, h + 2, lp.z);
        roofGeos.push(flat(leg));
      }
    }
  }

  buckets.forEach((geos, i) => {
    if (!geos.length) return;
    const tex = facadeTextures(styles[i], 100 + i);
    const mat = new THREE.MeshStandardMaterial({
      map: tex.map, roughness: 0.85, emissive: 0xffffff, emissiveMap: tex.emissive, emissiveIntensity: 1.2,
    });
    const mesh = new THREE.Mesh(mergeGeometries(geos), mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  });
  group.add(new THREE.Mesh(mergeGeometries(roofGeos), new THREE.MeshStandardMaterial({ color: 0x2b2d33, roughness: 0.9 })));

  const store = storefrontAtlas();
  group.add(new THREE.Mesh(stores.build(), new THREE.MeshStandardMaterial({
    map: store.map, emissive: 0xffffff, emissiveMap: store.emissive, emissiveIntensity: 0.85, roughness: 0.4,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  })));
  if (awnings.length) {
    const aw = new THREE.Mesh(mergeGeometries(awnings), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }));
    aw.castShadow = true;
    group.add(aw);
  }
  const atlas = signAtlas();
  const signMat = new THREE.MeshBasicMaterial({
    map: atlas, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    color: new THREE.Color(1.15, 1.15, 1.15), side: THREE.DoubleSide,
  });
  if (!signs.empty) group.add(new THREE.Mesh(signs.build(), signMat));
  if (!blades.empty) {
    // Le drapeau : fond sombre + néon.
    group.add(new THREE.Mesh(blades.build(), signMat));
  }
  if (!boards.empty) {
    group.add(new THREE.Mesh(boards.build(), new THREE.MeshBasicMaterial({ map: billboardAtlas(), color: new THREE.Color(1.15, 1.15, 1.15), side: THREE.DoubleSide })));
  }
  return group;
}

// ---------------------------------------------------------------------------

/**
 * Crée des InstancedMesh découpées par zones de `cell` mètres : chaque zone a sa
 * sphère englobante, la caméra (et l'ombre) ignorent les zones hors champ.
 */
function chunkedInstances(
  geo: THREE.BufferGeometry, mat: THREE.Material, items: { x: number; z: number }[],
  matrixOf: (index: number, out: THREE.Matrix4) => void, cell = 160,
): THREE.InstancedMesh[] {
  const groups = new Map<string, number[]>();
  items.forEach((it, i) => {
    const key = `${Math.floor(it.x / cell)},${Math.floor(it.z / cell)}`;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = []));
    g.push(i);
  });
  const out: THREE.InstancedMesh[] = [];
  const mtx = new THREE.Matrix4();
  for (const idx of groups.values()) {
    const mesh = new THREE.InstancedMesh(geo, mat, idx.length);
    idx.forEach((itemIndex, k) => {
      matrixOf(itemIndex, mtx);
      mesh.setMatrixAt(k, mtx);
    });
    mesh.userData.items = idx;
    mesh.computeBoundingSphere();
    out.push(mesh);
  }
  return out;
}

function buildProps(city: CityLayout): { group: THREE.Group; update: (t: number) => void } {
  const group = new THREE.Group();
  const byKind = (k: Prop['kind']) => city.props.filter((p) => p.kind === k);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const yAxis = new THREE.Vector3(0, 1, 0);

  // ---- Lampadaires (bras vers la chaussée), géométrie légère (~110 triangles) ----
  const lamps = byKind('lamp');
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x41454d, roughness: 0.45, metalness: 0.75 });
  const pole = new THREE.CylinderGeometry(0.09, 0.14, 7.4, 6, 1, true);
  pole.translate(0, 3.7 + 0.3, 0);
  const plinth = new THREE.CylinderGeometry(0.22, 0.26, 0.3, 6);
  plinth.translate(0, 0.15, 0);
  const curve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 7.6, 0), new THREE.Vector3(0, 8.3, 0), new THREE.Vector3(0.9, 8.35, 0), new THREE.Vector3(2.1, 8.15, 0),
  );
  const arm = new THREE.TubeGeometry(curve, 5, 0.06, 4, false);
  const head = new THREE.BoxGeometry(1.05, 0.2, 0.44);
  head.translate(2.35, 8.08, 0);
  const lampGeo = mergeGeometries([pole, plinth, arm, head].map(flat));
  const lens = new THREE.PlaneGeometry(0.8, 0.28);
  lens.rotateX(Math.PI / 2);
  lens.translate(2.35, 7.97, 0);
  const beam = new THREE.CylinderGeometry(0.35, 3.6, 7.9, 12, 1, true);
  beam.translate(2.35, 7.97 - 3.95, 0);
  const poolGeo = new THREE.PlaneGeometry(1, 1);
  poolGeo.rotateX(-Math.PI / 2);
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: SODIUM, emissiveIntensity: 7 });
  const beamMat = new THREE.MeshBasicMaterial({
    map: beamTexture(), color: SODIUM.clone().multiplyScalar(0.05), transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const poolMat = new THREE.MeshBasicMaterial({
    map: glowTexture(), color: SODIUM.clone().multiplyScalar(0.5), transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const lampMatrix = (i: number, out: THREE.Matrix4) => {
    const p = lamps[i];
    q.setFromAxisAngle(yAxis, p.rot - Math.PI / 2);
    out.compose(new THREE.Vector3(p.x, 0, p.z), q, one);
  };
  for (const mesh of chunkedInstances(lampGeo, poleMat, lamps, lampMatrix)) { mesh.castShadow = true; group.add(mesh); }
  for (const mesh of chunkedInstances(lens, lensMat, lamps, lampMatrix)) group.add(mesh);
  for (const mesh of chunkedInstances(beam, beamMat, lamps, lampMatrix)) { mesh.renderOrder = 3; group.add(mesh); }
  const poolMatrix = (i: number, out: THREE.Matrix4) => {
    const p = lamps[i];
    out.compose(new THREE.Vector3(p.x + Math.sin(p.rot) * 2.6, 0.03, p.z + Math.cos(p.rot) * 2.6), new THREE.Quaternion(), new THREE.Vector3(15, 1, 15));
  };
  for (const mesh of chunkedInstances(poolGeo, poolMat, lamps, poolMatrix)) { mesh.renderOrder = 1; group.add(mesh); }

  // ---- Feux tricolores : mât, potence au-dessus de la chaussée, tête à 3 feux ----
  const signals = byKind('signal');
  const sPole = new THREE.CylinderGeometry(0.08, 0.11, 5.6, 6, 1, true);
  sPole.translate(0, 2.8, 0);
  const sArm = new THREE.BoxGeometry(4.2, 0.12, 0.12);
  sArm.translate(2.1, 5.45, 0);
  const sHead = new THREE.BoxGeometry(0.42, 1.15, 0.32);
  sHead.translate(3.9, 4.9, 0);
  const signalGeo = mergeGeometries([sPole, sArm, sHead].map(flat));
  const signalMatrix = (i: number, out: THREE.Matrix4) => {
    const p = signals[i];
    // Feux (face -z locale) tournés vers les voitures qui arrivent, potence au-dessus des voies.
    q.setFromAxisAngle(yAxis, p.rot + Math.PI);
    out.compose(new THREE.Vector3(p.x, 0, p.z), q, one);
  };
  for (const mesh of chunkedInstances(signalGeo, new THREE.MeshStandardMaterial({ color: 0x1d1f24, roughness: 0.6, metalness: 0.5 }), signals, signalMatrix)) {
    mesh.castShadow = true;
    group.add(mesh);
  }
  const lensGeo = new THREE.CircleGeometry(0.12, 8);
  const lightColors = [new THREE.Color(3.2, 0.25, 0.2), new THREE.Color(3, 1.6, 0.1), new THREE.Color(0.3, 3, 0.9)];
  const lights: THREE.InstancedMesh[][] = lightColors.map((_, k) => {
    const g = lensGeo.clone();
    g.rotateY(Math.PI); // face vers -z (la circulation qui arrive)
    g.translate(3.9, 5.25 - k * 0.35, -0.17);
    const meshes = chunkedInstances(g, new THREE.MeshBasicMaterial({ color: 0xffffff }), signals, signalMatrix);
    for (const mesh of meshes) group.add(mesh);
    return meshes;
  });
  const dim = new THREE.Color(0.06, 0.06, 0.07);
  let lastPhase = -1;
  const update = (t: number) => {
    // Cycle de 16 s : groupe 0 vert 7 s, orange 1 s, puis groupe 1.
    const c = t % 16;
    const phase = c < 7 ? 0 : c < 8 ? 1 : c < 15 ? 2 : 3;
    if (phase === lastPhase) return;
    lastPhase = phase;
    lights.forEach((meshes, k) => {
      for (const mesh of meshes) {
        (mesh.userData.items as number[]).forEach((si, j) => {
          const p = signals[si];
          const ns = (p.group ?? 0) === 0;
          const state = ns ? (phase === 0 ? 2 : phase === 1 ? 1 : 0) : (phase === 2 ? 2 : phase === 3 ? 1 : 0);
          mesh.setColorAt(j, k === 2 - state ? lightColors[k] : dim);
        });
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    });
  };
  update(0);

  // ---- Arbres (plans croisés) avec grille au pied ----
  const trees = byKind('tree');
  const isl = city.pads.find((p) => p.kind === 'island')!;
  const islandTree = (p: Prop) => (p.x - isl.x) ** 2 + (p.z - isl.z) ** 2 < isl.r * isl.r;
  const treeGeos: THREE.BufferGeometry[] = [];
  for (const p of trees) {
    for (const r of [0, Math.PI / 2]) {
      const pl = new THREE.PlaneGeometry(4.2, 5.6);
      pl.translate(0, 2.8 + (p.kind === 'tree' && islandTree(p) ? 0.18 : 0), 0);
      pl.rotateY(r + p.x * 0.1);
      pl.translate(p.x, 0, p.z);
      treeGeos.push(pl);
    }
  }
  if (treeGeos.length) {
    const treeMesh = new THREE.Mesh(mergeGeometries(treeGeos), new THREE.MeshStandardMaterial({
      map: foliageTexture(17), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9,
    }));
    treeMesh.castShadow = true;
    group.add(treeMesh);
    const grate = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 0.04, 1.4), new THREE.MeshStandardMaterial({ color: 0x151517, metalness: 0.6, roughness: 0.5 }), trees.length);
    trees.forEach((p, i) => { m.makeTranslation(p.x, islandTree(p) ? 0.2 : 0.02, p.z); grate.setMatrixAt(i, m); });
    group.add(grate);
  }

  // ---- Plots de l'aire de glisse ----
  const cones = byKind('cone');
  if (cones.length) {
    const coneGeo = new THREE.CylinderGeometry(0.035, 0.24, 0.72, 16, 1, true);
    coneGeo.translate(0, 0.42, 0);
    const base = new RoundedBoxGeometry(0.52, 0.06, 0.52, 1, 0.02);
    base.translate(0, 0.03, 0);
    const cm = new THREE.InstancedMesh(coneGeo, new THREE.MeshStandardMaterial({ map: coneTexture(), roughness: 0.55 }), cones.length);
    const bm = new THREE.InstancedMesh(base, new THREE.MeshStandardMaterial({ color: 0x1a1a1c }), cones.length);
    cones.forEach((p, i) => { m.makeTranslation(p.x, 0, p.z); cm.setMatrixAt(i, m); bm.setMatrixAt(i, m); });
    cm.castShadow = true;
    group.add(cm, bm);
  }

  // ---- Fontaine de l'îlot du rond-point ----
  for (const p of byKind('fountain')) {
    const prof = [[0, 0], [4.6, 0], [4.8, 0.2], [5, 0.75], [4.6, 0.8], [4.4, 0.45], [0, 0.45]].map(([r, y]) => new THREE.Vector2(r, y));
    const basin = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), new THREE.MeshStandardMaterial({ color: 0x9a968e, roughness: 0.7 }));
    basin.position.set(p.x, 0.18, p.z);
    basin.castShadow = basin.receiveShadow = true;
    const water = new THREE.Mesh(new THREE.CircleGeometry(4.45, 40), new THREE.MeshStandardMaterial({ color: 0x0b2a3a, roughness: 0.05, metalness: 0.2, envMapIntensity: 2 }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(p.x, 0.62, p.z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.06, 6, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 2.4, 3) }));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(p.x, 0.66, p.z);
    const jet = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3.2, 16, 1, true), new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.5, 0.9, 1.3), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    jet.position.set(p.x, 2.2, p.z);
    jet.rotation.x = Math.PI;
    group.add(basin, water, ring, jet);
  }

  return { group, update };
}

// ---------------------------------------------------------------------------

/** Silhouettes d'immeubles au-delà du quartier (profondeur, sans détail). */
function buildDistantSkyline(city: CityLayout): THREE.Group {
  const group = new THREE.Group();
  const rnd = createRng(city.seed + 7);
  const geos: THREE.BufferGeometry[] = [];
  const { bounds } = city;
  const r0 = Math.max(bounds.x1, bounds.z1) + 70;
  for (let a = 0; a < Math.PI * 2; a += 0.06 + rnd() * 0.05) {
    const r = r0 + rnd() * 140;
    const w = 18 + rnd() * 22, h = 30 + rnd() * 90;
    const g = new THREE.BoxGeometry(w, h, w);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const normal = g.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      if (Math.abs(normal.getY(i)) > 0.5) uv.setXY(i, 0.01, 0.995);
      else uv.setXY(i, uv.getX(i) * Math.round(w / 3) / 3, uv.getY(i) * (h / 36));
    }
    g.rotateY(-a);
    g.translate(Math.cos(a) * r, h / 2, Math.sin(a) * r);
    geos.push(g);
  }
  const tex = facadeTextures('office', 909);
  group.add(new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({
    map: tex.map, emissive: 0xffffff, emissiveMap: tex.emissive, emissiveIntensity: 0.9, roughness: 0.9,
  })));
  return group;
}
