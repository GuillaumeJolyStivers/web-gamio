// Famille 3 du poste légumes : les Légumes d'été, « Les Solaires ». Peaux humides et
// brillantes (reflets peints, gouttes d'eau), calices charnus, cuir pour la caïd.

import type { Shape } from '../render/lowpoly';
import { cloche, fois, lisse, melange, nappe, rgb, tube } from '../render/hero-forme';
import {
  HUMIDE, MAT, SATIN, TAU, bandeau, beret, calice, casquette, chaine, coque, ecartA, galbe, goutte, grain, oeuf, peau, perso, profil, trait,
} from './legumes-outils';

const L = 'legume' as const;

/** Reflet vertical peint sur la face éclairée (côté caméra). */
const reflet = (a: number, t: number, ou = -0.85): number => cloche(ecartA(a, ou), 0.22) * cloche(t - 0.68, 0.17);

// --- Tomate cerise --------------------------------------------------------------------

const cerise = peau('#8c0f08', '#ea3a1e', { grain: 0.03, ombre: 0.3 });

const tomate = perso(
  {
    id: 'tomate-cerise', name: 'Tomate cerise', role: 'sbire', family: 'ete', matter: L,
    kind: 'ball', w: 0.62, h: 0.56, color: '#b0200f', top: '#e2402a', limb: '#3f6d22',
    skin: '#c0261a', flesh: '#f06a4a', juice: '#e8402a', leaf: '#3f7a2b', hp: 3,
  },
  { y: 0.33, lid: '#cc2c18' },
  (s) => {
    const g = galbe(s, {
      y0: 0, h: 0.57, rx: oeuf(0.3), rz: oeuf(0.315),
      lobe: (a, t) => 1 + 0.035 * Math.cos(6 * a) * lisse(0.6, 0.95, t),
      dy: (_a, t) => -0.035 * cloche(1 - t, 0.09),
      teinte: (a, t) => melange(cerise(a, t), rgb('#ff9a6a'), 0.75 * reflet(a, t)), lustre: HUMIDE,
    });
    bandeau(s, g, 0.465, 0.075, '#1e5aa8', { pans: 0.19 });
    for (const a of [-1.2, -0.45, 0.35]) goutte(s, g, a, g.t(0.465), 0.013, rgb('#d8e4f4'));
    calice(s, 0, 0.545, 0, { long: 0.19, large: 0.05, chute: 0.28, queue: 0.11 });
    goutte(s, g, -0.95, 0.34, 0.027, rgb('#f0583a'));
    goutte(s, g, -0.72, 0.21, 0.016, rgb('#f0583a'));
    return g;
  },
);

// --- Piment ----------------------------------------------------------------------------

const braise = peau('#b01408', '#ee2a12', { grain: 0.04, ombre: 0.24 });

const piment = perso(
  {
    id: 'piment', name: 'Piment', role: 'rapide', family: 'ete', matter: L,
    kind: 'cone', w: 0.36, h: 0.8, color: '#c21a10', top: '#ff3b26', limb: '#3f6d22',
    skin: '#d8261a', flesh: '#ff7a5a', juice: '#ff4a2a', hp: 2,
  },
  { y: 0.37, lid: '#d92011', brow: 'sournois', mouth: 'dents' },
  (s) => {
    const large = profil([[0, 0.008], [0.14, 0.04], [0.34, 0.093], [0.56, 0.14], [0.76, 0.172], [0.9, 0.17], [0.97, 0.12], [1, 0]]);
    // La pointe se retrousse vers l'arrière et sur le côté.
    const cz = (t: number) => 0.2 * Math.max(0, 0.6 - t) ** 2 * 1.9;
    const cx = (t: number) => -0.16 * Math.max(0, 0.5 - t) ** 2 * 2.6;
    const g = galbe(s, {
      y0: -0.13, h: 0.83, rx: (t) => large(t) * 0.94, rz: large, cz, cx, seg: 16, rangs: 14,
      lobe: (a, t) => 1 + 0.045 * Math.cos(3 * a) * cloche(t - 0.75, 0.3),
      teinte: (a, t) => melange(melange(braise(a, t), rgb('#ff8a1e'), lisse(0.3, 0.02, t) * 0.8), rgb('#ff9a70'), 0.8 * reflet(a, t, -0.8)), lustre: 0.76,
    });
    // Chapeau vert qui mord sur le fruit, puis la queue.
    const vert = rgb('#3f7a2b');
    coque(s, g, -Math.PI, Math.PI, (a) => 0.89 - 0.05 * Math.max(0, Math.cos(a * 6)), () => 0.99, (_a, v) => 0.014 - 0.006 * v, (a, _t, v) => fois(vert, 0.85 + 0.35 * v + 0.06 * Math.sin(a * 6)), { nu: 19, nv: 3, lustre: 0.3 });
    calice(s, 0, 0.685, 0, { n: 5, long: 0.09, large: 0.038, chute: 0.25, queue: 0.17 });
    goutte(s, g, -0.95, 0.47, 0.016, rgb('#ff5a3a'));
    return g;
  },
);

// --- Poivron ----------------------------------------------------------------------------

const prairie = peau('#165a1e', '#48b83c', { grain: 0.035, ombre: 0.28 });

/** Graine de poivron : une petite larme plate. */
function graine(s: Shape): void {
  galbe(s, { y0: -0.07, h: 0.14, rx: oeuf(0.028), rz: profil([[0, 0.004], [0.3, 0.06], [0.6, 0.048], [1, 0.004]]), seg: 8, rangs: 7, teinte: (_a, t) => fois(rgb('#f2e2a0'), 0.82 + 0.3 * t), lustre: SATIN });
}

const poivron = perso(
  {
    id: 'poivron', name: 'Poivron', role: 'tireur', family: 'ete', matter: L,
    kind: 'ball', w: 0.7, h: 0.8, color: '#25802a', top: '#3fae3f', limb: '#2f5e22',
    projectile: graine,
    skin: '#2f8f2f', flesh: '#b8e0a0', juice: '#8fcf6a', hp: 2,
  },
  { y: 0.47, lid: '#2f9330', mouth: 'moue' },
  (s) => {
    const large = profil([[0, 0.02], [0.05, 0.17], [0.18, 0.27], [0.45, 0.32], [0.72, 0.36], [0.87, 0.33], [0.96, 0.22], [1, 0]]);
    // Quatre lobes : un de face, les sillons en diagonale.
    const lobes = (a: number) => 1 - 2 * Math.abs(Math.sin(2 * a)) ** 3;
    const g = galbe(s, {
      y0: 0, h: 0.8, rx: large, seg: 24, rangs: 13,
      lobe: (a, t) => 1 + 0.07 * lobes(a) * lisse(0, 0.4, t),
      dy: (a, t) => -0.07 * cloche(1 - t, 0.08) + 0.045 * lobes(a) * cloche(t - 0.9, 0.09) - 0.035 * lobes(a) * cloche(t - 0.06, 0.08),
      teinte: (a, t) => melange(fois(prairie(a, t), 0.86 + 0.16 * lobes(a)), rgb('#c8f090'), 0.7 * reflet(a, t, -0.45)), lustre: HUMIDE,
    });
    calice(s, -0.02, 0.73, -0.13, { n: 5, long: 0.13, large: 0.055, chute: 0.15, queue: 0.19, couleur: '#2f5e22' });
    casquette(s, 0.755, 0.215, '#f2c230', { x: 0.01, z: 0.07, visiere: -2.0 });
    goutte(s, g, -1.15, 0.45, 0.026, rgb('#7ad860'));
    goutte(s, g, -1.0, 0.3, 0.015, rgb('#7ad860'));
    return g;
  },
);

// --- Aubergine --------------------------------------------------------------------------

const nuit = peau('#160720', '#52206a', { grain: 0.045, ombre: 0.3 });

const aubergine = perso(
  {
    id: 'aubergine', name: 'Aubergine', role: 'costaud', family: 'ete', matter: L,
    kind: 'bean', w: 1.0, h: 1.65, color: '#2e1238', top: '#5a2a6e', limb: '#2f4a22',
    skin: '#3b1a4a', flesh: '#efe6c8', juice: '#d8cfa8', hp: 7,
  },
  { y: 0.98, lid: '#451c58', mouth: 'dents', skinDark: '#0e040f' },
  (s) => {
    const large = profil([[0, 0.02], [0.05, 0.29], [0.18, 0.49], [0.34, 0.52], [0.54, 0.43], [0.7, 0.36], [0.85, 0.31], [0.95, 0.2], [1, 0]]);
    const cz = (t: number) => 0.14 * lisse(0.6, 1, t) ** 2;
    const g = galbe(s, {
      y0: 0, h: 1.65, rx: (t) => large(t) * 0.92, rz: large, cz, seg: 20, rangs: 16,
      teinte: (a, t) => melange(melange(nuit(a, t), rgb('#c8a0e8'), 0.62 * cloche(ecartA(a, -0.95), 0.16) * cloche(t - 0.42, 0.2)), rgb('#8a5aa8'), 0.3 * cloche(ecartA(a, 1.6), 0.5) * cloche(t - 0.3, 0.25)),
      lustre: 0.68,
    });
    chaine(s, g, 0.66, 0.22, 0.038);
    // Grand calice épineux rabattu en capuche.
    calice(s, 0, 1.63, cz(1), { n: 7, long: 0.4, large: 0.13, chute: 0.72, queue: 0.27, couleur: '#4a7a30' });
    for (let i = 0; i < 4; i++) {
      const y = 1.68 + i * 0.05;
      tube(s, [[-0.02 * i, y, cz(1) - 0.04], [-0.02 * i + 0.02, y + 0.03, cz(1) - 0.09]], (u) => [0.012 * (1 - u), 0.012 * (1 - u)], 2, 4, rgb('#b8c870'), { lustre: MAT });
    }
    goutte(s, g, -0.75, 0.2, 0.03, rgb('#7a3a98'));
    goutte(s, g, -1.2, 0.33, 0.022, rgb('#7a3a98'));
    return g;
  },
);

// --- Courgette ---------------------------------------------------------------------------

const RY = -0.1;

/** Bouclier : une grosse rondelle (peau, chair pâle, couronne de pépins). */
function rondelle(s: Shape): void {
  const R = 0.31;
  const bords: [number, number, string][] = [[0.09, 0, '#1f4a1a'], [0.09, R * 0.9, '#2a5a20'], [0.12, R, '#2f6b2a'], [0.15, R * 0.96, '#3f7a2b'], [0.162, R * 0.87, '#dfeab0'], [0.17, R * 0.55, '#eef2cc'], [0.165, R * 0.3, '#d5e29c'], [0.17, 0, '#e8eec0']];
  const tons = bords.map((b) => rgb(b[2]));
  nappeDisque(s, bords, tons);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    const d: [number, number] = [Math.cos(a), Math.sin(a)];
    tube(s, [[0.17, RY + d[1] * R * 0.33, d[0] * R * 0.33], [0.17, RY + d[1] * R * 0.54, d[0] * R * 0.54]], (u) => [0.022 * Math.sin(u * Math.PI) + 0.003, 0.012], 2, 4, rgb('#fbf3c8'), { plat: [0, -d[0], d[1]], lustre: HUMIDE });
  }
}

const zeste = peau('#16401a', '#3f8a30', { grain: 0.05, ombre: 0.26 });

const courgette = perso(
  {
    id: 'courgette', name: 'Courgette', role: 'soutien', family: 'ete', matter: L,
    kind: 'long', w: 0.46, h: 1.2, color: '#255a22', top: '#4a8f3a', limb: '#2f5e22',
    offhand: rondelle,
    skin: '#2f6b2a', flesh: '#e8efc8', juice: '#cfe0a0', hp: 4,
  },
  { y: 0.73, lid: '#3a7a2c', brow: 'blase', mouth: 'moue' },
  (s) => {
    const large = profil([[0, 0.02], [0.04, 0.19], [0.14, 0.245], [0.34, 0.235], [0.6, 0.212], [0.84, 0.19], [0.95, 0.14], [1, 0.02]]);
    const cz = (t: number) => 0.3 * (t - 0.6) * (t - 0.6);
    const clair = rgb('#c4e070');
    const g = galbe(s, {
      y0: 0, h: 1.2, rx: large, cz, seg: 24, rangs: 13,
      // Côtes légères, striées de clair et mouchetées.
      lobe: (a) => 1 + 0.028 * Math.cos(8 * a),
      teinte: (a, t) => melange(zeste(a, t), clair, Math.max(0, 0.85 * cloche(Math.cos(8 * a) + 1, 0.55) + 0.55 * Math.max(0, grain(a, t, 2.2) - 0.25)) * lisse(0.02, 0.2, t) + 0.5 * reflet(a, t)),
      lustre: 0.6,
    });
    // Attache coupée : collerette pâle et moignon anguleux.
    tube(s, [[0, 1.17, cz(1)], [0, 1.27, cz(1)], [-0.04, 1.34, cz(1) + 0.04]], (u) => [0.085 - 0.045 * u, 0.075 - 0.04 * u], 4, 6, (_p, _i, j) => fois(rgb('#a8b860'), 0.62 + 0.1 * j), { lustre: MAT });
    beret(s, 1.11, 0.175, '#e8c547', { z: cz(0.94) });
    goutte(s, g, -0.9, 0.3, 0.022, rgb('#8ac860'));
    return g;
  },
);

// --- La Cœur-de-Bœuf -----------------------------------------------------------------------

const chairRouge = peau('#6c0a06', '#d02a14', { grain: 0.05, ombre: 0.3 });
const cuir = rgb('#86592f');

const coeur = perso(
  {
    id: 'coeur-de-boeuf', name: 'La Cœur-de-Bœuf', role: 'caid', family: 'ete', matter: L, ingredient: 'Pépins de la Cœur-de-Bœuf',
    kind: 'ball', w: 2.4, h: 2.05, color: '#a8180e', top: '#e2402a',
    limb: '#3a2418', skin: '#b51f14', flesh: '#f06a4a', juice: '#e8402a', stain: 10, scale: 1.2, hp: 14,
  },
  { y: 1.25, lid: '#b81e10', mouth: 'dents' },
  (s) => {
    // En cœur : larges épaules, pointe en bas.
    const large = profil([[0, 0.06], [0.05, 0.42], [0.2, 0.86], [0.42, 1.15], [0.64, 1.26], [0.82, 1.16], [0.94, 0.8], [1, 0]]);
    const cotes = (a: number) => 1 - 2 * Math.abs(Math.sin(4.5 * a + 0.15)) ** 4;
    const g = galbe(s, {
      y0: 0, h: 2.08, rx: large, rz: (t) => large(t) * 1.02, seg: 36, rangs: 16,
      lobe: (a, t) => 1 + cotes(a) * (0.018 + 0.05 * lisse(0.5, 0.92, t)) + 0.03 * Math.sin(2 * a + 1.1) * t,
      dy: (a, t) => -0.22 * cloche(1 - t, 0.11) + 0.07 * cotes(a) * cloche(t - 0.91, 0.08),
      // Épaules vertes-orangées autour de la queue, sillons sombres, reflet.
      teinte: (a, t) => {
        let c = fois(chairRouge(a, t), 0.9 + 0.13 * cotes(a));
        c = melange(c, rgb('#e07a1c'), lisse(0.8, 0.93, t) * (0.7 + 0.3 * grain(a, t)));
        c = melange(c, rgb('#8a8a24'), lisse(0.9, 0.99, t) * 0.8);
        return melange(c, rgb('#ff9a6a'), 0.55 * reflet(a, t, -0.7));
      },
      lustre: HUMIDE,
    });
    // Craquelures cicatrisées du sommet.
    for (const [a0, a1, t] of [[-1.25, -0.8, 0.82], [0.7, 1.15, 0.8], [-0.5, -0.25, 0.86]]) {
      trait(s, g, [[a0, t], [(a0 + a1) / 2, t + 0.035], [a1, t + 0.02]], 0.035, rgb('#f0a86a'), { ecart: 0.012 });
    }
    // Gilet de cuir ouvert, surpiqûres et clous.
    const haut = (a: number) => {
      const d = Math.abs(ecartA(a, 0));
      return 0.29 + 0.25 * lisse(0.45, 1.05, d) + 0.12 * lisse(1.4, 2.4, d);
    };
    const bas = (a: number) => 0.1 - 0.02 * lisse(0.3, 0.55, Math.abs(ecartA(a, 0)));
    coque(s, g, 0.42, TAU - 0.42, bas, haut, (_a, v) => 0.07 + 0.02 * Math.sin(v * Math.PI),
      (a, t, v) => fois(cuir, (1.15 + 0.55 * t) * (1 + 0.14 * grain(a, t, 3)) * (v === 0 || v === 1 ? 0.62 : 1)), { nu: 30, nv: 4, lustre: 0.42 });
    const fil = rgb('#f6d89a');
    for (const k of [1, -1]) {
      const a0 = k > 0 ? 0.43 : -1.02;
      // Revers plat en pointe, plus clair, le long de l'ouverture.
      coque(s, g, a0, a0 + 0.59, (a) => haut(a) - 0.18 * (1 - (Math.abs(a) - 0.43) / 0.59) - 0.02, (a) => haut(a) + 0.012, (_a, v) => 0.1 + 0.025 * v,
        (_a, _t, v) => fois(cuir, v === 1 ? 1.95 : 1.55), { nu: 7, nv: 3, lustre: 0.5 });
      trait(s, g, [0.44, 0.6, 0.8, 1.02].map((a) => [k * a, haut(a) - 0.008] as [number, number]), 0.026, fil, { ecart: 0.128, pas: 7, effile: false });
      for (let i = 0; i < 4; i++) {
        const a = 0.6 + i * 0.45;
        trait(s, g, [[k * a, bas(a) + 0.03], [k * (a + 0.16), bas(a + 0.16) + 0.03]], 0.022, fil, { ecart: 0.1, pas: 2 });
      }
      for (const t of [0.12, 0.175]) goutte(s, g, k * 0.55, t, 0.05, rgb('#f0c858'));
    }
    chaine(s, g, 0.62, 0.3, 0.065);
    calice(s, 0, 1.87, 0, { n: 7, long: 0.68, large: 0.17, chute: 0.04, queue: 0.42 });
    goutte(s, g, -1.05, 0.52, 0.06, rgb('#f04a2a'));
    goutte(s, g, -0.92, 0.43, 0.035, rgb('#f04a2a'));
    return g;
  },
);

/** Disque de révolution autour de l'axe +X : rangs [x, rayon]. */
function nappeDisque(s: Shape, rangs: [number, number, string][], tons: ReturnType<typeof rgb>[]): void {
  nappe(s, 14, rangs.length, (i, j) => {
    const a = (i / 14) * TAU;
    return [rangs[j][0], RY + Math.sin(a) * rangs[j][1], Math.cos(a) * rangs[j][1]];
  }, (_p, _i, j) => tons[j], { boucle: true, lustre: SATIN, dedans: () => [0.13, RY, 0] });
}


export const ETE = { sbire: tomate, rapide: piment, tireur: poivron, costaud: aubergine, soutien: courgette, caid: coeur };
