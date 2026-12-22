// Famille 4 du poste légumes : les Bulbes, « Les Pelures ». Pelures fines, nervurées,
// claires et translucides aux bords ; cols secs torsadés et radicelles.

import type { Shape, V3 } from '../render/lowpoly';
import { type RGB, cloche, fois, lisse, melange, rgb, tube } from '../render/hero-forme';
import {
  MAT, SATIN, TAU, bandeau, beret, chaine, coque, ecartA, galbe, goutte, grain, peau, perso, profil, racinettes, trait, type Galbe,
} from './legumes-outils';

const L = 'legume' as const;

/** Nervures le long des méridiens : plus sombres, ou claires sur les bulbes pâles. */
function nervures(s: Shape, g: Galbe, n: number, t0: number, t1: number, ep: number, ton: RGB, devant?: number): void {
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU - Math.PI;
    // Sous le visage, les nervures s'arrêtent avant la bouche.
    const haut = devant !== undefined && Math.abs(a) < 0.95 ? devant : t1;
    trait(s, g, [0, 0.33, 0.66, 1].map((u) => [a + 0.05 * Math.sin(u * 5 + i * 2), t0 + (haut - t0) * u] as [number, number]), ep * (0.7 + 0.3 * ((i * 3) % 3)), ton, { pas: 9 });
  }
}

/**
 * Pelure qui se détache : collée en bas, elle s'évase et s'éclaircit vers son bord
 * dentelé, mince au point de laisser passer la lumière.
 */
function pelure(s: Shape, g: Galbe, a0: number, a1: number, t0: number, t1: number, evase: number, base: string, bord: string, nu = 8, nv = 5): void {
  const c = rgb(base);
  const d = rgb(bord);
  coque(s, g, a0, a1, () => t0, (a) => {
    const u = (a - a0) / (a1 - a0);
    return t0 + (t1 - t0) * (0.45 + 0.55 * Math.sin(Math.PI * (0.08 + 0.84 * u))) * (1 + 0.07 * Math.sin(a * 13));
  }, (a, v) => 0.008 + evase * v * v * (0.7 + 0.3 * Math.sin(a * 5)),
  (a, _t, v) => fois(melange(c, d, lisse(0.45, 1, v)), 0.88 + 0.2 * v + (Math.sin(a * 17) > 0.6 ? -0.13 : 0)), { nu, nv, double: true, lustre: 0.5 });
}

/** Col sec et torsadé. */
function col(s: Shape, pts: V3[], r: number, ton: string): void {
  const c = rgb(ton);
  tube(s, pts, (u) => [r * (1 - 0.72 * u), r * (1 - 0.72 * u)], 12, 8, (p, i, j) => fois(c, 0.72 + 0.05 * j + 0.2 * Math.max(0, Math.sin(i * 2.4 + p[1] * 40))), { lustre: MAT });
}

// --- Échalote ----------------------------------------------------------------------

const cuivre = peau('#7a3a24', '#d8906a', { grain: 0.07 });

const echalote = perso(
  {
    id: 'echalote', name: 'Échalote', role: 'sbire', family: 'bulbes', matter: L,
    kind: 'bean', w: 0.48, h: 0.82, color: '#9a5a3a', top: '#d9a07a', limb: '#5a3a26',
    skin: '#b5704a', flesh: '#e8c8d0', juice: '#e8d0d8', hp: 3,
  },
  { y: 0.47, lid: '#bc7650' },
  (s) => {
    const large = profil([[0, 0.03], [0.08, 0.18], [0.28, 0.265], [0.5, 0.245], [0.7, 0.17], [0.86, 0.085], [1, 0.022]]);
    const cz = (t: number) => 0.07 * lisse(0.6, 1, t);
    const g = galbe(s, {
      y0: 0, h: 0.84, rx: (t) => large(t) * 0.86, rz: large, cz,
      teinte: (a, t) => melange(cuivre(a, t), rgb('#c87a9a'), 0.55 * cloche(t - 0.14, 0.14)), lustre: 0.55,
    });
    nervures(s, g, 9, 0.08, 0.9, 0.016, rgb('#8a4228'), 0.3);
    pelure(s, g, 1.25, 3.3, 0.06, 0.7, 0.085, '#b86a44', '#f2c8a0');
    pelure(s, g, -2.5, -1.2, 0.05, 0.46, 0.055, '#a85a3a', '#eab490');
    bandeau(s, g, 0.615, 0.065, '#2b2b30', { pans: 0.2 });
    col(s, [[0, 0.8, cz(1)], [0.01, 0.9, cz(1) + 0.01], [-0.04, 0.97, cz(1) - 0.02], [-0.02, 1.03, cz(1) - 0.05]], 0.034, '#c89a68');
    racinettes(s, 0.02, 0.07, 0.11, '#e8d8b8', 6);
    return g;
  },
);

// --- Gousse d'ail, ninja --------------------------------------------------------------

const ivoire = peau('#b0a088', '#ded4bc', { grain: 0.035, ombre: 0.2 });
const nuitN = '#1f1f27';

const ail = perso(
  {
    id: 'ail', name: "Gousse d'ail", role: 'rapide', family: 'bulbes', matter: L,
    kind: 'bean', w: 0.42, h: 0.66, color: '#e0d6c0', top: '#fffaf0', limb: '#6a6a5a', shoe: '#1c1c1c',
    skin: '#efe6d2', flesh: '#fffaf0', juice: '#f4efe0', hp: 2,
  },
  { y: 0.39, lid: '#d2c6ac', brow: 'sournois', mouth: 'moue' },
  (s) => {
    const large = profil([[0, 0.025], [0.08, 0.16], [0.28, 0.232], [0.5, 0.21], [0.7, 0.145], [0.86, 0.062], [1, 0.006]]);
    // La pointe de la gousse se recourbe.
    const cz = (t: number) => 0.15 * lisse(0.66, 1, t) ** 2;
    const g = galbe(s, {
      y0: 0, h: 0.72, rx: (t) => large(t) * 0.84, rz: large, cz, n: 2.3,
      lobe: (a, t) => 1 - 0.07 * cloche(ecartA(a, Math.PI), 0.9) + 0.035 * cloche(ecartA(a, 2.0), 0.2) * t,
      teinte: (a, t) => melange(ivoire(a, t), rgb('#9a6a94'), Math.max(0, Math.sin(a * 7 + Math.sin(t * 6))) ** 4 * 0.55 * cloche(t - 0.72, 0.34)),
      lustre: 0.5,
    });
    pelure(s, g, 1.7, 3.6, 0.04, 0.62, 0.065, '#d8ccb4', '#f2ecde');
    // Masque sur la bouche et bandeau à longs pans.
    const noir = rgb(nuitN);
    coque(s, g, -Math.PI, Math.PI, () => 0.1, (a) => g.t(0.3 + 0.025 * cloche(ecartA(a, 0), 0.25)), (a, v) => 0.012 + 0.008 * Math.sin(v * Math.PI) + 0.004 * Math.sin(a * 7 + v * 9),
      (a, _t, v) => fois(noir, 0.9 + 0.5 * v + 0.2 * Math.sin(a * 9 + v * 11)), { nu: 22, nv: 6, lustre: 0.16 });
    bandeau(s, g, 0.515, 0.07, nuitN, { pans: 0.28 });
    goutte(s, g, -0.35, g.t(0.515), 0.022, rgb('#b8c0d0'));
    racinettes(s, 0.015, 0.05, 0.07, '#b8a888', 5);
    return g;
  },
);

// --- Ciboulette : une botte de brins ----------------------------------------------------

const brin = rgb('#3f8f2e');

/** Flèche de ciboulette : un brin creux taillé en pointe. */
function fleche(s: Shape): void {
  tube(s, [[-0.18, 0, 0], [0, 0.012, 0], [0.2, 0, 0]], (u) => [0.022 * (u > 0.8 ? (1 - u) * 5 : 1) + 0.002, 0.022 * (u > 0.8 ? (1 - u) * 5 : 1) + 0.002], 8, 7, (_p, _i, j) => fois(rgb('#5faf3e'), 0.7 + 0.07 * j), { lustre: SATIN });
  for (const k of [-1, 1]) tube(s, [[-0.12, 0, 0], [-0.2, k * 0.05, 0]], (u) => [0.016 * (1 - u), 0.006], 3, 5, rgb('#8fd060'), { lustre: MAT });
}

const tige = peau('#2a6a20', '#6cbc44', { grain: 0.08, ombre: 0.28 });

const ciboulette = perso(
  {
    id: 'ciboulette', name: 'Ciboulette', role: 'tireur', family: 'bulbes', matter: L,
    kind: 'long', w: 0.26, h: 1.4, color: '#3f8f2e', top: '#6fbf4a',
    projectile: fleche, limb: '#2f5e22',
    skin: '#3f8f2e', flesh: '#a8e080', juice: '#8fcf6a', leaf: '#3f8f2e', hp: 2,
  },
  { y: 0.86, lid: '#4f9e34', mouth: 'moue', toothpick: true },
  (s) => {
    // Le maître brin porte le visage.
    const large = profil([[0, 0.07], [0.06, 0.115], [0.3, 0.105], [0.6, 0.128], [0.85, 0.105], [1, 0.025]]);
    const g = galbe(s, { y0: 0, h: 1.2, rx: large, teinte: tige, seg: 18, rangs: 18, lustre: 0.55 });
    // La botte : brins creux qui s'ouvrent en éventail.
    const brins: [number, number, number, number, number][] = [
      [-0.02, -0.13, 1.42, -0.2, 0.05], [-0.09, -0.06, 1.62, -0.06, 0.052], [-0.07, 0.11, 1.48, 0.2, 0.052],
      [-0.12, 0.04, 1.3, 0.08, 0.046], [0.02, 0.14, 1.12, 0.27, 0.044], [0.06, -0.12, 0.62, -0.21, 0.04],
    ];
    brins.forEach(([x, z, h, ouvre, r], i) => {
      tube(s, [[x * 0.5, 0.02, z * 0.7], [x, h * 0.38, z], [x * 1.3, h * 0.72, z + ouvre * 0.3], [x * 1.7, h, z + ouvre]],
        (u) => [r * (1 - 0.82 * Math.max(0, u - 0.6) * 2.5) + 0.004, r * (1 - 0.82 * Math.max(0, u - 0.6) * 2.5) + 0.004], 10, 8, (p) => fois(brin, 0.55 + 0.5 * (p[1] / 1.5) + 0.12 * (i % 3)), { lustre: 0.5 });
    });
    // Fleur mauve au bout du plus haut brin.
    const fleur: V3 = [-0.155, 1.63, -0.12];
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const e = -0.4 + (i / 9) * 1.9;
      const d: V3 = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)];
      tube(s, [fleur, [fleur[0] + d[0] * 0.1, fleur[1] + d[1] * 0.1, fleur[2] + d[2] * 0.1]], (u) => [0.008 + 0.03 * u * (u > 0.9 ? 0.6 : 1), 0.008 + 0.022 * u], 3, 5, (_p, _k, j) => fois(rgb('#a866c8'), 0.6 + 0.16 * j), { lustre: MAT });
    }
    // Lien de raphia noué.
    const raphia = rgb('#d8b878');
    for (const y of [0.29, 0.335]) {
      tube(s, Array.from({ length: 9 }, (_, i): V3 => {
        const a = (i / 9) * TAU;
        return [Math.cos(a) * 0.148 - 0.015, y + 0.012 * Math.sin(a), Math.sin(a) * 0.19];
      }), () => [0.02, 0.02], 18, 5, fois(raphia, y > 0.3 ? 1.05 : 0.85), { ferme: true, lustre: MAT });
    }
    for (const [dx, dy] of [[0.09, -0.14], [0.02, -0.17]]) tube(s, [[0.08, 0.31, -0.17], [0.11 + dx * 0.2, 0.29, -0.22], [0.08 + dx, 0.31 + dy, -0.22]], () => [0.016, 0.008], 6, 5, raphia, { lustre: MAT });
    goutte(s, g, -0.8, 0.5, 0.018, rgb('#a0e070'));
    return g;
  },
);

// --- Poireau ------------------------------------------------------------------------------

/** Feuille large pliée en gouttière, qui retombe au bout. */
function feuillePoireau(s: Shape, base: V3, milieu: V3, bout: V3, large: number, k: number): void {
  const bas = rgb('#8ab850');
  const haut = rgb('#2c5a2c');
  tube(s, [base, milieu, bout], (u) => [large * Math.sin(Math.PI * (0.22 + 0.76 * u)) + 0.006, 0.022 * (1 - u) + 0.006], 9, 8,
    (p, i) => fois(melange(bas, haut, lisse(1.45, 2.15, p[1])), k * (i === 2 || i === 6 ? 1.3 : i === 0 || i === 4 ? 0.82 : 1)), { plat: [0.55, 0, 1], lustre: 0.3 });
}

const poireau = perso(
  {
    id: 'poireau', name: 'Poireau', role: 'costaud', family: 'bulbes', matter: L,
    kind: 'long', w: 0.7, h: 2.0, color: '#f0f4e4', top: '#4f8a2e',
    reach: 2.0, limb: '#5a7a3a',
    skin: '#e8efd8', flesh: '#f4f8ea', juice: '#dfe8c8', leaf: '#4f8a2e', hp: 7,
  },
  { y: 1.2, lid: '#bcd488', mouth: 'dents' },
  (s) => {
    const large = profil([[0, 0.14], [0.04, 0.34], [0.12, 0.375], [0.24, 0.315], [0.5, 0.31], [0.78, 0.3], [0.92, 0.27], [1, 0.2]]);
    const g = galbe(s, {
      y0: 0, h: 1.72, rx: large, seg: 26, rangs: 22,
      lobe: (a, t) => 1 + 0.018 * Math.cos(9 * a) * t,
      // Blanc au pied, puis le vert monte.
      teinte: (a, t) => {
        let c = melange(rgb('#cfcab0'), rgb('#d8dcba'), lisse(0, 0.3, t));
        c = melange(c, rgb('#b4cc80'), lisse(0.44, 0.68, t));
        c = melange(c, rgb('#5c8c38'), lisse(0.72, 0.98, t));
        return fois(c, (1 - 0.2 * (1 - lisse(0, 0.3, t))) * (1 + 0.07 * Math.cos(9 * a) + 0.03 * grain(a, t)));
      },
      lustre: SATIN,
    });
    // Gaines emboîtées en V sur le haut du fût.
    for (const [a, t, ton] of [[-1.25, 0.8, '#a8c870'], [1.5, 0.72, '#b8d488'], [Math.PI, 0.66, '#c8dc9c']] as const) {
      coque(s, g, a - 0.85, a + 0.85, () => t - 0.22, (x) => t + 0.2 * (1 - Math.abs(x - a) / 0.85), (_x, v) => 0.006 + 0.04 * v * v,
        (_x, _t, v) => fois(rgb(ton), 0.78 + 0.35 * v), { nu: 9, nv: 5, double: true });
    }
    feuillePoireau(s, [0, 1.55, -0.14], [-0.04, 2.06, -0.36], [-0.04, 2.0, -0.78], 0.15, 1.05);
    feuillePoireau(s, [-0.04, 1.6, 0.12], [-0.12, 2.14, 0.32], [-0.14, 2.14, 0.76], 0.15, 0.9);
    feuillePoireau(s, [-0.12, 1.55, -0.04], [-0.34, 2.08, -0.08], [-0.68, 2.0, -0.2], 0.16, 0.8);
    feuillePoireau(s, [-0.05, 1.65, 0], [-0.06, 2.24, 0.02], [0.04, 2.52, -0.1], 0.14, 1.1);
    feuillePoireau(s, [0.06, 1.55, 0.1], [0.02, 1.98, 0.24], [-0.16, 2.34, 0.4], 0.12, 1.2);
    chaine(s, g, 0.82, 0.2, 0.03);
    // Barbe de radicelles.
    racinettes(s, 0.07, 0.24, 0.17, '#e4d4a8', 13);
    goutte(s, g, -0.95, 0.36, 0.028, rgb('#e8f0d0'));
    return g;
  },
);

// --- Oignon --------------------------------------------------------------------------------

const BULBE = [[0, 0.1], [0.07, 0.32], [0.24, 0.45], [0.46, 0.475], [0.68, 0.405], [0.84, 0.255], [0.93, 0.125], [1, 0.07]];
const ambre = peau('#8a4a14', '#e4a440', { grain: 0.06 });

const oignon = perso(
  {
    id: 'oignon', name: 'Oignon', role: 'soutien', family: 'bulbes', matter: L,
    kind: 'ball', w: 0.9, h: 0.88, color: '#b5702a', top: '#e0a24a', limb: '#5a3a1a',
    skin: '#c9842e', flesh: '#f4ecd8', juice: '#efe6c8', hp: 4,
  },
  { y: 0.52, lid: '#cc8830', brow: 'blase', mouth: 'moue' },
  (s) => {
    const large = profil(BULBE);
    const g = galbe(s, {
      y0: 0, h: 0.9, rx: (t) => large(t) * 0.95, rz: large, seg: 28, rangs: 20,
      teinte: (a, t) => melange(ambre(a, t), rgb('#ffd890'), 0.5 * cloche(ecartA(a, -0.85), 0.25) * cloche(t - 0.66, 0.16)), lustre: 0.6,
    });
    nervures(s, g, 13, 0.07, 0.95, 0.018, rgb('#92501a'), 0.24);
    pelure(s, g, 0.95, 2.5, 0.05, 0.64, 0.14, '#b8701e', '#f8cc78', 9);
    pelure(s, g, -2.6, -1.3, 0.04, 0.52, 0.11, '#a86218', '#f2bc62', 8);
    pelure(s, g, 2.45, 4.0, 0.1, 0.74, 0.08, '#c47e2a', '#ffdc9a', 9);
    col(s, [[0, 0.86, 0], [0.01, 0.98, 0.02], [-0.05, 1.07, 0.08], [-0.03, 1.13, 0.13]], 0.065, '#d0a060');
    beret(s, 0.73, 0.255, '#4a3a2a', { z: -0.04 });
    racinettes(s, 0.035, 0.11, 0.1, '#e0c898', 7);
    goutte(s, g, -1.0, 0.36, 0.024, rgb('#f0b858'));
    return g;
  },
);

// --- Tonton Oignon : un bulbe à couches --------------------------------------------------

const vieil = peau('#6c340e', '#dc9838', { grain: 0.07 });

const tonton = perso(
  {
    id: 'tonton-oignon', name: 'Tonton Oignon', role: 'caid', family: 'bulbes', matter: L, ingredient: 'Pelure de Tonton Oignon',
    kind: 'ball', w: 2.4, h: 2.3, color: '#a8662a', top: '#e3a54e',
    limb: '#5a3a1a', skin: '#c9842e', flesh: '#f4ecd8', juice: '#efe6c8', scale: 1.2, hp: 14,
  },
  { y: 1.39, lid: '#c47c2a', brow: 'colere', mouth: 'rictus' },
  (s) => {
    const large = profil(BULBE);
    const g = galbe(s, {
      y0: 0, h: 2.32, rx: (t) => large(t) * 2.47, rz: (t) => large(t) * 2.53, seg: 36, rangs: 24,
      lobe: (a, t) => 1 + 0.012 * Math.cos(11 * a) * t,
      teinte: (a, t) => melange(vieil(a, t), rgb('#ffd488'), 0.45 * cloche(ecartA(a, -0.8), 0.25) * cloche(t - 0.66, 0.17)), lustre: 0.55,
    });
    nervures(s, g, 17, 0.07, 0.95, 0.036, rgb('#70380c'), 0.2);
    // Couches de pelure : un col devant, puis des pans de plus en plus hauts.
    coque(s, g, -Math.PI, Math.PI, () => 0.05, (a) => 0.22 + 0.04 * Math.abs(Math.sin(a * 5.5)) + 0.05 * lisse(0.3, 1.5, Math.abs(ecartA(a, 0))), (a, v) => 0.02 + 0.17 * v * v * (0.75 + 0.25 * Math.sin(a * 5)),
      (a, _t, v) => fois(melange(rgb('#9a5416'), rgb('#f6c474'), lisse(0.5, 1, v)), 0.8 + 0.28 * v + (Math.sin(a * 23) > 0.6 ? -0.12 : 0)), { nu: 45, nv: 5, double: true, lustre: 0.5 });
    pelure(s, g, 0.8, 2.3, 0.12, 0.68, 0.3, '#b0661c', '#ffd68c', 11, 6);
    pelure(s, g, -2.45, -1.15, 0.12, 0.55, 0.24, '#a45c16', '#f8c470', 10, 6);
    pelure(s, g, 2.1, 3.75, 0.18, 0.86, 0.2, '#c07826', '#ffe0a0', 11, 6);
    pelure(s, g, -3.6, -2.2, 0.16, 0.76, 0.17, '#b87020', '#fad494', 10, 6);
    // Grosse moustache poivre et sel.
    const poil = rgb('#b9ad9c');
    for (const k of [-1, 1]) {
      const p = (z: number, y: number, e: number): V3 => g.surf(k * z, y, e);
      tube(s, [p(0.02, 1.14, 0.09), p(0.24, 1.17, 0.13), p(0.5, 1.03, 0.12), p(0.72, 1.01, 0.11), p(0.82, 1.17, 0.1)],
        (u) => [0.09 * Math.sin(Math.PI * (0.3 + 0.68 * u)) + 0.008, 0.06 * (1 - u * 0.7)], 16, 8, (_p, i, j) => fois(poil, 0.66 + (i % 2) * 0.16 + 0.018 * j), { plat: [0, 1, 0], lustre: 0.3 });
    }
    col(s, [[0, 2.22, 0], [0.02, 2.55, 0.03], [-0.1, 2.76, 0.16], [-0.06, 2.9, 0.34]], 0.19, '#c89050');
    for (const [z, x] of [[0.2, -0.1], [-0.12, -0.2]]) col(s, [[x * 0.3, 2.25, z * 0.3], [x, 2.55, z * 1.3], [x * 2, 2.62, z * 2.2]], 0.07, '#a87838');
    beret(s, 1.95, 0.64, '#2b2b30', { z: -0.1 });
    racinettes(s, 0.09, 0.34, 0.26, '#d8bc88', 11);
    goutte(s, g, -1.05, 0.45, 0.06, rgb('#f0b050'));
    return g;
  },
);


export const BULBES = { sbire: echalote, rapide: ail, tireur: ciboulette, costaud: poireau, soutien: oignon, caid: tonton };
