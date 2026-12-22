import { bayer, ditherIndex, fbm, hash2, makeCanvas, mix, ramp, type RGB, vnoise } from './pixel';

/**
 * Décors de combat « 32 bits » : ciel en bandes tramées, deux plans de silhouettes,
 * sol en perspective (bandes de plus en plus larges vers le bas) et touffes à l'échelle.
 */
export type BackdropKind = 'lisiere' | 'plaine' | 'cercle' | 'grotte' | 'marais' | 'tour' | 'cote' | 'sanctuaire';

interface Look {
  sky: [string, string];
  far: string;
  near: string;
  ground: string;
  trees: boolean;
  stones: boolean;
  /** Voûte rocheuse avec stalactites à la place du ciel. */
  cave?: boolean;
  /** Colonnes au loin (couleur). */
  pillars?: string;
  /** Mer à l'horizon. */
  sea?: boolean;
  /** Flaques d'eau au sol. */
  puddles?: boolean;
  /** Pas de chemin central. */
  noPath?: boolean;
  /** Pas de touffes d'herbe. */
  bare?: boolean;
  /** Dalles régulières au sol. */
  tiles?: boolean;
}

const LOOKS: Record<BackdropKind, Look> = {
  plaine: { sky: ['#1c2460', '#c88a7a'], far: '#3a4a7a', near: '#2a3a52', ground: '#5d8a45', trees: false, stones: false },
  lisiere: { sky: ['#141c4a', '#8a7aa8'], far: '#2a3a5a', near: '#1a2a36', ground: '#4f7a40', trees: true, stones: false },
  cercle: { sky: ['#10163a', '#6a6aa0'], far: '#262e52', near: '#18202e', ground: '#556e48', trees: true, stones: true },
  grotte: { sky: ['#07070f', '#1e2a44'], far: '#2a3048', near: '#161a28', ground: '#4e5466', trees: false, stones: false, cave: true, noPath: true, bare: true },
  marais: { sky: ['#121c30', '#6a8a7a'], far: '#2a4040', near: '#1a2a28', ground: '#4f6a44', trees: true, stones: false, puddles: true, noPath: true },
  tour: { sky: ['#0a1424', '#3a5a70'], far: '#24384a', near: '#142230', ground: '#56707a', trees: false, stones: false, pillars: '#6a8a90', noPath: true, bare: true, tiles: true, puddles: true },
  cote: { sky: ['#1a2a5a', '#e0a888'], far: '#3a5a8a', near: '#2a3a4a', ground: '#c8b088', trees: false, stones: false, sea: true, noPath: true },
  sanctuaire: { sky: ['#0c0a1e', '#4a3a6a'], far: '#2a2442', near: '#18142a', ground: '#8a84a0', trees: false, stones: false, pillars: '#b0a8c8', noPath: true, bare: true, tiles: true },
};

const cache = new Map<string, HTMLCanvasElement>();

export function backdrop(kind: BackdropKind, w: number, h: number): HTMLCanvasElement {
  const key = `${kind}${w}x${h}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const L = LOOKS[kind];
  const [c, g] = makeCanvas(w, h);
  const img = g.createImageData(w, h);
  const d = img.data;
  // en portrait, l'horizon remonte : les créatures se tiennent sur le sol, pas dans le ciel
  const horizon = Math.round(h * (h > w * 1.1 ? 0.17 : 0.42));
  const skyA: RGB = hexRGB(L.sky[0]);
  const skyB: RGB = hexRGB(L.sky[1]);
  const G = ramp(L.ground, 6, 0.42);
  const far = hexRGB(L.far);
  const near = hexRGB(L.near);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let col: RGB;
      if (y < horizon) {
        // ciel : 10 bandes, tramées à la jonction
        const k = y / horizon;
        const band = Math.floor(k * 10 + (bayer(x, y) - 0.5) * 0.6) / 10;
        col = mix(skyA, skyB, Math.max(0, Math.min(1, band)));
        // plans de collines/arbres
        const hillFar = horizon - 18 - fbm(x * 0.012, 0, 31, 3) * 40;
        let nearTop = horizon - 6 - fbm(x * 0.02, 5, 37, 3) * 26;
        if (L.trees) {
          // cimes pointues de conifères
          const tx = x % 22;
          nearTop -= Math.max(0, 22 - Math.abs(tx - 11) * 2) * (hash2(Math.floor(x / 22), 3, 41) > 0.3 ? 1.3 : 0.4);
        }
        if (L.cave) {
          // voûte : stalactites qui pendent du plafond
          const sx = x % 14;
          const len = (hash2(Math.floor(x / 14), 7, 43) * 0.5 + 0.1) * horizon * (1 - Math.abs(sx - 7) / 7);
          if (y < len) col = mix(near, far, (y / Math.max(1, len)) * 0.6);
          if (y > horizon - 14 - fbm(x * 0.03, 2, 33, 3) * 20) col = far;
        } else if (L.sea) {
          if (y > horizon - 16) {
            const wave = Math.sin(x * 0.09 + Math.floor(y / 3) * 2.3) > 0.93 ? 0.4 : 0;
            col = mix(far, skyB, 0.15 + wave + (y - horizon + 16) / 60);
          }
        } else {
          if (y > hillFar) col = mix(far, skyB, 0.25);
          if (y > nearTop) col = near;
        }
      } else {
        // sol en perspective
        const z = (y - horizon) / (h - horizon); // 0 horizon … 1 premier plan
        const wx = (x - w / 2) / (0.15 + z) / 4;
        const wz = 1 / (0.05 + z) * 6;
        let v = 0.35 + z * 0.4 + (fbm(wx * 0.08, wz * 0.08, 51, 2) - 0.5) * 0.4 + (vnoise(x * 0.3, y * 0.6, 53) - 0.5) * 0.1;
        if (z < 0.08) v -= 0.25; // brume à l'horizon
        if (L.tiles) {
          const tz = Math.floor(wz * 0.6);
          const tx = Math.floor(wx * 0.12);
          if ((tx + tz) % 2 === 0) v += 0.08;
          if (Math.abs(wx * 0.12 - Math.round(wx * 0.12)) < 0.04 + z * 0.02) v -= 0.18;
        }
        col = G[ditherIndex(v, 6, x, y)];
        if (L.puddles && fbm(wx * 0.05, wz * 0.05, 71, 2) > 0.62) col = mix(col, [70, 110, 140], 0.6 + (bayer(x, y) - 0.5) * 0.2);
        // chemin central clair
        if (Math.abs(x - w / 2) < (40 + z * 160) * (0.8 + vnoise(z * 10, 0, 59) * 0.3) && kind !== 'cercle' && !L.noPath)
          col = mix(col, [168, 130, 88], 0.35 + z * 0.2);
      }
      d[i] = col[0];
      d[i + 1] = col[1];
      d[i + 2] = col[2];
      d[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  // touffes d'herbe à l'échelle de la profondeur
  for (let k = 0; k < (L.bare ? 0 : 160); k++) {
    const z = hash2(k, 1, 61) ** 0.7;
    const y = Math.round(horizon + 6 + z * (h - horizon - 6));
    const x = Math.round(hash2(k, 2, 61) * w);
    const s = 1 + Math.round(z * 3);
    g.fillStyle = `rgb(${G[1].join(',')})`;
    for (let b = -1; b <= 1; b++) g.fillRect(x + b * s, y - 2 * s - (b === 0 ? s : 0), Math.max(1, s - 1), 2 * s + (b === 0 ? s : 0));
    g.fillStyle = `rgb(${G[4].join(',')})`;
    g.fillRect(x, y - 3 * s, Math.max(1, s - 1), s);
  }
  // menhirs du cercle de pierres
  if (L.stones) {
    const S = ramp('#7a7884', 5, 0.42);
    for (let k = 0; k < 5; k++) {
      const z = 0.1 + (k % 2) * 0.12;
      const y = Math.round(horizon + z * (h - horizon));
      const x = Math.round(w * (0.1 + k * 0.2));
      const sw = Math.round(10 + z * 30);
      const sh = Math.round(30 + z * 70);
      for (let yy = 0; yy < sh; yy++)
        for (let xx = 0; xx < sw; xx++) {
          const taper = yy < 6 ? Math.abs(xx - sw / 2) > sw / 2 - yy : false;
          if (taper) continue;
          const v = 0.7 - (xx / sw) * 0.5 + (hash2(xx >> 1, yy >> 1, k) - 0.5) * 0.2;
          const cc = S[ditherIndex(v, 5, xx, yy)];
          g.fillStyle = `rgb(${cc.join(',')})`;
          g.fillRect(x + xx, y - sh + yy, 1, 1);
        }
    }
  }
  // colonnes (tour, sanctuaire)
  if (L.pillars) {
    const P = ramp(L.pillars, 5, 0.42);
    for (let k = 0; k < 4; k++) {
      const x0 = Math.round(w * (0.08 + k * 0.28));
      const pw = Math.max(8, Math.round(w * 0.04));
      // la troisième colonne est brisée : plus courte, sommet en biseau
      const top = Math.round(horizon * (k === 2 ? 0.5 : 0.15));
      for (let y = top; y < horizon + 4; y++)
        for (let xx = 0; xx < pw; xx++) {
          if (k === 2 && y - top < (pw - xx) * 0.6) continue;
          const v = 0.75 - (xx / pw) * 0.55 + (bayer(xx, y) - 0.5) * 0.1;
          g.fillStyle = `rgb(${P[ditherIndex(v, 5, xx, y)].join(',')})`;
          g.fillRect(x0 + xx, y, 1, 1);
        }
    }
  }
  cache.set(key, c);
  return c;
}

function hexRGB(hx: string): RGB {
  const v = parseInt(hx.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
