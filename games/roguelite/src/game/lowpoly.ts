import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { edgeWear, grain, pixelTexture, ps1 } from '../core/retro';

// Boîte à outils low-poly des personnages (v2.0, étape 3 bis) : volumes biseautés et effilés,
// UV projetées, usure peinte dans les couleurs de sommets, textures procédurales partagées et
// fusion des pièces par matériau. Style : PS1 (sommets accrochés, textures 32 px filtrées au plus
// proche), mais des volumes taillés plutôt que des cubes.

// ---------------------------------------------------------------- volumes

export interface BlockOpts {
  /** Largeur et profondeur en haut (effilement) ; par défaut identiques au bas. */
  wt?: number;
  dt?: number;
  /** Chanfrein des arêtes (m). */
  c?: number;
  /** Décalage du haut vers l'avant (+z) ou l'arrière. */
  shift?: number;
  /** Échelle des UV (mètres par répétition de texture). */
  uv?: number;
}

/**
 * Prisme biseauté : rectangle `w × d` en bas, `wt × dt` en haut, hauteur `h`, centré sur l'origine.
 * Toutes les arêtes sont chanfreinées (enveloppe convexe de quatre octogones).
 */
export function block(w: number, h: number, d: number, o: BlockOpts = {}): THREE.BufferGeometry {
  const wt = o.wt ?? w;
  const dt = o.dt ?? d;
  const c = Math.min(o.c ?? Math.min(w, h, d) * 0.18, Math.min(w, wt, d, dt, h) * 0.45);
  const sh = o.shift ?? 0;
  const pts: THREE.Vector3[] = [];
  const ring = (y: number, ww: number, dd: number, inset: number, z0: number) => {
    const hx = ww / 2 - inset;
    const hz = dd / 2 - inset;
    const cc = c;
    for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const) {
      pts.push(new THREE.Vector3(sx * hx, y, z0 + sz * (hz - cc)));
      pts.push(new THREE.Vector3(sx * (hx - cc), y, z0 + sz * hz));
    }
  };
  const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
  const kb = c / h;
  ring(-h / 2, w, d, c, 0);
  ring(-h / 2 + c, lerp(w, wt, kb), lerp(d, dt, kb), 0, sh * kb);
  ring(h / 2 - c, lerp(w, wt, 1 - kb), lerp(d, dt, 1 - kb), 0, sh * (1 - kb));
  ring(h / 2, wt, dt, c, sh);
  const geo = new ConvexGeometry(pts);
  boxUV(geo, o.uv ?? 0.5);
  return geo;
}

/** Cylindre à facettes (PS1), UV projetées. */
export function prism(rt: number, rb: number, h: number, seg = 8, uv = 0.5): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg).toNonIndexed();
  boxUV(g, uv);
  return g;
}

/** Projection des UV par face selon l'axe dominant de sa normale (texture « au mètre »). */
export function boxUV(geo: THREE.BufferGeometry, scale = 0.5) {
  if (geo.index) geo.copy(geo.toNonIndexed());
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = new Float32Array(pos.count * 2);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const n = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    n.subVectors(b, a).cross(e1.subVectors(c, a));
    const ax = Math.abs(n.x);
    const ay = Math.abs(n.y);
    const az = Math.abs(n.z);
    [a, b, c].forEach((p, k) => {
      let u: number;
      let v: number;
      if (ax >= ay && ax >= az) [u, v] = [p.z, p.y];
      else if (ay >= az) [u, v] = [p.x, p.z];
      else [u, v] = [p.x, p.y];
      uv[(i + k) * 2] = u / scale;
      uv[(i + k) * 2 + 1] = v / scale;
    });
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (!geo.attributes.normal) geo.computeVertexNormals();
}

/**
 * Usure peinte dans les couleurs de sommets : chaque face plane reçoit une nuance (salissure,
 * éraflures claires sur les chanfreins, dessous assombris comme une occlusion ambiante).
 */
export function shade(geo: THREE.BufferGeometry, seed: number, amount = 0.1) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const nor = geo.attributes.normal as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  let s = (seed * 9301 + 49297) % 233280;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const byPlane = new Map<string, number>();
  for (let i = 0; i < pos.count; i += 3) {
    const nx = nor.getX(i);
    const ny = nor.getY(i);
    const nz = nor.getZ(i);
    const key = `${Math.round(nx * 8)},${Math.round(ny * 8)},${Math.round(nz * 8)}`;
    let k = byPlane.get(key);
    if (k === undefined) {
      k = 1 - amount * 0.5 + rnd() * amount;
      // chanfreins (normales obliques) : arêtes usées, plus claires
      const axis = Math.max(Math.abs(nx), Math.abs(ny), Math.abs(nz));
      if (axis < 0.9) k *= 1.08;
      // dessous : ombre de contact
      if (ny < -0.5) k *= 0.72;
      else if (ny > 0.5) k *= 1.04;
      byPlane.set(key, k);
    }
    for (let j = 0; j < 3; j++) col.set([k, k, k], (i + j) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

// ---------------------------------------------------------------- textures partagées

let shared: Record<'plate' | 'cloth' | 'rubber' | 'skin', THREE.Texture> | null = null;

/** Textures 32 px communes (jamais libérées : partagées par tous les personnages). */
export function charTextures() {
  if (shared) return shared;
  shared = {
    // plaques d'armure : joints, rivets, éraflures
    plate: pixelTexture(32, (g, s, r) => {
      g.fillStyle = '#e4e7ec';
      g.fillRect(0, 0, s, s);
      g.fillStyle = 'rgba(0,0,0,0.28)';
      g.fillRect(0, 15, s, 1);
      g.fillRect(21, 0, 1, 15);
      g.fillRect(7, 16, 1, 16);
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.fillRect(0, 16, s, 1);
      g.fillStyle = 'rgba(0,0,0,0.45)';
      for (const [x, y] of [[2, 2], [28, 2], [2, 12], [28, 12], [11, 19], [11, 29]]) g.fillRect(x, y, 1, 1);
      edgeWear(g, s, r, 'rgba(255,255,255,0.3)');
      grain(g, s, r, 0.09);
    }, 31),
    // tissu technique : trame fine et coutures
    cloth: pixelTexture(32, (g, s, r) => {
      g.fillStyle = '#d6d6d6';
      g.fillRect(0, 0, s, s);
      g.fillStyle = 'rgba(0,0,0,0.08)';
      for (let y = 0; y < s; y += 2) g.fillRect(0, y, s, 1);
      for (let x = 0; x < s; x += 2) g.fillRect(x, 0, 1, s);
      g.fillStyle = 'rgba(0,0,0,0.3)';
      for (let y = 0; y < s; y += 3) g.fillRect(15, y, 1, 2);
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.fillRect(0, 26, s, 1);
      grain(g, s, r, 0.12);
    }, 32),
    // caoutchouc et polymère sombre : nervures
    rubber: pixelTexture(32, (g, s, r) => {
      g.fillStyle = '#9a9ea6';
      g.fillRect(0, 0, s, s);
      g.fillStyle = 'rgba(0,0,0,0.3)';
      for (let y = 1; y < s; y += 4) g.fillRect(0, y, s, 1);
      grain(g, s, r, 0.12);
    }, 33),
    // peau (PNJ à visage découvert)
    skin: pixelTexture(32, (g, s, r) => {
      g.fillStyle = '#dcdcdc';
      g.fillRect(0, 0, s, s);
      grain(g, s, r, 0.06);
    }, 34),
  };
  return shared;
}

export type CharMat = 'plate' | 'cloth' | 'rubber' | 'skin' | 'glow' | 'glass' | 'flat';

/** Matériau de personnage (couleurs de sommets activées pour l'usure, effet PS1). */
export function charMaterial(kind: CharMat, color: THREE.ColorRepresentation): THREE.Material {
  const T = charTextures();
  if (kind === 'glow') return ps1(new THREE.MeshBasicMaterial({ color }));
  if (kind === 'glass') return ps1(new THREE.MeshStandardMaterial({ color, roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.55, envMapIntensity: 1.4 }));
  if (kind === 'flat') return ps1(new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.1, vertexColors: true, flatShading: true }));
  const p: Record<string, [number, number]> = { plate: [0.5, 0.45], cloth: [0.86, 0.02], rubber: [0.7, 0.15], skin: [0.8, 0] };
  const [rough, metal] = p[kind];
  return ps1(new THREE.MeshStandardMaterial({ map: T[kind as 'plate'], color, roughness: rough, metalness: metal, vertexColors: true, flatShading: true }));
}

/** Petite étiquette peinte (matricule, insigne) sur fond transparent. */
export function decalTexture(draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, w = 64, h = 32) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------------- assemblage

/**
 * Assembleur : on ajoute des pièces à un os (groupe) ; à la construction, les pièces d'un même os
 * et d'un même matériau sont fusionnées en un seul maillage (peu d'appels de dessin).
 */
export class PartKit {
  private parts = new Map<THREE.Object3D, Map<THREE.Material, THREE.BufferGeometry[]>>();
  readonly geos: THREE.BufferGeometry[] = [];
  private seed = 1;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private v = new THREE.Vector3();
  private s = new THREE.Vector3(1, 1, 1);

  /** Pose une pièce sur `bone` (position et rotation locales à l'os). `wear` : intensité de l'usure (0 = aucune). */
  add(bone: THREE.Object3D, mat: THREE.Material, geo: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, wear = 0.1) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    if (!g.attributes.uv) boxUV(g);
    this.e.set(rx, ry, rz);
    this.q.setFromEuler(this.e);
    this.m.compose(this.v.set(x, y, z), this.q, this.s);
    g.applyMatrix4(this.m);
    if ((mat as THREE.MeshStandardMaterial).vertexColors) shade(g, this.seed++, wear);
    else g.deleteAttribute('color');
    let byMat = this.parts.get(bone);
    if (!byMat) this.parts.set(bone, (byMat = new Map()));
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, (list = []));
    list.push(g);
  }

  /** Fusionne et attache les maillages ; renvoie le nombre de maillages créés. */
  build(): number {
    let n = 0;
    for (const [bone, byMat] of this.parts) {
      for (const [mat, list] of byMat) {
        // attributs communs à toutes les pièces fusionnées
        const keys = ['position', 'normal', 'uv', ...((mat as THREE.MeshStandardMaterial).vertexColors ? ['color'] : [])];
        for (const g of list) for (const k of Object.keys(g.attributes)) if (!keys.includes(k)) g.deleteAttribute(k);
        const merged = mergeGeometries(list);
        for (const g of list) g.dispose();
        if (!merged) continue;
        this.geos.push(merged);
        const mesh = new THREE.Mesh(merged, mat);
        mesh.castShadow = false;
        bone.add(mesh);
        n++;
      }
    }
    this.parts.clear();
    return n;
  }
}
