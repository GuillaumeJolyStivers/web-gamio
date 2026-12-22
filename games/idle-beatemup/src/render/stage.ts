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
import { flat, metal, texturedMat, tileTexture } from './materials';

export const SEG_LEN = 8; // longueur d'un segment de couloir (X)
const SEG_COUNT = 6;
export const FLOOR_Z_MIN = -2.6; // bord avant du sol jouable
export const FLOOR_Z_MAX = 1.6; // bord arrière (devant le plan de travail)

const BG = '#1d1410';

interface Mats {
  floor: StandardMaterial;
  wall: StandardMaterial;
  counter: StandardMaterial;
  steel: StandardMaterial;
  wood: StandardMaterial;
  shade: StandardMaterial;
  lampGlow: StandardMaterial;
}

export class Stage {
  readonly camera: FreeCamera;
  private segments: TransformNode[] = [];
  private mats: Mats;
  /** Point suivi par la caméra (lissé). */
  private camX = 0;

  constructor(private scene: Scene) {
    scene.clearColor = Color4.FromHexString(BG + 'ff');
    scene.ambientColor = new Color3(0.25, 0.2, 0.18);
    scene.fogMode = SceneClass.FOGMODE_LINEAR;
    scene.fogColor = Color3.FromHexString(BG);
    scene.fogStart = 16;
    scene.fogEnd = 34;

    this.camera = new FreeCamera('cam', new Vector3(0, 4.2, -10), scene);
    this.camera.fov = 0.62;
    this.camera.minZ = 0.3;
    this.camera.maxZ = 70;
    this.camera.inputs.clear(); // caméra pilotée par le jeu uniquement

    const hemi = new HemisphericLight('hemi', new Vector3(0.2, 1, -0.3), scene);
    hemi.diffuse = new Color3(1, 0.93, 0.82);
    hemi.groundColor = new Color3(0.32, 0.24, 0.22);
    hemi.intensity = 0.75;
    const sun = new DirectionalLight('key', new Vector3(0.4, -1, 0.55), scene);
    sun.diffuse = new Color3(1, 0.86, 0.68);
    sun.intensity = 0.65;

    this.mats = {
      floor: texturedMat(scene, 'floor', tileTexture(scene, 32, 8, '#e8dcc4', '#b5452f', '#5b4a3e', 0.07), SEG_LEN / 2, 15 / 2),
      wall: texturedMat(scene, 'wall', tileTexture(scene, 32, 8, '#f1efe6', '#e4e1d6', '#9b968a', 0.05), SEG_LEN / 2, 6),
      counter: metal(scene, '#7d858c'),
      steel: metal(scene, '#a9b0b6'),
      wood: flat(scene, '#7a5034'),
      shade: flat(scene, '#2a2522'),
      lampGlow: flat(scene, '#ffd98a'),
    };
    this.mats.lampGlow.emissiveColor = new Color3(1, 0.8, 0.45);

    for (let i = 0; i < SEG_COUNT; i++) this.segments.push(this.buildSegment(i));
  }

  private buildSegment(i: number): TransformNode {
    const s = this.scene;
    const m = this.mats;
    const root = new TransformNode(`seg${i}`, s);
    root.position.x = (i - 1) * SEG_LEN;

    const floor = CreateGround(`floor${i}`, { width: SEG_LEN, height: 15 }, s);
    floor.position.set(SEG_LEN / 2, 0, -5);
    floor.material = m.floor;
    floor.parent = root;

    const wall = CreateBox(`wall${i}`, { width: SEG_LEN, height: 6, depth: 0.4 }, s);
    wall.position.set(SEG_LEN / 2, 3, 3.6);
    wall.material = m.wall;
    wall.parent = root;

    // Plan de travail en inox le long du mur du fond.
    const cabinet = CreateBox(`cab${i}`, { width: SEG_LEN, height: 0.95, depth: 1.2 }, s);
    cabinet.position.set(SEG_LEN / 2, 0.475, 2.8);
    cabinet.material = m.counter;
    cabinet.parent = root;
    const top = CreateBox(`top${i}`, { width: SEG_LEN, height: 0.08, depth: 1.3 }, s);
    top.position.set(SEG_LEN / 2, 0.99, 2.78);
    top.material = m.steel;
    top.parent = root;

    // Étagère murale + quelques bocaux, pour la lecture de la profondeur.
    const shelf = CreateBox(`shelf${i}`, { width: SEG_LEN * 0.6, height: 0.08, depth: 0.45 }, s);
    shelf.position.set(SEG_LEN * 0.45, 2.3, 3.2);
    shelf.material = m.wood;
    shelf.parent = root;
    const jarColors = ['#c94f2c', '#e0b33a', '#6f9a3c', '#d9d2c0'];
    for (let j = 0; j < 4; j++) {
      const jar = CreateCylinder(`jar${i}_${j}`, { height: 0.42, diameter: 0.3, tessellation: 6 }, s);
      jar.position.set(SEG_LEN * 0.25 + j * 0.75, 2.55, 3.2);
      jar.material = flat(s, jarColors[(i + j) % jarColors.length]);
      jar.parent = root;
    }

    // Suspension au plafond (hors champ en haut) qui pend dans l'image.
    const cord = CreateBox(`cord${i}`, { width: 0.04, height: 2.2, depth: 0.04 }, s);
    cord.position.set(SEG_LEN / 2, 6.3, 0.8);
    cord.material = m.shade;
    cord.parent = root;
    const shade = CreateCylinder(`lamp${i}`, { height: 0.35, diameterTop: 0.25, diameterBottom: 0.9, tessellation: 8 }, s);
    shade.position.set(SEG_LEN / 2, 5.1, 0.8);
    shade.material = m.shade;
    shade.parent = root;
    const bulb = CreateCylinder(`bulb${i}`, { height: 0.05, diameter: 0.7, tessellation: 8 }, s);
    bulb.position.set(SEG_LEN / 2, 4.92, 0.8);
    bulb.material = m.lampGlow;
    bulb.parent = root;

    return root;
  }

  /** Suit la cible et recycle les segments de couloir passés derrière la caméra. */
  update(dt: number, targetX: number, snap = false): void {
    // Cadrage adapté au format : en portrait, on recule pour garder une largeur
    // de couloir lisible et on remonte le héros dans la moitié haute de l'écran
    // (le bas est réservé à l'interface).
    const aspect = this.scene.getEngine().getAspectRatio(this.camera);
    const portrait = aspect < 1;
    const halfW = Math.tan(this.camera.fov / 2) * aspect;
    const dist = Math.min(18, Math.max(10.5, (portrait ? 3.1 : 6.5) / halfW));
    const lead = portrait ? 0.6 : 2.2;
    const k = snap ? 1 : 1 - Math.exp(-dt * 3);
    this.camX += (targetX + lead - this.camX) * k;
    this.camera.position.set(this.camX, 1.2 + dist * 0.29, -dist);
    this.camera.setTarget(new Vector3(this.camX, portrait ? -1.6 : 1.2, 0));

    for (const seg of this.segments) {
      if (seg.position.x + SEG_LEN < this.camX - 14) seg.position.x += SEG_COUNT * SEG_LEN;
    }
  }
}
