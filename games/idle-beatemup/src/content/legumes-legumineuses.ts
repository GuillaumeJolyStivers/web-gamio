// Famille 2 du poste légumes : les Légumineuses, « La Cosse Nostra ». Gousses et
// graines satinées, feutres mous, or et costume rayé pour le parrain.

import type { Shape, V3 } from '../render/lowpoly';
import { cloche, fois, lisse, melange, rgb, tube } from '../render/hero-forme';
import {
  HUMIDE, MAT, OR, SATIN, TAU, beret, casquette, chaine, coque, ecartA, feutre, forme, galbe, goutte, grain, oeuf, peau, perso, profil, trait,
} from './legumes-outils';

const L = 'legume' as const;

/** Pois rond et brillant posé en (x, y, z). */
function pois(s: Shape, x: number, y: number, z: number, r: number, c = '#8cc63a', seg = 12): void {
  const b = rgb(c);
  galbe(s, { y0: y - r, h: r * 2, rx: oeuf(r), cx: () => x, cz: () => z, seg, rangs: 9, teinte: (_a, t) => fois(b, 0.68 + 0.5 * t), lustre: HUMIDE });
}

// --- Haricot rouge ----------------------------------------------------------------

const rouge = peau('#5a0f14', '#b0282a', { grain: 0.14 });

const haricot = perso(
  {
    id: 'haricot', name: 'Haricot rouge', role: 'sbire', family: 'legumineuses', matter: L,
    kind: 'bean', w: 0.5, h: 0.85, color: '#7e1717', top: '#b52a2a', limb: '#3a2a20',
    skin: '#9e2020', flesh: '#e0c4a8', juice: '#7a2a1c', hp: 3,
  },
  { y: 0.51, lid: '#8c1d1f', brow: 'sournois' },
  (s) => {
    // Rein : le milieu se creuse côté caméra.
    const cz = (t: number) => 0.11 * (Math.sin(Math.PI * t) - 0.95);
    const g = galbe(s, { y0: 0, h: 0.85, rx: oeuf(0.215), rz: oeuf(0.255), cz, teinte: rouge, lustre: 0.56 });
    // Hile clair dans le creux, et son liseré sombre.
    trait(s, g, [[-1.3, 0.34], [-1.38, 0.5], [-1.34, 0.68]], 0.052, rgb('#7a1a1c'));
    trait(s, g, [[-1.3, 0.37], [-1.38, 0.5], [-1.34, 0.65]], 0.026, rgb('#f0d6c0'), { ecart: 0.012 });
    goutte(s, g, -0.75, 0.3, 0.024, rgb('#c8403a'));
    feutre(s, 0.755, 0.17, '#4a4a52', '#141416', { z: cz(0.92), penche: 0.22 });
    return g;
  },
);

// --- Lentilles : la meute ---------------------------------------------------------

/** Lentille biconvexe, avec son arête claire ; `axe` penche la lentille. */
function lentilleNue(s: Shape, c: V3, r: number, ton: string, penche: number): void {
  const k = rgb(ton);
  galbe(s, {
    y0: c[1] - r, h: r * 2, rx: oeuf(r * 0.5, 0.6), rz: oeuf(r), cx: (t) => c[0] + (t - 0.5) * penche, cz: () => c[2], seg: 12, rangs: 8,
    teinte: (a, t) => fois(melange(k, fois(k, 1.45), Math.abs(Math.sin(a)) ** 6), 0.7 + 0.42 * t + 0.1 * grain(a, t, 2)), lustre: SATIN,
  });
}

const lentilles = perso(
  {
    id: 'lentille', name: 'Lentilles', role: 'rapide', family: 'legumineuses', matter: L,
    kind: 'ball', w: 0.42, h: 0.3, color: '#b87a32', top: '#d9a052', limb: '#5a4020',
    skin: '#c98a3c', flesh: '#e8c48a', juice: '#c9a060', hp: 2,
  },
  { y: 0.19, lid: '#b5762f', mouth: 'dents' },
  (s) => {
    const base = peau('#7a4a1c', '#d4974a', { grain: 0.1, k: 2 });
    const g = galbe(s, {
      y0: -0.03, h: 0.4, rx: oeuf(0.19, 0.55), rz: oeuf(0.235),
      teinte: (a, t) => melange(base(a, t), rgb('#f0c27a'), 0.7 * Math.abs(Math.sin(a)) ** 8),
    });
    // Mouchetures.
    for (const [a, t, r] of [[-0.95, 0.32, 0.016], [-1.2, 0.62, 0.012], [0.9, 0.28, 0.014], [-0.8, 0.75, 0.009]]) goutte(s, g, a, t, r, rgb('#6b3d16'));
    // La meute : une perchée, les autres accrochées autour.
    lentilleNue(s, [-0.09, 0.45, 0.07], 0.095, '#8a8438', 0.08);
    lentilleNue(s, [-0.1, 0.24, -0.23], 0.105, '#b05c24', -0.06);
    lentilleNue(s, [-0.13, 0.18, 0.23], 0.09, '#7c5a26', 0.05);
    lentilleNue(s, [-0.2, 0.09, -0.07], 0.085, '#8a8438', 0.02);
    casquette(s, 0.31, 0.12, '#2e3a52', { x: 0.01 });
    return g;
  },
);

// --- Petit pois : tireur embusqué dans sa cosse ------------------------------------

const petitPois = perso(
  {
    id: 'petit-pois', name: 'Petit pois', role: 'tireur', family: 'legumineuses', matter: L,
    kind: 'bean', w: 0.5, h: 1.0, color: '#4f8a26', top: '#7cb342', limb: '#3f6d22',
    projectile: (s) => pois(s, 0, 0, 0, 0.08, '#9bd044', 10),
    skin: '#5d9a2e', flesh: '#b8e07a', juice: '#9ccc65', leaf: '#4f8a26', hp: 2,
  },
  { y: 0.69, lid: '#86c038', shades: true, mouth: 'moue' },
  (s) => {
    const vert = peau('#5c962a', '#a6d955', { grain: 0.04, ombre: 0.2 });
    const g = galbe(s, { y0: 0.42, h: 0.52, rx: oeuf(0.232), rz: oeuf(0.248), teinte: vert, lustre: 0.62 });
    pois(s, 0.07, 0.37, -0.025, 0.125, '#8cc63a', 14);
    pois(s, 0.045, 0.17, 0.02, 0.1, '#7ab534');
    // La cosse : ouverte devant, sa pointe remonte dans le dos.
    const cosse = { y0: -0.02, h: 0.98, rx: oeuf(0.225, 0.55), rz: oeuf(0.275, 0.55), cx: (t: number) => -0.08 * t * t, teinte: () => rgb('#000') };
    const bord = (a: number) => 0.34 + 0.62 * lisse(0.9, 3.0, Math.abs(ecartA(a, 0)));
    const vertC = rgb('#4c8426');
    const gc = forme(cosse);
    coque(s, gc, 0.95, TAU - 0.95, () => 0.04, bord, () => 0.014,
      (a, t, v) => fois(vertC, 0.62 + 0.5 * t + 0.18 * cloche(v - 1, 0.12) + 0.07 * Math.sin(a * 9)), { nu: 20, nv: 9, double: true });
    // Lèvres de la cosse.
    for (const a of [0.95, TAU - 0.95]) {
      tube(s, [0.04, 0.2, 0.4, bord(a)].map((t) => gc.point(a, t, 0.02)), (u) => [0.022 * (1 - u * 0.5), 0.022 * (1 - u * 0.5)], 8, 6, rgb('#7fbe3c'), { lustre: SATIN });
    }
    // Vrille au sommet de la cosse.
    const p = gc.point(Math.PI, 0.96, 0.01);
    tube(s, [p, [p[0] - 0.05, p[1] + 0.09, 0], [p[0] - 0.13, p[1] + 0.08, -0.03], [p[0] - 0.11, p[1] + 0.01, -0.05], [p[0] - 0.07, p[1] + 0.04, -0.04]],
      (u) => [0.02 * (1 - u) + 0.005, 0.02 * (1 - u) + 0.005], 12, 5, rgb('#6aa832'), { lustre: MAT });
    goutte(s, g, -0.85, 0.72, 0.022, rgb('#b8e56a'));
    return g;
  },
);

// --- Fève : la musculature ----------------------------------------------------------

const feveTon = peau('#66883a', '#b4d072', { grain: 0.08 });

const feve = perso(
  {
    id: 'feve', name: 'Fève', role: 'costaud', family: 'legumineuses', matter: L,
    kind: 'bean', w: 1.15, h: 1.5, color: '#8fb352', top: '#b8d47a', limb: '#5a7a2a',
    skin: '#9bbf5a', flesh: '#dce8b0', juice: '#b8d47a', hp: 7,
  },
  { y: 0.92, lid: '#94b254', mouth: 'dents' },
  (s) => {
    const larg = profil([[0, 0], [0.04, 0.24], [0.14, 0.42], [0.28, 0.43], [0.5, 0.56], [0.7, 0.6], [0.86, 0.49], [0.96, 0.27], [1, 0]]);
    // Pectoraux et tablettes gonflent sous la peau.
    const lobe = (a: number, t: number) =>
      1 + 0.11 * cloche(Math.abs(a) - 0.5, 0.34) * cloche(t - 0.36, 0.065) + 0.05 * cloche(Math.abs(a) - 0.24, 0.17) * (cloche(t - 0.23, 0.035) + cloche(t - 0.14, 0.035)) - 0.035 * cloche(a, 0.09) * lisse(0.45, 0.3, t);
    const g = galbe(s, {
      y0: 0, h: 1.5, rx: (t) => larg(t) * 0.84, rz: larg, lobe, seg: 30, rangs: 26,
      teinte: (a, t) => fois(feveTon(a, t), 1 - 0.3 * cloche(a, 0.07) * lisse(0.46, 0.36, t) - 0.26 * cloche(t - 0.29, 0.022) * cloche(Math.abs(a) - 0.5, 0.45)),
      lustre: SATIN,
    });
    // Le germe noir de la fève, coiffé en crête.
    tube(s, [g.point(Math.PI / 2, 0.86, 0.005), g.point(Math.PI / 2, 0.97, 0.03), [0, 1.53, 0], g.point(-Math.PI / 2, 0.97, 0.03), g.point(-Math.PI / 2, 0.86, 0.005)],
      (u) => [0.075 * Math.sin(u * Math.PI) + 0.012, 0.035 * Math.sin(u * Math.PI) + 0.008], 14, 8, rgb('#23251a'), { plat: [1, 0, 0], lustre: SATIN });
    // Vieille balafre sur le flanc.
    trait(s, g, [[-1.05, 0.72], [-0.82, 0.58]], 0.035, rgb('#dce8a8'));
    for (const t of [0.685, 0.64]) trait(s, g, [[-1.04, t - 0.02], [-0.85, t + 0.015]], 0.018, rgb('#56702a'), { ecart: 0.012, pas: 3 });
    chaine(s, g, 0.6, 0.2, 0.042);
    return g;
  },
);

// --- Cosse : la gardienne -----------------------------------------------------------

/** Bouclier : une demi-cosse concave, ses pois alignés dedans. */
function bouclierCosse(s: Shape): void {
  const c = rgb('#5b9030');
  const g = forme({ y0: -0.38, h: 0.86, rx: oeuf(0.11, 0.6), rz: oeuf(0.3, 0.6), cx: () => 0.12, teinte: () => c });
  coque(s, g, -Math.PI / 2, Math.PI / 2, () => 0, () => 1, (a, v) => 0.012 * Math.sin(v * Math.PI) * Math.cos(a), (a, t) => fois(c, 0.7 + 0.5 * t + 0.25 * cloche(Math.abs(a) - 1.45, 0.14)), { nu: 11, nv: 11, double: true });
  for (const a of [-Math.PI / 2, Math.PI / 2]) tube(s, [0, 0.2, 0.5, 0.8, 1].map((t) => g.point(a, t)), () => [0.026, 0.026], 10, 6, rgb('#8cc152'), { lustre: SATIN });
  for (const [y, r] of [[-0.16, 0.078], [0.04, 0.095], [0.25, 0.078]]) pois(s, 0.21, y, 0, r, '#a2d656', 10);
}

const cosseTon = peau('#3f6e24', '#88c046', { grain: 0.05 });

const cosse = perso(
  {
    id: 'cosse', name: 'Cosse', role: 'soutien', family: 'legumineuses', matter: L,
    kind: 'bean', w: 0.8, h: 1.1, color: '#5d8f32', top: '#7cb342', limb: '#3f6d22',
    offhand: bouclierCosse,
    skin: '#6b9b3a', flesh: '#c8e09a', juice: '#9ccc65', hp: 4,
  },
  { y: 0.69, lid: '#72ab3a', brow: 'blase', mouth: 'moue' },
  (s) => {
    const large = profil([[0, 0.015], [0.1, 0.18], [0.28, 0.33], [0.5, 0.39], [0.72, 0.34], [0.9, 0.19], [1, 0.02]]);
    // Les pois font des bosses sur les flancs et le dos.
    const lobe = (a: number, t: number) => 1 + 0.11 * lisse(0.5, 1.4, Math.abs(ecartA(a, 0))) * (cloche(t - 0.24, 0.075) + cloche(t - 0.48, 0.08) + cloche(t - 0.72, 0.075));
    const cz = (t: number) => 0.12 * (t - 0.6) * (t - 0.6) * 2;
    const g = galbe(s, { y0: 0, h: 1.12, rx: (t) => large(t) * 0.82, rz: large, lobe, cz, teinte: cosseTon, seg: 26, rangs: 24, lustre: SATIN });
    // Sutures claires le long des deux bords.
    for (const a of [-Math.PI / 2, Math.PI / 2]) {
      tube(s, [0.03, 0.24, 0.48, 0.72, 0.97].map((t) => g.point(a, t, 0.006)), (u) => [0.016 + 0.012 * Math.sin(u * Math.PI), 0.016], 16, 5, rgb('#a5d45e'), { lustre: SATIN });
    }
    // Fente entrouverte sous le menton : deux pois regardent dehors.
    for (const [y, r] of [[0.17, 0.058], [0.3, 0.07], [0.425, 0.05]]) pois(s, g.front(y) - r * 0.45, y, 0, r, '#b4e260', 10);
    for (const k of [-1, 1]) trait(s, g, [[0, 0.07], [k * 0.32, 0.2], [k * 0.36, 0.3], [0, 0.45]], 0.048, rgb('#a5d45e'), { ecart: 0.018, pas: 12 });
    // Calice et queue recourbée, sous le béret.
    tube(s, [[0, 1.08, cz(1)], [-0.02, 1.2, 0.04], [-0.1, 1.27, 0.1], [-0.17, 1.22, 0.13]], (u) => [0.04 - 0.022 * u, 0.04 - 0.022 * u], 8, 7, rgb('#4d7d22'), { lustre: MAT });
    beret(s, 0.96, 0.21, '#2b2b30', { z: cz(0.86) });
    return g;
  },
);

// --- Don Flageolet : le parrain -------------------------------------------------------

const creme = peau('#8fa066', '#e6eec2', { grain: 0.05, ombre: 0.2 });

const don = perso(
  {
    id: 'don-flageolet', name: 'Don Flageolet', role: 'caid', family: 'legumineuses', matter: L, ingredient: 'Cosse de Don Flageolet',
    kind: 'bean', w: 2.0, h: 2.5, color: '#b8c890', top: '#dfe8bf',
    limb: '#2b2b33', skin: '#c9d6a3', flesh: '#eef2dc', juice: '#c9d6a3', scale: 1.2, hp: 14,
  },
  { y: 1.52, lid: '#c5d29c', brow: 'sournois', toothpick: true },
  (s) => {
    const cz = (t: number) => 0.2 * (Math.sin(Math.PI * t) - 0.95);
    const g = galbe(s, { y0: 0, h: 2.5, rx: oeuf(0.85), rz: oeuf(1.0), cz, seg: 30, rangs: 24, teinte: creme, lustre: SATIN });
    // Chemise, puis veston croisé à fines rayures, échancré en V.
    const blanc = rgb('#e9e6da');
    coque(s, g, -0.8, 0.8, () => 0.14, () => 0.43, () => 0.012, (_a, t) => fois(blanc, 0.7 + 0.6 * t), { nu: 9, nv: 7, lustre: MAT });
    const col = (a: number) => {
      const d = Math.abs(ecartA(a, 0));
      return 0.2 + 0.21 * lisse(0, 0.62, d) + 0.05 * lisse(1.2, 2.8, d);
    };
    const drap = rgb('#2e2e3a');
    const raie = rgb('#8e8c9e');
    coque(s, g, -Math.PI, Math.PI, () => 0.035, col, (_a, v) => 0.04 + 0.01 * Math.sin(v * Math.PI),
      (a, t, v) => fois(Math.round(((a + Math.PI) / TAU) * 72) % 4 === 0 ? raie : drap, 0.7 + 0.75 * t + 0.16 * cloche(v - 1, 0.12)), { nu: 73, nv: 8, lustre: 0.16 });
    // Revers crantés.
    for (const k of [-1, 1]) {
      tube(s, [[0, 0.21], [k * 0.3, 0.3], [k * 0.66, 0.405]].map(([a, t]) => g.point(a, t, 0.07)),
        (u) => [0.035 + 0.1 * Math.sin(u * Math.PI * 0.85), 0.03], 10, 6, rgb('#1c1c24'), { plat: [0, 1, 0], lustre: 0.4 });
      trait(s, g, [[k * 0.05, 0.215], [k * 0.34, 0.33], [k * 0.66, 0.425]], 0.022, raie, { ecart: 0.075 });
    }
    // Cravate rouge à nœud.
    const rge = rgb('#b8302a');
    tube(s, [g.point(0, 0.425, 0.05), g.point(0, 0.34, 0.075), g.point(0, 0.25, 0.075), g.point(0, 0.195, 0.065)],
      (u) => [u > 0.97 ? 0.01 : 0.055 + 0.1 * u, 0.035], 8, 8, (_p, _i, j) => fois(rge, 1.15 - 0.05 * j), { plat: [0, 0, 1], lustre: SATIN });
    pois(s, g.front(1.07) + 0.05, 1.07, 0, 0.085, '#c2382e');
    // Pochette, boutons et chaîne de montre.
    for (const [a, t] of [[-0.8, 0.3], [-0.75, 0.27], [-0.71, 0.3]]) tube(s, [g.point(a, t - 0.03, 0.055), g.point(a + 0.03, t + 0.035, 0.09)], (u) => [0.07 * (1 - u), 0.025], 3, 5, rgb('#d8423a'), { lustre: SATIN });
    for (const t of [0.17, 0.1]) pois(s, g.front(t * 2.5) + 0.02, t * 2.5, 0.16, 0.055, '#d9a42e', 9);
    const or = rgb('#e2b33c');
    tube(s, [g.point(0.08, 0.17, 0.09), g.point(-0.35, 0.1, 0.1), g.point(-0.75, 0.175, 0.08)], (u) => { const r = 0.017 + 0.011 * Math.abs(Math.sin(u * 34)); return [r, r]; }, 40, 5, or, { lustre: OR });
    trait(s, g, [[-1.0, 0.28], [-0.55, 0.285]], 0.028, rgb('#17171e'), { ecart: 0.058, effile: false });
    feutre(s, 2.19, 0.66, '#232329', '#b8302a', { z: cz(0.9), penche: 0.13 });
    return g;
  },
);

export const LEGUMINEUSES = { sbire: haricot, rapide: lentilles, tireur: petitPois, costaud: feve, soutien: cosse, caid: don };
