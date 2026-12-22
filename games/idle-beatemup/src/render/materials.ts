// Matériaux et textures procédurales lissées (trilinéaire + mipmaps).

import type { Scene } from '@babylonjs/core/scene';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3 } from '@babylonjs/core/Maths/math.color';

const cache = new Map<string, StandardMaterial>();

/** Matériau uni mat (sans reflet), mis en cache par couleur. */
export function flat(scene: Scene, hex: string): StandardMaterial {
  const key = `flat:${hex}`;
  let m = cache.get(key);
  if (!m) {
    m = new StandardMaterial(key, scene);
    m.diffuseColor = Color3.FromHexString(hex);
    m.specularColor = Color3.Black();
    cache.set(key, m);
  }
  return m;
}

/** Matériau métallique simple : un reflet dur, comme les vieux moteurs. */
export function metal(scene: Scene, hex: string): StandardMaterial {
  const key = `metal:${hex}`;
  let m = cache.get(key);
  if (!m) {
    m = new StandardMaterial(key, scene);
    m.diffuseColor = Color3.FromHexString(hex);
    m.specularColor = new Color3(0.9, 0.9, 0.85);
    m.specularPower = 24;
    cache.set(key, m);
  }
  return m;
}

type RGB = [number, number, number];

function hexRgb(hex: string): RGB {
  const c = Color3.FromHexString(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

/** Petit bruit déterministe pour salir un peu les textures. */
function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Bruit de valeur lissé, périodique sur `n` cellules (raccord sans couture). */
function smoothNoise(x: number, y: number, n: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const s = (t: number) => t * t * (3 - 2 * t);
  const fx = s(x - xi);
  const fy = s(y - yi);
  const h = (i: number, j: number) => hash((xi + i) % n, (yi + j) % n);
  return (h(0, 0) * (1 - fx) + h(1, 0) * fx) * (1 - fy) + (h(0, 1) * (1 - fx) + h(1, 1) * fx) * fy;
}

/**
 * Texture de carrelage : `size` et `tile` en unités logiques (rendues 6 fois plus
 * fines). `a` et `b` alternent en damier (même couleur = carrelage uni). Joints
 * adoucis, léger biseau et grain doux.
 */
export function tileTexture(scene: Scene, size: number, tile: number, a: string, b: string, grout: string, noise = 0.08): Texture {
  const K = 6;
  const px = size * K;
  const tp = tile * K;
  const data = new Uint8Array(px * px * 4);
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  const cg = hexRgb(grout);
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  for (let y = 0; y < px; y++) {
    for (let x = 0; x < px; x++) {
      const base = (Math.floor(x / tp) + Math.floor(y / tp)) % 2 === 0 ? ca : cb;
      const lx = (x % tp) + 0.5;
      const ly = (y % tp) + 0.5;
      const edge = Math.min(lx, tp - lx, ly, tp - ly);
      const g = clamp(2 - edge); // joint : ~3 px, bord adouci
      const bevel = 1 + clamp(1 - (edge - 2) / 4) * (lx + ly < tp ? 0.07 : -0.07);
      const n = (1 - noise * 0.8 + smoothNoise(x / K, y / K, size) * noise * 1.6) * bevel;
      const i = (y * px + x) * 4;
      for (let k = 0; k < 3; k++) data[i + k] = Math.min(255, base[k] * n * (1 - g) + cg[k] * g);
      data[i + 3] = 255;
    }
  }
  const tex = RawTexture.CreateRGBATexture(data, px, px, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 4;
  return tex;
}

export function texturedMat(scene: Scene, name: string, tex: Texture, uScale: number, vScale: number): StandardMaterial {
  const m = new StandardMaterial(name, scene);
  tex.uScale = uScale;
  tex.vScale = vScale;
  m.diffuseTexture = tex;
  m.specularColor = Color3.Black();
  return m;
}
