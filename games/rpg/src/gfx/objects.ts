import { TILE } from '../config';
import { bayer, ditherIndex, hash2, hex, mix, Painter, ramp, rng, type RGB } from './pixel';

/** Sprite prêt à dessiner, ancré au pied (ax, ay en pixels du sprite). */
export interface Sprite {
  c: HTMLCanvasElement;
  ax: number;
  ay: number;
}

const cache = new Map<string, Sprite>();
function cached(key: string, make: () => Sprite): Sprite {
  let s = cache.get(key);
  if (!s) {
    s = make();
    cache.set(key, s);
  }
  return s;
}

// ---------------------------------------------------------------- Arbres

/** Feuillu : tronc cylindrique, frondaison faite de touffes sphériques tramées. */
export function oak(variant = 0): Sprite {
  return cached(`oak${variant}`, () => {
    const W = 76;
    const H = 92;
    const p = new Painter(W, H);
    const r = rng(100 + variant * 17);
    const leafBase = ['#4f8f3e', '#5a9440', '#478a4a', '#6a9a3a'][variant % 4];
    const L = ramp(leafBase, 6, 0.46);
    const B = ramp('#6e4a2c', 5, 0.4);
    const cx = W / 2;
    // Racines et tronc
    p.shadedColumn(cx - 5, 56, 10, 32, B, { tex: 0.25, seed: variant });
    p.polygon([[cx - 9, 89], [cx - 5, 80], [cx - 4, 89]], B[1]);
    p.polygon([[cx + 9, 89], [cx + 4, 80], [cx + 4, 89]], B[0]);
    p.rect(cx - 5, 87, 10, 2, B[1]);
    for (let y = 62; y < 86; y += 3) p.set(cx - 2 + Math.floor(r() * 4), y, B[0]); // écorce
    // Frondaison : touffes du fond (sombres) vers l'avant (claires)
    const blobs: Array<[number, number, number, number]> = [];
    for (let k = 0; k < 10; k++) {
      const a = r() * Math.PI * 2;
      const d = r() * 16;
      blobs.push([cx + Math.cos(a) * d * 1.35, 42 + Math.sin(a) * d * 0.9, 12 + r() * 6, -0.18 + (k / 10) * 0.22]);
    }
    blobs.push([cx, 32, 17, 0.08], [cx - 12, 46, 14, 0.02], [cx + 13, 48, 13, -0.08], [cx, 54, 12, -0.12]);
    blobs.sort((a, b) => a[1] - b[1]);
    for (const [x, y, rad, bias] of blobs) p.shadedEllipse(x, y, rad, rad * 0.88, L, { bias, tex: 0.22, seed: variant * 7 + Math.round(x) });
    // Paquets de feuilles éclairées en haut à gauche
    for (let k = 0; k < 22; k++) {
      const x = Math.round(cx - 16 + r() * 26);
      const y = Math.round(18 + r() * 28);
      if (p.alphaAt(x, y) && p.alphaAt(x + 1, y + 1)) {
        p.set(x, y, L[5]);
        p.set(x + 1, y, L[4]);
        p.set(x, y + 1, L[3]);
      }
    }
    // Trous d'ombre dans le feuillage
    for (let k = 0; k < 14; k++) {
      const x = Math.round(cx - 18 + r() * 36);
      const y = Math.round(34 + r() * 26);
      if (p.alphaAt(x, y)) {
        p.set(x, y, L[0]);
        p.set(x + 1, y, L[1]);
      }
    }
    p.outline(0.4);
    return { c: p.toCanvas(), ax: W / 2, ay: 88 };
  });
}

/** Conifère : étages triangulaires dentelés, éclairés à gauche. */
export function pine(variant = 0): Sprite {
  return cached(`pine${variant}`, () => {
    const W = 52;
    const H = 96;
    const p = new Painter(W, H);
    const r = rng(300 + variant * 13);
    const N = ramp(['#2f6b4f', '#2c6448', '#36704a'][variant % 3], 6, 0.44);
    const B = ramp('#5a3d26', 4, 0.4);
    const cx = W / 2;
    p.shadedColumn(cx - 3, 70, 6, 22, B, { tex: 0.2 });
    const tiers = 5;
    for (let t = 0; t < tiers; t++) {
      const top = 6 + t * 13;
      const bottom = top + 26;
      const half = 9 + t * 4 + r() * 2;
      for (let y = top; y < bottom; y++) {
        const k = (y - top) / (bottom - top);
        let hw = half * k;
        // dents en bas de l'étage
        if (k > 0.8) hw -= (hash2(y, t, variant) * 3) | 0;
        for (let x = Math.round(cx - hw); x <= Math.round(cx + hw); x++) {
          const u = (x - (cx - hw)) / Math.max(1, hw * 2);
          let v = 0.85 - u * 0.75 - k * 0.15 + t * 0.03;
          v += (hash2(x, y, 9 + variant) - 0.5) * 0.25;
          if (y === bottom - 1 || (k > 0.85 && bayer(x, y) > 0.5)) v -= 0.3;
          p.set(x, y, N[ditherIndex(v, 6, x, y)]);
        }
      }
    }
    p.outline(0.4);
    return { c: p.toCanvas(), ax: W / 2, ay: 91 };
  });
}

export function bush(variant = 0): Sprite {
  return cached(`bush${variant}`, () => {
    const p = new Painter(32, 26);
    const r = rng(500 + variant);
    const L = ramp(['#4c8c3c', '#5a8f3a', '#3f7f48'][variant % 3], 5, 0.45);
    const blobs: Array<[number, number, number]> = [
      [10, 15, 8],
      [21, 15, 8],
      [16, 10, 9],
    ];
    for (const [x, y, rad] of blobs) p.shadedEllipse(x, y, rad, rad * 0.85, L, { tex: 0.25, seed: variant * 3 + x });
    if (variant === 1)
      for (let k = 0; k < 5; k++) {
        const x = Math.round(8 + r() * 16);
        const y = Math.round(8 + r() * 10);
        if (p.alphaAt(x, y)) {
          p.set(x, y, [214, 60, 82]);
          p.set(x - 1, y - 1, [255, 160, 170]);
        }
      }
    p.outline(0.42);
    return { c: p.toCanvas(), ax: 16, ay: 23 };
  });
}

export function rock(big = false, variant = 0): Sprite {
  return cached(`rock${big ? 'B' : 's'}${variant}`, () => {
    const W = big ? 48 : 26;
    const H = big ? 38 : 20;
    const p = new Painter(W, H);
    const S = ramp(['#8e8c99', '#8a8f86', '#998d84'][variant % 3], 6, 0.46);
    const M = ramp('#6c9a48', 4, 0.4);
    const cx = W / 2;
    const cy = H / 2 + 1;
    const rx = W / 2 - 3;
    const ry = H / 2 - 3;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        const ang = Math.atan2(ny, nx);
        const jag = 1 + (hash2(Math.round((ang + Math.PI) * 3), variant, big ? 2 : 1) - 0.5) * 0.28;
        const dd = (nx * nx + ny * ny) / (jag * jag);
        if (dd > 1 || y > cy + ry * 0.75) continue;
        // facettes : normale quantifiée
        const fx = Math.round(nx * 2) / 2;
        const fy = Math.round(ny * 2.5) / 2.5;
        let v = 0.55 - fx * 0.3 - fy * 0.38 + (hash2(x >> 2, y >> 2, variant) - 0.5) * 0.15;
        if (y > cy + ry * 0.55) v -= 0.25;
        let c: RGB = S[ditherIndex(v, 6, x, y)];
        if (ny < -0.35 && hash2(x >> 1, y >> 1, 77 + variant) < 0.55) c = M[ditherIndex(v + 0.1, 4, x, y)];
        p.set(x, y, c);
      }
    // fissure
    const r = rng(700 + variant);
    let x = cx - 2 + r() * 4;
    for (let y = cy - ry * 0.4; y < cy + ry * 0.5; y++) {
      x += r() < 0.5 ? -0.6 : 0.6;
      if (p.alphaAt(Math.round(x), Math.round(y))) p.set(Math.round(x), Math.round(y), S[0]);
    }
    p.outline(0.45);
    return { c: p.toCanvas(), ax: W / 2, ay: Math.round(cy + ry * 0.75) };
  });
}

// ---------------------------------------------------------------- Maisons

export interface HouseStyle {
  /** Emprise au sol en tuiles. */
  w: number;
  h: number;
  roof: string;
  wall: string;
  timber: string;
  door: 'center' | 'left' | 'right';
  chimney: boolean;
  seed: number;
}

export interface HouseSprite extends Sprite {
  /** Fenêtres (centres, coordonnées sprite) : sources de lumière la nuit. */
  windows: Array<[number, number]>;
  /** Porte (centre bas, coordonnées sprite). */
  door: [number, number];
}

/** Maison à colombages vue de 3/4 : toit de tuiles en rangées, façade, porte, fenêtres. */
export function house(s: HouseStyle): HouseSprite {
  const key = `house${JSON.stringify(s)}`;
  const hit = cache.get(key) as HouseSprite | undefined;
  if (hit) return hit;
  const OV = 4;
  const fw = s.w * TILE;
  const fh = s.h * TILE;
  const ROOF_UP = 30;
  const W = fw + OV * 2;
  const H = fh + ROOF_UP;
  const p = new Painter(W, H);
  const RF = ramp(s.roof, 6, 0.46);
  const WL = ramp(s.wall, 5, 0.3);
  const TB = ramp(s.timber, 4, 0.4);
  const ST = ramp('#8f8c96', 4, 0.4);
  const r = rng(s.seed);

  const wallH = Math.round(fh * 0.5) + 6;
  const wallTop = H - wallH;
  const eave = wallTop + 4;
  // Façade
  for (let y = wallTop; y < H; y++)
    for (let x = OV; x < OV + fw; x++) {
      let v = 0.62 + (hash2(x >> 1, y >> 1, s.seed) - 0.5) * 0.12 - (x - OV) / fw * 0.12;
      if (y < eave + 5) v -= 0.3; // ombre de l'avant-toit
      p.set(x, y, WL[ditherIndex(v, 5, x, y)]);
    }
  // Soubassement en pierre
  for (let y = H - 7; y < H; y++)
    for (let x = OV; x < OV + fw; x++) {
      const row = Math.floor((y - (H - 7)) / 3.5);
      const lx = (x + row * 4) % 8;
      let v = 0.5 + (hash2((x + row * 4) >> 3, row, s.seed) - 0.5) * 0.3;
      if (lx === 0) v = 0;
      else if (lx === 1) v += 0.2;
      p.set(x, y, ST[ditherIndex(v, 4, x, y)]);
    }
  // Colombages
  const beam = (x: number, y: number, w: number, h: number) => {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) p.set(xx, yy, TB[ditherIndex(0.55 - (xx - x) / Math.max(1, w) * 0.3 + (hash2(xx, yy, 3) - 0.5) * 0.2, 4, xx, yy)]);
  };
  beam(OV, wallTop + 3, 4, wallH - 10);
  beam(OV + fw - 4, wallTop + 3, 4, wallH - 10);
  beam(OV, wallTop + 3 + Math.round((wallH - 10) * 0.45), fw, 3);
  const mid = Math.round(fw / 2);
  beam(OV + mid - 2, wallTop + 3, 3, wallH - 10);

  // Porte
  const doorW = 16;
  const doorH = 22;
  const doorX = s.door === 'left' ? OV + 10 : s.door === 'right' ? OV + fw - 10 - doorW : OV + mid - doorW / 2;
  const doorY = H - doorH - 1;
  const DR = ramp('#6a4128', 4, 0.4);
  p.rect(doorX - 2, doorY - 2, doorW + 4, doorH + 3, TB[0]);
  for (let y = doorY; y < H - 1; y++)
    for (let x = doorX; x < doorX + doorW; x++) {
      const top = doorY + (Math.abs(x - (doorX + doorW / 2 - 0.5)) > doorW / 2 - 3 ? 2 : 0);
      if (y < top) continue;
      let v = 0.55 - (x - doorX) / doorW * 0.25 + ((x - doorX) % 4 === 0 ? -0.35 : 0);
      if (y === doorY + 6 || y === H - 6) v -= 0.3;
      p.set(x, y, DR[ditherIndex(v, 4, x, y)]);
    }
  p.rect(doorX + doorW - 5, doorY + 12, 2, 2, hex('#e8c25a'));
  p.rect(doorX - 3, H - 2, doorW + 6, 2, ST[2]);

  // Fenêtres
  const windows: Array<[number, number]> = [];
  const winY = wallTop + 12;
  const winSlots = s.w >= 4 ? [OV + 14, OV + fw - 30] : [s.door === 'left' ? OV + fw - 24 : OV + 8];
  for (const wx of winSlots) {
    if (wx + 16 > doorX - 2 && wx < doorX + doorW + 2) continue;
    p.rect(wx - 2, winY - 2, 18, 16, TB[0]);
    for (let y = winY; y < winY + 12; y++)
      for (let x = wx; x < wx + 14; x++) {
        const v = 0.3 + (y - winY) / 12 * 0.25 + ((x + y) % 7 === 0 ? 0.35 : 0);
        p.set(x, y, mix(hex('#1c2a52'), hex('#4f78b8'), Math.min(1, v)));
      }
    p.rect(wx + 6, winY, 2, 12, TB[1]);
    p.rect(wx, winY + 5, 14, 2, TB[1]);
    p.rect(wx - 3, winY + 13, 20, 2, TB[2]); // appui
    // jardinière fleurie
    for (let k = 0; k < 6; k++) p.set(wx - 1 + k * 3, winY + 12, [[230, 90, 110], [250, 220, 120], [240, 240, 255]][k % 3] as RGB);
    windows.push([wx + 7, winY + 6]);
  }

  // Toit (pan avant vu de 3/4) : rangées de tuiles festonnées
  const roofTop = 4;
  for (let y = roofTop; y <= eave; y++) {
    const k = (y - roofTop) / (eave - roofTop);
    const inset = Math.round((1 - k) * 2);
    for (let x = inset; x < W - inset; x++) {
      const row = Math.floor((y - roofTop) / 6);
      const ly = (y - roofTop) % 6;
      const tileX = (x + (row % 2) * 4) % 8;
      const scallop = ly >= 4 + (tileX === 0 || tileX === 7 ? -1 : 0);
      let v = 0.45 + k * 0.25 - (x / W) * 0.25 + (hash2(Math.floor((x + (row % 2) * 4) / 8), row, s.seed) - 0.5) * 0.18;
      if (scallop) v -= 0.32;
      if (ly === 0) v += 0.12;
      if (x < inset + 2) v += 0.15;
      if (x > W - inset - 3) v -= 0.25;
      p.set(x, y, RF[ditherIndex(v, 6, x, y)]);
    }
  }
  // Faîtage
  for (let x = 2; x < W - 2; x++) {
    p.set(x, roofTop - 1, RF[1]);
    p.set(x, roofTop, RF[4 - (x % 5 === 0 ? 1 : 0)]);
    p.set(x, roofTop + 1, RF[3]);
  }
  // Bord de l'avant-toit
  for (let x = 0; x < W; x++) {
    p.set(x, eave + 1, RF[0]);
    p.set(x, eave + 2, mix(RF[0], [10, 10, 30], 0.4));
  }
  // Cheminée
  if (s.chimney) {
    const cxm = W - 26 - Math.floor(r() * 10);
    for (let y = roofTop - 12; y < roofTop + 12; y++)
      for (let x = cxm; x < cxm + 10; x++) {
        const row = Math.floor(y / 4);
        const lx = (x + (row % 2) * 3) % 6;
        let v = 0.55 - (x - cxm) / 10 * 0.4;
        if (lx === 0 || y % 4 === 0) v -= 0.25;
        p.set(x, y, ST[ditherIndex(v, 4, x, y)]);
      }
    p.rect(cxm - 1, roofTop - 14, 12, 3, ST[1]);
    p.rect(cxm - 1, roofTop - 14, 12, 1, ST[3]);
  }
  p.outline(0.38);
  const spr: HouseSprite = { c: p.toCanvas(), ax: OV, ay: H, windows, door: [doorX + doorW / 2, H] };
  cache.set(key, spr);
  return spr;
}

// ---------------------------------------------------------------- Mobilier

/** Grande Lanterne : socle de pierre, colonne, cage vitrée. */
export function greatLantern(lit: boolean): Sprite {
  return cached(`lantern${lit}`, () => {
    const W = 32;
    const H = 76;
    const p = new Painter(W, H);
    const ST = ramp('#8b8a99', 5, 0.42);
    const IR = ramp('#4a4d63', 4, 0.4);
    const cx = W / 2;
    // socle à deux gradins
    p.shadedColumn(cx - 12, 64, 24, 9, ST, { tex: 0.18 });
    p.rect(cx - 12, 64, 24, 2, ST[4]);
    p.shadedColumn(cx - 8, 56, 16, 9, ST, { tex: 0.18, bias: 0.05 });
    p.rect(cx - 8, 56, 16, 2, ST[4]);
    // colonne
    p.shadedColumn(cx - 3, 26, 6, 31, IR, { bias: 0.1 });
    for (let y = 30; y < 56; y += 6) p.rect(cx - 4, y, 8, 1, IR[3]);
    // cage
    p.shadedColumn(cx - 8, 6, 16, 3, IR, { bias: 0.15 });
    p.polygon([[cx - 5, 2], [cx + 5, 2], [cx + 8, 6], [cx - 8, 6]], IR[2]);
    p.set(cx, 0, IR[3]);
    p.set(cx, 1, IR[2]);
    for (let y = 9; y < 24; y++)
      for (let x = cx - 7; x < cx + 7; x++) {
        const edge = x === cx - 7 || x === cx + 6 || x === cx - 1;
        if (edge) {
          p.set(x, y, IR[1]);
          continue;
        }
        const k = Math.hypot(x + 0.5 - cx, (y - 16) * 0.8) / 8;
        const c: RGB = lit
          ? mix([255, 250, 220], [255, 150, 50], Math.min(1, k * 1.3))
          : mix([90, 100, 140], [40, 44, 70], Math.min(1, k + (bayer(x, y) - 0.5) * 0.3));
        p.set(x, y, c);
      }
    if (!lit) {
      p.set(cx - 1, 17, [255, 140, 60]);
      p.set(cx, 18, [200, 90, 40]);
    }
    p.shadedColumn(cx - 8, 24, 16, 3, IR, { bias: 0.1 });
    p.outline(0.4);
    return { c: p.toCanvas(), ax: cx, ay: 72 };
  });
}

export function well(): Sprite {
  return cached('well', () => {
    const W = 44;
    const H = 52;
    const p = new Painter(W, H);
    const ST = ramp('#8f8c98', 5, 0.42);
    const WD = ramp('#7a5434', 4, 0.4);
    const RF = ramp('#8b4a3a', 4, 0.42);
    const cx = W / 2;
    // margelle
    for (let y = 30; y < 50; y++)
      for (let x = 4; x < 40; x++) {
        const nx = (x + 0.5 - cx) / 18;
        const ny = (y + 0.5 - 38) / 9;
        const d = nx * nx + ny * ny;
        const inner = (nx * nx) / 0.55 + ((y + 0.5 - 36) / 5) ** 2;
        if (d > 1 && y < 38) continue;
        if (y >= 38 && Math.abs(nx) > 1) continue;
        if (y > 47 && Math.abs(nx) > 0.9) continue;
        if (inner < 1) {
          p.set(x, y, mix([16, 24, 56], [50, 80, 130], Math.max(0, 0.6 - inner * 0.6)));
          continue;
        }
        const brick = (Math.floor((x + (Math.floor(y / 4) % 2) * 3) / 6) + Math.floor(y / 4)) % 2;
        let v = 0.55 - nx * 0.3 - (y > 40 ? 0.15 : 0) + (brick ? 0.08 : -0.05);
        if ((x + (Math.floor(y / 4) % 2) * 3) % 6 === 0 || y % 4 === 0) v -= 0.25;
        p.set(x, y, ST[ditherIndex(v, 5, x, y)]);
      }
    // montants et toit
    p.shadedColumn(6, 12, 4, 28, WD);
    p.shadedColumn(34, 12, 4, 28, WD);
    p.rect(8, 16, 28, 2, WD[1]);
    p.rect(20, 18, 2, 8, [180, 170, 150]);
    p.shadedColumn(18, 26, 6, 6, WD, { bias: 0.1 });
    for (let y = 2; y < 14; y++) {
      const k = (y - 2) / 12;
      const hw = 6 + k * 16;
      for (let x = Math.round(cx - hw); x < Math.round(cx + hw); x++) {
        const v = 0.6 - (x - (cx - hw)) / (hw * 2) * 0.45 + ((y - 2) % 4 === 3 ? -0.3 : 0);
        p.set(x, y, RF[ditherIndex(v, 4, x, y)]);
      }
    }
    p.outline(0.4);
    return { c: p.toCanvas(), ax: cx, ay: 47 };
  });
}

export function sign(): Sprite {
  return cached('sign', () => {
    const p = new Painter(26, 30);
    const WD = ramp('#8a6038', 4, 0.4);
    p.shadedColumn(11, 12, 4, 17, WD);
    for (let y = 3; y < 14; y++)
      for (let x = 2; x < 24; x++) {
        let v = 0.6 - (x - 2) / 22 * 0.3 + ((y - 3) % 4 === 3 ? -0.25 : 0);
        if (y === 3) v += 0.2;
        p.set(x, y, WD[ditherIndex(v, 4, x, y)]);
      }
    for (let x = 6; x < 20; x += 2) p.set(x, 7, WD[0]);
    for (let x = 6; x < 17; x += 2) p.set(x, 10, WD[0]);
    p.outline(0.45);
    return { c: p.toCanvas(), ax: 13, ay: 28 };
  });
}

/** Clôture : poteau central, lisses vers les voisins (masque gauche/droite). */
export function fence(left: boolean, right: boolean): Sprite {
  return cached(`fence${left}${right}`, () => {
    const p = new Painter(TILE, 26);
    const WD = ramp('#9a7046', 4, 0.42);
    const rail = (y: number) => {
      const x0 = left ? 0 : 14;
      const x1 = right ? TILE : 18;
      for (let x = x0; x < x1; x++) {
        p.set(x, y, WD[3]);
        p.set(x, y + 1, WD[2]);
        p.set(x, y + 2, WD[0]);
      }
    };
    rail(9);
    rail(16);
    p.shadedColumn(13, 4, 6, 20, WD, { tex: 0.15 });
    p.rect(13, 4, 6, 1, WD[3]);
    p.outline(0.45);
    return { c: p.toCanvas(), ax: 16, ay: 23 };
  });
}

export function crate(): Sprite {
  return cached('crate', () => {
    const p = new Painter(24, 26);
    const WD = ramp('#a57a48', 5, 0.42);
    // dessus
    for (let y = 2; y < 9; y++) for (let x = 2; x < 22; x++) p.set(x, y, WD[ditherIndex(0.75 + ((x - 2) % 5 === 0 ? -0.2 : 0), 5, x, y)]);
    // face
    for (let y = 9; y < 24; y++)
      for (let x = 2; x < 22; x++) {
        let v = 0.45 - (x - 2) / 20 * 0.15;
        if (x === 2 || x === 21 || y === 9 || y === 23) v -= 0.25;
        if (Math.abs(x - 2 - (y - 9) * 1.33) < 1.2) v += 0.15; // diagonale
        p.set(x, y, WD[ditherIndex(v, 5, x, y)]);
      }
    p.outline(0.45);
    return { c: p.toCanvas(), ax: 12, ay: 23 };
  });
}

export function barrel(): Sprite {
  return cached('barrel', () => {
    const p = new Painter(22, 28);
    const WD = ramp('#9a6a3c', 5, 0.42);
    const IR = ramp('#5a5a6a', 3, 0.4);
    for (let y = 5; y < 26; y++) {
      const bulge = Math.sin(((y - 5) / 21) * Math.PI) * 2;
      for (let x = Math.round(3 - bulge); x < Math.round(19 + bulge); x++) {
        const u = (x - (3 - bulge)) / (16 + bulge * 2);
        let v = 0.85 - u * 0.7;
        if ((x - 3) % 4 === 0) v -= 0.15;
        const hoop = y === 8 || y === 9 || y === 21 || y === 22;
        p.set(x, y, hoop ? IR[ditherIndex(v, 3, x, y)] : WD[ditherIndex(v, 5, x, y)]);
      }
    }
    p.shadedEllipse(11, 5, 8, 3, WD, { bias: 0.25, flat: 0.8 });
    p.outline(0.45);
    return { c: p.toCanvas(), ax: 11, ay: 25 };
  });
}

// ---------------------------------------------------------------- Intérieurs

/** Bibliothèque adossée au mur (monte dans la façade). */
export function bookshelf(variant = 0): Sprite {
  return cached(`shelf${variant}`, () => {
    const W = 30;
    const H = 50;
    const p = new Painter(W, H);
    const WD = ramp('#6e4a2e', 5, 0.42);
    const r = rng(900 + variant);
    p.shadedColumn(1, 2, W - 2, H - 3, WD, { bias: -0.1, tex: 0.1 });
    p.rect(1, 2, W - 2, 2, WD[4]);
    const colors = ['#8e2f3c', '#3f6b9c', '#6f8c3e', '#d8a63a', '#5b4a8c', '#c4502e', '#d9c9a9'];
    for (let shelfY = 6; shelfY < H - 8; shelfY += 11) {
      p.rect(3, shelfY, W - 6, 9, WD[0]);
      let x = 4;
      while (x < W - 5) {
        const bw = 2 + Math.floor(r() * 2);
        const bh = 6 + Math.floor(r() * 3);
        const B = ramp(colors[Math.floor(r() * colors.length)], 3, 0.35);
        for (let k = 0; k < bw; k++) for (let y = 0; y < bh; y++) p.set(x + k, shelfY + 9 - bh + y, B[k === 0 ? 2 : k === bw - 1 ? 0 : 1]);
        if (r() < 0.3) p.set(x, shelfY + 9 - bh + 2, [240, 220, 160]);
        x += bw + (r() < 0.15 ? 2 : 0);
      }
      p.rect(2, shelfY + 9, W - 4, 2, WD[3]);
    }
    p.outline(0.4);
    return { c: p.toCanvas(), ax: W / 2, ay: H - 2 };
  });
}

/** Âtre de pierre avec feu (la flamme est animée à part : `fireFrames`). */
export function hearth(): Sprite {
  return cached('hearth', () => {
    const W = 44;
    const H = 46;
    const p = new Painter(W, H);
    const ST = ramp('#8f7f74', 5, 0.42);
    for (let y = 2; y < H - 2; y++)
      for (let x = 2; x < W - 2; x++) {
        const row = Math.floor(y / 5);
        const lx = (x + (row % 2) * 4) % 9;
        let v = 0.55 - (x / W) * 0.3 + (hash2((x + (row % 2) * 4) / 9 | 0, row, 3) - 0.5) * 0.25;
        if (lx === 0 || y % 5 === 0) v -= 0.3;
        p.set(x, y, ST[ditherIndex(v, 5, x, y)]);
      }
    // foyer
    for (let y = 18; y < H - 4; y++)
      for (let x = 11; x < W - 11; x++) {
        const arch = y < 22 && Math.abs(x - W / 2) > 9 - (y - 18) * 2;
        if (arch) continue;
        p.set(x, y, mix([20, 12, 16], [70, 30, 20], Math.max(0, (y - 22) / 20)));
      }
    p.rect(0, 0, W, 3, ST[1]);
    p.rect(0, 0, W, 1, ST[4]);
    p.rect(9, H - 4, W - 18, 2, [40, 30, 30]);
    p.outline(0.4);
    return { c: p.toCanvas(), ax: W / 2, ay: H - 2 };
  });
}

let fire: HTMLCanvasElement[] | null = null;
/** Quatre images de flammes (16×16). */
export function fireFrames(): HTMLCanvasElement[] {
  if (fire) return fire;
  fire = [];
  for (let f = 0; f < 4; f++) {
    const p = new Painter(16, 16);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const k = y / 16;
        const wob = Math.sin(y * 0.8 + f * 1.6) * 1.5 * (1 - k);
        const hw = 6 * k + 1 + (hash2(x, y, f) - 0.5) * 2;
        const d = Math.abs(x - 7.5 - wob) / Math.max(1, hw);
        if (d > 1) continue;
        const heat = (1 - d) * 0.6 + k * 0.5;
        const c: RGB = heat > 0.85 ? [255, 246, 200] : heat > 0.6 ? [255, 190, 70] : heat > 0.35 ? [240, 110, 40] : [180, 50, 30];
        p.set(x, y, c);
      }
    fire.push(p.toCanvas());
  }
  return fire;
}

export function bed(variant = 0): Sprite {
  return cached(`bed${variant}`, () => {
    const W = 32;
    const H = 66;
    const p = new Painter(W, H);
    const WD = ramp('#7a4f30', 4, 0.42);
    const SH = ramp(['#4f78b8', '#8e2f3c', '#6f8c3e'][variant % 3], 5, 0.42);
    p.shadedColumn(1, 2, 30, 10, WD, { bias: 0.05 }); // tête de lit
    p.rect(1, 2, 30, 1, WD[3]);
    p.shadedColumn(2, 12, 28, 50, [[236, 232, 222], [214, 208, 200]] as RGB[]);
    p.shadedEllipse(16, 17, 10, 4, ramp('#f2efe6', 3, 0.2), { bias: 0.1 }); // oreiller
    for (let y = 26; y < 60; y++)
      for (let x = 2; x < 30; x++) {
        let v = 0.6 - (x - 2) / 28 * 0.35 + (y === 26 ? 0.25 : 0);
        if ((x + y) % 9 === 0) v -= 0.12;
        p.set(x, y, SH[ditherIndex(v, 5, x, y)]);
      }
    p.rect(2, 26, 28, 2, [240, 236, 226]); // drap retourné
    p.shadedColumn(1, 60, 30, 4, WD);
    p.outline(0.4);
    return { c: p.toCanvas(), ax: 16, ay: 63 };
  });
}

export function table(): Sprite {
  return cached('table', () => {
    const W = 44;
    const H = 34;
    const p = new Painter(W, H);
    const WD = ramp('#8a5a34', 5, 0.42);
    for (let y = 4; y < 20; y++)
      for (let x = 2; x < W - 2; x++) {
        let v = 0.7 - (y - 4) / 16 * 0.2 + (vnoiseLite(x, y) - 0.5) * 0.15;
        if (y === 4) v += 0.2;
        if ((x + 3) % 14 === 0) v -= 0.25;
        p.set(x, y, WD[ditherIndex(v, 5, x, y)]);
      }
    p.shadedColumn(2, 20, W - 4, 3, WD, { bias: -0.2 });
    p.shadedColumn(4, 23, 4, 9, WD);
    p.shadedColumn(W - 8, 23, 4, 9, WD);
    // bougie et bol
    p.rect(10, 4, 3, 6, [240, 232, 210]);
    p.set(11, 3, [255, 200, 80]);
    p.shadedEllipse(30, 10, 6, 3, ramp('#c9d4e8', 3, 0.3), { flat: 0.6 });
    p.shadedEllipse(30, 9, 4, 1.6, ramp('#b8643a', 3, 0.3));
    p.outline(0.4);
    return { c: p.toCanvas(), ax: W / 2, ay: 31 };
  });
}

function vnoiseLite(x: number, y: number): number {
  return hash2(x >> 2, y, 77);
}

export function stool(): Sprite {
  return cached('stool', () => {
    const p = new Painter(18, 18);
    const WD = ramp('#8a5a34', 4, 0.42);
    p.shadedEllipse(9, 5, 7, 3, WD, { bias: 0.2, flat: 0.7 });
    p.shadedColumn(4, 7, 2, 9, WD);
    p.shadedColumn(12, 7, 2, 9, WD, { bias: -0.2 });
    p.outline(0.45);
    return { c: p.toCanvas(), ax: 9, ay: 16 };
  });
}

export function plant(): Sprite {
  return cached('plant', () => {
    const p = new Painter(22, 30);
    const L = ramp('#4c8c3c', 5, 0.45);
    const POT = ramp('#b8643a', 4, 0.42);
    for (let k = 0; k < 7; k++) {
      const ang = -Math.PI / 2 + (k - 3) * 0.42;
      for (let r = 0; r < 12; r++) {
        const x = 11 + Math.cos(ang) * r;
        const y = 17 + Math.sin(ang) * r * 1.1 + (r * r) / 40;
        p.set(Math.round(x), Math.round(y), L[Math.min(4, 1 + (r >> 2))]);
        p.set(Math.round(x) + 1, Math.round(y), L[Math.min(4, (r >> 2))]);
      }
    }
    p.polygon([[5, 18], [17, 18], [15, 28], [7, 28]], POT[2]);
    p.rect(5, 18, 12, 2, POT[3]);
    p.rect(13, 20, 3, 8, POT[0]);
    p.outline(0.42);
    return { c: p.toCanvas(), ax: 11, ay: 27 };
  });
}

/** Seuil de la porte de sortie d'un intérieur (cadre + paillasson). */
export function doorway(): Sprite {
  return cached('doorway', () => {
    const p = new Painter(32, 34);
    const WD = ramp('#5c3b26', 4, 0.4);
    p.rect(2, 0, 4, 34, WD[1]);
    p.rect(26, 0, 4, 34, WD[0]);
    p.rect(6, 0, 20, 34, [16, 14, 24]);
    for (let y = 10; y < 30; y++) for (let x = 7; x < 25; x++) p.set(x, y, mix([30, 40, 70], [90, 120, 160], (y - 10) / 20 * 0.6));
    p.rect(5, 28, 22, 5, [150, 110, 70]);
    for (let x = 6; x < 26; x += 2) p.set(x, 30, [120, 85, 55]);
    return { c: p.toCanvas(), ax: 16, ay: 33 };
  });
}

// ---------------------------------------------------------------- Donjons et contenu (étape 8)

/** Coffre en bois cerclé de fer, fermé ou ouvert. */
export function chest(open: boolean): Sprite {
  return cached(`chest${open}`, () => {
    const W = 28;
    const H = 26;
    const p = new Painter(W, H);
    const WD = ramp('#8a5a30', 5, 0.42);
    const IR = ramp('#c9a24a', 4, 0.42);
    // caisse
    for (let y = 11; y < 24; y++)
      for (let x = 2; x < 26; x++) {
        let v = 0.55 - (x - 2) / 24 * 0.25 + ((x - 2) % 6 === 0 ? -0.2 : 0);
        if (y === 23) v -= 0.3;
        p.set(x, y, WD[ditherIndex(v, 5, x, y)]);
      }
    if (open) {
      // intérieur sombre et couvercle relevé
      p.rect(4, 9, 20, 4, [30, 18, 14]);
      for (let y = 1; y < 9; y++) for (let x = 3; x < 25; x++) p.set(x, y, WD[ditherIndex(0.35 + (y - 1) / 8 * 0.3, 5, x, y)]);
      p.rect(3, 1, 22, 1, WD[4]);
    } else {
      for (let y = 4; y < 12; y++)
        for (let x = 2; x < 26; x++) {
          const k = (y - 4) / 8;
          const v = 0.8 - k * 0.3 - (x - 2) / 24 * 0.2;
          if (y === 4 && (x < 4 || x > 23)) continue;
          p.set(x, y, WD[ditherIndex(v, 5, x, y)]);
        }
      p.rect(12, 10, 4, 5, IR[2]); // serrure
      p.set(13, 12, [30, 20, 10]);
    }
    for (const x of [5, 21]) for (let y = open ? 11 : 4; y < 24; y++) p.set(x, y, IR[y % 3 === 0 ? 3 : 1]);
    p.rect(2, 11, 24, 1, IR[2]);
    p.outline(0.42);
    return { c: p.toCanvas(), ax: 14, ay: 23 };
  });
}

/** Levier mural (relevé / abaissé). */
export function lever(on: boolean): Sprite {
  return cached(`lever${on}`, () => {
    const p = new Painter(22, 30);
    const ST = ramp('#7c7888', 4, 0.42);
    const WD = ramp('#7a4f30', 3, 0.4);
    p.shadedColumn(5, 16, 12, 12, ST, { tex: 0.15 });
    p.rect(5, 16, 12, 2, ST[3]);
    // manche
    const tipX = on ? 18 : 4;
    p.line(11, 18, tipX, 4, WD[1]);
    p.line(12, 18, tipX + 1, 4, WD[2]);
    p.shadedEllipse(tipX + 0.5, 4, 3, 3, ramp(on ? '#8ef0b0' : '#ff6b7a', 3, 0.3), { bias: 0.15 });
    p.outline(0.45);
    return { c: p.toCanvas(), ax: 11, ay: 28 };
  });
}

/** Obstacle : grille de fer, mur de brume dense ou éboulis. */
export function blocker(kind: 'grille' | 'brume' | 'eboulis'): Sprite {
  return cached(`block${kind}`, () => {
    const W = TILE;
    const H = kind === 'grille' ? 44 : 40;
    const p = new Painter(W, H);
    if (kind === 'grille') {
      const IR = ramp('#5a5e70', 4, 0.45);
      for (let x = 3; x < W; x += 6) p.shadedColumn(x, 4, 3, H - 6, IR, { bias: 0.1 });
      for (const y of [8, 22, 36]) p.rect(1, y, W - 2, 3, IR[2]);
      for (let x = 3; x < W; x += 6) p.polygon([[x, 4], [x + 3, 4], [x + 1.5, 0]], IR[3]);
    } else if (kind === 'eboulis') {
      const S = ramp('#8a847a', 5, 0.44);
      for (let k = 0; k < 7; k++) {
        const x = 5 + (k * 9) % 24;
        const y = 16 + ((k * 7) % 3) * 7;
        p.shadedEllipse(x, y, 6 + (k % 3), 5 + (k % 2), S, { tex: 0.2, seed: k });
      }
    } else {
      // brume dense : nappe tramée claire
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const v = vnoiseLite(x * 3, y * 2) * 0.6 + (1 - Math.abs(y - H * 0.55) / (H * 0.55)) * 0.6;
          if (v < 0.45 || bayer(x, y) > v) continue;
          p.set(x, y, mix([200, 210, 245], [150, 160, 210], 1 - v), 210);
        }
      return { c: p.toCanvas(), ax: TILE / 2, ay: H - 4 };
    }
    p.outline(0.42);
    return { c: p.toCanvas(), ax: TILE / 2, ay: H - 4 };
  });
}

export function pillar(color: string): Sprite {
  return cached(`pillar${color}`, () => {
    const p = new Painter(24, 70);
    const S = ramp(color, 5, 0.42);
    p.shadedColumn(2, 60, 20, 8, S, { bias: 0.05 });
    p.shadedColumn(5, 10, 14, 50, S, { tex: 0.12 });
    for (let x = 7; x < 18; x += 3) for (let y = 12; y < 58; y++) if (x % 2) p.set(x, y, S[1]);
    p.shadedColumn(1, 4, 22, 7, S, { bias: 0.1 });
    p.rect(1, 4, 22, 1, S[4]);
    p.outline(0.4);
    return { c: p.toCanvas(), ax: 12, ay: 67 };
  });
}

export function crystal(color: string, variant = 0): Sprite {
  return cached(`crystal${color}${variant}`, () => {
    const p = new Painter(26, 34);
    const C = ramp(color, 5, 0.46);
    const shards: Array<[number, number, number]> = [
      [13, 30, 22],
      [7, 30, 14],
      [19, 30, 16 + variant * 3],
    ];
    for (const [cx, base, hgt] of shards) {
      for (let y = base - hgt; y < base; y++) {
        const k = (y - (base - hgt)) / hgt;
        const hw = 1 + k * 3.5;
        for (let x = Math.round(cx - hw); x <= Math.round(cx + hw); x++) {
          const v = 0.95 - (x - (cx - hw)) / (hw * 2) * 0.6 - k * 0.2;
          p.set(x, y, C[Math.max(0, Math.min(4, Math.floor(v * 5)))]);
        }
      }
      p.set(cx - 1, base - hgt + 3, [255, 255, 255]);
    }
    p.outline(0.4);
    return { c: p.toCanvas(), ax: 13, ay: 31 };
  });
}

/** Brasero de pierre (les flammes sont animées à part, comme l'âtre). */
export function brazier(): Sprite {
  return cached('brazier', () => {
    const p = new Painter(24, 30);
    const S = ramp('#6a6672', 4, 0.42);
    p.shadedColumn(9, 14, 6, 14, S);
    p.polygon([[2, 8], [22, 8], [18, 16], [6, 16]], S[2]);
    p.rect(2, 8, 20, 2, S[3]);
    p.rect(5, 6, 14, 3, [60, 24, 14]);
    p.outline(0.42);
    return { c: p.toCanvas(), ax: 12, ay: 28 };
  });
}

export function reeds(variant = 0): Sprite {
  return cached(`reeds${variant}`, () => {
    const p = new Painter(18, 28);
    const G = ramp('#7a8a3a', 4, 0.42);
    const B = ramp('#6a4a2a', 3, 0.4);
    for (let k = 0; k < 6; k++) {
      const x0 = 3 + k * 2.4;
      const lean = (hash2(k, variant) - 0.5) * 5;
      const h = 14 + Math.floor(hash2(k, variant + 3) * 10);
      for (let y = 0; y < h; y++) p.set(Math.round(x0 + (lean * y) / h), 27 - y, G[1 + (y > h * 0.6 ? 1 : 0)]);
      if (k % 2 === 0) p.rect(Math.round(x0 + lean) - 1, 27 - h - 3, 2, 4, B[1]);
    }
    return { c: p.toCanvas(), ax: 9, ay: 27 };
  });
}

/** Barque amarrée (décor du port). */
export function boat(): Sprite {
  return cached('boat', () => {
    const p = new Painter(70, 30);
    const WD = ramp('#7a5434', 5, 0.42);
    for (let y = 8; y < 26; y++) {
      const k = (y - 8) / 18;
      const inset = Math.round(k * k * 14);
      for (let x = 2 + inset; x < 68 - inset; x++) {
        let v = 0.6 - k * 0.35 + ((y - 8) % 5 === 0 ? -0.15 : 0);
        if (y < 12 && x > 6 + inset && x < 64 - inset) v = 0.2; // intérieur
        p.set(x, y, WD[ditherIndex(v, 5, x, y)]);
      }
    }
    p.rect(30, 10, 10, 2, WD[3]); // banc
    p.outline(0.42);
    return { c: p.toCanvas(), ax: 35, ay: 26 };
  });
}
