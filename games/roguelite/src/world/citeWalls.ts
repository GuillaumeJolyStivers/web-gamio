import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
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
): ((t: number) => void) | null {
  if (!walls.length) return null;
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
  const cables = buildCables(level, group, walls, heights, wallH, rng, track);
  if (!wins.length) return cables;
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
  return cables;
}

/**
 * Contamination des Cortex : câbles organiques qui rampent le long des façades jusqu'au sol,
 * d'autres tendus d'un bâtiment à l'autre au-dessus des rues, et des nœuds lumineux qui
 * pulsent au rythme du signal. Tout est fusionné en deux maillages (câbles, nœuds).
 */
function buildCables(
  level: Level,
  group: THREE.Group,
  walls: { i: number; j: number }[],
  heights: Float32Array,
  wallH: number,
  rng: Rng,
  track: <T extends { dispose(): void }>(o: T) => T,
): (t: number) => void {
  const tubes: THREE.BufferGeometry[] = [];
  const nodes: THREE.Vector3[] = [];
  const open = (i: number, j: number) => {
    const c = cellAt(level, i, j);
    return c !== Cell.Wall && i >= 0 && j >= 0 && i < level.w && j < level.h;
  };
  const tube = (pts: THREE.Vector3[], r: number, seg: number) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const len = curve.getLength();
    // segments serrés (≈ 25 cm) pour que les bulles se lisent en glissant le long du câble
    const g = new THREE.TubeGeometry(curve, Math.max(seg, Math.ceil(len / 0.25)), r, 5, false);
    // attributs constants par câble : longueur, rayon, déphasage, sens de circulation
    const n = g.attributes.position.count;
    const phase = rng.next();
    const dir = rng.chance(0.5) ? 1 : -1;
    const fill = (v: number) => new THREE.Float32BufferAttribute(new Float32Array(n).fill(v), 1);
    g.setAttribute('aLen', fill(len));
    g.setAttribute('aRad', fill(r));
    g.setAttribute('aPhase', fill(phase));
    g.setAttribute('aDir', fill(dir));
    tubes.push(g);
    return curve;
  };
  // 1) câbles rampants : du haut de la façade jusqu'au sol, puis quelques mètres sur la rue
  let n = 0;
  walls.forEach((c, k) => {
    if (n >= 90) return;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!open(c.i + di, c.j + dj) || !rng.chance(0.11)) continue;
      const h = heights[k] || wallH;
      const lat = rng.range(-1.4, 1.4);
      const fx = (c.i + 0.5) * CELL + di * (CELL / 2 + 0.06);
      const fz = (c.j + 0.5) * CELL + dj * (CELL / 2 + 0.06);
      const px = (o: number, y: number, out = 0) => new THREE.Vector3(fx + dj * o + di * out, y, fz + di * o + dj * out);
      const pts = [px(lat, h + 0.4, -0.3)];
      const steps = 4 + Math.floor(h / 2.5);
      for (let s = 1; s <= steps; s++) {
        const y = h - (h - 0.5) * (s / steps);
        pts.push(px(lat + Math.sin(s * 1.7 + k) * 0.45, y, 0.05 + Math.abs(Math.sin(s * 2.3)) * 0.12));
      }
      pts.push(px(lat + rng.range(-0.6, 0.6), 0.12, 0.9));
      pts.push(px(lat + rng.range(-1.2, 1.2), 0.08, 1.6 + rng.range(0, 1.2)));
      const r = rng.range(0.06, 0.13);
      const curve = tube(pts, r, steps * 4);
      // second brin, plus fin, enroulé autour du premier
      if (rng.chance(0.5)) {
        const alt = pts.map((p, q) => p.clone().add(new THREE.Vector3(dj * Math.sin(q * 2.1) * 0.18, 0, di * Math.sin(q * 2.1) * 0.18)));
        tube(alt, r * 0.55, steps * 4);
      }
      for (const u of [0.15, 0.5, 0.82]) if (rng.chance(0.6)) nodes.push(curve.getPoint(u));
      n++;
    }
  });
  // 2) câbles tendus entre deux façades, au-dessus des rues étroites (chaînette)
  let m = 0;
  for (let j = 1; j < level.h - 1 && m < 40; j++)
    for (let i = 1; i < level.w - 1 && m < 40; i++) {
      if (cellAt(level, i, j) !== Cell.Floor || !rng.chance(0.06)) continue;
      const alongX = !open(i - 1, j) && !open(i + 1, j);
      const alongZ = !open(i, j - 1) && !open(i, j + 1);
      if (alongX === alongZ) continue;
      const cx = (i + 0.5) * CELL;
      const cz = (j + 0.5) * CELL;
      const y = wallH - rng.range(0.6, 2.2);
      const sag = rng.range(0.8, 2.0);
      const off = rng.range(-1.2, 1.2);
      const pts: THREE.Vector3[] = [];
      for (let q = 0; q <= 6; q++) {
        const u = q / 6 - 0.5;
        const a = u * (CELL + 0.2);
        const yy = y - sag * (1 - 4 * u * u);
        pts.push(alongX ? new THREE.Vector3(cx + a, yy, cz + off) : new THREE.Vector3(cx + off, yy, cz + a));
      }
      const curve = tube(pts, rng.range(0.05, 0.1), 14);
      nodes.push(curve.getPoint(0.5));
      m++;
    }
  if (!tubes.length) return () => {};
  const geo = track(mergeGeometries(tubes)!);
  for (const t of tubes) t.dispose();
  const cableMat = track(new THREE.MeshStandardMaterial({ color: 0x8c8696, emissive: 0x0c1830, roughness: 0.6, metalness: 0.05, flatShading: true }));
  // chair vivante : les câbles respirent (gonflement lent) et des bulles lumineuses y circulent
  const uTime = { value: 0 };
  cableMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aLen;
        attribute float aRad;
        attribute float aPhase;
        attribute float aDir;
        uniform float uTime;
        varying float vBulge;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          // abscisse le long du câble (m) : uv.x va de 0 à 1 sur toute sa longueur
          float d = uv.x * aLen;
          // respiration : deux ondes lentes qui gonflent et dégonflent le câble
          float breath = 0.16 * sin(uTime * 1.15 + aPhase * 6.283 + d * 0.35) + 0.06 * sin(uTime * 2.3 + d * 1.1);
          // bulles : une tous les 5 m, à 1,3 m/s, dans le sens propre au câble
          float x = mod(d - aDir * uTime * 1.3 + aPhase * 5.0, 5.0) - 2.5;
          float bulge = exp(-x * x / 0.16);
          // les extrémités restent fines (ancrage au mur, enfouissement au sol)
          float ends = smoothstep(0.0, 0.6, d) * smoothstep(0.0, 0.6, aLen - d);
          vBulge = bulge * ends;
          transformed += objectNormal * aRad * (breath + 1.25 * bulge) * ends;
        }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vBulge;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(0.35, 0.62, 1.0) * vBulge * 0.9;`);
  };
  cableMat.customProgramCacheKey = () => 'cite-cables';
  group.add(new THREE.Mesh(geo, cableMat));
  // nœuds : excroissances cristallines qui pulsent
  const nodeGeo = track(new THREE.IcosahedronGeometry(0.22, 0));
  const nodeMat = track(new THREE.MeshBasicMaterial({ color: 0x8fc6ff }));
  const inst = new THREE.InstancedMesh(nodeGeo, nodeMat, Math.max(1, nodes.length));
  inst.count = nodes.length;
  nodes.forEach((p, k) => {
    tmpP.copy(p);
    const s = 0.7 + ((k * 37) % 10) / 12;
    tmpM.compose(tmpP, tmpQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, k), tmpS.set(s, s * 1.4, s));
    inst.setMatrixAt(k, tmpM);
  });
  group.add(inst);
  const base = new THREE.Color(0x8fc6ff);
  const emBase = new THREE.Color(0x0c1830);
  return (t: number) => {
    // le signal du puits : 64 impulsions régulières (une toutes les 1,1 s), puis un silence
    const ph = t % 90;
    const beat = ph < 70.4 ? Math.max(0, 1 - ((ph % 1.1) / 1.1) * 3) : 0;
    uTime.value = t;
    nodeMat.color.copy(base).multiplyScalar(0.45 + 0.75 * beat);
    cableMat.emissive.copy(emBase).multiplyScalar(1 + 2.5 * beat);
  };
}
