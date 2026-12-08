import * as THREE from 'three';
import type { EnemyKind } from '../world/levelgen';
import type { ZoneDef } from '../data/zones';

// Modèles low-poly procéduraux des ennemis, variés selon la zone.

export interface EnemyModel {
  root: THREE.Group;
  body: THREE.Group; // partie qui oscille / s'oriente
  legs: THREE.Object3D[];
  arms: THREE.Object3D[];
  spinners: THREE.Object3D[];
  muzzle: THREE.Object3D;
  materials: THREE.MeshStandardMaterial[];
  glowMat: THREE.MeshBasicMaterial;
}

const geoCache = new Map<string, THREE.BufferGeometry>();
function geo<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geoCache.get(key);
  if (!g) {
    g = make();
    geoCache.set(key, g);
  }
  return g as T;
}

const box = (w: number, h: number, d: number) => geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
const sph = (r: number, ws = 8, hs = 6) => geo(`s${r},${ws},${hs}`, () => new THREE.SphereGeometry(r, ws, hs));
const cyl = (rt: number, rb: number, h: number, s = 6) => geo(`c${rt},${rb},${h},${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s));
const cone = (r: number, h: number, s = 6) => geo(`k${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s));
const ico = (r: number, d = 0) => geo(`i${r},${d}`, () => new THREE.IcosahedronGeometry(r, d));
const oct = (r: number) => geo(`o${r}`, () => new THREE.OctahedronGeometry(r, 0));
const tor = (r: number, t: number) => geo(`t${r},${t}`, () => new THREE.TorusGeometry(r, t, 4, 16));

function mesh(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  return o;
}

export function buildEnemyModel(kind: EnemyKind, zone: ZoneDef, elite: boolean): EnemyModel {
  const style = zone.style;
  const palette = {
    station: { body: 0x8a94a6, dark: 0x2a3140, glow: kind === 'flyer' ? 0xff3355 : 0xff2e88 },
    colonie: { body: 0x9c7a5a, dark: 0x3a2a20, glow: 0xffae35 },
    ruche: { body: 0x3d5c48, dark: 0x16241c, glow: 0x39ff9f },
  }[style];
  const glowColor = elite && kind !== 'boss' ? 0xffd400 : kind === 'boss' ? new THREE.Color(zone.neon2).getHex() : palette.glow;
  const mat = new THREE.MeshStandardMaterial({ color: palette.body, roughness: 0.55, metalness: style === 'ruche' ? 0.05 : 0.6, flatShading: true });
  const dark = new THREE.MeshStandardMaterial({ color: palette.dark, roughness: 0.7, metalness: 0.3, flatShading: true });
  const glowMat = new THREE.MeshBasicMaterial({ color: glowColor });
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const legs: THREE.Object3D[] = [];
  const arms: THREE.Object3D[] = [];
  const spinners: THREE.Object3D[] = [];
  const muzzle = new THREE.Object3D();

  const leg = (x: number, z: number, len: number, r: number, m = dark) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, len, z);
    const l = mesh(cyl(r, r * 0.7, len, 5), m, 0, -len / 2, 0);
    pivot.add(l);
    body.add(pivot);
    legs.push(pivot);
    return pivot;
  };

  if (kind === 'rusher') {
    if (style === 'ruche') {
      // larve segmentée
      for (let s = 0; s < 4; s++) {
        const r = 0.38 - s * 0.06;
        body.add(mesh(sph(r, 7, 5), s % 2 ? dark : mat, 0, 0.42, -s * 0.42 + 0.3));
      }
      body.add(mesh(cone(0.12, 0.4, 4), glowMat, 0.15, 0.55, 0.65));
      body.add(mesh(cone(0.12, 0.4, 4), glowMat, -0.15, 0.55, 0.65));
      for (let s = 0; s < 3; s++) {
        leg(0.35, 0.2 - s * 0.4, 0.4, 0.05);
        leg(-0.35, 0.2 - s * 0.4, 0.4, 0.05);
      }
    } else if (style === 'colonie') {
      // colon contaminé voûté
      body.add(mesh(box(0.6, 0.8, 0.4), mat, 0, 1.15, 0.1));
      body.add(mesh(sph(0.25, 6, 5), dark, 0, 1.6, 0.3));
      body.add(mesh(box(0.3, 0.08, 0.05), glowMat, 0, 1.62, 0.52));
      leg(0.18, 0, 0.75, 0.09);
      leg(-0.18, 0, 0.75, 0.09);
      const a1 = new THREE.Group(); a1.position.set(0.38, 1.4, 0.15); a1.add(mesh(cyl(0.07, 0.05, 0.8, 5), dark, 0, -0.35, 0.2)); body.add(a1); arms.push(a1);
      const a2 = new THREE.Group(); a2.position.set(-0.38, 1.4, 0.15); a2.add(mesh(cyl(0.07, 0.05, 0.8, 5), dark, 0, -0.35, 0.2)); body.add(a2); arms.push(a2);
    } else {
      // araignée de maintenance
      body.add(mesh(box(0.8, 0.35, 0.9), mat, 0, 0.6, 0));
      body.add(mesh(box(0.4, 0.2, 0.3), dark, 0, 0.6, 0.55));
      body.add(mesh(sph(0.09, 6, 4), glowMat, 0.1, 0.65, 0.72));
      body.add(mesh(sph(0.09, 6, 4), glowMat, -0.1, 0.65, 0.72));
      for (const z of [0.3, -0.3]) {
        const l1 = leg(0.45, z, 0.6, 0.05); l1.rotation.z = -0.5;
        const l2 = leg(-0.45, z, 0.6, 0.05); l2.rotation.z = 0.5;
      }
    }
    muzzle.position.set(0, 0.6, 0.6);
  } else if (kind === 'gunner') {
    if (style === 'ruche') {
      // cracheur : sac bulbeux sur pattes
      body.add(mesh(sph(0.55, 8, 6), mat, 0, 1.3, 0));
      body.add(mesh(sph(0.35, 7, 5), glowMat, 0, 1.45, 0.3));
      body.add(mesh(cone(0.18, 0.5, 6), dark, 0, 1.3, 0.6)).rotation.x = Math.PI / 2;
      for (let a = 0; a < 4; a++) {
        const ang = (a / 4) * Math.PI * 2 + 0.4;
        const l = leg(Math.cos(ang) * 0.4, Math.sin(ang) * 0.4, 0.9, 0.06);
        l.rotation.z = Math.cos(ang) * 0.4;
        l.rotation.x = -Math.sin(ang) * 0.4;
      }
      muzzle.position.set(0, 1.3, 0.9);
    } else {
      // humanoïde synthétique / mercenaire
      body.add(mesh(box(0.65, 0.75, 0.38), mat, 0, 1.25, 0));
      body.add(mesh(box(0.5, 0.3, 0.32), dark, 0, 0.8, 0));
      const head = style === 'colonie' ? mesh(sph(0.22, 7, 5), dark, 0, 1.78, 0) : mesh(box(0.34, 0.32, 0.34), mat, 0, 1.78, 0);
      body.add(head);
      body.add(mesh(box(0.3, 0.07, 0.05), glowMat, 0, 1.8, 0.18));
      leg(0.17, 0, 0.75, 0.1);
      leg(-0.17, 0, 0.75, 0.1);
      const gun = new THREE.Group();
      gun.position.set(0.35, 1.3, 0.2);
      gun.add(mesh(box(0.12, 0.14, 0.7), dark, 0, 0, 0.2));
      gun.add(mesh(box(0.05, 0.05, 0.1), glowMat, 0, 0, 0.58));
      body.add(gun);
      arms.push(gun);
      muzzle.position.set(0.35, 1.3, 0.8);
    }
  } else if (kind === 'flyer') {
    if (style === 'ruche') {
      body.add(mesh(ico(0.45, 0), mat, 0, 0, 0));
      body.add(mesh(sph(0.22, 6, 4), glowMat, 0, 0, 0.32));
      for (let a = 0; a < 5; a++) {
        const t = mesh(cone(0.05, 0.9, 4), dark, Math.cos(a * 1.25) * 0.25, -0.6, Math.sin(a * 1.25) * 0.25);
        t.rotation.x = Math.PI;
        body.add(t);
        legs.push(t);
      }
    } else if (style === 'colonie') {
      body.add(mesh(sph(0.38, 8, 6), mat, 0, 0, 0));
      body.add(mesh(cyl(0.03, 0.03, 0.8, 4), dark, 0, 0.55, 0));
      body.add(mesh(sph(0.15, 6, 4), glowMat, 0, 0, 0.32));
      const r = mesh(tor(0.6, 0.04), dark, 0, 0, 0);
      r.rotation.x = Math.PI / 2;
      body.add(r);
      spinners.push(r);
    } else {
      body.add(mesh(oct(0.45), mat, 0, 0, 0));
      body.add(mesh(sph(0.16, 6, 4), glowMat, 0, 0, 0.35));
      const r = mesh(tor(0.65, 0.05), glowMat, 0, 0, 0);
      r.rotation.x = Math.PI / 2;
      body.add(r);
      spinners.push(r);
    }
    muzzle.position.set(0, 0, 0.5);
  } else if (kind === 'heavy') {
    if (style === 'ruche') {
      body.add(mesh(ico(0.85, 0), mat, 0, 1.5, 0));
      for (let s = 0; s < 6; s++) {
        const c = mesh(cone(0.18, 0.8, 5), dark, Math.cos(s) * 0.7, 1.7 + Math.sin(s * 2) * 0.3, Math.sin(s) * 0.7);
        c.lookAt(Math.cos(s) * 3, 2.5, Math.sin(s) * 3);
        c.rotateX(Math.PI / 2);
        body.add(c);
      }
      body.add(mesh(sph(0.25, 6, 4), glowMat, 0, 1.6, 0.75));
      leg(0.5, 0.3, 1, 0.15);
      leg(-0.5, 0.3, 1, 0.15);
      leg(0.5, -0.3, 1, 0.15);
      leg(-0.5, -0.3, 1, 0.15);
    } else {
      body.add(mesh(box(1.3, 1.1, 0.8), mat, 0, 1.6, 0));
      body.add(mesh(box(1.7, 0.4, 0.9), dark, 0, 2.15, 0));
      body.add(mesh(box(0.5, 0.35, 0.5), mat, 0, 2.45, 0.05));
      body.add(mesh(box(0.4, 0.08, 0.05), glowMat, 0, 2.47, 0.31));
      leg(0.35, 0, 1.05, 0.2);
      leg(-0.35, 0, 1.05, 0.2);
      const armR = new THREE.Group();
      armR.position.set(0.95, 1.9, 0);
      if (style === 'colonie') {
        const drill = mesh(cone(0.25, 1.1, 8), dark, 0, -0.3, 0.5);
        drill.rotation.x = Math.PI / 2;
        armR.add(drill);
        spinners.push(drill);
      } else armR.add(mesh(box(0.35, 0.35, 1.1), dark, 0, -0.2, 0.4));
      const armL = new THREE.Group();
      armL.position.set(-0.95, 1.9, 0);
      armL.add(mesh(box(0.35, 0.35, 1.1), dark, 0, -0.2, 0.4));
      armL.add(mesh(box(0.15, 0.15, 0.1), glowMat, 0, -0.2, 0.98));
      body.add(armR, armL);
      arms.push(armR, armL);
    }
    muzzle.position.set(-0.95, 1.7, 1);
  } else if (kind === 'kamikaze') {
    if (style === 'colonie') {
      // colon piégé : gilet de charges lumineuses
      body.add(mesh(box(0.55, 0.7, 0.38), mat, 0, 1.1, 0));
      body.add(mesh(sph(0.22, 6, 5), dark, 0, 1.6, 0.05));
      for (let k = 0; k < 4; k++) body.add(mesh(cyl(0.07, 0.07, 0.35, 6), glowMat, -0.21 + k * 0.14, 1.05, 0.24));
      leg(0.15, 0, 0.75, 0.08);
      leg(-0.15, 0, 0.75, 0.08);
      muzzle.position.set(0, 1.1, 0.3);
    } else {
      // bulbe explosif (ruche) / générique
      const bulb = mesh(sph(0.5, 10, 8), mat, 0, 0.7, 0);
      body.add(bulb);
      body.add(mesh(sph(0.32, 8, 6), glowMat, 0, 0.75, 0.25));
      for (let k = 0; k < 4; k++) {
        const ang = (k / 4) * Math.PI * 2 + 0.4;
        const l = leg(Math.cos(ang) * 0.35, Math.sin(ang) * 0.35, 0.4, 0.05);
        l.rotation.z = Math.cos(ang) * 0.5;
      }
      spinners.push(bulb);
      muzzle.position.set(0, 0.7, 0.4);
    }
  } else if (kind === 'sniper') {
    if (style === 'station') {
      // œil de veille : trépied et long canon
      body.add(mesh(box(0.5, 0.4, 0.5), mat, 0, 1.6, 0));
      body.add(mesh(sph(0.16, 8, 6), glowMat, 0, 1.65, 0.28));
      body.add(mesh(box(0.08, 0.08, 1.3), dark, 0.12, 1.55, 0.6));
      for (let k = 0; k < 3; k++) {
        const ang = (k / 3) * Math.PI * 2;
        const l = leg(Math.cos(ang) * 0.2, Math.sin(ang) * 0.2, 1.4, 0.05);
        l.rotation.z = Math.cos(ang) * 0.35;
        l.rotation.x = -Math.sin(ang) * 0.35;
      }
      muzzle.position.set(0.12, 1.55, 1.25);
    } else {
      // tireur des crêtes : capuche et fusil long
      body.add(mesh(box(0.5, 0.8, 0.35), mat, 0, 1.25, 0));
      body.add(mesh(cone(0.28, 0.5, 6), dark, 0, 1.85, 0));
      body.add(mesh(sph(0.07, 6, 4), glowMat, 0.08, 1.78, 0.2));
      leg(0.15, 0, 0.8, 0.09);
      leg(-0.15, 0, 0.8, 0.09);
      const gun = new THREE.Group();
      gun.position.set(0.3, 1.35, 0.2);
      gun.add(mesh(box(0.07, 0.09, 1.3), dark, 0, 0, 0.45));
      gun.add(mesh(cyl(0.05, 0.05, 0.25, 6), glowMat, 0, 0.1, 0.25));
      body.add(gun);
      arms.push(gun);
      muzzle.position.set(0.3, 1.35, 1.1);
    }
  } else if (kind === 'shielder') {
    body.add(mesh(box(0.7, 0.8, 0.42), mat, 0, 1.25, 0));
    body.add(mesh(box(0.36, 0.34, 0.36), dark, 0, 1.82, 0));
    body.add(mesh(box(0.3, 0.06, 0.05), glowMat, 0, 1.84, 0.19));
    leg(0.18, 0, 0.8, 0.11);
    leg(-0.18, 0, 0.8, 0.11);
    // grand bouclier frontal à liseré lumineux
    const sh = new THREE.Group();
    sh.name = 'shield';
    sh.position.set(0, 1.15, 0.55);
    sh.add(mesh(box(1.25, 1.7, 0.08), dark, 0, 0, 0));
    sh.add(mesh(box(1.3, 0.06, 0.1), glowMat, 0, 0.85, 0));
    sh.add(mesh(box(1.3, 0.06, 0.1), glowMat, 0, -0.85, 0));
    sh.add(mesh(box(0.5, 0.12, 0.1), glowMat, 0, 0.35, 0.02));
    body.add(sh);
    muzzle.position.set(0, 1.2, 0.7);
  } else if (kind === 'summoner') {
    // pondeuse : corps allongé et œufs sur le dos
    body.add(mesh(sph(0.7, 10, 8), mat, 0, 1.0, 0));
    body.add(mesh(sph(0.35, 8, 6), dark, 0, 1.1, 0.7));
    body.add(mesh(sph(0.12, 6, 4), glowMat, 0.12, 1.2, 1.0));
    body.add(mesh(sph(0.12, 6, 4), glowMat, -0.12, 1.2, 1.0));
    for (let k = 0; k < 6; k++) {
      const egg = mesh(sph(0.2, 7, 5), glowMat, Math.cos(k) * 0.35, 1.6 + Math.sin(k * 2) * 0.1, Math.sin(k) * 0.35 - 0.2);
      egg.scale.set(1, 1.3, 1);
      body.add(egg);
    }
    for (let k = 0; k < 3; k++) {
      leg(0.55, 0.4 - k * 0.4, 0.7, 0.07);
      leg(-0.55, 0.4 - k * 0.4, 0.7, 0.07);
    }
    muzzle.position.set(0, 1.1, 1.0);
  } else {
    // BOSS
    if (style === 'station') {
      // Superviseur IRIS : noyau flottant et anneaux
      body.add(mesh(ico(1.3, 1), mat, 0, 3, 0));
      body.add(mesh(sph(0.7, 10, 8), glowMat, 0, 3, 0.9));
      for (let k = 0; k < 3; k++) {
        const r = mesh(tor(2 + k * 0.45, 0.08), k === 1 ? glowMat : dark, 0, 3, 0);
        r.rotation.set(k * 1.1, k * 0.7, 0);
        body.add(r);
        spinners.push(r);
      }
    } else if (style === 'colonie') {
      // La Moissonneuse : méca agricole géant
      body.add(mesh(box(3, 1.8, 2.4), mat, 0, 2.6, 0));
      body.add(mesh(box(2, 1, 1.6), dark, 0, 3.9, -0.2));
      body.add(mesh(box(1.4, 0.15, 0.05), glowMat, 0, 4, 0.62));
      for (const x of [-1.1, 1.1])
        for (const z of [-0.8, 0.8]) leg(x, z, 1.8, 0.3);
      const blade = new THREE.Group();
      blade.position.set(0, 2.2, 1.6);
      for (let k = 0; k < 6; k++) {
        const b = mesh(box(0.15, 1.6, 0.1), glowMat, 0, 0, 0);
        b.rotation.z = (k / 6) * Math.PI;
        blade.add(b);
      }
      body.add(blade);
      spinners.push(blade);
      muzzle.position.set(0, 3.9, 1);
    } else {
      // La Matrone : masse organique et tentacules
      body.add(mesh(sph(1.6, 9, 7), mat, 0, 2.6, 0));
      body.add(mesh(sph(1.0, 8, 6), dark, 0, 3.8, 0.5));
      for (let k = 0; k < 5; k++) body.add(mesh(sph(0.2, 6, 4), glowMat, Math.cos(k) * 0.5, 4 + Math.sin(k * 2) * 0.3, 1.3));
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2;
        const t = new THREE.Group();
        t.position.set(Math.cos(ang) * 1.4, 1.8, Math.sin(ang) * 1.4);
        const c = mesh(cone(0.25, 2.2, 5), dark, 0, -0.9, 0);
        c.rotation.x = Math.PI;
        t.add(c);
        t.rotation.z = Math.cos(ang) * 0.5;
        t.rotation.x = -Math.sin(ang) * 0.5;
        body.add(t);
        legs.push(t);
      }
    }
    if (style !== 'colonie') muzzle.position.set(0, 3, 1.4);
  }

  body.add(muzzle);
  if (elite && kind !== 'boss') {
    const aura = mesh(tor(0.7, 0.03), glowMat, 0, 0.08, 0);
    aura.rotation.x = Math.PI / 2;
    root.add(aura);
    spinners.push(aura);
  }
  return { root, body, legs, arms, spinners, muzzle, materials: [mat, dark], glowMat };
}

export function disposeEnemyModel(m: EnemyModel) {
  for (const mat of m.materials) mat.dispose();
  m.glowMat.dispose();
}
