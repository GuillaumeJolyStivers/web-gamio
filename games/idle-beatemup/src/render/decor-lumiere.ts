// Lumière PEINTE du décor, commune aux huit thèmes. Rien n'est calculé par pixel : tout
// est cuit dans les couleurs par sommet (les reflets aussi, la caméra ne tourne pas).
// - clé chaude venant de la droite, contre-jour froid à gauche, ambiance du thème ;
// - occlusion près du sol ; arrière-plan moins contrasté et moins saturé que la mêlée ;
// - ombres de contact, halos au sol et dégradé de profondeur : un seul voile
//   transparent par segment.

import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { lisse, melange, rgb, type RGB } from './hero-forme';
import { vertexColorMaterial, type Shape } from './lowpoly';

export interface Ambiance {
  /** Couleur vers laquelle fond l'arrière-plan. */
  brume: string;
  /** Perte de saturation et fondu de l'arrière-plan (0 à 1). */
  desat: number;
  fondu: number;
  /** Teinte générale multipliée sur les surfaces éclairées. */
  ton: string;
  /** Force du dégradé clair-obscur en haut du mur (0 à 1). */
  haut: number;
  /** Éclairement du sol (1 = neutre). */
  sol: number;
}

export const AMBIANCE: Ambiance = { brume: '#6a5040', desat: 0.18, fondu: 0.1, ton: '#ffffff', haut: 0.4, sol: 0.86 };

/** Peint la lumière dans les couleurs d'un `Shape` (géométrie fixe ou mobile à `at`). */
export function eclairer(
  s: Shape,
  lumiere: (nx: number, ny: number, nz: number) => [number, number, number],
  a: Ambiance,
  at: [number, number, number] = [0, 0, 0],
): Shape {
  const brume = rgb(a.brume);
  const ton = rgb(a.ton);
  // Demi-vecteur entre la clé (haut, droite, salle) et la caméra.
  const h = [0.34, 0.62, -0.71];
  return s.peindre((_x, y0, z0, nx, ny, nz, c) => {
    const y = y0 + at[1];
    const z = z0 + at[2];
    const lustre = 1 - c[3];
    const l = lumiere(nx, ny, nz);
    const fond = z > 1.7;
    for (let k = 0; k < 3; k++) {
      // Chaud sur les flancs droits, froid sur les flancs gauches.
      const cote = nx > 0 ? nx * [0.16, 0.08, -0.02][k] : -nx * [-0.14, -0.03, 0.1][k];
      c[k] *= (l[k] + cote) * ton[k];
    }
    if (lustre > 0.01) {
      const d = Math.max(0, nx * h[0] + ny * h[1] + nz * h[2]);
      const eclat = d ** (4 + 40 * lustre) * lustre * lustre * 0.75;
      const froid = Math.max(0, -nx) * lustre * 0.14;
      c[0] += eclat * 1.0 + froid * 0.5;
      c[1] += eclat * 0.92 + froid * 0.75;
      c[2] += eclat * 0.78 + froid;
    }
    // Occlusion au pied des meubles et des objets.
    const pied = 0.66 + 0.34 * lisse(0, 0.45, y);
    const ombreHaut = 1 - a.haut * lisse(3.2, 5.4, y);
    const gris = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15;
    const des = fond ? a.desat : 0;
    const fon = fond ? a.fondu : 0;
    for (let k = 0; k < 3; k++) {
      let v = (c[k] + (gris - c[k]) * des) * pied * ombreHaut;
      v += (brume[k] - v) * fon;
      // Hautes lumières comprimées : rien de cramé à côté de la veste blanche.
      c[k] = v > 0.76 ? 0.76 + (v - 0.76) * 0.4 : v;
    }
    c[3] = 1;
  });
}

// --- Voile au sol et au mur : ombres de contact, halos, profondeur -------------------

const materiaux = new WeakMap<Scene, StandardMaterial>();

function materiau(scene: Scene): StandardMaterial {
  let m = materiaux.get(scene);
  if (m) return m;
  m = vertexColorMaterial(scene, 'voile');
  m.disableLighting = true;
  m.emissiveColor = Color3.White();
  m.disableDepthWrite = true;
  m.transparencyMode = StandardMaterial.MATERIAL_ALPHABLEND;
  materiaux.set(scene, m);
  return m;
}

/** Juste au-dessus du sol, sous les taches de jus et les ombres des personnages. */
const SOL = 0.004;
type P4 = [number, number, number, number];

export class Voile {
  private pos: number[] = [];
  private col: number[] = [];
  private idx: number[] = [];

  private sommet(x: number, y: number, z: number, c: RGB, a: number): number {
    this.pos.push(x, y, z);
    this.col.push(c[0], c[1], c[2], a);
    return this.pos.length / 3 - 1;
  }

  private tri(a: number, b: number, c: number): void {
    // Orientation indifférente : le matériau voit la face tournée vers la caméra.
    this.idx.push(a, b, c, a, c, b);
  }

  /** Disque doux au sol (ombre : noir ; halo : couleur chaude). */
  disque(x: number, z: number, rx: number, rz: number, couleur: RGB, alpha: number): void {
    const n = 12;
    const c = this.sommet(x, SOL, z, couleur, alpha);
    let prec: P4 | null = null;
    let premier: P4 | null = null;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      const m = this.sommet(x + Math.cos(t) * rx * 0.66, SOL, z + Math.sin(t) * rz * 0.66, couleur, alpha * 0.7);
      const e = this.sommet(x + Math.cos(t) * rx, SOL, z + Math.sin(t) * rz, couleur, 0);
      const cur: P4 = [m, e, 0, 0];
      if (prec) this.secteur(c, prec, cur);
      else premier = cur;
      prec = cur;
    }
    this.secteur(c, prec!, premier!);
  }

  private secteur(c: number, a: P4, b: P4): void {
    this.tri(c, a[0], b[0]);
    this.tri(a[0], a[1], b[1]);
    this.tri(a[0], b[1], b[0]);
  }

  /** Bande de x0 à x1 entre deux lignes (y, z, alpha). */
  bande(x0: number, x1: number, couleur: RGB, lignes: [number, number, number][]): void {
    let prec: [number, number] | null = null;
    for (const [y, z, a] of lignes) {
      const cur: [number, number] = [this.sommet(x0, y, z, couleur, a), this.sommet(x1, y, z, couleur, a)];
      if (prec) {
        this.tri(prec[0], prec[1], cur[1]);
        this.tri(prec[0], cur[1], cur[0]);
      }
      prec = cur;
    }
  }

  /** Ce que reçoit tout segment : contact du comptoir, profondeur, haut du mur. */
  communs(longueur: number, brume: string, a: Ambiance): void {
    const noir: RGB = [0.05, 0.025, 0.03];
    // Profondeur : le carrelage perd son contraste en s'éloignant (anti-moiré).
    const b = melange(rgb(brume), rgb(a.brume), 0.35);
    this.bande(0, longueur, b, [[SOL, -1.6, 0], [SOL, 0.2, 0.12], [SOL, 2.25, 0.3]]);
    // Ombre de contact au pied des meubles du fond.
    this.bande(0, longueur, noir, [[SOL, 1.3, 0], [SOL, 1.85, 0.16], [SOL, 2.25, 0.55]]);
    // Haut du mur assombri : le regard reste en bas.
    this.bande(0, longueur, noir, [[3.1, 3.385, 0], [4.4, 3.385, a.haut * 0.5], [6, 3.385, a.haut]]);
  }

  mesh(nom: string, scene: Scene): Mesh {
    const vd = new VertexData();
    vd.positions = this.pos;
    vd.indices = this.idx;
    vd.colors = this.col;
    const m = new Mesh(nom, scene);
    vd.applyToMesh(m, false);
    m.material = materiau(scene);
    m.hasVertexAlpha = true;
    // Dessiné avant les autres transparents (ombres, vapeur).
    m.alphaIndex = 0;
    return m;
  }
}

/**
 * Ombres de contact automatiques sous ce qui est posé au sol devant le comptoir et au
 * premier plan (cagettes, sacs, tabourets) : relevées sur la géométrie du segment.
 */
export function empreintes(s: Shape, v: Voile): void {
  const cases = new Map<string, [number, number, number, number]>();
  s.peindre((x, y, z) => {
    if (y > 0.12 || z > 2.12) return;
    const k = `${Math.floor(x / 1.1)}:${z < -1 ? 0 : 1}`;
    const b = cases.get(k);
    if (!b) cases.set(k, [x, x, z, z]);
    else {
      b[0] = Math.min(b[0], x);
      b[1] = Math.max(b[1], x);
      b[2] = Math.min(b[2], z);
      b[3] = Math.max(b[3], z);
    }
  });
  for (const [x0, x1, z0, z1] of cases.values()) {
    v.disque((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 + 0.24, (z1 - z0) / 2 + 0.24, [0.05, 0.02, 0.02], 0.55);
  }
}
