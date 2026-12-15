import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CenterKind, CrateModel, PillarModel, PropModel } from '../data/themes';
import { CELL, CRATE_HEIGHT } from './levelgen';
import { edgeWear, grain, pixelTexture } from '../core/retro';

// Modèles low-poly des thèmes de salle. Chaque modèle est une liste de pièces
// (géométrie fusionnée + clé de matériau) instanciées ensuite par levelbuild.
// Repère : origine au centre de la case, au sol. Accessoires muraux : mur en z = 0,
// la salle du côté +z.

export type MatKey =
  | 'body' | 'dark' | 'accent' | 'blink' | 'glass' | 'fluid' | 'plant' | 'bone'
  | 'organic' | 'crate' | 'wall' | 'soil' | 'crystal' | 'screen' | 'additive';

export interface Part {
  geo: THREE.BufferGeometry;
  mat: MatKey;
}

class Builder {
  private parts = new Map<MatKey, THREE.BufferGeometry[]>();

  add(mat: MatKey, geo: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    if (sx !== 1 || sy !== 1 || sz !== 1) geo.scale(sx, sy, sz);
    if (rx) geo.rotateX(rx);
    if (rz) geo.rotateZ(rz);
    if (ry) geo.rotateY(ry);
    geo.translate(x, y, z);
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat)!.push(g);
    return this;
  }

  box(mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0) {
    return this.add(mat, new THREE.BoxGeometry(w, h, d), x, y, z, 0, ry);
  }

  build(): Part[] {
    const out: Part[] = [];
    for (const [mat, list] of this.parts) {
      const geo = mergeGeometries(list)!;
      for (const g of list) g.dispose();
      out.push({ geo, mat });
    }
    return out;
  }
}

/** Petit bruit déterministe pour déformer les formes organiques. */
function wobble(geo: THREE.BufferGeometry, amount: number, seed: number) {
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k);
    const y = p.getY(k);
    const z = p.getZ(k);
    const n = Math.sin(x * 3.1 + seed) * Math.cos(z * 2.7 - seed) + Math.sin(y * 1.9 + seed * 2);
    const s = 1 + n * amount;
    p.setXYZ(k, x * s, y, z * s);
  }
  geo.computeVertexNormals();
  return geo;
}

// ---------------------------------------------------------------- Piliers (case solide)

export function pillarModel(m: PillarModel, H: number): Part[] {
  const b = new Builder();
  const F = CELL * 0.92;
  switch (m) {
    case 'rack': {
      // baie de serveurs : bloc sombre, façades à LED
      b.box('dark', F, H, F, 0, H / 2, 0);
      for (let f = 0; f < 4; f++) {
        const ry = (f * Math.PI) / 2;
        const ox = Math.sin(ry) * (F / 2 + 0.01);
        const oz = Math.cos(ry) * (F / 2 + 0.01);
        for (let u = 0; u < 3; u++) {
          const lat = (u - 1) * 1.1;
          const lx = ox + Math.cos(ry) * lat;
          const lz = oz - Math.sin(ry) * lat;
          b.add('body', new THREE.BoxGeometry(0.9, H * 0.78, 0.06), lx, H * 0.45, lz, 0, ry);
          for (let r = 0; r < 7; r++) b.add(r % 3 === 1 ? 'blink' : 'accent', new THREE.BoxGeometry(0.5, 0.04, 0.08), lx, 0.5 + r * (H * 0.7 / 7), lz, 0, ry);
        }
      }
      b.box('accent', F + 0.04, 0.06, F + 0.04, 0, H - 0.3, 0);
      break;
    }
    case 'tank': {
      // cuve de confinement : vitre, liquide lumineux, socle et chapeau
      b.add('dark', new THREE.CylinderGeometry(1.8, 1.9, 0.5, 12), 0, 0.25, 0);
      b.add('dark', new THREE.CylinderGeometry(1.8, 1.7, 0.45, 12), 0, H - 0.22, 0);
      b.add('fluid', new THREE.CylinderGeometry(1.35, 1.35, H - 1.1, 12, 1, true), 0, H / 2, 0);
      b.add('glass', new THREE.CylinderGeometry(1.5, 1.5, H - 0.95, 12, 1, true), 0, H / 2, 0);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
        b.box('body', 0.18, H - 0.9, 0.18, Math.cos(a) * 1.58, H / 2, Math.sin(a) * 1.58);
      }
      b.add('accent', new THREE.TorusGeometry(1.82, 0.06, 4, 16), 0, 0.52, 0, Math.PI / 2);
      break;
    }
    case 'crystal': {
      // amas de cristaux sur un socle rocheux
      b.add('organic', wobble(new THREE.CylinderGeometry(1.4, 1.9, 0.8, 7), 0.12, 1), 0, 0.4, 0);
      const spikes: [number, number, number, number, number][] = [
        [0, 0, H * 0.95, 0, 0], [0.8, 0.3, H * 0.6, 0.25, 0.4], [-0.7, 0.6, H * 0.7, -0.2, 0.3], [0.2, -0.9, H * 0.55, 0.15, -0.35], [-0.6, -0.6, H * 0.45, -0.3, -0.2],
      ];
      for (const [x, z, h, rx, rz] of spikes) {
        const g = new THREE.CylinderGeometry(0, 0.55, h, 6);
        b.add('crystal', g, x, h / 2, z, rx, 0, rz);
      }
      break;
    }
    case 'obelisk': {
      // monolithe xéno, effilé, gravé de glyphes
      b.add('organic', new THREE.CylinderGeometry(1.0, 1.75, H * 0.96, 4), 0, H * 0.48, 0, 0, Math.PI / 4);
      b.add('dark', new THREE.BoxGeometry(3.4, 0.4, 3.4), 0, 0.2, 0);
      for (let f = 0; f < 4; f++) {
        const ry = (f * Math.PI) / 2;
        for (let k = 0; k < 4; k++) {
          const y = 0.9 + k * (H * 0.18);
          const off = 1.62 - (y / H) * 0.7;
          b.add('accent', new THREE.BoxGeometry(0.5 - k * 0.06, 0.12, 0.06), Math.sin(ry) * off, y, Math.cos(ry) * off, 0, ry);
        }
      }
      break;
    }
    case 'stack': {
      // pile de caisses de fret
      const levels = Math.max(2, Math.floor(H / 1.3));
      for (let k = 0; k < levels; k++) {
        const s = k === levels - 1 ? 0.8 : 1;
        const h = Math.min(1.3, H - k * 1.3);
        if (h < 0.4) break;
        b.add('crate', new THREE.BoxGeometry(F * s, h, F * s), (k % 2) * 0.12, k * 1.3 + h / 2, ((k + 1) % 2) * 0.1, 0, (k - 1) * 0.05);
      }
      break;
    }
    case 'trunk': {
      // tronc organique et racines
      b.add('organic', wobble(new THREE.CylinderGeometry(1.1, 1.7, H, 7, 4), 0.14, 2.3), 0, H / 2, 0);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + 0.4;
        b.add('organic', new THREE.SphereGeometry(0.8, 6, 4), Math.cos(a) * 1.4, 0.15, Math.sin(a) * 1.4, 0, a, 0, 1.4, 0.45, 0.8);
      }
      for (let k = 0; k < 6; k++) {
        const a = k * 2.1;
        b.add('accent', new THREE.SphereGeometry(0.16, 6, 4), Math.cos(a) * 1.3, 0.8 + k * (H / 8), Math.sin(a) * 1.3);
      }
      break;
    }
    case 'silo': {
      // réservoir industriel cerclé, bande de danger
      b.add('body', new THREE.CylinderGeometry(1.75, 1.75, H * 0.85, 14), 0, H * 0.425, 0);
      b.add('body', new THREE.SphereGeometry(1.75, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0, H * 0.85, 0);
      for (const y of [0.3, H * 0.4, H * 0.78]) b.add('dark', new THREE.TorusGeometry(1.78, 0.09, 4, 16), 0, y, 0, Math.PI / 2);
      b.add('accent', new THREE.CylinderGeometry(1.77, 1.77, 0.35, 14, 1, true), 0, H * 0.6, 0);
      b.box('dark', 0.12, H * 0.85, 0.5, 1.78, H * 0.425, 0);
      break;
    }
    case 'colonnade': {
      // colonne bâtisseuse : base à degrés, fût cannelé trop épais pour un humain, chapiteau
      b.box('bone', F, 0.45, F, 0, 0.22, 0);
      b.box('bone', F * 0.84, 0.35, F * 0.84, 0, 0.62, 0);
      b.add('bone', new THREE.CylinderGeometry(1.05, 1.2, H - 1.9, 12), 0, 0.8 + (H - 1.9) / 2, 0);
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        b.box('wall', 0.12, H - 2.1, 0.12, Math.cos(a) * 1.13, 0.8 + (H - 1.9) / 2, Math.sin(a) * 1.13, -a);
      }
      b.add('accent', new THREE.TorusGeometry(1.16, 0.06, 4, 12), 0, 1.6, 0, Math.PI / 2);
      b.add('bone', new THREE.CylinderGeometry(1.7, 1.15, 0.6, 12), 0, H - 0.85, 0);
      b.box('bone', F, 0.5, F, 0, H - 0.3, 0);
      b.box('accent', F + 0.02, 0.06, F + 0.02, 0, H - 0.56, 0);
      break;
    }
    case 'lamppost': {
      // réverbère bâtisseur sur socle : il brûle encore pour personne
      b.box('bone', F * 0.7, 1.1, F * 0.7, 0, 0.55, 0);
      b.box('wall', F * 0.6, 0.15, F * 0.6, 0, 1.17, 0);
      b.add('dark', new THREE.CylinderGeometry(0.22, 0.32, H - 1.2, 8), 0, 1.2 + (H - 1.2) / 2, 0);
      b.add('accent', new THREE.TorusGeometry(0.34, 0.05, 4, 8), 0, 2.4, 0, Math.PI / 2);
      for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        const x = Math.cos(a) * 1.1;
        const z = Math.sin(a) * 1.1;
        b.box('dark', 1.1, 0.12, 0.12, x / 2, H - 0.9, z / 2, -a);
        b.add('dark', new THREE.ConeGeometry(0.42, 0.4, 6), x, H - 0.55, z);
        b.add('blink', new THREE.CylinderGeometry(0.22, 0.28, 0.55, 6), x, H - 1.05, z);
        b.add('dark', new THREE.CylinderGeometry(0.3, 0.12, 0.25, 6), x, H - 1.45, z);
      }
      b.add('dark', new THREE.ConeGeometry(0.35, 0.8, 6), 0, H - 0.1, 0);
      break;
    }
    case 'shelves': {
      // rayonnage d'archive : casiers de tissu et de cristal où les Cortex rangent les mémoires
      b.box('wall', F, H, F * 0.7, 0, H / 2, 0);
      for (const sd of [-1, 1]) {
        const z = sd * (F * 0.35 + 0.01);
        for (let r = 0; r < 5; r++) {
          const y = 0.7 + r * ((H - 1.2) / 5);
          b.box('bone', F, 0.12, 0.3, 0, y, z);
          for (let c = 0; c < 5; c++) {
            const x = (c - 2) * 0.68;
            const on = (r * 5 + c + (sd > 0 ? 2 : 0)) % 4;
            b.add(on === 0 ? 'crystal' : on === 1 ? 'organic' : 'dark', new THREE.BoxGeometry(0.5, (H - 1.2) / 5 - 0.25, 0.08), x, y + (H - 1.2) / 10, z);
          }
        }
      }
      b.box('accent', F + 0.04, 0.08, F * 0.7 + 0.04, 0, H - 0.2, 0);
      break;
    }
    case 'statue': {
      // statue de Bâtisseur sur piédestal : crâne allongé, bras croisés, quatre mètres de haut
      b.box('bone', F * 0.8, 1.0, F * 0.8, 0, 0.5, 0);
      b.box('accent', F * 0.82, 0.08, F * 0.82, 0, 0.95, 0);
      const s = Math.min(1, (H - 1.2) / 5.2);
      b.add('bone', new THREE.CylinderGeometry(0.75 * s, 1.15 * s, 2.6 * s, 7), 0, 1 + 1.3 * s, 0);
      b.add('bone', new THREE.CylinderGeometry(0.95 * s, 0.7 * s, 1.5 * s, 7), 0, 1 + 3.35 * s, 0);
      b.box('bone', 2.2 * s, 0.4 * s, 0.7 * s, 0, 1 + 3.65 * s, 0.25 * s);
      b.add('bone', new THREE.CylinderGeometry(0.2 * s, 0.32 * s, 0.4 * s, 6), 0, 1 + 4.2 * s, 0);
      b.add('bone', new THREE.SphereGeometry(0.42 * s, 7, 5), 0, 1 + 4.6 * s, 0.1 * s, -0.5, 0, 0, 0.8, 1.6, 0.9);
      b.add('accent', new THREE.BoxGeometry(0.4 * s, 0.05, 0.05), 0, 1 + 4.62 * s, 0.48 * s);
      for (const sd of [-1, 1]) b.add('wall', new THREE.CylinderGeometry(0.16 * s, 0.2 * s, 1.6 * s, 5), sd * 0.95 * s, 1 + 2.9 * s, 0.1 * s, 0, 0, sd * 0.15);
      break;
    }
    default: {
      const sides = 6;
      b.add('wall', new THREE.CylinderGeometry(CELL * 0.42, CELL * 0.5, H, sides), 0, H / 2, 0);
      b.add('accent', new THREE.TorusGeometry(CELL * 0.47, 0.06, 4, sides), 0, 0.4, 0, Math.PI / 2);
      b.add('accent', new THREE.TorusGeometry(CELL * 0.43, 0.06, 4, sides), 0, H - 0.4, 0, Math.PI / 2);
    }
  }
  return b.build();
}

// ---------------------------------------------------------------- Caisses (franchissables)

export function crateModel(m: CrateModel): Part[] {
  const b = new Builder();
  const F = CELL * 0.92;
  const T = CRATE_HEIGHT;
  switch (m) {
    case 'planter': {
      b.box('dark', F, T - 0.15, F, 0, (T - 0.15) / 2, 0);
      b.box('soil', F - 0.3, 0.16, F - 0.3, 0, T - 0.08, 0);
      b.box('accent', F + 0.02, 0.05, F + 0.02, 0, 0.3, 0);
      for (let k = 0; k < 9; k++) {
        const x = ((k % 3) - 1) * 1.05;
        const z = (Math.floor(k / 3) - 1) * 1.05;
        const h = 0.5 + ((k * 7) % 5) * 0.12;
        b.add('plant', new THREE.ConeGeometry(0.32, h, 5), x, T + h / 2, z, 0, k);
        b.add('plant', new THREE.ConeGeometry(0.22, h * 0.8, 4), x + 0.2, T + h * 0.4, z - 0.15, 0.4, k * 2, 0.2);
      }
      break;
    }
    case 'egg': {
      b.add('organic', wobble(new THREE.SphereGeometry(1.8, 9, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0.1, 4), 0, 0, 0, 0, 0, 0, 1, T / 1.8, 1);
      const eggs: [number, number, number][] = [[0, 0, 0.55], [0.75, 0.4, 0.42], [-0.6, 0.55, 0.38], [0.2, -0.75, 0.45]];
      for (const [x, z, r] of eggs) b.add('fluid', new THREE.SphereGeometry(r, 8, 6), x, T - 0.05 + r * 0.6, z, 0, 0, 0, 1, 1.35, 1);
      break;
    }
    case 'desk': {
      // console de travail : plan incliné et écrans
      b.box('body', F, 0.12, F * 0.62, 0, T - 0.06, -0.3);
      b.box('dark', F - 0.2, T - 0.12, F * 0.5, 0, (T - 0.12) / 2, -0.3);
      b.add('dark', new THREE.BoxGeometry(F * 0.9, 0.7, 0.08), 0, T + 0.45, -0.9, -0.25);
      b.add('screen', new THREE.PlaneGeometry(F * 0.4, 0.5), -0.75, T + 0.47, -0.85, -0.25);
      b.add('screen', new THREE.PlaneGeometry(F * 0.4, 0.5), 0.75, T + 0.47, -0.85, -0.25);
      b.box('accent', F + 0.02, 0.04, 0.05, 0, T - 0.02, 0.92);
      b.box('dark', 1.0, 0.5, 0.9, 0, 0.25, 1.05);
      break;
    }
    case 'container': {
      b.box('crate', F, T, F, 0, T / 2, 0);
      for (let k = -3; k <= 3; k++) {
        b.box('dark', 0.08, T - 0.1, F + 0.06, k * 0.5, T / 2, 0);
      }
      b.box('accent', F + 0.04, 0.08, F + 0.04, 0, T - 0.06, 0);
      break;
    }
    case 'barrels': {
      for (let k = 0; k < 4; k++) {
        const x = (k % 2 ? 1 : -1) * 0.85;
        const z = (k < 2 ? 1 : -1) * 0.85;
        b.add('body', new THREE.CylinderGeometry(0.72, 0.72, T, 10), x, T / 2, z, 0, k);
        b.add('accent', new THREE.CylinderGeometry(0.735, 0.735, 0.12, 10, 1, true), x, T * 0.62, z);
        b.add('dark', new THREE.CylinderGeometry(0.5, 0.5, 0.03, 10), x, T + 0.01, z);
      }
      break;
    }
    case 'bonepile': {
      b.add('organic', wobble(new THREE.SphereGeometry(1.75, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0.15, 6), 0, 0, 0, 0, 0, 0, 1, T / 1.75, 1);
      for (let k = 0; k < 5; k++) {
        const a = k * 1.25;
        b.add('bone', new THREE.TorusGeometry(0.6, 0.07, 4, 8, Math.PI), Math.cos(a) * 0.6, T - 0.1, Math.sin(a) * 0.6, 0, a, 0.3);
      }
      b.add('bone', new THREE.SphereGeometry(0.32, 7, 5), 0.3, T + 0.18, -0.2, 0, 0, 0, 1, 0.85, 1.15);
      b.add('accent', new THREE.SphereGeometry(0.06, 4, 3), 0.18, T + 0.22, 0.08);
      b.add('accent', new THREE.SphereGeometry(0.06, 4, 3), 0.42, T + 0.22, 0.08);
      break;
    }
    case 'blocks': {
      // blocs de maçonnerie bâtisseuse, taillés et empilés (chantier, murage)
      b.box('bone', F * 0.62, T * 0.55, F * 0.5, -0.6, T * 0.275, -0.55, 0.1);
      b.box('bone', F * 0.5, T * 0.5, F * 0.55, 0.75, T * 0.25, 0.4, -0.15);
      b.box('wall', F * 0.55, T * 0.45, F * 0.45, 0.1, T * 0.55 + T * 0.225, -0.2, 0.3);
      b.box('accent', 0.5, 0.04, 0.04, 0.1, T * 0.78, 0.22);
      break;
    }
    case 'drillrig': {
      // foreuse du forage 7 abandonnée : bâti, tête conique, chenilles, bidons
      b.box('crate', F * 0.7, T * 0.6, F * 0.5, -0.2, T * 0.3, 0);
      for (const sd of [-1, 1]) b.box('dark', F * 0.8, 0.45, 0.4, -0.2, 0.22, sd * 0.95);
      b.add('dark', new THREE.CylinderGeometry(0.35, 0.35, 1.1, 8), 1.0, T * 0.55, 0, 0, 0, Math.PI / 2);
      b.add('body', new THREE.ConeGeometry(0.45, 1.1, 8), 2.0 - 0.45, T * 0.55, 0, 0, 0, -Math.PI / 2);
      b.box('accent', F * 0.7 + 0.02, 0.1, 0.05, -0.2, T * 0.62, F * 0.25 + 0.01);
      b.add('body', new THREE.CylinderGeometry(0.35, 0.35, 0.9, 8), -1.2, 0.45, 1.25);
      break;
    }
    case 'terrace': {
      // dalle de terrasse bâtisseuse, jointive avec ses voisines : dessus dallé, nez de marche doré
      b.box('bone', CELL, T - 0.12, CELL, 0, (T - 0.12) / 2, 0);
      b.box('wall', CELL, 0.12, CELL, 0, T - 0.06, 0);
      for (const sd of [-1, 1]) {
        b.box('accent', CELL, 0.04, 0.06, 0, T - 0.02, sd * (CELL / 2 - 0.02));
        b.box('accent', 0.06, 0.04, CELL, sd * (CELL / 2 - 0.02), T - 0.02, 0);
      }
      break;
    }
    case 'altar': {
      // autel / banc de pierre bâtisseur, trop haut pour un humain, glyphes dorés
      b.box('bone', F * 0.85, T * 0.75, F * 0.6, 0, T * 0.375, 0);
      b.box('bone', F * 0.92, 0.22, F * 0.68, 0, T * 0.75 + 0.11, 0);
      for (let k = 0; k < 4; k++) b.box('accent', 0.22, 0.05, 0.03, -1.1 + k * 0.72, T * 0.45, F * 0.3 + 0.02);
      b.add('crystal', new THREE.OctahedronGeometry(0.28, 0), 0.6, T + 0.3, 0);
      break;
    }
    default:
      b.box('crate', F, T, F, 0, T / 2, 0);
  }
  return b.build();
}

// ---------------------------------------------------------------- Accessoires muraux

export function propModel(m: PropModel, H: number): Part[] {
  const b = new Builder();
  switch (m) {
    case 'bunk': {
      // couchettes superposées
      for (const y of [0.45, 1.55]) {
        b.box('dark', 2.6, 0.12, 0.95, 0, y, 0.55);
        b.box('soil', 2.4, 0.16, 0.8, 0, y + 0.13, 0.55);
      }
      for (const x of [-1.25, 1.25]) for (const z of [0.12, 0.98]) b.box('body', 0.08, 2.0, 0.08, x, 1.0, z);
      b.box('accent', 0.3, 0.05, 0.05, 0.9, 1.2, 0.1);
      break;
    }
    case 'locker': {
      for (let k = 0; k < 3; k++) {
        const x = (k - 1) * 0.66;
        b.box('body', 0.62, 2.1, 0.5, x, 1.05, 0.27);
        b.box('dark', 0.5, 0.06, 0.02, x, 1.75, 0.53);
        b.box('dark', 0.5, 0.06, 0.02, x, 1.62, 0.53);
        b.box(k === 1 ? 'blink' : 'accent', 0.06, 0.06, 0.02, x + 0.2, 1.1, 0.53);
      }
      break;
    }
    case 'screens': {
      b.box('dark', 2.6, 1.3, 0.1, 0, 2.0, 0.06);
      b.add('screen', new THREE.PlaneGeometry(1.15, 1.0), -0.62, 2.0, 0.12);
      b.add('screen', new THREE.PlaneGeometry(1.15, 1.0), 0.62, 2.0, 0.12);
      b.box('blink', 2.2, 0.04, 0.04, 0, 1.3, 0.12);
      b.box('dark', 2.0, 0.8, 0.5, 0, 0.4, 0.3);
      break;
    }
    case 'pipes': {
      for (let k = 0; k < 3; k++) b.add('body', new THREE.CylinderGeometry(0.13, 0.13, H, 6), (k - 1) * 0.45, H / 2, 0.2);
      b.add('dark', new THREE.CylinderGeometry(0.2, 0.2, 0.18, 6), -0.45, 1.3, 0.2);
      b.add('dark', new THREE.CylinderGeometry(0.2, 0.2, 0.18, 6), 0.45, 2.4, 0.2);
      b.add('accent', new THREE.TorusGeometry(0.22, 0.04, 4, 10), 0, 1.4, 0.42);
      b.box('accent', 0.04, 0.6, 0.04, 0.45, 1.8, 0.35);
      break;
    }
    case 'plants': {
      for (let k = 0; k < 5; k++) {
        const x = (k - 2) * 0.55;
        const h = 0.7 + ((k * 3) % 4) * 0.25;
        b.add('plant', new THREE.ConeGeometry(0.28, h, 5), x, h / 2, 0.4 + (k % 2) * 0.2, 0, k);
        b.add('plant', new THREE.ConeGeometry(0.18, h * 0.7, 4), x + 0.15, h * 0.35, 0.55, 0.3, k * 2);
      }
      b.add('plant', new THREE.CylinderGeometry(0.05, 0.02, H * 0.6, 4), -0.8, H * 0.7, 0.08);
      b.add('plant', new THREE.CylinderGeometry(0.05, 0.02, H * 0.45, 4), 0.6, H * 0.78, 0.08);
      break;
    }
    case 'bones': {
      // côtes géantes encastrées dans la paroi
      for (let k = 0; k < 3; k++) b.add('bone', new THREE.TorusGeometry(1.2 + k * 0.25, 0.1, 5, 10, Math.PI * 0.9), (k - 1) * 0.6, 0.1, 0.15, 0, Math.PI / 2, 0, 1, 1.6, 1);
      b.add('bone', new THREE.SphereGeometry(0.45, 7, 5), 0.2, 0.3, 0.5, 0, 0, 0, 1.1, 0.8, 1.3);
      break;
    }
    case 'shards': {
      const sp: [number, number, number, number][] = [[-0.8, 1.6, 0.4, 0.5], [-0.2, 1.1, -0.3, 0.6], [0.5, 1.9, 0.25, 0.7], [1.0, 0.9, -0.4, 0.45]];
      for (const [x, h, tilt, z] of sp) b.add('crystal', new THREE.CylinderGeometry(0, 0.28, h, 5), x, h / 2, z * 0.6, 0.35, 0, tilt);
      break;
    }
    case 'cables': {
      for (let k = 0; k < 4; k++) {
        const x = (k - 1.5) * 0.4;
        const len = 1.2 + (k % 2) * 0.8;
        b.add('dark', new THREE.CylinderGeometry(0.035, 0.035, len, 4), x, H - len / 2, 0.15 + k * 0.05, 0.1 * (k - 1.5));
      }
      b.box('dark', 0.8, 0.6, 0.25, 0.9, 1.5, 0.14);
      b.box('blink', 0.1, 0.1, 0.02, 0.75, 1.65, 0.27);
      b.box('accent', 0.1, 0.1, 0.02, 1.0, 1.65, 0.27);
      break;
    }
    case 'niches': {
      // alvéoles de mémoire creusées dans la paroi : tissu, cristal, lueur
      for (let r = 0; r < 3; r++)
        for (let c = 0; c < 4; c++) {
          const x = (c - 1.5) * 0.72;
          const y = 0.9 + r * 0.9;
          b.box('bone', 0.66, 0.08, 0.35, x, y - 0.36, 0.17);
          b.add((r + c) % 3 === 0 ? 'crystal' : 'organic', new THREE.SphereGeometry(0.22, 6, 4), x, y - 0.12, 0.12, 0, 0, 0, 1, 1.2, 0.7);
        }
      b.box('accent', 3.0, 0.05, 0.05, 0, 3.6, 0.1);
      break;
    }
    case 'frieze': {
      // frise sculptée à hauteur bâtisseuse : procession de silhouettes, filet d'or
      b.box('bone', 3.6, 0.9, 0.18, 0, H * 0.62, 0.09);
      b.box('accent', 3.6, 0.05, 0.2, 0, H * 0.62 - 0.47, 0.1);
      for (let k = 0; k < 6; k++) {
        const x = (k - 2.5) * 0.58;
        b.box('wall', 0.16, 0.55, 0.12, x, H * 0.62, 0.22);
        b.add('wall', new THREE.SphereGeometry(0.1, 5, 4), x, H * 0.62 + 0.36, 0.22, 0, 0, 0, 0.8, 1.5, 0.8);
      }
      b.box('bone', 0.6, 1.6, 0.3, -1.5, 0.8, 0.15);
      b.box('bone', 0.6, 1.6, 0.3, 1.5, 0.8, 0.15);
      break;
    }
    case 'minerlamps': {
      // lampes de mineurs du forage 7 accrochées à un câble, étais de chantier
      b.add('dark', new THREE.CylinderGeometry(0.02, 0.02, 3.4, 4), 0, 3.2, 0.2, 0, 0, Math.PI / 2);
      for (let k = 0; k < 3; k++) {
        const x = (k - 1) * 1.1;
        b.add('dark', new THREE.CylinderGeometry(0.012, 0.012, 0.35, 3), x, 3.02, 0.2);
        b.add('blink', new THREE.SphereGeometry(0.1, 6, 4), x, 2.82, 0.2);
      }
      for (const x of [-1.6, 1.6]) b.box('crate', 0.18, 3.3, 0.18, x, 1.65, 0.3);
      b.box('crate', 3.4, 0.2, 0.2, 0, 3.35, 0.3);
      b.box('accent', 0.8, 0.5, 0.05, 0.7, 1.3, 0.4);
      break;
    }
    case 'glyphs': {
      for (let k = 0; k < 5; k++) {
        const x = (k - 2) * 0.5;
        const y = 1.4 + Math.sin(k * 1.7) * 0.45;
        b.add('accent', new THREE.TorusGeometry(0.16, 0.03, 3, 6, Math.PI * (1 + (k % 2))), x, y, 0.05, 0, 0, k);
        b.box('accent', 0.04, 0.3, 0.03, x + 0.1, y - 0.3, 0.05);
      }
      b.box('organic', 3.0, 0.15, 0.2, 0, 0.6, 0.08);
      b.box('organic', 3.0, 0.15, 0.2, 0, 2.3, 0.08);
      break;
    }
  }
  return b.build();
}

// ---------------------------------------------------------------- Élément central (non bloquant)

export function centerModel(c: CenterKind, H: number): Part[] {
  const b = new Builder();
  switch (c) {
    case 'core': {
      // cœur suspendu au plafond, anneaux et halo au sol
      const y = Math.max(2.9, H - 1.1);
      b.add('fluid', new THREE.SphereGeometry(0.6, 12, 8), 0, y, 0);
      b.add('accent', new THREE.TorusGeometry(0.95, 0.05, 4, 20), 0, y, 0, Math.PI / 2);
      b.add('accent', new THREE.TorusGeometry(0.85, 0.05, 4, 20), 0, y, 0, 0.6, 0, 0.4);
      b.add('dark', new THREE.CylinderGeometry(0.25, 0.4, Math.max(0.2, H - y), 6), 0, y + (H - y) / 2, 0);
      b.add('additive', new THREE.RingGeometry(1.2, 1.7, 24), 0, 0.03, 0, -Math.PI / 2);
      break;
    }
    case 'holo': {
      b.add('dark', new THREE.CylinderGeometry(0.7, 0.8, 0.1, 12), 0, 0.05, 0);
      b.add('accent', new THREE.RingGeometry(0.5, 0.62, 20), 0, 0.11, 0, -Math.PI / 2);
      b.add('additive', new THREE.CylinderGeometry(0.05, 0.62, 2.2, 12, 1, true), 0, 1.2, 0);
      break;
    }
    case 'pit': {
      b.add('additive', new THREE.CircleGeometry(1.6, 20), 0, 0.03, 0, -Math.PI / 2);
      b.add('dark', new THREE.RingGeometry(1.6, 1.9, 20), 0, 0.025, 0, -Math.PI / 2);
      break;
    }
    case 'well': {
      // margelle d'un puits secondaire : on voit la lumière du signal monter d'en bas
      b.add('bone', new THREE.CylinderGeometry(1.75, 1.85, 0.7, 16, 1, true), 0, 0.35, 0);
      b.add('bone', new THREE.TorusGeometry(1.8, 0.16, 4, 16), 0, 0.72, 0, Math.PI / 2);
      b.add('dark', new THREE.CircleGeometry(1.72, 16), 0, 0.05, 0, -Math.PI / 2);
      b.add('additive', new THREE.CylinderGeometry(1.5, 1.2, H * 1.2, 16, 1, true), 0, H * 0.6, 0);
      b.add('accent', new THREE.RingGeometry(1.1, 1.25, 16), 0, 0.08, 0, -Math.PI / 2);
      break;
    }
    case 'beacon': {
      b.add('accent', new THREE.RingGeometry(1.0, 1.15, 24), 0, 0.03, 0, -Math.PI / 2);
      b.add('additive', new THREE.CylinderGeometry(0.9, 0.9, H * 1.4, 16, 1, true), 0, H * 0.7, 0);
      break;
    }
    default:
      break;
  }
  return b.build();
}

/** Arche de couloir : cadre (station, colonie) ou côte (ruche). Axe de passage = z local. */
export function archModel(style: string, H: number): Part[] {
  const b = new Builder();
  const half = CELL / 2 - 0.15;
  if (style === 'ruche' || style === 'puits') {
    b.add('bone', new THREE.TorusGeometry(half, 0.16, 5, 14, Math.PI), 0, 0, 0, 0, 0, 0, 1, (H - 0.3) / half, 1);
    b.add('accent', new THREE.SphereGeometry(0.1, 5, 4), 0, H - 0.35, 0.12);
  } else if (style === 'cite') {
    // arche bâtisseuse : piédroits massifs, arc en plein cintre très haut, clé d'or
    const spring = Math.min(H - half - 0.3, 3.6);
    for (const sd of [-1, 1]) {
      b.box('bone', 0.55, spring, 0.8, sd * (half - 0.05), spring / 2, 0);
      b.box('bone', 0.75, 0.3, 0.95, sd * (half - 0.05), 0.15, 0);
      b.box('accent', 0.58, 0.05, 0.82, sd * (half - 0.05), spring - 0.15, 0);
    }
    b.add('bone', new THREE.TorusGeometry(half - 0.05, 0.28, 4, 12, Math.PI), 0, spring, 0, 0, 0, 0, 1, 1, 2.4);
    b.box('accent', 0.35, 0.5, 0.7, 0, spring + half - 0.05, 0);
  } else {
    const top = Math.min(H, 4.2);
    b.box('dark', 0.3, top, 0.45, -half, top / 2, 0);
    b.box('dark', 0.3, top, 0.45, half, top / 2, 0);
    b.box('dark', CELL, 0.35, 0.5, 0, top - 0.17, 0);
    b.box('accent', CELL * 0.6, 0.05, 0.52, 0, top - 0.37, 0);
    if (style === 'colonie') {
      b.box('accent', 0.32, 0.3, 0.47, -half, 1.0, 0);
      b.box('accent', 0.32, 0.3, 0.47, half, 1.0, 0);
    }
  }
  return b.build();
}

// ---------------------------------------------------------------- textures des modèles de thème

let PT: Record<'body' | 'dark' | 'organic' | 'bone' | 'plant', THREE.Texture> | null = null;
/** Textures en gros pixels des accessoires (teintées ensuite par la couleur du matériau). */
export function propTextures() {
  if (PT) return PT;
  PT = {
    body: pixelTexture(32, (g, s, r) => {
      g.fillStyle = '#c4c8ce';
      g.fillRect(0, 0, s, s);
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.fillRect(0, 15, s, 1);
      g.fillStyle = 'rgba(255,255,255,0.25)';
      g.fillRect(0, 16, s, 1);
      g.fillStyle = 'rgba(0,0,0,0.45)';
      for (const [x, y] of [[3, 3], [28, 3], [3, 27], [28, 27]]) g.fillRect(x, y, 2, 2);
      for (let k = 0; k < 3; k++) g.fillRect(8 + k * 5, 22, 3, 3);
      edgeWear(g, s, r);
      grain(g, s, r, 0.1);
    }, 51),
    dark: pixelTexture(32, (g, s, r) => {
      g.fillStyle = '#8c8e94';
      g.fillRect(0, 0, s, s);
      g.fillStyle = 'rgba(0,0,0,0.3)';
      for (let y = 3; y < s; y += 6) g.fillRect(2, y, s - 4, 2);
      edgeWear(g, s, r, 'rgba(255,255,255,0.14)');
      grain(g, s, r, 0.1);
    }, 52),
    organic: pixelTexture(32, (g, s, r) => {
      g.fillStyle = '#b0b8b0';
      g.fillRect(0, 0, s, s);
      for (let k = 0; k < 7; k++) {
        g.fillStyle = 'rgba(0,0,0,0.25)';
        g.beginPath();
        g.arc(r() * s, r() * s, 2 + r() * 5, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,0.15)';
        g.fillRect(Math.floor(r() * s), Math.floor(r() * s), 2, 1);
      }
      grain(g, s, r, 0.14);
    }, 53),
    bone: pixelTexture(32, (g, s, r) => {
      g.fillStyle = '#e8e0d0';
      g.fillRect(0, 0, s, s);
      g.strokeStyle = 'rgba(80,60,40,0.45)';
      g.lineWidth = 1;
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        let x = r() * s;
        let y = r() * s;
        g.moveTo(x, y);
        for (let q = 0; q < 4; q++) {
          x += (r() - 0.5) * 10;
          y += (r() - 0.5) * 10;
          g.lineTo(Math.round(x), Math.round(y));
        }
        g.stroke();
      }
      grain(g, s, r, 0.12);
    }, 54),
    plant: pixelTexture(16, (g, s, r) => {
      g.fillStyle = '#c8d8b8';
      g.fillRect(0, 0, s, s);
      g.fillStyle = 'rgba(0,40,0,0.3)';
      for (let x = 2; x < s; x += 4) g.fillRect(x, 0, 1, s);
      grain(g, s, r, 0.15);
    }, 55),
  };
  return PT;
}
