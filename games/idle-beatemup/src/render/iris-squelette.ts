// Iris est UN SEUL maillage pelliculé (plus un pour le verre) : chaque morceau est
// sculpté dans le repère de son os, ou, pour les étoffes et les cheveux, dans un
// repère commun avec des poids partagés entre plusieurs os. Résultat : 3 appels de
// dessin en tout (corps, verre, ombre), et un manteau qui plie vraiment.

import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { Material } from '@babylonjs/core/Materials/material';
import { Bone } from '@babylonjs/core/Bones/bone';
import { Skeleton } from '@babylonjs/core/Bones/skeleton';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Matrix, type Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Shape, type V3 } from './lowpoly';
import type { RGB } from './hero-forme';

export const OS = [
  'hips', 'torso', 'head', 'legL', 'legR', 'kneeL', 'kneeR', 'shL', 'shR', 'elL', 'elR', 'handL', 'handR',
  'gunL', 'gunR', 'manteauAL', 'manteauAR', 'manteauBL', 'manteauBR', 'foulard', 'meche1', 'meche2',
  'paupieres', 'bouche', 'boucheO', 'boucheAie', 'sourcils', 'carnet', 'crayon', 'flacon1', 'flacon2',
] as const;
export type Os = (typeof OS)[number];

const NUM: Record<Os, number> = Object.fromEntries(OS.map((n, i) => [n, i])) as Record<Os, number>;

/** Poids d'un sommet : au plus 4 os. */
export type Poids = [Os, number][];
type Lien = Os | ((p: V3) => Poids);

/**
 * Teintes vivantes : `sauce` (réservoirs, becs, flacons) = couleur de la sauce ×
 * luminance peinte ; `reflet` (tablier) = mélange violet → teinte du pH, peint en
 * [luminance, proportion].
 */
export type Vivant = 'sauce' | 'reflet';

interface Morceau {
  pos: number[];
  idx: number[];
  col: number[];
  nor: number[];
  lien: Lien;
  vivant: Vivant | null;
}

/**
 * Forme qui retient à quel os appartient chaque morceau sculpté. Elle ne reçoit que
 * des morceaux « bruts » (hero-forme.ts) : pas de boîtes ni de boules de `Shape`.
 */
export class Patron extends Shape {
  readonly morceaux: Morceau[] = [];
  lien: Lien = 'torso';
  vivant: Vivant | null = null;
  /** Mise à l'échelle puis décalage des morceaux suivants (mains, chaussures reprises). */
  echelle = 1;
  decale: V3 = [0, 0, 0];

  override brut(pos: number[], idx: number[], col: number[], nor: number[]): this {
    if (this.echelle !== 1 || this.decale.some((v) => v)) pos = pos.map((v, i) => v * this.echelle + this.decale[i % 3]);
    this.morceaux.push({ pos, idx, col, nor, lien: this.lien, vivant: this.vivant });
    return this;
  }

  /** Change d'os pour les morceaux suivants. */
  sur(lien: Lien, vivant: Vivant | null = null): this {
    this.lien = lien;
    this.vivant = vivant;
    return this;
  }

  get triangles(): number {
    return this.morceaux.reduce((n, m) => n + m.idx.length / 3, 0);
  }
}

/** Plage de sommets à repeindre quand la sauce change. */
interface Plage {
  debut: number;
  peint: number[];
  genre: Vivant;
}

export class Peau {
  readonly mesh: Mesh;
  private couleurs: Float32Array;
  private plages: Plage[] = [];

  constructor(name: string, scene: Scene, patron: Patron, material: Material, skeleton: Skeleton) {
    const n = patron.morceaux.reduce((s, m) => s + m.pos.length / 3, 0);
    const pos = new Float32Array(n * 3);
    const nor = new Float32Array(n * 3);
    const col = new Float32Array(n * 4);
    const os = new Float32Array(n * 4);
    const poids = new Float32Array(n * 4);
    const idx: number[] = [];
    let v = 0;
    for (const m of patron.morceaux) {
      const nb = m.pos.length / 3;
      pos.set(m.pos, v * 3);
      nor.set(m.nor, v * 3);
      col.set(m.col, v * 4);
      for (const i of m.idx) idx.push(v + i);
      for (let i = 0; i < nb; i++) {
        const k = (v + i) * 4;
        if (typeof m.lien === 'string') {
          os[k] = NUM[m.lien];
          poids[k] = 1;
        } else {
          const w = m.lien([m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]]);
          let total = 0;
          for (const [, x] of w) total += x;
          w.slice(0, 4).forEach(([nom, x], j) => {
            os[k + j] = NUM[nom];
            poids[k + j] = x / total;
          });
        }
      }
      if (m.vivant) this.plages.push({ debut: v, peint: m.col, genre: m.vivant });
      v += nb;
    }
    this.couleurs = col;
    this.mesh = new Mesh(name, scene);
    const vd = new VertexData();
    vd.positions = pos;
    vd.normals = nor;
    vd.indices = idx;
    vd.colors = col;
    vd.matricesIndices = os;
    vd.matricesWeights = poids;
    vd.applyToMesh(this.mesh, true);
    this.mesh.material = material;
    this.mesh.skeleton = skeleton;
    this.mesh.numBoneInfluencers = 4;
    // La boîte englobante reste celle du repos : on ne laisse pas la caméra l'écarter.
    this.mesh.alwaysSelectAsActiveMesh = true;
    this.mesh.isPickable = false;
  }

  /** Repeint les zones vivantes (sans rien allouer côté carte graphique). */
  teinter(sauce: RGB, reflet: RGB, tablier: RGB): void {
    if (!this.plages.length) return;
    const c = this.couleurs;
    for (const p of this.plages) {
      for (let i = 0; i < p.peint.length; i += 4) {
        const k = p.debut * 4 + i;
        const lum = p.peint[i];
        const t = p.genre === 'sauce' ? 0 : p.peint[i + 1];
        for (let j = 0; j < 3; j++) {
          const base = p.genre === 'sauce' ? sauce[j] : tablier[j] + (reflet[j] - tablier[j]) * t;
          c[k + j] = Math.min(1, base * lum);
        }
      }
    }
    this.mesh.updateVerticesData('color', c);
  }

  dispose(): void {
    this.mesh.skeleton = null;
    this.mesh.dispose();
  }
}

/** Os « à plat » : chacun recopie un nœud, moins le décalage de son repère de sculpture. */
export class Squelette {
  readonly skeleton: Skeleton;
  private bones: Bone[];
  private noeuds: (TransformNode | null)[] = OS.map(() => null);
  private decalages: (Vector3 | null)[] = OS.map(() => null);
  private inv = new Matrix();
  private tmp = new Matrix();
  private out = new Matrix();

  constructor(name: string, scene: Scene) {
    this.skeleton = new Skeleton(name, name, scene);
    this.bones = OS.map((n) => new Bone(n, this.skeleton, null, Matrix.Identity(), Matrix.Identity(), Matrix.Identity()));
    this.skeleton.useTextureToStoreBoneMatrices = true;
  }

  lier(os: Os, noeud: TransformNode, decalage?: Vector3): void {
    this.noeuds[NUM[os]] = noeud;
    this.decalages[NUM[os]] = decalage ?? null;
  }

  /** `racine` : le nœud dont les maillages sont les enfants. */
  maj(racine: TransformNode): void {
    racine.computeWorldMatrix(true).invertToRef(this.inv);
    for (let i = 0; i < OS.length; i++) {
      const n = this.noeuds[i];
      if (!n) continue;
      const w = n.computeWorldMatrix(true);
      const d = this.decalages[i];
      if (d) {
        Matrix.TranslationToRef(-d.x, -d.y, -d.z, this.tmp);
        this.tmp.multiplyToRef(w, this.out);
        this.out.multiplyToRef(this.inv, this.out);
      } else w.multiplyToRef(this.inv, this.out);
      this.bones[i].updateMatrix(this.out, false, false);
    }
  }

  dispose(): void {
    this.skeleton.dispose();
  }
}
