// Mochis et desserts : « Les Douceurs Amères ». Mochi fariné, gaufre dorée.

import { shield, shot } from './kit';
import type { Shape } from '../render/lowpoly';
import {
  cordon, courbeContour, fois, galet, grain, lisse, marbre, melange, miette, ovale, pique, profil, rgb, sculpte, tige, tube,
  type RGB, type V3,
} from './izakaya-braise-outils';
import { chaine, chaineOr } from './izakaya-braise-outils';

/** Boule de mochi un peu affaissée, farinée sur le dessus. */
function mochi(s: Shape, y: number, r: number, ry: number, couleur: string, ombre: string, grille = 0, z = 0): void {
  const rangs = [[-1, 0.45], [-0.85, 0.72], [-0.5, 0.95], [-0.1, 1], [0.32, 0.95], [0.66, 0.77], [0.9, 0.48], [1, 0.16]]
    .map(([u, k]) => ({ y: y + u * ry, x: r * k, z: r * k, cz: z }));
  profil(s, rangs, (p) => {
    let c = melange(rgb(ombre), rgb(couleur), lisse(y - ry, y + ry * 0.3, p[1]));
    const farine = lisse(y + ry * 0.35, y + ry, p[1]) * 0.5 + lisse(0.62, 0.8, grain(p, 19, y * 5)) * 0.45;
    c = melange(c, rgb('#fffdf8'), farine);
    // Marques de gril sur le flanc.
    const brule = grille * lisse(0.55, 0.72, grain(p, 7, 3)) * lisse(y + ry * 0.2, y - ry * 0.5, p[1]);
    return melange(c, rgb('#9a5414'), brule);
  }, { seg: 20, lustre: 0.3 });
}

/** Fraise à graines et collerette, pointe en haut. */
function fraise(s: Shape, x: number, y: number, r: number, h: number): void {
  const rangs = [[0, 0.55], [0.1, 0.92], [0.26, 1], [0.48, 0.86], [0.72, 0.58], [0.9, 0.32], [1, 0.08]];
  profil(s, rangs.map(([u, k]) => ({ y: y + u * h, x: r * k, z: r * k, cx: x })),
    marbre('#b00820', '#ee3446', y, y + h, 0.12, 8), { seg: 20, lustre: 0.75 });
  // Graines en quinconce sur la peau.
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996;
    const u = 0.12 + (i / 26) * 0.72;
    let j = 0;
    while (j < rangs.length - 2 && u > rangs[j + 1][0]) j++;
    const [u0, k0] = rangs[j], [u1, k1] = rangs[j + 1];
    const k = (k0 + ((k1 - k0) * (u - u0)) / (u1 - u0)) * r * 1.01;
    miette(s, [x + Math.cos(a) * k, y + u * h, Math.sin(a) * k], r * 0.055, '#ffd860', 0.5, [0.8, 1.4, 0.8]);
  }
  // Sépales retombants.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const c = Math.cos(a), sn = Math.sin(a);
    tube(s, [[x + c * r * 0.3, y + 0.03, sn * r * 0.3], [x + c * r * 0.95, y + 0.06, sn * r * 0.95], [x + c * r * 1.4, y - r * 0.2, sn * r * 1.4]],
      (t) => [r * 0.22 * (1 - t) + 0.008, 0.016], 6, 5, marbre('#2c6a14', '#6ab83c', y - r * 0.2, y + 0.06), { plat: [-sn, 0, c], lustre: 0.3 });
  }
}

export const DOUCEURS = {
  sbire: sculpte({
    id: 'dango', name: 'Dango', role: 'sbire', family: 'douceurs', matter: 'patisserie',
    kind: 'ball', w: 0.46, h: 0.44, acc: [], lid: '#f4f0e4',
    sculpte: (s) => {
      pique(s, -0.32, 0.9, -0.05);
      mochi(s, -0.08, 0.19, 0.17, '#a8cc60', '#4a7a20', 0.4);
      mochi(s, 0.22, 0.235, 0.21, '#f8f2e2', '#c8b898', 0.6);
      mochi(s, 0.61, 0.2, 0.185, '#ffaec4', '#d05878', 0.35);
      // Sauce sucrée qui nappe la boule du haut et coule.
      profil(s, [{ y: 0.7, x: 0.185, z: 0.185 }, { y: 0.75, x: 0.15, z: 0.15 }, { y: 0.797, x: 0.07, z: 0.07 }], marbre('#8a4406', '#e09428', 0.68, 0.8, 0.2), { seg: 18, lustre: 0.85, relief: (a) => 1 + Math.sin(a * 5) * 0.08, ouvertBas: true });
      for (const [a, h] of [[0.55, 0.13], [-0.9, 0.08], [1.8, 0.1]]) tube(s, [[Math.cos(a) * 0.17, 0.72, Math.sin(a) * 0.17], [Math.cos(a) * 0.205, 0.66, Math.sin(a) * 0.205], [Math.cos(a) * 0.208, 0.72 - h, Math.sin(a) * 0.208]], (t) => [0.016 + t * 0.012, 0.012], 5, 5, rgb('#b86810'), { lustre: 0.85 });
    },
    limb: '#6a5a3a', skin: '#f4f0e4', flesh: '#fffaf0', juice: '#f0a0b8', hp: 3,
  }),

  rapide: sculpte({
    id: 'warabimochi', name: 'Warabimochi', role: 'rapide', family: 'douceurs', matter: 'patisserie',
    kind: 'stick', w: 0.4, h: 0.44, d: 0.48, acc: [], lid: '#c8a45c',
    face: { brow: 'sournois', mouth: 'dents', x: 0.208 },
    sculpte: (s) => {
      // Cube de gelée tremblant : ambre translucide, poudre de soja grillé.
      const cube = (y0: number, h: number, c: number, cz: number, r: number, penche: number, seg: number) => {
        const rangs = [[0, 0.84], [0.1, 1], [0.45, 0.97], [0.8, 0.98], [0.95, 0.9], [1, 0.62]]
          .map(([u, k]) => ({ y: y0 + u * h, x: r * k, z: r * k * c, cz: cz + penche * u }));
        profil(s, rangs, (p) => {
          const t = lisse(y0, y0 + h, p[1]);
          let col = melange(rgb('#c07c28'), rgb('#6a3c10'), Math.sin(Math.PI * Math.min(1, t * 1.15)));
          const poudre = lisse(y0 + h * (0.66 + grain([p[0] * 9, 0, p[2] * 9], 1) * 0.24), y0 + h * 0.96, p[1]);
          col = melange(col, melange(rgb('#d8a448'), rgb('#f8da88'), grain(p, 30)), poudre);
          return col;
        }, { seg, n: 5, lustre: 0.55 });
        for (let i = 0; i < 10; i++) {
          const a = i * 2.39996;
          const k = 0.25 + (i % 4) * 0.22;
          miette(s, [Math.cos(a) * r * k, y0 + h + 0.004, cz + penche + Math.sin(a) * r * c * k], 0.02 + (i % 3) * 0.006, i % 2 ? '#e8bc60' : '#fbe4a0', 0.05);
        }
      };
      cube(0, 0.48, 1.16, 0, 0.21, 0.015, 24);
      cube(-0.02, 0.2, 1, -0.37, 0.11, -0.02, 14);
      cube(-0.02, 0.19, 1, 0.37, 0.115, 0.02, 14);
      cube(0.5, 0.17, 1, 0.09, 0.095, 0.05, 14);
      // Reflet de gelée.
      s.rbox(0.012, 0.11, 0.03, 0.006, { color: '#fff0c8', pos: [0.212, 0.28, -0.17], shade: 0 });
    },
    limb: '#6a5a30', skin: '#c8a860', flesh: '#d8cca0', juice: '#e8c060', hp: 2,
  }),

  tireur: sculpte({
    id: 'taiyaki', name: 'Taiyaki', role: 'tireur', family: 'douceurs', matter: 'patisserie',
    kind: 'ball', w: 0.66, h: 0.86, d: 0.3, acc: [], lid: '#e8a038',
    face: { mouth: 'moue', x: 0.158, y: 0.5, size: 0.88, spread: 0.068 },
    // Le visage se pose près de la tête du poisson (côté gauche de l'écran).
    extra: (s) => {
      const pieces = (s as unknown as { parts: { positions: number[]; repereTaiyaki?: boolean }[] }).parts;
      const debut = pieces.findIndex((p) => p.repereTaiyaki);
      for (const p of pieces.slice(debut + 1)) for (let i = 2; i < p.positions.length; i += 3) p.positions[i] -= 0.13;
    },
    sculpte: (s) => {
      // Poisson moulé, vu de flanc (le plan du corps fait face à la salle) : museau
      // vers -Z, queue relevée vers +Z.
      const BORD = rgb('#6e3004');
      const gaufre = (p: V3): RGB => melange(rgb('#e89422'), rgb('#fbc75c'), lisse(0.3, 0.72, grain(p, 8, 2)) * 0.8 + lisse(0.7, 0.2, p[1]) * 0.2);
      const couches: [number, number][] = [[0, -1], [0.9, -0.75], [1.075, -0.2], [1.075, 0.22], [0.95, 0.42], [0.86, 0.85], [0.5, 1], [0, 1]];
      const moule = (p: V3, sc: number): RGB => (sc > 0.97 ? BORD : sc > 0.9 ? melange(rgb('#a8540a'), BORD, 0.4) : gaufre(p));
      const AVANT = 0.15;
      const corps = courbeContour([
        [-0.45, -0.04], [-0.4, 0.12], [-0.24, 0.27], [-0.02, 0.34], [0.18, 0.27], [0.31, 0.12],
        [0.39, 0.05], [0.32, -0.1], [0.19, -0.22], [-0.02, -0.31], [-0.25, -0.27], [-0.4, -0.16],
      ]);
      galet(s, { y: 0.44, z: -0.03, contour: corps, avant: AVANT, arriere: 0.13, seg: 34, couches, lustre: 0.32 }, moule);
      // Queue en éventail relevée, rayons moulés.
      const queue = courbeContour([
        [-0.2, -0.17], [0.03, -0.17], [0.23, -0.08], [0.17, 0.05], [0.22, 0.3], [0.04, 0.25], [-0.08, 0.1], [-0.2, -0.06],
      ], 4);
      galet(s, { x: -0.015, y: 0.62, z: 0.51, contour: queue, avant: 0.07, arriere: 0.07, seg: 27, couches, lustre: 0.3 }, moule);
      const rayonQueue = (z: number, y: number) => tube(s, [[0.04, 0.49, 0.36], [0.064, (0.49 + y) / 2 + 0.01, (0.36 + z) / 2], [0.052, y, z]], () => [0.011, 0.009], 6, 4, BORD, { lustre: 0.25 });
      for (const [z, y] of [[0.53, 0.85], [0.58, 0.72], [0.63, 0.6]]) rayonQueue(z, y);
      // Nageoires dorsale et ventrale.
      const nageoire = (z: number, y: number, pts: [number, number][], rais: [number, number, number, number][]) => {
        galet(s, { x: -0.025, y, z, contour: courbeContour(pts, 3), avant: 0.055, seg: 17, couches, lustre: 0.3 }, moule);
        for (const [z0, y0, z1, y1] of rais) tube(s, [[0.035, y0, z0], [0.045, (y0 + y1) / 2, (z0 + z1) / 2], [0.035, y1, z1]], () => [0.008, 0.007], 3, 4, BORD);
      };
      nageoire(-0.03, 0.79, [[-0.19, -0.04], [-0.07, 0.11], [0.12, 0.13], [0.2, 0.02], [0.12, -0.06], [-0.04, -0.03]], [[-0.02, 0.77, 0.04, 0.87], [0.07, 0.75, 0.13, 0.85]]);
      nageoire(0.08, 0.15, [[-0.13, 0.06], [0.08, 0.08], [0.16, -0.06], [0.04, -0.1], [-0.07, -0.04]], [[0.07, 0.18, 0.13, 0.1], [0.01, 0.18, 0.04, 0.08]]);
      // Ouïe arquée, puis les écailles en demi-lunes sur le flanc.
      const face = (z: number, y: number) => AVANT + 0.004 - Math.max(0, Math.hypot((z + 0.03) / 0.4, (y - 0.44) / 0.31) - 0.62) * 0.11;
      const arc = (pts: [number, number][], r: number, c: RGB, long: number) =>
        tube(s, pts.map(([z, y]): V3 => [face(z, y), y, z]), (t) => [r * (0.35 + Math.sin(Math.PI * t) * 0.65), r * 0.7], long, 4, c, { plat: [0, 0, 1], lustre: 0.3 });
      arc([[-0.02, 0.69], [0.055, 0.6], [0.075, 0.46], [0.05, 0.32], [-0.03, 0.22]], 0.022, BORD, 12);
      for (const [z, y] of [[0.13, 0.6], [0.13, 0.46], [0.13, 0.32], [0.22, 0.53], [0.22, 0.39], [0.3, 0.46]]) {
        arc([[z - 0.02, y + 0.066], [z + 0.048, y], [z - 0.02, y - 0.066]], 0.02, rgb('#8a4006'), 6);
      }
      // Bouche de poisson en bourrelet, et une petite bouchée de haricot rouge.
      cordon(s, [[0.06, 0.445, -0.485], [0.12, 0.405, -0.45], [0.06, 0.36, -0.475], [-0.02, 0.405, -0.5]], 0.03, rgb('#c06410'), 0.35, 10, 5, true);
      tube(s, [[0.11, 0.37, -0.44], [0.135, 0.31, -0.43], [0.13, 0.25, -0.415], [0.13, 0.215, -0.41]], (t) => [0.014 + Math.sin(Math.PI * Math.min(1, t * 1.2)) * 0.006 + (t > 0.7 ? 0.014 : 0), 0.016], 9, 6, rgb('#7a1420'), { lustre: 0.8, plat: [0, 0, 1] });
      (s as unknown as { parts: { repereTaiyaki?: boolean }[] }).parts.at(-1)!.repereTaiyaki = true;
    },
    projectile: shot.pellet('#7a1c24', 0.17), limb: '#7a4a10',
    skin: '#d8902c', flesh: '#8c2834', juice: '#7a1c24', hp: 2,
  }),

  costaud: sculpte({
    id: 'dorayaki', name: 'Dorayaki', role: 'costaud', family: 'douceurs', matter: 'patisserie',
    kind: 'disc', w: 1.45, h: 1.45, d: 0.5, acc: [], lid: '#b0641c',
    face: { mouth: 'dents' },
    sculpte: (s) => {
      // Deux galettes moelleuses : cœur bien bruni, pourtour blond.
      const galette = (x: number, avant: number, arriere: number, r: number) =>
        galet(s, {
          x, y: 0.725, contour: ovale(r, r, 0.012, 7), avant, arriere, seg: 34, lustre: 0.3,
          couches: [[0, -1], [0.7, -0.98], [0.91, -0.8], [1, -0.15], [0.97, 0.5], [0.88, 0.82], [0.76, 0.97], [0.58, 1], [0.3, 1], [0, 1]],
        }, (p, sc, f) => {
          const brun = melange(rgb('#8a4008'), rgb('#cc7c24'), lisse(0.25, 0.75, grain(p, 6, x * 7)));
          const blond = rgb('#f8d488');
          return Math.abs(f) < 0.6 ? melange(blond, brun, lisse(0.4, 0, Math.abs(f)) * 0.15) : melange(brun, blond, lisse(0.72, 0.92, sc));
        });
      galette(0.195, 0.14, 0.085, 0.71);
      galette(-0.215, 0.085, 0.13, 0.72);
      // Haricot rouge entre les deux, luisant et grumeleux.
      galet(s, { x: -0.01, y: 0.725, contour: (a) => ovale(0.69 + grain([a * 5, 0, 0], 1) * 0.05, 0.69 + grain([a * 5, 3, 0], 1) * 0.05)(a), avant: 0.12, seg: 36, lustre: 0.6 },
        (p) => melange(rgb('#3a060e'), rgb('#96222c'), lisse(0.3, 0.75, grain(p, 11))));
      for (let i = 0; i < 26; i++) {
        const a = i * 0.242 - 0.7 + (i % 3) * 0.02;
        miette(s, [(i % 3 - 1) * 0.05, 0.725 + Math.sin(a) * 0.71, Math.cos(a) * 0.71], 0.04, i % 2 ? '#7a1420' : '#a82c34', 0.65);
      }
      chaineOr(s, 0.355, 0.5, 0.56, 0.2, 0.052);
      // Bandana noir sur le haut, noué à l'arrière.
      const bord = (z: number): V3 => [0.34 - z * z * 0.18, 1.23 - z * z * 0.34, z];
      tube(s, [bord(-0.6), bord(-0.3), bord(0), bord(0.3), bord(0.6)], () => [0.075, 0.025], 18, 6, rgb('#26262c'), { plat: [0, 1, 0], lustre: 0.1 });
      for (const [y, z] of [[1.24, -0.2], [1.24, 0.2], [1.17, -0.42], [1.17, 0.42], [1.27, 0]]) miette(s, [bord(z)[0] + 0.026, y - z * z * 0.1, z], 0.022, '#f4f0e4', 0.1, [0.3, 1, 1]);
      for (const [dy, dz] of [[-0.2, -0.16], [0.04, -0.24]]) tube(s, [[0.24, 1.11, -0.6], [0.18, 1.11 + dy * 0.6, -0.76], [0.16, 1.11 + dy, -0.68 + dz]], (t) => [0.07 * (1 - t * 0.6), 0.016], 6, 5, rgb('#26262c'));
    },
    limb: '#5a300c', skin: '#a8621c', flesh: '#8c2834', juice: '#8a2430', stain: 5, hp: 7,
  }),

  soutien: sculpte({
    id: 'glace-matcha', name: 'Glace matcha', role: 'soutien', family: 'douceurs', matter: 'patisserie',
    kind: 'drum', w: 0.62, h: 0.56, acc: [], lid: '#585c68',
    face: { brow: 'blase', mouth: 'moue', skinDark: '#eeeede' },
    sculpte: (s) => {
      // Coupe d'étain : pied, taille fine, vasque évasée.
      profil(s, [
        { y: 0, x: 0.26, z: 0.26 }, { y: 0.04, x: 0.25, z: 0.25 }, { y: 0.09, x: 0.13, z: 0.13 }, { y: 0.15, x: 0.2, z: 0.2 }, { y: 0.23, x: 0.29, z: 0.29 },
        { y: 0.36, x: 0.312, z: 0.312 }, { y: 0.5, x: 0.318, z: 0.318 }, { y: 0.57, x: 0.37, z: 0.37 }, { y: 0.595, x: 0.345, z: 0.345 },
      ], (p) => fois(melange(rgb('#3c404c'), rgb('#8c92a4'), lisse(0, 0.6, p[1])), 0.9 + grain([Math.atan2(p[2], p[0]) * 3, p[1], 0], 2) * 0.3), { seg: 28, lustre: 0.82 });
      cordon(s, Array.from({ length: 8 }, (_, i): V3 => [Math.cos(i * 0.785) * 0.358, 0.578, Math.sin(i * 0.785) * 0.358]), 0.022, rgb('#c8ccd8'), 0.83, 28, 5, true);
      // Deux boules : surface raclée à la cuillère, collerette froissée.
      const boule = (y: number, r: number, z: number, teinte: string, clair: string) => {
        const rangs = [[0, 0.9], [0.12, 1.02], [0.3, 0.99], [0.55, 0.95], [0.85, 0.84], [1.1, 0.64], [1.26, 0.28]].map(([u, k]) => ({ y: y + u * r, x: r * k, z: r * k, cz: z }));
        profil(s, rangs, (p) => fois(melange(rgb(teinte), rgb(clair), lisse(y, y + r * 1.2, p[1])), 0.86 + grain(p, 15, r * 9) * 0.3), {
          seg: 17, lustre: 0.25,
          relief: (a, yy) => 1 + (grain([a * 3.5, yy * 14, r], 1) - 0.5) * (yy < y + r * 0.2 ? 0.24 : 0.14),
        });
      };
      boule(0.57, 0.3, -0.03, '#4c7818', '#a8cc54');
      boule(0.8, 0.215, 0.01, '#5c8a20', '#c0e068');
      // Gaufrette quadrillée plantée à l'arrière.
      const biscuit = marbre('#c8883c', '#f8d490', 0.7, 1.35, 0.15, 8);
      tube(s, [[-0.13, 0.62, -0.16], [-0.17, 0.99, -0.25], [-0.21, 1.3, -0.34]], () => [0.025, 0.115], 6, 8, biscuit, { plat: [1, 0.1, 0] });
      for (const u of [0.3, 0.5, 0.7, 0.9]) {
        const y = 0.62 + u * 0.68, z = -0.16 - u * 0.18;
        tige(s, [-0.105 - u * 0.08, y - 0.03, z - 0.1], [-0.105 - u * 0.08, y + 0.03, z + 0.1], 0.01, 0.01, rgb('#a86820'), 0.1, 4);
      }
      // Coulure de glace et haricots sucrés.
      tube(s, [[0.2, 0.62, 0.22], [0.27, 0.59, 0.25], [0.26, 0.5, 0.205], [0.255, 0.43, 0.2]], (t) => [0.028 - Math.sin(t * 3) * 0.008 + t * 0.012, 0.022], 9, 6, rgb('#7aa830'), { lustre: 0.7 });
      for (const [y, z] of [[0.74, -0.19]]) s.ball(0.075, { color: '#6a141c', top: '#b03440', pos: [0.262, y, z], scale: [0.7, 0.8, 1.1], shade: 0 });
    },
    offhand: shield('#5a8a28', '#d8e8b0'), limb: '#2a2a30',
    skin: '#7aa838', flesh: '#c0dc80', juice: '#9ac050', hp: 4,
  }),

  caid: sculpte({
    id: 'dame-daifuku', name: 'Dame Daifuku', role: 'caid', family: 'douceurs', matter: 'patisserie', ingredient: 'Haricot de Dame Daifuku',
    kind: 'dome', w: 2.3, h: 2.1, acc: [['boucle', '#e2b33c']], lid: '#f8e4e8',
    face: { brow: 'sournois', mouth: 'rictus', shades: true, x: 1.165 },
    sculpte: (s, b) => {
      // Mochi géant affaissé : plis mous à la base, farine sur le dôme.
      const plis = (a: number, y: number) => 1 + lisse(0.55, 0.05, y) * (Math.sin(a * 9) * 0.045 + (grain([a * 3, 0, 0], 1) - 0.5) * 0.1) * lisse(0.3, 0.9, Math.abs(a) + (y < 0.3 ? 0.6 : 0));
      const peau = (p: V3): RGB => {
        let c = melange(rgb('#c88c9c'), rgb('#f8e2e6'), lisse(0, 1.2, p[1]));
        const farine = lisse(1.5, 2.05, p[1]) * 0.8 + lisse(0.6, 0.82, grain(p, 7, 2)) * 0.55;
        c = melange(c, rgb('#fffaf8'), farine);
        return melange(c, rgb('#ee9cac'), Math.exp(-(((Math.abs(p[2]) - 0.62) / 0.2) ** 2) - ((p[1] - 0.95) / 0.14) ** 2) * lisse(0.5, 0.9, p[0]) * 0.75);
      };
      const rangs = [{ y: 0, x: 1.14, z: 1.14 }, { y: 0.06, x: 1.3, z: 1.3 }, { y: 0.18, x: 1.27, z: 1.27 }, { y: 0.34, x: 1.17, z: 1.17 }, { y: 0.6, x: 1.15, z: 1.15 }, { y: 0.94, x: 1.15, z: 1.15 }];
      for (const u of [0.18, 0.36, 0.53, 0.68, 0.81, 0.91, 0.975]) {
        const y = 0.945 + u * 1.155, k = Math.sqrt(1 - u * u);
        rangs.push({ y, x: 1.15 * k, z: 1.15 * k });
      }
      profil(s, rangs, peau, { seg: 40, relief: plis, lustre: 0.3 });
      // Haricot rouge qui perce par une fente sur le côté.
      for (const k of [-1, 1]) {
        const a = k * 1.15;
        const pts: V3[] = [[0.3, 0.3], [0.62, 0.42], [0.95, 0.36]].map(([y, d]): V3 => [Math.cos(a + d * k * 0.3) * 1.16, y, Math.sin(a + d * k * 0.3) * 1.16]);
        tube(s, pts, (t) => [0.09 * Math.sin(Math.PI * (0.08 + t * 0.84)), 0.03], 10, 7, marbre('#4a0a14', '#a82c38', 0.3, 0.95, 0.3, 14), { plat: [-Math.sin(a), 0, Math.cos(a)], lustre: 0.65 });
      }
      // Couronne de fraise sur son coussin de mochi.
      profil(s, [{ y: 2.02, x: 0.46, z: 0.46, cx: -0.05 }, { y: 2.1, x: 0.5, z: 0.5, cx: -0.05 }, { y: 2.16, x: 0.34, z: 0.34, cx: -0.05 }], peau, { seg: 22 });
      fraise(s, -0.05, 2.15, 0.45, 0.86);
      // Nœud bordeaux en tissu plié sur le côté du dôme.
      const noeud = marbre('#6a0c30', '#c0245c', 1.65, 2.0, 0.2);
      for (const k of [-1, 1]) tube(s, [[0.82, 1.84, -0.52], [0.9, 1.93 + k * 0.08, -0.52 + k * 0.28], [0.86, 1.84 + k * 0.02, -0.52 + k * 0.4]], (t) => [0.04 + Math.sin(Math.PI * (t * 0.8 + 0.12)) * 0.11, 0.045], 8, 8, noeud, { plat: [0, 1, 0], lustre: 0.55 });
      s.rbox(0.13, 0.17, 0.14, 0.05, { color: '#7a1038', top: '#b02050', pos: [0.86, 1.84, -0.52], shade: 0.1 });
      for (const k of [-1, 1]) tube(s, [[0.86, 1.8, -0.52], [0.98, 1.66, -0.52 + k * 0.1], [1.04, 1.52, -0.52 + k * 0.2]], (t) => [0.05 + t * 0.02, 0.016], 6, 5, noeud, { plat: [0, 0, 1] });
      // Collier de perles de sucre.
      chaine(s, 15, 0.085, (u) => [1.2 * Math.cos(u * 1.45), 0.62 - (1 - u * u) * 0.24, 1.2 * Math.sin(u * 1.45)], '#fffaff', '#c890b0', 0.7);
      // Petites flaques de pâte à ses pieds.
      for (const [a, r] of [[0.55, 0.22], [-0.7, 0.27], [1.5, 0.2], [-1.7, 0.18]]) {
        profil(s, [{ y: -0.02, x: r, z: r, cx: Math.cos(a) * 1.3, cz: Math.sin(a) * 1.3 }, { y: 0.07, x: r * 0.8, z: r * 0.8, cx: Math.cos(a) * 1.3, cz: Math.sin(a) * 1.3 }, { y: 0.11, x: r * 0.35, z: r * 0.35, cx: Math.cos(a) * 1.3, cz: Math.sin(a) * 1.3 }], peau, { seg: 14, lustre: 0.35 });
      }
      // Larme de farine : grains épars.
      for (let i = 0; i < 14; i++) {
        const a = 0.9 + i * 0.19, y = 1.2 + (i % 4) * 0.18;
        const k = 1.15 * Math.sqrt(Math.max(0, 1 - ((y - b.h * 0.45) / (b.h * 0.55)) ** 2));
        miette(s, [Math.cos(a) * k, y, Math.sin(a) * k], 0.022, '#fffdf8', 0.05);
      }
    },
    limb: '#8a4a5a', skin: '#f4e0e4', flesh: '#8a2430', juice: '#e8b0c0', scale: 1.2, radius: 1.25, stain: 8, hp: 14,
  }),
};
