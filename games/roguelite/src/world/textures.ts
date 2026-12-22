import * as THREE from 'three';
import { Rng } from '../core/rng';
import { crispTexture } from '../core/retro';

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
  // gros pixels nets au grossissement (bords lissés), filtrage normal au loin
  return crispTexture(t);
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

/** Relief d'un rectangle : liseré clair en haut/à gauche, ombre en bas/à droite. */
function bevel(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, light = 'rgba(255,255,255,0.16)', dark = 'rgba(0,0,0,0.4)') {
  g.fillStyle = light;
  g.fillRect(x, y, w, 2);
  g.fillRect(x, y, 2, h);
  g.fillStyle = dark;
  g.fillRect(x, y + h - 2, w, 2);
  g.fillRect(x + w - 2, y, 2, h);
}

function bolt(g: CanvasRenderingContext2D, x: number, y: number) {
  g.fillStyle = 'rgba(0,0,0,0.5)';
  g.fillRect(x - 2, y - 1, 5, 5);
  g.fillStyle = 'rgba(255,255,255,0.28)';
  g.fillRect(x - 2, y - 2, 4, 4);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(x - 1, y - 1, 2, 2);
}

/** Petit bloc de « texte » au pochoir (traits pixelisés). */
function stencil(g: CanvasRenderingContext2D, x: number, y: number, rng: Rng, color: string, n = 5) {
  g.fillStyle = color;
  for (let k = 0; k < n; k++) {
    const w = 3 + Math.floor(rng.range(0, 3));
    g.fillRect(x, y, w, 2);
    g.fillRect(x, y + 4, Math.max(1, w - 1), 2);
    if (rng.chance(0.5)) g.fillRect(x, y, 2, 6);
    x += w + 2;
  }
}

function hazardBand(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
  g.fillStyle = '#111';
  for (let k = x - h; k < x + w + h; k += h * 2) {
    g.beginPath();
    g.moveTo(k, y + h);
    g.lineTo(k + h, y + h);
    g.lineTo(k + h * 2, y);
    g.lineTo(k + h, y);
    g.fill();
  }
  g.restore();
}

export function floorTexture(style: string, base: string, line: string, seed: number) {
  const size = 256;
  const { c, g } = canvas(size);
  const rng = new Rng(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  const h = size / 2;
  if (style === 'station') {
    // 4 dalles : tôle larmée, caillebotis, tôle lisse rivetée, trappe de service
    // tôle larmée
    for (let y = 6; y < h; y += 10)
      for (let x = ((y / 10) % 2) * 5 + 4; x < h; x += 10) {
        g.fillStyle = 'rgba(255,255,255,0.12)';
        g.fillRect(x, y, 4, 1);
        g.fillStyle = 'rgba(0,0,0,0.3)';
        g.fillRect(x + 1, y + 1, 4, 1);
      }
    // caillebotis
    g.fillStyle = 'rgba(0,0,0,0.55)';
    for (let y = 8; y < h - 4; y += 8) for (let x = h + 6; x < size - 6; x += 8) g.fillRect(x, y, 5, 5);
    g.fillStyle = line;
    g.globalAlpha = 0.4;
    for (let y = 8; y < h - 4; y += 8) g.fillRect(h + 6, y + 5, h - 12, 1);
    g.globalAlpha = 1;
    // tôle lisse
    for (const [x, y] of [[8, h + 8], [h - 10, h + 8], [8, size - 10], [h - 10, size - 10]]) bolt(g, x, y);
    stencil(g, 20, h + 40, rng, 'rgba(255,255,255,0.18)', 4);
    // trappe
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(h + 14, h + 14, h - 28, h - 28);
    bevel(g, h + 14, h + 14, h - 28, h - 28, 'rgba(0,0,0,0.35)', 'rgba(255,255,255,0.12)');
    hazardBand(g, h + 14, h + 14, h - 28, 6, 'rgba(200,160,30,0.7)');
    g.fillStyle = 'rgba(0,0,0,0.5)';
    g.fillRect(h + h / 2 - 10, h + h / 2 - 3, 20, 6);
    for (const [x, y] of [[0, 0], [h, 0], [0, h], [h, h]]) bevel(g, x, y, h, h);
    // usure au centre de passage
    const gr = g.createRadialGradient(h, h, 10, h, h, h);
    gr.addColorStop(0, 'rgba(255,255,255,0.06)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, size, size);
  } else if (style === 'cite') {
    // dallage bâtisseur : grandes dalles irrégulières, joints profonds, usure en creux, glyphes
    const slabs: [number, number, number, number][] = [[0, 0, 150, 96], [150, 0, 106, 96], [0, 96, 96, 160], [96, 96, 160, 88], [96, 184, 90, 72], [186, 184, 70, 72]];
    for (const [x, y, w, hh] of slabs) {
      g.fillStyle = `rgba(255,250,235,${rng.range(0.02, 0.1)})`;
      g.fillRect(x, y, w, hh);
      bevel(g, x, y, w, hh, 'rgba(255,250,235,0.12)', 'rgba(0,0,0,0.55)');
      // creux d'usure au centre de la dalle
      const gr = g.createRadialGradient(x + w / 2, y + hh / 2, 2, x + w / 2, y + hh / 2, Math.min(w, hh) / 2);
      gr.addColorStop(0, 'rgba(0,0,0,0.12)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(x, y, w, hh);
    }
    g.strokeStyle = 'rgba(240,217,160,0.28)';
    g.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      const x = rng.range(20, size - 40);
      const y = rng.range(20, size - 40);
      g.strokeRect(x, y, 14, 14);
      g.beginPath();
      g.moveTo(x + 7, y);
      g.lineTo(x + 7, y + 22);
      g.stroke();
    }
    g.strokeStyle = 'rgba(0,0,0,0.4)';
    g.lineWidth = 1;
    for (let k = 0; k < 5; k++) {
      g.beginPath();
      let x = rng.range(0, size);
      let y = rng.range(0, size);
      g.moveTo(x, y);
      for (let q = 0; q < 5; q++) {
        x += rng.range(-16, 16);
        y += rng.range(-16, 16);
        g.lineTo(x, y);
      }
      g.stroke();
    }
  } else if (style === 'puits') {
    // tissu d'os nervuré : côtes transversales, éclats de cristal noir, veines rose pâle
    for (let y = 0; y < size; y += 16) {
      const v = 0.5 + 0.5 * Math.sin(y * 0.4);
      g.fillStyle = `rgba(232,220,206,${0.05 + v * 0.07})`;
      g.fillRect(0, y, size, 9);
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(0, y + 9, size, 2);
    }
    for (let k = 0; k < 14; k++) {
      const x = rng.range(0, size);
      const y = rng.range(0, size);
      const r = rng.range(5, 14);
      g.fillStyle = 'rgba(8,4,14,0.75)';
      g.beginPath();
      g.moveTo(x, y - r);
      g.lineTo(x + r * 0.6, y);
      g.lineTo(x, y + r * 0.7);
      g.lineTo(x - r * 0.5, y + r * 0.1);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(184,160,255,0.35)';
      g.lineWidth = 1;
      g.stroke();
    }
    g.strokeStyle = 'rgba(255,168,208,0.28)';
    for (let k = 0; k < 6; k++) {
      g.lineWidth = rng.range(1, 2.5);
      g.beginPath();
      let x = rng.range(0, size);
      let y = rng.range(0, size);
      g.moveTo(x, y);
      for (let q = 0; q < 9; q++) {
        x += rng.range(-16, 16);
        y += rng.range(-16, 16);
        g.lineTo(x, y);
      }
      g.stroke();
    }
  } else if (style === 'colonie') {
    // dalles de béton coulé : joints, fissures, taches d'huile, sable
    for (const [x, y] of [[0, 0], [h, 0], [0, h], [h, h]]) {
      g.fillStyle = `rgba(255,255,255,${rng.range(0, 0.05)})`;
      g.fillRect(x, y, h, h);
      bevel(g, x, y, h, h, 'rgba(255,255,255,0.08)', 'rgba(0,0,0,0.45)');
    }
    g.strokeStyle = 'rgba(0,0,0,0.5)';
    g.lineWidth = 1;
    for (let k = 0; k < 7; k++) {
      g.beginPath();
      let x = rng.range(0, size);
      let y = rng.range(0, size);
      g.moveTo(x, y);
      for (let s = 0; s < 7; s++) {
        x += rng.range(-18, 18);
        y += rng.range(-18, 18);
        g.lineTo(Math.round(x), Math.round(y));
      }
      g.stroke();
    }
    for (let k = 0; k < 4; k++) {
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      const x = rng.range(20, size - 20);
      const y = rng.range(20, size - 20);
      const r = rng.range(8, 22);
      g.save();
      g.translate(x, y);
      g.scale(r, r * 0.7);
      gr.addColorStop(0, 'rgba(10,6,4,0.45)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
    g.fillStyle = 'rgba(160,100,60,0.22)';
    for (let k = 0; k < 60; k++) g.fillRect(rng.range(0, size), rng.range(0, size), rng.range(2, 14), rng.range(1, 3));
    hazardBand(g, 0, size - 10, size, 10, 'rgba(200,140,40,0.35)');
  } else {
    // plaques chitineuses en cellules, reflets humides
    for (let k = 0; k < 22; k++) {
      const x = rng.range(0, size);
      const y = rng.range(0, size);
      const r = rng.range(16, 38);
      for (const [ox, oy] of [[0, 0], [size, 0], [-size, 0], [0, size], [0, -size]]) {
        g.beginPath();
        for (let a = 0; a <= 6; a++) {
          const ang = (a / 6) * Math.PI * 2 + k;
          const px = x + ox + Math.cos(ang) * r;
          const py = y + oy + Math.sin(ang) * r;
          if (a === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.fillStyle = `rgba(255,255,255,${rng.range(0.02, 0.07)})`;
        g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.5)';
        g.lineWidth = 2;
        g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.12)';
        g.fillRect(x + ox - r * 0.3, y + oy - r * 0.4, r * 0.4, 2);
      }
    }
    g.fillStyle = line;
    g.globalAlpha = 0.35;
    for (let k = 0; k < 30; k++) g.fillRect(rng.range(0, size), rng.range(0, size), 2, 2);
    g.globalAlpha = 1;
  }
  noise(g, size, rng, 16);
  return toTexture(c);
}

export function wallTexture(style: string, base: string, line: string, accent: string, seed: number) {
  const size = 256;
  const { c, g } = canvas(size);
  const rng = new Rng(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  if (style === 'station') {
    // panneau haut à grille d'aération, bande technique à conduites, plinthe rayée
    const top = Math.floor(size * 0.52);
    g.fillStyle = 'rgba(255,255,255,0.04)';
    g.fillRect(6, 6, size - 12, top - 12);
    bevel(g, 6, 6, size - 12, top - 12);
    g.fillStyle = 'rgba(0,0,0,0.55)';
    for (let k = 0; k < 7; k++) g.fillRect(size - 74, 22 + k * 8, 52, 4);
    bevel(g, size - 78, 18, 60, 60, 'rgba(0,0,0,0.3)', 'rgba(255,255,255,0.12)');
    stencil(g, 22, 24, rng, 'rgba(255,255,255,0.22)', 5);
    stencil(g, 22, 34, rng, 'rgba(255,255,255,0.12)', 3);
    g.fillStyle = accent;
    g.globalAlpha = 0.85;
    g.fillRect(22, top - 30, 5, 5);
    g.globalAlpha = 0.4;
    g.fillRect(32, top - 30, 5, 5);
    g.globalAlpha = 1;
    for (const [x, y] of [[14, 14], [size - 16, 14], [14, top - 16], [size - 16, top - 16]]) bolt(g, x, y);
    // bande technique
    g.fillStyle = line;
    g.fillRect(0, top, size, 30);
    for (let k = 0; k < 3; k++) {
      const y = top + 6 + k * 8;
      g.fillStyle = 'rgba(0,0,0,0.45)';
      g.fillRect(0, y + 3, size, 2);
      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.fillRect(0, y, size, 2);
    }
    for (let x = 30; x < size; x += 70) {
      g.fillStyle = 'rgba(0,0,0,0.6)';
      g.fillRect(x, top + 2, 6, 26);
      g.fillStyle = 'rgba(255,255,255,0.2)';
      g.fillRect(x, top + 2, 6, 2);
    }
    // panneau bas + plinthe
    g.fillStyle = 'rgba(0,0,0,0.1)';
    g.fillRect(6, top + 36, size - 12, size - top - 66);
    bevel(g, 6, top + 36, size - 12, size - top - 66);
    for (let x = 20; x < size - 20; x += 46) {
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.fillRect(x, top + 50, 2, size - top - 94);
    }
    hazardBand(g, 0, size - 24, size, 12, 'rgba(210,170,30,0.65)');
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fillRect(0, size - 12, size, 12);
    // coulures de crasse
    for (let k = 0; k < 6; k++) {
      const x = rng.range(10, size - 10);
      const gr = g.createLinearGradient(0, top + 30, 0, top + 30 + rng.range(30, 80));
      gr.addColorStop(0, 'rgba(0,0,0,0.25)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(x, top + 30, rng.range(2, 6), 90);
    }
  } else if (style === 'colonie') {
    // tôle ondulée ombrée, soudures, coulures de rouille, soubassement en béton
    for (let x = 0; x < size; x += 16) {
      g.fillStyle = 'rgba(255,255,255,0.1)';
      g.fillRect(x, 0, 4, size);
      g.fillStyle = 'rgba(255,255,255,0.04)';
      g.fillRect(x + 4, 0, 4, size);
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect(x + 8, 0, 4, size);
      g.fillStyle = 'rgba(0,0,0,0.28)';
      g.fillRect(x + 12, 0, 4, size);
    }
    g.fillStyle = line;
    g.fillRect(0, 96, size, 4);
    g.fillStyle = 'rgba(0,0,0,0.4)';
    g.fillRect(0, 100, size, 2);
    for (let x = 8; x < size; x += 32) {
      bolt(g, x, 98);
      // rouille qui coule depuis le boulon
      const gr = g.createLinearGradient(0, 100, 0, 100 + rng.range(30, 90));
      gr.addColorStop(0, 'rgba(140,60,20,0.55)');
      gr.addColorStop(1, 'rgba(140,60,20,0)');
      g.fillStyle = gr;
      g.fillRect(x - 1, 100, rng.range(2, 5), 100);
    }
    for (let k = 0; k < 18; k++) {
      g.fillStyle = `rgba(120,50,20,${rng.range(0.15, 0.35)})`;
      g.fillRect(rng.range(0, size), rng.range(0, size - 50), rng.range(3, 14), rng.range(3, 10));
    }
    stencil(g, 30, 40, rng, 'rgba(230,220,200,0.35)', 4);
    g.fillStyle = 'rgba(230,220,200,0.3)';
    g.fillRect(30, 52, 60, 3);
    // soubassement
    g.fillStyle = '#2a2420';
    g.fillRect(0, size - 44, size, 44);
    bevel(g, 0, size - 44, size, 44, 'rgba(255,255,255,0.08)', 'rgba(0,0,0,0.5)');
    g.strokeStyle = 'rgba(0,0,0,0.5)';
    g.beginPath();
    g.moveTo(40, size - 44);
    g.lineTo(52, size - 26);
    g.lineTo(46, size - 8);
    g.stroke();
  } else if (style === 'cite') {
    // appareil bâtisseur : assises de grands blocs ivoire, frise de glyphes, soubassement sombre
    const rows = [0, 46, 92, 138, 184];
    rows.forEach((y, r) => {
      const hh = 46;
      let x = r % 2 ? -rng.range(20, 60) : 0;
      while (x < size) {
        const w = rng.range(70, 130);
        g.fillStyle = `rgba(255,250,235,${rng.range(0.0, 0.1)})`;
        g.fillRect(x, y, w, hh);
        bevel(g, x, y, w, hh, 'rgba(255,250,235,0.16)', 'rgba(0,0,0,0.5)');
        // éclats et usure des arêtes
        if (rng.chance(0.4)) {
          g.fillStyle = 'rgba(0,0,0,0.25)';
          g.fillRect(x + rng.range(4, w - 14), y + hh - 6, rng.range(4, 12), 4);
        }
        x += w;
      }
    });
    // frise : bande de glyphes gravés, filet d'or
    const fy = 116;
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(0, fy, size, 20);
    g.fillStyle = accent;
    g.globalAlpha = 0.55;
    g.fillRect(0, fy - 2, size, 2);
    g.fillRect(0, fy + 20, size, 2);
    g.globalAlpha = 0.5;
    for (let x = 6; x < size; x += 18) {
      const v = Math.floor(rng.range(0, 4));
      g.fillRect(x, fy + 4, 2, 12);
      if (v & 1) g.fillRect(x, fy + 4, 8, 2);
      if (v & 2) g.fillRect(x + 6, fy + 9, 2, 7);
      if (v === 3) g.fillRect(x, fy + 14, 8, 2);
    }
    g.globalAlpha = 1;
    // soubassement : grand bloc sombre
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.fillRect(0, 230, size, 26);
    bevel(g, 0, 230, size, 26, 'rgba(255,255,255,0.06)', 'rgba(0,0,0,0.5)');
    // veines de Dérive cristalline (blanche, ici)
    g.strokeStyle = 'rgba(230,242,255,0.5)';
    g.lineWidth = 1;
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      let x = rng.range(0, size);
      let y = size;
      g.moveTo(x, y);
      while (y > size * 0.45) {
        x += rng.range(-6, 6);
        y -= rng.range(4, 10);
        g.lineTo(x, y);
      }
      g.stroke();
    }
  } else if (style === 'puits') {
    // paroi de l'organe : nervures verticales, plaques de cristal noir, veines violettes et roses
    for (let x = 0; x < size; x += 8) {
      const v = Math.sin(x * 0.13 + rng.range(0, 0.6)) * 0.5 + 0.5;
      g.fillStyle = `rgba(230,214,255,${0.03 + v * 0.07})`;
      g.fillRect(x, 0, 4, size);
      g.fillStyle = `rgba(0,0,0,${0.12 + (1 - v) * 0.25})`;
      g.fillRect(x + 4, 0, 4, size);
    }
    for (let k = 0; k < 7; k++) {
      const x = rng.range(0, size);
      const y = rng.range(0, size);
      const w = rng.range(14, 34);
      const h = rng.range(20, 60);
      g.fillStyle = 'rgba(6,3,12,0.82)';
      g.beginPath();
      g.moveTo(x, y - h / 2);
      g.lineTo(x + w / 2, y - h / 6);
      g.lineTo(x + w / 3, y + h / 2);
      g.lineTo(x - w / 2, y + h / 3);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(184,160,255,0.45)';
      g.lineWidth = 1;
      g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.fillRect(x - w / 6, y - h / 3, 2, h / 3);
    }
    for (const [col, n, wmax] of [[accent, 6, 3], ['#ffa8d0', 4, 2]] as [string, number, number][]) {
      g.strokeStyle = col;
      g.globalAlpha = 0.45;
      for (let k = 0; k < n; k++) {
        g.lineWidth = rng.range(1, wmax);
        g.beginPath();
        let x = rng.range(0, size);
        let y = size;
        g.moveTo(x, y);
        while (y > 0) {
          x += rng.range(-10, 10);
          y -= rng.range(6, 16);
          g.lineTo(x, y);
        }
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  } else {
    // paroi vivante : fibres verticales ombrées, pores, veines lumineuses
    for (let x = 0; x < size; x += 6) {
      const v = Math.sin(x * 0.21 + rng.range(0, 1)) * 0.5 + 0.5;
      g.fillStyle = `rgba(255,255,255,${0.03 + v * 0.06})`;
      g.fillRect(x, 0, 3, size);
      g.fillStyle = `rgba(0,0,0,${0.1 + (1 - v) * 0.2})`;
      g.fillRect(x + 3, 0, 3, size);
    }
    g.strokeStyle = line;
    for (let k = 0; k < 12; k++) {
      g.lineWidth = rng.range(2, 5);
      g.globalAlpha = 0.5;
      g.beginPath();
      let x = rng.range(0, size);
      let y = 0;
      g.moveTo(x, y);
      while (y < size) {
        x += rng.range(-14, 14);
        y += rng.range(8, 22);
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    for (let k = 0; k < 16; k++) {
      const x = rng.range(10, size - 10);
      const y = rng.range(10, size - 10);
      const r = rng.range(3, 8);
      g.fillStyle = 'rgba(0,0,0,0.6)';
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.18)';
      g.lineWidth = 1;
      g.stroke();
    }
    g.globalAlpha = 0.35;
    g.strokeStyle = accent;
    g.lineWidth = 1;
    for (let k = 0; k < 5; k++) {
      g.beginPath();
      let x = rng.range(0, size);
      let y = size;
      g.moveTo(x, y);
      while (y > size * 0.3) {
        x += rng.range(-8, 8);
        y -= rng.range(6, 14);
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  noise(g, size, rng, 18);
  return toTexture(c);
}

export function crateTexture(style: string, base: string, accent: string) {
  const size = 128;
  const { c, g } = canvas(size);
  const rng = new Rng(7);
  g.fillStyle = style === 'ruche' ? '#1d2b22' : base;
  g.fillRect(0, 0, size, size);
  if (style !== 'ruche') {
    // caisse de fret : cadre renforcé, croisillon, pochoir, bande colorée
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(0, 0, size, 10);
    g.fillRect(0, size - 10, size, 10);
    g.fillRect(0, 0, 10, size);
    g.fillRect(size - 10, 0, 10, size);
    bevel(g, 0, 0, size, size, 'rgba(255,255,255,0.2)', 'rgba(0,0,0,0.5)');
    bevel(g, 10, 10, size - 20, size - 20, 'rgba(0,0,0,0.4)', 'rgba(255,255,255,0.12)');
    g.strokeStyle = 'rgba(0,0,0,0.3)';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(12, 12);
    g.lineTo(size - 12, size - 12);
    g.stroke();
    for (const [x, y] of [[5, 5], [size - 6, 5], [5, size - 6], [size - 6, size - 6]]) bolt(g, x, y);
    g.fillStyle = accent;
    g.globalAlpha = 0.85;
    g.fillRect(14, size / 2 - 7, size - 28, 14);
    g.globalAlpha = 1;
    stencil(g, 20, size / 2 - 3, rng, 'rgba(0,0,0,0.55)', 5);
    stencil(g, 18, 20, rng, 'rgba(255,255,255,0.3)', 3);
  } else {
    // cocon résineux
    g.fillStyle = accent;
    g.globalAlpha = 0.45;
    g.beginPath();
    g.arc(size / 2, size / 2, 22, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(0,0,0,0.5)';
    g.lineWidth = 2;
    for (let k = 0; k < 6; k++) {
      g.beginPath();
      g.arc(size / 2, size / 2, 26 + k * 8, k, k + 2.4);
      g.stroke();
    }
  }
  noise(g, size, rng, 16);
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

/** Paramètres de l'heure du jour pour le ciel (zones à ciel ouvert). */
export interface SkyDay {
  sunU: number;
  sunElev: number;
  sunColor: string;
  sunGlow: number;
  stars: number;
  horizon: string;
}

export function skyTexture(top: string, bottom: string, seed: number, style = '', day?: SkyDay) {
  if (style === 'cite') return caveSky(top, bottom, seed, day);
  if (style === 'puits') return shaftSky(seed);
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, top);
  grd.addColorStop(0.47, day ? day.horizon : bottom);
  grd.addColorStop(0.55, bottom);
  grd.addColorStop(1, '#000');
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
  const rng = new Rng(seed);
  const starA = day ? day.stars : 1;
  for (let k = 0; k < 500; k++) {
    g.globalAlpha = rng.range(0.2, 0.9) * starA;
    g.fillStyle = '#fff';
    const s = rng.chance(0.05) ? 2 : 1;
    g.fillRect(rng.range(0, w), rng.range(0, h * 0.45), s, s);
  }
  // soleil (halo large, disque) à la position de l'heure du jour
  if (day && day.sunGlow > 0) {
    const sx = day.sunU * w;
    const sy = (0.5 - day.sunElev / 180) * h;
    for (const ox of [-w, 0, w]) {
      const halo = g.createRadialGradient(sx + ox, sy, 4, sx + ox, sy, 150);
      halo.addColorStop(0, day.sunColor);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 0.55 * day.sunGlow;
      g.fillStyle = halo;
      g.fillRect(sx + ox - 150, sy - 150, 300, 300);
      g.globalAlpha = day.sunGlow;
      g.fillStyle = '#fff6e8';
      g.beginPath();
      g.arc(sx + ox, sy, 9, 0, Math.PI * 2);
      g.fill();
    }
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
  } else if (kind === 'paving') {
    // dallage bâtisseur : grandes dalles d'ivoire, joints sombres, filet d'or en bordure
    g.fillStyle = '#48443c';
    g.fillRect(0, 0, size, size);
    g.fillStyle = '#221e18';
    for (const [x, y, w, h] of [[0, 0, 80, 56], [80, 0, 48, 56], [0, 56, 48, 72], [48, 56, 80, 72]]) {
      g.fillRect(x, y, w, 2);
      g.fillRect(x, y, 2, h);
      g.fillStyle = rng.chance(0.5) ? 'rgba(255,250,235,0.12)' : 'rgba(40,30,20,0.12)';
      g.fillRect(x + 2, y + 2, w - 2, h - 2);
      g.fillStyle = '#221e18';
    }
    g.fillStyle = accent;
    g.globalAlpha = 0.45;
    g.fillRect(0, size - 6, size, 2);
    g.globalAlpha = 1;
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

/**
 * Voûte de la Cité : un plafond de roche, très haut, criblé de minerais qui luisent comme des
 * étoiles, avec un cristal géant enchâssé qui éclaire la ville comme un soleil (son éclat suit
 * l'heure du jour). Sous l'horizon : les étages de la ville verticale et la lueur des puits.
 */
function caveSky(top: string, bottom: string, seed: number, day?: SkyDay) {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const rng = new Rng(seed);
  const hz = h * 0.5;
  // roche de la voûte : dégradé vers l'horizon, strates et blocs
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, top);
  grd.addColorStop(0.45, day ? day.horizon : top);
  grd.addColorStop(0.62, bottom);
  grd.addColorStop(1, '#000');
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
  for (let k = 0; k < 260; k++) {
    const x = rng.range(0, w);
    const y = rng.range(0, hz * 0.95);
    const r = rng.range(8, 40) * (1 - y / hz * 0.4);
    g.globalAlpha = rng.range(0.08, 0.22);
    g.fillStyle = rng.chance(0.5) ? '#000000' : '#5a5a66';
    g.beginPath();
    g.ellipse(x, y, r * 1.8, r * 0.6, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 0.25;
  g.strokeStyle = '#000';
  for (let k = 0; k < 40; k++) {
    g.lineWidth = rng.range(1, 3);
    g.beginPath();
    let x = rng.range(0, w);
    let y = rng.range(0, hz * 0.9);
    g.moveTo(x, y);
    for (let q = 0; q < 6; q++) {
      x += rng.range(10, 40);
      y += rng.range(-6, 6);
      g.lineTo(x, y);
    }
    g.stroke();
  }
  // minerais luisants : les « étoiles » de la Cité (bleu glacier, blanc, quelques ors)
  const starA = day ? 0.35 + day.stars * 0.65 : 1;
  for (let k = 0; k < 700; k++) {
    const x = rng.range(0, w);
    const y = rng.range(0, hz * 0.92);
    const big = rng.chance(0.06);
    g.globalAlpha = rng.range(0.25, 0.95) * starA;
    g.fillStyle = rng.chance(0.6) ? '#9fd0ff' : rng.chance(0.75) ? '#f4f8ff' : '#f0d9a0';
    g.fillRect(x, y, big ? 2 : 1, big ? 2 : 1);
    if (big) {
      const gl = g.createRadialGradient(x + 1, y + 1, 0, x + 1, y + 1, 6);
      gl.addColorStop(0, 'rgba(159,208,255,0.6)');
      gl.addColorStop(1, 'rgba(159,208,255,0)');
      g.fillStyle = gl;
      g.fillRect(x - 6, y - 6, 14, 14);
    }
  }
  g.globalAlpha = 1;
  // le cristal-soleil : prisme géant pris dans la roche, halo selon l'heure
  const glow = day ? day.sunGlow : 0.6;
  const sx = (day ? day.sunU : 0.3) * w;
  const sy = (0.5 - (day ? day.sunElev : 52) / 180) * h;
  const col = day ? day.sunColor : '#dfe8ff';
  for (const ox of [-w, 0, w]) {
    const cx = sx + ox;
    const halo = g.createRadialGradient(cx, sy, 6, cx, sy, 210);
    halo.addColorStop(0, col);
    halo.addColorStop(0.35, col + '55');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = 0.25 + 0.65 * glow;
    g.fillStyle = halo;
    g.fillRect(cx - 210, sy - 210, 420, 420);
    // facettes du cristal (gisement en losange, aiguilles secondaires)
    const facets: [number, number, number, number][] = [[0, 0, 26, 60], [-30, 12, 12, 34], [28, 8, 14, 40], [-12, -20, 10, 26], [16, -16, 9, 24]];
    for (const [dx, dy, fw, fh] of facets) {
      g.globalAlpha = 0.35 + 0.65 * glow;
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(cx + dx, sy + dy - fh / 2);
      g.lineTo(cx + dx + fw / 2, sy + dy);
      g.lineTo(cx + dx, sy + dy + fh / 2);
      g.lineTo(cx + dx - fw / 2, sy + dy);
      g.closePath();
      g.fill();
      g.globalAlpha = 0.5 * glow + 0.1;
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(cx + dx, sy + dy - fh / 2);
      g.lineTo(cx + dx + fw / 4, sy + dy);
      g.lineTo(cx + dx, sy + dy + fh / 4);
      g.closePath();
      g.fill();
    }
  }
  g.globalAlpha = 1;
  // la ville verticale : des tours-falaises percées de lumières, de plus en plus floues vers le haut
  const lit = day ? 0.6 + 0.4 * day.stars : 1;
  for (let k = 0; k < 26; k++) {
    const x = rng.range(0, w);
    const tw = rng.range(14, 46);
    const base = h * rng.range(0.6, 0.7);
    const top2 = h * rng.range(0.28, 0.46);
    const fade = g.createLinearGradient(0, top2, 0, base);
    fade.addColorStop(0, 'rgba(20,24,34,0)');
    fade.addColorStop(1, 'rgba(26,30,40,0.9)');
    g.fillStyle = fade;
    g.fillRect(x, top2, tw, base - top2);
    for (let y = base - 6; y > top2; y -= rng.range(7, 14)) {
      for (let q = 3; q < tw - 3; q += 6) {
        if (!rng.chance(0.22)) continue;
        const a = (0.25 + 0.6 * ((y - top2) / (base - top2))) * lit;
        g.fillStyle = rng.chance(0.75) ? `rgba(223,232,255,${a})` : `rgba(240,217,160,${a})`;
        g.fillRect(x + q, y, 2, 2);
      }
    }
  }
  // lueur des puits sous l'horizon
  for (let k = 0; k < 3; k++) {
    const x = rng.range(0, w);
    const gr = g.createRadialGradient(x, h * 0.66, 4, x, h * 0.66, 160);
    gr.addColorStop(0, 'rgba(143,198,255,0.35)');
    gr.addColorStop(1, 'rgba(143,198,255,0)');
    g.fillStyle = gr;
    g.fillRect(x - 160, h * 0.4, 320, h * 0.5);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}

/**
 * Puits (v3.0) : on regarde vers le haut d'un conduit. Parois de tissu en perspective, câbles
 * qui remontent vers l'Écoute, et très loin une pâleur violette : la Cité, trois kilomètres plus haut.
 */
function shaftSky(seed: number) {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const rng = new Rng(seed);
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, '#1a1030');
  grd.addColorStop(0.18, '#0a0612');
  grd.addColorStop(0.5, '#050308');
  grd.addColorStop(1, '#000');
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
  // câbles qui montent (verticales légèrement courbes, plus fines vers le haut)
  for (let k = 0; k < 46; k++) {
    let x = rng.range(0, w);
    const lw = rng.range(2, 9);
    g.strokeStyle = rng.chance(0.25) ? 'rgba(90,60,140,0.55)' : 'rgba(20,12,30,0.8)';
    g.lineWidth = lw;
    g.beginPath();
    g.moveTo(x, h * 0.5);
    for (let y = h * 0.5; y > 0; y -= 16) {
      x += rng.range(-5, 5);
      g.lineTo(x, y);
      g.lineWidth = Math.max(1, lw * (y / (h * 0.5)));
    }
    g.stroke();
  }
  // veines luisantes et spores en suspension
  for (let k = 0; k < 420; k++) {
    const y = rng.range(0, h * 0.5);
    g.globalAlpha = rng.range(0.15, 0.8) * (1 - y / h);
    g.fillStyle = rng.chance(0.7) ? '#b8a0ff' : rng.chance(0.6) ? '#ffa8d0' : '#f4eee0';
    g.fillRect(rng.range(0, w), y, 1, rng.chance(0.1) ? 3 : 1);
  }
  g.globalAlpha = 1;
  // la lueur de la Cité, au zénith
  const top = g.createLinearGradient(0, 0, 0, h * 0.12);
  top.addColorStop(0, 'rgba(184,160,255,0.35)');
  top.addColorStop(1, 'rgba(184,160,255,0)');
  g.fillStyle = top;
  g.fillRect(0, 0, w, h * 0.12);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}
