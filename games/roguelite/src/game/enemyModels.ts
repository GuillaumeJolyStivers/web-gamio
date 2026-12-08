import * as THREE from 'three';
import type { EnemyKind } from '../world/levelgen';
import type { ZoneDef } from '../data/zones';
import { edgeWear, grain, pixelTexture, ps1 } from '../core/retro';

// Modèles low-poly des ennemis, façon PS1 : textures en gros pixels par zone,
// silhouettes articulées (humanoïdes, araignées, drones, créatures), sommets calés.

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
const tor = (r: number, t: number, arc = Math.PI * 2) => geo(`t${r},${t},${arc}`, () => new THREE.TorusGeometry(r, t, 4, 16, arc));
/** Sphère bosselée (organique). */
const blob = (r: number, seed: number) =>
  geo(`blob${r},${seed}`, () => {
    const g = new THREE.SphereGeometry(r, 9, 7);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k);
      const y = p.getY(k);
      const z = p.getZ(k);
      const n = 1 + 0.12 * Math.sin(x * 7 + seed) * Math.cos(z * 6 - seed) + 0.08 * Math.sin(y * 9 + seed * 2);
      p.setXYZ(k, x * n, y * n, z * n);
    }
    g.computeVertexNormals();
    return g;
  });

function mesh(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  return o;
}

// ---------------------------------------------------------------- textures par zone

type Style = 'station' | 'colonie' | 'ruche';
const texCache = new Map<string, THREE.Texture>();
function tex(style: Style, part: 'body' | 'dark' | 'trim'): THREE.Texture {
  const key = `${style}:${part}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  let t: THREE.Texture;
  if (style === 'station') {
    if (part === 'body')
      t = pixelTexture(32, (g, s, r) => {
        // plaques d'androïde : joints, rivets, numéro
        g.fillStyle = '#d8dde4';
        g.fillRect(0, 0, s, s);
        g.fillStyle = 'rgba(0,0,0,0.35)';
        g.fillRect(0, 10, s, 1);
        g.fillRect(14, 0, 1, 10);
        g.fillRect(0, 24, s, 1);
        g.fillStyle = 'rgba(255,255,255,0.35)';
        g.fillRect(0, 11, s, 1);
        g.fillStyle = 'rgba(0,0,0,0.5)';
        for (const [x, y] of [[3, 3], [27, 3], [3, 15], [27, 15]]) g.fillRect(x, y, 2, 2);
        g.fillStyle = 'rgba(30,30,40,0.6)';
        for (let k = 0; k < 3; k++) g.fillRect(18 + k * 4, 16, 3, 5);
        edgeWear(g, s, r);
        grain(g, s, r, 0.08);
      }, 21);
    else if (part === 'dark')
      t = pixelTexture(32, (g, s, r) => {
        g.fillStyle = '#7a7f88';
        g.fillRect(0, 0, s, s);
        g.fillStyle = 'rgba(0,0,0,0.35)';
        for (let y = 2; y < s; y += 4) g.fillRect(0, y, s, 1);
        grain(g, s, r, 0.1);
      }, 22);
    else t = pixelTexture(16, g => {
      g.fillStyle = '#e2b21c';
      g.fillRect(0, 0, 16, 16);
      g.fillStyle = '#111';
      for (let k = -16; k < 32; k += 8) {
        g.beginPath();
        g.moveTo(k, 16);
        g.lineTo(k + 4, 16);
        g.lineTo(k + 20, 0);
        g.lineTo(k + 16, 0);
        g.fill();
      }
    }, 23);
  } else if (style === 'colonie') {
    if (part === 'body')
      t = pixelTexture(32, (g, s, r) => {
        // toile de combinaison, coutures, taches de rouille
        g.fillStyle = '#d4c2a8';
        g.fillRect(0, 0, s, s);
        for (let y = 0; y < s; y++)
          for (let x = (y % 2); x < s; x += 2) {
            g.fillStyle = 'rgba(0,0,0,0.07)';
            g.fillRect(x, y, 1, 1);
          }
        g.fillStyle = 'rgba(60,40,20,0.5)';
        g.fillRect(0, 16, s, 1);
        for (let x = 1; x < s; x += 3) g.fillRect(x, 15, 1, 1);
        for (let k = 0; k < 5; k++) {
          g.fillStyle = `rgba(120,50,20,${0.2 + r() * 0.25})`;
          g.fillRect(Math.floor(r() * s), Math.floor(r() * s), 2 + Math.floor(r() * 5), 2 + Math.floor(r() * 4));
        }
        grain(g, s, r, 0.12);
      }, 31);
    else if (part === 'dark')
      t = pixelTexture(32, (g, s, r) => {
        g.fillStyle = '#8a7a6a';
        g.fillRect(0, 0, s, s);
        for (let k = 0; k < 10; k++) {
          g.fillStyle = `rgba(90,40,15,${0.25 + r() * 0.3})`;
          g.fillRect(Math.floor(r() * s), Math.floor(r() * s), 1 + Math.floor(r() * 4), 1 + Math.floor(r() * 3));
        }
        edgeWear(g, s, r, 'rgba(255,230,200,0.2)');
        grain(g, s, r, 0.14);
      }, 32);
    else t = pixelTexture(16, (g, s, r) => {
      g.fillStyle = '#c8402a';
      g.fillRect(0, 0, s, s);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.fillRect(0, 6, s, 2);
      grain(g, s, r, 0.15);
    }, 33);
  } else {
    if (part === 'body')
      t = pixelTexture(32, (g, s, r) => {
        // écailles de chitine
        g.fillStyle = '#a8c8b0';
        g.fillRect(0, 0, s, s);
        for (let y = 0; y < s + 8; y += 8)
          for (let x = (y / 8) % 2 ? -4 : 0; x < s + 8; x += 8) {
            g.fillStyle = 'rgba(0,30,10,0.35)';
            g.beginPath();
            g.arc(x + 4, y, 5, 0, Math.PI);
            g.fill();
            g.fillStyle = 'rgba(255,255,255,0.12)';
            g.fillRect(x + 2, y + 1, 3, 1);
          }
        grain(g, s, r, 0.1);
      }, 41);
    else if (part === 'dark')
      t = pixelTexture(32, (g, s, r) => {
        g.fillStyle = '#6a8a74';
        g.fillRect(0, 0, s, s);
        g.strokeStyle = 'rgba(0,0,0,0.35)';
        for (let k = 0; k < 4; k++) {
          g.beginPath();
          let x = r() * s;
          g.moveTo(x, 0);
          for (let y = 0; y <= s; y += 4) {
            x += (r() - 0.5) * 6;
            g.lineTo(x, y);
          }
          g.stroke();
        }
        grain(g, s, r, 0.12);
      }, 42);
    else t = pixelTexture(16, (g, s, r) => {
      g.fillStyle = '#b48cc8';
      g.fillRect(0, 0, s, s);
      grain(g, s, r, 0.2, 120);
    }, 43);
  }
  texCache.set(key, t);
  return t;
}

export function buildEnemyModel(kind: EnemyKind, zone: ZoneDef, elite: boolean): EnemyModel {
  const style = zone.style as Style;
  const palette = {
    station: { body: 0x9aa4b6, dark: 0x3a4250, trim: 0xffffff, glow: kind === 'flyer' ? 0xff3355 : 0xff2e88 },
    colonie: { body: 0xa8865e, dark: 0x4a3a2c, trim: 0xffffff, glow: 0xffae35 },
    ruche: { body: 0x4a6e56, dark: 0x1c2c22, trim: 0xffffff, glow: 0x39ff9f },
  }[style];
  const glowColor = elite && kind !== 'boss' ? 0xffd400 : kind === 'boss' ? new THREE.Color(zone.neon2).getHex() : palette.glow;
  const metal = style === 'ruche' ? 0.05 : 0.5;
  const mat = ps1(new THREE.MeshStandardMaterial({ map: tex(style, 'body'), color: palette.body, roughness: 0.55, metalness: metal, flatShading: true }));
  const dark = ps1(new THREE.MeshStandardMaterial({ map: tex(style, 'dark'), color: palette.dark, roughness: 0.7, metalness: metal * 0.6, flatShading: true }));
  const trim = ps1(new THREE.MeshStandardMaterial({ map: tex(style, 'trim'), color: palette.trim, roughness: 0.6, metalness: 0.2, flatShading: true }));
  const glowMat = ps1(new THREE.MeshBasicMaterial({ color: glowColor }));
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const legs: THREE.Object3D[] = [];
  const arms: THREE.Object3D[] = [];
  const spinners: THREE.Object3D[] = [];
  const muzzle = new THREE.Object3D();
  const add = (o: THREE.Object3D, parent: THREE.Object3D = body) => {
    parent.add(o);
    return o;
  };

  /** Jambe simple (pivot à la hanche). */
  const leg = (x: number, z: number, len: number, r: number, m: THREE.Material = dark) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, len, z);
    pivot.add(mesh(cyl(r, r * 0.7, len, 5), m, 0, -len / 2, 0));
    body.add(pivot);
    legs.push(pivot);
    return pivot;
  };

  /** Jambe articulée : cuisse, genouillère, tibia, botte. */
  const leg2 = (x: number, len: number, r: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, len, 0);
    pivot.add(mesh(box(r * 2.1, len * 0.5, r * 2.2), mat, 0, -len * 0.24, 0));
    pivot.add(mesh(box(r * 1.6, r * 1.4, r * 0.8), trim, 0, -len * 0.5, r * 1.1));
    pivot.add(mesh(box(r * 1.7, len * 0.44, r * 1.8), dark, 0, -len * 0.72, 0));
    pivot.add(mesh(box(r * 2.2, 0.1, r * 3.4), dark, 0, -len + 0.05, r * 0.5));
    body.add(pivot);
    legs.push(pivot);
    return pivot;
  };

  /** Bras articulé (pivot à l'épaule). */
  const arm = (x: number, y: number, len: number, r: number, forward = 0.3) => {
    const a = new THREE.Group();
    a.position.set(x, y, 0);
    a.add(mesh(box(r * 2, len * 0.5, r * 2), mat, 0, -len * 0.25, 0));
    const fore = new THREE.Group();
    fore.position.set(0, -len * 0.5, 0);
    fore.rotation.x = -forward;
    fore.add(mesh(box(r * 1.8, len * 0.5, r * 1.8), dark, 0, -len * 0.25, 0));
    fore.add(mesh(box(r * 2.2, r * 2, r * 2.2), dark, 0, -len * 0.52, 0));
    a.add(fore);
    body.add(a);
    arms.push(a);
    return a;
  };

  type Head = 'visor' | 'mask' | 'helmet' | 'hood' | 'infected';
  /** Corps humanoïde : bassin, torse en V, plastron, épaulettes, cou, tête. */
  const humanoid = (o: { head: Head; hip?: number; width?: number; pads?: boolean; pack?: boolean; hunch?: number }) => {
    const hip = o.hip ?? 0.78;
    const w = o.width ?? 1;
    const torsoY = hip + 0.45;
    const torso = new THREE.Group();
    torso.position.y = hip;
    torso.rotation.x = o.hunch ?? 0;
    body.add(torso);
    torso.add(mesh(box(0.46 * w, 0.2, 0.3), dark, 0, 0.06, 0));
    torso.add(mesh(box(0.36 * w, 0.22, 0.26), mat, 0, 0.24, 0));
    const chest = mesh(cyl(0.42 * w, 0.28 * w, 0.42, 4), mat, 0, 0.55, 0, 0, Math.PI / 4);
    chest.scale.set(1, 1, 0.58);
    torso.add(chest);
    torso.add(mesh(box(0.34 * w, 0.18, 0.06), trim, 0, 0.58, 0.17));
    if (o.pads !== false)
      for (const s of [-1, 1]) torso.add(mesh(box(0.2, 0.12, 0.3), dark, s * 0.34 * w, 0.74, 0, 0, 0, s * -0.35));
    if (o.pack) {
      torso.add(mesh(box(0.38 * w, 0.42, 0.18), dark, 0, 0.55, -0.24));
      torso.add(mesh(cyl(0.07, 0.07, 0.36, 6), trim, 0.12, 0.55, -0.35));
    }
    torso.add(mesh(cyl(0.08, 0.1, 0.1, 6), dark, 0, 0.8, 0));
    const hy = 0.98;
    if (o.head === 'visor') {
      torso.add(mesh(box(0.28, 0.3, 0.32), mat, 0, hy, 0));
      torso.add(mesh(box(0.3, 0.07, 0.06), glowMat, 0, hy + 0.02, 0.16));
      torso.add(mesh(box(0.22, 0.08, 0.1), dark, 0, hy - 0.12, 0.12));
      torso.add(mesh(cyl(0.012, 0.012, 0.25, 4), dark, 0.12, hy + 0.25, -0.08));
    } else if (o.head === 'mask') {
      torso.add(mesh(sph(0.2, 7, 5), dark, 0, hy, 0));
      torso.add(mesh(cyl(0.08, 0.1, 0.16, 6), mat, 0, hy - 0.06, 0.2, Math.PI / 2));
      for (const s of [-1, 1]) {
        torso.add(mesh(cyl(0.05, 0.05, 0.1, 6), trim, s * 0.13, hy - 0.1, 0.16, Math.PI / 2, 0, s * 0.5));
        torso.add(mesh(sph(0.045, 6, 4), glowMat, s * 0.08, hy + 0.05, 0.17));
      }
    } else if (o.head === 'helmet') {
      torso.add(mesh(box(0.34, 0.32, 0.36), dark, 0, hy, 0));
      torso.add(mesh(box(0.3, 0.2, 0.04), mat, 0, hy - 0.02, 0.19));
      torso.add(mesh(box(0.26, 0.04, 0.05), glowMat, 0, hy + 0.03, 0.21));
      torso.add(mesh(box(0.06, 0.08, 0.34), trim, 0, hy + 0.19, 0));
    } else if (o.head === 'hood') {
      torso.add(mesh(cone(0.27, 0.5, 6), dark, 0, hy + 0.08, -0.03));
      torso.add(mesh(sph(0.15, 6, 5), mat, 0, hy - 0.04, 0.06));
      torso.add(mesh(sph(0.05, 6, 4), glowMat, 0.07, hy, 0.18));
    } else {
      const head = mesh(blob(0.22, 3), mat, 0.05, hy - 0.05, 0.08);
      head.scale.set(1, 1.15, 0.95);
      torso.add(head);
      for (let k = 0; k < 4; k++) torso.add(mesh(sph(0.06, 5, 4), glowMat, Math.cos(k * 1.7) * 0.18, hy + 0.1 - k * 0.12, Math.sin(k * 1.7) * 0.12 + 0.1));
      torso.add(mesh(sph(0.1, 6, 4), glowMat, -0.22, 0.6, 0.12));
    }
    return { torso, torsoY, hip };
  };

  if (kind === 'rusher') {
    if (style === 'ruche') {
      // larve fouisseuse : segments chitineux, mandibules, épines dorsales
      for (let s = 0; s < 5; s++) {
        const r = 0.38 - s * 0.05;
        const seg = mesh(blob(r, s), s % 2 ? dark : mat, 0, 0.42 - s * 0.02, -s * 0.36 + 0.35);
        seg.scale.set(1, 0.85, 1.1);
        body.add(seg);
        if (s > 0) body.add(mesh(cone(0.06, 0.28, 4), dark, 0, 0.42 + r * 0.9, -s * 0.36 + 0.35, -0.3));
      }
      for (const s of [-1, 1]) {
        body.add(mesh(cone(0.07, 0.45, 4), dark, s * 0.15, 0.4, 0.78, Math.PI / 2 - 0.2, 0, s * 0.4));
        body.add(mesh(sph(0.06, 6, 4), glowMat, s * 0.13, 0.58, 0.62));
      }
      for (let s = 0; s < 3; s++) {
        leg(0.32, 0.25 - s * 0.38, 0.38, 0.045).rotation.z = -0.3;
        leg(-0.32, 0.25 - s * 0.38, 0.38, 0.045).rotation.z = 0.3;
      }
    } else if (style === 'colonie') {
      // colon contaminé : combinaison déchirée, tête bosselée, excroissances
      humanoid({ head: 'infected', hunch: 0.35, pads: false });
      leg2(0.15, 0.75, 0.085);
      leg2(-0.15, 0.75, 0.085);
      const a1 = arm(0.32, 1.42, 0.85, 0.06, 0.6);
      a1.rotation.z = 0.1;
      const a2 = arm(-0.32, 1.42, 0.85, 0.06, 0.6);
      a2.rotation.z = -0.1;
    } else {
      // araignée de maintenance : carapace hexagonale, capteur, pattes à deux segments
      const shell = mesh(cyl(0.5, 0.42, 0.3, 6), mat, 0, 0.62, 0);
      shell.scale.set(1, 1, 1.15);
      body.add(shell);
      body.add(mesh(cyl(0.3, 0.42, 0.08, 6), trim, 0, 0.8, 0));
      body.add(mesh(box(0.36, 0.2, 0.26), dark, 0, 0.6, 0.55));
      body.add(mesh(cyl(0.08, 0.08, 0.06, 8), glowMat, 0, 0.62, 0.7, Math.PI / 2));
      body.add(mesh(sph(0.05, 6, 4), glowMat, 0.13, 0.66, 0.68));
      body.add(mesh(sph(0.05, 6, 4), glowMat, -0.13, 0.66, 0.68));
      body.add(mesh(cyl(0.012, 0.012, 0.4, 4), dark, 0.15, 0.95, -0.1, 0.3));
      for (const z of [0.3, -0.05, -0.38]) {
        for (const s of [-1, 1]) {
          const p = new THREE.Group();
          p.position.set(s * 0.42, 0.62, z);
          p.add(mesh(box(0.42, 0.06, 0.06), dark, s * 0.2, 0.12, 0, 0, 0, s * 0.55));
          p.add(mesh(box(0.06, 0.72, 0.06), mat, s * 0.42, -0.2, 0, 0, 0, s * -0.15));
          p.add(mesh(cone(0.04, 0.1, 4), dark, s * 0.47, -0.58, 0, Math.PI));
          body.add(p);
          legs.push(p);
        }
      }
    }
    muzzle.position.set(0, 0.6, 0.6);
  } else if (kind === 'gunner') {
    if (style === 'ruche') {
      // cracheur : sac bulbeux translucide, trompe, pattes arquées
      body.add(mesh(blob(0.55, 7), mat, 0, 1.3, 0));
      body.add(mesh(sph(0.33, 8, 6), glowMat, 0, 1.42, 0.28));
      body.add(mesh(cone(0.2, 0.55, 6), dark, 0, 1.3, 0.62, Math.PI / 2));
      body.add(mesh(tor(0.16, 0.04), trim, 0, 1.3, 0.85));
      for (let k = 0; k < 5; k++) body.add(mesh(cone(0.07, 0.35, 4), dark, Math.cos(k * 1.3) * 0.3, 1.75, Math.sin(k * 1.3) * 0.3 - 0.15, -0.4));
      for (let a = 0; a < 4; a++) {
        const ang = (a / 4) * Math.PI * 2 + 0.4;
        const l = leg(Math.cos(ang) * 0.4, Math.sin(ang) * 0.4, 0.95, 0.06);
        l.rotation.z = Math.cos(ang) * 0.4;
        l.rotation.x = -Math.sin(ang) * 0.4;
        l.add(mesh(sph(0.08, 5, 4), dark, 0, -0.95, 0));
      }
      muzzle.position.set(0, 1.3, 0.9);
    } else {
      // garde synthétique (station) / pillard mercenaire (colonie)
      humanoid({ head: style === 'colonie' ? 'mask' : 'visor', pack: style === 'colonie' });
      leg2(0.15, 0.78, 0.09);
      leg2(-0.15, 0.78, 0.09);
      arm(-0.36, 1.52, 0.75, 0.065, 0.9);
      const gun = new THREE.Group();
      gun.position.set(0.36, 1.52, 0);
      gun.add(mesh(box(0.13, 0.32, 0.13), mat, 0, -0.16, 0));
      gun.add(mesh(box(0.12, 0.12, 0.22), dark, 0, -0.27, 0.12));
      gun.add(mesh(box(0.1, 0.13, 0.62), dark, 0, -0.22, 0.42));
      gun.add(mesh(cyl(0.03, 0.03, 0.25, 6), trim, 0, -0.18, 0.78, Math.PI / 2));
      gun.add(mesh(box(0.06, 0.16, 0.08), dark, 0, -0.35, 0.3));
      gun.add(mesh(box(0.04, 0.04, 0.1), glowMat, 0, -0.18, 0.92));
      body.add(gun);
      arms.push(gun);
      muzzle.position.set(0.36, 1.32, 0.95);
    }
  } else if (kind === 'flyer') {
    if (style === 'ruche') {
      // spore flottante : noyau bosselé, épines, filaments
      body.add(mesh(blob(0.45, 9), mat, 0, 0, 0));
      body.add(mesh(sph(0.2, 6, 4), glowMat, 0, 0, 0.36));
      for (let k = 0; k < 6; k++) {
        const s = mesh(cone(0.07, 0.4, 4), dark, Math.cos(k) * 0.4, Math.sin(k * 2) * 0.2 + 0.2, Math.sin(k) * 0.4);
        s.lookAt(Math.cos(k) * 3, 1, Math.sin(k) * 3);
        s.rotateX(Math.PI / 2);
        body.add(s);
      }
      for (let a = 0; a < 5; a++) {
        const t = mesh(cone(0.05, 0.9, 4), dark, Math.cos(a * 1.25) * 0.25, -0.6, Math.sin(a * 1.25) * 0.25, Math.PI);
        body.add(t);
        legs.push(t);
      }
    } else if (style === 'colonie') {
      // sonde de prospection : sphère, anneau gyroscopique, antenne, train
      body.add(mesh(sph(0.36, 8, 6), mat, 0, 0, 0));
      body.add(mesh(cyl(0.37, 0.37, 0.08, 8), trim, 0, 0, 0));
      body.add(mesh(cyl(0.02, 0.02, 0.8, 4), dark, 0, 0.55, 0));
      body.add(mesh(sph(0.05, 5, 4), glowMat, 0, 0.95, 0));
      body.add(mesh(cyl(0.12, 0.12, 0.1, 8), dark, 0, 0, 0.32, Math.PI / 2));
      body.add(mesh(sph(0.1, 6, 4), glowMat, 0, 0, 0.38));
      for (let k = 0; k < 3; k++) body.add(mesh(cyl(0.02, 0.01, 0.4, 4), dark, Math.cos(k * 2.1) * 0.25, -0.4, Math.sin(k * 2.1) * 0.25, Math.sin(k * 2.1) * 0.4, 0, -Math.cos(k * 2.1) * 0.4));
      const r = mesh(tor(0.6, 0.04), dark, 0, 0, 0, Math.PI / 2);
      body.add(r);
      spinners.push(r);
    } else {
      // drone de sécurité : cœur octaédrique, 4 bras à rotors, caméra
      body.add(mesh(oct(0.4), mat, 0, 0, 0));
      body.add(mesh(cyl(0.16, 0.16, 0.1, 8), dark, 0, 0, 0.3, Math.PI / 2));
      body.add(mesh(sph(0.12, 6, 4), glowMat, 0, 0, 0.36));
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
        body.add(mesh(box(0.5, 0.05, 0.06), dark, Math.cos(a) * 0.4, 0.1, Math.sin(a) * 0.4, 0, -a));
        const rot = new THREE.Group();
        rot.position.set(Math.cos(a) * 0.62, 0.15, Math.sin(a) * 0.62);
        rot.rotation.x = Math.PI / 2;
        rot.add(mesh(box(0.36, 0.04, 0.015), trim));
        rot.add(mesh(box(0.015, 0.36, 0.04), trim));
        body.add(rot);
        spinners.push(rot);
      }
      const ring = mesh(tor(0.66, 0.025), glowMat, 0, 0.1, 0, Math.PI / 2);
      body.add(ring);
    }
    muzzle.position.set(0, 0, 0.5);
  } else if (kind === 'heavy') {
    if (style === 'ruche') {
      // gardien chitineux : carapace à plaques, cornes, quatre pattes massives
      body.add(mesh(blob(0.85, 11), mat, 0, 1.5, 0));
      for (let k = 0; k < 4; k++) {
        const plate = mesh(sph(0.75 - k * 0.08, 8, 4, ), dark, 0, 1.75 + k * 0.05, -0.2 + k * 0.25);
        plate.scale.set(1.1, 0.45, 0.6);
        body.add(plate);
      }
      for (let s = 0; s < 6; s++) {
        const c = mesh(cone(0.16, 0.8, 5), trim, Math.cos(s) * 0.7, 1.7 + Math.sin(s * 2) * 0.3, Math.sin(s) * 0.7);
        c.lookAt(Math.cos(s) * 3, 2.5, Math.sin(s) * 3);
        c.rotateX(Math.PI / 2);
        body.add(c);
      }
      for (const s of [-1, 1]) body.add(mesh(cone(0.12, 0.7, 5), dark, s * 0.35, 1.9, 0.75, 1.0, 0, s * 0.4));
      body.add(mesh(sph(0.22, 6, 4), glowMat, 0, 1.55, 0.8));
      for (const [x, z] of [[0.5, 0.3], [-0.5, 0.3], [0.5, -0.3], [-0.5, -0.3]]) {
        const l = leg(x, z, 1, 0.15);
        l.add(mesh(cone(0.18, 0.3, 5), dark, 0, -0.95, 0, Math.PI));
      }
    } else {
      // unité de confinement / exo-foreuse : méca bipède à cockpit
      body.add(mesh(box(1.2, 0.9, 0.8), mat, 0, 1.6, 0));
      body.add(mesh(box(1.25, 0.12, 0.84), trim, 0, 1.25, 0));
      body.add(mesh(box(1.6, 0.4, 0.9), dark, 0, 2.15, 0));
      body.add(mesh(box(0.6, 0.35, 0.06), glowMat, 0, 1.75, 0.42));
      body.add(mesh(box(0.7, 0.45, 0.1), dark, 0, 1.75, 0.38));
      body.add(mesh(box(0.5, 0.32, 0.5), mat, 0, 2.48, 0.05));
      body.add(mesh(box(0.4, 0.07, 0.05), glowMat, 0, 2.5, 0.31));
      for (const s of [-1, 1]) {
        body.add(mesh(cyl(0.07, 0.07, 0.6, 6), dark, s * 0.4, 2.35, -0.5));
        body.add(mesh(cyl(0.09, 0.09, 0.08, 6), trim, s * 0.4, 2.65, -0.5));
      }
      for (const x of [0.35, -0.35]) {
        const p = leg2(x, 1.05, 0.17);
        p.add(mesh(box(0.5, 0.12, 0.6), dark, 0, -1.0, 0.1));
      }
      const armR = new THREE.Group();
      armR.position.set(0.95, 1.9, 0);
      armR.add(mesh(box(0.42, 0.42, 0.42), dark, 0, 0, 0));
      if (style === 'colonie') {
        armR.add(mesh(cyl(0.18, 0.2, 0.4, 8), mat, 0, -0.25, 0.25, Math.PI / 2));
        const drill = mesh(cone(0.24, 1.1, 8), trim, 0, -0.25, 0.95, Math.PI / 2);
        armR.add(drill);
        spinners.push(drill);
      } else {
        armR.add(mesh(box(0.32, 0.32, 1.0), mat, 0, -0.2, 0.45));
        armR.add(mesh(cyl(0.1, 0.1, 0.3, 6), dark, 0, -0.2, 1.05, Math.PI / 2));
      }
      const armL = new THREE.Group();
      armL.position.set(-0.95, 1.9, 0);
      armL.add(mesh(box(0.42, 0.42, 0.42), dark, 0, 0, 0));
      armL.add(mesh(box(0.34, 0.34, 1.0), mat, 0, -0.2, 0.42));
      for (const dy of [-0.1, -0.3]) armL.add(mesh(cyl(0.06, 0.06, 0.3, 6), dark, 0, dy, 1.0, Math.PI / 2));
      armL.add(mesh(box(0.15, 0.15, 0.1), glowMat, 0, -0.2, 1.16));
      body.add(armR, armL);
      arms.push(armR, armL);
    }
    muzzle.position.set(-0.95, 1.7, 1.15);
  } else if (kind === 'kamikaze') {
    if (style === 'colonie') {
      // colon piégé : gilet de charges et fils
      humanoid({ head: 'infected', hunch: 0.2, pads: false });
      for (let k = 0; k < 4; k++) body.add(mesh(cyl(0.065, 0.065, 0.3, 6), glowMat, -0.2 + k * 0.135, 1.32, 0.2));
      body.add(mesh(box(0.5, 0.06, 0.05), trim, 0, 1.48, 0.21));
      body.add(mesh(tor(0.2, 0.012, Math.PI), dark, 0, 1.2, 0.22, 0, 0, Math.PI));
      leg2(0.14, 0.75, 0.08);
      leg2(-0.14, 0.75, 0.08);
      arm(0.32, 1.45, 0.75, 0.055, 0.3);
      arm(-0.32, 1.45, 0.75, 0.055, 0.3);
      muzzle.position.set(0, 1.1, 0.3);
    } else {
      // bulbe explosif : poche veinée qui pulse
      const bulb = mesh(blob(0.5, 5), mat, 0, 0.72, 0);
      body.add(bulb);
      body.add(mesh(sph(0.34, 8, 6), glowMat, 0, 0.78, 0.22));
      for (let k = 0; k < 6; k++) body.add(mesh(tor(0.5, 0.025, Math.PI), dark, 0, 0.72, 0, 0, (k / 6) * Math.PI, Math.PI / 2));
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
      // œil de veille : tourelle sur trépied, long canon, lunette
      body.add(mesh(cyl(0.3, 0.34, 0.4, 6), mat, 0, 1.6, 0));
      body.add(mesh(cyl(0.34, 0.34, 0.06, 6), trim, 0, 1.42, 0));
      body.add(mesh(cyl(0.16, 0.16, 0.12, 8), dark, 0, 1.65, 0.3, Math.PI / 2));
      body.add(mesh(sph(0.12, 8, 6), glowMat, 0, 1.65, 0.36));
      body.add(mesh(box(0.08, 0.08, 1.3), dark, 0.18, 1.55, 0.6));
      body.add(mesh(cyl(0.05, 0.05, 0.3, 6), mat, 0.18, 1.65, 0.4, Math.PI / 2));
      body.add(mesh(box(0.12, 0.12, 0.14), trim, 0.18, 1.55, 1.25));
      for (let k = 0; k < 3; k++) {
        const ang = (k / 3) * Math.PI * 2;
        const l = leg(Math.cos(ang) * 0.2, Math.sin(ang) * 0.2, 1.4, 0.05);
        l.rotation.z = Math.cos(ang) * 0.35;
        l.rotation.x = -Math.sin(ang) * 0.35;
      }
      muzzle.position.set(0.18, 1.55, 1.32);
    } else {
      // tireur des crêtes : capuche, cape, fusil long à lunette
      humanoid({ head: 'hood', pads: false, pack: true });
      body.add(mesh(cyl(0.3, 0.45, 0.8, 6), dark, 0, 1.15, -0.05));
      leg2(0.14, 0.8, 0.085);
      leg2(-0.14, 0.8, 0.085);
      arm(-0.32, 1.55, 0.7, 0.06, 1.0);
      const gun = new THREE.Group();
      gun.position.set(0.3, 1.45, 0.1);
      gun.add(mesh(box(0.07, 0.1, 1.35), dark, 0, 0, 0.45));
      gun.add(mesh(cyl(0.045, 0.045, 0.3, 6), mat, 0, 0.1, 0.25, Math.PI / 2));
      gun.add(mesh(sph(0.04, 6, 4), glowMat, 0, 0.1, 0.42));
      gun.add(mesh(box(0.08, 0.12, 0.3), mat, 0, -0.04, -0.15));
      body.add(gun);
      arms.push(gun);
      muzzle.position.set(0.3, 1.45, 1.15);
    }
  } else if (kind === 'shielder') {
    // garde anti-émeute : armure lourde, casque à visière, grand bouclier
    humanoid({ head: 'helmet', width: 1.15 });
    leg2(0.17, 0.8, 0.105);
    leg2(-0.17, 0.8, 0.105);
    arm(-0.4, 1.55, 0.75, 0.075, 0.5);
    const sh = new THREE.Group();
    sh.name = 'shield';
    sh.position.set(0, 1.15, 0.55);
    sh.add(mesh(box(1.25, 1.7, 0.08), dark, 0, 0, 0));
    sh.add(mesh(box(1.1, 0.5, 0.1), mat, 0, 0.35, 0.01));
    sh.add(mesh(box(0.5, 0.14, 0.11), glowMat, 0, 0.35, 0.02));
    sh.add(mesh(box(1.3, 0.06, 0.1), glowMat, 0, 0.85, 0));
    sh.add(mesh(box(1.3, 0.06, 0.1), glowMat, 0, -0.85, 0));
    sh.add(mesh(box(1.1, 0.14, 0.1), trim, 0, -0.55, 0.01));
    for (const s of [-1, 1]) sh.add(mesh(box(0.06, 1.6, 0.12), mat, s * 0.6, 0, 0.01));
    body.add(sh);
    muzzle.position.set(0, 1.2, 0.7);
  } else if (kind === 'summoner') {
    // pondeuse : abdomen gonflé, œufs dorsaux, tête à mandibules
    const abdomen = mesh(blob(0.7, 13), mat, 0, 1.0, -0.15);
    abdomen.scale.set(1, 0.9, 1.25);
    body.add(abdomen);
    for (let k = 0; k < 5; k++) {
      const band = mesh(tor(0.66 - Math.abs(k - 2) * 0.08, 0.04), dark, 0, 1.0, -0.6 + k * 0.22);
      body.add(band);
    }
    body.add(mesh(blob(0.35, 14), dark, 0, 1.15, 0.72));
    for (const s of [-1, 1]) {
      body.add(mesh(sph(0.1, 6, 4), glowMat, s * 0.13, 1.25, 1.0));
      body.add(mesh(cone(0.05, 0.3, 4), trim, s * 0.12, 1.02, 1.05, Math.PI / 2 + 0.3, 0, s * 0.3));
    }
    for (let k = 0; k < 6; k++) {
      const egg = mesh(sph(0.2, 7, 5), glowMat, Math.cos(k) * 0.35, 1.62 + Math.sin(k * 2) * 0.1, Math.sin(k) * 0.35 - 0.25);
      egg.scale.set(1, 1.3, 1);
      body.add(egg);
    }
    for (let k = 0; k < 3; k++) {
      leg(0.55, 0.4 - k * 0.4, 0.7, 0.07).rotation.z = -0.35;
      leg(-0.55, 0.4 - k * 0.4, 0.7, 0.07).rotation.z = 0.35;
    }
    muzzle.position.set(0, 1.1, 1.0);
  } else {
    // BOSS
    if (style === 'station') {
      // Superviseur IRIS : noyau à facettes, œil, anneaux, panneaux orbitaux
      body.add(mesh(ico(1.3, 1), mat, 0, 3, 0));
      body.add(mesh(ico(1.36, 0), dark, 0, 3, 0)).scale.set(1, 1, 0.6);
      body.add(mesh(cyl(0.75, 0.75, 0.3, 12), dark, 0, 3, 0.95, Math.PI / 2));
      body.add(mesh(sph(0.62, 10, 8), glowMat, 0, 3, 1.05));
      body.add(mesh(tor(0.78, 0.06), trim, 0, 3, 1.1));
      for (let k = 0; k < 3; k++) {
        const r = mesh(tor(2 + k * 0.45, 0.08), k === 1 ? glowMat : dark, 0, 3, 0, k * 1.1, k * 0.7);
        body.add(r);
        spinners.push(r);
      }
      const orbit = new THREE.Group();
      orbit.position.y = 3;
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        orbit.add(mesh(box(0.5, 0.8, 0.1), mat, Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6, 0, -a + Math.PI / 2));
        orbit.add(mesh(box(0.3, 0.06, 0.12), glowMat, Math.cos(a) * 2.6, 0.2, Math.sin(a) * 2.6, 0, -a + Math.PI / 2));
      }
      body.add(orbit);
      spinners.push(orbit);
    } else if (style === 'colonie') {
      // La Moissonneuse : méca agricole géant, rotor à lames, silos, cabine
      body.add(mesh(box(3, 1.8, 2.4), mat, 0, 2.6, 0));
      body.add(mesh(box(3.05, 0.2, 2.45), trim, 0, 1.8, 0));
      body.add(mesh(box(2, 1, 1.6), dark, 0, 3.9, -0.2));
      body.add(mesh(box(1.6, 0.6, 0.08), glowMat, 0, 3.95, 0.62));
      for (const s of [-1, 1]) {
        body.add(mesh(cyl(0.35, 0.35, 1.8, 8), dark, s * 1.2, 4.2, -0.9));
        body.add(mesh(cone(0.36, 0.4, 8), mat, s * 1.2, 5.3, -0.9));
        body.add(mesh(cyl(0.1, 0.1, 1.2, 6), dark, s * 0.6, 4.7, -1.0));
      }
      for (const x of [-1.1, 1.1])
        for (const z of [-0.8, 0.8]) {
          const l = leg(x, z, 1.8, 0.3);
          l.add(mesh(box(0.7, 0.2, 0.8), dark, 0, -1.75, 0));
          l.add(mesh(box(0.45, 0.3, 0.45), trim, 0, -0.9, 0.2));
        }
      const blade = new THREE.Group();
      blade.position.set(0, 2.2, 1.6);
      blade.add(mesh(cyl(0.35, 0.35, 0.4, 8), dark, 0, 0, 0, Math.PI / 2));
      for (let k = 0; k < 6; k++) {
        const b = mesh(box(0.18, 1.7, 0.1), glowMat, 0, 0, 0);
        b.rotation.z = (k / 6) * Math.PI;
        blade.add(b);
      }
      body.add(blade);
      spinners.push(blade);
      muzzle.position.set(0, 3.9, 1);
    } else {
      // La Matrone : masse organique, couronne d'épines, yeux, tentacules
      body.add(mesh(blob(1.6, 21), mat, 0, 2.6, 0));
      body.add(mesh(blob(1.0, 22), dark, 0, 3.8, 0.5));
      for (let k = 0; k < 7; k++) {
        const s = mesh(cone(0.18, 1.1, 5), trim, Math.cos(k * 0.9) * 0.8, 4.5, Math.sin(k * 0.9) * 0.6 + 0.3);
        s.rotation.set(Math.sin(k * 0.9) * 0.5 - 0.2, 0, -Math.cos(k * 0.9) * 0.5);
        body.add(s);
      }
      for (let k = 0; k < 7; k++) body.add(mesh(sph(0.16 + (k % 3) * 0.05, 6, 4), glowMat, Math.cos(k) * 0.55, 3.9 + Math.sin(k * 2) * 0.35, 1.35));
      for (let k = 0; k < 4; k++) {
        const band = mesh(tor(1.4 - k * 0.15, 0.06), dark, 0, 2.0 + k * 0.4, 0, Math.PI / 2);
        body.add(band);
      }
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2;
        const t = new THREE.Group();
        t.position.set(Math.cos(ang) * 1.4, 1.8, Math.sin(ang) * 1.4);
        t.add(mesh(cone(0.25, 2.2, 5), dark, 0, -0.9, 0, Math.PI));
        for (let s = 0; s < 3; s++) t.add(mesh(sph(0.1, 5, 4), glowMat, 0.15, -0.4 - s * 0.5, 0));
        t.rotation.z = Math.cos(ang) * 0.5;
        t.rotation.x = -Math.sin(ang) * 0.5;
        body.add(t);
        legs.push(t);
      }
    }
    if (style !== 'colonie') muzzle.position.set(0, 3, 1.4);
  }

  add(muzzle);
  if (elite && kind !== 'boss') {
    const aura = mesh(tor(0.7, 0.03), glowMat, 0, 0.08, 0, Math.PI / 2);
    root.add(aura);
    spinners.push(aura);
  }
  return { root, body, legs, arms, spinners, muzzle, materials: [mat, dark, trim], glowMat };
}

export function disposeEnemyModel(m: EnemyModel) {
  for (const mat of m.materials) mat.dispose();
  m.glowMat.dispose();
}
