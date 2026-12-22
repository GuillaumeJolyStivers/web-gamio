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

// ---------------------------------------------------------------------------
// Façades d'immeubles « PS2 » : une tuile de 9 m x 36 m (10 étages) en 256 x 1024.
// Couleur (avec fenêtres éteintes et allumées) + carte émissive (fenêtres allumées).

export type FacadeStyle = 'office' | 'brick' | 'concrete';

export function facadeTextures(style: FacadeStyle, seed: number): { map: THREE.Texture; emissive: THREE.Texture } {
  const W = 256, H = 1024;
  const [c, g] = canvas(W, H);
  const [ec, eg] = canvas(W, H);
  const rnd = createRng(seed);
  eg.fillStyle = '#000';
  eg.fillRect(0, 0, W, H);

  const wall = { office: '#2a3039', brick: '#5b3128', concrete: '#6a655c' }[style];
  g.fillStyle = wall;
  g.fillRect(0, 0, W, H);
  // Grain et coulures (salissures verticales).
  for (let i = 0; i < 2600; i++) {
    const v = (rnd() - 0.5) * 30;
    g.fillStyle = `rgba(${128 + v},${128 + v},${128 + v},0.06)`;
    g.fillRect(rnd() * W, rnd() * H, 2, 2);
  }
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W;
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, 'rgba(0,0,0,0)');
    grd.addColorStop(1, 'rgba(0,0,0,0.18)');
    g.fillStyle = grd;
    g.fillRect(x, 0, 2 + rnd() * 5, H);
  }
  if (style === 'brick') {
    g.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 0; y < H; y += 6) {
      g.fillRect(0, y, W, 1);
      for (let x = (y / 6) % 2 ? 0 : 7; x < W; x += 14) g.fillRect(x, y, 1, 6);
    }
  }

  const floorH = H / 10;
  const bays = 3;
  const bayW = W / bays;
  for (let f = 0; f < 10; f++) {
    const y0 = f * floorH;
    // Bandeau d'étage.
    g.fillStyle = style === 'office' ? '#3b424d' : style === 'brick' ? '#7d756a' : '#857f73';
    g.fillRect(0, y0 + floorH - 8, W, 8);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(0, y0 + floorH, W, 2);
    for (let b = 0; b < bays; b++) {
      let wx: number, wy: number, ww: number, wh: number;
      if (style === 'office') { ww = bayW - 10; wh = floorH - 34; wx = b * bayW + 5; wy = y0 + 14; }
      else if (style === 'brick') { ww = 40; wh = 56; wx = b * bayW + (bayW - ww) / 2; wy = y0 + 22; }
      else { ww = 54; wh = 60; wx = b * bayW + (bayW - ww) / 2; wy = y0 + 18; }
      // Encadrement.
      g.fillStyle = style === 'brick' ? '#cfc8bb' : '#1a1d22';
      g.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
      const lit = rnd() < 0.32;
      if (lit) {
        const warm = rnd() < 0.75;
        const draw = (ctx: CanvasRenderingContext2D, k: number) => {
          const grd = ctx.createLinearGradient(0, wy, 0, wy + wh);
          grd.addColorStop(0, warm ? `rgba(255,214,150,${k})` : `rgba(200,230,255,${k})`);
          grd.addColorStop(1, warm ? `rgba(230,150,80,${k})` : `rgba(120,170,230,${k})`);
          ctx.fillStyle = grd;
          ctx.fillRect(wx, wy, ww, wh);
          // Stores ou rideaux.
          ctx.fillStyle = `rgba(40,25,15,${0.35 * k})`;
          if (rnd() < 0.5) for (let yy = wy + 3; yy < wy + wh; yy += 5) ctx.fillRect(wx, yy, ww, 1.5);
          else { ctx.fillRect(wx, wy, ww * 0.22, wh); ctx.fillRect(wx + ww * 0.78, wy, ww * 0.22, wh); }
        };
        // La pièce éclairée n'est que dans la couche lumineuse (nuit) ; de jour, on voit la vitre.
        draw(g, 0);
        draw(eg, 1);
      }
      {
        const grd = g.createLinearGradient(wx, wy, wx + ww, wy + wh);
        grd.addColorStop(0, '#1a2236');
        grd.addColorStop(0.5, '#0c111c');
        grd.addColorStop(1, '#141b2b');
        g.fillStyle = grd;
        g.fillRect(wx, wy, ww, wh);
        g.fillStyle = 'rgba(150,170,210,0.10)';
        g.beginPath();
        g.moveTo(wx, wy + wh * 0.6); g.lineTo(wx + ww * 0.5, wy); g.lineTo(wx + ww * 0.7, wy); g.lineTo(wx, wy + wh);
        g.fill();
      }
      // Meneaux.
      g.fillStyle = style === 'brick' ? '#cfc8bb' : '#1a1d22';
      g.fillRect(wx + ww / 2 - 1, wy, 2, wh);
      if (style === 'office') g.fillRect(wx, wy + wh * 0.3, ww, 2);
      // Appui de fenêtre et climatiseur occasionnel.
      if (style !== 'office') {
        g.fillStyle = 'rgba(210,205,195,0.8)';
        g.fillRect(wx - 5, wy + wh + 3, ww + 10, 4);
        if (rnd() < 0.18) {
          g.fillStyle = '#9da0a4';
          g.fillRect(wx + 6, wy + wh + 8, 24, 14);
          g.fillStyle = '#5d6064';
          for (let k = 0; k < 4; k++) g.fillRect(wx + 8 + k * 5, wy + wh + 10, 2, 10);
        }
      }
    }
  }
  // Coin réservé aux toits (UV 0.01, 0.995) : gris foncé, non lumineux.
  g.fillStyle = '#17181d';
  g.fillRect(0, 0, 8, 8);
  eg.fillStyle = '#000';
  eg.fillRect(0, 0, 8, 8);
  const map = toTexture(c, true);
  map.repeat.set(1, 1);
  const emissive = toTexture(ec, true);
  emissive.repeat.set(1, 1);
  return { map, emissive };
}

/** Béton des murets profilés : u = hauteur (0..1 m), v = longueur (4 m par tuile). */
export function jerseyTexture(): THREE.Texture {
  const [c, g] = canvas(128, 512);
  const rnd = createRng(9);
  g.fillStyle = '#8c8a85';
  g.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 2200; i++) {
    const v = 100 + rnd() * 70;
    g.fillStyle = `rgba(${v},${v},${v - 5},0.3)`;
    g.fillRect(rnd() * 128, rnd() * 512, 2, 2);
  }
  // Pied sali (u faible = bas du muret, à gauche du canvas).
  const grd = g.createLinearGradient(0, 0, 40, 0);
  grd.addColorStop(0, 'rgba(20,18,15,0.7)');
  grd.addColorStop(1, 'rgba(20,18,15,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 40, 512);
  // Bande de signalisation jaune et noire en haut du muret.
  g.save();
  g.beginPath();
  g.rect(86, 0, 14, 512);
  g.clip();
  g.fillStyle = '#e0ae18';
  g.fillRect(86, 0, 14, 512);
  g.fillStyle = '#121214';
  for (let y = -20; y < 540; y += 28) {
    g.beginPath();
    g.moveTo(86, y); g.lineTo(100, y + 14); g.lineTo(100, y + 28); g.lineTo(86, y + 14);
    g.fill();
  }
  g.restore();
  // Joint entre deux éléments.
  g.fillStyle = 'rgba(0,0,0,0.6)';
  g.fillRect(0, 0, 128, 3);
  const t = toTexture(c, true);
  t.repeat.set(1, 0.25);
  return t;
}

/** Feuillage pour arbres et haies en plans croisés (avec transparence). */
export function foliageTexture(seed: number, opaque = false): THREE.Texture {
  const [c, g] = canvas(256, 256);
  const rnd = createRng(seed);
  g.clearRect(0, 0, 256, 256);
  if (opaque) {
    // Haie : fond de feuillage sombre, sans tronc.
    g.fillStyle = '#1c3220';
    g.fillRect(0, 0, 256, 256);
  } else {
    g.fillStyle = '#3a2a1e';
    g.fillRect(122, 150, 12, 106);
  }
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2, r = rnd() * 80;
    const x = opaque ? rnd() * 256 : 128 + Math.cos(a) * r;
    const y = opaque ? rnd() * 256 : 100 + Math.sin(a) * r * 0.8;
    const s = 14 + rnd() * 18;
    const v = rnd();
    g.fillStyle = `rgb(${20 + v * 25},${55 + v * 50},${28 + v * 25})`;
    g.beginPath();
    g.arc(x, y, s, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Dégradé vertical pour les cônes de lumière (opaque en haut, nul au sol). */
export function beamTexture(): THREE.Texture {
  const [c, g] = canvas(4, 128);
  const grd = g.createLinearGradient(0, 0, 0, 128);
  grd.addColorStop(0, 'rgba(255,255,255,0.9)');
  grd.addColorStop(0.5, 'rgba(255,255,255,0.25)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 4, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Cône de signalisation : orange avec bandes réfléchissantes. */
export function coneTexture(): THREE.Texture {
  const [c, g] = canvas(64, 128);
  g.fillStyle = '#ff5414';
  g.fillRect(0, 0, 64, 128);
  g.fillStyle = '#f2f2f2';
  g.fillRect(0, 30, 64, 16);
  g.fillRect(0, 62, 64, 12);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
