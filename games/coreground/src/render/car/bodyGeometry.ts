// Générateur de carrosserie lisse par sections (« loft ») : pour chaque position
// le long de la voiture, on calcule une section transversale (bas de caisse,
// flanc bombé, épaule, vitrage, toit), puis on relie les sections en un maillage
// continu. Les passages de roues sont creusés dans les sections, le nez et la
// poupe sont arrondis. Environ 15 000 triangles : niveau de détail « PS2 ».
//
// Coordonnées de texture : u suit la section (0 = milieu du dessous, 1 = milieu
// du toit), v suit la longueur (0 = arrière, 1 = avant). La texture de détail
// (vitres, montants, joints de portes) est peinte dans cet espace.

import * as THREE from 'three';
import type { CarDesign } from './design';

/** Interpolation cubique (Catmull-Rom) sur des clés (z, valeur) triées. */
export function cubicKeys(keys: [number, number][], z: number): number {
  if (z <= keys[0][0]) return keys[0][1];
  const n = keys.length;
  if (z >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (i < n - 2 && z > keys[i + 1][0]) i++;
  const [z0, v0] = keys[i];
  const [z1, v1] = keys[i + 1];
  const h = z1 - z0;
  const t = (z - z0) / h;
  const m0 = i > 0 ? ((v1 - keys[i - 1][1]) / (z1 - keys[i - 1][0])) * h : v1 - v0;
  const m1 = i < n - 2 ? ((keys[i + 2][1] - v0) / (keys[i + 2][0] - z0)) * h : v1 - v0;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * v0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * v1 + (t3 - t2) * m1;
}

/** Interpolation en S entre clés (tangente nulle aux clés) : pare-brise, lunette. */
export function smoothKeys(keys: [number, number][], z: number): number {
  if (z <= keys[0][0]) return keys[0][1];
  const n = keys.length;
  if (z >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (i < n - 2 && z > keys[i + 1][0]) i++;
  const t = (z - keys[i][0]) / (keys[i + 1][0] - keys[i][0]);
  const s = t * t * (3 - 2 * t);
  return keys[i][1] + (keys[i + 1][1] - keys[i][1]) * s;
}

/** Nombre de points de contrôle d'une demi-section. */
export const CONTROL_COUNT = 12;
/**
 * Indices des points de contrôle :
 * 0 milieu du dessous · 1 bord du plancher · 2 haut du passage de roue (paroi)
 * 3 lèvre du passage de roue · 4 bas de flanc · 5 milieu du flanc · 6 épaule
 * 7 ceinture · 8 base du vitrage · 9 haut du vitrage · 10 bord du toit · 11 milieu du toit
 */
export const C = {
  bottomCenter: 0, floorEdge: 1, wellTop: 2, archLip: 3, rocker: 4, sideMid: 5,
  shoulder: 6, belt: 7, glassBase: 8, glassTop: 9, roofEdge: 10, roofCenter: 11,
} as const;

export interface SectionInfo {
  /** Points de contrôle de la demi-section droite (x >= 0), dans l'ordre. */
  pts: THREE.Vector2[];
  belt: number;
  bottom: number;
  halfWidth: number;
  roofHeight: number;
}

/** Calcule la demi-section de la carrosserie à la position z. */
export function sectionAt(d: CarDesign, z: number): SectionInfo {
  const zF = d.length / 2, zR = -d.length / 2;
  let halfW = cubicKeys(d.halfWidth, z);
  let bottom = cubicKeys(d.bottom, z);
  let belt = cubicKeys(d.belt, z);
  const roofH = Math.max(0, smoothKeys(d.cabin, z));

  // Arrondi du nez et de la poupe (quart de cercle dans le profil et en plan).
  let s = 1;
  const dFront = zF - z, dRear = z - zR;
  if (dFront < d.noseRadius) {
    const k = (d.noseRadius - dFront) / d.noseRadius;
    s = Math.sqrt(Math.max(0, 1 - k * k));
  } else if (dRear < d.tailRadius) {
    const k = (d.tailRadius - dRear) / d.tailRadius;
    s = Math.sqrt(Math.max(0, 1 - k * k));
  }
  const mid = bottom + (belt - bottom) * 0.48;
  bottom = mid - (mid - bottom) * s;
  belt = mid + (belt - mid) * s;
  halfW *= 0.6 + 0.4 * s;

  // Passages de roues : arc de cercle autour de chaque essieu.
  let arch = bottom;
  let flare = 0;
  const R = d.wheelRadius + 0.07;
  for (const axle of [d.frontAxle, d.rearAxle]) {
    const dz = z - axle;
    if (Math.abs(dz) < R) {
      arch = Math.max(arch, d.wheelRadius + Math.sqrt(R * R - dz * dz));
    }
    // Aile bombée autour de la roue (douce, sur une zone plus large).
    const w = Math.abs(dz) / (R * 1.6);
    if (w < 1) flare = Math.max(flare, d.fenderFlare * 0.5 * (1 + Math.cos(Math.PI * w)));
  }
  arch = Math.min(arch, belt - 0.09 * s);

  const inner = halfW * 0.7;
  const k = Math.min(1, roofH / 0.07); // 0 = capot / coffre, 1 = habitacle
  const blend = (h: [number, number], c: [number, number]) =>
    new THREE.Vector2(h[0] + (c[0] - h[0]) * k, h[1] + (c[1] - h[1]) * k);
  const cabinBase = halfW * 0.9;
  const roofW = Math.min(d.roofHalfWidth, cabinBase - 0.05);

  // Hauteurs toujours croissantes le long du flanc : sinon la tôle se replie
  // au-dessus des roues.
  const yShoulder = belt - 0.07 * s;
  const yRocker = Math.min(Math.max(arch, bottom) + 0.07 * s, yShoulder - 0.04 * s);
  const ySide = Math.min(Math.max(bottom + (belt - bottom) * 0.52, yRocker + 0.025 * s), yShoulder - 0.015 * s);
  const pts = [
    new THREE.Vector2(0, bottom),
    new THREE.Vector2(inner, bottom),
    new THREE.Vector2(inner, arch),
    new THREE.Vector2(halfW * 0.97 + flare, arch),
    new THREE.Vector2(halfW + flare, yRocker),
    new THREE.Vector2(halfW + flare * 0.7 + 0.012 * s, ySide),
    new THREE.Vector2(halfW * 0.985 + flare * 0.3, yShoulder),
    new THREE.Vector2(halfW * 0.93, belt),
    blend([halfW * 0.78, belt + 0.014 * s], [cabinBase, belt + 0.025]),
    blend([halfW * 0.52, belt + 0.03 * s], [roofW + 0.035, belt + roofH - 0.065]),
    blend([halfW * 0.26, belt + 0.038 * s], [roofW * 0.82, belt + roofH - 0.006]),
    blend([0, belt + 0.042 * s], [0, belt + roofH + 0.012]),
  ];
  return { pts, belt, bottom, halfWidth: halfW, roofHeight: roofH };
}

/** Subdivisions de chaque segment de la demi-section (index = segment i -> i+1). */
const SEG_SUBDIV = [2, 1, 2, 1, 4, 4, 3, 3, 4, 3, 3];
/** Segments lissés en Catmull-Rom (les autres sont droits : arêtes vives). */
const SEG_SMOOTH = [false, false, false, false, true, true, true, true, true, true, true];

function catmull(p0: THREE.Vector2, p1: THREE.Vector2, p2: THREE.Vector2, p3: THREE.Vector2, t: number): THREE.Vector2 {
  const t2 = t * t, t3 = t2 * t;
  const f = (a: number, b: number, c: number, e: number) =>
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - e) * t2 + (-a + 3 * b - 3 * c + e) * t3);
  return new THREE.Vector2(f(p0.x, p1.x, p2.x, p3.x), f(p0.y, p1.y, p2.y, p3.y));
}

/** Points densifiés d'une demi-section, avec leur coordonnée u. */
function densify(pts: THREE.Vector2[]): { p: THREE.Vector2; u: number }[] {
  const out: { p: THREE.Vector2; u: number }[] = [];
  const last = pts.length - 1;
  for (let i = 0; i < last; i++) {
    const n = SEG_SUBDIV[i];
    for (let j = 0; j < n; j++) {
      const t = j / n;
      let p: THREE.Vector2;
      if (SEG_SMOOTH[i]) {
        const p0 = i > 0 && SEG_SMOOTH[i - 1] ? pts[i - 1] : pts[i].clone().multiplyScalar(2).sub(pts[i + 1]);
        // Au sommet du toit, le point fantôme est le symétrique : tangente horizontale.
        const p3 = i + 2 <= last ? pts[i + 2] : new THREE.Vector2(-pts[i].x, pts[i].y);
        p = catmull(p0, pts[i], pts[i + 1], p3, t);
      } else {
        p = pts[i].clone().lerp(pts[i + 1], t);
      }
      out.push({ p, u: (i + t) / last });
    }
  }
  out.push({ p: pts[last].clone(), u: 1 });
  return out;
}

export interface BodyGeometry {
  geometry: THREE.BufferGeometry;
  /** v (0..1) d'une position z, pour peindre la texture. */
  vOfZ: (z: number) => number;
  /** u (0..1) d'un point de contrôle. */
  uOfControl: (index: number) => number;
}

/** Position z de la station i sur n : plus dense aux extrémités (nez, poupe). */
function stationZ(d: CarDesign, s: number): number {
  const half = d.length / 2;
  return half * (0.62 * (2 * s - 1) + 0.38 * Math.sin(Math.PI * (s - 0.5)));
}

export function buildBodyGeometry(d: CarDesign, stations = 120): BodyGeometry {
  const rings: { p: THREE.Vector2; u: number }[][] = [];
  const zs: number[] = [];
  for (let i = 0; i <= stations; i++) {
    const z = stationZ(d, i / stations);
    zs.push(z);
    rings.push(densify(sectionAt(d, z).pts));
  }
  const half = rings[0].length; // de 0 (dessous) à half-1 (toit), côté droit
  const ringSize = 2 * (half - 1);

  const pos: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i <= stations; i++) {
    const ring = rings[i];
    const v = i / stations;
    // Côté droit (x > 0), du dessous vers le toit…
    for (let j = 0; j < half; j++) {
      pos.push(ring[j].p.x, ring[j].p.y, zs[i]);
      uv.push(ring[j].u, v);
    }
    // … puis côté gauche, du toit vers le dessous (sans répéter les points du milieu).
    for (let j = half - 2; j >= 1; j--) {
      pos.push(-ring[j].p.x, ring[j].p.y, zs[i]);
      uv.push(ring[j].u, v);
    }
  }

  const idx: number[] = [];
  for (let i = 0; i < stations; i++) {
    for (let j = 0; j < ringSize; j++) {
      const a = i * ringSize + j;
      const b = i * ringSize + ((j + 1) % ringSize);
      const c = (i + 1) * ringSize + j;
      const e = (i + 1) * ringSize + ((j + 1) % ringSize);
      // La boucle tourne dans le même sens sur les deux côtés : normales vers l'extérieur.
      idx.push(a, b, c, b, e, c);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();

  const vOfZ = (z: number) => {
    if (z <= zs[0]) return 0;
    for (let i = 0; i < stations; i++) {
      if (z <= zs[i + 1]) return (i + (z - zs[i]) / (zs[i + 1] - zs[i])) / stations;
    }
    return 1;
  };
  return { geometry: g, vOfZ, uOfControl: (index) => index / (CONTROL_COUNT - 1) };
}
