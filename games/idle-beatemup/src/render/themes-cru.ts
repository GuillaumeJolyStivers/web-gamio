// Décor : 4. Comptoir cru : bois blond veiné, laque indigo et rouge, glace et vivier
// (voir le mode d'emploi en tête de themes.ts).
//
// Exporte aussi les accessoires communs aux quatre salles de l'izakaya (lanternes de
// papier, bols laqués, rideaux à pans, parquet). Taverne générique, aucun lieu réel,
// aucun texte ni symbole : motifs abstraits.

import type { Scene } from '@babylonjs/core/scene';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Deco, Theme } from './themes';
import type { Shape, V3 } from './lowpoly';
import { AVANT, MUR, bloc, bruit, enduit, faces, fois, melange, nappe, plateau, rgb, tour, tube, veine, type Teinte } from './decor-outils';

export const LEN = 8;

// --- Accessoires communs aux salles de l'izakaya --------------------------------------

/** Parquet ciré à lames longues, veiné ; une tuile de 4 m. */
export function parquet(scene: Scene, tons: string[], joint: string, lames = 12): Texture {
  const px = 512;
  const cols = tons.map(rgb);
  const cj = rgb(joint);
  const data = new Uint8Array(px * px * 4);
  const h = px / lames;
  for (let y = 0; y < px; y++) {
    const row = Math.floor(y / h);
    const ly = y - row * h;
    const dec = bruit(row * 7.3, 2.1) * px;
    for (let x = 0; x < px; x++) {
      const sx = (x + dec) % px;
      const lame = Math.floor(sx / (px / 2));
      const lx = sx - (lame * px) / 2;
      const c = veine(cols, (x + lame * 900 + row * 131) / 128, (y + row * 61) / 190);
      const bord = Math.min(ly + 0.5, h - ly - 0.5, lx + 0.5, px / 2 - lx - 0.5);
      const j = Math.min(1, Math.max(0, 2.2 - bord));
      // Chant clair en haut de lame, nuance d'une lame à l'autre, reflet de cire.
      const k = 1 + (bruit(row * 3.7, lame * 9.1) - 0.5) * 0.18 + Math.max(0, 1 - ly / 5) * 0.07 + Math.max(0, 1 - Math.abs(ly / h - 0.4) * 4) * 0.035;
      const i = (y * px + x) * 4;
      for (let n = 0; n < 3; n++) data[i + n] = Math.min(255, 255 * (c[n] * k * (1 - j) + cj[n] * j));
      data[i + 3] = 255;
    }
  }
  const tex = RawTexture.CreateRGBATexture(data, px, px, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.WRAP_ADDRESSMODE;
  return tex;
}

/** Volume tourné dont chaque sommet est peint (cuivre, céramique, papier). */
export function tourPeint(
  s: Shape, p: V3, profil: [number, number][], seg: number, teinte: Teinte, lustre = 0,
): void {
  nappe(
    s, seg, profil.length,
    (i, j) => {
      const a = (i / seg) * Math.PI * 2;
      return [p[0] + Math.cos(a) * profil[j][0], p[1] + profil[j][1], p[2] + Math.sin(a) * profil[j][0]];
    },
    teinte,
    { boucle: true, lustre, dedans: (q) => [p[0], q[1], p[2]] },
  );
}

/** Lanterne de papier à cerceaux, éclairée de l'intérieur ; `p` = son centre. */
export function papier(s: Shape, g: Shape, p: V3, k: number, coeur: string, bord: string, len: number): void {
  const c = rgb(coeur);
  const b = rgb(bord);
  const profil: [number, number][] = [];
  for (let j = 0; j <= 8; j++) {
    const u = j / 8;
    const ventre = 0.17 + 0.16 * Math.sin(Math.PI * (0.08 + u * 0.84));
    profil.push([ventre * k * (j % 2 ? 1 : 0.95), (u - 0.5) * 0.74 * k]);
  }
  tourPeint(g, p, profil, 10, (q, i, j) => {
    const haut = Math.abs((q[1] - p[1]) / (0.37 * k));
    const cote = Math.abs(Math.sin((i / 10) * Math.PI * 2 + 0.4));
    const lum = Math.min(1, haut * 0.75 + (1 - cote) * 0.3);
    return fois(melange(c, b, lum), j % 2 ? 1 : 0.84);
  });
  // Chapeaux laqués, liseré de laiton, fil et pompon.
  for (const sens of [-1, 1]) {
    tour(s, [p[0], p[1] + sens * 0.37 * k, p[2]], [[0.2 * k, -0.05 * k, '#140e0c'], [0.19 * k, 0.05 * k, '#3a2a26']], 10, { lustre: 0.7 });
    tour(s, [p[0], p[1] + sens * 0.32 * k, p[2]], [[0.215 * k, -0.012, '#b8883a'], [0.215 * k, 0.012, '#f0c468']], 10, { lustre: 0.8 });
  }
  s.box(0.022, len, 0.022, { color: '#1a1412', pos: [p[0], p[1] + 0.42 * k + len / 2, p[2]], shade: 0 });
  s.cyl(0.18 * k, 0.03 * k, 0.11 * k, 6, { color: '#8a1e18', top: '#c83a2a', pos: [p[0], p[1] - 0.53 * k, p[2]] });
}

/** Lanternes suspendues en un seul maillage qui se balance (un appel de dessin). */
export function lanternes(d: Deco, liste: [number, number, number, number][], coeur: string, bord: string, halo = '#ff9a3a'): void {
  const top = 6.2;
  const z0 = liste[0][2];
  d.move('flap', [0, top, z0], (s, g) => {
    for (const [x, y, z, k] of liste) papier(s, g, [x, y - top, z - z0], k, coeur, bord, top - y - 0.42 * k);
  });
  for (const [x, , z, k] of liste) d.lueur(x, z - 0.5, 1.1 * k, 0.8 * k, halo, 0.14);
}

/** Bol laqué ou émaillé : pied, panse, lèvre, intérieur visible (`n` empilés). */
export function bol(s: Shape, x: number, y: number, z: number, d: number, color: string, levre: string, n = 1, dedans = color): void {
  const r = d / 2;
  for (let k = 0; k < n; k++) {
    const yy = y + k * d * 0.19;
    const haut = k === n - 1;
    const profil: [number, number, string][] = [
      [r * 0.44, 0, color], [r * 0.46, d * 0.05, color], [r * 0.82, d * 0.16, color], [r, d * 0.38, color],
      [r * 1.03, d * 0.43, levre], [r * 0.9, d * 0.42, levre],
    ];
    if (haut) profil.push([r * 0.72, d * 0.24, dedans], [0.001, d * 0.19, dedans]);
    tour(s, [x, yy, z], profil, 11, { lustre: 0.62 });
  }
}

/** Rideau court à pans plissés, bande claire ondée et pastilles ; il ondule. */
export function rideaux(d: Deco, x: number, y: number, z: number, n: number, tissu: string, motif: string, h = 0.95): void {
  const w = 0.56;
  tube(d.s, [x - (n * w) / 2 - 0.2, y + 0.05, z], [x + (n * w) / 2 + 0.2, y + 0.05, z], 0.035, '#5a3a20', 0.4, 6);
  for (const k of [-1, 1]) d.s.ball(0.11, { color: '#c89848', pos: [x + k * ((n * w) / 2 + 0.22), y + 0.05, z] });
  const c = rgb(tissu);
  const m = rgb(motif);
  d.move('flap', [x, y, z], (s) => {
    for (let k = 0; k < n; k++) {
      const px = (k - (n - 1) / 2) * w;
      const pli = (u: number, v: number) => Math.sin(u * Math.PI * 3 + k * 1.3) * 0.05 * (0.25 + 0.75 * v);
      // Rangs serrés autour de la bande imprimée, pour un bord net.
      const vs = [0, 0.3, 0.66, 0.69, 0.79, 0.82, 0.87, 0.89, 0.93, 1];
      nappe(
        s, 5, vs.length,
        (i, j) => {
          const u = i / 4;
          const v = vs[j];
          return [px + (u - 0.5) * (w - 0.04) * (0.95 + 0.05 * v), -v * h - (j === vs.length - 1 ? Math.sin(u * Math.PI) * 0.035 : 0), pli(u, v)];
        },
        (_p, i, j) => {
          const bande = j === 3 || j === 4 || j === 6 || j === 7;
          const creux = Math.sin((i / 4) * Math.PI * 3 + k * 1.3);
          return fois(bande ? m : c, (0.95 - creux * 0.22) * (1.14 - 0.26 * vs[j]));
        },
        { double: true, dedans: (p) => [p[0], p[1], p[2] + 1] },
      );
      // Œillet cousu sur la tringle et emblème abstrait (trois points).
      s.box(0.09, 0.12, 0.09, { color: tissu, pos: [px, 0.03, 0], shade: 0.3 });
      for (const [dx, dy] of [[0, 0.05], [-0.055, -0.045], [0.055, -0.045]]) {
        s.cyl(0.012, 0.085, 0.085, 7, { color: motif, pos: [px + dx, -h * 0.36 + dy, pli(0.5 + dx / w, 0.36) - 0.022], rot: [Math.PI / 2, 0, 0], shade: 0.1 });
      }
    }
  });
}

/** Tonnelet à douelles bombées, cerclé de bambou tressé. */
export function tonnelet(s: Shape, x: number, y: number, z: number, r = 0.3): void {
  const h = r * 2;
  const bois = [rgb('#9a6a34'), rgb('#c8965a'), rgb('#b07c42')];
  const rayon = (u: number) => r * (0.84 + 0.18 * Math.sin(Math.PI * u));
  tourPeint(s, [x, y, z], [0, 0.18, 0.5, 0.82, 1].map((u) => [rayon(u), u * h] as [number, number]), 14,
    (q, i) => fois(veine(bois, q[1], i * 0.37), i % 2 ? 0.86 : 1.04), 0.25);
  tour(s, [x, y + h, z], [[r * 0.84, 0, '#c8965a'], [r * 0.6, -0.025, '#a87840'], [0.001, -0.025, '#d8ac70']], 14, { lustre: 0.25 });
  for (const u of [0.16, 0.3, 0.84]) {
    const q = rayon(u) + 0.008;
    tour(s, [x, y + u * h, z], [[q - 0.006, -0.028, '#4a3018'], [q + 0.012, 0, '#8a6430'], [q - 0.006, 0.028, '#5a3c1c']], 14, { lustre: 0.3 });
  }
}

/** Sous-poutre : poutre veinée à chevilles, sur toute la largeur. */
export function poutre(s: Shape, y: number, h: number, z: number, tons: string[]): void {
  plateau(s, 0, LEN, y + h / 2, z, MUR, h, { tons, lustre: 0.3, lame: 8 });
  for (const x of [0.35, 4, 7.65]) {
    bloc(s, [x, y, z - 0.012], 0.14, 0.14, 0.03, { color: '#3a2414', top: '#6a4426', lustre: 0.4 });
  }
}

// --- 4. Comptoir cru -----------------------------------------------------------------

const BOIS = ['#6a4022', '#8a5a30', '#5a341a'];
const BLOND = ['#d0a870', '#e2c08c', '#b88a54'];

/** Cloison de planches blondes verticales, à joints creux. */
function cloison(s: Shape): void {
  const tons = BLOND.map(rgb);
  const w = 0.5;
  for (let k = 0; k < 16; k++) {
    const x = k * w;
    const nuance = 0.92 + bruit(k * 7.1, 3) * 0.16;
    nappe(
      s, 5, 9,
      (i, j) => [x + [0, 0.03, w / 2, w - 0.03, w][i], 0.8 + j * 0.55, MUR + (i === 0 || i === 4 ? 0.03 : 0)],
      (p, i) => fois(veine(tons, p[1] * 0.45 + k * 3.1, p[0] * 0.55), (i === 0 || i === 4 ? 0.55 : i === 1 ? 1.08 : 1) * nuance),
      { lustre: 0.2, dedans: (p) => [p[0], p[1], p[2] + 1] },
    );
  }
}

/** Comptoir : plinthe en retrait, façade à tasseaux, filet indigo, plateau épais. */
function comptoir(s: Shape): void {
  bloc(s, [4, 0.07, 2.42], 8, 0.14, 0.3, { color: '#1c100a', c: 0.02 });
  enduit(s, 0, 8, 0.12, 0.92, 2.3, (x, y) => fois(rgb('#3a2212'), 0.8 + y * 0.3 + bruit(x * 6, y) * 0.1), 0.8);
  for (let k = 0; k < 20; k++) {
    bloc(s, [0.2 + k * 0.4, 0.5, 2.25], 0.24, 0.72, 0.09, { color: k % 3 ? '#6e4424' : '#7a4c2a', top: '#96643a', c: 0.028, lustre: 0.3 });
  }
  bloc(s, [4, 0.87, 2.2], 8, 0.07, 0.14, { color: '#1c3054', top: '#34548a', lustre: 0.75 });
  plateau(s, 0, LEN, 1.02, 2.07, 3.36, 0.11, { tons: ['#b88c58', '#caa06c', '#a07444'], lustre: 0.45 });
}

/** Poisson sculpté (vers +X), peint dos foncé et ventre clair. */
function poisson(g: Shape, k: number, dos: string, ventre: string): void {
  const a = rgb(dos);
  const b = rgb(ventre);
  const prof: [number, number][] = [[-0.21, 0.02], [-0.14, 0.05], [-0.04, 0.105], [0.07, 0.115], [0.15, 0.085], [0.21, 0.04], [0.235, 0.004]];
  nappe(
    g, 10, prof.length,
    (i, j) => {
      const t = (i / 10) * Math.PI * 2;
      return [prof[j][0] * k, Math.sin(t) * prof[j][1] * k, Math.cos(t) * prof[j][1] * 0.42 * k];
    },
    (p, _i, j) => {
      const v = p[1] / (0.115 * k);
      const raie = j === 3 ? 0.88 : 1;
      return fois(melange(b, a, 0.5 + v * 0.9), raie * (1 + Math.max(0, v - 0.3) * 0.1));
    },
    { boucle: true, dedans: (p) => [p[0], 0, 0] },
  );
  const voile = (pts: [number, number][], z = 0): void => {
    g.extrude(pts.map(([x, y]) => [x * k, y * k]), 0.012 * k, { color: dos, top: ventre, pos: [0, 0, z], shade: 0 });
  };
  voile([[-0.18, 0], [-0.34, 0.14], [-0.3, 0.01]]);
  voile([[-0.18, 0], [-0.3, -0.01], [-0.34, -0.12]]);
  voile([[-0.08, 0.085], [-0.04, 0.19], [0.08, 0.1]]);
  voile([[0.02, -0.04], [-0.06, -0.12], [-0.04, -0.03]], -0.05 * k);
  for (const [d, c, dz] of [[0.052, '#f4f0e4', 0.04], [0.03, '#101418', 0.052]] as const) {
    g.ball(d * k, { color: c, pos: [0.13 * k, 0.022 * k, -dz * k], scale: [1, 1, 0.5], shade: 0 });
  }
  g.ball(0.011 * k, { color: '#ffffff', pos: [0.138 * k, 0.032 * k, -0.062 * k], shade: 0 });
}

/** Vivier : eau en profondeur, rochers, algues, poissons, bulles, vitre et cadre. */
function vivier(d: Deco, x: number): void {
  const s = d.s;
  const g = d.g;
  const y = 2.28;
  const w = 3.3;
  const h = 1.7;
  const fond = rgb('#082c48');
  const clair = rgb('#3a9cb4');
  // Eau : dégradé, rais de lumière obliques tombant de la surface.
  enduit(g, x - w / 2, x + w / 2, y - h / 2, y + h / 2, 3.3, (px, py) => {
    const v = (py - (y - h / 2)) / h;
    const rai = Math.max(0, Math.sin((px - py * 0.55) * 5.3) * Math.sin((px - py * 0.4) * 2.1 + 1)) * v * v;
    const bords = 1 - Math.min(1, Math.abs(px - x) / (w / 2)) ** 3 * 0.35;
    return fois(melange(melange(fond, clair, v * v), rgb('#bdf0ee'), rai * 0.55), bords);
  }, 0.17);
  // Surface qui miroite.
  nappe(g, 34, 2, (i, j) => [x - w / 2 + (i * w) / 33, y + h / 2 - 0.13 + Math.sin(i * 1.1) * 0.022 - j * 0.035, 3.24],
    (_p, i) => melange(rgb('#a8e8f0'), rgb('#f0ffff'), 0.5 + 0.5 * Math.sin(i * 2.3)), { dedans: (p) => [p[0], p[1], 4] });
  // Gravier, rochers moussus, algues.
  for (let k = 0; k < 26; k++) {
    const c = ['#a89060', '#706858', '#c8b488', '#54605c'][k % 4];
    g.ball(0.11 + bruit(k, 1) * 0.08, { color: c, pos: [x - w / 2 + 0.1 + k * ((w - 0.2) / 25), y - h / 2 + 0.08 + bruit(k, 5) * 0.04, 3.22 - (k % 3) * 0.015], scale: [1.2, 0.65, 0.5], shade: 0.45 });
  }
  for (const [dx, r] of [[-1.1, 0.46], [-0.86, 0.3], [1.22, 0.4]]) {
    g.ball(r, { color: '#1c3438', top: '#5a8478', pos: [x + dx, y - h / 2 + 0.16, 3.24], scale: [1.15, 0.85, 0.35], shade: 0.4 });
  }
  for (const [dx, lg, ph] of [[-1.42, 1.1, 0], [-1.28, 0.75, 2], [-0.7, 0.55, 4], [1.0, 0.7, 1], [1.45, 1.2, 3], [0.82, 0.4, 5]]) {
    const bas = y - h / 2 + 0.08;
    const vert = rgb('#0e5a40');
    const tendre = rgb('#7ac850');
    nappe(g, 2, 8, (i, j) => {
      const u = j / 7;
      return [x + dx + Math.sin(u * 4 + ph) * 0.08 * u + (i - 0.5) * 0.1 * (1 - u * u * 0.9), bas + u * lg, 3.2];
    }, (p, i) => fois(melange(vert, tendre, (p[1] - bas) / lg), i ? 1.1 : 0.85), { dedans: (p) => [p[0], p[1], 4] });
  }
  // Trois poissons : deux nageurs, un au repos près des rochers.
  d.move('swim', [x - 0.2, y + 0.2, 3.16], (_m, mg) => poisson(mg, 1.35, '#c8401a', '#ffc060'), 0.95);
  d.move('swim', [x + 0.3, y - 0.3, 3.15], (_m, mg) => {
    poisson(mg, 1.05, '#486878', '#e8f0e8');
  }, 0.9);
  d.move('bubble', [x - 0.55, y - 0.66, 3.17], (_m, mg) => {
    for (let i = 0; i < 4; i++) {
      const r = 0.075 - i * 0.012;
      mg.ball(r, { color: '#7ac8d8', top: '#f0ffff', pos: [Math.sin(i * 2) * 0.06, i * 0.14, 0], scale: [1, 1, 0.4], shade: 0 });
    }
  }, 1.1);
  // Reflets sur la vitre.
  for (const [dx, l] of [[-0.55, 0.07], [-0.42, 0.025], [0.95, 0.04]]) {
    faces(g, [{ p: [[x + dx - 0.3, y - 0.55, 3.12], [x + dx - 0.3 + l * 0.35, y - 0.55, 3.12], [x + dx + 0.3 + l * 0.35, y + 0.55, 3.12], [x + dx + 0.3, y + 0.55, 3.12]], c: [rgb('#3a8aa0'), rgb('#3a8aa0'), rgb('#c8f4f4'), rgb('#c8f4f4')] }]);
  }
  // Cadre de bois sombre, équerres de cuivre, couvercle et socle.
  for (const k of [-1, 1]) bloc(s, [x + k * (w / 2 + 0.07), y, 3.2], 0.16, h + 0.1, 0.34, { color: '#4a2a14', top: '#7a4c28', c: 0.035, lustre: 0.45 });
  plateau(s, x - w / 2 - 0.19, x + w / 2 + 0.19, y + h / 2 + 0.16, 3.0, MUR, 0.16, { tons: BOIS, lustre: 0.45, lame: 6 });
  plateau(s, x - w / 2 - 0.19, x + w / 2 + 0.19, y - h / 2, 2.96, MUR, 0.16, { tons: BOIS, lustre: 0.45, lame: 6 });
  for (const k of [-1, 1]) for (const j of [-1, 1]) {
    bloc(s, [x + k * (w / 2 + 0.07), y + j * (h / 2 - 0.04), 3.02], 0.2, 0.2, 0.03, { color: '#8a5024', top: '#d8904c', lustre: 0.8 });
    s.ball(0.045, { color: '#f0b870', pos: [x + k * (w / 2 + 0.07), y + j * (h / 2 - 0.04), 2.99] });
  }
  d.lueur(x, 1.6, 1.9, 0.7, '#3ac0e0', 0.16);
}

/** Coquillage en éventail côtelé, dressé. */
function coquille(s: Shape, x: number, y: number, z: number, r: number, color: string): void {
  const c = rgb(color);
  nappe(s, 13, 4, (i, j) => {
    const t = 0.25 + (i / 12) * (Math.PI - 0.5);
    const u = j / 3;
    const cote = i % 2 ? 1 : 0.9;
    return [x + Math.cos(t) * r * u * cote, y + Math.sin(t) * r * u * cote * 0.8, z - Math.sin(u * Math.PI * 0.8) * r * 0.25 - (i % 2) * 0.015 * u];
  }, (_p, i, j) => fois(c, (i % 2 ? 1.1 : 0.82) * (0.8 + j * 0.09)), { lustre: 0.55, double: true, dedans: (p) => [p[0], p[1], p[2] + 1] });
}

/** Crevette : corps arqué annelé, queue en éventail. */
function crevette(s: Shape, x: number, y: number, z: number): void {
  const pts: V3[] = [[x - 0.14, y, z], [x - 0.09, y + 0.09, z], [x + 0.02, y + 0.11, z], [x + 0.11, y + 0.05, z]];
  for (let k = 0; k < pts.length - 1; k++) tube(s, pts[k], pts[k + 1], 0.052 - k * 0.01, k % 2 ? '#ffc0a0' : '#f07848', 0.55, 7);
  for (const k of [0, 1, 2, 3]) s.ball(0.105 - k * 0.018, { color: k % 2 ? '#ffc8a8' : '#f4845a', pos: pts[k], shade: 0.2 });
  s.extrude([[0, 0], [0.09, -0.02], [0.05, -0.09]], 0.03, { color: '#e8502a', pos: pts[3], shade: 0 });
}

/** Flotteurs de verre dans leur filet, pendus à la cloison. */
function flotteurs(s: Shape, x: number, y: number): void {
  for (const [dx, dy, r] of [[0, 0, 0.22], [0.34, -0.3, 0.16], [-0.3, -0.38, 0.14]]) {
    const cx = x + dx;
    const cy = y + dy;
    tour(s, [cx, cy, 3.2], [[0.001, -r, '#0e3a34'], [r * 0.75, -r * 0.66, '#1c6a5a'], [r, 0, '#3a9a80'], [r * 0.72, r * 0.7, '#62c0a0'], [r * 0.2, r, '#2a5a48']], 12, { lustre: 0.85 });
    for (const q of [-0.55, 0.3]) tour(s, [cx, cy + r * q, 3.2], [[Math.sqrt(1 - q * q) * r + 0.012, -0.01, '#a88a54'], [Math.sqrt(1 - q * q) * r + 0.012, 0.01, '#c8a870']], 12);
    tube(s, [cx, cy + r, 3.2], [x, y + 0.6, 3.34], 0.012, '#a88a54', 0.1, 4);
  }
  s.ball(0.08, { color: '#5a3a1c', pos: [x, y + 0.6, 3.34] });
}

/** Grosses bouteilles de grès à bouchon de tissu, sur une planchette. */
export function bouteilles(s: Shape, x: number, y: number, n: number, tons: string[] = ['#3a5a48', '#c8b490', '#24406a', '#7a3a24']): void {
  plateau(s, x - n * 0.19, x + n * 0.19, y, 3.0, MUR, 0.08, { tons: BOIS, lustre: 0.35, lame: 5 });
  for (let k = 0; k < n; k++) {
    const c = tons[k % tons.length];
    const h = 0.46 + (k % 3) * 0.05;
    const px = x + (k - (n - 1) / 2) * 0.34;
    tour(s, [px, y, 3.18], [[0.1, 0, c], [0.13, h * 0.2, c], [0.135, h * 0.55, c], [0.055, h * 0.76, c], [0.045, h * 0.92, c], [0.062, h, '#e8dcc0'], [0.001, h + 0.02, '#e8dcc0']], 9, { lustre: 0.65 });
    tour(s, [px, y + h * 0.3, 3.18], [[0.14, 0, '#e0d4b4'], [0.14, h * 0.2, '#f0e8cc']], 9);
  }
}

/** Vitrine réfrigérée : bac laqué, glace pilée, marée du jour, vitre à montants. */
function vitrine(d: Deco, x: number): void {
  const s = d.s;
  const w = 3.9;
  bloc(s, [x, 1.1, 2.5], w, 0.18, 0.78, { color: '#1c3054', top: '#34548a', c: 0.04, lustre: 0.75 });
  bloc(s, [x, 1.11, 2.105], w - 0.14, 0.035, 0.02, { color: '#b8302a', lustre: 0.6, c: 0.006 });
  // Glace : éclats facettés.
  const n = d.bas ? 26 : 48;
  for (let k = 0; k < n; k++) {
    const u = (k + 0.5) / n;
    s.box(0.13 + bruit(k, 2) * 0.07, 0.11, 0.14, {
      color: '#88bcd4', top: k % 3 ? '#d4ecf4' : '#f0fafc',
      pos: [x - w / 2 + 0.14 + u * (w - 0.28), 1.19 + bruit(k, 9) * 0.05, 2.22 + bruit(k, 4) * 0.5],
      rot: [bruit(k, 6) * 2, k * 1.7, bruit(k, 8) * 2], shade: 0.35,
    });
  }
  s.lustrer(0.8, s.taille - n);
  // Feuilles, filets, crevettes et coquillages.
  for (let k = 0; k < 4; k++) {
    s.extrude([[-0.26, 0], [-0.05, 0.11], [0.26, 0], [-0.05, -0.11]], 0.015, { color: '#2a7a34', top: '#58a84a', pos: [x - 1.35 + k * 0.9, 1.25, 2.42], rot: [Math.PI / 2 - 0.25, 0.4 * (k % 2 ? -1 : 1), 0], shade: 0 });
  }
  const filet = (px: number, color: string, gras: string): void => {
    for (let j = 0; j < 3; j++) {
      const xx = px - 0.17 + j * 0.17;
      nappe(s, 7, 4, (i, q) => {
        const t = (i / 6) * Math.PI;
        const e = q / 3 - 0.5;
        return [xx + e * 0.14 + Math.cos(t) * 0.02, 1.24 + Math.sin(t) * 0.1, 2.42 - Math.cos(t) * 0.17 + e * 0.05];
      }, (_p, i, q) => rgb((i + q) % 3 === 0 ? gras : color), { lustre: 0.6, double: true, dedans: (p) => [p[0], 1.2, 2.42] });
    }
  };
  filet(x - 1.3, '#e8602a', '#ffb888');
  filet(x + 0.35, '#b81e32', '#e0686a');
  for (let k = 0; k < 3; k++) crevette(s, x - 0.62 + k * 0.17, 1.27, 2.3 + (k % 2) * 0.16);
  for (const [dx, c] of [[1.15, '#e8b098'], [1.48, '#d8c4a0'], [1.3, '#b890a8']] as const) coquille(s, x + dx, 1.22, dx === 1.3 ? 2.3 : 2.52, 0.19, c);
  // Citron coupé.
  for (const k of [0, 1]) {
    s.cyl(0.06, 0.15, 0.15, 12, { color: '#e8c020', pos: [x - 0.1 + k * 0.14, 1.27, 2.22 + k * 0.05], rot: [1.2, 0, 0], shade: 0 });
    s.cyl(0.065, 0.11, 0.11, 8, { color: '#fff0a0', pos: [x - 0.1 + k * 0.14, 1.27, 2.215 + k * 0.05], rot: [1.2, 0, 0], shade: 0 });
  }
  // Montants d'inox, barre haute et reflet de la vitre.
  for (const k of [-1, 0, 1]) tube(s, [x + k * (w / 2 - 0.04), 1.18, 2.14], [x + k * (w / 2 - 0.04), 1.66, 2.2], 0.022, '#c8d4dc', 0.85, 6);
  tube(s, [x - w / 2, 1.67, 2.2], [x + w / 2, 1.67, 2.2], 0.032, '#d8e2e8', 0.85, 8);
  for (const [dx, l] of [[-1.5, 0.05], [-1.38, 0.018], [0.7, 0.03]]) {
    faces(d.g, [{ p: [[x + dx, 1.44, 2.17], [x + dx + l, 1.44, 2.17], [x + dx + 0.14 + l, 1.64, 2.19], [x + dx + 0.14, 1.64, 2.19]], c: rgb('#e0f4f8') }]);
  }
  d.steam(x - 0.9, 1.2, 2.3, 0.42);
}

/** Planche épaisse, long couteau à lame forgée, natte à rouler et rouleau tranché. */
function atelier(s: Shape, x: number): void {
  plateau(s, x - 0.6, x + 0.6, 1.1, 2.2, 2.75, 0.08, { tons: ['#e8cc98', '#f0dcae', '#cca870'], lustre: 0.3, lame: 5 });
  // Lame : dos sombre, fil clair.
  s.extrude([[-0.34, 0], [0.22, 0], [0.24, 0.06], [-0.2, 0.055]], 0.015, { color: '#d8e4ec', top: '#7a8894', pos: [x - 0.1, 1.125, 2.3], rot: [-1.35, 0.22, 0], shade: 0 });
  s.lustrer(0.9, s.taille - 1);
  tube(s, [x + 0.12, 1.14, 2.34], [x + 0.42, 1.14, 2.42], 0.028, '#3a2012', 0.5, 7);
  for (let k = 0; k < 3; k++) {
    tour(s, [x - 0.3 + k * 0.17, 1.1, 2.55], [[0.068, 0, '#14241a'], [0.066, 0.085, '#1c3424'], [0.056, 0.09, '#f4ecd8'], [0.022, 0.092, '#f4ecd8'], [0.02, 0.093, '#e8602a'], [0.001, 0.094, '#e8602a']], 9, { lustre: 0.4 });
  }
  // Natte à rouler.
  for (let k = 0; k < 11; k++) {
    tube(s, [x + 0.82 + k * 0.058, 1.05, 2.2], [x + 0.82 + k * 0.058, 1.05, 2.78], 0.028, k % 2 ? '#a8a850' : '#c4bc68', 0.3, 5);
  }
  for (const z of [2.34, 2.64]) s.box(0.66, 0.015, 0.025, { color: '#6a4a2a', pos: [x + 1.11, 1.082, z], shade: 0 });
}

export const cru: Theme = {
  floor: ['#647c88', '#5a7280', '#34444c'],
  wall: ['#d8b684', '#d0ac78', '#8a6a44'],
  wallTile: 8,
  bg: '#101c2c',
  flatWall: false,
  ambiance: { brume: '#5a4c48', ton: '#fff6ea', haut: 0.5, sol: 0.88, fondu: 0.16, desat: 0.2 },
  build(d, i) {
    const s = d.s;
    cloison(s);
    comptoir(s);
    poutre(s, 3.74, 0.22, 3.14, BOIS);
    // Poteau à la jointure des segments, et imposte à claire-voie au-dessus.
    bloc(s, [0.11, 2.4, 3.24], 0.22, 2.7, 0.22, { color: '#5a341a', top: '#8a5a30', c: 0.045, lustre: 0.35 });
    enduit(s, 0, LEN, 3.84, 6, MUR - 0.01, (x, y) => fois(rgb('#b09878'), 0.86 + bruit(x * 2, y * 2) * 0.14), 0.7);
    for (let k = 0; k < 16; k++) bloc(s, [0.25 + k * 0.5, 4.35, 3.32], 0.07, 1.0, 0.07, { color: '#8a6238', top: '#a07444', c: 0.016 });
    bloc(s, [4, 4.92, 3.28], 8, 0.14, 0.18, { color: '#5a341a', top: '#8a5a30', lustre: 0.3 });
    const v = i % 3;
    if (v === 1) {
      vivier(d, 4);
      tonnelet(s, 0.95, 1.02, 2.66, 0.3);
      tonnelet(s, 7.15, 1.02, 2.7, 0.24);
      flotteurs(s, 1.15, 2.85);
      rideaux(d, 7.0, 3.55, 2.95, 3, '#24406a', '#e0e8ee', 0.8);
    } else if (v === 2) {
      rideaux(d, 4, 3.55, 2.95, 9, '#24406a', '#e0e8ee', 0.92);
      vitrine(d, 4);
      // Étagère et grands bols aux extrémités.
      bol(s, 0.95, 1.02, 2.68, 0.68, '#b8302a', '#2a1410', 3, '#1c1416');
      bol(s, 7.1, 1.02, 2.62, 0.62, '#24406a', '#e0e8ee', 3, '#e8e0cc');
      bouteilles(s, 1.1, 2.05, 4);
      flotteurs(s, 6.85, 2.3);
    } else {
      rideaux(d, 1.6, 3.55, 2.95, 4, '#24406a', '#e0e8ee');
      for (const y of [1.88, 2.68]) {
        plateau(s, 3.75, 7.25, y + 0.04, 2.98, MUR, 0.08, { tons: BOIS, lustre: 0.35, lame: 5 });
        for (const x of [4.05, 6.95]) s.extrude([[0, 0], [0, -0.3], [-0.26, 0]], 0.07, { color: '#4a2a14', pos: [x, y - 0.04, MUR], rot: [0, Math.PI / 2, 0], shade: 0 });
      }
      const teintes: [string, string, string][] = [['#e8e0cc', '#24406a', '#d8d0bc'], ['#24406a', '#e8e0cc', '#e8e0cc'], ['#b8302a', '#2a1410', '#1c1416'], ['#8ab8b0', '#3a5450', '#c8dcd4']];
      for (let k = 0; k < 6; k++) {
        const [c, l, dd] = teintes[k % 4];
        bol(s, 4.1 + k * 0.56, 1.92, 3.16, 0.4, c, l, 1 + (k % 3), dd);
        const [c2, l2, d2] = teintes[(k + 2) % 4];
        if (k % 3 !== 1) bol(s, 4.1 + k * 0.56, 2.72, 3.16, 0.38, c2, l2, 1 + ((k + 1) % 2), d2);
      }
      atelier(s, 1.5);
      bouteilles(s, 2.2, 1.9, 4);
      lanternes(d, [[7.62, 3.05, 2.1, 0.85]], '#ffe4a8', '#d89050', '#ffb850');
    }
    if (v === 0) {
      // Seau de glace au premier plan : douelles, cercle indigo, queue de poisson.
      tonnelet(s, 3.0, 0, AVANT, 0.26);
      for (let k = 0; k < 7; k++) s.box(0.14, 0.13, 0.14, { color: '#9accdc', top: '#eef8fa', pos: [2.86 + (k % 4) * 0.09, 0.54 + bruit(k, 3) * 0.05, AVANT - 0.1 + (k % 3) * 0.09], rot: [k, k * 2, 0.3], shade: 0.2 });
      s.extrude([[-0.03, 0], [-0.14, 0.2], [0, 0.11], [0.14, 0.2], [0.03, 0]], 0.04, { color: '#486878', top: '#a8c0c8', pos: [3.04, 0.55, AVANT], rot: [0, 0, 0.3], shade: 0 });
      d.ombre(3.0, AVANT, 0.45, 0.35);
    }
  },
};
