// Matériaux et textures procédurales basse résolution (filtrage au plus proche),
// pour l'esthétique 3D low-poly des consoles du début des années 2000.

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

/**
 * Texture de carrelage : `size` px, carreaux de `tile` px, joints de 1 px.
 * `a` et `b` alternent en damier (même couleur = carrelage uni).
 */
export function tileTexture(scene: Scene, size: number, tile: number, a: string, b: string, grout: string, noise = 0.08): Texture {
  const data = new Uint8Array(size * size * 4);
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  const cg = hexRgb(grout);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tx = Math.floor(x / tile);
      const ty = Math.floor(y / tile);
      const isGrout = x % tile === 0 || y % tile === 0;
      const base = isGrout ? cg : (tx + ty) % 2 === 0 ? ca : cb;
      const n = 1 - noise + hash(x, y) * noise * 2;
      const i = (y * size + x) * 4;
      data[i] = Math.min(255, base[0] * n);
      data[i + 1] = Math.min(255, base[1] * n);
      data[i + 2] = Math.min(255, base[2] * n);
      data[i + 3] = 255;
    }
  }
  const tex = RawTexture.CreateRGBATexture(data, size, size, scene, false, false, Texture.NEAREST_SAMPLINGMODE);
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.WRAP_ADDRESSMODE;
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
