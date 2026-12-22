// Trafic civil : voitures simples (berline, break, fourgonnette) en quelques
// volumes, avec phares et feux qui brillent dans le flou lumineux. Un modèle
// léger par voiture, sans lumière réelle, pour rester bon marché.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { TrafficCar } from '../sim/traffic';

const PAINTS = ['#c9ccd4', '#2b2f3a', '#7a1f2b', '#1f3c6e', '#d8d2c0', '#3f5a3a', '#8a8f99', '#b3742a', '#0f1116', '#5c2a6b'];

function box(w: number, h: number, d: number, x: number, y: number, z: number): THREE.BufferGeometry {
  // Arêtes arrondies (3 segments) : silhouette plus douce pour un coût minime.
  const g = new RoundedBoxGeometry(w, h, d, 3, Math.min(0.14, h * 0.3, w * 0.2));
  g.translate(x, y, z);
  return g;
}

interface Shape {
  body: THREE.BufferGeometry;
  glass: THREE.BufferGeometry;
  frontZ: number;
  rearZ: number;
  lightY: number;
}

/** Trois silhouettes génériques (dimensions en mètres, avant vers +z). */
function shapes(): Shape[] {
  const sedan: Shape = {
    body: mergeGeometries([
      box(1.76, 0.62, 4.4, 0, 0.58, 0),
      box(1.5, 0.08, 1.2, 0, 0.93, 1.45),
      box(1.56, 0.06, 0.9, 0, 0.93, -1.75),
    ])!,
    glass: box(1.5, 0.5, 2.1, 0, 1.14, -0.2),
    frontZ: 2.2, rearZ: -2.2, lightY: 0.68,
  };
  const wagon: Shape = {
    body: mergeGeometries([
      box(1.78, 0.62, 4.5, 0, 0.6, 0),
      box(1.52, 0.08, 1.1, 0, 0.95, 1.6),
    ])!,
    glass: box(1.54, 0.52, 3.0, 0, 1.17, -0.65),
    frontZ: 2.25, rearZ: -2.25, lightY: 0.72,
  };
  const van: Shape = {
    body: mergeGeometries([
      box(1.9, 1.2, 4.7, 0, 0.98, -0.1),
      box(1.86, 0.7, 0.8, 0, 0.7, 2.35),
    ])!,
    glass: box(1.8, 0.5, 0.5, 0, 1.38, 2.05),
    frontZ: 2.75, rearZ: -2.45, lightY: 0.75,
  };
  return [sedan, sedan, wagon, van];
}

export class TrafficView {
  readonly group = new THREE.Group();
  private readonly roots: THREE.Group[] = [];
  private headMat!: THREE.MeshStandardMaterial;
  private tailMat!: THREE.MeshStandardMaterial;
  private prev: { x: number; z: number; y: number; h: number }[] = [];

  constructor(private readonly count: number, private readonly terrain: (x: number, z: number) => number) {
    const sh = shapes();
    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: '#141418', roughness: 0.8 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#0b0f18', roughness: 0.08, metalness: 0.6, envMapIntensity: 1.4 });
    const headMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff2d6', emissiveIntensity: 3.2 });
    const tailMat = new THREE.MeshStandardMaterial({ color: '#400', emissive: '#ff2030', emissiveIntensity: 2.2 });
    this.headMat = headMat;
    this.tailMat = tailMat;
    const lampGeo = new THREE.PlaneGeometry(0.4, 0.14);
    const paints = PAINTS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.45 }));
    const blobMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false });
    const blobGeo = new THREE.PlaneGeometry(2.1, 4.8);
    blobGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < count; i++) {
      const root = new THREE.Group();
      root.visible = false;
      this.group.add(root);
      this.roots.push(root);
      root.userData.look = -1;
      root.userData.parts = { sh, wheelGeo, wheelMat, glassMat, headMat, tailMat, lampGeo, paints, blobMat, blobGeo };
    }
  }

  /** Construit le modèle d'une voiture selon son apparence (une fois). */
  private dress(root: THREE.Group, look: number): void {
    if (root.userData.look === look) return;
    root.clear();
    root.userData.look = look;
    const p = root.userData.parts;
    const shape: Shape = p.sh[look % p.sh.length];
    const paint = p.paints[Math.floor(look / 7) % p.paints.length];
    root.add(new THREE.Mesh(shape.body, paint));
    root.add(new THREE.Mesh(shape.glass, p.glassMat));
    for (const z of [1.35, -1.35]) {
      for (const x of [-0.82, 0.82]) {
        const w = new THREE.Mesh(p.wheelGeo, p.wheelMat);
        w.position.set(x, 0.34, z);
        root.add(w);
      }
    }
    for (const x of [-0.6, 0.6]) {
      const h = new THREE.Mesh(p.lampGeo, p.headMat);
      h.position.set(x, shape.lightY, shape.frontZ + 0.01);
      root.add(h);
      const t = new THREE.Mesh(p.lampGeo, p.tailMat);
      t.position.set(x, shape.lightY + 0.05, shape.rearZ - 0.01);
      t.rotation.y = Math.PI;
      root.add(t);
    }
    const blob = new THREE.Mesh(p.blobGeo, p.blobMat);
    blob.position.y = 0.03;
    root.add(blob);
  }

  /** Phares allumés la nuit (0..1). */
  setLights(k: number): void {
    this.headMat.emissiveIntensity = 0.25 + 2.95 * k;
    this.tailMat.emissiveIntensity = 0.5 + 1.7 * k;
  }

  capture(traffic: readonly TrafficCar[]): void {
    this.prev = traffic.map((t) => ({ x: t.x, z: t.z, y: t.y, h: t.heading }));
  }

  /** Dernière cible et décalage de lissage (changement de route = petit saut). */
  private last: { x: number; z: number; h: number; ox: number; oz: number; oh: number }[] = [];

  update(traffic: readonly TrafficCar[], alpha: number, dt: number, camX: number, camZ: number): void {
    const decay = Math.exp(-dt * 5);
    for (let i = 0; i < this.count; i++) {
      const root = this.roots[i];
      const t = traffic[i];
      if (!t) { root.visible = false; continue; }
      const a = this.prev[i] ?? { x: t.x, z: t.z, y: t.y, h: t.heading };
      let dh = t.heading - a.h;
      while (dh > Math.PI) dh -= Math.PI * 2;
      while (dh < -Math.PI) dh += Math.PI * 2;
      const x = a.x + (t.x - a.x) * alpha, z = a.z + (t.z - a.z) * alpha, h = a.h + dh * alpha;
      let L = this.last[i];
      if (!L) L = this.last[i] = { x, z, h, ox: 0, oz: 0, oh: 0 };
      const moved = Math.sqrt((x - L.x) ** 2 + (z - L.z) ** 2);
      if (moved > 60) { L.ox = L.oz = L.oh = 0; }
      else if (moved > t.speed * dt + 1.5) {
        // Saut de la simulation (passage d'une route à l'autre) : on l'étale.
        L.ox += L.x - x; L.oz += L.z - z;
        let d = L.h - h;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        L.oh += d;
      }
      L.ox *= decay; L.oz *= decay; L.oh *= decay;
      L.x = x; L.z = z; L.h = h;
      const rx = x + L.ox, rz = z + L.oz;
      // Hors de vue lointaine : masquée.
      root.visible = (rx - camX) ** 2 + (rz - camZ) ** 2 < 420 * 420;
      if (!root.visible) continue;
      this.dress(root, t.look);
      root.position.set(rx, a.y + (t.y - a.y) * alpha, rz);
      root.rotation.order = 'YXZ';
      root.rotation.y = h + L.oh;
      // Tangage selon la pente parcourue, dévers selon le terrain.
      const step = Math.hypot(t.x - a.x, t.z - a.z);
      const pitch = step > 0.02 && step < 2 ? -Math.atan((t.y - a.y) / step) : root.rotation.x;
      root.rotation.x += (pitch - root.rotation.x) * Math.min(1, dt * 8);
      const cx = Math.cos(h) * 0.8, cz = -Math.sin(h) * 0.8;
      const flat = Math.abs(t.y - this.terrain(t.x, t.z)) > 0.05;
      const bank = flat ? 0 : Math.atan((this.terrain(rx + cx, rz + cz) - this.terrain(rx - cx, rz - cz)) / 1.6);
      root.rotation.z += (bank - root.rotation.z) * Math.min(1, dt * 8);
    }
  }
}
