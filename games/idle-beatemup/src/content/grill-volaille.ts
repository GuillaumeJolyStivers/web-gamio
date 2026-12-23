// Famille 7 du poste grill : « La Basse-Cour ». Peaux croustillantes dorées et
// cloquées, os manchonnés, ficelle de cuisine, magret quadrillé.

import {
  bloc, cordon, feuille, ficelle, fut, os, papillote, perles, trait, viande, pastille,
  lisse, melange, rgb, bruit, fois, tube, nappe, type Bloc, type RGB, type V3, bille, chaine,
} from './grill-forme';
import type { Shape } from '../render/lowpoly';

const V = 'viande' as const;
const SAUCE = '#7a3b1e';

/** Peau rôtie : dégradé doré, plaques plus saisies et reflets blonds. */
function peau(bas: string, haut: string, saisi: string) {
  const a = rgb(bas);
  const b = rgb(haut);
  const c = rgb(saisi);
  return (p: V3, ang: number, v: number): RGB => {
    const n = bruit(ang * 1.3, p[1] * 4.2, p[2] * 3);
    let k = melange(a, b, lisse(0.05, 0.95, v + n * 0.12));
    k = melange(k, c, lisse(0.2, 0.65, n) * 0.75);
    return fois(k, 1 + lisse(0.3, 0.8, -n) * 0.14);
  };
}

/** Cloques croustillantes semées sur la face. */
function cloques(s: Shape, b: Bloc, pts: [number, number, number][], color: string): void {
  const c = rgb(color);
  for (const [z, y, r] of pts) pastille(s, b.surf, z, y, r, r * 0.8, 0, c, { bombe: r * 0.45, lustre: 0.7, seg: 7 });
}

/** Plume souple : hampe courbe, barbes plates, pointe éclaircie. */
function plume(s: Shape, a: V3, m: V3, b: V3, large: number, color: string): void {
  const c = rgb(color);
  const clair = rgb('#ffd8ee');
  tube(s, [a, m, b], (t) => {
    const k = large * Math.max(0.12, Math.sin(Math.PI * (0.1 + 0.85 * t))) * (1 - 0.18 * Math.sin(t * 16) ** 2);
    return [k, k * 0.42];
  }, 6, 6, (_p, _i, j) => melange(c, clair, lisse(2, 7, j)), { lustre: 0.25, plat: [0, 0.3, 1] });
}

/** Aile repliée le long d'un flanc : trois plumes-phalanges soudées, pointe grillée. */
function aileron(s: Shape, pts: V3[], r: number, color: string, haut: string): void {
  const a = rgb(color);
  const b = rgb(haut);
  const c = rgb('#6a2a0c');
  tube(s, pts, (t) => {
    const k = r * (0.55 + 0.55 * Math.sin(Math.PI * Math.min(0.85, t * 0.8 + 0.12))) * (1 - 0.6 * lisse(0.75, 1, t)) * (1 + 0.16 * Math.sin(t * 13));
    return [k, k * 0.55];
  }, 11, 8, (p, _i, j) => melange(melange(a, b, 0.5 + bruit(p[1] * 5, p[2] * 5) * 0.8), c, lisse(9, 15, j)), { lustre: 0.55, plat: [0, 1, 0] });
}

/** Cuisse de volaille dressée : gigot bombé, manche d'os et papillote. */
function cuisse(s: Shape, de: V3, a: V3, r: number, color: string, haut: string, frange: boolean): void {
  const d: V3 = [a[0] - de[0], a[1] - de[1], a[2] - de[2]];
  const at = (u: number): V3 => [de[0] + d[0] * u, de[1] + d[1] * u, de[2] + d[2] * u];
  const c0 = rgb(color);
  const c1 = rgb(haut);
  tube(s, [de, at(0.35), at(0.68)], (t) => {
    const k = r * (0.75 + 0.45 * Math.sin(Math.PI * Math.min(0.8, t * 0.75 + 0.05)) - 0.5 * lisse(0.45, 1, t));
    return [k, k * 0.92];
  }, 7, 9, (p, _i, j) => fois(melange(c0, c1, j / 9), 1 + bruit(p[1] * 6, p[2] * 6) * 0.14), { lustre: 0.6 });
  os(s, [at(0.6), at(0.8), at(0.95), at(1.08)], r * 0.24);
  if (frange) papillote(s, at(0.83), d, r * 0.34, r * 0.42);
}

const PILON = [[-0.01, 0.07, 0.08], [0.09, 0.2, 0.24], [0.28, 0.25, 0.3], [0.48, 0.245, 0.29], [0.66, 0.19, 0.21], [0.78, 0.11, 0.12, -0.02], [0.85, 0.075, 0.08, -0.03]];

const CUISSE = [[0.02, 0.06, 0.07, -0.02], [0.1, 0.11, 0.12, -0.01], [0.24, 0.17, 0.2], [0.44, 0.246, 0.29], [0.62, 0.245, 0.29], [0.79, 0.18, 0.22], [0.91, 0.05, 0.08]];

const POULET = [[0, 0.16, 0.2], [0.1, 0.48, 0.5], [0.3, 0.64, 0.66], [0.55, 0.678, 0.69], [0.8, 0.62, 0.65], [0.98, 0.45, 0.48], [1.1, 0.13, 0.16]];

export const VOLAILLE = {
  sbire: viande({
    profil: PILON,
    id: 'pilon', name: 'Pilon', role: 'sbire', family: 'volaille', matter: V,
    kind: 'bean', w: 0.58, h: 0.8, color: '#b8661e', top: '#e09a44', acc: [['bandana', '#d9a21c']],
    limb: '#6a3a1a', skin: '#b8703a', flesh: '#f0d8c0', juice: '#c98a3a', hp: 3,
  }, (s) => {
    const b = bloc(s, {
      profil: PILON,
      n: 2, seg: 28, rangs: 15, teint: peau('#96460e', '#eaa444', '#6e2a08'), lustre: 0.62,
    });
    // Bord de peau retroussé et manche d'os, penché derrière le bandana.
    os(s, [[-0.06, 0.74, 0.08], [-0.09, 0.9, 0.15], [-0.1, 1.0, 0.21], [-0.1, 1.1, 0.25]], 0.052);
    cloques(s, b, [[-0.15, 0.2, 0.045], [0.12, 0.13, 0.032], [0.19, 0.28, 0.028], [-0.21, 0.46, 0.028]], '#a85410');
    for (const [z, y] of [[0.02, 0.2], [-0.1, 0.11]]) trait(s, b.surf, [[z - 0.1, y - 0.02], [z, y + 0.025], [z + 0.1, y + 0.03]], 0.03, '#6a2a08', 0.5);
    perles(s, b.surf, [[0.21, 0.5, 0.02]], '#e8a832');
  }),
  rapide: viande({
    id: 'aile', name: 'Aile', role: 'rapide', family: 'volaille', matter: V,
    kind: 'slab', w: 0.5, h: 0.5, d: 0.22, color: '#c07428', top: '#e8a850', acc: [['casquette', '#c8321f']],
    face: { brow: 'sournois', mouth: 'dents' },
    limb: '#6a3a1a', skin: '#c98a4a', flesh: '#f0d8c0', juice: '#c98a3a', hp: 2,
  }, (s) => {
    const b = bloc(s, {
      profil: [[0, 0.04, 0.08], [0.06, 0.1, 0.19], [0.2, 0.113, 0.26], [0.36, 0.112, 0.25], [0.46, 0.085, 0.19], [0.52, 0.02, 0.06]],
      n: 2.5, seg: 24, rangs: 12, teint: peau('#a0560f', '#eeae50', '#7a3408'), lustre: 0.62,
    });
    // Les deux ailerons, déployés comme pour planer, bouts grillés.
    for (const k of [-1, 1]) {
      aileron(s, [[-0.06, 0.2, k * 0.2], [-0.09, 0.38, k * 0.4], [-0.1, 0.3, k * 0.5], [-0.11, 0.54, k * 0.66]], 0.085, '#b86416', '#eaa848');
      for (const [y, z] of [[0.36, 0.46], [0.3, 0.55]]) feuille(s, [-0.1, y, k * z], [-0.1, y - 0.14, k * (z + 0.08)], 0.04, '#c87820', '#7a3408', 0.45, 4);
    }
    cloques(s, b, [[-0.15, 0.09, 0.026], [0.13, 0.07, 0.02], [0.18, 0.38, 0.018]], '#a85410');
    trait(s, b.surf, [[-0.14, 0.03], [0.0, 0.07], [0.13, 0.12]], 0.028, '#6a2a08', 0.5);
  }),
  tireur: viande({
    profil: CUISSE,
    id: 'cuisse-confite', name: 'Cuisse confite', role: 'tireur', family: 'volaille', matter: V,
    kind: 'bean', w: 0.58, h: 0.9, color: '#9a5018', top: '#c87a32', acc: [['bonnet', '#3a3a3a']],
    face: { mouth: 'moue', toothpick: true },
    projectile: (s) => {
      fut(s, [[-0.09, 0.005, 0.005], [-0.05, 0.065, 0.065], [0.01, 0.07, 0.07], [0.06, 0.035, 0.035], [0.13, 0.002, 0.002]], '#d89828', '#ffe488', 0.9, 10);
    },
    limb: '#6a3a1a', skin: '#9a5a2a', flesh: '#d89078', juice: '#e8c060', hp: 2,
  }, (s) => {
    const b = bloc(s, {
      profil: CUISSE,
      n: 2, seg: 28, rangs: 15, teint: peau('#6e2c08', '#cc782a', '#4e1c06'), lustre: 0.75,
    });
    // Manchon d'os au pied, là où la chair s'est rétractée.
    for (const k of [-1, 1]) os(s, [[-0.04, 0.2, k * 0.05], [-0.03, 0.08, k * 0.16], [-0.02, 0.0, k * 0.23]], 0.03);
    cordon(s, [b.autour(-1.4, 0.2, -0.01), b.autour(0, 0.17, 0), b.autour(1.4, 0.2, -0.01)], () => 0.028, '#c8782c', '#8a4410', 10);
    trait(s, b.surf, [[-0.2, 0.25], [-0.03, 0.3], [0.17, 0.34]], 0.035, '#4e1c06', 0.6);
    perles(s, b.surf, [[-0.19, 0.42, 0.03], [0.2, 0.3, 0.026], [0.1, 0.22, 0.018], [0.21, 0.6, 0.018]], '#e8a832');
    // Grains de gros sel et brin de thym.
    for (const [z, y] of [[-0.1, 0.33], [0.08, 0.28], [0.02, 0.8], [-0.14, 0.72]]) bille(s, b.surf(z, y, 0.006), [0.026, 0.026, 0.026], '#e8e0cc', 0.7, 5);
  }),
  costaud: viande({
    profil: POULET,
    id: 'poulet-roti', name: 'Poulet rôti', role: 'costaud', family: 'volaille', matter: V,
    kind: 'ball', w: 1.35, h: 1.1, color: '#b0601a', top: '#e09c40', acc: [],
    face: { mouth: 'dents' },
    limb: '#6a3a1a', skin: '#b86a2a', flesh: '#f0d8c0', juice: '#c98a3a', stain: 6, hp: 7,
  }, (s, corps) => {
    chaine(s, corps, false);
    const b = bloc(s, {
      profil: POULET,
      n: 2, seg: 24, rangs: 12, teint: peau('#96480c', '#f0a840', '#742c06'), lustre: 0.65,
      bosse: (a, y) => 1 - 0.035 * Math.exp(-((Math.sin(a / 2) * 6) ** 2)) * lisse(0.8, 0.95, y),
    });
    for (const k of [-1, 1] as const) {
      cuisse(s, [-0.1, 0.55, k * 0.5], [-0.14, 1.45, k * 0.7], 0.24, '#a04c0c', '#e89c38', true);
      aileron(s, [b.autour(k * 1.45, 0.7, -0.04), b.autour(k * 1.5, 0.45, 0.07), b.autour(k * 1.05, 0.26, 0.05), b.autour(k * 0.85, 0.3, 0.02)], 0.14, '#a8540e', '#eaa440');
    }
    ficelle(s, b, 0.24, 0.018, 0.02, 16);
    cloques(s, b, [[-0.3, 0.14, 0.07], [0.2, 0.1, 0.05], [0.4, 0.34, 0.05], [-0.3, 0.96, 0.055]], '#b05a10');
    trait(s, b.surf, [[-0.3, 0.33], [0, 0.29], [0.3, 0.33]], 0.04, '#742c06', 0.55);
    for (const k of [-1, 1]) {
      feuille(s, [0.45, 0.98, k * 0.12], [0.36, 1.18, k * 0.34], 0.07, '#3c6a2a', '#7cac48', 0.2, 5);
    }
    perles(s, b.surf, [[-0.5, 0.66, 0.035], [0.48, 0.58, 0.03]], '#f0b23c');
  }),
  soutien: viande({
    id: 'peau-croustillante', name: 'Peau croustillante', role: 'soutien', family: 'volaille', matter: V,
    kind: 'disc', w: 0.85, h: 0.85, d: 0.15, color: '#d09038', top: '#ecc06a', acc: [['beret', '#6a3a1a']],
    face: { brow: 'blase', mouth: 'moue' },
    offhand: (s) => {
      // Carapace : une grande chips de peau, bombée et cloquée.
      const c = rgb('#b87020');
      const d = rgb('#f2cc74');
      tube(s, [[0.08, 0.05, 0], [0.125, 0.05, 0], [0.17, 0.05, 0]], (t) => {
        const k = 0.36 * (t < 0.5 ? 0.86 + t * 0.28 : 1 - (t - 0.5) * 0.9);
        return [k, k];
      }, 4, 18, (p) => melange(c, d, 0.5 + bruit(p[1] * 9, p[2] * 9) * 0.7), { lustre: 0.6, plat: [0, 0, 1] });
      for (const [y, z, r] of [[0.05, 0, 0.11], [0.2, 0.14, 0.08], [-0.12, -0.13, 0.09], [-0.1, 0.17, 0.06], [0.18, -0.16, 0.07]]) {
        bille(s, [0.17, y, z], [r * 0.5, r, r], '#e8b04c', 0.65);
      }
    },
    limb: '#6a3a1a', skin: '#d99a4a', flesh: '#f0d8a8', juice: '#e8c060', hp: 4,
  }, (s) => {
    // Galette de peau au bord frisé, roussi, couverte de cloques.
    const clair = rgb('#eec468');
    const roux = rgb('#a85a14');
    const b = bloc(s, {
      profil: [[0.0, 0.03, 0.08], [0.06, 0.08, 0.25], [0.2, 0.09, 0.39], [0.42, 0.092, 0.425], [0.64, 0.09, 0.39], [0.79, 0.08, 0.25], [0.86, 0.03, 0.08]],
      n: 2, seg: 30, rangs: 12, bosse: (a, y) => 1 + 0.05 * Math.sin(y * 31 + Math.sin(a) * 3) * Math.abs(Math.sin(a)), lustre: 0.55,
      teint: (p) => {
        const d = Math.hypot((p[1] - 0.43) / 0.43, p[2] / 0.42);
        return melange(fois(clair, 1 + bruit(p[1] * 6, p[2] * 6) * 0.14), roux, lisse(0.66, 0.98, d));
      },
    });
    const bord: V3[] = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = 0.4 + (i % 2) * 0.04;
      bord.push([(i % 2 ? 0.045 : -0.035), 0.43 + Math.cos(a) * r, Math.sin(a) * r]);
    }
    cordon(s, bord, (t) => 0.043 + 0.012 * Math.sin(t * 80), '#dc9a3c', '#8a430c', 32, true);
    cloques(s, b, [[-0.22, 0.2, 0.06], [0.12, 0.13, 0.05], [0.26, 0.3, 0.04], [-0.27, 0.62, 0.045], [0.2, 0.71, 0.05], [-0.06, 0.75, 0.035]], '#e0a848');
    for (const k of [-1, 1]) trait(s, b.surf, [[k * 0.34, 0.18], [k * 0.14, 0.23], [-k * 0.1, 0.3]], 0.022, '#9a5010', 0.5);
  }),
  caid: viande({
    id: 'madame-magret', name: 'Madame Magret', role: 'caid', family: 'volaille', matter: V, ingredient: 'Plume de Madame Magret',
    kind: 'slab', w: 2.0, h: 2.2, d: 0.7, color: '#8a2a24', top: '#e8d8c0', acc: [['boucle', '#e2b33c']],
    face: { shades: true, mouth: 'rictus' },
    limb: '#5a1e1a', skin: '#8a2a24', flesh: '#c84050', juice: SAUCE, scale: 1.2, hp: 14,
  }, (s) => {
    // Chair rosée en bas, épaisse peau dorée et quadrillée en capeline sur le haut.
    const chair0 = rgb('#8a2c26');
    const chair1 = rgb('#c05a4c');
    const gras = rgb('#f0ddb8');
    const cuir = rgb('#cc8a3c');
    const ligne = (z: number) => 1.66 + 0.1 * Math.cos(z * 3.4) - 0.28 * lisse(0.6, 1.0, Math.abs(z));
    const b = bloc(s, {
      profil: [[0, 0.2, 0.3], [0.14, 0.32, 0.66], [0.5, 0.35, 0.9], [1.1, 0.352, 1.0], [1.65, 0.35, 0.99], [2.0, 0.3, 0.82], [2.2, 0.12, 0.36]],
      n: 3, seg: 44, rangs: 26, lustre: 0.5,
      teint: (p, a) => {
        const h = p[1] - ligne(p[2]);
        let c = melange(chair0, chair1, lisse(0.1, 1.5, p[1]));
        c = melange(c, gras, lisse(-0.09, -0.02, h));
        c = melange(c, cuir, lisse(0.08, 0.18, h));
        return fois(c, 1 + bruit(a * 2, p[1] * 4) * 0.1 - 0.2 * lisse(0.8, 1, Math.abs(Math.sin(a))) * (1 - lisse(-0.1, 0, h)));
      },
    });
    // Quadrillage : sur la peau du haut et sur la chair du bas.
    for (let i = -3; i <= 3; i++) {
      const z = i * 0.27;
      for (const k of [-1, 1]) {
        trait(s, b.surf, [[z - k * 0.2, 1.84], [z, 1.99], [z + k * 0.2, 2.13]], 0.038, '#7a3a0c', 0.55, 0.01);
        if (Math.abs(i) < 3) trait(s, b.surf, [[z - k * 0.2, 0.08], [z, 0.3], [z + k * 0.2, 0.52]], 0.042, '#4a1610', 0.45, 0.008);
      }
    }
    // Bourrelet de peau qui fait capeline.
    const pts: [number, number][] = [[-0.96, 1.42], [-0.62, 1.66], [-0.3, 1.74], [0, 1.77], [0.3, 1.74], [0.62, 1.66], [0.96, 1.42]];
    cordon(s, pts.map(([z, y]) => b.surf(z, y, 0.005)), (t) => 0.05 + 0.025 * Math.sin(Math.PI * t), '#f2e0ba', '#d8a860', 26);
    // Petit foulard noué sous le menton.
    const rose = rgb('#e8489c');
    nappe(s, 9, 3, (i, j) => {
      const u = i / 4 - 1;
      const y = 0.77 - (j / 2) * 0.24 * (1 - Math.abs(u));
      return b.surf(u * 0.34, y + 0.025 * u * u, 0.025);
    }, (_p, i, j) => fois(rose, 1.1 - j * 0.14 - (i % 2) * 0.12), { double: true, lustre: 0.15, dedans: (p) => [p[0] - 1, p[1], p[2]] });
    tube(s, [-0.4, -0.15, 0.15, 0.4].map((z) => b.surf(z, 0.79, 0.035)), () => [0.042, 0.03], 8, 5, fois(rose, 0.85), { lustre: 0.15 });
    bille(s, b.surf(-0.24, 0.76, 0.06), [0.13, 0.13, 0.15], '#d0367e', 0.2);
    // Plumes de scène en éventail derrière la tête.
    const teintes = ['#e84aa0', '#f4f0e8', '#8a3ac0'];
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.32;
      feuille(s, [-0.28, 1.9, Math.sin(a) * 0.4], [-0.45, 2.0 + Math.cos(a) * 0.85, Math.sin(a) * 1.25], 0.17, teintes[Math.abs(i) % 3], '#fff0f8', 0.18, 7);
    }
    // Boa : longues plumes souples qui retombent en deux rangs sur les épaules.
    const duvet = ['#e85aa8', '#c8367e', '#f07cc0', '#9a48c0'];
    for (const k of [-1, 1]) {
      for (let i = 0; i < 20; i++) {
        const rang = i % 2;
        const a = k * (0.46 + i * 0.08);
        const y = 0.98 - rang * 0.17 - i * 0.006 + Math.sin(i * 2.3) * 0.03;
        const vers = k * (0.16 + 0.2 * Math.sin(i * 1.7));
        const long = 0.36 + 0.12 * Math.abs(Math.sin(i * 2.9));
        plume(s, b.autour(a, y + 0.07, 0.03), b.autour(a + vers * 0.4, y - long * 0.15, 0.3), b.autour(a + vers, y - long, 0.2 + rang * 0.06), 0.1, duvet[(i + rang * 2) % 4]);
      }
    }
    perles(s, b.surf, [[-0.72, 1.2, 0.055], [0.76, 0.66, 0.045]], '#b0481f');
  }),
};
