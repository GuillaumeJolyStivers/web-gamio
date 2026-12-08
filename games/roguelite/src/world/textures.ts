import * as THREE from 'three';
import { Rng } from '../core/rng';

// Textures procédurales dessinées sur canvas (aucun fichier externe).

function canvas(size: number) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return { c, g: c.getContext('2d')! };
}

function toTexture(c: HTMLCanvasElement, repeat = 1): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function noise(g: CanvasRenderingContext2D, size: number, rng: Rng, amount: number) {
  const img = g.getImageData(0, 0, size, size);
  for (let k = 0; k < img.data.length; k += 4) {
    const n = (rng.next() - 0.5) * amount;
    img.data[k] += n;
    img.data[k + 1] += n;
    img.data[k + 2] += n;
  }
  g.putImageData(img, 0, 0);
}

export function floorTexture(style: string, base: string, line: string, seed: number) {
  const size = 256;
  const { c, g } = canvas(size);
  const rng = new Rng(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  if (style === 'station') {
    // dalles métalliques + grille
    g.strokeStyle = line;
    g.lineWidth = 4;
    g.strokeRect(2, 2, size - 4, size - 4);
    g.lineWidth = 1;
    for (let k = 24; k < size; k += 16) {
      g.globalAlpha = 0.35;
      g.beginPath();
      g.moveTo(k, 24);
      g.lineTo(k, size - 24);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.fillStyle = line;
    for (const [x, y] of [[12, 12], [size - 12, 12], [12, size - 12], [size - 12, size - 12]]) {
      g.beginPath();
      g.arc(x, y, 4, 0, Math.PI * 2);
      g.fill();
    }
  } else if (style === 'colonie') {
    // béton fissuré et sable
    g.strokeStyle = line;
    g.lineWidth = 3;
    g.strokeRect(0, 0, size, size);
    for (let k = 0; k < 6; k++) {
      g.globalAlpha = 0.5;
      g.beginPath();
      let x = rng.range(0, size);
      let y = rng.range(0, size);
      g.moveTo(x, y);
      for (let s = 0; s < 6; s++) {
        x += rng.range(-30, 30);
        y += rng.range(-30, 30);
        g.lineTo(x, y);
      }
      g.lineWidth = 1;
      g.stroke();
    }
    g.globalAlpha = 0.18;
    g.fillStyle = '#8a5a3a';
    for (let k = 0; k < 40; k++) g.fillRect(rng.range(0, size), rng.range(0, size), rng.range(4, 30), rng.range(2, 8));
    g.globalAlpha = 1;
  } else {
    // chitine organique en cellules
    g.strokeStyle = line;
    g.lineWidth = 3;
    for (let k = 0; k < 18; k++) {
      g.globalAlpha = 0.7;
      g.beginPath();
      const x = rng.range(0, size);
      const y = rng.range(0, size);
      const r = rng.range(14, 40);
      for (let a = 0; a <= 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        const px = x + Math.cos(ang) * r;
        const py = y + Math.sin(ang) * r;
        if (a === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  noise(g, size, rng, 18);
  return toTexture(c);
}

export function wallTexture(style: string, base: string, line: string, accent: string, seed: number) {
  const size = 256;
  const { c, g } = canvas(size);
  const rng = new Rng(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  if (style === 'station') {
    g.strokeStyle = line;
    g.lineWidth = 3;
    g.strokeRect(6, 6, size - 12, size * 0.55);
    g.strokeRect(6, size * 0.62, size - 12, size * 0.34);
    g.fillStyle = line;
    g.fillRect(0, size * 0.57, size, 6);
    // panneau d'avertissement
    g.globalAlpha = 0.6;
    for (let k = 0; k < 8; k++) {
      g.fillStyle = k % 2 ? '#111' : accent;
      g.beginPath();
      g.moveTo(20 + k * 14, size - 22);
      g.lineTo(34 + k * 14, size - 22);
      g.lineTo(24 + k * 14, size - 10);
      g.lineTo(10 + k * 14, size - 10);
      g.fill();
    }
    g.globalAlpha = 1;
    g.fillStyle = '#0a0c12';
    for (let k = 0; k < 5; k++) g.fillRect(size - 60, 30 + k * 12, 40, 4);
  } else if (style === 'colonie') {
    // tôle ondulée et rouille
    for (let x = 0; x < size; x += 12) {
      g.fillStyle = x % 24 ? line : base;
      g.globalAlpha = 0.5;
      g.fillRect(x, 0, 6, size);
    }
    g.globalAlpha = 0.35;
    g.fillStyle = '#7a3a1a';
    for (let k = 0; k < 25; k++) {
      g.beginPath();
      g.arc(rng.range(0, size), rng.range(0, size), rng.range(4, 26), 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    g.fillStyle = '#151010';
    g.fillRect(0, size - 18, size, 18);
  } else {
    // paroi vivante veinée
    g.strokeStyle = line;
    for (let k = 0; k < 14; k++) {
      g.lineWidth = rng.range(2, 6);
      g.globalAlpha = 0.6;
      g.beginPath();
      let x = rng.range(0, size);
      let y = 0;
      g.moveTo(x, y);
      while (y < size) {
        x += rng.range(-20, 20);
        y += rng.range(10, 30);
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 0.25;
    g.fillStyle = accent;
    for (let k = 0; k < 10; k++) {
      g.beginPath();
      g.arc(rng.range(0, size), rng.range(0, size), rng.range(2, 6), 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  noise(g, size, rng, 22);
  return toTexture(c);
}

export function crateTexture(style: string, base: string, accent: string) {
  const size = 128;
  const { c, g } = canvas(size);
  g.fillStyle = style === 'ruche' ? '#1d2b22' : base;
  g.fillRect(0, 0, size, size);
  g.strokeStyle = '#000';
  g.globalAlpha = 0.5;
  g.lineWidth = 8;
  g.strokeRect(4, 4, size - 8, size - 8);
  g.globalAlpha = 1;
  if (style !== 'ruche') {
    g.fillStyle = accent;
    g.globalAlpha = 0.8;
    g.fillRect(12, size / 2 - 6, size - 24, 12);
    g.globalAlpha = 1;
  } else {
    g.fillStyle = accent;
    g.globalAlpha = 0.5;
    g.beginPath();
    g.arc(size / 2, size / 2, 20, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
  }
  noise(g, size, new Rng(7), 16);
  return toTexture(c);
}

export function glowSprite(color = '#ffffff') {
  const size = 64;
  const { c, g } = canvas(size);
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, color);
  grd.addColorStop(0.3, color);
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function skyTexture(top: string, bottom: string, seed: number) {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, top);
  grd.addColorStop(0.55, bottom);
  grd.addColorStop(1, '#000');
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
  const rng = new Rng(seed);
  for (let k = 0; k < 500; k++) {
    g.globalAlpha = rng.range(0.2, 0.9);
    g.fillStyle = '#fff';
    const s = rng.chance(0.05) ? 2 : 1;
    g.fillRect(rng.range(0, w), rng.range(0, h * 0.45), s, s);
  }
  // planète géante
  g.globalAlpha = 0.85;
  const px = w * 0.7;
  const py = h * 0.22;
  const pg = g.createRadialGradient(px - 30, py - 30, 10, px, py, 110);
  pg.addColorStop(0, '#d98b5f');
  pg.addColorStop(0.7, '#6b2a1a');
  pg.addColorStop(1, 'rgba(40,10,5,0)');
  g.fillStyle = pg;
  g.beginPath();
  g.arc(px, py, 110, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}

/** Panneau de sas : bandes de danger en bas, rainures, hublot lumineux (masque d'émission en blanc). */
export function doorTexture(style: string, base: string) {
  const size = 256;
  const { c, g } = canvas(size);
  g.fillStyle = style === 'ruche' ? '#1a2620' : base;
  g.fillRect(0, 0, size, size);
  // rainures verticales
  g.fillStyle = 'rgba(0,0,0,0.35)';
  for (let x = 32; x < size; x += 64) g.fillRect(x - 2, 0, 4, size);
  // joint central
  g.fillStyle = '#05070a';
  g.fillRect(size / 2 - 3, 0, 6, size);
  // bandes de danger
  g.save();
  g.beginPath();
  g.rect(0, size - 54, size, 44);
  g.clip();
  g.fillStyle = '#d8a414';
  g.fillRect(0, size - 54, size, 44);
  g.fillStyle = '#111';
  for (let x = -60; x < size + 60; x += 36) {
    g.beginPath();
    g.moveTo(x, size - 10);
    g.lineTo(x + 18, size - 10);
    g.lineTo(x + 62, size - 54);
    g.lineTo(x + 44, size - 54);
    g.fill();
  }
  g.restore();
  // hublots
  g.fillStyle = '#0a0f16';
  g.fillRect(size * 0.2, 46, 40, 64);
  g.fillRect(size * 0.8 - 40, 46, 40, 64);
  g.strokeStyle = 'rgba(255,255,255,0.25)';
  g.lineWidth = 3;
  g.strokeRect(size * 0.2, 46, 40, 64);
  g.strokeRect(size * 0.8 - 40, 46, 40, 64);
  noise(g, size, new Rng(11), 18);
  return toTexture(c);
}

/** Revêtement de sol d'un thème de salle (une tuile = une case). Canal alpha pour les taches. */
export function overlayTexture(kind: string, accent: string) {
  const size = 128;
  const { c, g } = canvas(size);
  const rng = new Rng(kind.length * 97 + 13);
  if (kind === 'grate') {
    g.fillStyle = '#0c1018';
    g.fillRect(0, 0, size, size);
    g.fillStyle = '#2a3242';
    for (let y = 6; y < size; y += 12) for (let x = 6; x < size; x += 30) g.fillRect(x, y, 24, 6);
    g.strokeStyle = '#3a4458';
    g.lineWidth = 4;
    g.strokeRect(2, 2, size - 4, size - 4);
  } else if (kind === 'hazard') {
    g.fillStyle = '#20242c';
    g.fillRect(0, 0, size, size);
    g.strokeStyle = '#11141a';
    g.lineWidth = 3;
    g.strokeRect(1, 1, size - 2, size - 2);
    g.save();
    g.beginPath();
    g.rect(0, 0, size, 18);
    g.clip();
    g.fillStyle = '#d8a414';
    g.fillRect(0, 0, size, 18);
    g.fillStyle = '#111';
    for (let x = -20; x < size + 20; x += 24) {
      g.beginPath();
      g.moveTo(x, 18);
      g.lineTo(x + 12, 18);
      g.lineTo(x + 30, 0);
      g.lineTo(x + 18, 0);
      g.fill();
    }
    g.restore();
  } else if (kind === 'tiles') {
    g.fillStyle = '#8f9aa8';
    g.fillRect(0, 0, size, size);
    g.fillStyle = '#5c6572';
    for (let k = 0; k <= size; k += 32) {
      g.fillRect(k - 1, 0, 2, size);
      g.fillRect(0, k - 1, size, 2);
    }
    g.globalAlpha = 0.15;
    for (let k = 0; k < 6; k++) {
      g.fillStyle = rng.chance(0.5) ? '#ffffff' : '#3a4452';
      g.fillRect(Math.floor(rng.range(0, 4)) * 32, Math.floor(rng.range(0, 4)) * 32, 32, 32);
    }
    g.globalAlpha = 1;
  } else if (kind === 'carpet') {
    g.fillStyle = '#3a1820';
    g.fillRect(0, 0, size, size);
    g.strokeStyle = '#5a2a30';
    g.lineWidth = 3;
    for (let k = 8; k < size; k += 20) {
      g.beginPath();
      g.moveTo(0, k);
      g.lineTo(size, k);
      g.stroke();
    }
    g.fillStyle = accent;
    g.globalAlpha = 0.35;
    g.fillRect(0, size - 10, size, 3);
    g.globalAlpha = 1;
  } else if (kind === 'plates') {
    g.fillStyle = '#3a3f4a';
    g.fillRect(0, 0, size, size);
    g.strokeStyle = '#1c2028';
    g.lineWidth = 4;
    g.strokeRect(2, 2, size / 2 - 2, size - 4);
    g.strokeRect(size / 2, 2, size / 2 - 2, size / 2 - 2);
    g.strokeRect(size / 2, size / 2, size / 2 - 2, size / 2 - 2);
    g.fillStyle = '#6a7280';
    for (const [x, y] of [[10, 10], [size / 2 - 10, 10], [10, size - 10], [size / 2 - 10, size - 10], [size - 10, 10], [size - 10, size - 10]]) {
      g.beginPath();
      g.arc(x, y, 3, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    // taches à canal alpha : mousse, acide, sable
    g.clearRect(0, 0, size, size);
    const col = kind === 'moss' ? '#2f5a2a' : kind === 'acid' ? accent : '#b8875a';
    for (let k = 0; k < 14; k++) {
      const x = rng.range(0, size);
      const y = rng.range(0, size);
      const r = rng.range(12, 34);
      for (const [ox, oy] of [[0, 0], [size, 0], [-size, 0], [0, size], [0, -size]]) {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        gr.addColorStop(0, col);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.globalAlpha = kind === 'acid' ? 0.7 : 0.6;
        g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
    g.globalAlpha = 1;
    return toTexture(c);
  }
  noise(g, size, rng, 14);
  return toTexture(c);
}
