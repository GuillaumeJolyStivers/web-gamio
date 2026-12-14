import * as THREE from 'three';
import { CELL, Cell, cellAt, type Level } from './levelgen';
import type { ZoneDef } from '../data/zones';
import type { Rng } from '../core/rng';

// Cité Close : couronnement des murs. Chaque mur porte une corniche massive (proportions
// bâtisseuses) ; les murs qui montent en tours sont percés de fenêtres encore éclairées,
// pour donner la ville verticale qui se perd dans le noir de la caverne.

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();
const tmpC = new THREE.Color();

export function buildCiteWalls(
  level: Level,
  group: THREE.Group,
  walls: { i: number; j: number }[],
  heights: Float32Array,
  wallH: number,
  zone: ZoneDef,
  rng: Rng,
  track: <T extends { dispose(): void }>(o: T) => T,
) {
  if (!walls.length) return;
  // corniche : dalle débordante + listel doré
  const capGeo = track(new THREE.BoxGeometry(CELL + 0.5, 0.45, CELL + 0.5));
  const capMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color(zone.wallLine).multiplyScalar(1.9), roughness: 0.85, metalness: 0.05, flatShading: true }));
  const caps = new THREE.InstancedMesh(capGeo, capMat, walls.length);
  const bandGeo = track(new THREE.BoxGeometry(CELL + 0.3, 0.08, CELL + 0.3));
  const bandMat = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(zone.neon2).multiplyScalar(0.55) }));
  const bands = new THREE.InstancedMesh(bandGeo, bandMat, walls.length);
  walls.forEach((c, k) => {
    const h = heights[k] || wallH;
    tmpP.set((c.i + 0.5) * CELL, h + 0.2, (c.j + 0.5) * CELL);
    tmpM.compose(tmpP, tmpQ.identity(), tmpS.set(1, 1, 1));
    caps.setMatrixAt(k, tmpM);
    tmpP.y = h - 0.12;
    tmpM.compose(tmpP, tmpQ, tmpS);
    bands.setMatrixAt(k, tmpM);
  });
  group.add(caps, bands);

  // passerelles : arches de pierre qui enjambent les rues étroites, à hauteur de corniche
  {
    const spans: { x: number; z: number; alongX: boolean }[] = [];
    const taken = new Set<number>();
    const isWall = (i: number, j: number) => cellAt(level, i, j) === Cell.Wall;
    for (let j = 1; j < level.h - 1; j++)
      for (let i = 1; i < level.w - 1; i++) {
        if (cellAt(level, i, j) !== Cell.Floor || level.roomOf[j * level.w + i] >= 0) continue;
        const ax = isWall(i - 1, j) && isWall(i + 1, j);
        const az = isWall(i, j - 1) && isWall(i, j + 1);
        if (ax === az || !rng.chance(0.16)) continue;
        let near = false;
        for (let dj = -3; dj <= 3 && !near; dj++) for (let di = -3; di <= 3; di++) if (taken.has((j + dj) * level.w + i + di)) { near = true; break; }
        if (near) continue;
        taken.add(j * level.w + i);
        spans.push({ x: (i + 0.5) * CELL, z: (j + 0.5) * CELL, alongX: ax });
      }
    if (spans.length) {
      const L = CELL * 2.6;
      const parts: THREE.BufferGeometry[] = [];
      const deck = new THREE.BoxGeometry(L, 0.45, 2.0);
      deck.translate(0, 0, 0);
      parts.push(deck);
      for (const sd of [-1, 1]) {
        const rail = new THREE.BoxGeometry(L, 0.7, 0.18);
        rail.translate(0, 0.55, sd * 0.92);
        parts.push(rail);
      }
      const arch = new THREE.TorusGeometry(CELL / 2, 0.22, 4, 10, Math.PI);
      arch.rotateX(Math.PI);
      arch.scale(1, 0.55, 6);
      arch.translate(0, -0.1, 0);
      parts.push(arch);
      const merged = new THREE.BufferGeometry();
      const pos: number[] = [];
      const nor: number[] = [];
      for (const g0 of parts) {
        const g = g0.index ? g0.toNonIndexed() : g0;
        pos.push(...(g.attributes.position.array as Float32Array));
        nor.push(...(g.attributes.normal.array as Float32Array));
        g0.dispose();
        if (g !== g0) g.dispose();
      }
      merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      merged.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      track(merged);
      const bridges = new THREE.InstancedMesh(merged, capMat, spans.length);
      const lampGeo = track(new THREE.BoxGeometry(0.25, 0.4, 0.25));
      const lamps = new THREE.InstancedMesh(lampGeo, bandMat, spans.length * 2);
      spans.forEach((sp, k) => {
        const y = wallH - 0.6;
        tmpQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, sp.alongX ? 0 : Math.PI / 2);
        tmpP.set(sp.x, y, sp.z);
        tmpM.compose(tmpP, tmpQ, tmpS.set(1, 1, 1));
        bridges.setMatrixAt(k, tmpM);
        for (const sd of [-1, 1]) {
          const ox = sp.alongX ? 0 : sd * 0.92;
          const oz = sp.alongX ? sd * 0.92 : 0;
          tmpP.set(sp.x + ox, y + 1.1, sp.z + oz);
          tmpM.compose(tmpP, tmpQ, tmpS);
          lamps.setMatrixAt(k * 2 + (sd > 0 ? 1 : 0), tmpM);
        }
      });
      group.add(bridges, lamps);
    }
  }

  // fenêtres des tours (au-dessus des façades : visibles depuis la rue)
  const wins: { x: number; y: number; z: number; ry: number; gold: boolean }[] = [];
  walls.forEach((c, k) => {
    const h = heights[k];
    if (h < wallH * 1.4) return;
    const cx = (c.i + 0.5) * CELL;
    const cz = (c.j + 0.5) * CELL;
    for (let f = 0; f < 4; f++) {
      const ry = (f * Math.PI) / 2;
      const nx = Math.sin(ry);
      const nz = Math.cos(ry);
      for (let y = wallH + 1.2; y < h - 0.8; y += 1.9)
        for (const lat of [-1, 1]) {
          if (!rng.chance(0.3)) continue;
          wins.push({ x: cx + nx * (CELL / 2 + 0.02) + nz * lat * 0.9, y, z: cz + nz * (CELL / 2 + 0.02) - nx * lat * 0.9, ry, gold: rng.chance(0.3) });
        }
    }
  });
  if (!wins.length) return;
  const n = Math.min(wins.length, 1800);
  const winGeo = track(new THREE.PlaneGeometry(0.5, 1.1));
  const winMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff, fog: true }));
  const winMesh = new THREE.InstancedMesh(winGeo, winMat, n);
  const lamp = new THREE.Color(zone.lamp);
  const gold = new THREE.Color(zone.neon2);
  for (let k = 0; k < n; k++) {
    const w = wins[k];
    tmpP.set(w.x, w.y, w.z);
    tmpQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, w.ry);
    tmpM.compose(tmpP, tmpQ, tmpS.set(1, 1, 1));
    winMesh.setMatrixAt(k, tmpM);
    winMesh.setColorAt(k, tmpC.copy(w.gold ? gold : lamp).multiplyScalar(0.55 + rng.next() * 0.35));
  }
  group.add(winMesh);
}
