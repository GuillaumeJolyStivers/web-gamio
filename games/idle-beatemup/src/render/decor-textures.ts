// Textures de sol et de mur des décors : carrelage à joints doux, nuances d'un carreau
// à l'autre, usure, éclats et reflets discrets. Contraste contenu et mipmaps : pas de
// moiré au loin.

import type { Scene } from '@babylonjs/core/scene';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { bruit } from './decor-outils';

export interface OptsSol {
  /** Deux couleurs en damier (la même deux fois : uni) et le joint. */
  a: string;
  b: string;
  joint: string;
  /** Carreaux par côté de la texture. */
  n?: number;
  /** Rapproche les deux couleurs et le joint (0 à 0,6). */
  doux?: number;
  /** Usure et salissures (0 à 1). */
  usure?: number;
}

const PX = 512;

/** Carrelage sur une texture de 512 px (à répéter tous les 4 m pour des carreaux de 0,5 m). */
export function carrelage(scene: Scene, o: OptsSol): Texture {
  const rgb = (h: string) => Color3.FromHexString(h).asArray().map((v) => v * 255);
  const doux = o.doux ?? 0.14;
  const usure = o.usure ?? 0.6;
  const n = o.n ?? 8;
  const tp = PX / n;
  let a = rgb(o.a);
  let b = rgb(o.b);
  const moy = a.map((v, k) => (v + b[k]) / 2);
  a = a.map((v, k) => v + (moy[k] - v) * doux);
  b = b.map((v, k) => v + (moy[k] - v) * doux);
  const cj = rgb(o.joint).map((v, k) => v + (moy[k] - v) * doux * 1.6);
  const data = new Uint8Array(PX * PX * 4);
  // Bruits périodiques : la texture se raccorde.
  const per = (x: number, y: number, c: number) => {
    const u = x / PX;
    const v = y / PX;
    return (
      bruit(u * c, v * c) * (1 - u) * (1 - v) + bruit((u - 1) * c, v * c) * u * (1 - v) +
      bruit(u * c, (v - 1) * c) * (1 - u) * v + bruit((u - 1) * c, (v - 1) * c) * u * v
    );
  };
  for (let y = 0; y < PX; y++) {
    for (let x = 0; x < PX; x++) {
      const i = Math.floor(x / tp);
      const j = Math.floor(y / tp);
      const base = (i + j) % 2 === 0 ? a : b;
      const lx = x - i * tp + 0.5;
      const ly = y - j * tp + 0.5;
      const bord = Math.min(lx, tp - lx, ly, tp - ly);
      const g = Math.min(1, Math.max(0, 2.4 - bord));
      // Biseau : arête claire en haut à gauche, sombre en bas à droite.
      const bis = Math.max(0, 1 - (bord - 2) / 4) * (lx + ly < tp ? 0.08 : -0.08);
      // Nuance du carreau, nuage d'émail, grandes taches d'usure et grain.
      const nuance = bruit(i * 7.7 + 3, j * 5.3 + 11) - 0.5;
      const nuage = bruit(x / 21 + i * 13, y / 21 + j * 17) - 0.5;
      const tache = Math.max(0, per(x, y, 5) - 0.55) * usure;
      const grain = bruit(x / 1.7, y / 1.7) - 0.5;
      // Reflet d'émail en travers de chaque carreau.
      const reflet = Math.max(0, 1 - Math.abs((lx - ly) / tp - 0.16 + nuance * 0.3) * 6) * 0.045;
      const k = 1 + bis + nuance * 0.11 + nuage * 0.09 + grain * 0.07 + reflet - tache * 0.45;
      const p = (y * PX + x) * 4;
      for (let c = 0; c < 3; c++) data[p + c] = Math.min(255, base[c] * k * (1 - g) + cj[c] * (1 - tache * 0.6) * g);
      data[p + 3] = 255;
    }
  }
  const tex = RawTexture.CreateRGBATexture(data, PX, PX, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.WRAP_ADDRESSMODE;
  return tex;
}
