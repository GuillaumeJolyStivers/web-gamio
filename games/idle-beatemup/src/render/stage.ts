// Décor : couloir de cuisine infini (segments recyclés), caméra de beat them all,
// lumières et brouillard. La brigade avance vers +X ; la profondeur du couloir est Z.

import type { Scene } from '@babylonjs/core/scene';
import { Scene as SceneClass } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { flat, texturedMat, tileTexture } from './materials';
import { Shape, vertexColorMaterial } from './lowpoly';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';

export const SEG_LEN = 8; // longueur d'un segment de couloir (X)
const SEG_COUNT = 6;
export const FLOOR_Z_MIN = -2.6; // bord avant du sol jouable
export const FLOOR_Z_MAX = 1.6; // bord arrière (devant le plan de travail)

const BG = '#1d1410';

interface Mats {
  lampGlow: StandardMaterial;
  /** Décor fixe : lumière cuite dans les couleurs par sommet, aucun calcul par pixel. */
  baked: StandardMaterial;
}

export class Stage {
  readonly camera: FreeCamera;
  private segments: TransformNode[] = [];
  /** Par segment : sol, mur, accessoires du poste (changent avec le thème). */
  private parts: { floor: Mesh; wall: Mesh; props: Mesh | null }[] = [];
  private theme = -1;
  private themeMats = new Map<number, { floor: StandardMaterial; wall: StandardMaterial }>();
  private mats: Mats;
  private hemi: HemisphericLight;
  private sun: DirectionalLight;
  private rim: DirectionalLight;
  private low = false;
  /** Point suivi par la caméra (lissé). */
  private camX = 0;
  private shakeAmt = 0;
  /** Hauteur visée et avance (lissées) : elles suivent l'ouverture du panneau. */
  private lookY = -1.6;
  private lead = 2.8;

  constructor(private scene: Scene) {
    scene.clearColor = Color4.FromHexString(BG + 'ff');
    scene.ambientColor = new Color3(0.25, 0.2, 0.18);
    scene.fogMode = SceneClass.FOGMODE_LINEAR;
    scene.fogColor = Color3.FromHexString(BG);
    scene.fogStart = 19;
    scene.fogEnd = 48;

    this.camera = new FreeCamera('cam', new Vector3(0, 4.2, -10), scene);
    this.camera.fov = 0.62;
    this.camera.minZ = 0.3;
    this.camera.maxZ = 70;
    this.camera.inputs.clear(); // caméra pilotée par le jeu uniquement

    const hemi = new HemisphericLight('hemi', new Vector3(0.2, 1, -0.3), scene);
    hemi.diffuse = new Color3(1, 0.93, 0.82);
    hemi.groundColor = new Color3(0.32, 0.24, 0.22);
    hemi.intensity = 0.72;
    const sun = new DirectionalLight('key', new Vector3(0.4, -1, 0.55), scene);
    sun.diffuse = new Color3(1, 0.86, 0.68);
    sun.intensity = 0.62;
    // Contre-jour froid venu du fond : il accroche le bord des silhouettes
    // (presque sans effet sur le sol, nul sur le mur).
    const rim = new DirectionalLight('rim', new Vector3(-0.75, -0.12, -0.65), scene);
    rim.diffuse = new Color3(0.55, 0.7, 1);
    rim.specular = new Color3(0.3, 0.35, 0.5);
    rim.intensity = 0.55;
    this.hemi = hemi;
    this.sun = sun;
    this.rim = rim;

    this.mats = {
      lampGlow: flat(scene, '#ffd98a'),
      baked: vertexColorMaterial(scene, 'decor'),
    };
    this.mats.baked.disableLighting = true;
    this.mats.baked.emissiveColor = Color3.White();
    this.mats.lampGlow.emissiveColor = new Color3(1, 0.8, 0.45);

    for (let i = 0; i < SEG_COUNT; i++) this.segments.push(this.buildSegment(i));
    this.setTheme(0);
  }

  private buildSegment(i: number): TransformNode {
    const s = this.scene;
    const m = this.mats;
    const root = new TransformNode(`seg${i}`, s);
    root.position.x = (i - 1) * SEG_LEN;

    const floor = CreateGround(`floor${i}`, { width: SEG_LEN, height: 22 }, s);
    floor.position.set(SEG_LEN / 2, 0, -8.5);
    floor.parent = root;
    const part = { floor: floor as unknown as Mesh, wall: null as unknown as Mesh, props: null as Mesh | null };
    this.parts.push(part);

    const wall = CreateBox(`wall${i}`, { width: SEG_LEN, height: 6, depth: 0.4 }, s);
    wall.position.set(SEG_LEN / 2, 3, 3.6);
    wall.parent = root;
    part.wall = wall as unknown as Mesh;

    // Plan de travail en inox le long du mur du fond (un seul maillage).
    const counter = new Shape(false);
    counter.box(SEG_LEN, 0.95, 1.2, { color: '#7d858c', pos: [SEG_LEN / 2, 0.475, 2.8], shade: 0 });
    counter.box(SEG_LEN, 0.08, 1.3, { color: '#a9b0b6', pos: [SEG_LEN / 2, 0.99, 2.78], shade: 0 });
    counter.bake(this.lightAt).mesh(`cab${i}`, s, m.baked).parent = root;

    // Étagère murale, bocaux (lecture de la profondeur) et suspension au plafond :
    // tout le mobilier fixe tient dans un maillage.
    const fix = new Shape(false);
    fix.box(SEG_LEN * 0.6, 0.08, 0.45, { color: '#7a5034', pos: [SEG_LEN * 0.45, 2.3, 3.2], shade: 0 });
    const jarColors = ['#c94f2c', '#e0b33a', '#6f9a3c', '#d9d2c0'];
    for (let j = 0; j < 4; j++) {
      fix.cyl(0.42, 0.3, 0.3, 16, { color: jarColors[(i + j) % jarColors.length], pos: [SEG_LEN * 0.25 + j * 0.75, 2.55, 3.2], shade: 0 });
    }
    fix.box(0.04, 2.2, 0.04, { color: '#2a2522', pos: [SEG_LEN / 2, 6.3, 0.8], shade: 0 });
    fix.cyl(0.35, 0.25, 0.9, 18, { color: '#2a2522', pos: [SEG_LEN / 2, 5.1, 0.8], shade: 0 });
    fix.bake(this.lightAt).mesh(`fix${i}`, s, m.baked).parent = root;

    const bulb = CreateCylinder(`bulb${i}`, { height: 0.05, diameter: 0.7, tessellation: 18 }, s);
    bulb.position.set(SEG_LEN / 2, 4.92, 0.8);
    bulb.material = m.lampGlow;
    bulb.parent = root;

    this.freeze(root);
    return root;
  }

  /** Le décor ne bouge que lorsqu'un segment est recyclé : matrices figées. */
  private freeze(seg: TransformNode): void {
    seg.computeWorldMatrix(true);
    for (const mesh of seg.getChildMeshes()) {
      mesh.unfreezeWorldMatrix();
      mesh.freezeWorldMatrix();
      mesh.isPickable = false;
    }
  }

  /** Lumière reçue par une surface mate immobile (ciel + lumière principale). */
  private lightAt = (nx: number, ny: number, nz: number): [number, number, number] => {
    const n = new Vector3(nx, ny, nz);
    const up = 0.5 + 0.5 * Vector3.Dot(n, this.hemi.direction.normalizeToNew());
    const key = Math.max(0, -Vector3.Dot(n, this.sun.direction.normalizeToNew()));
    const c = Color3.Lerp(this.hemi.groundColor, this.hemi.diffuse, up)
      .scale(this.hemi.intensity)
      .add(this.sun.diffuse.scale(key * this.sun.intensity));
    return [c.r, c.g, c.b];
  };

  /**
   * Sol et mur sont plans et mats : leur éclairage est constant. On le calcule une
   * fois au lieu de le refaire à chaque pixel (la moitié de l'écran au moins).
   */
  private bakeLight(mat: StandardMaterial, normal: Vector3): StandardMaterial {
    mat.emissiveColor = new Color3(...this.lightAt(normal.x, normal.y, normal.z));
    mat.disableLighting = true;
    return mat;
  }

  /** Qualité basse : sans contre-jour, brouillard ni filtrage anisotrope. */
  setLowDetail(low: boolean): void {
    if (low === this.low) return;
    this.low = low;
    this.rim.setEnabled(!low);
    this.scene.fogEnabled = !low;
    for (const mats of this.themeMats.values()) this.filtering(mats);
  }

  private filtering(mats: { floor: StandardMaterial; wall: StandardMaterial }): void {
    for (const m of [mats.floor, mats.wall]) m.diffuseTexture!.anisotropicFilteringLevel = this.low ? 1 : 4;
  }

  /** Décor du poste : 0 légumes, 1 grill, 2 pâtisserie, 3 la Passe. */
  setTheme(t: number): void {
    if (t === this.theme) return;
    this.theme = t;
    const th = THEMES[t] ?? THEMES[0];
    let mats = this.themeMats.get(t);
    if (!mats) {
      const sc = this.scene;
      const floorTex = tileTexture(sc, 32, 8, th.floor[0], th.floor[1], th.floor[2], 0.07);
      const wallTex = tileTexture(sc, 32, th.wallTile, th.wall[0], th.wall[1], th.wall[2], 0.06);
      mats = {
        floor: this.bakeLight(texturedMat(sc, `floor${t}`, floorTex, SEG_LEN / 2, 22 / 2), new Vector3(0, 1, 0)),
        wall: this.bakeLight(texturedMat(sc, `wall${t}`, wallTex, SEG_LEN / 2, th.wallTile === 8 ? 6 : 3), new Vector3(0, 0, -1)),
      };
      this.filtering(mats);
      this.themeMats.set(t, mats);
    }
    this.scene.clearColor = Color4.FromHexString(th.bg + 'ff');
    this.scene.fogColor = Color3.FromHexString(th.bg);
    this.parts.forEach((p, i) => {
      p.floor.material = mats.floor;
      p.wall.material = mats.wall;
      p.props?.dispose();
      const sh = new Shape(false);
      th.props(sh, i);
      p.props = sh.bake(this.lightAt).mesh(`props${t}-${i}`, this.scene, this.mats.baked);
      p.props.parent = this.segments[i];
      this.freeze(this.segments[i]);
    });
  }

  /** Tremblement de caméra (s'additionne, plafonné). */
  shake(amount: number): void {
    this.shakeAmt = Math.min(0.9, this.shakeAmt + amount);
  }

  /** Suit la cible et recycle les segments de couloir passés derrière la caméra. */
  update(dt: number, targetX: number, snap = false, hud: 'none' | 'closed' | 'open' = 'none'): void {
    // Cadrage adapté au format : en portrait, on recule pour garder une largeur
    // de couloir lisible. Titre et tiroir ouvert : l'action reste en haut de
    // l'écran (le bas est pris par l'interface). En jeu tiroir fermé : elle
    // descend sous le HUD, au milieu de l'écran.
    const aspect = this.scene.getEngine().getAspectRatio(this.camera);
    const portrait = aspect < 1;
    const halfW = Math.tan(this.camera.fov / 2) * aspect;
    const dist = Math.min(22, Math.max(10.5, (portrait ? 3.3 : 6.5) / halfW));
    // Téléphone en paysage, panneau ouvert à droite : l'action se décale à gauche.
    const short = !portrait && this.scene.getEngine().getRenderingCanvas()!.clientHeight <= 520;
    const k = snap ? 1 : 1 - Math.exp(-dt * 3);
    const lead = portrait ? (hud === 'none' ? 1.5 : 1.9) : short && hud === 'open' ? 4.4 : 2.8;
    // Paysage bas : un peu plus haut à l'écran, au-dessus des capacités.
    const lookY = portrait ? (hud === 'closed' ? 0.9 : -1.6) : short ? 0.7 : 1.2;
    this.lead += (lead - this.lead) * k;
    this.lookY += (lookY - this.lookY) * k;
    this.camX += (targetX + this.lead - this.camX) * k;
    this.shakeAmt = Math.max(0, this.shakeAmt - dt * 1.8);
    const sh = this.shakeAmt * this.shakeAmt;
    const ox = (Math.random() - 0.5) * sh;
    const oy = (Math.random() - 0.5) * sh;
    this.camera.position.set(this.camX + ox, 1.2 + dist * 0.29 + oy, -dist);
    this.camera.setTarget(new Vector3(this.camX + ox, this.lookY + oy, 0));

    for (const seg of this.segments) {
      if (seg.position.x + SEG_LEN < this.camX - 14) {
        seg.position.x += SEG_COUNT * SEG_LEN;
        this.freeze(seg);
      }
    }
  }
}

const VEG: [string, string, 'ball' | 'cone' | 'leafy'][] = [
  ['#d9651a', '#f08a2a', 'cone'], // carottes
  ['#b5172f', '#e2344b', 'ball'], // radis
  ['#4f8f2e', '#8cc152', 'leafy'], // salades
  ['#c0392b', '#e74c3c', 'ball'], // tomates
  ['#6b1238', '#8a1a4a', 'ball'], // betteraves
];

/** Cagette en bois remplie de légumes (variante selon `seed`). */
function crate(s: Shape, x: number, y: number, z: number, seed: number): void {
  const w = 0.75;
  const d = 0.5;
  const h = 0.32;
  s.box(w, 0.04, d, { color: '#8a6338', pos: [x, y + 0.02, z], shade: 0 });
  for (const sy of [0.09, 0.22]) {
    s.box(w, 0.07, 0.03, { color: '#a87b48', top: '#c09060', pos: [x, y + sy, z - d / 2] });
    s.box(w, 0.07, 0.03, { color: '#a87b48', top: '#c09060', pos: [x, y + sy, z + d / 2] });
    s.box(0.03, 0.07, d, { color: '#9a7040', pos: [x - w / 2, y + sy, z] });
    s.box(0.03, 0.07, d, { color: '#9a7040', pos: [x + w / 2, y + sy, z] });
  }
  for (const cx of [-w / 2, w / 2]) for (const cz of [-d / 2, d / 2]) s.box(0.05, h, 0.05, { color: '#7a5530', pos: [x + cx, y + h / 2, z + cz] });
  const [c, top, kind] = VEG[seed % VEG.length];
  for (let k = 0; k < 6; k++) {
    const px = x - w * 0.3 + (k % 3) * w * 0.3;
    const pz = z + (k < 3 ? -0.1 : 0.1);
    const py = y + h - 0.02 + ((k * 7) % 3) * 0.015;
    if (kind === 'cone') s.cyl(0.42, 0.11, 0.02, 6, { color: c, top, pos: [px, py, pz], rot: [Math.PI / 2, 0.3 * (k - 2), 0] });
    else if (kind === 'leafy') s.ball(0.26, { color: c, top, pos: [px, py + 0.05, pz] });
    else s.ball(0.17, { color: c, top, pos: [px, py, pz] });
  }
}

// --- Thèmes des postes ------------------------------------------------------------

interface Theme {
  floor: [string, string, string];
  wall: [string, string, string];
  wallTile: number;
  bg: string;
  props: (s: Shape, i: number) => void;
}

/** Grille de cuisson avec braises. */
function grill(s: Shape, x: number, z: number): void {
  s.box(1.4, 0.12, 0.9, { color: '#1c1c1e', pos: [x, 1.08, z], shade: 0 });
  for (let k = 0; k < 6; k++) s.box(0.04, 0.03, 0.86, { color: '#3a3a3e', pos: [x - 0.6 + k * 0.24, 1.16, z], shade: 0 });
  for (let k = 0; k < 7; k++) s.box(0.12, 0.05, 0.12, { color: k % 2 ? '#ff7a2a' : '#ffb43a', pos: [x - 0.55 + k * 0.18, 1.12, z + ((k * 37) % 5) * 0.12 - 0.25], shade: 0 });
}

/** Chapelet de saucisses suspendu. */
function sausages(s: Shape, x: number): void {
  s.box(1.2, 0.04, 0.04, { color: '#5a4030', pos: [x, 4.3, 3.1], shade: 0 });
  for (let k = 0; k < 5; k++) s.cyl(0.5, 0.12, 0.12, 6, { color: '#a8483a', top: '#c8685a', pos: [x - 0.45 + k * 0.22, 3.98, 3.1] });
}

/** Présentoir à gâteau. */
function cakeStand(s: Shape, x: number, z: number, c: string, top: string): void {
  s.cyl(0.04, 0.7, 0.7, 10, { color: '#f4f1e8', pos: [x, 1.3, z], shade: 0 });
  s.cyl(0.3, 0.06, 0.12, 6, { color: '#e8e4dc', pos: [x, 1.15, z] });
  s.cyl(0.35, 0.55, 0.55, 10, { color: c, top, pos: [x, 1.5, z] });
  s.ball(0.12, { color: '#c01a2a', pos: [x, 1.72, z] });
}

function flourSack(s: Shape, x: number, z: number): void {
  s.cyl(0.8, 0.55, 0.7, 7, { color: '#e8e0cc', top: '#f4efe0', pos: [x, 0.4, z] });
  s.box(0.05, 0.3, 0.4, { color: '#b8302a', pos: [x - 0.33, 0.45, z], shade: 0 });
}

/** Lampe chauffante de la Passe. */
function heatLamp(s: Shape, x: number): void {
  s.box(0.05, 1.2, 0.05, { color: '#5a6068', pos: [x, 4.2, 2.6], shade: 0 });
  s.cyl(0.3, 0.2, 0.6, 8, { color: '#7d858c', pos: [x, 3.5, 2.6] });
  s.cyl(0.04, 0.5, 0.5, 8, { color: '#ff6a2a', pos: [x, 3.34, 2.6], shade: 0 });
}

function plates(s: Shape, x: number, z: number): void {
  for (let k = 0; k < 5; k++) s.cyl(0.04, 0.5, 0.42, 10, { color: '#f8f6f0', pos: [x, 1.06 + k * 0.045, z], shade: 0 });
}

const THEMES: Theme[] = [
  {
    floor: ['#e8dcc4', '#b5452f', '#5b4a3e'], wall: ['#f1efe6', '#e4e1d6', '#9b968a'], wallTile: 8, bg: '#1d1410',
    props: (s, i) => {
      crate(s, SEG_LEN * 0.2, 1.03, 2.75, i);
      crate(s, SEG_LEN * 0.72, 1.03, 2.7, i + 2);
      crate(s, SEG_LEN * 0.88, 0, 1.95, i + 1);
      crate(s, SEG_LEN * 0.88, 0.34, 1.95, i + 3);
      s.box(0.9, 0.05, 0.55, { color: '#b88a55', top: '#d1a46c', pos: [SEG_LEN * 0.46, 1.055, 2.6], shade: 0 });
      s.box(0.5, 0.02, 0.08, { color: '#d9a05a', pos: [SEG_LEN * 0.46, 1.09, 2.55], rot: [0, 0.4, 0], shade: 0 });
    },
  },
  {
    // Poste grill : briques sombres, ardoise, braises et chapelets de saucisses.
    floor: ['#3a3836', '#55302a', '#1e1a18'], wall: ['#7a2e22', '#8a3a2a', '#3a1a14'], wallTile: 16, bg: '#140c0a',
    props: (s, i) => {
      grill(s, SEG_LEN * 0.25, 2.7);
      grill(s, SEG_LEN * 0.7, 2.7);
      sausages(s, SEG_LEN * (0.45 + (i % 2) * 0.1));
      s.cyl(0.9, 0.6, 0.6, 8, { color: '#5a3a24', top: '#7a5034', pos: [SEG_LEN * 0.9, 0.45, 1.9] }); // billot
      s.box(0.5, 0.04, 0.12, { color: '#9aa2a8', pos: [SEG_LEN * 0.9, 0.93, 1.9], rot: [0, 0.6, 0.1], shade: 0 });
    },
  },
  {
    // Poste pâtisserie : tons pastel, présentoirs, sacs de farine.
    floor: ['#f4dce4', '#cfe8ec', '#b8a8ac'], wall: ['#fff4e8', '#f6e6d8', '#d8c4b4'], wallTile: 8, bg: '#2a1a20',
    props: (s, i) => {
      cakeStand(s, SEG_LEN * 0.2, 2.75, '#f4c8d8', '#ffffff');
      cakeStand(s, SEG_LEN * 0.62, 2.75, '#5a2e1a', '#f0d8a0');
      flourSack(s, SEG_LEN * 0.88, 1.95);
      if (i % 2) flourSack(s, SEG_LEN * 0.95, 2.4);
      s.cyl(0.35, 0.7, 0.5, 9, { color: '#c0c8ce', pos: [SEG_LEN * 0.42, 1.2, 2.7] }); // cul-de-poule
      s.ball(0.5, { color: '#ffffff', pos: [SEG_LEN * 0.42, 1.38, 2.7], scale: [1, 0.5, 1] });
    },
  },
  {
    // La Passe : inox, lampes chauffantes, piles d'assiettes, tickets.
    floor: ['#9aa2a8', '#c0c8ce', '#5a6068'], wall: ['#c8ced4', '#b8c0c6', '#7d858c'], wallTile: 8, bg: '#101418',
    props: (s, i) => {
      heatLamp(s, SEG_LEN * 0.3);
      heatLamp(s, SEG_LEN * 0.7);
      plates(s, SEG_LEN * 0.15, 2.7);
      plates(s, SEG_LEN * 0.55, 2.75);
      s.box(SEG_LEN * 0.8, 0.04, 0.04, { color: '#7d858c', pos: [SEG_LEN * 0.5, 2.6, 3.35], shade: 0 }); // rail à tickets
      for (let k = 0; k < 4; k++) s.box(0.22, 0.32, 0.01, { color: '#fffaf0', pos: [SEG_LEN * (0.2 + k * 0.18) + (i % 3) * 0.1, 2.42, 3.34], rot: [0, 0, (k % 2 ? 0.05 : -0.04)], shade: 0 });
    },
  },
];
