import * as THREE from 'three';
import type { WeaponDef, WeaponKind } from '../data/classes';
import { glowSprite } from '../world/textures';
import { edgeWear, grain, pixelTexture, ps1 } from '../core/retro';

// Arme en vue subjective : modèles low-poly façon PS1 (profils extrudés biseautés,
// textures en gros pixels), recul, balancement, flash de bouche, visée à la mire.

const D = 8; // densité de texture : une tuile de texture pour 12,5 cm
const S = 0.62; // échelle de l'arme dans la vue

// ---------------------------------------------------------------- textures partagées

let TEX: Record<'metal' | 'polymer' | 'paint' | 'hazard' | 'wood', THREE.Texture> | null = null;
function textures() {
  if (TEX) return TEX;
  TEX = {
    // métal usiné : plaques, rainures, arêtes usées
    metal: pixelTexture(32, (g, s, r) => {
      g.fillStyle = '#b4b8be';
      g.fillRect(0, 0, s, s);
      g.fillStyle = 'rgba(0,0,0,0.28)';
      g.fillRect(0, s / 2, s, 1);
      g.fillRect(s / 2, 0, 1, s / 2);
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.fillRect(0, s / 2 + 1, s, 1);
      for (let k = 0; k < 5; k++) {
        g.fillStyle = 'rgba(255,255,255,0.12)';
        g.fillRect(Math.floor(r() * s), Math.floor(r() * s), 2 + Math.floor(r() * 6), 1);
      }
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(3, 3, 2, 2);
      g.fillRect(s - 5, s - 5, 2, 2);
      edgeWear(g, s, r);
      grain(g, s, r, 0.1);
    }, 11),
    // polymère grenelé
    polymer: pixelTexture(32, (g, s, r) => {
      g.fillStyle = '#8a8a8e';
      g.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 2)
        for (let x = (y / 2) % 2; x < s; x += 2) {
          g.fillStyle = `rgba(0,0,0,${0.12 + r() * 0.1})`;
          g.fillRect(x, y, 1, 1);
        }
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.fillRect(0, 0, s, 1);
      edgeWear(g, s, r, 'rgba(255,255,255,0.1)');
    }, 12),
    // peinture écaillée + marquages au pochoir
    paint: pixelTexture(32, (g, s, r) => {
      g.fillStyle = '#d0d0d0';
      g.fillRect(0, 0, s, s);
      for (let k = 0; k < 6; k++) {
        g.fillStyle = 'rgba(60,60,64,0.55)';
        const x = Math.floor(r() * s);
        const y = Math.floor(r() * s);
        const w = 1 + Math.floor(r() * 4);
        g.fillRect(x, y, w, 1 + Math.floor(r() * 2));
        g.fillRect(x + 1, y + 1, Math.max(1, w - 2), 1);
      }
      g.fillStyle = 'rgba(20,20,20,0.45)';
      g.fillRect(4, s - 8, 10, 1);
      g.fillRect(4, s - 6, 6, 1);
      for (let k = 0; k < 4; k++) g.fillRect(18 + k * 3, s - 8, 2, 3);
      edgeWear(g, s, r, 'rgba(255,255,255,0.3)');
      grain(g, s, r, 0.12);
    }, 13),
    // bandes de danger
    hazard: pixelTexture(32, g => {
      g.fillStyle = '#e2b21c';
      g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#141414';
      for (let k = -32; k < 64; k += 12) {
        g.beginPath();
        g.moveTo(k, 32);
        g.lineTo(k + 6, 32);
        g.lineTo(k + 38, 0);
        g.lineTo(k + 32, 0);
        g.fill();
      }
    }, 14),
    // bois / composite brun
    wood: pixelTexture(32, (g, s, r) => {
      g.fillStyle = '#c09070';
      g.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y++) {
        g.fillStyle = `rgba(60,30,10,${0.1 + 0.25 * Math.abs(Math.sin(y * 0.9 + r() * 0.6))})`;
        g.fillRect(0, y, s, 1);
      }
      grain(g, s, r, 0.1);
    }, 15),
  };
  return TEX;
}

// ---------------------------------------------------------------- géométrie

function scaleUV(g: THREE.BufferGeometry, su: number, sv: number) {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * su, uv.getY(k) * sv);
  return g;
}

/** Boîte dont la texture garde la même densité sur chaque face. */
function bx(w: number, h: number, d: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++)
    for (let v = 0; v < 4; v++) {
      const k = f * 4 + v;
      uv.setXY(k, uv.getX(k) * dims[f][0] * D, uv.getY(k) * dims[f][1] * D);
    }
  return g;
}

/** Cylindre le long de l'axe z (vers l'avant). */
function cz(rt: number, rb: number, len: number, seg = 8, open = false) {
  const g = new THREE.CylinderGeometry(rt, rb, len, seg, 1, open);
  scaleUV(g, Math.PI * 2 * Math.max(rt, rb) * D, len * D);
  g.rotateX(Math.PI / 2);
  return g;
}

/** Cylindre le long de l'axe x (latéral). */
function cx(r: number, len: number, seg = 10) {
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  scaleUV(g, Math.PI * 2 * r * D, len * D);
  g.rotateZ(Math.PI / 2);
  return g;
}

/** Profil latéral (z, y) extrudé sur la largeur, arêtes biseautées. */
function prof(pts: [number, number][], width: number, holes: [number, number][][] = [], bevel = 0.005) {
  const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([z, y]) => new THREE.Vector2(z, y))));
  const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.001, width - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 4 });
  g.rotateY(-Math.PI / 2);
  g.computeBoundingBox();
  const bb = g.boundingBox!;
  g.translate(-(bb.min.x + bb.max.x) / 2, 0, 0);
  scaleUV(g, D, D);
  return g;
}

type Mat = 'metal' | 'dark' | 'paint' | 'paint2' | 'glow' | 'glass' | 'fluid' | 'brass' | 'shell' | 'hazard' | 'wood' | 'lens' | 'reticle' | 'scopeIn';

interface Palette {
  metal: number;
  dark: number;
  paint: number;
}

const PALETTES: Record<WeaponKind, Palette> = {
  rifle: { metal: 0x7a808c, dark: 0x3a3e46, paint: 0x6b7a4c },
  shotgun: { metal: 0x6a6e76, dark: 0x34373e, paint: 0x8a5a36 },
  rail: { metal: 0x5a5e6a, dark: 0x2c2f38, paint: 0xd6dae2 },
  arc: { metal: 0x5a5e66, dark: 0x2e3036, paint: 0xd2a028 },
  plasma: { metal: 0x9a9ea6, dark: 0x40444c, paint: 0xa83422 },
  launcher: { metal: 0x6c7078, dark: 0x30333a, paint: 0x5a6638 },
  minigun: { metal: 0x7a7e88, dark: 0x3a3e46, paint: 0x5e6a40 },
};

export class ViewModel {
  root = new THREE.Group();
  private gun = new THREE.Group();
  muzzle = new THREE.Object3D();
  private flash: THREE.Sprite;
  private flashT = 0;
  private recoil = 0;
  private reloadT = 0;
  private reloadMax = 1;
  private sprintK = 0;
  private raiseT = 0;
  private spinner = new THREE.Group();
  private drum: THREE.Object3D | null = null;
  spinSpeed = 0;
  private castT = 0;
  private bobT = 0;
  private sway = new THREE.Vector2();
  private glow: THREE.MeshBasicMaterial;
  private fluidMat: THREE.MeshBasicMaterial;
  private coil: THREE.Object3D[] = [];
  private disposables: { dispose(): void }[] = [];
  private mats = new Map<Mat, THREE.Material>();
  private pal: Palette;
  /** Centre de la mire au-dessus de l'axe de l'arme (repère local). */
  private sightY = 0.14;
  private sightZ = -0.12;
  private aimK = 0;
  private hip = new THREE.Vector3(0.22, -0.2, -0.33);
  private ads = new THREE.Vector3();

  constructor(w: WeaponDef | WeaponKind, color: string) {
    const kind: WeaponKind = typeof w === 'string' ? w : w.kind;
    const variant = typeof w === 'string' ? '' : w.id ?? w.name;
    this.pal = PALETTES[kind] ?? PALETTES.rifle;
    this.glow = ps1(new THREE.MeshBasicMaterial({ color }));
    this.fluidMat = ps1(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 }));
    this.disposables.push(this.glow, this.fluidMat);
    this.build(kind, variant);
    this.gun.add(this.muzzle);
    const ft = glowSprite('#ffffff');
    const fm = new THREE.SpriteMaterial({ map: ft, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    this.disposables.push(ft, fm);
    this.flash = new THREE.Sprite(fm);
    this.flash.scale.setScalar(0.35);
    this.flash.visible = false;
    this.muzzle.add(this.flash);
    this.root.add(this.gun);
    this.root.position.copy(this.hip);
    this.root.scale.setScalar(S);
    // pose de visée : le centre du réticule sur l'axe de la caméra, à 22 cm de l'œil
    this.ads.set(0, -this.sightY * S, -0.22 - this.sightZ * S);
    this.root.traverse(o => {
      o.frustumCulled = false;
    });
  }

  private mat(key: Mat): THREE.Material {
    if (key === 'glow') return this.glow;
    if (key === 'fluid') return this.fluidMat;
    const hit = this.mats.get(key);
    if (hit) return hit;
    const T = textures();
    const p = this.pal;
    let m: THREE.Material;
    switch (key) {
      case 'metal': m = new THREE.MeshStandardMaterial({ map: T.metal, color: p.metal, roughness: 0.42, metalness: 0.55, flatShading: true }); break;
      case 'dark': m = new THREE.MeshStandardMaterial({ map: T.polymer, color: p.dark, roughness: 0.75, metalness: 0.15, flatShading: true }); break;
      case 'scopeIn': m = new THREE.MeshStandardMaterial({ map: T.polymer, color: p.dark, roughness: 0.75, metalness: 0.15, flatShading: true, side: THREE.DoubleSide }); break;
      case 'paint': m = new THREE.MeshStandardMaterial({ map: T.paint, color: p.paint, roughness: 0.6, metalness: 0.25, flatShading: true }); break;
      case 'paint2': m = new THREE.MeshStandardMaterial({ map: T.paint, color: 0xb02a22, roughness: 0.6, metalness: 0.2, flatShading: true }); break;
      case 'wood': m = new THREE.MeshStandardMaterial({ map: T.wood, color: 0x9a6a46, roughness: 0.8, metalness: 0, flatShading: true }); break;
      case 'hazard': m = new THREE.MeshStandardMaterial({ map: T.hazard, roughness: 0.6, metalness: 0.2, flatShading: true }); break;
      case 'brass': m = new THREE.MeshStandardMaterial({ color: 0xc8a050, roughness: 0.3, metalness: 0.85, flatShading: true }); break;
      case 'shell': m = new THREE.MeshStandardMaterial({ color: 0xb0261e, roughness: 0.55, metalness: 0.1, flatShading: true }); break;
      case 'glass': m = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.16, depthWrite: false }); break;
      case 'lens': m = new THREE.MeshBasicMaterial({ color: 0x1a3a5a, transparent: true, opacity: 0.35, depthWrite: false }); break;
      default: m = new THREE.MeshBasicMaterial({ color: 0xff3355, transparent: true, opacity: 0.95, depthTest: false }); break;
    }
    if (key !== 'reticle') ps1(m); // le réticule reste net
    this.mats.set(key, m);
    this.disposables.push(m);
    return m;
  }

  private part(geo: THREE.BufferGeometry, key: Mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, parent: THREE.Object3D = this.gun) {
    this.disposables.push(geo);
    const o = new THREE.Mesh(geo, this.mat(key));
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    parent.add(o);
    return o;
  }

  private reticle(y: number, z: number) {
    const ring = this.part(new THREE.TorusGeometry(0.009, 0.0012, 4, 20), 'reticle', 0, y, z - 0.004);
    ring.renderOrder = 2;
    const dot = this.part(new THREE.CircleGeometry(0.0016, 8), 'reticle', 0, y, z - 0.004);
    dot.renderOrder = 2;
  }

  /** Mire holographique posée en `baseY`, centre du réticule à baseY + 0.055. */
  private holo(baseY: number, z: number) {
    this.sightY = baseY + 0.055;
    this.sightZ = z;
    const y = this.sightY;
    // socle bas et étroit, cadre fin : la fenêtre reste dégagée en visée
    this.part(bx(0.03, 0.012, 0.07), 'dark', 0, baseY + 0.006, z + 0.01);
    this.part(prof([[0.02, 0], [-0.02, 0], [-0.02, 0.012], [0.02, 0.03]], 0.012, [], 0.002), 'metal', -0.036, baseY + 0.008, z);
    this.part(prof([[0.02, 0], [-0.02, 0], [-0.02, 0.012], [0.02, 0.03]], 0.012, [], 0.002), 'metal', 0.036, baseY + 0.008, z);
    this.part(bx(0.006, 0.07, 0.012), 'metal', -0.04, y, z);
    this.part(bx(0.006, 0.07, 0.012), 'metal', 0.04, y, z);
    this.part(bx(0.086, 0.006, 0.014), 'metal', 0, y + 0.035, z);
    this.part(bx(0.006, 0.006, 0.016), 'glow', 0.04, y + 0.035, z + 0.004);
    this.reticle(y, z);
    this.part(new THREE.PlaneGeometry(0.074, 0.064), 'glass', 0, y, z + 0.002);
  }

  /** Lunette : tube creux, lentille avant, réticule à l'oculaire (arrière). */
  private scope(y: number, zRear: number, len: number, r: number, mountY: number) {
    this.sightY = y;
    this.sightZ = zRear - 0.004;
    this.part(cz(r, r, len, 10, true), 'scopeIn', 0, y, zRear - len / 2);
    this.part(cz(r * 1.3, r * 1.25, 0.035, 10), 'metal', 0, y, zRear - 0.018);
    this.part(cz(r * 1.35, r * 1.15, 0.05, 10), 'metal', 0, y, zRear - len + 0.025);
    this.part(new THREE.CircleGeometry(r * 0.95, 10), 'lens', 0, y, zRear - len + 0.004);
    this.part(new THREE.RingGeometry(r * 0.85, r * 1.3, 12), 'dark', 0, y, zRear + 0.001);
    this.part(cx(r * 0.35, 0.02, 6), 'metal', r + 0.008, y, zRear - len * 0.45);
    this.part(cz(r * 0.4, r * 0.4, 0.02, 6), 'metal', 0, y + r + 0.008, zRear - len * 0.45, Math.PI / 2);
    for (const zz of [zRear - 0.05, zRear - len + 0.07]) this.part(bx(0.03, y - r - mountY, 0.025), 'metal', 0, mountY + (y - r - mountY) / 2, zz);
    this.reticle(y, this.sightZ);
  }

  private build(kind: WeaponKind, variant: string) {
    const P = this.part.bind(this);
    if (kind === 'rifle') {
      // Fusil Marteau-K : carabine d'assaut industrielle, crosse squelette
      P(prof([[0.1, -0.01], [0.1, 0.045], [0.06, 0.06], [-0.3, 0.06], [-0.34, 0.035], [-0.34, -0.01]], 0.08), 'paint');
      P(prof([[0.08, -0.01], [-0.26, -0.01], [-0.26, -0.045], [-0.12, -0.06], [0.02, -0.06], [0.08, -0.04]], 0.07), 'metal');
      P(prof([[-0.34, 0.045], [-0.6, 0.04], [-0.63, 0.02], [-0.63, -0.03], [-0.34, -0.035]], 0.072, [
        [[-0.38, 0.025], [-0.43, 0.025], [-0.43, 0.008], [-0.38, 0.008]],
        [[-0.46, 0.025], [-0.51, 0.025], [-0.51, 0.008], [-0.46, 0.008]],
        [[-0.54, 0.025], [-0.58, 0.025], [-0.58, 0.008], [-0.54, 0.008]],
      ]), 'dark');
      P(cz(0.012, 0.012, 0.3, 6), 'metal', 0, 0.016, -0.48);
      P(bx(0.004, 0.008, 0.24), 'glow', 0.038, -0.014, -0.48);
      P(bx(0.004, 0.008, 0.24), 'glow', -0.038, -0.014, -0.48);
      P(cz(0.014, 0.014, 0.2, 8), 'metal', 0, 0.006, -0.72);
      P(bx(0.032, 0.036, 0.03), 'metal', 0, 0.016, -0.65);
      P(bx(0.036, 0.036, 0.075), 'dark', 0, 0.006, -0.84);
      for (const z of [-0.825, -0.85]) {
        P(bx(0.042, 0.008, 0.01), 'metal', 0, 0.012, z);
        P(bx(0.042, 0.008, 0.01), 'metal', 0, -0.002, z);
      }
      P(prof([[-0.14, -0.04], [-0.21, -0.04], [-0.24, -0.2], [-0.17, -0.215]], 0.045), 'metal');
      P(bx(0.05, 0.012, 0.07), 'dark', 0, -0.205, -0.205, -0.25);
      P(prof([[0.04, -0.05], [-0.02, -0.05], [0.005, -0.19], [0.065, -0.18]], 0.055), 'dark');
      P(prof([[-0.02, -0.06], [-0.1, -0.06], [-0.1, -0.1], [-0.02, -0.1]], 0.01, [[[-0.03, -0.07], [-0.09, -0.07], [-0.09, -0.09], [-0.03, -0.09]]], 0), 'metal');
      P(prof([[0.1, 0.04], [0.23, 0.035], [0.25, -0.09], [0.2, -0.1], [0.1, -0.03]], 0.05, [[[0.135, 0.015], [0.2, 0.012], [0.21, -0.06], [0.15, -0.035]]]), 'paint');
      P(bx(0.056, 0.13, 0.02), 'dark', 0, -0.025, 0.25);
      P(bx(0.004, 0.025, 0.07), 'dark', 0.042, 0.03, -0.08);
      P(bx(0.03, 0.014, 0.03), 'metal', 0.05, 0.035, 0.0);
      P(bx(0.04, 0.012, 0.32), 'dark', 0, 0.066, -0.13);
      for (let k = 0; k < 10; k++) P(bx(0.044, 0.006, 0.012), 'metal', 0, 0.074, 0.01 - k * 0.03);
      P(bx(0.002, 0.02, 0.06), 'hazard', -0.041, 0.04, -0.2);
      this.holo(0.077, -0.06);
      this.muzzle.position.set(0, 0.006, -0.89);
    } else if (kind === 'rail' && variant.includes('Écho')) {
      // Fusil à fléchettes Écho : carabine compacte, chargeur tambour
      P(prof([[0.14, -0.02], [0.14, 0.04], [0.08, 0.055], [-0.22, 0.055], [-0.3, 0.03], [-0.3, -0.03], [-0.05, -0.04], [0.06, -0.05]], 0.07), 'paint');
      P(cz(0.028, 0.03, 0.26, 8), 'dark', 0, 0.01, -0.42);
      for (let k = 0; k < 3; k++) this.coil.push(P(new THREE.TorusGeometry(0.036, 0.007, 4, 10), 'glow', 0, 0.01, -0.36 - k * 0.07));
      P(cz(0.012, 0.012, 0.08, 6), 'metal', 0, 0.01, -0.58);
      P(cx(0.065, 0.045, 12), 'metal', 0, -0.085, -0.12);
      P(cx(0.03, 0.05, 10), 'glow', 0, -0.085, -0.12);
      P(prof([[0.06, -0.04], [0.0, -0.04], [0.025, -0.17], [0.085, -0.16]], 0.05), 'dark');
      P(prof([[0.14, 0.03], [0.26, 0.02], [0.27, -0.08], [0.2, -0.08], [0.14, -0.02]], 0.045, [[[0.17, 0.005], [0.23, 0.0], [0.235, -0.055], [0.18, -0.04]]]), 'dark');
      P(bx(0.004, 0.01, 0.2), 'glow', 0.037, 0.02, -0.1);
      P(bx(0.004, 0.01, 0.2), 'glow', -0.037, 0.02, -0.1);
      P(bx(0.036, 0.012, 0.22), 'dark', 0, 0.062, -0.08);
      this.holo(0.068, -0.04);
      this.muzzle.position.set(0, 0.01, -0.64);
    } else if (kind === 'rail') {
      // Fusil à rail Aiguille : long, céramique blanche, bobines entre deux rails, lunette
      P(prof([[0.2, -0.01], [0.13, 0.05], [-0.06, 0.055], [-0.13, 0.035], [-0.4, 0.035], [-0.42, 0.0], [-0.4, -0.03], [-0.06, -0.035], [0.0, -0.06], [0.13, -0.05]], 0.066,
        [[[0.06, 0.0], [0.13, 0.008], [0.12, -0.03], [0.06, -0.028]]]), 'paint');
      P(bx(0.024, 0.022, 0.52), 'dark', 0, 0.024, -0.66);
      P(bx(0.024, 0.022, 0.52), 'dark', 0, -0.02, -0.66);
      P(bx(0.03, 0.07, 0.02), 'metal', 0, 0.002, -0.43);
      P(bx(0.03, 0.07, 0.02), 'metal', 0, 0.002, -0.91);
      for (let k = 0; k < 5; k++) this.coil.push(P(new THREE.TorusGeometry(0.05, 0.009, 4, 12), 'glow', 0, 0.002, -0.5 - k * 0.09));
      for (let k = 0; k < 3; k++) {
        P(cz(0.012, 0.012, 0.06, 6), 'glass', -0.045, 0.0, -0.16 - k * 0.075);
        P(cz(0.006, 0.006, 0.05, 6), 'glow', -0.045, 0.0, -0.16 - k * 0.075);
      }
      P(prof([[0.0, -0.05], [-0.05, -0.05], [-0.03, -0.18], [0.03, -0.17]], 0.05), 'dark');
      P(prof([[-0.1, -0.03], [-0.16, -0.03], [-0.16, -0.1], [-0.1, -0.1]], 0.04), 'metal');
      P(bx(0.004, 0.01, 0.3), 'glow', 0.035, 0.012, -0.18);
      P(bx(0.07, 0.02, 0.018), 'dark', 0, -0.015, 0.2);
      this.scope(0.118, -0.03, 0.24, 0.028, 0.055);
      this.muzzle.position.set(0, 0.002, -0.95);
    } else if (kind === 'shotgun' && variant === 'pompe') {
      // Brise-Coque : fusil à double canon scié, crosse en bois
      P(prof([[0.04, -0.045], [0.04, 0.05], [-0.12, 0.05], [-0.12, -0.045]], 0.1), 'metal');
      for (const x of [-0.026, 0.026]) {
        P(cz(0.025, 0.025, 0.5, 10), 'metal', x, 0.026, -0.37);
        P(new THREE.CircleGeometry(0.018, 10), 'dark', x, 0.026, -0.621);
        P(cz(0.028, 0.028, 0.03, 10), 'dark', x, 0.026, -0.6);
      }
      P(bx(0.012, 0.01, 0.48), 'dark', 0, 0.054, -0.36);
      P(prof([[-0.12, 0.0], [-0.4, 0.0], [-0.42, -0.02], [-0.4, -0.045], [-0.12, -0.05]], 0.085), 'wood');
      P(prof([[0.04, 0.045], [0.24, 0.02], [0.26, -0.1], [0.19, -0.11], [0.1, -0.07], [0.04, -0.17], [-0.02, -0.16], [0.0, -0.045]], 0.06), 'wood');
      P(bx(0.02, 0.012, 0.04), 'metal', 0, 0.058, 0.02, 0.3);
      P(bx(0.11, 0.06, 0.01), 'brass', 0, -0.005, -0.121);
      for (let k = 0; k < 2; k++) {
        P(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 8), 'shell', -0.058, 0.0, -0.01 - k * 0.032);
        P(new THREE.CylinderGeometry(0.0155, 0.0155, 0.014, 8), 'brass', -0.058, -0.03, -0.01 - k * 0.032);
      }
      P(bx(0.004, 0.012, 0.1), 'glow', 0.052, 0.0, -0.04);
      this.holo(0.06, -0.05);
      this.muzzle.position.set(0, 0.026, -0.64);
    } else if (kind === 'shotgun') {
      // Fusil à pompe Fléau : pompe de combat, cache-chaleur ajouré, porte-cartouches
      P(prof([[0.06, -0.04], [0.06, 0.045], [0.03, 0.056], [-0.22, 0.056], [-0.22, -0.04]], 0.08), 'metal');
      P(cz(0.022, 0.022, 0.56, 10), 'metal', 0, 0.028, -0.5);
      P(new THREE.CircleGeometry(0.016, 10), 'dark', 0, 0.028, -0.781);
      P(prof([[-0.24, 0.06], [-0.7, 0.06], [-0.72, 0.035], [-0.24, 0.035]], 0.05, [
        [[-0.3, 0.054], [-0.36, 0.054], [-0.36, 0.042], [-0.3, 0.042]],
        [[-0.42, 0.054], [-0.48, 0.054], [-0.48, 0.042], [-0.42, 0.042]],
        [[-0.54, 0.054], [-0.6, 0.054], [-0.6, 0.042], [-0.54, 0.042]],
      ], 0.003), 'dark');
      P(cz(0.017, 0.017, 0.5, 8), 'metal', 0, -0.018, -0.47);
      P(cz(0.02, 0.02, 0.03, 8), 'dark', 0, -0.018, -0.725);
      P(bx(0.062, 0.05, 0.18), 'wood', 0, -0.014, -0.42);
      for (let k = 0; k < 6; k++) P(bx(0.066, 0.054, 0.008), 'dark', 0, -0.014, -0.35 - k * 0.028);
      P(prof([[0.06, 0.03], [0.24, 0.0], [0.25, -0.1], [0.18, -0.1], [0.08, -0.06], [0.03, -0.17], [-0.03, -0.16], [0.0, -0.04]], 0.055), 'wood');
      P(bx(0.06, 0.13, 0.018), 'dark', 0, -0.045, 0.25);
      P(bx(0.006, 0.05, 0.14), 'dark', -0.044, 0.0, -0.1);
      for (let k = 0; k < 4; k++) {
        P(new THREE.CylinderGeometry(0.011, 0.011, 0.05, 8), 'shell', -0.054, 0.004, -0.05 - k * 0.028);
        P(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 8), 'brass', -0.054, -0.024, -0.05 - k * 0.028);
      }
      P(bx(0.004, 0.01, 0.16), 'glow', 0.042, 0.01, -0.1);
      this.holo(0.06, -0.08);
      this.muzzle.position.set(0, 0.028, -0.8);
    } else if (kind === 'launcher') {
      // Pilon : lance-grenades à barillet
      const drum = new THREE.Group();
      drum.position.set(0, -0.012, -0.14);
      this.gun.add(drum);
      this.drum = drum;
      P(cz(0.075, 0.075, 0.13, 6), 'paint', 0, 0, 0, 0, 0, 0, drum);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
        P(cz(0.02, 0.02, 0.135, 8), 'dark', Math.cos(a) * 0.046, Math.sin(a) * 0.046, 0, 0, 0, 0, drum);
        P(bx(0.012, 0.012, 0.14), 'metal', Math.cos(a + Math.PI / 6) * 0.074, Math.sin(a + Math.PI / 6) * 0.074, 0, 0, 0, a, drum);
      }
      P(cz(0.044, 0.046, 0.32, 10), 'metal', 0, -0.012, -0.36);
      P(new THREE.CircleGeometry(0.034, 10), 'dark', 0, -0.012, -0.521);
      P(cz(0.05, 0.05, 0.03, 10), 'dark', 0, -0.012, -0.5);
      P(bx(0.05, 0.028, 0.5), 'metal', 0, 0.075, -0.2);
      P(bx(0.07, 0.12, 0.08), 'paint', 0, 0.0, 0.0);
      P(prof([[0.03, -0.05], [-0.03, -0.05], [-0.005, -0.18], [0.055, -0.17]], 0.055), 'dark');
      P(prof([[-0.34, -0.055], [-0.39, -0.055], [-0.385, -0.16], [-0.345, -0.16]], 0.04), 'dark');
      P(prof([[0.04, 0.05], [0.24, 0.03], [0.24, -0.08], [0.2, -0.08], [0.2, 0.0], [0.04, 0.015]], 0.03), 'metal');
      P(bx(0.06, 0.12, 0.02), 'dark', 0, -0.02, 0.245);
      P(bx(0.06, 0.008, 0.07), 'hazard', 0, 0.093, -0.36);
      P(bx(0.004, 0.012, 0.1), 'glow', 0.08, 0.0, -0.14);
      this.holo(0.089, -0.02);
      this.muzzle.position.set(0, -0.012, -0.55);
    } else if (kind === 'plasma') {
      // Lance-plasma Halo : réservoir vitré, buse à ailettes, veilleuse
      P(prof([[0.08, -0.04], [0.08, 0.045], [0.04, 0.058], [-0.2, 0.058], [-0.25, 0.02], [-0.25, -0.04]], 0.09), 'metal');
      P(cz(0.045, 0.045, 0.22, 10), 'glass', 0, -0.075, -0.08);
      P(cz(0.032, 0.032, 0.2, 8), 'fluid', 0, -0.075, -0.08);
      P(cz(0.05, 0.05, 0.025, 10), 'paint', 0, -0.075, 0.035);
      P(cz(0.05, 0.05, 0.025, 10), 'paint', 0, -0.075, -0.195);
      for (const x of [-0.035, 0.035]) P(bx(0.008, 0.012, 0.22), 'paint', x, -0.03, -0.08);
      P(cz(0.032, 0.05, 0.2, 8), 'dark', 0, 0.005, -0.34);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
        P(bx(0.005, 0.03, 0.14), 'metal', Math.cos(a) * 0.05, 0.005 + Math.sin(a) * 0.05, -0.33, 0, 0, a);
      }
      P(new THREE.TorusGeometry(0.036, 0.008, 4, 12), 'glow', 0, 0.005, -0.445);
      P(new THREE.SphereGeometry(0.009, 6, 4), 'glow', 0, -0.04, -0.43);
      P(new THREE.TorusGeometry(0.06, 0.008, 4, 8, Math.PI), 'dark', -0.05, -0.04, -0.25, 0, Math.PI / 2, Math.PI / 2);
      P(prof([[0.04, -0.04], [-0.02, -0.04], [0.005, -0.17], [0.065, -0.16]], 0.055), 'dark');
      P(prof([[0.08, 0.04], [0.2, 0.02], [0.21, -0.07], [0.15, -0.07], [0.08, -0.02]], 0.045), 'paint');
      P(bx(0.004, 0.012, 0.16), 'hazard', 0.046, 0.025, -0.1);
      this.holo(0.062, -0.06);
      this.muzzle.position.set(0, 0.005, -0.46);
    } else if (kind === 'minigun') {
      // Moulin : mitrailleuse rotative, boîte à munitions et bande
      P(cz(0.072, 0.072, 0.2, 10), 'dark', 0, 0, -0.08);
      for (let k = 0; k < 5; k++) P(cz(0.076, 0.076, 0.012, 10), 'metal', 0, 0, 0.0 - k * 0.04);
      this.spinner.position.set(0, 0, -0.45);
      this.gun.add(this.spinner);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        P(cz(0.014, 0.014, 0.52, 6), 'metal', Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0, 0, 0, 0, this.spinner);
      }
      for (const z of [0.12, -0.12]) P(cz(0.064, 0.064, 0.02, 6), 'dark', 0, 0, z, 0, 0, 0, this.spinner);
      P(cz(0.066, 0.066, 0.03, 6), 'metal', 0, 0, -0.25, 0, 0, 0, this.spinner);
      P(new THREE.TorusGeometry(0.07, 0.012, 4, 12), 'glow', 0, 0, -0.2);
      P(bx(0.09, 0.1, 0.13), 'paint', -0.1, -0.07, -0.04);
      P(bx(0.094, 0.012, 0.134), 'hazard', -0.1, -0.025, -0.04);
      for (let k = 0; k < 6; k++) {
        const t = k / 5;
        P(bx(0.024, 0.01, 0.018), 'brass', -0.09 + t * 0.06, -0.02 + Math.sin(t * Math.PI) * 0.03, -0.12 - t * 0.06, 0.3, 0, -0.4);
      }
      P(new THREE.TorusGeometry(0.05, 0.01, 4, 8, Math.PI), 'metal', 0, 0.06, -0.1, 0, Math.PI / 2, 0);
      P(bx(0.04, 0.02, 0.06), 'metal', 0, 0.075, 0.03);
      P(prof([[0.06, -0.06], [0.0, -0.06], [0.025, -0.19], [0.085, -0.18]], 0.055), 'dark');
      P(bx(0.06, 0.05, 0.12), 'metal', 0, -0.03, 0.07);
      this.holo(0.085, 0.03);
      this.muzzle.position.set(0, 0, -0.74);
    } else {
      // Lance-arc Ohm-3 : bobine Tesla, réservoir de condensateur, peinture industrielle
      P(prof([[0.1, -0.05], [0.1, 0.05], [0.05, 0.068], [-0.22, 0.068], [-0.26, 0.03], [-0.26, -0.06], [-0.05, -0.07]], 0.11), 'paint');
      P(bx(0.114, 0.022, 0.12), 'hazard', 0, -0.035, -0.12);
      for (let k = 0; k < 4; k++) P(bx(0.116, 0.006, 0.05), 'dark', 0, 0.025 - k * 0.012, -0.03);
      P(cz(0.044, 0.044, 0.2, 10), 'dark', 0, 0.005, -0.36);
      for (let k = 0; k < 5; k++) this.coil.push(P(new THREE.TorusGeometry(0.052, 0.01, 4, 12), 'brass', 0, 0.005, -0.28 - k * 0.04));
      P(cz(0.07, 0.07, 0.02, 10), 'metal', 0, 0.005, -0.47);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + Math.PI / 2;
        P(cz(0.007, 0.007, 0.16, 5), 'metal', Math.cos(a) * 0.05, 0.005 + Math.sin(a) * 0.05, -0.55);
        P(new THREE.SphereGeometry(0.013, 6, 4), 'glow', Math.cos(a) * 0.05, 0.005 + Math.sin(a) * 0.05, -0.635);
      }
      P(cz(0.03, 0.03, 0.17, 10), 'glass', -0.078, 0.015, -0.1);
      P(cz(0.014, 0.014, 0.15, 6), 'glow', -0.078, 0.015, -0.1);
      P(cz(0.034, 0.034, 0.02, 10), 'metal', -0.078, 0.015, -0.005);
      P(cz(0.034, 0.034, 0.02, 10), 'metal', -0.078, 0.015, -0.195);
      P(new THREE.TorusGeometry(0.07, 0.008, 4, 8, Math.PI), 'dark', -0.07, 0.015, -0.27, 0, Math.PI / 2, 0);
      P(prof([[0.04, -0.06], [-0.02, -0.06], [0.005, -0.19], [0.065, -0.18]], 0.06), 'dark');
      P(bx(0.07, 0.016, 0.12), 'metal', 0, 0.076, 0.0);
      this.holo(0.084, 0.0);
      this.muzzle.position.set(0, 0.005, -0.66);
    }
  }

  fire(strength: number) {
    this.recoil = Math.min(1.5, this.recoil + strength);
    this.flashT = 0.05;
    this.flash.visible = true;
    this.flash.material.rotation = Math.random() * Math.PI;
    this.flash.scale.setScalar(0.18 + Math.random() * 0.12);
  }

  startReload(t: number) {
    this.reloadT = this.reloadMax = t;
  }

  cancelReload() {
    this.reloadT = 0;
  }

  /** Petit geste de lancement de capacité (l'arme plonge puis revient). */
  cast() {
    this.castT = 0.45;
  }

  /** Animation de sortie de l'arme après un changement. */
  raise() {
    this.raiseT = 0.35;
  }

  update(dt: number, moveSpeed: number, look: { x: number; y: number }, ready: number, sprint = false, aim = 0) {
    this.aimK = aim;
    const calm = 1 - 0.85 * aim;
    const k = aim * aim * (3 - 2 * aim);
    this.root.position.lerpVectors(this.hip, this.ads, k);
    // à la hanche, l'arme est légèrement tournée vers le centre : on voit son flanc
    this.root.rotation.set(0.04 * (1 - k), 0.1 * (1 - k), 0.03 * (1 - k));
    this.raiseT = Math.max(0, this.raiseT - dt);
    const raise = Math.pow(this.raiseT / 0.35, 2);
    this.spinner.rotation.z += dt * this.spinSpeed * 40;
    this.sprintK += ((sprint ? 1 : 0) - this.sprintK) * Math.min(1, dt * 8);
    this.castT = Math.max(0, this.castT - dt);
    const cast = Math.sin((this.castT / 0.45) * Math.PI);
    this.recoil = Math.max(0, this.recoil - dt * 6 * (this.recoil + 0.3));
    if (this.flashT > 0) {
      this.flashT -= dt;
      if (this.flashT <= 0) this.flash.visible = false;
    }
    this.bobT += dt * (moveSpeed > 0.5 ? 9 : 2);
    const bobA = (moveSpeed > 0.5 ? 0.012 * Math.min(1.5, moveSpeed / 6) : 0.003) * calm;
    this.sway.x += (-look.x * 0.0004 * calm - this.sway.x) * Math.min(1, dt * 10);
    this.sway.y += (look.y * 0.0004 * calm - this.sway.y) * Math.min(1, dt * 10);
    let reloadDip = 0;
    if (this.reloadT > 0) {
      this.reloadT -= dt;
      const p = 1 - this.reloadT / this.reloadMax;
      reloadDip = Math.sin(p * Math.PI);
      // le barillet du lance-grenades tourne pendant le rechargement
      if (this.drum) this.drum.rotation.z += dt * 8 * reloadDip;
    }
    // le barillet avance d'un cran à chaque tir
    if (this.drum && this.recoil > 0.5) this.drum.rotation.z += dt * 10;
    this.gun.position.set(
      Math.sin(this.bobT) * bobA * (1 + this.sprintK) + this.sway.x - this.sprintK * 0.06,
      Math.abs(Math.cos(this.bobT)) * bobA - reloadDip * 0.18 + this.sway.y - this.sprintK * 0.08 - cast * 0.22 - raise * 0.45,
      this.recoil * (0.09 - 0.05 * this.aimK) + this.sprintK * 0.04,
    );
    this.gun.rotation.set(this.recoil * (0.25 - 0.18 * this.aimK) + reloadDip * 0.6 - this.sprintK * 0.35 + cast * 0.5 - raise * 0.8, this.sprintK * 0.7, reloadDip * 0.4 + this.sprintK * 0.25);
    for (const c of this.coil) c.scale.setScalar(0.6 + 0.4 * ready);
  }

  /** Version « au sol » du modèle : sans réticule ni flash, à l'échelle du monde. */
  asPickup(scale = 1.1): THREE.Group {
    this.root.position.set(0, 0, 0);
    this.root.rotation.set(0, 0, 0);
    this.root.scale.setScalar(scale);
    this.root.traverse(o => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (m && m.depthTest === false) o.visible = false;
      o.frustumCulled = true;
    });
    this.flash.visible = false;
    return this.root;
  }

  setGlow(color: THREE.ColorRepresentation) {
    this.glow.color.set(color);
    this.fluidMat.color.set(color);
  }

  dispose() {
    for (const d of this.disposables) d.dispose();
  }
}
