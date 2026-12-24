// Tête de Noé, 27 ans : mâchoire franche, arcades et sourcils marqués, nez droit,
// presque pas de cils, regard vif, sourire en coin, pansement bleu de cuisine sur la
// pommette. Cheveux noirs tirés en un chignon ficelé comme un rôti.
// Repère : base du cou à l'origine, visage vers +X, côté droit -Z (la caméra).

import type { V3 } from './lowpoly';
import { type RGB, type Surface, cloche, colonne, fois, lisse, melange, nappe, pastille, puissance, rgb, ruban, table, tube } from './hero-forme';
import type { Patron } from './noe-squelette';
import { type NoeLook, PEAU, POIL } from './noe-matiere';

const RAD = Math.PI / 180;
export const SOMMET = 0.494;
const MENTON = 0.1;

/** [y, avant, arrière, demi-largeur, exposant]. */
const PROFIL = [
  [MENTON, 0.134, 0.0, 0.04, 2.6],
  [0.118, 0.164, 0.045, 0.076, 2.9],
  [0.148, 0.16, 0.08, 0.116, 3.1],
  [0.188, 0.15, 0.115, 0.141, 2.7],
  [0.235, 0.152, 0.14, 0.15, 2.4],
  [0.28, 0.155, 0.158, 0.155, 2.5],
  [0.325, 0.153, 0.168, 0.155, 2.4],
  [0.362, 0.167, 0.173, 0.156, 2.4],
  [0.402, 0.17, 0.171, 0.153, 2.3],
  [0.442, 0.154, 0.153, 0.137, 2.2],
  [0.474, 0.114, 0.111, 0.098, 2.1],
  [SOMMET, 0.02, 0.035, 0.026, 2],
];

function relief(z: number, y: number): number {
  const az = Math.abs(z);
  return (
    -0.016 * cloche(az - 0.063, 0.033) * cloche(y - 0.315, 0.025) + // orbites
    0.008 * cloche(y - 0.36, 0.019) * cloche(z, 0.1) + // arcade
    0.008 * cloche(az - 0.104, 0.03) * cloche(y - 0.264, 0.028) - // pommettes
    0.002 * cloche(az - 0.092, 0.032) * cloche(y - 0.205, 0.032) + // joues
    0.006 * cloche(z, 0.048) * cloche(y - 0.19, 0.028) + // bouche
    0.012 * cloche(z, 0.036) * cloche(y - 0.128, 0.02) // menton
  );
}

function pousse(p: V3, ecart: number): V3 {
  const ny = (p[1] - 0.29) * (p[1] > 0.29 ? 1.35 : 0.8);
  const l = Math.hypot(p[0], ny, p[2]) || 1;
  return [p[0] + (p[0] / l) * ecart, p[1] + (ny / l) * ecart, p[2] + (p[2] / l) * ecart];
}

export function crane(a: number, y: number, ecart = 0): V3 {
  const h = Math.min(SOMMET, Math.max(MENTON, y));
  const [xf, xb, w, n] = table(PROFIL, h);
  const c = Math.cos(a);
  const z = puissance(Math.sin(a), n) * w;
  let x = puissance(c, n) * (c >= 0 ? xf : xb);
  if (c > 0) x += relief(z, h) * lisse(0, 0.55, c);
  return ecart ? pousse([x, y, z], ecart) : [x, y, z];
}

export const face: Surface = (z, y, ecart) => {
  const h = Math.min(SOMMET, Math.max(MENTON, y));
  const [xf, , w, n] = table(PROFIL, h);
  const u = Math.min(0.995, Math.abs(z) / w);
  const sin = u ** (n / 2);
  const cos = Math.sqrt(1 - sin * sin);
  return pousse([cos ** (2 / n) * xf + relief(z, h) * lisse(0, 0.55, cos), y, Math.sign(z) * u * w], ecart);
};

const limite = (t: number[][], a: number): number => {
  const d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / RAD;
  let i = 0;
  while (i < t.length - 2 && d > t[i + 1][0]) i++;
  const u = Math.min(1, Math.max(0, (d - t[i][0]) / (t[i + 1][0] - t[i][0])));
  return t[i][1] + (t[i + 1][1] - t[i][1]) * u;
};

/** Point de tête en degrés (0 devant, +90 côté gauche). */
const pt = (deg: number, y: number, e = 0.012): V3 => crane(deg * RAD, y, e);

// --- Peau, nez, oreilles ------------------------------------------------------------

const AZIMUTS = [0, 10, 21, 34, 50, 68, 92, 130, 180];
const HAUTEURS = [MENTON, 0.118, 0.148, 0.178, 0.205, 0.235, 0.262, 0.29, 0.318, 0.345, 0.37, 0.405, 0.44, 0.475, SOMMET];

function peauTete(s: Patron): void {
  const peau = rgb(PEAU);
  s.sur('head');
  colonne(s, [{ y: -0.07, x: 0.082, z: 0.1, cx: -0.018 }, { y: -0.01, x: 0.064, z: 0.07, cx: -0.014 }, { y: 0.05, x: 0.056, z: 0.06, cx: -0.01 }, { y: 0.19, x: 0.064, z: 0.07, cx: -0.004 }],
    s.n(10, 8), (p) => fois(peau, 0.95 - 0.3 * lisse(0.01, 0.12, p[1])), { lustre: 0.18 });
  const az = s.bas ? [0, 12, 28, 48, 75, 108, 140, 180] : AZIMUTS;
  const tour = [...az, ...az.slice(1, -1).reverse().map((d) => 360 - d)].map((d) => d * RAD);
  nappe(
    s, tour.length, HAUTEURS.length + 1,
    (i, j) => (j === HAUTEURS.length ? [0, SOMMET + 0.002, 0] : j === 0 ? [0, MENTON + 0.003, 0] : crane(tour[i], HAUTEURS[j])),
    (p) => {
      const z = Math.abs(p[2]);
      const devantK = p[0] > 0 ? 1 : 0;
      let c = fois(peau, 1 - 0.2 * lisse(0.15, 0.105, p[1]));
      // Arêtes du visage : pommettes claires, joues et mâchoire ombrées.
      c = melange(c, rgb('#d7775a'), 0.24 * cloche(z - 0.1, 0.035) * cloche(p[1] - 0.25, 0.026) * devantK);
      c = fois(c, 1 + 0.07 * cloche(z - 0.102, 0.03) * cloche(p[1] - 0.272, 0.018) - 0.02 * cloche(z - 0.105, 0.035) * cloche(p[1] - 0.2, 0.026));
      c = melange(c, rgb('#8a5440'), 0.34 * cloche(z - 0.064, 0.038) * cloche(p[1] - 0.34, 0.017) * devantK);
      // Ombre de barbe du soir.
      const barbe = lisse(0.205, 0.165, p[1]) * lisse(-0.02, 0.06, p[0]) * (1 - 0.5 * cloche(z, 0.045) * cloche(p[1] - 0.188, 0.02));
      return melange(c, rgb('#5a3c3c'), 0.2 * barbe);
    },
    { boucle: true, lustre: 0.2, dedans: (p) => [0, 0.29 + (p[1] - 0.29) * 0.4, 0] },
  );
}

function nezEtOreilles(s: Patron): void {
  const peau = rgb(PEAU);
  s.sur('head');
  const teinte = (p: V3): RGB => melange(fois(peau, p[1] < 0.258 ? 0.84 : p[2] > 0.008 ? 0.96 : 1.0), rgb('#c96a50'), cloche(p[1] - 0.252, 0.018) * 0.22);
  // Arête droite et nette, bout ferme.
  tube(s, [[0.151, 0.33, 0], [0.159, 0.31, 0], [0.167, 0.29, 0], [0.175, 0.269, 0], [0.166, 0.256, 0], [0.148, 0.257, 0]],
    (t) => {
      const [z, x] = table([[0, 0.008, 0.005], [0.25, 0.01, 0.008], [0.5, 0.012, 0.01], [0.66, 0.02, 0.015], [0.83, 0.017, 0.011], [1, 0.01, 0.006]], t);
      return [z, x];
    }, s.n(7, 5), s.n(8, 6), teinte, { lustre: 0.1 });
  for (const c of [-1, 1]) {
    tube(s, [[0.152, 0.267, 0.017 * c], [0.163, 0.261, 0.022 * c], [0.152, 0.255, 0.023 * c]], (t) => {
      const r = 0.004 + 0.007 * Math.sin(Math.PI * (0.15 + t * 0.7));
      return [r, r];
    }, 2, s.n(5, 4), teinte, { lustre: 0.2 });
    const p = (x: number, y: number, z: number): V3 => [x, y, z * c];
    tube(s, [p(0.006, 0.302, 0.153), p(-0.008, 0.325, 0.168), p(-0.034, 0.314, 0.176), p(-0.032, 0.278, 0.17), p(-0.012, 0.252, 0.158), p(0.004, 0.256, 0.15)],
      () => [0.0105, 0.0105], s.n(6, 4), 4, melange(peau, rgb('#c96a50'), 0.2), { lustre: 0.18 });
    pastille(s, (z, y, e) => [-0.012 + z, y, c * (0.164 + e)], 0, 0.288, 0.022, 0.032, 0, fois(peau, 0.7), { seg: s.n(8, 6), dedans: (q) => [q[0], q[1], 0] });
    // Un anneau d'acier à l'oreille droite.
    if (c < 0) {
      const n = s.n(8, 6);
      tube(s, Array.from({ length: n }, (_, i): V3 => [-0.008 + Math.sin((i / n) * 6.283) * 0.014, 0.24 + Math.cos((i / n) * 6.283) * 0.016, -0.168]),
        () => [0.0042, 0.0042], n, 3, rgb('#e8eef4'), { ferme: true, plat: [0, 0, 1], lustre: 0.85 });
    }
  }
}

// --- Regard, sourcils, bouche, pansement --------------------------------------------

function yeux(s: Patron): void {
  const peau = rgb(PEAU);
  const trait = rgb('#2a161a');
  for (const cote of [-1, 1]) {
    const zc = 0.063 * cote;
    const l = 0.041;
    const YY = 0.313;
    const dedans = (u: number) => zc + u * l * cote; // u = +1 : coin externe
    const pente = (u: number) => 0.0035 * u;
    const haut = (u: number) => YY + 0.019 * Math.max(0, 1 - u * u) ** 0.6 + pente(u);
    const bas = (u: number) => YY - 0.0145 * Math.max(0, 1 - u * u) ** 0.8 + pente(u);
    const bande = (y0: (u: number) => number, y1: (u: number) => number, e: number, c: RGB, lustre = 0, col = 6, large = 1, rangs = 3) =>
      nappe(s, s.n(col, 5), rangs, (i, j) => {
        const u = ((i / (s.n(col, 5) - 1)) * 2 - 1) * large;
        return face(dedans(u), y0(u) + ((y1(u) - y0(u)) * j) / (rangs - 1), e);
      }, c, { lustre, dedans: (p) => [0, p[1], 0] });
    s.sur('head');
    bande(bas, haut, 0.0048, rgb('#f7f0e8'), 0.55, 7, 1, 4);
    const zi = zc - 0.004 * cote;
    pastille(s, face, zi, YY + 0.0018, 0.0172, 0.0174, 0.0082, rgb('#4a2a0c'), { seg: s.n(10, 7), lustre: 0.6 });
    pastille(s, face, zi, YY + 0.0014, 0.0142, 0.0145, 0.0098, rgb('#b06c16'), { seg: s.n(10, 7), bombe: 0.001, lustre: 0.75 });
    pastille(s, face, zi, YY + 0.002, 0.0075, 0.0086, 0.0116, rgb('#140a0c'), { seg: 7, lustre: 0.92 });
    pastille(s, face, zi - 0.0065, YY + 0.0085, 0.0045, 0.0044, 0.0136, [1, 1, 1], { seg: 6, lustre: 1 });
    // Paupière nette, un simple trait en haut (presque pas de cils).
    bande((u) => haut(u) - 0.0012, (u) => haut(u) + 0.0105, 0.0102, fois(peau, 0.86), 0.1, 7, 1.06);
    bande((u) => haut(u) - 0.0032, (u) => haut(u) + 0.0012, 0.0128, trait, 0.1, 7, 1.1, 2);
    bande((u) => bas(u) - 0.0028, (u) => bas(u) + 0.0004, 0.0085, fois(peau, 0.66), 0, 6, 0.95, 2);
    s.sur('paupieres');
    bande((u) => bas(u) - 0.003, (u) => haut(u) + 0.006, 0.0145, fois(peau, 0.94), 0.1, 7, 1.08);
    bande((u) => YY - 0.006 * (1 - u * u) - 0.002, (u) => YY - 0.006 * (1 - u * u) + 0.0028, 0.0168, trait, 0.1, 7, 1.06, 2);
  }
}

function sourcils(s: Patron): void {
  s.sur('sourcils');
  const c = rgb('#171016');
  // Épais, droits, plongeant vers le nez ; le droit (côté caméra) se relève.
  const formes: [number, [number, number][]][] = [
    [-1, [[0.018, 0.354], [0.048, 0.372], [0.083, 0.386], [0.117, 0.368]]],
    [1, [[0.018, 0.351], [0.048, 0.362], [0.084, 0.368], [0.115, 0.357]]],
  ];
  for (const [cote, pts] of formes) {
    ruban(s, face, pts.map(([z, y]) => [z * cote, y]), (t) => 0.0195 * (1 - t * 0.55) * Math.min(1, 0.7 + t * 3), 0.0165, c, { pas: s.n(7, 5), travers: 3 });
  }
}

function bouches(s: Patron): void {
  const levre = rgb('#8e4038');
  const trait = (chemin: [number, number][], large: (t: number) => number, e: number, c: RGB, lustre = 0, pas = 8) =>
    ruban(s, face, chemin, large, e, c, { pas: s.n(pas, 5), lustre });
  // Sourire en coin : le coin droit remonte et découvre les dents.
  s.sur('bouche');
  const haut: [number, number][] = [[-0.062, 0.2075], [-0.034, 0.1935], [0, 0.1875], [0.026, 0.1855], [0.048, 0.1875]];
  const creux: [number, number][] = [[-0.062, 0.2075], [-0.034, 0.1775], [0, 0.177], [0.026, 0.1815], [0.048, 0.1875]];
  nappe(s, 5, 3, (i, j) => face(haut[i][0], haut[i][1] + (creux[i][1] - haut[i][1]) * (j / 2), 0.0044), rgb('#4e1a1e'), { dedans: (p) => [0, p[1], 0] });
  trait([[-0.052, 0.198], [-0.034, 0.1885], [-0.006, 0.1835], [0.018, 0.1835]], (t) => 0.002 + 0.0078 * Math.sin(Math.PI * (0.05 + t * 0.9)), 0.0062, rgb('#fbf3e6'), 0.5);
  trait(haut, (t) => 0.0025 + 0.0038 * Math.sin(Math.PI * t), 0.0072, levre, 0.2);
  trait(creux, (t) => 0.002 + 0.0078 * Math.sin(Math.PI * t), 0.006, rgb('#a85a4a'), 0.3);
  trait([[-0.073, 0.22], [-0.064, 0.209], [-0.069, 0.196]], (t) => 0.0055 * Math.sin(Math.PI * (0.1 + t * 0.8)), 0.0042, rgb('#7d4230'), 0, 4);
  // La langue, qui pointe au coin de la bouche quand il s'applique.
  s.sur('langue');
  tube(s, [face(-0.02, 0.182, 0.002), face(-0.034, 0.172, 0.022), face(-0.042, 0.16, 0.028)], (t) => [0.014 - 0.006 * t, 0.006], 2, 4, rgb('#e0686a'), { plat: [0, 0, 1], lustre: 0.4 });
  // Le cri : « Derrière ! »
  s.sur('cri');
  const a: [number, number][] = [[-0.056, 0.199], [-0.028, 0.2], [0, 0.197], [0.028, 0.199], [0.05, 0.193]];
  const b: [number, number][] = [[-0.056, 0.199], [-0.03, 0.156], [0, 0.148], [0.028, 0.158], [0.05, 0.193]];
  nappe(s, 5, 4, (i, j) => face(a[i][0], a[i][1] + (b[i][1] - a[i][1]) * (j / 3), 0.0048), rgb('#4a1218'), { dedans: (p) => [0, p[1], 0] });
  trait([[-0.044, 0.1925], [-0.02, 0.1915], [0.006, 0.1895], [0.038, 0.1905]], (t) => 0.004 + 0.008 * Math.sin(Math.PI * t), 0.0068, rgb('#fbf3e6'), 0.5);
  trait([[-0.022, 0.16], [0, 0.163], [0.022, 0.162]], (t) => 0.003 + 0.01 * Math.sin(Math.PI * t), 0.0064, rgb('#c85a58'), 0.35, 5);
  trait(a, () => 0.0052, 0.0078, levre, 0.2);
  trait(b, (t) => 0.003 + 0.006 * Math.sin(Math.PI * t), 0.007, rgb('#a85a4a'), 0.3);
}

/** Pansement bleu de cuisine sur la pommette droite. */
function pansement(s: Patron): void {
  s.sur('head');
  // Au-delà de 1 : il doit rester bleu vif même dans l'ombre de la joue.
  const bleu: RGB = [0.25, 0.9, 1.9];
  const chemin: [number, number][] = [[-0.134, 0.248], [-0.105, 0.259], [-0.072, 0.272]];
  ruban(s, face, chemin, (t) => 0.029 * Math.min(1, 0.55 + 4 * Math.min(t, 1 - t)), 0.0115, bleu, { pas: s.n(7, 5), travers: 2, lustre: 0.3 });
  ruban(s, face, [[-0.115, 0.2555], [-0.094, 0.2635]], () => 0.022, 0.0138, [1.1, 1.6, 2] as RGB, { pas: 2, lustre: 0.3 });
}

// --- Cheveux et chignon -------------------------------------------------------------

const LIGNE = [[0, 0.415], [28, 0.42], [50, 0.398], [66, 0.36], [76, 0.29], [86, 0.338], [104, 0.318], [125, 0.23], [180, 0.186]];
export const CHIGNON: V3 = [-0.062, 0.572, 0];

function meche(s: Patron, pts: V3[], large: number, c: RGB, o: { epais?: number; seg?: number; tour?: number; plat?: V3 } = {}): void {
  const epais = o.epais ?? large * 0.5;
  tube(s, pts, (t) => {
    const k = (1 - t) ** 0.6 * (0.5 + 0.5 * Math.min(1, t * 4));
    return [large * k + 0.001, epais * k + 0.001];
  }, s.n(o.seg ?? 4, 3), o.tour ?? 4, c, { plat: o.plat ?? [-pts[0][2], 0, pts[0][0] + 1e-3], lustre: 0.45 });
}

function cheveux(s: Patron, look: NoeLook): void {
  const poil = rgb(POIL);
  const reflet = rgb('#4c3a5c');
  s.sur('head');
  // Calotte tirée vers le chignon, tempes plus courtes (peintes plus claires).
  const seg = s.n(21, 16);
  const rangs = s.n(6, 4);
  const infos: [number, number][] = [];
  nappe(s, seg, rangs + 2, (i, j) => {
    const a = (i / seg) * Math.PI * 2;
    const y0 = limite(LIGNE, a);
    const v = Math.max(0, j - 1) / rangs;
    const y = y0 + (SOMMET - y0) * Math.sin((v * Math.PI) / 2);
    infos[j * seg + i] = [a, y];
    const e = j === 0 ? 0.0005 : 0.006 + 0.017 * Math.min(1, v * 2.4) * (0.6 + 0.4 * lisse(0.3, 0.45, y)) + 0.003 * Math.sin(a * 9 + v * 3);
    return y >= SOMMET - 1e-4 ? [0, SOMMET + e, 0] : crane(a, y, e);
  }, (_p, i, j) => {
    const [a, y] = infos[j * seg + i];
    const raie = Math.max(0, Math.sin(a * 11 + y * 16)) ** 3;
    const court = lisse(0.39, 0.3, y) * lisse(130, 95, Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / RAD);
    return melange(melange(poil, reflet, raie * 0.55 * lisse(0.34, 0.45, y)), rgb('#5a3d38'), court * 0.55);
  }, { boucle: true, lustre: 0.42, dedans: (p) => [0, p[1] > 0.4 ? 0.29 : p[1], 0] });
  // Mèches tirées en arrière, du front vers le chignon.
  for (const [d, c] of [[-34, reflet], [6, poil], [38, poil]] as [number, RGB][]) {
    meche(s, [pt(d, 0.425, 0.012), pt(d * 0.9, 0.47, 0.026), [0.012, 0.522, d * 0.0012], [-0.045, 0.53, d * 0.0008]], 0.021, c, { epais: 0.008, plat: [0, 0, 1], seg: 5 });
  }
  // La mèche rebelle qui retombe sur le front.
  meche(s, [pt(8, 0.465, 0.026), pt(17, 0.446, 0.04), pt(32, 0.392, 0.03), pt(46, 0.33, 0.034)], 0.028, poil, { seg: 6, tour: 5, plat: [0, 1, 0] });
  meche(s, [pt(4, 0.462, 0.026), pt(14, 0.432, 0.034), pt(17, 0.4, 0.022)], 0.013, reflet, { plat: [0, 1, 0] });
  // Pattes.
  for (const c of [-1, 1]) meche(s, [pt(70 * c, 0.36, 0.012), pt(73 * c, 0.3, 0.012), pt(70 * c, 0.235, 0.008)], 0.018, poil);

  if (look.coiffure === 'queue') return queue(s);
  // Le chignon : une boule torsadée, haute, un peu en arrière (grossie d'un bloc).
  const depuis = s.morceaux.length;
  const [cx, cy, cz] = CHIGNON;
  const profilC: [number, number][] = [[-0.085, 0.05], [-0.06, 0.066], [-0.034, 0.092], [0.012, 0.108], [0.056, 0.092], [0.086, 0.054], [0.097, 0.012]];
  const n = s.n(14, 10);
  nappe(s, n, profilC.length, (i, j) => {
    const a = (i / n) * Math.PI * 2 + j * 0.16;
    const [dy, r] = profilC[j];
    const bosse = 1 + 0.07 * Math.sin((i / n) * Math.PI * 2 * 5);
    return [cx + Math.cos(a) * r * bosse, cy + dy, cz + Math.sin(a) * r * bosse];
  }, (_p, i, j) => melange(poil, reflet, (i % 3 === 0 ? 0.65 : 0.05) * (j > 1 ? 1 : 0.4)), { boucle: true, lustre: 0.45, dedans: (p) => [cx, p[1] > cy ? cy : p[1], cz] });
  meche(s, [[cx - 0.03, cy + 0.08, 0.02], [cx + 0.03, cy + 0.14, 0], [cx + 0.085, cy + 0.11, -0.03]], 0.022, poil, { plat: [0, 0, 1] });

  // Deux mèches échappées, qui retombent : elles cassent le contour du chignon.
  for (const c of [-1, 1]) {
    meche(s, [[cx - 0.06, cy + 0.035, 0.05 * c], [cx - 0.135, cy + 0.035, 0.085 * c], [cx - 0.155, cy - 0.055, 0.1 * c]], 0.022, c < 0 ? poil : reflet, { seg: 3, tour: 3 });
  }
  // La ficelle alimentaire, rouge et blanche : un tour au pied, deux autour.
  const rouge = rgb('#e03a2c');
  const blanc = rgb('#fbf5ea');
  const raye = (_p: V3, _i: number, j: number): RGB => (j % 2 ? rouge : blanc);
  const boucle = (pts: V3[], segLong: number, gros: number) => tube(s, pts, () => [gros, gros], segLong, 4, raye, { ferme: true, plat: [0, 1, 0], lustre: 0.25 });
  const tour = (dy: number, r: number, gros: number) => boucle(Array.from({ length: 10 }, (_, i): V3 => {
    const a = (i / 10) * Math.PI * 2;
    return [cx + Math.cos(a) * r, cy + dy, cz + Math.sin(a) * r];
  }), s.n(15, 10), gros);
  tour(-0.06, 0.075, 0.0115);
  // Le tour vertical, de face à la nuque : c'est lui qui fait « rôti ».
  for (const z of [-0.036, 0.036]) {
    const k = Math.sqrt(1 - (z / 0.112) ** 2);
    boucle(Array.from({ length: 10 }, (_, i): V3 => {
      const a = (i / 10) * Math.PI * 2;
      return [cx + Math.sin(a) * 0.111 * k, cy + 0.005 + Math.cos(a) * 0.101 * k, z];
    }), s.n(13, 9), 0.0062);
  }
  const K = 1.02;
  for (const m of s.morceaux.slice(depuis)) m.pos = m.pos.map((v, i) => CHIGNON[i % 3] + (v - CHIGNON[i % 3]) * K + [-0.012, 0.012, 0][i % 3]);
  // Le nœud et ses deux brins ; le long pend devant l'oreille droite.
  s.sur('brin');
  tube(s, [[cx + 0.06, cy - 0.052, -0.05], [cx + 0.088, cy - 0.062, -0.068]], () => [0.018, 0.018], 1, 6, blanc, { plat: [0, 1, 0] });
  tube(s, [[cx + 0.078, cy - 0.058, -0.064], [0.075, 0.515, -0.128], [0.082, 0.45, -0.182], [0.052, 0.375, -0.196], [0.066, 0.3, -0.196]],
    () => [0.0055, 0.0055], s.n(12, 8), 4, raye, { plat: [1, 0, 0] });
  tube(s, [[cx + 0.078, cy - 0.058, -0.064], [0.05, 0.56, -0.09], [0.07, 0.545, -0.125]], () => [0.0065, 0.0065], s.n(4, 3), 4, raye, { plat: [1, 0, 0] });
  tube(s, [[0.066, 0.302, -0.196], [0.067, 0.286, -0.196]], (t) => [0.0085 + 0.004 * t, 0.0085 + 0.004 * t], 1, 5, rouge, { plat: [1, 0, 0] });
}

/** La Grande Queue : haute, nouée de ficelle, qui retombe loin derrière la nuque. */
function queue(s: Patron): void {
  const poil = rgb(POIL);
  const reflet = rgb('#4c3a5c');
  s.sur('head');
  const chemin: V3[] = [[-0.08, 0.485, 0], [-0.19, 0.555, 0], [-0.285, 0.49, 0], [-0.3, 0.36, 0], [-0.265, 0.23, 0], [-0.29, 0.13, 0]];
  tube(s, chemin, (t) => {
    const r = table([[0, 0.05, 0.05], [0.2, 0.085, 0.075], [0.55, 0.078, 0.062], [0.82, 0.055, 0.042], [1, 0.006, 0.006]], t);
    return [r[0], r[1]];
  }, s.n(12, 8), s.n(9, 7), (p) => melange(poil, reflet, Math.max(0, Math.sin(p[2] * 150 + p[1] * 25)) ** 2 * 0.6), { plat: [0, 0, 1], lustre: 0.45 });
  for (const c of [-1, 1]) {
    meche(s, [[-0.2, 0.53, 0.045 * c], [-0.33, 0.45, 0.085 * c], [-0.34, 0.31, 0.075 * c]], 0.028, c < 0 ? poil : reflet, { seg: 4, tour: 4, plat: [0, 0, 1] });
  }
  const blanc = rgb('#fbf5ea');
  const rouge = rgb('#e03a2c');
  for (const [k, c] of [blanc, rouge, blanc].entries()) {
    const n = s.n(10, 8);
    tube(s, Array.from({ length: n }, (_, i): V3 => {
      const a = (i / n) * Math.PI * 2;
      return [-0.125 - k * 0.016 + Math.cos(a) * 0.038, 0.515 + k * 0.01 - Math.cos(a) * 0.048, Math.sin(a) * 0.066];
    }), () => [0.01, 0.01], n, 4, c, { ferme: true, plat: [1, 0, 0], lustre: 0.25 });
  }
}

/** Calot de cuisine plié, posé en avant sur le crâne. */
function calot(s: Patron, couleur: string): void {
  const c = rgb(couleur);
  s.sur('head');
  const chemin: V3[] = [[0.18, 0.448, 0], [0.15, 0.51, 0], [0.085, 0.545, 0], [0.01, 0.538, 0], [-0.035, 0.5, 0]];
  tube(s, chemin, (t) => {
    const k = Math.sin(Math.PI * (0.12 + t * 0.76));
    return [0.055 + 0.095 * k, 0.022 + 0.032 * k];
  }, s.n(9, 6), s.n(10, 8), (p) => fois(c, 0.82 + 1.2 * Math.max(0, p[1] - 0.48)), { plat: [0, 0, 1], lustre: 0.2 });
  // Le passepoil jaune du pli.
  tube(s, [[0.192, 0.455, 0], [0.16, 0.534, 0], [0.088, 0.596, 0], [0.008, 0.588, 0], [-0.042, 0.53, 0]], () => [0.014, 0.008], s.n(9, 6), 4, rgb('#f2c12e'), { plat: [0, 0, 1], lustre: 0.3 });
}

export function tete(s: Patron, look: NoeLook): void {
  peauTete(s);
  nezEtOreilles(s);
  yeux(s);
  sourcils(s);
  bouches(s);
  pansement(s);
  cheveux(s, look);
  if (look.calot) calot(s, look.calot);
}
