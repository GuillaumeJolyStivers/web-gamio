// Région 2 : le boss, Le Bol Sans Fond. Un ramen géant dans un bol laqué, les
// nouilles soulevées par des baguettes.

import { shot } from './kit';
import type { Shape } from '../render/lowpoly';
import {
  cordon, fois, galet, grain, lisse, marbre, melange, miette, ovale, profil, rgb, sculpte, tige, tube, vapeur,
  type RGB, type V3,
} from './izakaya-braise-outils';

/** Surface du bouillon. */
const NIVEAU = 1.9;

/** Demi-œuf mariné couché, jaune coulant vers la salle. */
function oeuf(s: Shape, x: number, z: number, penche: number): void {
  const y = NIVEAU + 0.1;
  const blanc = (p: V3, sc: number, f: number): RGB => (f < 0.6 || sc > 0.93 ? melange(rgb('#a8682c'), rgb('#e8b878'), grain(p, 9)) : rgb('#fdf6e6'));
  galet(s, { x, y: y + 0.12, z, contour: ovale(0.25, 0.31), avant: 0.11, arriere: 0.16, seg: 22, lustre: 0.6, bosse: (p) => -(p[1] - y - 0.12) * penche }, blanc);
  galet(s, { x: x + 0.1, y: y + 0.1, z, contour: ovale(0.13, 0.14), avant: 0.05, seg: 16, lustre: 0.85, bosse: (p) => -(p[1] - y - 0.12) * penche },
    (_p, sc) => rgb(sc < 0.3 ? '#e85c04' : sc < 0.7 ? '#fc8a08' : '#ffc434'));
}

/** Tranche de porc roulé : anneaux de chair et de gras en spirale, lisière brune. */
function chashu(s: Shape, x: number, y: number, z: number, r: number, penche: number): void {
  galet(s, {
    x, y, z, contour: ovale(r, r * 0.9, 0.03, 7), avant: 0.06, seg: 26, lustre: 0.55, bosse: (p) => -(p[1] - y) * penche,
    couches: [[0, -1], [0.9, -0.95], [1, 0], [0.92, 0.95], [0.76, 1], [0.6, 1], [0.44, 1], [0.28, 1], [0.14, 1], [0, 1]],
  }, (p, sc) => {
    if (sc > 0.9) return rgb('#6a2c08');
    const d = Math.atan2(p[1] - y, p[2] - z);
    const spire = Math.sin((sc * 3.4 + d / (Math.PI * 2)) * Math.PI * 2);
    return spire > 0.35 ? rgb('#f8dcb8') : melange(rgb('#b0603c'), rgb('#d89068'), grain(p, 11));
  });
}

export const BOL_SANS_FOND = sculpte({
  id: 'bol-sans-fond', name: 'Le Bol Sans Fond', role: 'caid', family: 'comptoir', matter: 'viande', ingredient: 'Bouillon sans fond',
  kind: 'drum', w: 2.7, h: 1.9, acc: [], lid: '#c0241c',
  face: { brow: 'colere', mouth: 'dents', skinDark: '#140202', spread: 0.3, x: 1.375 },
  sculpte: (s) => {
    // Bol laqué : pied, panse galbée, lèvre évasée ; frise de vagues d'or.
    const OR = rgb('#e8b43c');
    const tour = (r: number, y: number) => ({ y, x: r, z: r });
    profil(s, [
      tour(0.86, 0), tour(0.92, 0.06), tour(0.86, 0.14), tour(1.02, 0.2), tour(1.2, 0.32), tour(1.31, 0.5), tour(1.352, 0.66), tour(1.36, 0.82),
      tour(1.36, 1.02), tour(1.36, 1.24), tour(1.37, 1.42), tour(1.41, 1.6), tour(1.5, 1.78), tour(1.63, 1.93), tour(1.69, 2.0),
    ], (p) => {
      const a = Math.atan2(p[2], p[0]);
      if (p[1] < 0.15) return rgb('#1c0a06');
      const laque = fois(melange(rgb('#6c0a08'), rgb('#cc2a1c'), lisse(0.15, 1.6, p[1])), 0.94 + grain(p, 3) * 0.12);
      // Reflet peint de la laque.
      return melange(laque, rgb('#ff8a68'), Math.max(0, Math.cos(a + 0.62) - 0.95) * 9 * lisse(0.3, 1.0, p[1]));
    }, { seg: 56, lustre: 0.75, ouvertHaut: true });
    // Liserés d'or sur la panse, sous la lèvre et au pied.
    const cercle = (r: number, y: number, ep: number, c: RGB, lustre = 0.83, long = 44) =>
      cordon(s, Array.from({ length: 10 }, (_, i): V3 => [Math.cos(i * 0.6283) * r, y, Math.sin(i * 0.6283) * r]), ep, c, lustre, long, 5, true);
    cercle(1.685, 2.01, 0.065, OR, 0.8, 56);
    cercle(1.445, 1.67, 0.022, OR);
    cercle(1.235, 0.36, 0.026, OR);
    cercle(0.925, 0.07, 0.03, OR);
    // Frise : écailles de vagues emboîtées, sur les flancs et le dos.
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + Math.PI / 24;
      const d = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(d) < 0.55) continue;
      for (const [k, dy] of [[1, 0], [0.55, 0]]) {
        const arc = [-1, -0.5, 0, 0.5, 1].map((u): V3 => {
          const b = a + u * 0.125 * k;
          const y = 0.53 + dy + Math.sqrt(Math.max(0, 1 - u * u * 0.85)) * 0.2 * k;
          const r = 1.318 + Math.min(0.045, (y - 0.5) * 0.2);
          return [Math.cos(b) * r, y, Math.sin(b) * r];
        });
        tube(s, arc, () => [0.017, 0.012], 6, 4, OR, { plat: [0, 1, 0], lustre: 0.6 });
      }
    }
    // Intérieur noir de la lèvre, puis le bouillon doré et ses yeux de gras.
    profil(s, [tour(1.5, NIVEAU - 0.02), tour(1.64, 2.02)], rgb('#1c0c08'), { seg: 44, lustre: 0.6, ouvertBas: true, ouvertHaut: true });
    profil(s, [tour(1.54, NIVEAU), tour(1.15, NIVEAU + 0.012), tour(0.7, NIVEAU + 0.015)],
      (p) => melange(melange(rgb('#a85e0c'), rgb('#eeb438'), lisse(0.3, 0.75, grain(p, 3))), rgb('#fbe088'), lisse(0.68, 0.8, grain(p, 6, 3))),
      { seg: 40, lustre: 0.85, ouvertBas: true });
    // Ciboule émincée.
    for (let i = 0; i < 22; i++) {
      const a = i * 2.39996, r = 0.35 + (i % 5) * 0.22;
      miette(s, [Math.cos(a) * r, NIVEAU + 0.05, Math.sin(a) * r], 0.075, i % 3 === 0 ? '#e8f4b0' : '#58a828', 0.4, [1, 0.45, 0.8]);
    }
    // Nid de nouilles à la surface.
    const jaune = (p: V3): RGB => melange(rgb('#d89c1c'), rgb('#ffe27a'), lisse(NIVEAU - 0.05, NIVEAU + 0.9, p[1]) * 0.7 + grain(p, 6) * 0.45);
    for (let i = 0; i < 6; i++) {
      const r = 0.22 + i * 0.075, cz = 0.35 + (i % 2) * 0.12, a0 = i * 1.3;
      const pts = Array.from({ length: 6 }, (_, k): V3 => {
        const a = a0 + k * 0.85;
        return [0.15 + Math.cos(a) * r, NIVEAU + 0.03 + Math.sin(k * 2 + i) * 0.04 + (i % 3) * 0.025, cz + Math.sin(a) * r];
      });
      cordon(s, pts, 0.042, jaune, 0.6, 14, 5);
    }
    // Les baguettes géantes tiennent une poignée de nouilles bien haut.
    const prise: V3 = [0.02, NIVEAU + 1.55, 0.3];
    for (let i = 0; i < 9; i++) {
      const dz = (i - 4) * 0.085;
      const dx = ((i % 3) - 1) * 0.09;
      cordon(s, [
        [0.3 + dx * 2, NIVEAU, 0.36 + dz * 2.1 + Math.sin(i * 2) * 0.1],
        [0.14 + dx, NIVEAU + 0.45, 0.33 + dz * 1.4 + Math.sin(i * 1.7) * 0.09],
        [0.02 + dx, NIVEAU + 1.05, 0.31 + dz * 0.9 - Math.sin(i * 1.3) * 0.06],
        [prise[0] + dx * 0.8, prise[1] + 0.05, prise[2] + dz * 0.8],
        [prise[0] + dx * 1.6 - 0.14, prise[1] - 0.12, prise[2] + dz],
        [prise[0] + dx * 2 - 0.2, prise[1] - 0.5 - (i % 3) * 0.14, prise[2] + dz * 1.2],
      ], 0.042, jaune, 0.65, 16, 5);
    }
    // Baguettes laquées, bague d'or, tenues en biais depuis le fond.
    const bois = marbre('#2c0c04', '#7a2c12', NIVEAU + 1.3, NIVEAU + 2.4, 0.12, 4);
    for (const [bout, queue] of [
      [[0.1, prise[1] - 0.06, 0.82], [-0.25, NIVEAU + 2.2, -1.62]],
      [[0.14, prise[1] - 0.24, 0.76], [-0.2, NIVEAU + 1.78, -1.72]],
    ] as [V3, V3][]) {
      tige(s, bout, queue, 0.04, 0.095, bois, 0.7, 8);
      const at = (u: number): V3 => [bout[0] + (queue[0] - bout[0]) * u, bout[1] + (queue[1] - bout[1]) * u, bout[2] + (queue[2] - bout[2]) * u];
      for (const u of [0.8, 0.86]) tige(s, at(u), at(u + 0.03), 0.04 + 0.055 * u + 0.008, 0.042 + 0.055 * u + 0.008, OR, 0.82, 8);
    }
    // Nori dressés au fond, froissés.
    for (const [x, z, h, p] of [[-0.82, -0.72, 1.15, -0.16], [-1.0, -0.12, 1.3, 0.04], [-0.86, 0.5, 1.0, 0.2]]) {
      tube(s, [[x, NIVEAU - 0.05, z], [x - 0.04, NIVEAU + h * 0.5, z + p * h * 0.5], [x - 0.16, NIVEAU + h, z + p * h]],
        (t) => [t > 0.9 ? 0.25 : 0.29, 0.024], 8, 8,
        (q) => melange(rgb('#08160c'), rgb('#2e5436'), lisse(0.35, 0.8, grain(q, 7)) * 0.8 + lisse(NIVEAU, NIVEAU + 1.4, q[1]) * 0.25), { plat: [0.2, 0, 1], lustre: 0.5 });
    }
    // Garnitures dressées vers la salle.
    oeuf(s, 0.82, -0.62, 0.45);
    oeuf(s, 0.5, -1.1, 0.35);
    chashu(s, 0.86, NIVEAU + 0.22, 0.92, 0.38, 0.75);
    chashu(s, 0.42, NIVEAU + 0.3, 1.15, 0.36, 0.6);
    chashu(s, -0.1, NIVEAU + 0.3, 1.24, 0.3, 0.5);
    // Narutomaki : disque cranté à spirale rose.
    galet(s, {
      x: 1.14, y: NIVEAU + 0.16, z: 0.16, contour: ovale(0.27, 0.24, 0.06, 11), avant: 0.05, seg: 44, lustre: 0.45,
      bosse: (p) => -(p[1] - NIVEAU - 0.16) * 0.7,
      couches: [[0, -1], [0.9, -0.95], [1, 0], [0.92, 1], [0.72, 1], [0.54, 1], [0.38, 1], [0.22, 1], [0, 1]],
    }, (p, sc) => {
      const d = Math.atan2(p[1] - NIVEAU - 0.16, p[2] - 0.16);
      const spire = Math.abs(((sc * 2.1 - d / (Math.PI * 2)) % 0.62) - 0.31);
      return sc < 0.74 && spire < 0.13 ? rgb('#ec4c8c') : rgb('#fdf4f0');
    });
    // Pousses de bambou.
    for (let i = 0; i < 3; i++) {
      tube(s, [[-0.35 + i * 0.1, NIVEAU + 0.04 + i * 0.05, -1.15 + i * 0.12], [0.05 + i * 0.08, NIVEAU + 0.12 + i * 0.05, -0.92 + i * 0.1]], () => [0.1, 0.045], 4, 6,
        marbre('#a86818', '#e8b458', NIVEAU, NIVEAU + 0.25, 0.25), { plat: [0.3, 0, -1], lustre: 0.45 });
    }
    // Débordements : coulées de bouillon et nouilles qui pendent par-dessus la lèvre.
    const sur = (a: number, y: number, r: number): V3 => [Math.cos(a) * r, y, Math.sin(a) * r];
    for (const [a, h] of [[0.66, 0.62], [-0.92, 0.45], [1.9, 0.55]]) {
      tube(s, [sur(a, 2.02, 1.55), sur(a, 2.07, 1.72), sur(a, 1.86, 1.66), sur(a, 2.0 - h, 1.47)], (t) => [0.05 + Math.sin(t * 7) * 0.015 + lisse(0.75, 1, t) * 0.035, 0.035], 12, 7, rgb('#e8a828'), { lustre: 0.85 });
    }
    for (const [a, h] of [[-0.6, 0.75], [-0.7, 0.55], [1.05, 0.5]]) {
      cordon(s, [sur(a, NIVEAU, 1.4), sur(a + 0.03, 2.11, 1.73), sur(a + 0.08, 1.75, 1.75), sur(a + 0.02, 2.0 - h, 1.6)], 0.042, jaune, 0.6, 12, 5);
    }
    // Vapeur.
    for (const [x, z, h, k] of [[-0.6, -1.3, 1.2, -1], [-0.5, 1.15, 1.45, 1], [0.6, -0.2, 0.75, -1], [-1.25, 0.55, 0.95, 1]]) vapeur(s, [x, NIVEAU + 0.25, z], h, k, 0.085);
  },
  projectile: shot.pellet('#e8b040', 0.3),
  limb: '#7a1212', skin: '#c82828', flesh: '#e8b040', juice: '#e8b040', scale: 1.05, radius: 1.6, stain: 14, hp: 30,
});
