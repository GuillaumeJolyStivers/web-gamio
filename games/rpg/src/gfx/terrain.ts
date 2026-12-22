import { TILE } from '../config';
import { bayer, ditherIndex, fbm, hash2, makeCanvas, Painter, ramp, type RGB, vnoise, vnoiseTiled } from './pixel';

/**
 * Sol du monde généré pixel par pixel en coordonnées monde (aucune répétition de tuile).
 * Les frontières entre terrains sont déformées par un bruit (« domain warping ») :
 * transitions organiques sans jeu de tuiles d'auto-tiling. L'eau est un calque animé
 * dessiné dessous ; le sol est transparent là où il y a de l'eau.
 */

export const Ter = {
  Water: 0,
  Sand: 1,
  Dirt: 2,
  Stone: 3,
  Grass: 4,
  Forest: 5,
  Meadow: 6,
  Wood: 7,
  Wall: 8,
  Rug: 9,
  Void: 10,
  Mud: 11,
  Cave: 12,
  Tiles: 13,
  Marble: 14,
} as const;

/** Terrains d'intérieur : bords nets, pas de déformation. */
const indoor = (t: number) => t >= Ter.Wood && t !== Ter.Mud;
export type TerrainId = (typeof Ter)[keyof typeof Ter];

export interface Shadow {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export interface GroundSource {
  cols: number;
  rows: number;
  seed: number;
  terrainAt(tx: number, ty: number): number;
  /** Tuile occupée par un objet (pas de décor au sol). */
  occupied(tx: number, ty: number): boolean;
  shadowsIn(x0: number, y0: number, x1: number, y1: number): Shadow[];
  /** Thème des murs d'intérieur : maison, grotte, tour, sanctuaire. */
  theme?: string;
}

export const CHUNK = 256; // 8×8 tuiles

// Rampes (sombre → clair)
const R = {
  grass: ramp('#5d9b45', 6, 0.42),
  forest: ramp('#3f6b39', 5, 0.4),
  litter: ramp('#6b5a34', 4, 0.35),
  dirt: ramp('#a8814f', 5, 0.36),
  sand: ramp('#ddc690', 5, 0.3),
  stone: ramp('#9b9aa8', 5, 0.4),
  bank: ramp('#5a4630', 3, 0.3),
  wood: ramp('#9a6a3e', 5, 0.4),
  wallTop: ramp('#3b3248', 3, 0.3),
  plaster: ramp('#d9c9a9', 4, 0.25),
  panel: ramp('#7a4f30', 4, 0.4),
  rug: ramp('#8e2f3c', 4, 0.36),
  rugGold: ramp('#d8a63a', 3, 0.3),
  mud: ramp('#6a6a3c', 5, 0.4),
  puddle: ramp('#3f5a52', 3, 0.3),
  cave: ramp('#5e5048', 5, 0.42),
  tiles: ramp('#6f8a8c', 5, 0.42),
  marble: ramp('#d8d0e4', 5, 0.3),
};

/** Palettes des murs selon le thème. */
const WALLS: Record<string, { top: RGB[]; face: RGB[]; trim: RGB[] }> = {
  maison: { top: R.wallTop, face: R.plaster, trim: R.panel },
  grotte: { top: ramp('#2e2622', 3, 0.3), face: ramp('#6e6052', 5, 0.42), trim: ramp('#4a3f36', 4, 0.4) },
  tour: { top: ramp('#1e2c34', 3, 0.3), face: ramp('#4f6e70', 5, 0.42), trim: ramp('#3b5a3a', 4, 0.4) },
  sanctuaire: { top: ramp('#2a2040', 3, 0.3), face: ramp('#cfc6dc', 5, 0.3), trim: ramp('#c9a24a', 4, 0.4) },
};

/** Terrain « visuel » : le pré fleuri est de l'herbe. */
const vis = (t: number) => (t === Ter.Meadow ? Ter.Grass : t);

/** Génère un morceau de sol d'un coup. */
export function renderGroundChunk(src: GroundSource, ccx: number, ccy: number): HTMLCanvasElement {
  const it = groundChunkSteps(src, ccx, ccy);
  for (;;) {
    const r = it.next();
    if (r.done) return r.value;
  }
}

/**
 * Même génération, interruptible : le générateur rend la main après chaque ligne de
 * pixels, ce qui permet d'étaler le travail sur plusieurs images (préchargement).
 */
export function* groundChunkSteps(src: GroundSource, ccx: number, ccy: number): Generator<void, HTMLCanvasElement, void> {
  const ox = ccx * CHUNK;
  const oy = ccy * CHUNK;
  const img = new ImageData(CHUNK, CHUNK);
  const d = img.data;
  const seed = src.seed;
  const mapW = src.cols * TILE;
  const mapH = src.rows * TILE;
  // Terrain visible des tuiles autour du morceau, lu une fois (la déformation va jusqu'à ~30 px)
  const M = 3;
  const tx0 = Math.floor(ox / TILE) - M;
  const ty0 = Math.floor(oy / TILE) - M;
  const TW = CHUNK / TILE + M * 2;
  const tgrid = new Uint8Array(TW * TW);
  for (let j = 0; j < TW; j++)
    for (let i = 0; i < TW; i++) {
      const tx = Math.min(src.cols - 1, Math.max(0, tx0 + i));
      const ty = Math.min(src.rows - 1, Math.max(0, ty0 + j));
      tgrid[j * TW + i] = vis(src.terrainAt(tx, ty));
    }
  const tAt = (x: number, y: number) => {
    const i = Math.min(TW - 1, Math.max(0, Math.floor(x / TILE) - tx0));
    const j = Math.min(TW - 1, Math.max(0, Math.floor(y / TILE) - ty0));
    return tgrid[j * TW + i];
  };

  // Déformation basse fréquence calculée sur une grille de 4 px puis interpolée
  // (deux bruits fractals par pixel coûtaient l'essentiel de la génération).
  const G = 4;
  const GN = CHUNK / G + 1;
  const gwx = new Float32Array(GN * GN);
  const gwy = new Float32Array(GN * GN);
  for (let gy = 0; gy < GN; gy++)
    for (let gx = 0; gx < GN; gx++) {
      const x = (ox + gx * G) * 0.028;
      const y = (oy + gy * G) * 0.028;
      gwx[gy * GN + gx] = (fbm(x, y, seed + 1, 3) - 0.5) * 44;
      gwy[gy * GN + gx] = (fbm(x, y, seed + 2, 3) - 0.5) * 44;
    }
  const lerpGrid = (arr: Float32Array, px: number, py: number) => {
    const gx = px >> 2;
    const gy = py >> 2;
    const fx = (px & 3) / G;
    const fy = (py & 3) / G;
    const i = gy * GN + gx;
    const top = arr[i] + (arr[i + 1] - arr[i]) * fx;
    const bot = arr[i + GN] + (arr[i + GN + 1] - arr[i + GN]) * fx;
    return top + (bot - top) * fy;
  };

  for (let py = 0; py < CHUNK; py++) {
    const wy = oy + py;
    for (let px = 0; px < CHUNK; px++) {
      const wx = ox + px;
      const i = (py * CHUNK + px) * 4;
      if (wx >= mapW || wy >= mapH) {
        d[i + 3] = 0;
        continue;
      }
      // Déformation des frontières
      const warpX = lerpGrid(gwx, px, py) + (vnoise(wx * 0.2, wy * 0.2, seed + 3) - 0.5) * 4;
      const warpY = lerpGrid(gwy, px, py) + (vnoise(wx * 0.2, wy * 0.2, seed + 4) - 0.5) * 4;
      const tu = tAt(wx, wy);
      const sx = wx + warpX;
      const sy = wy + warpY;
      let t = tAt(sx, sy);
      const hard = tu === Ter.Stone || t === Ter.Stone || indoor(tu) || indoor(t);
      const bx = hard ? wx : sx;
      const by = hard ? wy : sy;
      if (hard) t = tu;
      const n2 = [tAt(bx + 2, by), tAt(bx - 2, by), tAt(bx, by + 2), tAt(bx, by - 2)];
      const below2 = n2[2];

      let c: RGB;
      let a = 255;
      if (t === Ter.Water) {
        // Eau : transparente, avec bande peu profonde et écume près des rives
        const near2 = n2.some((v) => v !== Ter.Water);
        const near5 = near2 || [tAt(bx + 5, by), tAt(bx - 5, by), tAt(bx, by + 5), tAt(bx, by - 5)].some((v) => v !== Ter.Water);
        if (near2 && bayer(wx, wy) > 0.35) {
          c = [232, 246, 255];
          a = 190;
        } else if (near5) {
          c = [120, 196, 226];
          a = 80;
        } else {
          d[i + 3] = 0;
          continue;
        }
      } else {
        const nearWater = n2.some((v) => v === Ter.Water);
        switch (t) {
          case Ter.Grass: {
            let v = fbm(wx * 0.035, wy * 0.035, seed + 7, 2) * 0.5 + vnoise(wx * 0.22, wy * 0.22, seed + 9) * 0.16 + fbm(wx * 0.006, wy * 0.006, seed + 13, 2) * 0.3 + 0.02;
            if (hash2(wx, wy, seed + 11) < 0.05) v += 0.2; // pointe de brin claire
            if (hash2(wx, wy - 1, seed + 11) < 0.05) v -= 0.22; // ombre sous la pointe
            if (below2 !== Ter.Grass && below2 !== Ter.Forest) v -= 0.25; // lèvre d'herbe au-dessus d'un chemin
            c = nearWater ? R.bank[ditherIndex(v, 3, wx, wy)] : R.grass[ditherIndex(v, 6, wx, wy)];
            break;
          }
          case Ter.Forest: {
            const v = fbm(wx * 0.05, wy * 0.05, seed + 17, 2) * 0.55 + vnoise(wx * 0.3, wy * 0.3, seed + 19) * 0.3;
            const leaf = fbm(wx * 0.09, wy * 0.09, seed + 23, 2);
            c = leaf > 0.58 ? R.litter[ditherIndex(v, 4, wx, wy)] : R.forest[ditherIndex(v, 5, wx, wy)];
            if (nearWater) c = R.bank[ditherIndex(v, 3, wx, wy)];
            break;
          }
          case Ter.Dirt: {
            let v = fbm(wx * 0.06, wy * 0.06, seed + 29, 2) * 0.55 + vnoise(wx * 0.4, wy * 0.4, seed + 31) * 0.25 + 0.08;
            if (hash2(wx, wy, seed + 37) < 0.012) v += 0.35;
            if (hash2(wx, wy - 1, seed + 37) < 0.012) v -= 0.35;
            // ornières légèrement plus sombres au centre du chemin
            c = R.dirt[ditherIndex(nearWater ? v - 0.3 : v, 5, wx, wy)];
            break;
          }
          case Ter.Sand: {
            const rip = Math.sin(wy * 0.42 + fbm(wx * 0.03, wy * 0.03, seed + 41, 2) * 9) * 0.1;
            const v = 0.5 + rip + (vnoise(wx * 0.5, wy * 0.5, seed + 43) - 0.5) * 0.25 - (nearWater ? 0.35 : 0);
            c = R.sand[ditherIndex(v, 5, wx, wy)];
            break;
          }
          case Ter.Mud: {
            const v = fbm(wx * 0.05, wy * 0.05, seed + 91, 2) * 0.6 + vnoise(wx * 0.3, wy * 0.3, seed + 93) * 0.25;
            const pud = fbm(wx * 0.025, wy * 0.025, seed + 95, 2);
            c = pud > 0.62 ? R.puddle[ditherIndex((pud - 0.62) * 4 + (hash2(wx, wy, 97) < 0.03 ? 0.6 : 0), 3, wx, wy)] : R.mud[ditherIndex(v, 5, wx, wy)];
            if (nearWater) c = R.bank[ditherIndex(v, 3, wx, wy)];
            break;
          }
          case Ter.Wood:
          case Ter.Wall:
          case Ter.Rug:
          case Ter.Void:
          case Ter.Cave:
          case Ter.Tiles:
          case Ter.Marble:
            c = indoorPixel(src, t, wx, wy, seed);
            break;
          case Ter.Stone:
          default: {
            c = cobble(wx, wy, seed);
            break;
          }
        }
      }
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
      d[i + 3] = a;
    }
    yield;
  }

  const [canvas, g] = makeCanvas(CHUNK, CHUNK);
  g.putImageData(img, 0, 0);

  // Ombres portées des objets (cuites dans le sol)
  for (const s of src.shadowsIn(ox - 64, oy - 64, ox + CHUNK + 64, oy + CHUNK + 64)) {
    g.drawImage(shadowSprite(s.rx, s.ry), Math.round(s.x - s.rx - ox), Math.round(s.y - s.ry - oy));
  }

  // Décor au sol, déterministe par tuile (déborde proprement sur les morceaux voisins)
  const t0x = Math.floor(ox / TILE) - 1;
  const t0y = Math.floor(oy / TILE) - 1;
  for (let ty = t0y; ty < t0y + CHUNK / TILE + 2; ty++)
    for (let tx = t0x; tx < t0x + CHUNK / TILE + 2; tx++) {
      if (tx < 0 || ty < 0 || tx >= src.cols || ty >= src.rows || src.occupied(tx, ty)) continue;
      const ter = src.terrainAt(tx, ty);
      const h = (k: number) => hash2(tx, ty, seed + 1000 + k);
      const place = (spr: HTMLCanvasElement, k: number) => {
        const x = tx * TILE + 3 + Math.floor(h(k) * (TILE - 6 - spr.width));
        const y = ty * TILE + 3 + Math.floor(h(k + 1) * (TILE - 6 - spr.height));
        g.drawImage(spr, x - ox, y - oy);
      };
      const D = decor();
      if (ter === Ter.Grass || ter === Ter.Meadow) {
        if (h(0) < 0.35) place(D.tufts[Math.floor(h(2) * D.tufts.length)], 3);
        const flowers = ter === Ter.Meadow ? 3 : h(5) < 0.08 ? 1 : 0;
        for (let k = 0; k < flowers; k++) place(D.flowers[Math.floor(h(10 + k) * D.flowers.length)], 20 + k * 3);
      } else if (ter === Ter.Dirt) {
        if (h(0) < 0.2) place(D.pebbles[Math.floor(h(2) * D.pebbles.length)], 3);
      } else if (ter === Ter.Forest) {
        if (h(0) < 0.3) place(D.ferns[Math.floor(h(2) * D.ferns.length)], 3);
        if (h(6) < 0.07) place(D.mushroom, 7);
      } else if (ter === Ter.Sand) {
        if (h(0) < 0.06) place(D.shell, 3);
      }
    }
  return canvas;
}

/** Sols et murs d'intérieur (vue de 3/4 : le mur a un dessus sombre et une façade). */
function indoorPixel(src: GroundSource, t: number, wx: number, wy: number, seed: number): RGB {
  const tx = Math.floor(wx / TILE);
  const ty = Math.floor(wy / TILE);
  const lx = wx - tx * TILE;
  const ly = wy - ty * TILE;
  const at = (dx: number, dy: number) => src.terrainAt(tx + dx, ty + dy);
  if (t === Ter.Void) return [7, 6, 13];
  if (t === Ter.Wall) {
    const th = src.theme ?? 'maison';
    const P = WALLS[th] ?? WALLS.maison;
    const below = at(0, 1);
    if (below !== Ter.Wall && below !== Ter.Void) {
      if (th === 'maison') {
        // façade : corniche, enduit, lambris, plinthe
        if (ly < 2) return R.panel[ly === 0 ? 3 : 1];
        if (ly < 17) {
          const v = 0.6 + (vnoise(wx * 0.4, wy * 0.4, seed + 81) - 0.5) * 0.2 - (ly < 5 ? 0.15 : 0);
          return R.plaster[ditherIndex(v, 4, wx, wy)];
        }
        if (ly === 17) return R.panel[3];
        if (ly >= TILE - 2) return R.panel[0];
        const px = wx % 16;
        let v = 0.5 + (px === 0 ? -0.4 : px === 1 ? 0.3 : 0) + (vnoise(wx * 0.15, wy * 0.6, seed + 83) - 0.5) * 0.2;
        if (ly === 18) v += 0.2;
        return R.panel[ditherIndex(v, 4, wx, wy)];
      }
      if (th === 'grotte') {
        // roche brute : facettes, fissures, ombre au pied
        const f = vnoise(wx * 0.18, wy * 0.12, seed + 71);
        let v = 0.35 + f * 0.5 - (ly / TILE) * 0.25 + (ly < 3 ? 0.2 : 0);
        if (Math.abs(vnoise(wx * 0.09, wy * 0.3, seed + 73) - 0.5) < 0.03) v -= 0.35;
        return P.face[ditherIndex(v, 5, wx, wy)];
      }
      // tour et sanctuaire : blocs appareillés
      const row = Math.floor(ly / 8);
      const bx = (wx + (row % 2) * 8) % 16;
      let v = 0.55 + (hash2(Math.floor((wx + (row % 2) * 8) / 16), Math.floor(wy / 8), seed + 75) - 0.5) * 0.25;
      if (ly % 8 === 0 || bx === 0) v -= 0.35;
      else if (ly % 8 === 1 || bx === 1) v += 0.15;
      if (th === 'tour' && ly > TILE - 9 && hash2(wx, wy >> 1, seed + 77) < 0.5) return P.trim[ditherIndex(v, 4, wx, wy)]; // mousse
      if (th === 'sanctuaire' && (ly === 2 || ly === 3)) return P.trim[ly === 2 ? 3 : 1]; // liseré doré
      return P.face[ditherIndex(v, 5, wx, wy)];
    }
    // dessus du mur
    const v = 0.5 + (hash2(wx >> 2, wy >> 2, seed + 85) - 0.5) * 0.3;
    const edgeBelow = ly >= TILE - 2 && below !== Ter.Wall;
    return edgeBelow ? P.top[2] : P.top[ditherIndex(v, 3, wx, wy)];
  }
  let c: RGB;
  if (t === Ter.Cave) {
    let v = 0.45 + fbm(wx * 0.06, wy * 0.06, seed + 61, 2) * 0.35 + (vnoise(wx * 0.4, wy * 0.4, seed + 63) - 0.5) * 0.15;
    if (hash2(wx, wy, seed + 65) < 0.015) v += 0.35;
    if (hash2(wx, wy - 1, seed + 65) < 0.015) v -= 0.3;
    c = R.cave[ditherIndex(v, 5, wx, wy)];
  } else if (t === Ter.Tiles || t === Ter.Marble) {
    const P2 = t === Ter.Tiles ? R.tiles : R.marble;
    const lx16 = wx % 16;
    const ly16 = wy % 16;
    let v = 0.55 + (hash2(wx >> 4, wy >> 4, seed + 67) - 0.5) * 0.2;
    if (t === Ter.Marble) {
      v += ((wx >> 4) + (wy >> 4)) % 2 ? -0.08 : 0.05;
      if (Math.abs(vnoise(wx * 0.12, wy * 0.05, seed + 69) - 0.5) < 0.02) v -= 0.3; // veines
    } else v += (vnoise(wx * 0.3, wy * 0.3, seed + 70) - 0.5) * 0.2;
    if (lx16 === 0 || ly16 === 0) v -= 0.35;
    else if (lx16 === 1 || ly16 === 1) v += 0.15;
    c = P2[ditherIndex(v, 5, wx, wy)];
  } else if (t === Ter.Rug) {
    // bordure dorée là où le tapis touche autre chose
    const border = (dx: number, dy: number, d: number) => at(dx, dy) !== Ter.Rug && d < 4;
    const b = border(-1, 0, lx) || border(1, 0, TILE - 1 - lx) || border(0, -1, ly) || border(0, 1, TILE - 1 - ly);
    if (b) c = R.rugGold[(lx + ly) % 3 === 0 ? 0 : 2];
    else {
      const dx = Math.abs(((wx + 8) % 16) - 8);
      const dy = Math.abs(((wy + 8) % 16) - 8);
      const motif = dx + dy;
      c = motif === 6 ? R.rugGold[1] : motif < 3 ? R.rug[3] : R.rug[ditherIndex(0.35 + (vnoise(wx * 0.3, wy * 0.3, seed) - 0.5) * 0.2, 4, wx, wy)];
    }
  } else {
    // parquet : lames horizontales de longueurs variables
    const row = Math.floor(wy / 8);
    const off = Math.floor(hash2(row, 3, seed) * 32);
    const plank = Math.floor((wx + off) / 40);
    const pl = (wx + off) % 40;
    let v = 0.55 + (hash2(plank, row, seed + 87) - 0.5) * 0.3 + (vnoise(wx * 0.08, wy * 0.9, seed + 89) - 0.5) * 0.25;
    if (wy % 8 === 0) v = 0.05;
    else if (wy % 8 === 1) v += 0.15;
    if (pl === 0) v -= 0.4;
    c = R.wood[ditherIndex(v, 5, wx, wy)];
  }
  // ombre portée du mur sur le sol
  if (at(0, -1) === Ter.Wall && ly < 8 && (ly < 4 || bayer(wx, wy) > 0.5)) c = c.map((k) => Math.round(k * 0.62)) as RGB;
  if (at(-1, 0) === Ter.Wall && lx < 4 && bayer(wx, wy) > 0.4) c = c.map((k) => Math.round(k * 0.75)) as RGB;
  return c;
}

/** Pavés irréguliers en rangées décalées, coins arrondis, chaque pierre ombrée en relief. */
function cobble(wx: number, wy: number, seed: number): RGB {
  const rowH = 7;
  const row = Math.floor(wy / rowH);
  const ly = wy - row * rowH;
  // largeurs variables : bornes de pierre tirées au hasard le long de la rangée
  const unit = 6;
  const base = Math.floor(wx / unit);
  let start = base;
  while (start > base - 3 && hash2(start, row, seed + 50) > 0.45) start--;
  let end = base + 1;
  while (end < base + 4 && hash2(end, row, seed + 50) > 0.45) end++;
  const x0 = start * unit + Math.floor(hash2(row, 7, seed) * 3);
  const sw = (end - start) * unit;
  const lx = wx - x0;
  const id = start * 131 + row;
  const tone = hash2(id, 1, seed + 53) * 0.34 - 0.17;
  let v = 0.56 + tone + (vnoise(wx * 0.6, wy * 0.6, seed + 57) - 0.5) * 0.14;
  const edgeX = lx <= 0 || lx >= sw;
  const corner = (lx <= 1 || lx >= sw - 1) && (ly === 0 || ly === rowH - 1);
  if (edgeX || ly === 0 || corner) return R.stone[0]; // joint
  if (ly === 1 || lx === 1) v += 0.26; // arête éclairée
  if (ly === rowH - 1 || lx === sw - 1) v -= 0.28; // arête ombrée
  const c = R.stone[ditherIndex(v, 5, wx, wy)];
  // légère teinte chaude ou froide par pierre
  const warm = hash2(id, 2, seed) - 0.5;
  return [c[0] + warm * 14, c[1] + warm * 4, c[2] - warm * 10].map((k) => Math.max(0, Math.min(255, Math.round(k)))) as RGB;
}

// ---------------------------------------------------------------- Ombres

const shadowCache = new Map<string, HTMLCanvasElement>();

/** Ombre elliptique bleu nuit, bord tramé (pas d'anticrénelage). */
export function shadowSprite(rx: number, ry: number): HTMLCanvasElement {
  rx = Math.max(2, Math.round(rx));
  ry = Math.max(1, Math.round(ry));
  const key = `${rx}x${ry}`;
  let c = shadowCache.get(key);
  if (c) return c;
  const p = new Painter(rx * 2 + 1, ry * 2 + 1);
  for (let y = 0; y <= ry * 2; y++)
    for (let x = 0; x <= rx * 2; x++) {
      const nx = (x - rx) / rx;
      const ny = (y - ry) / ry;
      const r = nx * nx + ny * ny;
      if (r > 1) continue;
      if (r > 0.65 && bayer(x, y) > 0.5) continue;
      p.set(x, y, [16, 20, 52], 92);
    }
  c = p.toCanvas();
  shadowCache.set(key, c);
  return c;
}

// ---------------------------------------------------------------- Décor au sol

interface DecorSet {
  tufts: HTMLCanvasElement[];
  flowers: HTMLCanvasElement[];
  pebbles: HTMLCanvasElement[];
  ferns: HTMLCanvasElement[];
  mushroom: HTMLCanvasElement;
  shell: HTMLCanvasElement;
}
let decorCache: DecorSet | null = null;

function decor(): DecorSet {
  if (decorCache) return decorCache;
  const G = ramp('#5d9b45', 6, 0.42);
  const tuft = (seed: number) => {
    const p = new Painter(9, 8);
    const blades = 3 + (seed % 3);
    for (let b = 0; b < blades; b++) {
      const x = 1 + Math.floor(hash2(b, seed, 1) * 7);
      const hgt = 3 + Math.floor(hash2(b, seed, 2) * 4);
      const lean = hash2(b, seed, 3) < 0.5 ? -1 : 1;
      for (let k = 0; k < hgt; k++) p.set(x + (k > hgt / 2 ? lean : 0), 7 - k, G[Math.min(5, 1 + Math.floor((k / hgt) * 4.5))]);
    }
    return p.toCanvas();
  };
  const flower = (petal: string, center: string) => {
    const P = ramp(petal, 3, 0.3);
    const C = ramp(center, 2, 0.2);
    const p = new Painter(7, 8);
    p.set(3, 4, G[1]);
    p.set(3, 5, G[1]);
    p.set(2, 6, G[2]);
    p.set(3, 6, G[1]);
    p.set(4, 7, G[2]);
    p.set(3, 0, P[2]);
    p.set(2, 1, P[1]);
    p.set(4, 1, P[2]);
    p.set(3, 2, P[0]);
    p.set(3, 1, C[1]);
    return p.toCanvas();
  };
  const pebble = (seed: number) => {
    const S = ramp('#8d8a92', 4, 0.4);
    const p = new Painter(6, 5);
    p.shadedEllipse(2.5 + hash2(seed, 0) * 0.5, 2.5, 2 + hash2(seed, 1), 1.6, S);
    p.outline(0.5);
    return p.toCanvas();
  };
  const fern = (seed: number) => {
    const F = ramp('#4c8a44', 4, 0.4);
    const p = new Painter(11, 8);
    for (let k = 0; k < 4; k++) {
      const ang = -Math.PI / 2 + (k - 1.5) * 0.55 + (hash2(k, seed) - 0.5) * 0.2;
      for (let r = 0; r < 6; r++) {
        const x = 5 + Math.cos(ang) * r;
        const y = 7 + Math.sin(ang) * r * 0.9;
        p.set(Math.round(x), Math.round(y), F[Math.min(3, 1 + (r >> 1))]);
      }
    }
    return p.toCanvas();
  };
  const mushroom = (() => {
    const p = new Painter(7, 7);
    p.rect(3, 3, 1, 3, [230, 220, 200]);
    p.shadedEllipse(3.5, 2.5, 3, 2, ramp('#c44a3a', 4, 0.4));
    p.set(2, 1, [255, 240, 230]);
    p.set(4, 2, [255, 240, 230]);
    p.outline(0.5);
    return p.toCanvas();
  })();
  const shell = (() => {
    const p = new Painter(5, 4);
    p.shadedEllipse(2.5, 2, 2, 1.6, ramp('#f0d8d0', 3, 0.3));
    p.outline(0.6);
    return p.toCanvas();
  })();
  decorCache = {
    tufts: [0, 1, 2, 3, 4, 5].map(tuft),
    flowers: [
      flower('#f2f0ff', '#ffd23f'),
      flower('#ffd6ec', '#ffe680'),
      flower('#9fb8ff', '#ffffff'),
      flower('#ffe066', '#c8641e'),
    ],
    pebbles: [0, 1, 2].map(pebble),
    ferns: [0, 1, 2].map(fern),
    mushroom,
    shell,
  };
  return decorCache;
}

// ---------------------------------------------------------------- Eau animée

export const WATER_TILE = 128;
export const WATER_FRAMES = 8;
let waterFrames: HTMLCanvasElement[] | null = null;

/** Huit images de 64×64 tuilables, en boucle parfaite. */
export function getWaterFrames(): HTMLCanvasElement[] {
  if (waterFrames) return waterFrames;
  const W = ramp('#2c64a8', 6, 0.42);
  const S = WATER_TILE;
  waterFrames = [];
  for (let f = 0; f < WATER_FRAMES; f++) {
    const t = f / WATER_FRAMES;
    const p = new Painter(S, S);
    const mixT = (1 - Math.cos(Math.PI * 2 * t)) / 2;
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const a = vnoiseTiled(x / 8, y / 8, S / 8, 61);
        const b = vnoiseTiled(x / 8, y / 8, S / 8, 67);
        const big = vnoiseTiled(x / 16, y / 16, S / 16, 71);
        let v = 0.3 + (a * (1 - mixT) + b * mixT) * 0.25 + big * 0.2;
        const wave = Math.sin(Math.PI * 2 * (y / 16 + 0.15 * Math.sin(Math.PI * 2 * (x / 64 + t)) + t) + big * 9 + a * 3);
        const broken = vnoiseTiled(x / 4, y / 4, S / 4, 73 + (f % 2));
        if (wave > 0.94 && broken > 0.45) v += 0.3;
        else if (wave > 0.82 && broken > 0.6) v += 0.1;
        p.set(x, y, W[ditherIndex(v, 6, x, y)]);
      }
    waterFrames.push(p.toCanvas());
  }
  return waterFrames;
}
