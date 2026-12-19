// Textures du quartier, peintes en code : devantures de magasins, enseignes au
// néon (noms fictifs), panneaux publicitaires fictifs, dalles de trottoir.
// Atlas : une texture partagée par beaucoup de quads, pour peu d'appels de dessin.

import * as THREE from 'three';
import { createRng } from '../sim/dmath';

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function tex(c: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------------------------------------------------------------------
// Devantures : 8 variantes de 512 x 256 (9 m x 4,5 m), 2 colonnes x 4 lignes.

export const STOREFRONT_VARIANTS = 8;

export function storefrontAtlas(): { map: THREE.Texture; emissive: THREE.Texture } {
  const W = 1024, H = 1024, cw = 512, ch = 256;
  const [c, g] = canvas(W, H);
  const [ec, eg] = canvas(W, H);
  eg.fillStyle = '#000';
  eg.fillRect(0, 0, W, H);
  const rnd = createRng(77);

  const glass = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, top: string, bottom: string) => {
    const grd = ctx.createLinearGradient(0, y, 0, y + h);
    grd.addColorStop(0, top);
    grd.addColorStop(1, bottom);
    ctx.fillStyle = grd;
    ctx.fillRect(x, y, w, h);
  };
  const shelves = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, alpha: number) => {
    for (let yy = y + 20; yy < y + h - 10; yy += 26) {
      ctx.fillStyle = `rgba(40,30,25,${alpha})`;
      ctx.fillRect(x + 8, yy, w - 16, 4);
      for (let xx = x + 12; xx < x + w - 14; xx += 9 + rnd() * 8) {
        const hue = Math.floor(rnd() * 360);
        ctx.fillStyle = `hsla(${hue},60%,55%,${alpha})`;
        ctx.fillRect(xx, yy - 10 - rnd() * 8, 6, 10 + rnd() * 6);
      }
    }
  };

  for (let v = 0; v < STOREFRONT_VARIANTS; v++) {
    const x0 = (v % 2) * cw, y0 = Math.floor(v / 2) * ch;
    // Façade du rez-de-chaussée : enduit sombre, bandeau d'enseigne en haut.
    g.fillStyle = ['#2b2a2e', '#332b26', '#26292e', '#2c2c2c', '#2a2430', '#22262c', '#33241f', '#2a2a2a'][v];
    g.fillRect(x0, y0, cw, ch);
    g.fillStyle = '#121216';
    g.fillRect(x0, y0, cw, 58);
    g.fillStyle = 'rgba(255,255,255,0.06)';
    g.fillRect(x0, y0 + 56, cw, 3);
    const wx = x0 + 20, wy = y0 + 72, ww = cw - 40, wh = ch - 84;

    const lit = (ctx: CanvasRenderingContext2D, k: number) => {
      switch (v) {
        case 0: // épicerie éclairée
          glass(ctx, wx, wy, ww, wh, `rgba(255,226,170,${k})`, `rgba(220,160,90,${k})`);
          shelves(ctx, wx, wy, ww, wh, 0.8 * k);
          break;
        case 1: // café chaleureux
          glass(ctx, wx, wy, ww, wh, `rgba(255,190,120,${k})`, `rgba(150,80,40,${k})`);
          ctx.fillStyle = `rgba(40,20,10,${0.7 * k})`;
          for (let i = 0; i < 4; i++) {
            ctx.fillRect(wx + 40 + i * 110, wy + wh - 50, 60, 6);
            ctx.fillRect(wx + 66 + i * 110, wy + wh - 44, 6, 44);
          }
          break;
        case 2: // supérette, lumière froide
          glass(ctx, wx, wy, ww, wh, `rgba(235,248,255,${k})`, `rgba(180,215,235,${k})`);
          shelves(ctx, wx, wy, ww, wh, 0.9 * k);
          break;
        case 4: // bar, rose et violet
          glass(ctx, wx, wy, ww, wh, `rgba(200,70,190,${k})`, `rgba(70,20,110,${k})`);
          ctx.fillStyle = `rgba(20,5,25,${0.8 * k})`;
          for (let i = 0; i < 6; i++) ctx.fillRect(wx + 30 + i * 75, wy + wh - 70 - (i % 2) * 10, 22, 70);
          break;
        case 5: // hall d'hôtel
          glass(ctx, wx, wy, ww, wh, `rgba(255,236,200,${k})`, `rgba(200,170,120,${k})`);
          ctx.fillStyle = `rgba(90,60,30,${0.6 * k})`;
          ctx.fillRect(wx + ww / 2 - 70, wy + wh - 40, 140, 40);
          break;
        case 6: // restaurant, rouge
          glass(ctx, wx, wy, ww, wh, `rgba(255,120,80,${k})`, `rgba(140,30,20,${k})`);
          ctx.fillStyle = `rgba(255,220,120,${k})`;
          for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            ctx.ellipse(wx + 50 + i * 95, wy + 30, 14, 18, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        default:
          break;
      }
    };

    if (v === 3 || v === 7) {
      // Rideau de fer baissé.
      g.fillStyle = v === 3 ? '#6f7378' : '#4d5156';
      g.fillRect(wx, wy, ww, wh);
      g.fillStyle = 'rgba(0,0,0,0.25)';
      for (let yy = wy + 4; yy < wy + wh; yy += 8) g.fillRect(wx, yy, ww, 2);
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.fillRect(wx, wy + wh * 0.4, ww, 30);
      // Petite porte éclairée à côté.
      glass(g, x0 + cw - 70, wy + 30, 40, wh - 30, '#ffd9a0', '#c98a4a');
      glass(eg, x0 + cw - 70, wy + 30, 40, wh - 30, 'rgba(255,217,160,0.7)', 'rgba(201,138,74,0.7)');
    } else {
      lit(g, 1);
      lit(eg, 1);
      // Huisseries et porte.
      g.fillStyle = '#16171b';
      g.fillRect(wx - 6, wy - 6, ww + 12, 6);
      g.fillRect(wx - 6, wy, 6, wh);
      g.fillRect(wx + ww, wy, 6, wh);
      for (let i = 1; i < 3; i++) g.fillRect(wx + (ww * i) / 3 - 3, wy, 6, wh);
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(wx + ww / 3 + 30, wy + 20, ww / 3 - 60, wh - 20);
      // Reflet en biais sur la vitrine.
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.beginPath();
      g.moveTo(wx + 40, wy + wh); g.lineTo(wx + 140, wy); g.lineTo(wx + 190, wy); g.lineTo(wx + 90, wy + wh);
      g.fill();
    }
    // Soubassement.
    g.fillStyle = '#18181b';
    g.fillRect(x0, y0 + ch - 12, cw, 12);
  }
  const map = tex(c);
  const emissive = tex(ec);
  return { map, emissive };
}

// ---------------------------------------------------------------------------
// Enseignes au néon : 48 enseignes horizontales (512 x 128) et 16 verticales
// (128 x 512) dans un atlas 2048 x 2048. Noms et lieux inventés.

export const SIGN_NAMES = [
  'KIRA BAR', 'NOODLE 7', 'PIXEL', 'HÔTEL LUNE', 'KARAOKÉ', 'RAMEN 88', 'LAVERIE', 'CAFÉ NOVA',
  'ARCADE', 'SUSHI 24', 'CINÉMA', 'PHARMACIE', 'TABAC', 'NUIT BLEUE', 'GARAGE 24', 'DISCO',
  'MOTEL', 'JAZZ CLUB', 'CLUB 9', 'NÉON', 'BOWLING', 'PIZZA', 'DINER', 'TATOUAGE',
  'VIDÉO', 'MANGA', 'BOUTIQUE', 'GRILL', 'LOUNGE', 'CORE FM', 'BAR 2000', 'PHO 18',
  'DONUTS', 'ÉPICERIE', 'COMICS', 'SALON', 'TAXI', 'OPTIQUE', 'BURGER', 'KEBAB',
  'CHAMBRES', 'SNACK', 'BILLARD', 'DISQUES', 'MAGIE', 'LUMIÈRE', 'TOKYO', 'MIDI MINUIT',
];
export const BLADE_NAMES = ['HÔTEL', 'BAR', 'CLUB', 'RAMEN', 'CINÉ', 'JAZZ', 'SUSHI', 'NUIT', 'DISCO', 'PIXEL', 'LUNE', 'NOVA', 'NÉON', 'TAXI', 'CAFÉ', 'MOTEL'];
export const NEON_COLORS = ['#ff3d7f', '#38e8ff', '#ffcc33', '#9d6bff', '#5dff8f', '#ff7a2f', '#ff5df0', '#7fb6ff'];

export function signAtlas(): THREE.Texture {
  const W = 2048, H = 2048;
  const [c, g] = canvas(W, H);
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H);
  const glowText = (text: string, x: number, y: number, size: number, color: string) => {
    g.font = `italic 900 ${size}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = color;
    g.shadowBlur = 18;
    g.lineWidth = 5;
    g.strokeStyle = color;
    g.strokeText(text, x, y);
    g.shadowBlur = 6;
    g.fillStyle = '#fff';
    g.fillText(text, x, y);
    g.shadowBlur = 0;
  };
  SIGN_NAMES.forEach((name, k) => {
    const x = (k % 4) * 512, y = Math.floor(k / 4) * 128;
    const color = NEON_COLORS[k % NEON_COLORS.length];
    // Cadre de tube néon autour du texte.
    g.strokeStyle = color;
    g.shadowColor = color;
    g.shadowBlur = 10;
    g.lineWidth = 4;
    g.strokeRect(x + 14, y + 14, 512 - 28, 128 - 28);
    g.shadowBlur = 0;
    let size = 70;
    g.font = `italic 900 ${size}px system-ui, sans-serif`;
    while (g.measureText(name).width > 440 && size > 30) {
      size -= 4;
      g.font = `italic 900 ${size}px system-ui, sans-serif`;
    }
    glowText(name, x + 256, y + 66, size, color);
  });
  BLADE_NAMES.forEach((name, k) => {
    const x = k * 128, y = 1536;
    const color = NEON_COLORS[(k + 3) % NEON_COLORS.length];
    g.strokeStyle = color;
    g.shadowColor = color;
    g.shadowBlur = 10;
    g.lineWidth = 4;
    g.strokeRect(x + 12, y + 12, 104, 488);
    g.shadowBlur = 0;
    const letters = [...name];
    const step = Math.min(84, 470 / letters.length);
    letters.forEach((ch, i) => glowText(ch, x + 64, y + 256 + (i - (letters.length - 1) / 2) * step, Math.min(72, step * 0.95), color));
  });
  return tex(c);
}

/** Coordonnées UV (u0, v0, u1, v1) d'une enseigne de l'atlas. */
export function signUV(index: number, blade: boolean): [number, number, number, number] {
  if (blade) {
    const k = index % BLADE_NAMES.length;
    return [(k * 128) / 2048, 0, ((k + 1) * 128) / 2048, 512 / 2048];
  }
  const k = index % SIGN_NAMES.length;
  const x = (k % 4) * 512, y = Math.floor(k / 4) * 128;
  // flipY : la ligne y du canvas correspond à v = 1 - y / H.
  return [x / 2048, 1 - (y + 128) / 2048, (x + 512) / 2048, 1 - y / 2048];
}

// ---------------------------------------------------------------------------
// Panneaux publicitaires (marques fictives) : 4 affiches 512 x 256.

export function billboardAtlas(): THREE.Texture {
  const [c, g] = canvas(1024, 512);
  const ads: [string, string, string, string][] = [
    ['NÉO RADIO', '98.4 · LA NUIT EN DIRECT', '#2b0b4a', '#ff3d7f'],
    ['AÉRO LUX', 'VOLEZ PLUS LOIN', '#06283d', '#38e8ff'],
    ['VOLTA', 'L\u2019ÉNERGIE DE LA VILLE', '#3a1d00', '#ffcc33'],
    ['COREGROUND', 'LA RUE T\u2019APPARTIENT', '#0b0b16', '#ff3d7f'],
  ];
  ads.forEach(([title, sub, bg, accent], k) => {
    const x = (k % 2) * 512, y = Math.floor(k / 2) * 256;
    const grd = g.createLinearGradient(x, y, x + 512, y + 256);
    grd.addColorStop(0, bg);
    grd.addColorStop(1, '#000');
    g.fillStyle = grd;
    g.fillRect(x, y, 512, 256);
    g.fillStyle = accent;
    g.globalAlpha = 0.35;
    g.beginPath();
    g.arc(x + 420, y + 128, 110, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
    g.fillStyle = '#fff';
    g.font = 'italic 900 64px system-ui, sans-serif';
    g.textBaseline = 'middle';
    g.fillText(title, x + 28, y + 105);
    g.fillStyle = accent;
    g.font = '700 26px system-ui, sans-serif';
    g.fillText(sub, x + 30, y + 168);
    g.strokeStyle = 'rgba(255,255,255,0.4)';
    g.lineWidth = 6;
    g.strokeRect(x + 3, y + 3, 506, 250);
  });
  return tex(c);
}

/** Dalles de trottoir (tuile de 3 m) avec joints et salissures. */
export function pavementTexture(): THREE.Texture {
  const [c, g] = canvas(256, 256);
  const rnd = createRng(31);
  g.fillStyle = '#6c6a66';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) {
    const v = 80 + rnd() * 60;
    g.fillStyle = `rgba(${v},${v},${v - 4},0.25)`;
    g.fillRect(rnd() * 256, rnd() * 256, 2, 2);
  }
  for (let k = 0; k < 6; k++) {
    const x = rnd() * 256, y = rnd() * 256, r = 20 + rnd() * 40;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(20,20,22,0.25)');
    grd.addColorStop(1, 'rgba(20,20,22,0)');
    g.fillStyle = grd;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.fillStyle = 'rgba(25,25,28,0.7)';
  for (let k = 0; k < 256; k += 64) {
    g.fillRect(k, 0, 2, 256);
    g.fillRect(0, k, 256, 2);
  }
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
