import * as THREE from 'three';
import type { WeaponDef, WeaponKind } from '../data/classes';
import { glowSprite } from '../world/textures';
import { edgeWear, grain, pixelTexture, ps1 } from '../core/retro';
import { audio } from '../core/audio';
import type { ModSlot } from '../data/weaponMods';
import { RECOIL, springKick, springStep, type RecoilFeel } from '../data/recoil';
import { buildPart, canonDelta, type Anchor, type PartInfo, type PartKit, type PartMat } from './weaponParts';

// Arme en vue subjective : modèles low-poly façon PS1 (profils extrudés biseautés,
// textures en gros pixels), recul, balancement, flash de bouche, visée à la mire.

const D = 8; // densité de texture : une tuile de texture pour 12,5 cm
const S = 0.62; // échelle de l'arme dans la vue

/** Manche de la tenue en service (vue subjective raccord avec le modèle d'opérateur). */
let SLEEVE = '#3a4458';
export function setSleeveColor(c: string) {
  SLEEVE = c;
}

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

type Mat = PartMat;

interface Palette {
  metal: number;
  dark: number;
  paint: number;
}

const PALETTES: Record<string, Palette> = {
  rifle: { metal: 0x7a808c, dark: 0x3a3e46, paint: 0x6b7a4c },
  shotgun: { metal: 0x6a6e76, dark: 0x34373e, paint: 0x8a5a36 },
  rail: { metal: 0x5a5e6a, dark: 0x2c2f38, paint: 0xd6dae2 },
  arc: { metal: 0x5a5e66, dark: 0x2e3036, paint: 0xd2a028 },
  plasma: { metal: 0x9a9ea6, dark: 0x40444c, paint: 0xa83422 },
  launcher: { metal: 0x6c7078, dark: 0x30333a, paint: 0x5a6638 },
  minigun: { metal: 0x7a7e88, dark: 0x3a3e46, paint: 0x5e6a40 },
  melee: { metal: 0x8a8e96, dark: 0x2e3036, paint: 0xc4581e },
  smg: { metal: 0x70757f, dark: 0x30333a, paint: 0x2f6f86 },
};

export class ViewModel {
  root = new THREE.Group();
  private gun = new THREE.Group();
  /** Parent par défaut des pièces (le groupe de l'emplacement en cours de construction). */
  private cur: THREE.Object3D = this.gun;
  /** Pièces montées : emplacement → id (absent ou 'std' = pièce d'origine). */
  private mods: Partial<Record<ModSlot, string>> = {};
  /** Un groupe par emplacement : la géométrie d'origine ou la pièce montée à l'ancrage. */
  slots: Partial<Record<ModSlot, THREE.Group>> = {};
  /** Allongement du chargeur monté (la main descend d'autant au rechargement). */
  private magExtra = 0;
  private pistonZ = -0.18;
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
  /** Arme à lunette : en visée complète, la vue passe « dans la lunette » (calque plein écran). */
  hasScope = false;
  private hip = new THREE.Vector3(0.19, -0.1, -0.36);
  private ads = new THREE.Vector3();
  // --- rechargement animé
  private kind: WeaponKind;
  private variant: string;
  private rp: Record<string, THREE.Object3D> = {};
  private rpBase = new Map<THREE.Object3D, { p: THREE.Vector3; r: THREE.Euler }>();
  private hand = new THREE.Group();
  private handShell!: THREE.Object3D;
  private reloadStyle: 'fast' | 'normal' | 'slow' = 'normal';
  private reloadCount = 1;
  private reloadFired = new Set<string>();
  private pose = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };
  private coilBoost = 0;
  private kickRoll = 0;
  // --- mêlée (Juggernaut)
  private swingT = 0;
  private swingMax = 0.35;
  private hammer = false;
  private pistons: THREE.Object3D[] = [];
  // --- mains et avant-bras
  private ks: string;
  /** Second modèle (miroir) d'une arme akimbo ; piloté par le premier. */
  private slave: boolean;
  private akimbo: boolean;
  private twin: ViewModel | null = null;
  /** Pas de main d'appui (akimbo : chaque main tient sa propre arme). */
  private supportOff = false;
  /** Mains + avant-bras (masqués sur le modèle « au sol »). */
  private limbs = new THREE.Group();
  private handR = new THREE.Group();
  private handW = new THREE.Group(); // main gauche refermée (poignée avant, manche)
  private foreR!: THREE.Mesh;
  private foreL!: THREE.Mesh;
  private rightHidden = false;
  private rPos = new THREE.Vector3(0, -0.11, 0.03);
  private rRot = new THREE.Euler(0, 0, 0);
  private lPos = new THREE.Vector3(0, -0.06, -0.47);
  private lRot = new THREE.Euler(0, 0, 0);
  private lWrap = false;
  private lPump = false;
  private anchorR = new THREE.Vector3(0.1, -0.8, 0.8);
  private anchorL = new THREE.Vector3(-0.8, -0.8, 0.7);
  private freeHand = false;
  private freePos = new THREE.Vector3(0.08, -0.55, 0.08);
  private freeRot = new THREE.Euler(-0.25, 0, 0);
  private leftK = 0;
  /** Recul : course vers l'arrière (m) et relevé du canon (rad), ressorts amortis ; voir data/recoil.ts. */
  private back = { x: 0, v: 0 };
  private climb = { x: 0, v: 0 };
  private feel: RecoilFeel = RECOIL.fusil;
  /** Course relative (0–1) : fait travailler les poignets et les bras. */
  private kick = 0;
  private pumpT = 0;
  private pumpBeat = false;
  private inspectT = 0;
  /** Compteurs d'événements (lus par la coopération pour animer l'avatar). */
  fireCount = 0;
  meleeCount = 0;
  castCount = 0;
  get reloading() {
    return this.reloadT > 0;
  }
  get reloadDuration() {
    return this.reloadMax;
  }
  /** Bouche de l'arme de la main gauche (akimbo), sinon null. */
  get muzzleLeft(): THREE.Object3D | null {
    return this.twin ? this.twin.muzzle : null;
  }
  /** Tirs de l'arme de la main gauche (akimbo). */
  get fireCount2() {
    return this.twin ? this.twin.fireCount : 0;
  }
  private mgRef: THREE.Group | null = null;
  private shRef: THREE.Group | null = null;
  private shLen = 0.72;
  private tmpP = new THREE.Vector3();
  private tmpD = new THREE.Vector3();
  private tmpW = new THREE.Vector3();
  private static Z = new THREE.Vector3(0, 0, 1);

  constructor(w: WeaponDef | WeaponKind, color: string, slave = false) {
    const kind: WeaponKind = typeof w === 'string' ? w : w.kind;
    this.ks = kind;
    this.slave = slave;
    this.supportOff = slave;
    this.akimbo = !slave && typeof w !== 'string' && !!(w as { akimbo?: boolean }).akimbo;
    const variant = typeof w === 'string' ? '' : w.id ?? w.name;
    this.kind = kind;
    this.variant = variant;
    this.mods = typeof w === 'string' ? {} : w.mods ?? {};
    this.pal = PALETTES[kind] ?? PALETTES.rifle;
    this.glow = ps1(new THREE.MeshBasicMaterial({ color }));
    this.fluidMat = ps1(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 }));
    this.disposables.push(this.glow, this.fluidMat);
    this.build(kind, variant);
    this.buildHand();
    this.buildArms();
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
    this.supportOff ||= this.akimbo;
    if (this.akimbo) {
      // deux armes, une par main : la seconde est un modèle miroir piloté par celle-ci
      this.twin = new ViewModel(w, color, true);
      this.twin.root.scale.set(-1, 1, 1);
      this.root.add(this.twin.root);
      this.hip.set(0.23, -0.07, -0.34);
      this.ads.set(0.1, -0.08, -0.34);
    }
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
      // gant sombre et manche de la tenue, comme sur le modèle d'opérateur
      case 'glove': m = new THREE.MeshStandardMaterial({ map: T.polymer, color: 0x8d94a2, emissive: 0x1a1c22, roughness: 0.8, metalness: 0.1, flatShading: true }); break;
      case 'sleeve': m = new THREE.MeshStandardMaterial({ map: T.polymer, color: SLEEVE, emissive: new THREE.Color(SLEEVE).multiplyScalar(0.16), roughness: 0.88, metalness: 0.02, flatShading: true }); break;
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

  private part(geo: THREE.BufferGeometry, key: Mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, parent: THREE.Object3D = this.cur) {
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
    this.hasScope = true;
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

  /** Groupe de pièces mobiles (chargeur, pompe, barillet…) avec sa pose de repos. */
  private grp(name: string, x: number, y: number, z: number) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    this.gun.add(g);
    this.rp[name] = g;
    this.rpBase.set(g, { p: g.position.clone(), r: g.rotation.clone() });
    return g;
  }

  /** Main gantée qui manipule l'arme pendant le rechargement. */
  private buildHand() {
    const h = this.hand;
    const P = (g: THREE.BufferGeometry, m: Mat, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => this.part(g, m, x, y, z, rx, ry, rz, h);
    P(bx(0.075, 0.03, 0.09), 'glove', 0, 0, 0);
    for (let k = 0; k < 4; k++) P(bx(0.015, 0.016, 0.055), 'glove', -0.027 + k * 0.018, 0.006, -0.065, 0.35);
    P(bx(0.018, 0.018, 0.05), 'glove', 0.045, 0.004, -0.02, 0, 0.6);
    P(bx(0.082, 0.042, 0.05), 'glove', 0, -0.004, 0.065);
    // objet tenu : cartouche, obus ou cellule
    const big = this.kind === 'launcher';
    this.handShell = P(cz(big ? 0.022 : 0.012, big ? 0.022 : 0.012, big ? 0.08 : 0.05, 8), big ? 'brass' : 'shell', 0, 0.025, -0.07);
    this.handShell.visible = false;
    h.visible = false;
    this.limbs.add(h);
  }


  // ---------------------------------------------------------------- mains et avant-bras

  /** Main refermée autour d'une poignée verticale (origine au centre de la poignée, pouce côté -x). */
  private wrapHand(h: THREE.Group) {
    const P = (g: THREE.BufferGeometry, m: Mat, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => this.part(g, m, x, y, z, rx, ry, rz, h);
    P(bx(0.07, 0.092, 0.024), 'glove', 0, 0, 0.036); // talon de la main
    P(bx(0.022, 0.092, 0.08), 'glove', 0.042, 0, 0.0); // dos de la main
    for (let k = 0; k < 4; k++) P(bx(0.084, 0.021, 0.021), 'glove', 0.004, -0.036 + k * 0.024, -0.04 - (k === 1 || k === 2 ? 0.003 : 0)); // doigts
    P(bx(0.016, 0.017, 0.07), 'glove', -0.04, 0.034, 0.0, 0, 0.12, 0); // pouce
    P(bx(0.09, 0.07, 0.03), 'sleeve', 0.008, -0.018, 0.082); // manchette
    h.visible = false;
    this.limbs.add(h);
  }

  private fore(): THREE.Mesh {
    const m = this.part(cz(0.047, 0.033, 1, 6), 'sleeve', 0, 0, 0, 0, 0, 0, this.limbs);
    m.visible = false;
    return m;
  }

  /** Mains : droite sur la poignée, gauche sur le garde-main (ou la pompe, la poignée avant, le manche). */
  private buildArms() {
    this.gun.add(this.limbs);
    this.wrapHand(this.handR);
    this.wrapHand(this.handW);
    this.handW.scale.x = -1;
    this.foreR = this.fore();
    this.foreL = this.fore();
    const ks = this.ks;
    const v = this.variant;
    const poi = this.fitId('poignee');
    // [grip droit y, z] ; [appui gauche x, y, z]
    let r: [number, number] = [-0.12, 0.025];
    let l: [number, number, number] = [0, -0.062, -0.47];
    let pz = -0.5;
    if (ks === 'rifle') {
      r = [-0.12, 0.025];
    } else if (ks === 'rail' && v.includes('Écho')) {
      r = [-0.1, 0.03];
      l = [0, -0.05, -0.4];
      pz = -0.4;
    } else if (ks === 'rail') {
      r = [-0.115, 0.0];
      l = [0, -0.065, -0.3];
      pz = -0.31;
    } else if (ks === 'shotgun' && v === 'pompe') {
      r = [-0.11, 0.0];
      l = [0, -0.07, -0.27];
    } else if (ks === 'shotgun') {
      r = [-0.11, 0.015];
      l = [0, -0.065, -0.42];
      pz = -0.575;
      this.lPump = true;
    } else if (ks === 'launcher') {
      r = [-0.115, 0.0];
      l = [0, -0.115, -0.365];
      this.lWrap = true;
    } else if (ks === 'plasma') {
      r = [-0.105, 0.02];
      l = [0, -0.065, -0.3];
      pz = -0.3;
    } else if (ks === 'minigun') {
      r = [-0.125, 0.04];
      l = [0.02, -0.095, -0.15];
    } else if (ks === 'smg') {
      r = [-0.1, 0.02];
      l = [0, -0.08, -0.22];
      pz = -0.2;
    } else if (ks === 'arc') {
      r = [-0.12, 0.02];
      l = [0, -0.075, -0.28];
      pz = -0.36;
    }
    if (poi && !this.lPump) {
      this.lWrap = true;
      l = [0, -0.115, pz];
    }
    this.rPos.set(0, r[0], r[1]);
    this.lPos.set(l[0], l[1], l[2]);
    this.rRot.set(0, 0, 0);
    if (ks === 'melee') {
      const mg = this.mgRef!;
      this.lWrap = true;
      if (!this.hammer) {
        // poing hydraulique : l'avant-bras de l'opérateur est derrière le gantelet ; l'autre main garde le centre
        this.handR.visible = false;
        this.rightHidden = true;
        this.lPos.set(-0.66, -0.1, -0.05);
        this.lRot.set(0.2, 0.5, 0.15);
      } else {
        // marteau : deux mains sur la hampe
        mg.updateMatrix();
        const sh = this.shRef!;
        sh.updateMatrix();
        const m = new THREE.Matrix4().multiplyMatrices(mg.matrix, sh.matrix);
        const axis = new THREE.Vector3(0, 0, -1).transformDirection(m);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
        this.rPos.set(0, 0, this.shLen / 2 - 0.1).applyMatrix4(m);
        this.lPos.set(0, 0, this.shLen / 2 - 0.34).applyMatrix4(m);
        this.rRot.setFromQuaternion(q);
        this.lRot.setFromQuaternion(q);
        this.anchorR.set(0.15, -0.8, 0.8);
        this.anchorL.set(-0.5, -0.8, 0.8);
      }
    }
    if (this.slave || this.akimbo) this.anchorR.x = 0;
    // mains en place dès la première image
    this.updateArms(0, 0, 0);
  }

  /** Pose le tube d'avant-bras entre le poignet de `h` et l'épaule `a`. */
  private placeFore(f: THREE.Mesh, h: THREE.Object3D, lx: number, ly: number, lz: number, a: THREE.Vector3) {
    const w = this.tmpW.set(lx, ly, lz).applyQuaternion(h.quaternion).add(h.position);
    const d = this.tmpD.subVectors(a, w).normalize();
    f.position.copy(w).addScaledVector(d, 0.2);
    f.quaternion.setFromUnitVectors(ViewModel.Z, d);
    f.scale.set(1, 1, 0.42);
    f.visible = true;
  }

  private updateArms(dt: number, cast: number, hit: number) {
    // main droite : tient la poignée, le poignet encaisse le recul
    if (!this.rightHidden) {
      this.handR.position.copy(this.rPos);
      this.handR.rotation.set(this.rRot.x + this.kick * 0.2, this.rRot.y, this.rRot.z);
      this.handR.visible = true;
      this.placeFore(this.foreR, this.handR, 0.01, -0.02, 0.085, this.anchorR);
    }
    if (this.supportOff) {
      this.hand.visible = false;
      this.handW.visible = false;
      this.foreL.visible = false;
      return;
    }
    // main gauche : appui, libre (rechargement) ou geste de capacité
    const want = this.freeHand ? 1 : 0;
    this.leftK += (want - this.leftK) * Math.min(1, dt * (want ? 16 : 9));
    const castW = Math.min(1, cast * 1.7);
    const P = this.tmpP;
    P.copy(this.lPos);
    if (this.lPump && this.rp.pump) P.set(this.rpBase.get(this.rp.pump)!.p.x, this.rp.pump.position.y - 0.05, this.rp.pump.position.z);
    P.z += this.kick * 0.035 + hit * 0.34;
    P.y += this.kick * 0.01;
    const ex = this.lRot.x + this.kick * 0.1;
    const lk = this.leftK;
    const wrapShown = this.lWrap && lk < 0.5 && castW < 0.5;
    const hand = wrapShown ? this.handW : this.hand;
    this.hand.visible = !wrapShown;
    this.handW.visible = wrapShown;
    // pose de l'appui, ramenée vers la pose libre puis vers celle du lancer
    let x = P.x + (this.freePos.x - P.x) * lk;
    let y = P.y + (this.freePos.y - P.y) * lk;
    let z = P.z + (this.freePos.z - P.z) * lk;
    let rx = ex + (this.freeRot.x - ex) * lk;
    let ry = this.lRot.y + (this.freeRot.y - this.lRot.y) * lk;
    let rz = this.lRot.z + (this.freeRot.z - this.lRot.z) * lk;
    if (castW > 0) {
      // paume tendue vers l'avant, doigts en l'air
      x += (-0.22 - x) * castW;
      y += (0.03 - y) * castW;
      z += (-0.5 - z) * castW;
      rx += (Math.PI / 2 - rx) * castW;
      ry += (0 - ry) * castW;
      rz += (Math.PI - rz) * castW;
    }
    hand.position.set(x, y, z);
    hand.rotation.set(rx, ry, rz);
    this.placeFore(this.foreL, hand, wrapShown ? -0.01 : 0, wrapShown ? -0.02 : 0, wrapShown ? 0.085 : 0.075, this.anchorL);
  }

  // ---------------------------------------------------------------- armurerie : emplacements et pièces montées

  /** Pièce montée sur l'emplacement, ou undefined (pièce d'origine). */
  private fitId(slot: ModSlot): string | undefined {
    const id = this.mods[slot];
    return id && id !== 'std' ? id : undefined;
  }

  /** Ouvre le groupe d'un emplacement : `build` y construit la géométrie d'origine ou la pièce montée. */
  private slot(name: ModSlot, build: (id: string | undefined) => void, parent: THREE.Object3D = this.gun) {
    const g = new THREE.Group();
    g.name = `slot-${name}`;
    parent.add(g);
    this.slots[name] = g;
    const prev = this.cur;
    this.cur = g;
    build(this.fitId(name));
    this.cur = prev;
    return g;
  }

  /** Outils bas-poly de viewmodel.ts, liés à un groupe de montage. */
  private kit(g: THREE.Object3D): PartKit {
    return {
      group: g,
      P: (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, parent = g) => this.part(geo, m, x, y, z, rx, ry, rz, parent),
      bx, cz, cx, prof,
      coil: this.coil,
      pistons: this.pistons,
    };
  }

  /** Monte la pièce `id` à l'ancrage `a` (position et échelle dans le repère local de `parent`). */
  private mount(id: string, a: Anchor, parent: THREE.Object3D = this.cur): PartInfo {
    const g = new THREE.Group();
    g.name = `part-${id}`;
    g.position.set(a.x ?? 0, a.y, a.z);
    if (a.s) g.scale.setScalar(a.s);
    parent.add(g);
    return buildPart(id, this.kit(g), a);
  }

  /** Viseur : mire holographique d'origine (ou `native`), ou pièce montée (point rouge, holo, lunette). */
  private sight(base: number, z: number, native?: () => void) {
    this.slot('viseur', id => {
      if (!id) (native ?? (() => this.holo(base, z)))();
      else if (id === 'v-holo') this.holo(base, z);
      else if (id === 'v-lunette') (native ?? (() => this.scope(base + 0.05, z, 0.24, 0.028, base)))();
      else {
        const i = this.mount(id, { y: base, z });
        this.sightY = base + (i.sightY ?? 0.036);
        this.sightZ = z + (i.sightZ ?? 0);
      }
    });
  }

  /** Décalage de la bouche selon le canon monté (négatif = plus long). */
  private canonDz(ext: number, cut: number) {
    return canonDelta(this.fitId('canon'), ext, cut);
  }

  /** Dispositif de bouche de la pièce de canon montée (collier, manchon, frein) au bout du canon. */
  private deco(a: Anchor) {
    const id = this.fitId('canon');
    if (id) this.mount(id, a);
  }

  /** Emplacement du chargeur : groupe animé `name` ; `orig` construit le chargeur d'origine dans le groupe. */
  private magSlot(g: THREE.Group, a: Anchor, orig: (g: THREE.Group) => void) {
    this.slots.chargeur = g;
    const id = this.fitId('chargeur');
    if (!id) orig(g);
    else this.magExtra = this.mount(id, a, g).extra ?? 0;
  }

  private build(kind: WeaponKind, variant: string) {
    const P = this.part.bind(this);
    if (kind === 'melee') {
      this.buildMelee(/marteau|ruine/i.test(variant));
      return;
    }
    if (kind === 'rifle') {
      // Fusil Marteau-K : carabine d'assaut industrielle, crosse squelette
      const cdz = this.canonDz(0.22, 0.12);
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
      P(bx(0.032, 0.036, 0.03), 'metal', 0, 0.016, -0.65);
      // canon : fût et bouche d'origine, ou fût recoupé / rallongé et dispositif de la pièce montée
      this.slot('canon', id => {
        if (!id) {
          P(cz(0.014, 0.014, 0.2, 8), 'metal', 0, 0.006, -0.72);
          P(bx(0.036, 0.036, 0.075), 'dark', 0, 0.006, -0.84);
          for (const z of [-0.825, -0.85]) {
            P(bx(0.042, 0.008, 0.01), 'metal', 0, 0.012, z);
            P(bx(0.042, 0.008, 0.01), 'metal', 0, -0.002, z);
          }
          return;
        }
        const end = -0.88 + cdz;
        const len = -0.62 - end;
        P(cz(0.014, 0.014, len, 8), 'metal', 0, 0.006, -0.62 - len / 2);
        this.deco({ y: 0.006, z: end, r: 0.014, bw: 0.056, bh: 0.05 });
      });
      this.magSlot(this.grp('mag', 0, -0.04, -0.19), { y: 0, z: 0, style: 'box', magL: 0.16, zr: 0.05, zf: -0.02, lean: 0.03, magW: 0.045, drumR: 0.085 }, mag => {
        P(prof([[-0.14 + 0.19, 0], [-0.21 + 0.19, 0], [-0.24 + 0.19, -0.16], [-0.17 + 0.19, -0.175]], 0.045), 'metal', 0, 0, 0, 0, 0, 0, mag);
        P(bx(0.05, 0.012, 0.07), 'dark', 0, -0.165, -0.015, -0.25, 0, 0, mag);
      });
      P(prof([[0.04, -0.05], [-0.02, -0.05], [0.005, -0.19], [0.065, -0.18]], 0.055), 'dark');
      P(prof([[-0.02, -0.06], [-0.1, -0.06], [-0.1, -0.1], [-0.02, -0.1]], 0.01, [[[-0.03, -0.07], [-0.09, -0.07], [-0.09, -0.09], [-0.03, -0.09]]], 0), 'metal');
      this.slot('crosse', id => {
        if (id) return void this.mount(id, { y: 0.005, z: 0.1, ht: 0.035, w: 0.04, len: 0.15 });
        P(prof([[0.1, 0.04], [0.23, 0.035], [0.25, -0.09], [0.2, -0.1], [0.1, -0.03]], 0.05, [[[0.135, 0.015], [0.2, 0.012], [0.21, -0.06], [0.15, -0.035]]]), 'paint');
        P(bx(0.056, 0.13, 0.02), 'dark', 0, -0.025, 0.25);
      });
      this.slot('poignee', id => id && this.mount(id, { y: -0.033, z: -0.5 }));
      P(bx(0.004, 0.025, 0.07), 'dark', 0.042, 0.03, -0.08);
      P(bx(0.03, 0.014, 0.03), 'metal', 0, 0, 0, 0, 0, 0, this.grp('bolt', 0.05, 0.035, 0.0));
      P(bx(0.04, 0.012, 0.32), 'dark', 0, 0.066, -0.13);
      for (let k = 0; k < 10; k++) P(bx(0.044, 0.006, 0.012), 'metal', 0, 0.074, 0.01 - k * 0.03);
      P(bx(0.002, 0.02, 0.06), 'hazard', -0.041, 0.04, -0.2);
      this.sight(0.077, -0.06);
      this.muzzle.position.set(0, 0.006, -0.89 + cdz);
    } else if (kind === 'rail' && variant.includes('Écho')) {
      // Fusil à fléchettes Écho : carabine compacte, chargeur tambour
      const cdz = this.canonDz(0.2, 0.05);
      P(prof([[0.14, -0.02], [0.14, 0.04], [0.08, 0.055], [-0.22, 0.055], [-0.3, 0.03], [-0.3, -0.03], [-0.05, -0.04], [0.06, -0.05]], 0.07), 'paint');
      P(cz(0.028, 0.03, 0.26, 8), 'dark', 0, 0.01, -0.42);
      for (let k = 0; k < 3; k++) this.coil.push(P(new THREE.TorusGeometry(0.036, 0.007, 4, 10), 'glow', 0, 0.01, -0.36 - k * 0.07));
      this.slot('canon', id => {
        if (!id) return void P(cz(0.012, 0.012, 0.08, 6), 'metal', 0, 0.01, -0.58);
        const end = -0.62 + cdz;
        const len = -0.54 - end;
        P(cz(0.012, 0.012, len, 6), 'metal', 0, 0.01, -0.54 - len / 2);
        this.deco({ y: 0.01, z: end, r: 0.012, bw: 0.05, bh: 0.045 });
      });
      this.magSlot(this.grp('mag', 0, -0.085, -0.12), { y: 0, z: 0, style: 'drum' }, emag => {
        P(cx(0.065, 0.045, 12), 'metal', 0, 0, 0, 0, 0, 0, emag);
        P(cx(0.03, 0.05, 10), 'glow', 0, 0, 0, 0, 0, 0, emag);
      });
      P(prof([[0.06, -0.04], [0.0, -0.04], [0.025, -0.17], [0.085, -0.16]], 0.05), 'dark');
      this.slot('crosse', id => {
        if (id) return void this.mount(id, { y: 0.005, z: 0.14, ht: 0.025, w: 0.035, len: 0.13 });
        P(prof([[0.14, 0.03], [0.26, 0.02], [0.27, -0.08], [0.2, -0.08], [0.14, -0.02]], 0.045, [[[0.17, 0.005], [0.23, 0.0], [0.235, -0.055], [0.18, -0.04]]]), 'dark');
      });
      this.slot('poignee', id => id && this.mount(id, { y: -0.03, z: -0.4 }));
      P(bx(0.004, 0.01, 0.2), 'glow', 0.037, 0.02, -0.1);
      P(bx(0.004, 0.01, 0.2), 'glow', -0.037, 0.02, -0.1);
      P(bx(0.036, 0.012, 0.22), 'dark', 0, 0.062, -0.08);
      this.sight(0.068, -0.04);
      this.muzzle.position.set(0, 0.01, -0.64 + cdz);
    } else if (kind === 'rail') {
      // Fusil à rail Aiguille : long, céramique blanche, bobines entre deux rails, lunette
      const cdz = this.canonDz(0.18, 0.16);
      P(prof([[0.2, -0.01], [0.13, 0.05], [-0.06, 0.055], [-0.13, 0.035], [-0.4, 0.035], [-0.42, 0.0], [-0.4, -0.03], [-0.06, -0.035], [0.0, -0.06], [0.13, -0.05]], 0.066,
        [[[0.06, 0.0], [0.13, 0.008], [0.12, -0.03], [0.06, -0.028]]]), 'paint');
      P(bx(0.03, 0.07, 0.02), 'metal', 0, 0.002, -0.43);
      // canon : rails, bobines et attache avant ; la longueur suit la pièce montée
      this.slot('canon', id => {
        const end = -0.92 + cdz;
        const len = -0.4 - end;
        P(bx(0.024, 0.022, len), 'dark', 0, 0.024, -0.4 - len / 2);
        P(bx(0.024, 0.022, len), 'dark', 0, -0.02, -0.4 - len / 2);
        P(bx(0.03, 0.07, 0.02), 'metal', 0, 0.002, end + 0.01);
        const n = 5 + Math.round(-cdz / 0.09);
        for (let k = 0; k < n; k++) this.coil.push(P(new THREE.TorusGeometry(0.05, 0.009, 4, 12), 'glow', 0, 0.002, -0.5 - k * 0.09));
        if (id) this.deco({ y: 0.002, z: end, r: 0.016, bw: 0.06, bh: 0.085 });
      });
      for (let k = 0; k < 3; k++) {
        P(cz(0.012, 0.012, 0.06, 6), 'glass', -0.045, 0.0, -0.16 - k * 0.075);
        P(cz(0.006, 0.006, 0.05, 6), 'glow', -0.045, 0.0, -0.16 - k * 0.075);
      }
      P(prof([[0.0, -0.05], [-0.05, -0.05], [-0.03, -0.18], [0.03, -0.17]], 0.05), 'dark');
      this.magSlot(this.grp('mag', 0, -0.03, -0.13), { y: 0, z: 0, style: 'box', magL: 0.07, zr: 0.03, zf: -0.03, lean: 0, magW: 0.04, drumR: 0.075 }, mag => {
        P(prof([[0.03, 0], [-0.03, 0], [-0.03, -0.07], [0.03, -0.07]], 0.04), 'metal', 0, 0, 0, 0, 0, 0, mag);
      });
      P(bx(0.004, 0.01, 0.3), 'glow', 0.035, 0.012, -0.18);
      this.slot('crosse', id => {
        if (id) return void this.mount(id, { y: -0.01, z: 0.15, ht: 0.03, w: 0.033, len: 0.12 });
        P(bx(0.07, 0.02, 0.018), 'dark', 0, -0.015, 0.2);
      });
      this.slot('poignee', id => id && this.mount(id, { y: -0.033, z: -0.31 }));
      // lunette d'origine (calque « dans la lunette » en visée) ; un viseur monté la remplace
      this.sight(0.054, -0.03, () => this.scope(0.118, -0.03, 0.24, 0.028, 0.055));
      this.muzzle.position.set(0, 0.002, -0.95 + cdz);
    } else if (kind === 'shotgun' && variant === 'pompe') {
      // Brise-Coque : fusil à double canon scié, crosse en bois
      P(prof([[0.04, -0.045], [0.04, 0.05], [-0.12, 0.05], [-0.12, -0.045]], 0.1), 'metal');
      // canons et devant sur une charnière : ils basculent pour recharger
      const brl = this.grp('barrels', 0, -0.03, -0.12);
      for (const x of [-0.026, 0.026]) {
        P(cz(0.025, 0.025, 0.5, 10), 'metal', x, 0.056, -0.25, 0, 0, 0, brl);
        P(new THREE.CircleGeometry(0.018, 10), 'dark', x, 0.056, -0.501, 0, 0, 0, brl);
        P(cz(0.028, 0.028, 0.03, 10), 'dark', x, 0.056, -0.48, 0, 0, 0, brl);
      }
      P(bx(0.012, 0.01, 0.48), 'dark', 0, 0.084, -0.24, 0, 0, 0, brl);
      P(prof([[0, 0.03], [-0.28, 0.03], [-0.3, 0.01], [-0.28, -0.015], [0, -0.02]], 0.085), 'wood', 0, 0, 0, 0, 0, 0, brl);
      const ej = this.grp('ejecta', 0, 0.026, -0.11);
      for (const x of [-0.026, 0.026]) {
        P(cz(0.016, 0.016, 0.06, 8), 'shell', x, 0, 0, 0, 0, 0, ej);
        P(cz(0.0175, 0.0175, 0.012, 8), 'brass', x, 0, 0.034, 0, 0, 0, ej);
      }
      ej.visible = false;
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
      const cdz = this.canonDz(0.2, 0.1);
      const mid = this.fitId('chargeur');
      P(prof([[0.06, -0.04], [0.06, 0.045], [0.03, 0.056], [-0.22, 0.056], [-0.22, -0.04]], 0.08), 'metal');
      // canon, cache-chaleur, tube magasin : tout suit la longueur du canon monté
      this.slot('canon', id => {
        P(cz(0.022, 0.022, 0.56 - cdz, 10), 'metal', 0, 0.028, -0.22 - (0.56 - cdz) / 2);
        P(new THREE.CircleGeometry(0.016, 10), 'dark', 0, 0.028, -0.781 + cdz);
        const holes: [number, number][][] = [];
        for (let k = 0; -0.3 - k * 0.12 - 0.06 > -0.67 + cdz; k++) {
          const z0 = -0.3 - k * 0.12;
          holes.push([[z0, 0.054], [z0 - 0.06, 0.054], [z0 - 0.06, 0.042], [z0, 0.042]]);
        }
        P(prof([[-0.24, 0.06], [-0.7 + cdz, 0.06], [-0.72 + cdz, 0.035], [-0.24, 0.035]], 0.05, holes, 0.003), 'dark');
        // magasin allongé (chargeur étendu) : le tube dépasse de la bouche
        const tx = mid === 'm-etendu' ? 0.1 : 0;
        const tlen = 0.5 - cdz + tx;
        P(cz(0.017, 0.017, tlen, 8), 'metal', 0, -0.018, -0.22 - tlen / 2);
        P(cz(0.02, 0.02, 0.03, 8), 'dark', 0, -0.018, -0.725 + cdz - tx);
        if (id) this.deco({ y: 0.028, z: -0.78 + cdz, r: 0.022, bw: 0.07, bh: 0.07 });
      });
      const pump = this.grp('pump', 0, -0.014, -0.42);
      P(bx(0.062, 0.05, 0.18), 'wood', 0, 0, 0, 0, 0, 0, pump);
      for (let k = 0; k < 6; k++) P(bx(0.066, 0.054, 0.008), 'dark', 0, 0, 0.07 - k * 0.028, 0, 0, 0, pump);
      // crosse en bois (avec la poignée pistolet) : une crosse montée ne garde que la poignée
      this.slot('crosse', id => {
        if (!id) {
          P(prof([[0.06, 0.03], [0.24, 0.0], [0.25, -0.1], [0.18, -0.1], [0.08, -0.06], [0.03, -0.17], [-0.03, -0.16], [0.0, -0.045]], 0.055), 'wood');
          P(bx(0.06, 0.13, 0.018), 'dark', 0, -0.045, 0.25);
          return;
        }
        P(prof([[0.075, -0.045], [0.08, -0.06], [0.03, -0.17], [-0.03, -0.16], [0.0, -0.045]], 0.055), 'wood');
        this.mount(id, { y: 0.008, z: 0.06, ht: 0.045, w: 0.04, len: 0.19 });
      });
      this.slot('poignee', id => id && this.mount(id, { y: -0.036, z: -0.575 }));
      P(bx(0.006, 0.05, 0.14), 'dark', -0.044, 0.0, -0.1);
      // porte-cartouches latéral (d'origine ou pièce montée) ; le tambour se loge sous la carcasse et s'efface au chargement
      if (mid === 'm-tambour') this.magSlot(this.grp('mag', 0, -0.1, -0.13), { y: 0, z: 0, style: 'drum' }, () => {});
      else this.slot('chargeur', id => {
        if (id) return void this.mount(id, { y: 0, z: -0.05, style: 'saddle' });
        for (let k = 0; k < 4; k++) {
          P(new THREE.CylinderGeometry(0.011, 0.011, 0.05, 8), 'shell', -0.054, 0.004, -0.05 - k * 0.028);
          P(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 8), 'brass', -0.054, -0.024, -0.05 - k * 0.028);
        }
      });
      P(bx(0.004, 0.01, 0.16), 'glow', 0.042, 0.01, -0.1);
      this.sight(0.06, -0.08);
      this.muzzle.position.set(0, 0.028, -0.8 + cdz);
    } else if (kind === 'launcher') {
      // Pilon : lance-grenades à barillet
      const drum = new THREE.Group();
      drum.position.set(0, -0.012, -0.14);
      this.gun.add(drum);
      this.drum = drum;
      this.rp.drum = drum;
      this.rpBase.set(drum, { p: drum.position.clone(), r: drum.rotation.clone() });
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
      const cdz = this.canonDz(0.16, 0.09);
      P(prof([[0.08, -0.04], [0.08, 0.045], [0.04, 0.058], [-0.2, 0.058], [-0.25, 0.02], [-0.25, -0.04]], 0.09), 'metal');
      this.magSlot(this.grp('cell', 0, -0.075, -0.08), { y: 0, z: 0, style: 'tank' }, pcell => {
        P(cz(0.045, 0.045, 0.22, 10), 'glass', 0, 0, 0, 0, 0, 0, pcell);
        P(cz(0.032, 0.032, 0.2, 8), 'fluid', 0, 0, 0, 0, 0, 0, pcell);
        P(cz(0.05, 0.05, 0.025, 10), 'paint', 0, 0, 0.115, 0, 0, 0, pcell);
        P(cz(0.05, 0.05, 0.025, 10), 'paint', 0, 0, -0.115, 0, 0, 0, pcell);
      });
      for (const x of [-0.035, 0.035]) P(bx(0.008, 0.012, 0.22), 'paint', x, -0.03, -0.08);
      // buse, ailettes, anneau lumineux et veilleuse : la buse s'allonge ou se raccourcit avec le canon
      this.slot('canon', id => {
        const nl = 0.2 - cdz;
        P(cz(0.032, 0.05, nl, 8), 'dark', 0, 0.005, -0.24 - nl / 2);
        const fl = 0.14 - cdz;
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
          P(bx(0.005, 0.03, fl), 'metal', Math.cos(a) * 0.05, 0.005 + Math.sin(a) * 0.05, -0.26 - fl / 2, 0, 0, a);
        }
        P(new THREE.TorusGeometry(0.036, 0.008, 4, 12), 'glow', 0, 0.005, -0.445 + cdz);
        P(new THREE.SphereGeometry(0.009, 6, 4), 'glow', 0, -0.04, -0.43 + cdz);
        if (id) this.deco({ y: 0.005, z: -0.455 + cdz, r: 0.032, bw: 0.098, bh: 0.098 });
      });
      this.slot('poignee', id => {
        if (id) return void this.mount(id, { y: -0.045, z: -0.3 });
        P(new THREE.TorusGeometry(0.06, 0.008, 4, 8, Math.PI), 'dark', -0.05, -0.04, -0.25, 0, Math.PI / 2, Math.PI / 2);
      });
      P(prof([[0.04, -0.04], [-0.02, -0.04], [0.005, -0.17], [0.065, -0.16]], 0.055), 'dark');
      this.slot('crosse', id => {
        if (id) return void this.mount(id, { y: 0, z: 0.08, ht: 0.03, w: 0.045, len: 0.13 });
        P(prof([[0.08, 0.04], [0.2, 0.02], [0.21, -0.07], [0.15, -0.07], [0.08, -0.02]], 0.045), 'paint');
      });
      P(bx(0.004, 0.012, 0.16), 'hazard', 0.046, 0.025, -0.1);
      this.sight(0.062, -0.06);
      this.muzzle.position.set(0, 0.005, -0.46 + cdz);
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
      const box = this.grp('mag', -0.1, -0.07, -0.04);
      P(bx(0.09, 0.1, 0.13), 'paint', 0, 0, 0, 0, 0, 0, box);
      P(bx(0.094, 0.012, 0.134), 'hazard', 0, 0.045, 0, 0, 0, 0, box);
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
    } else if (this.ks === 'smg') {
      // Pistolet-mitrailleur compact (akimbo) : boîtier court, canon caréné, chargeur droit, mire holo
      const cdz = this.canonDz(0.16, 0.06);
      P(prof([[0.1, -0.025], [0.1, 0.045], [0.06, 0.056], [-0.2, 0.056], [-0.24, 0.03], [-0.24, -0.03]], 0.058), 'paint');
      P(prof([[0.06, -0.03], [-0.2, -0.03], [-0.2, -0.05], [-0.1, -0.055], [0.04, -0.05]], 0.05), 'metal');
      this.slot('canon', id => {
        P(cz(0.02, 0.02, 0.2 - cdz, 8), 'metal', 0, 0.018, -0.24 - (0.2 - cdz) / 2);
        P(cz(0.026, 0.026, 0.1, 8), 'dark', 0, 0.018, -0.3 + cdz * 0.4);
        if (!id) P(cz(0.028, 0.028, 0.05, 8), 'dark', 0, 0.018, -0.46 + cdz);
        else this.deco({ y: 0.018, z: -0.44 + cdz, r: 0.02, bw: 0.05, bh: 0.05 });
      });
      this.magSlot(this.grp('mag', 0, -0.03, -0.1), { y: 0, z: 0, style: 'box', magL: 0.15, zr: 0.04, zf: -0.02, lean: 0.015, magW: 0.04, drumR: 0.075 }, mag => {
        P(prof([[0.03, 0], [-0.03, 0], [-0.034, -0.15], [0.026, -0.155]], 0.04), 'metal', 0, 0, 0, 0, 0, 0, mag);
        P(bx(0.044, 0.01, 0.065), 'dark', 0, -0.15, 0, 0, 0, 0, mag);
      });
      P(prof([[0.07, -0.04], [0.02, -0.04], [0.04, -0.17], [0.1, -0.16]], 0.05), 'dark');
      this.slot('poignee', id => id && this.mount(id, { y: -0.04, z: -0.2 }));
      this.slot('crosse', id => id && this.mount(id, { y: 0.0, z: 0.1, ht: 0.03, w: 0.035, len: 0.12 }));
      P(bx(0.03, 0.014, 0.03), 'metal', 0, 0, 0, 0, 0, 0, this.grp('bolt', 0.04, 0.035, 0.0));
      P(bx(0.004, 0.012, 0.12), 'glow', 0.031, 0.02, -0.08);
      P(bx(0.034, 0.01, 0.2), 'dark', 0, 0.06, -0.06);
      this.sight(0.065, -0.03);
      this.muzzle.position.set(0, 0.018, -0.47 + cdz);
    } else {
      // Lance-arc Ohm-3 : bobine Tesla, réservoir de condensateur, peinture industrielle
      const cdz = this.canonDz(0.18, 0.09);
      P(prof([[0.1, -0.05], [0.1, 0.05], [0.05, 0.068], [-0.22, 0.068], [-0.26, 0.03], [-0.26, -0.06], [-0.05, -0.07]], 0.11), 'paint');
      P(bx(0.114, 0.022, 0.12), 'hazard', 0, -0.035, -0.12);
      for (let k = 0; k < 4; k++) P(bx(0.116, 0.006, 0.05), 'dark', 0, 0.025 - k * 0.012, -0.03);
      P(cz(0.044, 0.044, 0.2, 10), 'dark', 0, 0.005, -0.36);
      for (let k = 0; k < 5; k++) this.coil.push(P(new THREE.TorusGeometry(0.052, 0.01, 4, 12), 'brass', 0, 0.005, -0.28 - k * 0.04));
      P(cz(0.07, 0.07, 0.02, 10), 'metal', 0, 0.005, -0.47);
      // électrodes : trois tiges à pointe lumineuse, rallongées ou raccourcies avec le canon
      this.slot('canon', id => {
        const el = 0.16 - cdz;
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI * 2 + Math.PI / 2;
          P(cz(0.007, 0.007, el, 5), 'metal', Math.cos(a) * 0.05, 0.005 + Math.sin(a) * 0.05, -0.47 - el / 2);
          P(new THREE.SphereGeometry(0.013, 6, 4), 'glow', Math.cos(a) * 0.05, 0.005 + Math.sin(a) * 0.05, -0.635 + cdz);
        }
        if (id) this.deco({ y: 0.005, z: -0.645 + cdz, r: 0.03, bw: 0.08, bh: 0.08 });
      });
      this.magSlot(this.grp('cell', -0.078, 0.015, -0.1), { y: 0, z: 0, style: 'cell' }, acell => {
        P(cz(0.03, 0.03, 0.17, 10), 'glass', 0, 0, 0, 0, 0, 0, acell);
        P(cz(0.014, 0.014, 0.15, 6), 'glow', 0, 0, 0, 0, 0, 0, acell);
        P(cz(0.034, 0.034, 0.02, 10), 'metal', 0, 0, 0.095, 0, 0, 0, acell);
        P(cz(0.034, 0.034, 0.02, 10), 'metal', 0, 0, -0.095, 0, 0, 0, acell);
      });
      this.slot('poignee', id => {
        if (id) return void this.mount(id, { y: -0.055, z: -0.36 });
        P(new THREE.TorusGeometry(0.07, 0.008, 4, 8, Math.PI), 'dark', -0.07, 0.015, -0.27, 0, Math.PI / 2, 0);
      });
      P(prof([[0.04, -0.06], [-0.02, -0.06], [0.005, -0.19], [0.065, -0.18]], 0.06), 'dark');
      this.slot('crosse', id => id && this.mount(id, { y: 0, z: 0.1, ht: 0.05, w: 0.055, len: 0.17 }));
      P(bx(0.07, 0.016, 0.12), 'metal', 0, 0.076, 0.0);
      this.sight(0.084, 0.0);
      this.muzzle.position.set(0, 0.005, -0.66 + cdz);
    }
  }

  /** Gantelet-pilon (poing blindé hydraulique) ou marteau sismique, vus de l'armure. */
  private buildMelee(hammer: boolean) {
    this.hammer = hammer;
    this.swingMax = hammer ? 0.62 : 0.34;
    this.sightY = 0.2;
    this.sightZ = -0.1;
    // tout le bloc est avancé et remonté : le poing doit rester dans le cadre
    const mg = new THREE.Group();
    this.gun.add(mg);
    this.mgRef = mg;
    this.cur = mg;
    const P = (g: THREE.BufferGeometry, m: Mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, parent: THREE.Object3D = this.cur) => this.part(g, m, x, y, z, rx, ry, rz, parent);
    const mid = this.fitId('manche');
    if (!hammer) {
      mg.position.set(-0.03, 0.05, -0.16);
      mg.rotation.set(0.12, 0.12, 0);
      // manche : l'avant-bras allongé ou raccourci décale le poing (et la bouche de frappe) d'autant
      const dz = mid === 'h-long' ? -0.2 : mid === 'h-court' ? 0.09 : 0;
      this.pistonZ = -0.18 + dz;
      // avant-bras blindé (profil z/y extrudé en x), dessous sombre, évents de frappe
      this.slot('manche', () => {
        P(prof([[0.16, -0.07], [0.16, 0.06], [0.1, 0.095], [-0.18 + dz, 0.095], [-0.2 + dz, 0.06], [-0.2 + dz, -0.07]], 0.2), 'paint');
        P(cz(0.08, 0.09, 0.34 - dz, 8), 'dark', 0, -0.04, -0.02 + dz / 2);
        P(bx(0.205, 0.02, 0.12), 'hazard', 0, 0.098, 0.05);
        for (let k = 0; k < 3; k++) P(bx(0.21, 0.012, 0.016), 'metal', 0, 0.06 - k * 0.04, -0.15 + dz);
        for (const x of [-0.045, 0.045]) P(bx(0.03, 0.012, 0.09), 'glow', x, 0.102, -0.06);
        // manche modifié : collier de raccord et tronçons visibles
        if (mid === 'h-long') for (const z of [-0.06, -0.12]) P(bx(0.212, 0.172, 0.02), 'metal', 0, 0, z + dz * 0.4);
        if (mid === 'h-court') P(bx(0.212, 0.172, 0.03), 'metal', 0, 0, -0.18 + dz);
      }, mg);
      // vérins : un piston de chaque côté, tige mobile (brass) qui sort au coup de poing
      this.slot('verins', id => {
        if (id) return void this.mount(id, { y: 0, z: 0, style: 'fist', len: dz });
        for (const sx of [-1, 1]) {
          P(cz(0.018, 0.018, 0.22, 6), 'metal', sx * 0.115, -0.02, -0.02);
          const rod = new THREE.Group();
          rod.position.set(sx * 0.115, -0.02, -0.13 + dz);
          mg.add(rod);
          P(cz(0.011, 0.011, 0.12, 6), 'brass', 0, 0, -0.03, 0, 0, 0, rod);
          this.pistons.push(rod);
        }
      }, mg);
      // manche de la tenue derrière le gantelet : le bras de l'opérateur
      P(bx(0.1, 0.085, 0.4), 'sleeve', 0, 0.0, 0.4, 0, 0, 0, mg);
      P(bx(0.13, 0.11, 0.05), 'glove', 0, 0, 0.2, 0, 0, 0, mg);
      // tête : poing, jointures, pouce côté intérieur
      const fist = this.slot('tete', id => {
        if (id) return void this.mount(id, { y: 0, z: 0, style: 'fist' });
        P(bx(0.2, 0.16, 0.15), 'dark', 0, 0.0, 0);
        P(bx(0.21, 0.05, 0.12), 'paint', 0, 0.085, 0);
        for (let k = 0; k < 4; k++) {
          P(bx(0.046, 0.07, 0.05), 'metal', -0.072 + k * 0.048, 0.03, -0.09);
          P(bx(0.03, 0.012, 0.03), 'glow', -0.072 + k * 0.048, 0.07, -0.08);
        }
        P(bx(0.2, 0.06, 0.05), 'metal', 0, -0.035, -0.085);
        P(bx(0.06, 0.07, 0.1), 'paint', -0.12, -0.01, -0.02, 0, 0, 0.25);
        P(bx(0.22, 0.018, 0.03), 'hazard', 0, -0.075, -0.06);
      }, mg);
      fist.position.z = -0.27 + dz;
      this.muzzle.position.set(0, 0.05, -0.55 + dz - (this.fitId('tete') === 't-lourde' ? 0.04 : 0));
    } else {
      mg.position.set(0.05, -0.1, -0.06);
      mg.rotation.set(0, 0.05, -0.42);
      mg.scale.setScalar(0.85);
      // manche : longueur de la hampe (la tête suit)
      const L = 0.72 + (mid === 'h-long' ? 0.22 : mid === 'h-court' ? -0.2 : 0);
      // marteau : manche gainé tenu à deux mains, tête à réacteur et face d'impact striée
      P(bx(0.15, 0.13, 0.18), 'dark', 0, -0.03, 0.08);
      P(bx(0.155, 0.03, 0.1), 'paint', 0, 0.04, 0.08);
      // la hampe monte vers l'avant, de la poignée à la tête (axe local z, +z vers la poignée)
      const sh = this.slot('manche', () => {
        P(cz(0.024, 0.024, L, 8), 'metal');
        const n = Math.max(1, Math.round((L - 0.44) / 0.07));
        for (let k = 0; k < n; k++) P(cz(0.03, 0.03, 0.03, 8), 'dark', 0, 0, L / 2 - 0.17 - k * 0.07);
      }, mg);
      sh.position.set(0, -0.1126 + 0.4794 * (L / 2), 0.0959 - 0.8776 * (L / 2));
      sh.rotation.x = 0.5;
      this.shRef = sh;
      this.shLen = L;
      const head = this.slot('tete', id => {
        if (id) return void this.mount(id, { y: 0, z: 0, style: 'hammer' });
        P(bx(0.4, 0.2, 0.22), 'paint');
        P(bx(0.06, 0.24, 0.26), 'metal', -0.22, 0, 0);
        P(bx(0.06, 0.24, 0.26), 'metal', 0.22, 0, 0);
        for (let k = 0; k < 3; k++) P(bx(0.012, 0.2, 0.22), 'dark', -0.256, -0.07 + k * 0.07, 0);
        P(bx(0.41, 0.04, 0.05), 'hazard', 0, 0.12, 0);
        P(bx(0.3, 0.02, 0.012), 'glow', 0, 0, -0.112);
      }, mg);
      head.position.set(0, -0.1126 + 0.4794 * L + 0.0174, 0.0959 - 0.8776 * L - 0.0244);
      head.rotation.x = -0.5;
      // vérins : réacteur d'origine sur la tête, ou deux vérins le long de la hampe
      this.slot('verins', id => {
        if (id) return void this.mount(id, { y: 0, z: 0, style: 'hammer', len: L }, sh);
        P(cz(0.05, 0.06, 0.1, 8), 'dark', 0.06, 0.13, 0.06);
        P(new THREE.CircleGeometry(0.04, 8), 'glow', 0.06, 0.13, 0.112);
      }, head);
      this.muzzle.position.set(0, head.position.y, head.position.z - 0.1);
    }
    this.cur = this.gun;
    this.coil = [];
  }

  /** Coup de mêlée. */
  swing(): void {
    this.swingT = this.swingMax;
    this.kickRoll = (Math.random() - 0.5) * 0.1;
    this.meleeCount++;
  }

  /** Tir : ressenti du recul de l'arme, multiplicateur des pièces ; `side` 1 = arme de la main gauche (akimbo). */
  fire(feel: RecoilFeel, mul = 1, side: 0 | 1 = 0): void {
    if (side === 1 && this.twin) {
      this.twin.fire(feel, mul, 0);
      return;
    }
    this.fireCount++;
    // recul : impulsion vers l'arrière dans l'axe du canon ; `push` est la course exacte d'un tir isolé.
    // En rafale, chaque coup repart de la position courante : l'arme reste calée en arrière et vibre.
    this.feel = feel;
    const room = Math.max(0.35, 1 - Math.max(0, this.back.x) / (feel.push * 2.2 + 0.02));
    this.back.v += springKick(feel.push * mul * (0.92 + Math.random() * 0.16), feel.snap, feel.damp) * room;
    this.climb.v += springKick(feel.rise * mul, feel.snap * 0.8, feel.damp) * room;
    if (this.ks === 'shotgun' && this.rp.pump && this.reloadT <= 0) {
      this.pumpT = 0.46;
      this.pumpBeat = false;
    }
    this.recoil = 1; // avance du barillet
    this.kickRoll = (Math.random() - 0.5) * (0.006 + feel.push * 0.35) * mul;
    this.flashT = 0.05;
    this.flash.visible = true;
    this.flash.material.rotation = Math.random() * Math.PI;
    this.flash.scale.setScalar(0.18 + Math.random() * 0.12);
  }

  /**
   * Démarre l'animation de rechargement, calée sur sa durée réelle.
   * Rapide (< 1,3 s) : gestes vifs, chargeur lâché ; lente (> 2,3 s) : inspection.
   */
  startReload(t: number, missing = 1) {
    this.twin?.startReload(t * 1.08, missing);
    this.reloadT = this.reloadMax = t;
    this.reloadStyle = t < 1.3 ? 'fast' : t > 2.3 ? 'slow' : 'normal';
    this.reloadCount = Math.max(1, Math.min(this.reloadStyle === 'fast' ? 3 : 6, missing));
    this.reloadFired.clear();
  }

  cancelReload() {
    this.twin?.cancelReload();
    this.reloadT = 0;
    this.restoreParts();
  }

  private restoreParts() {
    for (const [o, b] of this.rpBase) {
      o.position.copy(b.p);
      o.rotation.copy(b.r);
      o.visible = o !== this.rp.ejecta;
    }
    this.freeHand = false;
    this.handShell.visible = false;
    this.fluidMat.opacity = 0.75;
    this.coilBoost = 0;
    const P = this.pose;
    P.x = P.y = P.z = P.rx = P.ry = P.rz = 0;
  }

  /** Événement sonore unique à l'instant `at` de l'animation. */
  private ev(p: number, at: number, key: string, sfx: Parameters<typeof audio.play>[0], vol = 1) {
    if (p >= at && !this.reloadFired.has(key)) {
      this.reloadFired.add(key);
      audio.play(sfx, vol);
    }
  }

  /** La main gauche quitte l'arme et va à cette pose (repère de l'arme) ; sans appel, elle revient à l'appui. */
  private setHand(x: number, y: number, z: number, rx = -0.25, ry = 0, rz = 0) {
    this.freeHand = true;
    this.freePos.set(x, y, z);
    this.freeRot.set(rx, ry, rz);
  }

  /** Pose de l'arme et des pièces à l'instant p ∈ [0, 1] du rechargement. */
  private animReload(p: number) {
    const k = (a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
    const e = (x: number) => x * x * (3 - 2 * x);
    const bump = (a: number, b: number) => Math.sin(k(a, b) * Math.PI);
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const st = this.reloadStyle;
    const fast = st === 'fast';
    const P = this.pose;
    const R = this.rp;
    const rest = { x: 0.08, y: -0.55, z: 0.08 };
    // pose générale : on bascule l'arme pour exposer le mécanisme
    // l'arme remonte vers le centre et pivote : le chargeur et la main restent dans le cadre
    const tilt = e(k(0, 0.12)) * (1 - e(k(0.9, 1)));
    // armes chargées par le dessous : on montre le dessous
    const under = this.kind === 'plasma' || this.kind === 'minigun';
    P.rz = (under ? -0.3 : -0.55) * tilt * (fast ? 0.8 : 1);
    // réservoir / boîte sous l'arme : canon légèrement abaissé pour les montrer
    P.rx = (under ? -0.2 : 0.2) * tilt;
    P.y = (under ? -0.04 : 0.0) * tilt;
    P.x = -0.04 * tilt;
    P.ry = 0;
    P.z = 0;
    const kind = this.kind;
    if (kind === 'rifle' || kind === 'rail' || kind === 'minigun' || this.ks === 'smg') {
      // --- chargeur (fusil, rail, tambour de l'Écho, boîte de la mitrailleuse)
      const mag = R.mag;
      const base = this.rpBase.get(mag)!.p;
      const hOff = (kind === 'minigun' ? -0.07 : this.ks === 'smg' ? -0.17 : this.variant.includes('Écho') ? -0.075 : kind === 'rail' ? -0.1 : -0.2) - this.magExtra;
      const ph = fast ? { out: [0.08, 0.26], away: [0.26, 0.46], inn: [0.46, 0.68], insp: null, fin: null }
        : st === 'slow' ? { out: [0.1, 0.24], away: [0.24, 0.44], inn: [0.44, 0.6], insp: [0.6, 0.78], fin: [0.8, 0.94] }
        : { out: [0.12, 0.3], away: [0.3, 0.52], inn: [0.52, 0.72], insp: null, fin: [0.76, 0.9] };
      const drop = fast ? 0.42 : 0.24;
      if (p < ph.out[1]) {
        const t = e(k(ph.out[0], ph.out[1]));
        mag.visible = true;
        mag.position.set(base.x, base.y - drop * t, base.z);
        if (fast) mag.rotation.x = 1.3 * t;
        this.ev(p, ph.out[0] + 0.02, 'out', 'magOut');
        // rapide : on lâche le chargeur ; normal : la main l'accompagne
        const g = e(k(ph.out[0] - 0.1, ph.out[0]));
        this.setHand(lerp(rest.x, base.x, g), lerp(rest.y, mag.position.y + hOff, g), lerp(rest.z, base.z, g));
      } else if (p < ph.away[1]) {
        const t = k(ph.away[0], ph.away[1]);
        if (t < 0.5) {
          mag.visible = false;
          const g = e(t * 2);
          this.setHand(lerp(base.x, rest.x, g), lerp(base.y - drop + hOff, rest.y, g), lerp(base.z, rest.z, g));
        } else {
          mag.visible = true;
          mag.rotation.set(0, 0, 0);
          const g = e((t - 0.5) * 2);
          const y = lerp(base.y - 0.38, base.y - 0.22, g);
          mag.position.set(base.x, y, base.z);
          this.setHand(base.x, y + hOff, base.z);
        }
      } else if (p < ph.inn[1]) {
        const t = e(k(ph.inn[0], ph.inn[1]));
        mag.visible = true;
        mag.rotation.set(0, 0, 0);
        mag.position.set(base.x, lerp(base.y - 0.22, base.y, t), base.z);
        this.setHand(base.x, mag.position.y + hOff, base.z);
        this.ev(p, ph.inn[1] - 0.01, 'in', 'magIn');
        // claque du chargeur
        P.y += 0.02 * bump(ph.inn[1] - 0.04, ph.inn[1] + 0.04);
      } else {
        mag.position.copy(base);
        mag.rotation.set(0, 0, 0);
        mag.visible = true;
        if (ph.insp && p < ph.insp[1]) {
          // inspection (rechargement lent) : on tourne l'arme pour la regarder
          const b = bump(ph.insp[0], ph.insp[1]);
          P.ry = 0.55 * b;
          P.rz += 0.25 * b;
          const g = e(k(ph.insp[0], ph.insp[0] + 0.06));
          this.setHand(lerp(base.x, rest.x, g), lerp(base.y + hOff, rest.y, g), rest.z);
        } else if (ph.fin && p < ph.fin[1]) {
          const b = bump(ph.fin[0], ph.fin[1]);
          if ((kind === 'rifle' || this.ks === 'smg') && R.bolt) {
            // armement : la main tire le levier
            const bb = this.rpBase.get(R.bolt)!.p;
            R.bolt.position.z = bb.z + 0.06 * b;
            this.setHand(bb.x + 0.02, bb.y - 0.01, bb.z + 0.03 + 0.06 * b, -0.2, 0, -1.2);
            this.ev(p, (ph.fin[0] + ph.fin[1]) / 2, 'fin', 'cock');
          } else if (kind === 'minigun') {
            // relance des canons
            this.spinner.rotation.z += 0.9 * b;
            this.freeHand = false;
            this.ev(p, ph.fin[0] + 0.02, 'fin', 'cock');
          } else {
            // recharge des bobines du rail
            this.coilBoost = b;
            this.freeHand = false;
            this.ev(p, ph.fin[0] + 0.02, 'fin', 'charge');
          }
        } else this.freeHand = false;
      }
    } else if (kind === 'shotgun' && this.variant === 'pompe') {
      // --- Brise-Coque : canons basculés, douilles éjectées, deux cartouches, fermeture sèche
      const brl = R.barrels;
      const ej = R.ejecta;
      const ejB = this.rpBase.get(ej)!.p;
      const open = e(k(0.06, 0.18)) * (1 - e(k(0.8, 0.86)));
      brl.rotation.x = -0.62 * open;
      this.ev(p, 0.08, 'open', 'breakOpen');
      if (p > 0.16 && p < 0.42) {
        const t = k(0.16, 0.42);
        ej.visible = true;
        ej.position.set(ejB.x - 0.05 * t, ejB.y + 0.18 * Math.sin(t * Math.PI) + 0.02, ejB.z + 0.35 * t);
        ej.rotation.set(-4 * t, 0, 1.5 * t);
      } else ej.visible = false;
      const n = 2;
      for (let i = 0; i < n; i++) {
        const a = 0.4 + i * 0.18;
        const b = a + 0.16;
        if (p >= a - 0.05 && p < b) {
          const t = k(a - 0.05, b);
          const port = { x: (i ? 0.026 : -0.026), y: 0.05, z: -0.1 };
          const g = e(Math.min(1, t / 0.7));
          this.setHand(lerp(rest.x, port.x, g), lerp(rest.y, port.y - 0.03, g), lerp(rest.z, port.z + 0.08, g), -0.9);
          this.handShell.visible = t < 0.75;
          this.ev(p, a + 0.12, `shell${i}`, 'shell');
        }
      }
      if (p >= 0.76) this.freeHand = false;
      this.ev(p, 0.85, 'close', 'breakClose');
      P.rx -= 0.25 * bump(0.82, 0.96);
    } else if (kind === 'shotgun') {
      // --- Fléau : cartouches une à une par le dessous, puis coup de pompe
      P.rz = -0.45 * tilt * (fast ? 0.85 : 1);
      P.rx = 0.4 * tilt;
      const n = this.reloadCount;
      const a0 = fast ? 0.1 : 0.12;
      const a1 = fast ? 0.74 : 0.78;
      const span = (a1 - a0) / n;
      for (let i = 0; i < n; i++) {
        const a = a0 + i * span;
        if (p >= a && p < a + span) {
          const t = k(a, a + span);
          const port = { x: 0, y: -0.075, z: -0.12 };
          const g = t < 0.6 ? e(t / 0.6) : 1 - e((t - 0.6) / 0.4) * 0.8;
          this.setHand(lerp(rest.x, port.x, g), lerp(rest.y, port.y, g), lerp(rest.z, port.z, g) - 0.025 * bump(0.55, 0.8) * (t > 0.5 ? 1 : 0), -0.1);
          this.handShell.visible = t < 0.7;
          this.ev(p, a + span * 0.7, `shell${i}`, 'shell', 0.9);
        }
      }
      // tambour monté : il s'efface pendant le chargement par le dessous, puis revient claquer en place
      if (R.mag) {
        const mb = this.rpBase.get(R.mag)!.p;
        const away = e(k(0.04, 0.12)) * (1 - e(k(a1 - 0.06, a1)));
        R.mag.position.set(mb.x, mb.y - 0.3 * away, mb.z);
        R.mag.visible = away < 0.97;
        this.ev(p, a1 - 0.02, 'magIn', 'magIn', 0.8);
      }
      const pump = R.pump;
      const pb = this.rpBase.get(pump)!.p;
      if (p >= a1) {
        const b = bump(a1 + 0.02, Math.min(0.98, a1 + 0.18));
        pump.position.z = pb.z + 0.08 * b;
        this.setHand(pb.x, pb.y - 0.045, pb.z + 0.08 * b, -0.1);
        this.handShell.visible = false;
        this.ev(p, a1 + 0.05, 'back', 'cock');
      }
    } else if (kind === 'launcher') {
      // --- Pilon : barillet basculé, obus un à un, fermeture et rotation
      const drum = R.drum;
      const db = this.rpBase.get(drum)!.p;
      const open = e(k(0.06, 0.2)) * (1 - e(k(0.8, 0.88)));
      drum.position.set(db.x - 0.1 * open, db.y - 0.02 * open, db.z);
      drum.rotation.y = -0.5 * open;
      this.ev(p, 0.08, 'open', 'breakOpen');
      this.ev(p, 0.84, 'close', 'breakClose');
      const n = Math.min(4, this.reloadCount);
      const a0 = 0.24;
      const span = (0.76 - a0) / n;
      for (let i = 0; i < n; i++) {
        const a = a0 + i * span;
        if (p >= a && p < a + span) {
          const t = k(a, a + span);
          const g = t < 0.6 ? e(t / 0.6) : 1 - e((t - 0.6) / 0.4) * 0.8;
          this.setHand(lerp(rest.x, drum.position.x - 0.02, g), lerp(rest.y, drum.position.y - 0.02, g), lerp(rest.z, db.z - 0.12, g), 1.2);
          this.handShell.visible = t < 0.65;
          drum.rotation.z = (i + t) * (Math.PI / 3);
          this.ev(p, a + span * 0.65, `shell${i}`, 'shell', 1.1);
        }
      }
      if (p >= 0.76) {
        this.freeHand = false;
        drum.rotation.z += 6 * e(k(0.88, 1));
      }
    } else if (kind === 'plasma') {
      // --- Halo : réservoir dévissé, échangé, revissé, puis montée en pression
      const cell = R.cell;
      const cb = this.rpBase.get(cell)!.p;
      const hO = -0.065 - this.magExtra;
      if (p < 0.4) {
        const un = e(k(0.08, 0.26));
        const dr = e(k(0.26, 0.4));
        cell.visible = true;
        cell.rotation.z = 3 * un;
        cell.position.set(cb.x, cb.y - 0.02 * un - 0.3 * dr, cb.z);
        const g = e(k(0.0, 0.08));
        this.setHand(lerp(rest.x, cb.x, g), lerp(rest.y, cell.position.y + hO, g), lerp(rest.z, cb.z, g));
        this.ev(p, 0.27, 'out', 'cellOut');
      } else if (p < 0.66) {
        const t = k(0.4, 0.66);
        cell.visible = t > 0.45;
        const g = e(Math.abs(t - 0.45) / 0.55);
        const y = cb.y - 0.02 - 0.3 * g;
        cell.position.set(cb.x, y, cb.z);
        this.setHand(cb.x, lerp(rest.y, y + hO, 1 - g * 0.6), cb.z);
      } else if (p < 0.82) {
        const t = e(k(0.66, 0.82));
        cell.visible = true;
        cell.rotation.z = 3 * (1 - t);
        cell.position.set(cb.x, cb.y - 0.02 * (1 - t), cb.z);
        this.setHand(cb.x, cell.position.y + hO, cb.z, -0.25, 0, 0.6 * Math.sin(t * 12));
        this.ev(p, 0.8, 'in', 'cellIn');
      } else {
        cell.position.copy(cb);
        cell.rotation.set(0, 0, 0);
        this.freeHand = false;
        this.fluidMat.opacity = 0.2 + 0.55 * e(k(0.82, 1));
        this.ev(p, 0.84, 'charge', 'charge');
      }
    } else {
      // --- Ohm-3 : cellule de condensateur éjectée sur le côté, remplacée, bobines rechargées
      const cell = R.cell;
      const cb = this.rpBase.get(cell)!.p;
      P.rz = -0.4 * tilt;
      P.x = 0.02 * tilt;
      if (p < 0.3) {
        const t = e(k(0.1, 0.26));
        cell.visible = true;
        cell.position.set(cb.x - 0.14 * t, cb.y + 0.03 * Math.sin(t * Math.PI), cb.z);
        cell.rotation.z = 0.8 * t;
        this.ev(p, 0.11, 'out', 'cellOut');
        const g = e(k(0.05, 0.12));
        this.setHand(lerp(rest.x, cell.position.x - 0.03 - this.magExtra, g), lerp(rest.y, cell.position.y - 0.05, g), cb.z, -0.25, 0, -0.9);
      } else if (p < 0.5) {
        cell.visible = false;
        const g = e(k(0.3, 0.42));
        this.setHand(lerp(cb.x - 0.17, rest.x, g), lerp(cb.y - 0.05, rest.y, g), rest.z, -0.25, 0, -0.9);
      } else if (p < 0.7) {
        const t = e(k(0.5, 0.68));
        cell.visible = true;
        cell.rotation.z = 0.8 * (1 - t);
        cell.position.set(cb.x - 0.18 * (1 - t), cb.y, cb.z);
        this.setHand(cell.position.x - 0.03 - this.magExtra, cell.position.y - 0.05, cb.z, -0.25, 0, -0.9);
        this.ev(p, 0.68, 'in', 'cellIn');
      } else {
        cell.position.copy(cb);
        cell.rotation.set(0, 0, 0);
        this.freeHand = false;
        this.coilBoost = bump(0.72, 0.96);
        this.ev(p, 0.73, 'charge', 'charge');
      }
    }
  }

  /** Petit geste de lancement de capacité (l'arme plonge puis revient). */
  cast() {
    this.castT = 0.45;
    this.castCount++;
    this.twin?.cast();
  }

  /** Inspection de l'arme (touche dédiée ou atelier de test). */
  inspect() {
    this.inspectT = 2.4;
    this.twin?.inspect();
  }

  /** Animation de sortie de l'arme après un changement. */
  raise() {
    this.raiseT = 0.35;
    this.twin?.raise();
  }

  update(dt: number, moveSpeed: number, look: { x: number; y: number }, ready: number, sprint = false, aim = 0) {
    const calm = 1 - 0.85 * aim;
    const k = aim * aim * (3 - 2 * aim);
    if (!this.slave) {
      this.root.position.lerpVectors(this.hip, this.ads, k);
      // à la hanche, l'arme est légèrement tournée vers le centre : on voit son flanc
      this.root.rotation.set(0.04 * (1 - k), 0.1 * (1 - k), 0.03 * (1 - k));
    }
    springStep(this.back, this.feel.snap, this.feel.damp, dt);
    springStep(this.climb, this.feel.snap * 0.8, this.feel.damp, dt);
    // à la mire, l'arme est épaulée : course réduite, mire toujours dans l'axe
    const travel = Math.min(this.back.x, 0.2) * (1 - 0.45 * aim);
    this.kick = travel / 0.12;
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
    if (this.reloadT > 0) {
      this.reloadT -= dt;
      if (this.reloadT <= 0) this.restoreParts();
      else this.animReload(1 - this.reloadT / this.reloadMax);
    }
    const P = this.pose;
    // coup de mêlée : armer, frapper, revenir
    let sx = 0, sy = 0, sz = 0, srx = 0, sry = 0, srz = 0;
    if (this.swingT > 0) {
      this.swingT = Math.max(0, this.swingT - dt);
      const p = 1 - this.swingT / this.swingMax;
      const sm = (x: number) => x * x * (3 - 2 * x);
      if (!this.hammer) {
        const wind = p < 0.18 ? sm(p / 0.18) : 0;
        const hit = p < 0.18 ? 0 : p < 0.38 ? sm((p - 0.18) / 0.2) : 1 - sm((p - 0.38) / 0.62);
        sz = wind * 0.07 - hit * 0.3;
        sx = -hit * 0.13;
        sy = hit * 0.06 - wind * 0.02;
        srx = wind * 0.18 - hit * 0.12;
        sry = hit * 0.2;
        srz = hit * 0.15;
        for (const r of this.pistons) r.position.z = this.pistonZ - hit * 0.08;
      } else {
        const lift = p < 0.38 ? sm(p / 0.38) : 0;
        const slam = p < 0.38 ? 0 : p < 0.52 ? sm((p - 0.38) / 0.14) : 1 - sm((p - 0.52) / 0.48);
        srx = lift * 0.75 - slam * 0.85;
        sy = lift * 0.12 - slam * 0.12;
        sz = lift * 0.06 - slam * 0.12;
        sx = -slam * 0.08;
        srz = lift * 0.2;
      }
    }
    // le barillet avance d'un cran à chaque tir
    if (this.drum && this.recoil > 0.5 && this.reloadT <= 0) this.drum.rotation.z += dt * 10;
    this.gun.position.set(
      Math.sin(this.bobT) * bobA * (1 + this.sprintK) + this.sway.x - this.sprintK * 0.06,
      Math.abs(Math.cos(this.bobT)) * bobA + P.y + this.sway.y - this.sprintK * 0.08 - cast * 0.22 - raise * 0.45,
      this.sprintK * 0.04 + P.z,
    );
    this.gun.position.x += P.x + sx;
    this.gun.position.y += sy;
    this.gun.position.z += sz + travel / S;
    this.kickRoll *= Math.max(0, 1 - dt * 10);
    // inspection : l'arme se retourne devant la caméra
    let ix = 0, iy = 0, iz = 0, ib = 0;
    if (this.inspectT > 0) {
      this.inspectT = Math.max(0, this.inspectT - dt);
      const u = 1 - this.inspectT / 2.4;
      ib = Math.sin(Math.min(1, u * 1.15) * Math.PI);
      ib = Math.min(1, ib * 2.2);
      ix = 0.2 * ib;
      iy = ib * (0.9 + 0.6 * Math.sin(u * 7));
      iz = ib * 0.5 * Math.sin(u * 5);
      this.gun.position.x -= 0.12 * ib;
      this.gun.position.y += 0.05 * ib;
    }
    this.gun.rotation.set(this.climb.x * (1 - 0.75 * aim) + P.rx - this.sprintK * 0.35 + cast * 0.5 - raise * 0.8 + srx + ix, this.sprintK * 0.7 + P.ry + this.kickRoll * 0.5 * calm + sry + iy, P.rz + this.sprintK * 0.25 + this.kickRoll + srz + iz);
    // pompe du fusil à pompe : elle recule puis revient après le coup
    if (this.pumpT > 0 && this.reloadT <= 0) {
      this.pumpT = Math.max(0, this.pumpT - dt);
      const u = 1 - this.pumpT / 0.46;
      const b = Math.sin(Math.min(1, Math.max(0, (u - 0.25) / 0.75)) * Math.PI);
      const pump = this.rp.pump;
      pump.position.z = this.rpBase.get(pump)!.p.z + 0.09 * b;
      if (u > 0.45 && !this.pumpBeat) {
        this.pumpBeat = true;
        if (!this.slave) audio.play('cock', 0.45);
      }
    }
    this.updateArms(dt, cast, this.swingT > 0 ? Math.max(0, Math.sin(Math.min(1, (1 - this.swingT / this.swingMax) * 1.4) * Math.PI)) * (this.hammer ? 0.4 : 0.5) : 0);
    if (this.twin) {
      this.twin.update(dt, moveSpeed, look, ready, sprint, aim);
      const t = this.twin.root;
      t.position.set((-2 * this.root.position.x) / S, 0, 0);
      t.rotation.set(0, -2 * this.root.rotation.y, -2 * this.root.rotation.z);
    }
    for (const c of this.coil) c.scale.setScalar(0.6 + 0.4 * ready + 0.35 * this.coilBoost * Math.abs(Math.sin(this.bobT * 6)));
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
    this.limbs.visible = false;
    if (this.twin) {
      this.twin.limbs.visible = false;
      this.twin.flash.visible = false;
      this.twin.root.position.set(-0.3, 0, 0);
      this.twin.root.rotation.set(0, 0, 0);
    }
    return this.root;
  }

  setGlow(color: THREE.ColorRepresentation) {
    this.twin?.setGlow(color);
    this.glow.color.set(color);
    this.fluidMat.color.set(color);
  }

  dispose() {
    this.twin?.dispose();
    for (const d of this.disposables) d.dispose();
  }
}
