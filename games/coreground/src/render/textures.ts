// Textures générées en code (canvas 2D) : aucun fichier image à charger.

import * as THREE from 'three';
import { createRng } from '../sim/dmath';

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function toTexture(c: HTMLCanvasElement, srgb: boolean, repeat = 1): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/** Bitume : grain fin + taches d'humidité. Renvoie couleur et rugosité. */
export function asphaltTextures(): { map: THREE.Texture; roughness: THREE.Texture } {
  const size = 512;
  const rnd = createRng(11);
  const [c, g] = canvas(size, size);
  const [rc, rg] = canvas(size, size);
  g.fillStyle = '#2a2b30';
  g.fillRect(0, 0, size, size);
  rg.fillStyle = '#9a9a9a';
  rg.fillRect(0, 0, size, size);
  // Flaques : zones plus sombres et plus lisses (reflets).
  for (let i = 0; i < 14; i++) {
    const x = rnd() * size, y = rnd() * size, r = 30 + rnd() * 90;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(10,10,16,0.55)');
    grd.addColorStop(1, 'rgba(10,10,16,0)');
    g.fillStyle = grd;
    g.fillRect(x - r, y - r, r * 2, r * 2);
    const rgd = rg.createRadialGradient(x, y, 0, x, y, r);
    rgd.addColorStop(0, 'rgba(20,20,20,0.9)');
    rgd.addColorStop(1, 'rgba(20,20,20,0)');
    rg.fillStyle = rgd;
    rg.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Grain.
  const img = g.getImageData(0, 0, size, size);
  const rimg = rg.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rnd() - 0.5) * 34;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n + 2;
    const rn = (rnd() - 0.5) * 40;
    rimg.data[i] += rn;
    rimg.data[i + 1] += rn;
    rimg.data[i + 2] += rn;
  }
  g.putImageData(img, 0, 0);
  rg.putImageData(rimg, 0, 0);
  return { map: toTexture(c, true, 24), roughness: toTexture(rc, false, 24) };
}

/** Béton des murets : bandes jaunes et noires en haut. */
export function barrierTexture(): THREE.Texture {
  const [c, g] = canvas(256, 64);
  g.fillStyle = '#8d8c88';
  g.fillRect(0, 0, 256, 64);
  const rnd = createRng(5);
  for (let i = 0; i < 900; i++) {
    const v = 110 + rnd() * 60;
    g.fillStyle = `rgba(${v},${v},${v - 6},0.35)`;
    g.fillRect(rnd() * 256, rnd() * 64, 2, 2);
  }
  for (let x = -32; x < 256; x += 32) {
    g.fillStyle = '#e8b51a';
    g.beginPath();
    g.moveTo(x, 0); g.lineTo(x + 16, 0); g.lineTo(x + 32, 14); g.lineTo(x + 16, 14);
    g.fill();
  }
  g.fillStyle = '#16161a';
  g.fillRect(0, 14, 256, 3);
  return toTexture(c, true);
}

/** Façades : fenêtres allumées au hasard (texture émissive). */
export function windowsTexture(seed: number): THREE.Texture {
  const [c, g] = canvas(128, 256);
  g.fillStyle = '#000';
  g.fillRect(0, 0, 128, 256);
  const rnd = createRng(seed);
  const tints = ['#ffd38a', '#ffe9c4', '#9fd8ff', '#ff9ccf', '#c8f0ff'];
  for (let y = 6; y < 256; y += 16) {
    for (let x = 6; x < 128; x += 14) {
      if (rnd() < 0.36) {
        g.fillStyle = tints[(rnd() * tints.length) | 0];
        g.globalAlpha = 0.45 + rnd() * 0.55;
        g.fillRect(x, y, 8, 9);
      }
    }
  }
  g.globalAlpha = 1;
  const t = toTexture(c, true);
  t.repeat.set(1, 1);
  return t;
}

/** Enseigne au néon : texte lumineux sur fond transparent. */
export function neonSignTexture(text: string, color: string): THREE.Texture {
  const [c, g] = canvas(512, 128);
  g.clearRect(0, 0, 512, 128);
  g.font = 'italic 900 78px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = color;
  g.shadowBlur = 22;
  g.strokeStyle = color;
  g.lineWidth = 6;
  g.strokeText(text, 256, 66);
  g.shadowBlur = 8;
  g.fillStyle = '#ffffff';
  g.fillText(text, 256, 66);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Halo radial (flaque de lumière d'un lampadaire, lueur de phare). */
export function glowTexture(): THREE.Texture {
  const [c, g] = canvas(128, 128);
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
