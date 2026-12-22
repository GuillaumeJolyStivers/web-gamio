// Maquette provisoire de Gaspard (étape 1) : volumes simples pour valider l'échelle,
// la caméra et la lisibilité. Le vrai modèle low-poly arrive à l'étape 2.
// Le héros regarde vers +X ; les membres pivotent autour de l'axe Z.

import type { Scene } from '@babylonjs/core/scene';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import type { Material } from '@babylonjs/core/Materials/material';
import { flat, metal } from './materials';

const C = {
  jacket: '#f2efe8',
  apron: '#1c1b1d',
  pants: '#2e2f36',
  shoes: '#121212',
  skin: '#c98d68',
  bandana: '#c8321f',
  handle: '#1a1615',
  blade: '#cfd6db',
};

export class HeroBlockout {
  readonly root: TransformNode;
  private hips: TransformNode;
  private legL: TransformNode;
  private legR: TransformNode;
  private armL: TransformNode;
  private armR: TransformNode;
  private t = 0;

  constructor(private scene: Scene) {
    const s = scene;
    this.root = new TransformNode('hero', s);
    this.hips = this.node('hips', this.root, 0, 1.0, 0);

    this.legL = this.node('legL', this.hips, 0, 0, -0.16);
    this.legR = this.node('legR', this.hips, 0, 0, 0.16);
    for (const leg of [this.legL, this.legR]) {
      this.box('leg', leg, 0.24, 0.9, 0.22, 0, -0.45, 0, flat(s, C.pants));
      this.box('shoe', leg, 0.4, 0.14, 0.24, 0.07, -0.93, 0, flat(s, C.shoes));
    }

    const torso = this.node('torso', this.hips, 0, 0, 0);
    this.box('chest', torso, 0.42, 0.72, 0.62, 0, 0.42, 0, flat(s, C.jacket));
    this.box('apron', torso, 0.46, 0.6, 0.66, 0.01, -0.02, 0, flat(s, C.apron));
    this.box('towel', torso, 0.3, 0.1, 0.16, -0.02, 0.8, 0.24, flat(s, '#d9cfa8'));
    this.box('head', torso, 0.34, 0.36, 0.32, 0.02, 0.98, 0, flat(s, C.skin));
    this.box('bandana', torso, 0.37, 0.11, 0.35, 0.01, 1.13, 0, flat(s, C.bandana));
    this.box('knot', torso, 0.12, 0.1, 0.1, -0.22, 1.1, 0.06, flat(s, C.bandana));

    this.armL = this.node('armL', torso, 0, 0.72, -0.38);
    this.armR = this.node('armR', torso, 0, 0.72, 0.38);
    for (const arm of [this.armL, this.armR]) {
      this.box('sleeve', arm, 0.2, 0.36, 0.2, 0, -0.18, 0, flat(s, C.jacket));
      this.box('forearm', arm, 0.17, 0.34, 0.17, 0, -0.52, 0, flat(s, C.skin));
    }

    // Couteau XL tenu par la main droite, posé sur l'épaule au repos.
    const knife = this.node('knife', this.armR, 0, -0.68, 0);
    this.box('handle', knife, 0.09, 0.4, 0.09, 0, 0.05, 0, flat(s, C.handle));
    this.box('blade', knife, 0.24, 1.25, 0.035, 0.05, 0.88, 0.06, metal(s, C.blade));
    knife.rotation.z = -0.46; // lame vers l'arrière, au-dessus de l'épaule
  }

  private node(name: string, parent: TransformNode, x: number, y: number, z: number): TransformNode {
    const n = new TransformNode(name, this.scene);
    n.parent = parent;
    n.position.set(x, y, z);
    return n;
  }

  private box(name: string, parent: TransformNode, w: number, h: number, d: number, x: number, y: number, z: number, mat: Material): void {
    const b = CreateBox(name, { width: w, height: h, depth: d }, this.scene);
    b.parent = parent;
    b.position.set(x, y, z);
    b.material = mat;
  }

  /** walk : 0 = repos (couteau sur l'épaule, petits tapotements), 1 = marche. */
  update(dt: number, walk: number): void {
    this.t += dt;
    const t = this.t;
    const swing = Math.sin(t * 8) * 0.55 * walk;
    this.legL.rotation.z = swing;
    this.legR.rotation.z = -swing;
    this.armL.rotation.z = -swing * 0.8;
    this.hips.position.y = 1.0 + Math.abs(Math.sin(t * 8)) * 0.06 * walk + Math.sin(t * 2) * 0.012 * (1 - walk);

    // Bras droit relevé : le dos de la lame repose sur l'épaule ; tapotement au repos.
    const tap = (1 - walk) * Math.max(0, Math.sin(t * 3.2)) ** 6 * 0.22;
    this.armR.rotation.z = 1.1 + tap + Math.sin(t * 8) * 0.06 * walk;
  }
}
