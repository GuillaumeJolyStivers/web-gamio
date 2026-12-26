// Squelette et peau de Noé : un seul maillage pelliculé (corps, harnais et lames), sur
// le modèle d'Iris (iris-squelette.ts). Chaque morceau sculpté retient son os et, pour
// le pantalon, ses coordonnées de tissu (le pied-de-poule, voir noe-matiere.ts).

import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { Material } from '@babylonjs/core/Materials/material';
import { Bone } from '@babylonjs/core/Bones/bone';
import { Skeleton } from '@babylonjs/core/Bones/skeleton';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Matrix } from '@babylonjs/core/Maths/math.vector';
import { Shape, type V3 } from './lowpoly';

export const OS = [
  'hips', 'torso', 'head', 'legL', 'legR', 'kneeL', 'kneeR', 'footL', 'footR',
  'shL', 'shR', 'elL', 'elR', 'handL', 'handR', 'index',
  // Un os par couteau : chacun sort de son étui, vient en main et y retourne.
  'eminceur', 'office', 'bec', 'econome', 'canneleur', 'filet', 'pain', 'desosseur', 'huitres', 'fusil', 'ciseaux',
  'bouche', 'cri', 'paupieres', 'sourcils', 'brin', 'langue',
  // Le tablier : deux os calés sur les cuisses, mais dans le repère des hanches.
  'robeL', 'robeR',
] as const;
export type Os = (typeof OS)[number];

const NUM = Object.fromEntries(OS.map((n, i) => [n, i])) as Record<Os, number>;

/** Coordonnées de tissu (en unités du monde) d'un sommet. */
export type Motif = (p: V3) => [number, number];

interface Morceau {
  pos: number[];
  idx: number[];
  col: number[];
  nor: number[];
  os: Os;
  motif: Motif | null;
  /** Pour une étoffe tendue entre plusieurs os : jusqu'à quatre influences par sommet. */
  poids: Poids | null;
}
export type Poids = (p: V3) => [Os, number][];

/** Forme qui retient l'os de chaque morceau ; elle ne reçoit que des morceaux « bruts ». */
export class Patron extends Shape {
  readonly morceaux: Morceau[] = [];
  os: Os = 'torso';
  motif: Motif | null = null;
  poids: Poids | null = null;
  /** Mise à l'échelle puis décalage des morceaux suivants (mains reprises). */
  echelle = 1;
  decale: V3 = [0, 0, 0];

  /** `bas` : qualité basse (moins de facettes, détails retirés). */
  constructor(readonly bas = false) {
    super();
  }

  /** Nombre de segments selon la qualité. */
  n(v: number, min = 3): number {
    return Math.max(min, Math.round(v * (this.bas ? 0.58 : 0.84)));
  }

  override brut(pos: number[], idx: number[], col: number[], nor: number[]): this {
    if (this.echelle !== 1 || this.decale.some((v) => v)) pos = pos.map((v, i) => v * this.echelle + this.decale[i % 3]);
    this.morceaux.push({ pos, idx, col, nor, os: this.os, motif: this.motif, poids: this.poids });
    return this;
  }

  /** Change d'os pour les morceaux suivants. */
  sur(os: Os, motif: Motif | null = null): this {
    this.os = os;
    this.motif = motif;
    this.poids = null;
    return this;
  }

  get triangles(): number {
    return this.morceaux.reduce((n, m) => n + m.idx.length / 3, 0);
  }
}

export function peau(name: string, scene: Scene, patron: Patron, material: Material, skeleton: Skeleton): Mesh {
  const n = patron.morceaux.reduce((s, m) => s + m.pos.length / 3, 0);
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const col = new Float32Array(n * 4);
  const os = new Float32Array(n * 4);
  const poids = new Float32Array(n * 4);
  const motif = new Float32Array(n * 3);
  const idx: number[] = [];
  let v = 0;
  for (const m of patron.morceaux) {
    const nb = m.pos.length / 3;
    pos.set(m.pos, v * 3);
    nor.set(m.nor, v * 3);
    col.set(m.col, v * 4);
    for (const i of m.idx) idx.push(v + i);
    for (let i = 0; i < nb; i++) {
      if (m.poids) {
        m.poids([m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]]).forEach(([nom, w], k) => {
          os[(v + i) * 4 + k] = NUM[nom];
          poids[(v + i) * 4 + k] = w;
        });
      } else {
        os[(v + i) * 4] = NUM[m.os];
        poids[(v + i) * 4] = 1;
      }
      if (m.motif) {
        const [a, b] = m.motif([m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]]);
        motif.set([a, b, 1], (v + i) * 3);
      }
    }
    v += nb;
  }
  const mesh = new Mesh(name, scene);
  const vd = new VertexData();
  vd.positions = pos;
  vd.normals = nor;
  vd.indices = idx;
  vd.colors = col;
  vd.matricesIndices = os;
  vd.matricesWeights = poids;
  vd.applyToMesh(mesh, false);
  mesh.setVerticesData('motif', motif, false, 3);
  mesh.material = material;
  mesh.skeleton = skeleton;
  mesh.numBoneInfluencers = 4;
  mesh.hasVertexAlpha = true;
  // La boîte englobante reste celle du repos : on ne laisse pas la caméra l'écarter.
  mesh.alwaysSelectAsActiveMesh = true;
  mesh.isPickable = false;
  return mesh;
}

/** Os « à plat » : chacun recopie un nœud (les morceaux sont sculptés dans son repère). */
export class Squelette {
  readonly skeleton: Skeleton;
  private bones: Bone[];
  private noeuds: (TransformNode | null)[] = OS.map(() => null);
  private inv = new Matrix();
  private out = new Matrix();

  constructor(name: string, scene: Scene) {
    this.skeleton = new Skeleton(name, name, scene);
    this.bones = OS.map((n) => new Bone(n, this.skeleton, null, Matrix.Identity(), Matrix.Identity(), Matrix.Identity()));
    this.skeleton.useTextureToStoreBoneMatrices = true;
  }

  lier(os: Os, noeud: TransformNode): void {
    this.noeuds[NUM[os]] = noeud;
  }

  /** `racine` : le nœud dont le maillage est l'enfant. */
  maj(racine: TransformNode): void {
    racine.computeWorldMatrix(true).invertToRef(this.inv);
    for (let i = 0; i < OS.length; i++) {
      const n = this.noeuds[i];
      if (!n) continue;
      n.computeWorldMatrix(true).multiplyToRef(this.inv, this.out);
      this.bones[i].updateMatrix(this.out, false, true);
    }
  }

  dispose(): void {
    this.skeleton.dispose();
  }
}
