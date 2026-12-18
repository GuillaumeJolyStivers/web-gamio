import * as THREE from 'three';
import { CELL, Cell, cellAt, type Level } from './levelgen';
import type { ZoneDef } from '../data/zones';
import type { Rng } from '../core/rng';
import { PORTAL_ORDER, portalMaskMaterial, portalSealMaterial, spaceMaterial, updateSpace } from './space';

// Décors d'identité par zone : hublots et balises (station), tempête et mâts (colonie),
// œufs, vrilles et flaques bioluminescentes (ruche). Rien ici n'a de collision.

export interface Decor {
  update(t: number, dt: number, eye: THREE.Vector3): void;
  /** Multiplicateur de densité du brouillard (rafales de la tempête). */
  fogMul: number;
  /** Centres des baies vitrées (station) : l'extérieur n'est rendu que si l'une est en vue. */
  windows: THREE.Vector3[];
  /** Baies vitrées vues de l'extérieur : position sur la face, normale sortante, dimensions. */
  windowFaces: WindowFace[];
}

export interface WindowFace {
  x: number;
  z: number;
  ox: number;
  oz: number;
  yc: number;
  w: number;
  h: number;
}

interface Face {
  x: number;
  z: number;
  rotY: number; // orientation de la face vers l'intérieur de la salle
  nx: number;
  nz: number;
  room: number;
}

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();
const tmpE = new THREE.Euler();
const UP = new THREE.Vector3(0, 1, 0);

export function wallFaces(level: Level): Face[] {
  const out: Face[] = [];
  for (let j = 0; j < level.h; j++)
    for (let i = 0; i < level.w; i++) {
      if (cellAt(level, i, j) !== Cell.Floor) continue;
      const room = level.roomOf[j * level.w + i];
      const cx = (i + 0.5) * CELL;
      const cz = (j + 0.5) * CELL;
      const h = CELL / 2;
      if (cellAt(level, i + 1, j) === Cell.Wall) out.push({ x: cx + h, z: cz, rotY: -Math.PI / 2, nx: -1, nz: 0, room });
      if (cellAt(level, i - 1, j) === Cell.Wall) out.push({ x: cx - h, z: cz, rotY: Math.PI / 2, nx: 1, nz: 0, room });
      if (cellAt(level, i, j + 1) === Cell.Wall) out.push({ x: cx, z: cz + h, rotY: Math.PI, nx: 0, nz: -1, room });
      if (cellAt(level, i, j - 1) === Cell.Wall) out.push({ x: cx, z: cz - h, rotY: 0, nx: 0, nz: 1, room });
    }
  return out;
}

export function buildDecor(
  level: Level,
  zone: ZoneDef,
  group: THREE.Group,
  rng: Rng,
  track: <T extends { dispose(): void }>(o: T) => T,
  dust: THREE.Points | null,
): Decor {
  const faces = wallFaces(level);
  const roomFaces = faces.filter(f => f.room >= 0);
  const wallH = zone.wallHeight;
  const updaters: ((t: number, dt: number, eye: THREE.Vector3) => void)[] = [];
  const decor: Decor = {
    fogMul: 1,
    windows: [],
    windowFaces: [],
    update(t, dt, eye) {
      for (const u of updaters) u(t, dt, eye);
    },
  };
  const instanced = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
    m.count = n;
    group.add(m);
    return m;
  };
  const place = (m: THREE.InstancedMesh, k: number, x: number, y: number, z: number, rotY = 0, sx = 1, sy = 1, sz = 1) => {
    tmpP.set(x, y, z);
    tmpQ.setFromAxisAngle(UP, rotY);
    tmpS.set(sx, sy, sz);
    tmpM.compose(tmpP, tmpQ, tmpS);
    m.setMatrixAt(k, tmpM);
  };

  if (zone.style === 'station') {
    // --- Baies vitrées : uniquement sur la coque, c'est-à-dire un mur derrière lequel il n'y a
    // plus que du mur plein jusqu'au bord de la carte. Par elles on voit Thessa-IV et le reste
    // de la station (modules, couloirs vitrés, ailes solaires, ponts inférieurs).
    // On exige une bande pleine de trois cases de large jusqu'au bord : un passage percé dans une rangée
    // de murs qui file jusqu'au bord (portes du Berceau) n'est pas la coque, il a des salles de part et d'autre.
    const solid = (i: number, j: number) => i < 0 || j < 0 || i >= level.w || j >= level.h || cellAt(level, i, j) === Cell.Wall;
    const outside = (f: Face) => {
      let ci = Math.floor(f.x / CELL - f.nx * 0.5);
      let cj = Math.floor(f.z / CELL - f.nz * 0.5);
      // côtés de la bande : perpendiculaires à la normale
      const sx = f.nz;
      const sz = f.nx;
      while (ci >= 0 && cj >= 0 && ci < level.w && cj < level.h) {
        if (!solid(ci, cj) || !solid(ci + sx, cj + sz) || !solid(ci - sx, cj - sz)) return false;
        ci -= f.nx;
        cj -= f.nz;
      }
      return true;
    };
    const corrFaces = faces.filter(f => f.room < 0 && outside(f));
    const roomWin = roomFaces.filter(f => outside(f) && rng.chance(level.windowChance ?? 0.3) && (!level.windowRooms || level.windowRooms.includes(f.room)));
    // couloirs d'observation : des sections entières sont vitrées
    const corrWin = corrFaces.filter(f => (Math.floor(f.x / (CELL * 3)) + Math.floor(f.z / (CELL * 3)) + (rng.chance(0.2) ? 1 : 0)) % 2 === 0);
    const glassMat = track(spaceMaterial(1, THREE.FrontSide, new THREE.Matrix3(), true));
    const maskMat = track(portalMaskMaterial());
    const frameMat = track(new THREE.MeshStandardMaterial({ color: 0x141a26, metalness: 0.8, roughness: 0.35 }));
    const roomH = Math.min(2.6, wallH - 1.2);
    const winGeo = track(new THREE.PlaneGeometry(CELL - 0.5, roomH));
    const corrGeo = track(new THREE.PlaneGeometry(CELL - 0.2, wallH - 1.0));
    const all = [...roomWin.map(f => ({ f, corr: false })), ...corrWin.map(f => ({ f, corr: true }))];
    const winsR = instanced(winGeo, glassMat, roomWin.length);
    const winsC = instanced(corrGeo, glassMat, corrWin.length);
    // chaque vitre est rendue deux fois : masque (stencil) puis fond spatial à l'infini
    const maskR = instanced(winGeo, maskMat, roomWin.length);
    const maskC = instanced(corrGeo, maskMat, corrWin.length);
    maskR.instanceMatrix = winsR.instanceMatrix;
    maskC.instanceMatrix = winsC.instanceMatrix;
    maskR.renderOrder = maskC.renderOrder = PORTAL_ORDER.mask;
    winsR.renderOrder = winsC.renderOrder = PORTAL_ORDER.fill;
    // puis un sceau de profondeur au plan de la vitre (voir portalSealMaterial)
    const sealMat = track(portalSealMaterial());
    const sealR = instanced(winGeo, sealMat, roomWin.length);
    const sealC = instanced(corrGeo, sealMat, corrWin.length);
    sealR.instanceMatrix = winsR.instanceMatrix;
    sealC.instanceMatrix = winsC.instanceMatrix;
    sealR.renderOrder = sealC.renderOrder = PORTAL_ORDER.seal;
    // cadres : linteau, allège et montants
    const barGeo = track(new THREE.BoxGeometry(1, 1, 1));
    const bars = instanced(barGeo, frameMat, all.length * 4);
    let kr = 0;
    let kc = 0;
    all.forEach(({ f, corr }, k) => {
      const hgt = corr ? wallH - 1.0 : roomH;
      const wdt = corr ? CELL - 0.2 : CELL - 0.5;
      const yc = corr ? 0.55 + hgt / 2 : 0.9 + hgt / 2;
      if (corr) place(winsC, kc++, f.x + f.nx * 0.03, yc, f.z + f.nz * 0.03, f.rotY);
      else place(winsR, kr++, f.x + f.nx * 0.03, yc, f.z + f.nz * 0.03, f.rotY);
      decor.windows.push(new THREE.Vector3(f.x, yc, f.z));
      decor.windowFaces.push({ x: f.x, z: f.z, ox: -f.nx, oz: -f.nz, yc, w: wdt, h: hgt });
      const tx = -f.nz; // tangente le long du mur
      const tz = f.nx;
      const ax = Math.abs(tx) > 0.5;
      const sx = (w: number, d: number) => (ax ? w : d);
      const sz = (w: number, d: number) => (ax ? d : w);
      // linteau et allège
      for (const [y, th] of [[yc + hgt / 2 + 0.08, 0.18], [yc - hgt / 2 - 0.08, 0.18]] as const)
        place(bars, k * 4 + (y > yc ? 0 : 1), f.x + f.nx * 0.08, y, f.z + f.nz * 0.08, 0, sx(wdt + 0.2, 0.18), th, sz(wdt + 0.2, 0.18));
      // montants (les couloirs ont un meneau central)
      const posts = corr ? [0] : [-wdt / 2, wdt / 2];
      for (let q = 0; q < 2; q++) {
        const o = posts[q] ?? wdt / 2;
        place(bars, k * 4 + 2 + q, f.x + f.nx * 0.08 + tx * o, yc, f.z + f.nz * 0.08 + tz * o, 0, sx(0.14, 0.16), hgt, sz(0.14, 0.16));
      }
    });
    for (const m of [winsR, winsC, maskR, maskC, sealR, sealC]) m.computeBoundingSphere();
    updaters.push(t => updateSpace(t));
    // --- Conduites au plafond des couloirs
    const pipes: { x: number; z: number; rot: number }[] = [];
    for (let j = 1; j < level.h - 1; j++)
      for (let i = 1; i < level.w - 1; i++) {
        if (cellAt(level, i, j) !== Cell.Floor || level.roomOf[j * level.w + i] !== -1) continue;
        const horiz = cellAt(level, i - 1, j) === Cell.Floor || cellAt(level, i + 1, j) === Cell.Floor;
        pipes.push({ x: (i + 0.5) * CELL, z: (j + 0.5) * CELL, rot: horiz ? Math.PI / 2 : 0 });
      }
    const pipeGeo = track(new THREE.CylinderGeometry(0.12, 0.12, CELL, 6));
    pipeGeo.rotateX(Math.PI / 2);
    const pipeMat = track(new THREE.MeshStandardMaterial({ color: 0x3a4458, metalness: 0.7, roughness: 0.4 }));
    const pm = instanced(pipeGeo, pipeMat, pipes.length * 2);
    pipes.forEach((p, k) => {
      const ox = p.rot ? 0 : 1;
      const oz = p.rot ? 1 : 0;
      place(pm, k * 2, p.x + ox * 0.9, wallH - 0.25, p.z + oz * 0.9, p.rot);
      place(pm, k * 2 + 1, p.x + ox * 1.2, wallH - 0.4, p.z + oz * 1.2, p.rot, 0.7, 0.7, 1);
    });
    // --- Gyrophares d'alerte autour de l'ascenseur
    const beaconMat = track(new THREE.MeshBasicMaterial({ color: 0xff2030 }));
    const beaconGeo = track(new THREE.SphereGeometry(0.16, 8, 6));
    const exitRoom = level.rooms.find(r => r.type === 'exit' || r.type === 'boss');
    const beaconFaces = exitRoom ? roomFaces.filter(f => f.room === exitRoom.id && rng.chance(0.35)).slice(0, 8) : [];
    const bm = instanced(beaconGeo, beaconMat, beaconFaces.length);
    beaconFaces.forEach((f, k) => place(bm, k, f.x + f.nx * 0.2, wallH - 0.6, f.z + f.nz * 0.2));
    updaters.push(t => {
      const on = Math.sin(t * 6) > 0;
      beaconMat.color.setHex(on ? 0xff2030 : 0x300508);
    });
  } else if (zone.style === 'colonie') {
    // --- Tempête : la poussière file avec le vent, rafales de brouillard
    if (dust) {
      const pos = dust.geometry.attributes.position as THREE.BufferAttribute;
      const R = 26; // la tempête suit le joueur : boîte de 52 m autour de la caméra
      (dust.material as THREE.PointsMaterial).size = 0.16;
      (dust.material as THREE.PointsMaterial).opacity = 0.7;
      updaters.push((t, dt, eye) => {
        const gust = 0.6 + 0.4 * Math.max(0, Math.sin(t * 0.35)) + 0.3 * Math.sin(t * 1.7);
        decor.fogMul = 0.85 + gust * 0.35;
        const wx = 9 * gust;
        const wz = 3 * gust;
        for (let k = 0; k < pos.count; k++) {
          let x = pos.getX(k) + wx * dt;
          let z = pos.getZ(k) + wz * dt;
          const y = pos.getY(k) + Math.sin(t * 2 + k) * 0.6 * dt;
          if (x > eye.x + R) x -= 2 * R;
          else if (x < eye.x - R) x += 2 * R;
          if (z > eye.z + R) z -= 2 * R;
          else if (z < eye.z - R) z += 2 * R;
          pos.setXYZ(k, x, y, z);
        }
        pos.needsUpdate = true;
      });
    }
    // --- Fûts et caisses de colons le long des murs
    const barrelFaces = roomFaces.filter(() => rng.chance(0.12));
    const barrelGeo = track(new THREE.CylinderGeometry(0.32, 0.32, 0.95, 10));
    barrelGeo.translate(0, 0.475, 0);
    const barrelMat = track(new THREE.MeshStandardMaterial({ color: 0x8a3a1c, roughness: 0.8, metalness: 0.3 }));
    const stripeGeo = track(new THREE.CylinderGeometry(0.33, 0.33, 0.08, 10));
    const stripeMat = track(new THREE.MeshBasicMaterial({ color: zone.neon }));
    const bars = instanced(barrelGeo, barrelMat, barrelFaces.length * 2);
    const stripes = instanced(stripeGeo, stripeMat, barrelFaces.length * 2);
    barrelFaces.forEach((f, k) => {
      const tx = -f.nz;
      const tz = f.nx;
      for (let b = 0; b < 2; b++) {
        const off = (b - 0.5) * 0.75;
        const x = f.x + f.nx * 0.45 + tx * off;
        const z = f.z + f.nz * 0.45 + tz * off;
        const tilt = rng.chance(0.2);
        place(bars, k * 2 + b, x, 0, z, rng.next() * 6, 1, tilt ? 0.6 : 1, 1);
        place(stripes, k * 2 + b, x, tilt ? 0.4 : 0.7, z);
      }
    });
    // --- Mâts d'antenne au sommet des murs, feux clignotants
    const masts = faces.filter(() => rng.chance(0.03));
    const mastGeo = track(new THREE.CylinderGeometry(0.05, 0.09, 4, 5));
    mastGeo.translate(0, 2, 0);
    const mastMat = track(new THREE.MeshStandardMaterial({ color: 0x2a2220, roughness: 0.6 }));
    const lightGeo = track(new THREE.SphereGeometry(0.14, 6, 4));
    const lightMat = track(new THREE.MeshBasicMaterial({ color: 0xff3020 }));
    const mm = instanced(mastGeo, mastMat, masts.length);
    const lm = instanced(lightGeo, lightMat, masts.length);
    masts.forEach((f, k) => {
      const top = wallH * 1.9;
      place(mm, k, f.x - f.nx * 1.5, 0, f.z - f.nz * 1.5, 0, 1, top / 4, 1);
      place(lm, k, f.x - f.nx * 1.5, top, f.z - f.nz * 1.5);
    });
    updaters.push(t => lightMat.color.setHex(t % 1.6 < 0.15 ? 0xff5030 : 0x401008));
  } else {
    // --- Grappes d'œufs pulsants
    const eggFaces = roomFaces.filter(() => rng.chance(0.1));
    const eggGeo = track(new THREE.SphereGeometry(0.4, 10, 8));
    eggGeo.scale(1, 1.4, 1);
    eggGeo.translate(0, 0.5, 0);
    const eggMat = track(new THREE.MeshStandardMaterial({ color: 0x2a3a30, emissive: new THREE.Color(zone.neon2), emissiveIntensity: 0.4, roughness: 0.3, metalness: 0 }));
    const per = 4;
    const eggs = instanced(eggGeo, eggMat, eggFaces.length * per);
    eggFaces.forEach((f, k) => {
      const tx = -f.nz;
      const tz = f.nx;
      for (let e = 0; e < per; e++) {
        const off = rng.range(-1.2, 1.2);
        const out = rng.range(0.4, 1.1);
        const s = rng.range(0.6, 1.25);
        place(eggs, k * per + e, f.x + f.nx * out + tx * off, 0, f.z + f.nz * out + tz * off, rng.next() * 6, s, s * rng.range(0.85, 1.2), s);
      }
    });
    updaters.push(t => {
      eggMat.emissiveIntensity = 0.35 + 0.3 * (0.5 + 0.5 * Math.sin(t * 1.8));
    });
    // --- Vrilles pendant du plafond
    const tendrils: { x: number; z: number }[] = [];
    for (const r of level.rooms) {
      const n = Math.floor((r.w * r.h) / 6);
      for (let k = 0; k < n; k++) {
        const i = rng.int(r.x, r.x + r.w - 1);
        const j = rng.int(r.y, r.y + r.h - 1);
        if (cellAt(level, i, j) !== Cell.Floor) continue;
        tendrils.push({ x: (i + rng.next()) * CELL, z: (j + rng.next()) * CELL });
      }
    }
    const tGeo = track(new THREE.ConeGeometry(0.12, 1, 5));
    tGeo.rotateX(Math.PI);
    tGeo.translate(0, -0.5, 0);
    const tMat = track(new THREE.MeshStandardMaterial({ color: 0x1c2b22, roughness: 0.9, flatShading: true }));
    const tm = instanced(tGeo, tMat, tendrils.length);
    tendrils.forEach((p, k) => {
      const len = rng.range(0.6, 1.8);
      tmpP.set(p.x, wallH, p.z);
      tmpE.set(rng.range(-0.15, 0.15), rng.next() * 6, rng.range(-0.15, 0.15));
      tmpQ.setFromEuler(tmpE);
      tmpS.set(1, len, 1);
      tmpM.compose(tmpP, tmpQ, tmpS);
      tm.setMatrixAt(k, tmpM);
    });
    // --- Flaques bioluminescentes
    const pools: { x: number; z: number; r: number }[] = [];
    for (const r of level.rooms) {
      if (!rng.chance(0.7)) continue;
      const i = rng.int(r.x, r.x + r.w - 1);
      const j = rng.int(r.y, r.y + r.h - 1);
      if (cellAt(level, i, j) !== Cell.Floor) continue;
      pools.push({ x: (i + 0.5) * CELL, z: (j + 0.5) * CELL, r: rng.range(0.8, 1.6) });
    }
    const poolGeo = track(new THREE.CircleGeometry(1, 16));
    poolGeo.rotateX(-Math.PI / 2);
    const poolMat = track(new THREE.MeshBasicMaterial({ color: zone.neon, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    const pm = instanced(poolGeo, poolMat, pools.length);
    pools.forEach((p, k) => place(pm, k, p.x, 0.02, p.z, 0, p.r, 1, p.r * rng.range(0.6, 1)));
    updaters.push(t => {
      poolMat.opacity = 0.25 + 0.12 * Math.sin(t * 1.1);
    });
    // spores qui montent lentement
    if (dust) {
      const pos = dust.geometry.attributes.position as THREE.BufferAttribute;
      updaters.push((t, dt) => {
        for (let k = 0; k < pos.count; k++) {
          let y = pos.getY(k) + 0.25 * dt;
          if (y > wallH) y = 0.1;
          pos.setY(k, y);
          pos.setX(k, pos.getX(k) + Math.sin(t * 0.7 + k) * 0.1 * dt);
        }
        pos.needsUpdate = true;
      });
    }
  }
  // --- Occlusion ambiante feinte (toutes zones) : dégradés sombres au pied des murs, sur le
  // sol le long des murs et sous le plafond. Ancre les volumes sans calcul par image.
  {
    const grad = document.createElement('canvas');
    grad.width = 4;
    grad.height = 64;
    const gg = grad.getContext('2d')!;
    const lg = gg.createLinearGradient(0, 0, 0, 64);
    lg.addColorStop(0, 'rgba(0,0,0,1)');
    lg.addColorStop(0.55, 'rgb(40,40,40)');
    lg.addColorStop(1, 'rgb(255,255,255)');
    gg.fillStyle = lg;
    gg.fillRect(0, 0, 4, 64);
    const aoTex = track(new THREE.CanvasTexture(grad));
    const aoMat = track(new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: aoTex, transparent: true, opacity: zone.style === 'colonie' ? 0.5 : 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    const flipV = (g: THREE.BufferGeometry) => {
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - uv.getY(k));
      return g;
    };
    const AO_H = 0.95;
    // bande murale : sombre en bas (v = 0)
    const wallGeo = track(new THREE.PlaneGeometry(CELL, AO_H));
    wallGeo.translate(0, AO_H / 2, 0);
    // bande au sol : sombre contre le mur
    const floorGeo = track(flipV(new THREE.PlaneGeometry(CELL, 0.9)));
    floorGeo.rotateX(-Math.PI / 2);
    floorGeo.translate(0, 0, 0.45);
    const walls = instanced(wallGeo, aoMat, faces.length);
    const floors = instanced(floorGeo, aoMat, faces.length);
    walls.name = floors.name = 'gfx-ao';
    faces.forEach((f, k) => {
      place(walls, k, f.x + f.nx * 0.012, 0, f.z + f.nz * 0.012, f.rotY);
      place(floors, k, f.x, 0.012, f.z, f.rotY);
    });
    if (zone.ceiling) {
      const ceilGeo = track(flipV(new THREE.PlaneGeometry(CELL, 0.8)));
      ceilGeo.translate(0, -0.4, 0);
      const ceils = instanced(ceilGeo, aoMat, faces.length);
      ceils.name = 'gfx-ao';
      faces.forEach((f, k) => place(ceils, k, f.x + f.nx * 0.012, wallH, f.z + f.nz * 0.012, f.rotY));
    }
  }

  return decor;
}
