// Matériel d'Iris : ses deux pistolets à sauce (des pompes de cuisine : poignée,
// réservoir transparent plein de sauce, piston, bec verseur), leurs étuis, la
// cartouchière de flacons souples, le carnet et le crayon, les flacons qu'elle jongle.
// Repère d'un pistolet : origine dans la paume, canon vers +X, réservoir au-dessus.

import { cordesGabiere, noixPression } from './iris-cambuse';
import type { V3 } from './lowpoly';
import { type RGB, fois, melange, nappe, pastille, rgb, ruban, table, tube } from './hero-forme';
import type { Patron } from './iris-squelette';
import type { IrisLook } from './iris-wardrobe';
import { buste, devant, dos } from './iris-corps';

/** Bout du bec (repère du pistolet) : d'où partent les projectiles. */
export const BEC: V3 = [0.41, 0.074, 0];
/** Place des pistolets rengainés (repère des hanches), côté gauche ; z opposé à droite. */
export const ETUI: V3 = [0.075, 0.085, 0.19];

const blanc: RGB = [1, 1, 1];
const gris = (k: number): RGB => [k, k, k];

/** Corps de révolution le long de X : table [x, rayon]. */
function fut(s: Patron, profil: [number, number][], y: number, teinte: RGB | ((p: V3) => RGB), lustre: number, seg = 8, z = 0): void {
  nappe(s, seg, profil.length, (i, j) => {
    const a = (i / seg) * Math.PI * 2;
    const [x, r] = profil[j];
    return [x, y + Math.cos(a) * r, z + Math.sin(a) * r];
  }, teinte, { boucle: true, lustre, dedans: (p) => [p[0], y, z] });
}

/** Sauce dans un réservoir couché : un fût dont le dessus est arasé au niveau `plein`. */
function contenu(s: Patron, profil: [number, number][], y: number, plein: number): void {
  const seg = 8;
  s.vivant = 'sauce';
  // Les deux bouts sont fermés : de face, on voit un disque de sauce, pas un trou.
  const clos: [number, number][] = [[profil[0][0], 0], ...profil, [profil[profil.length - 1][0], 0]];
  nappe(s, seg, clos.length, (i, j) => {
    const a = (i / seg) * Math.PI * 2;
    const [x, r] = clos[j];
    return [x, y + Math.min(r * plein, Math.cos(a) * r), Math.sin(a) * r];
  }, (p) => gris(p[1] > y + 0.008 ? 1.18 : 0.78 + (p[1] - y) * 4), { boucle: true, lustre: 0.55, dedans: (p) => [p[0], y, 0] });
  s.vivant = null;
}

function pistolet(s: Patron, verre: Patron, look: IrisLook, side: 1 | -1): void {
  const os = side > 0 ? 'gunL' : 'gunR';
  s.sur(os);
  verre.sur(os);
  const m = rgb(look.pistoletMetal);
  const metal = (p: V3): RGB => fois(m, 0.86 + (p[1] - 0.09) * 2.6);
  const poignee = rgb(look.pistoletColor);
  const id = look.pistolets;
  // Poignée gainée, avec deux ligatures et un talon.
  tube(s, [[-0.042, -0.085, 0], [-0.02, -0.035, 0], [0, 0.005, 0], [0.01, 0.065, 0]], (t) => [0.028 - 0.003 * Math.sin(t * 9), 0.022], 5, 6,
    (p) => fois(poignee, 0.82 + 0.28 * Math.max(0, Math.sin(p[1] * 170)) ** 3), { plat: [1, 0, 0], lustre: 0.35 });
  tube(s, [[-0.047, -0.096, 0], [-0.04, -0.08, 0]], () => [0.033, 0.027], 1, 6, metal, { plat: [1, 0, 0], lustre: 0.85 });
  // Corps de pompe et détente en anneau.
  fut(s, [[-0.035, 0], [-0.032, 0.026], [0.155, 0.026], [0.175, 0.018], [0.178, 0]], 0.07, metal, 0.84, 7);
  tube(s, [[0.015, 0.045, 0], [0.068, 0.038, 0], [0.072, -0.002, 0], [0.03, -0.02, 0], [-0.008, -0.022, 0]], () => [0.006, 0.006], 5, 3, metal, { lustre: 0.85 });
  tube(s, [[0.03, 0.048, 0], [0.038, 0.022, 0], [0.028, 0.004, 0]], () => [0.009, 0.006], 3, 4, rgb('#bbe032'), { lustre: 0.6 });
  const Y = 0.145;
  const bague = (x: number, r: number, y = Y) => fut(s, [[x - 0.012, 0], [x - 0.011, r], [x + 0.011, r], [x + 0.012, 0]], y, metal, 0.84, 8);
  const cercle = (x: number, r: number) =>
    tube(s, Array.from({ length: 8 }, (_, i): V3 => [x, Y + Math.cos((i / 8) * Math.PI * 2) * r, Math.sin((i / 8) * Math.PI * 2) * r]), () => [0.007, 0.007], 9, 3, metal, { ferme: true, plat: [1, 0, 0], lustre: 0.85 });
  // Bouchon avant de la couleur de la sauce : de face, pas de rond doré.
  const bouchon = (x: number, r: number) => {
    s.vivant = 'sauce';
    fut(s, [[x - 0.012, 0], [x - 0.011, r], [x + 0.011, r], [x + 0.012, 0]], Y, blanc, 0.6, 8);
    s.vivant = null;
  };
  const reservoir = (profil: [number, number][], plein = 0.45) => {
    contenu(s, profil.map(([x, r]) => [x, r * 0.86]), Y, plein);
    fut(verre, profil, Y, (p) => (p[1] > Y + 0.02 && p[2] * side < 0 && p[1] < Y + 0.045 ? blanc : [0.72, 0.9, 0.95]), 0.95, 8);
  };
  if (id === 'biberon') {
    // Flacon souple couché : ventru, cannelé, bouchon vissé.
    reservoir([[-0.045, 0.02], [-0.03, 0.062], [0.025, 0.05], [0.08, 0.064], [0.13, 0.055], [0.152, 0.028]], 0.8);
    bouchon(0.162, 0.032);
    bague(-0.048, 0.026);
  } else if (id === 'siphon') {
    // Siphon à chantilly : cuve de métal, hublot, levier sur le dessus.
    reservoir([[0.005, 0.064], [0.11, 0.064]], 0.82);
    fut(s, [[-0.075, 0], [-0.07, 0.038], [-0.045, 0.062], [0.005, 0.068]], Y, metal, 0.84);
    cercle(0.114, 0.064);
    tube(s, [[0.12, Y + 0.06, 0], [0.04, Y + 0.098, 0], [-0.055, Y + 0.09, 0]], () => [0.012, 0.016], 5, 4, rgb('#bbe032'), { plat: [0, 0, 1], lustre: 0.7 });
  } else if (id === 'coco') {
    noixPression(s, Y, metal);
  } else if (id === 'poche') {
    // Poche à douille : toile roulée vers l'arrière, pleine et torsadée.
    s.vivant = 'sauce';
    ruban(s, (z, y, e) => [z, y, -0.056 - e], [[0.02, Y], [0.12, Y]], () => 0.02, 0.004, blanc, { pas: 3 });
    s.vivant = null;
    const toile = rgb('#f4ecd8');
    fut(s, [[-0.135, 0], [-0.12, 0.026], [-0.095, 0.014], [-0.04, 0.052], [0.04, 0.064], [0.12, 0.042], [0.165, 0.022]], Y, (p) => fois(toile, 0.86 + 0.12 * Math.sin(p[0] * 110 + p[2] * 60)), 0.1);
    bague(-0.098, 0.02);
    bouchon(0.166, 0.03);
  } else if (id === 'burette') {
    // Erlenmeyer couché et serpentin de laboratoire.
    reservoir([[-0.05, 0.02], [-0.04, 0.07], [0.01, 0.064], [0.09, 0.028], [0.14, 0.022]], 0.8);
    bouchon(0.147, 0.028);
    tube(s, Array.from({ length: 14 }, (_, i): V3 => [0.075 + i * 0.005, Y + Math.cos(i * 1.55) * 0.046, Math.sin(i * 1.55) * 0.046]), () => [0.007, 0.007], 13, 3, metal, { lustre: 0.85 });
  } else {
    // « La pompe » : bocal cerclé de laiton, piston à anneau.
    reservoir([[-0.03, 0.052], [-0.018, 0.058], [0.128, 0.058], [0.14, 0.05]], 0.6);
    bague(-0.036, 0.064);
    cercle(0.142, 0.054);
    tube(s, [[-0.03, Y + 0.063, 0], [0.14, Y + 0.063, 0]], () => [0.009, 0.007], 1, 4, metal, { lustre: 0.85 });
    tube(s, [[-0.04, Y, 0], [-0.115, Y, 0]], () => [0.012, 0.012], 1, 5, metal, { lustre: 0.85 });
    tube(s, Array.from({ length: 7 }, (_, i): V3 => [-0.14 + Math.cos((i / 7) * Math.PI * 2) * 0.03, Y + Math.sin((i / 7) * Math.PI * 2) * 0.03, 0]), () => [0.01, 0.01], 6, 3, rgb('#bbe032'), { ferme: true, plat: [0, 0, 1], lustre: 0.7 });
  }
  // Colonnes qui lient le réservoir au corps.
  for (const x of [0.0, 0.11]) tube(s, [[x, 0.07, 0], [x, 0.1, 0]], () => [0.017, 0.012], 1, 6, metal, { plat: [1, 0, 0], lustre: 0.85 });
  // Bec verseur : long, plongeant sous le réservoir, embout de la couleur de la sauce.
  // De face, on lit ainsi le bocal au-dessus et le bec rouge au-dessous.
  tube(s, [[0.17, 0.07, 0], [0.215, 0.062, 0], [0.25, 0.054, 0]], (t) => [0.02 - 0.004 * t, 0.02 - 0.004 * t], 2, 6, metal, { lustre: 0.85 });
  s.vivant = 'sauce';
  tube(s, [[0.243, 0.055, 0], [0.31, 0.044, 0], [0.365, 0.052, 0], BEC], (t) => {
    const r = table([[0, 0.028], [0.3, 0.023], [0.75, 0.017], [1, 0.027]], t)[0];
    return [r, r];
  }, 5, 6, (p) => gris(1 + (p[1] - 0.05) * 6), { lustre: 0.75 });
  s.vivant = null;
}

/** Étuis de cuir ouverts : le bec y plonge, le réservoir reste visible. */
function etuis(s: Patron): void {
  s.sur('hips');
  const cuir = rgb('#6b4330');
  for (const c of [-1, 1]) {
    const x = ETUI[0] + 0.082;
    const z = ETUI[2] * c;
    tube(s, [[x - 0.014, ETUI[1] - 0.075, z], [x, ETUI[1] - 0.17, z], [x + 0.008, ETUI[1] - 0.265, z]], (t) => [0.042 - 0.018 * t, 0.038 - 0.016 * t], 4, 6,
      (p) => fois(cuir, 0.95 + (p[1] + 0.08) * 0.9), { plat: [1, 0, 0], lustre: 0.45 });
    tube(s, [[x - 0.05, ETUI[1] + 0.03, z * 0.93], [x - 0.02, ETUI[1] - 0.09, z], [x + 0.03, ETUI[1] - 0.1, z]], () => [0.014, 0.006], 4, 3, fois(cuir, 0.8), { plat: [0, 0, 1] });
    pastille(s, (zz, y, e) => [x + 0.036 + e, y, zz], z, ETUI[1] - 0.12, 0.012, 0.012, 0, rgb('#d9a441'), { seg: 7, bombe: 0.006, lustre: 0.9 });
  }
}

/** Un flacon souple : ventre teinté, épaule, bouchon pointu. Axe vers +Y, pied en (0, 0, 0). */
function flacon(s: Patron, base: V3, haut: V3, r: number): void {
  const p = (t: number): V3 => [0, 1, 2].map((i) => base[i] + (haut[i] - base[i]) * t) as V3;
  s.vivant = 'sauce';
  tube(s, [p(0), p(0.3), p(0.6)], (t) => [r * (1 - 0.18 * Math.sin(Math.PI * t)), r * (1 - 0.18 * Math.sin(Math.PI * t))], 3, 6,
    (q) => gris(0.82 + ((q[1] - base[1]) / (haut[1] - base[1] || 1)) * 0.45), { lustre: 0.65 });
  s.vivant = null;
  tube(s, [p(0.58), p(0.76)], (t) => [r * (0.95 - 0.55 * t), r * (0.95 - 0.55 * t)], 1, 6, rgb('#f2ecd9'), { lustre: 0.5 });
  tube(s, [p(0.74), p(1)], (t) => [r * (0.42 - 0.3 * t), r * (0.42 - 0.3 * t)], 1, 4, rgb('#bbe032'), { lustre: 0.6 });
}

/** Sangle en bandoulière et ses quatre flacons sur la poitrine. */
function cartouchiere(s: Patron, corde = false): void {
  s.sur('torso');
  // Gabière : la sangle est un cordage.
  const cuir = rgb(corde ? '#c8a870' : '#6b4330');
  const long = (s2: typeof devant, pts: [number, number][]) => ruban(s, s2, pts, () => 0.044, 0.036, fois(cuir, 0.95), { pas: 7, lustre: 0.4 });
  long(devant, [[0.17, 0.66], [0.08, 0.5], [-0.03, 0.34], [-0.125, 0.17]]);
  long(dos, [[0.17, 0.66], [0.06, 0.46], [-0.125, 0.17]]);
  tube(s, [devant(0.17, 0.66, 0.036), buste(1.5, 0.695, 0.035), dos(0.17, 0.66, 0.036)], () => [0.022, 0.006], 5, 4, cuir, { plat: [1, 0, 0] });
  for (let k = 0; k < 3; k++) {
    const t = 0.2 + k * 0.29;
    const z = 0.14 - 0.245 * t;
    const y = 0.615 - 0.41 * t;
    const a = devant(z - 0.016, y - 0.05, 0.066);
    const b = devant(z + 0.022, y + 0.07, 0.072);
    flacon(s, a, b, 0.033);
    ruban(s, devant, [[z - 0.038, y - 0.012], [z + 0.03, y + 0.025]], () => 0.02, 0.093, fois(cuir, 0.72), { pas: 3 });
  }
}

function carnetEtCrayon(s: Patron): void {
  // Carnet ouvert, tenu à plat : couverture, deux pages, gribouillis (repère de l'os).
  s.sur('carnet');
  const plaque = (y: number, x0: number, x1: number, z0: number, z1: number, c: RGB, courbeK = 0) =>
    nappe(s, 5, 2, (i, j) => {
      const u = i / 4;
      return [j ? x1 : x0, y + courbeK * Math.sin(Math.PI * Math.abs(u * 2 - 1)), z0 + (z1 - z0) * u];
    }, c, { double: true, dedans: (p) => [p[0], p[1] - 1, p[2]] });
  plaque(0, -0.075, 0.075, -0.1, 0.1, rgb('#8a5530'));
  // L'élastique citron qui le ferme.
  tube(s, [[-0.077, -0.004, 0.066], [0.077, -0.004, 0.066]], () => [0.009, 0.003], 1, 3, rgb('#bbe032'), { plat: [0, 0, 1] });
  plaque(0.008, -0.066, 0.066, -0.092, 0.092, rgb('#fbf5e2'), 0.012);
  tube(s, [[-0.074, 0.012, 0], [0.074, 0.012, 0]], () => [0.004, 0.004], 1, 3, rgb('#5a4a66'));
  for (const [x, z, l] of [[0.035, -0.052, 0.06], [0.012, -0.055, 0.045], [-0.012, -0.05, 0.055], [-0.036, -0.056, 0.03]]) {
    tube(s, [[x, 0.022, z - l / 2], [x + 0.007, 0.022, z], [x, 0.022, z + l / 2]], () => [0.003, 0.002], 2, 3, rgb('#5b4a86'), { plat: [1, 0, 0] });
  }
  // Une petite fiole dessinée sur la page de droite.
  tube(s, [[0.016, 0.022, 0.05], [-0.014, 0.022, 0.032], [-0.014, 0.022, 0.068], [0.016, 0.022, 0.05]], () => [0.0028, 0.002], 5, 3, rgb('#d8341c'), { plat: [1, 0, 0] });
  // Crayon : mine vers +X, origine dans la main.
  s.sur('crayon');
  tube(s, [[-0.085, 0, 0], [0.04, 0, 0]], () => [0.011, 0.011], 1, 5, rgb('#f0b429'), { plat: [0, 1, 0], lustre: 0.5 });
  tube(s, [[0.04, 0, 0], [0.075, 0, 0]], (t) => [0.011 * (1 - t) + 0.001, 0.011 * (1 - t) + 0.001], 2, 6, melange(rgb('#e8b98a'), [0, 0, 0], 0.05), { plat: [0, 1, 0] });
  tube(s, [[-0.108, 0, 0], [-0.085, 0, 0]], () => [0.012, 0.012], 1, 6, rgb('#e2607a'), { plat: [0, 1, 0] });
}

export function materiel(s: Patron, verre: Patron, look: IrisLook): void {
  for (const c of [1, -1] as const) pistolet(s, verre, look, c);
  etuis(s);
  cartouchiere(s, look.manteau === 'gabiere');
  if (look.manteau === 'gabiere') cordesGabiere(s);
  carnetEtCrayon(s);
  for (const os of ['flacon1', 'flacon2'] as const) {
    s.sur(os);
    flacon(s, [0, -0.07, 0], [0, 0.09, 0], 0.038);
  }
}


