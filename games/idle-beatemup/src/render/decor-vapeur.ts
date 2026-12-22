// Vapeur des décors : des volutes translucides. Un ruban vertical qui s'élargit en
// montant, une texture de filets ondulants qui défile vers le haut, des bords fondus.
// Un seul ruban et un seul matériau, repris en instances : un appel de dessin pour toute
// la vapeur de l'écran, et rien à recalculer par image que le défilement.

import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { bruit } from './decor-outils';

const L = 64;
const H = 128;
const DEUX_PI = Math.PI * 2;
/** Vitesse de montée, en longueurs de texture par seconde. */
const VITESSE = 0.3;

/** Filets de vapeur, raccordés de haut en bas. */
function texture(scene: Scene): Texture {
  const data = new Uint8Array(L * H * 4);
  for (let y = 0; y < H; y++) {
    const v = y / H;
    // Bruit périodique en hauteur : lu sur un cercle.
    const cx = Math.cos(v * DEUX_PI);
    const cy = Math.sin(v * DEUX_PI);
    for (let x = 0; x < L; x++) {
      const u = x / (L - 1);
      const trouble = bruit(u * 5 + cx * 2.2 + 9, cy * 2.2 + 9) - 0.5;
      const filet = (phase: number, ampleur: number, tours: number, large: number) => {
        const centre = 0.5 + ampleur * Math.sin(v * DEUX_PI * tours + phase) + trouble * 0.22;
        return Math.exp(-(((u - centre) / large) ** 2));
      };
      const bouffees = 0.3 + 1.1 * bruit(cx * 1.7 + 3 + u * 2, cy * 1.7 + 5);
      const a = (filet(0, 0.2, 1, 0.13) * 0.85 + filet(2.4, 0.26, 2, 0.085) * 0.55 + filet(4.1, 0.1, 1, 0.24) * 0.35) * bouffees;
      const i = (y * L + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(255 * Math.min(1, a));
    }
  }
  const t = RawTexture.CreateRGBATexture(data, L, H, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  t.hasAlpha = true;
  t.wrapU = Texture.CLAMP_ADDRESSMODE;
  t.wrapV = Texture.WRAP_ADDRESSMODE;
  return t;
}

export class Vapeur {
  /** Ruban modèle, invisible : seules ses instances sont dessinées. */
  readonly ruban: Mesh;
  private filets: Texture;

  constructor(scene: Scene) {
    const m = new StandardMaterial('vapeur', scene);
    m.disableLighting = true;
    m.diffuseColor = Color3.White();
    m.specularColor = Color3.Black();
    m.emissiveColor = Color3.White();
    m.disableDepthWrite = true;
    m.backFaceCulling = false;
    this.filets = texture(scene);
    m.opacityTexture = this.filets;
    this.ruban = ruban(scene);
    this.ruban.material = m;
  }

  /** Fait monter les filets. */
  animer(t: number): void {
    this.filets.vOffset = -((t * VITESSE) % 1);
  }
}

/** Ruban de 1 m de haut : étroit à la source, large et effacé au sommet. */
function ruban(scene: Scene): Mesh {
  const lignes = 8;
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j < lignes; j++) {
    const v = j / (lignes - 1);
    const demi = 0.09 + 0.26 * v ** 0.8;
    const derive = 0.07 * Math.sin(v * 4.2) * v;
    // Naît vite, s'efface lentement ; blanc chaud.
    const a = Math.min(1, v * 5) * (1 - v) ** 1.1 * 0.72;
    for (const k of [-1, 0, 1]) {
      pos.push(derive + k * demi, v, 0);
      uv.push((k + 1) / 2, v);
      col.push(1, 0.945, 0.87, k ? a * 0.35 : a);
    }
    if (j) {
      for (let c = 0; c < 2; c++) {
        const p = (j - 1) * 3 + c;
        idx.push(p, p + 1, p + 4, p, p + 4, p + 3);
      }
    }
  }
  const vd = new VertexData();
  vd.positions = pos;
  vd.uvs = uv;
  vd.colors = col;
  vd.indices = idx;
  const mesh = new Mesh('volute', scene);
  vd.applyToMesh(mesh, false);
  mesh.hasVertexAlpha = true;
  mesh.isVisible = false;
  mesh.isPickable = false;
  return mesh;
}
