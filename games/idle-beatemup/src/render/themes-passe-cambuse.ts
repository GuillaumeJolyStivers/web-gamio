// Décor : 11. La Passe de la Cambuse : le pont de l'épave servant de salle, au couchant.
// Ciel et mer peints au fond (soleil bas, ciel du violet à l'or), bastingage, pan de coque
// avec le passe-plat et la barre en guise de porte-assiettes, mât et voile rapiécée,
// lanternes de bord. Trois mouvements au plus par segment : la voile, les lanternes, le
// soleil sur l'eau. Le fond reste sombre et doux : on lit d'abord la mêlée.

import type { Deco, Theme } from './themes';
import type { Shape, V3 } from './lowpoly';
import { AVANT, bloc, bruit, enduit, faces, fois, lambris, melange, nappe, rgb, tour, tube, type Face, type RGB } from './decor-outils';
import { lisse } from './hero-forme';
import { parquet } from './themes-cru';
import { ardoise } from './themes-criee';

const TAU = Math.PI * 2;
const CIEL_Z = 5.9;
const HORIZON = 2.05;
const COQUE = ['#6a4a34', '#7e5a3e', '#56402e'];
const LAITON = '#c89a3a';

/** Ciel du couchant et mer, peints sur le plan du fond (surfaces lumineuses). */
function couchant(d: Deco, seg: number): void {
  const bandes: [number, RGB][] = [
    [HORIZON, rgb('#f0a450')], [2.45, rgb('#e8823e')], [3.0, rgb('#c85a50')], [3.7, rgb('#8c4468')], [4.6, rgb('#553468')], [6.2, rgb('#2c2450')],
  ];
  const ciel = (y: number): RGB => {
    let i = 0;
    while (i < bandes.length - 2 && y > bandes[i + 1][0]) i++;
    return melange(bandes[i][1], bandes[i + 1][1], (y - bandes[i][0]) / (bandes[i + 1][0] - bandes[i][0]));
  };
  enduit(d.g, 0, 8, HORIZON, 6, CIEL_Z, (_x, y) => ciel(y), 0.35);
  enduit(d.g, 0, 8, -0.3, HORIZON, CIEL_Z, (x, y) => {
    const p = (HORIZON - y) / 2.3;
    const eau = melange(rgb('#8a4a58'), rgb('#1c3a52'), lisse(0, 0.5, p));
    return melange(eau, rgb('#e89048'), Math.max(0, bruit(x * 1.3, y * 11) - 0.62) * 1.6 * (1 - p * 0.6));
  }, 0.2);
  const liste: Face[] = [];
  const nuage = (x: number, y: number, w: number, h: number, c: string) => {
    liste.push({ p: [[x - w, y, CIEL_Z - 0.04], [x - w * 0.35, y - h, CIEL_Z - 0.04], [x + w * 0.55, y - h * 0.7, CIEL_Z - 0.04], [x + w, y, CIEL_Z - 0.04]], c: rgb(c) });
    liste.push({ p: [[x - w, y, CIEL_Z - 0.04], [x + w, y, CIEL_Z - 0.04], [x + w * 0.4, y + h, CIEL_Z - 0.04], [x - w * 0.5, y + h * 0.8, CIEL_Z - 0.04]], c: rgb(c) });
  };
  nuage(1.6 + (seg % 3) * 0.6, 3.25, 1.1, 0.09, '#a8486a');
  nuage(5.6 - (seg % 3) * 0.5, 3.95, 1.4, 0.13, '#6c3868');
  nuage(4.2, 2.5, 0.85, 0.06, '#c8605a');
  faces(d.g, liste);
  if (seg % 3 === 1) {
    // Le soleil, à demi posé sur la mer, et son halo.
    for (const [r, c, z] of [[0.95, '#f4a850', 0.02], [0.7, '#ffc466', 0.03], [0.52, '#ffe29a', 0.05]] as [number, string, number][]) {
      d.g.cyl(0.01, r * 2, r * 2, 26, { color: c, pos: [5.6, HORIZON + 0.2, CIEL_Z - z], rot: [Math.PI / 2, 0, 0], shade: 0 });
    }
    // Traînée du soleil : des traits qui s'élargissent et s'espacent.
    const trainee: Face[] = [];
    for (let k = 0; k < 11; k++) {
      const y = HORIZON - 0.04 - k * k * 0.008 - k * 0.04;
      const w = 0.42 - k * 0.012 + bruit(k * 3.1, 2) * 0.2;
      const x = 5.6 + (bruit(k * 7.7, 5) - 0.5) * 0.3;
      const z = CIEL_Z - 0.09;
      trainee.push({ p: [[x - w, y, z], [x - w * 0.4, y - 0.022, z], [x + w * 0.5, y - 0.018, z], [x + w, y, z]], c: melange(rgb('#ffd488'), rgb('#c8705a'), k / 11) });
      trainee.push({ p: [[x - w, y, z], [x + w, y, z], [x + w * 0.4, y + 0.016, z], [x - w * 0.5, y + 0.014, z]], c: melange(rgb('#ffd488'), rgb('#c8705a'), k / 11) });
    }
    faces(d.g, trainee);
  } else if (seg % 3 === 2) {
    // Une autre épave au loin : des membrures noires sur le ciel.
    for (let k = 0; k < 5; k++) {
      const x = 1.6 + k * 0.34;
      tube(d.g, [x, HORIZON - 0.1, CIEL_Z - 0.06], [x + 0.14 - k * 0.04, HORIZON + 0.55 - Math.abs(k - 2) * 0.13, CIEL_Z - 0.06], 0.035, '#3a2038', 0, 3);
    }
    tube(d.g, [1.45, HORIZON + 0.02, CIEL_Z - 0.07], [3.15, HORIZON - 0.04, CIEL_Z - 0.07], 0.09, '#3a2038', 0, 4);
  }
}

/** Éclats du soleil sur l'eau, qui palpitent. */
function reflets(d: Deco, x: number, seg: number): void {
  const z = CIEL_Z - 0.12;
  d.move('pulse', [x, 1.4, z], (_s, g) => {
    const liste: Face[] = [];
    for (let k = 0; k < 24; k++) {
      const y = 0.75 + bruit(k * 1.7, seg) * 1.2;
      const p = (HORIZON - y) / 1.3;
      const dx = (bruit(k * 4.3, seg + 2) - 0.5) * (0.9 + p * 2.4);
      const py = y - 1.4;
      const l = 0.05 + 0.1 * p;
      liste.push({ p: [[dx - l, py, 0], [dx, py - 0.014, 0], [dx + l, py, 0], [dx, py + 0.018, 0]], c: rgb('#ffd488') });
    }
    faces(g, liste);
  });
}

/** Bastingage : balustres tournés, lisse cirée, plat-bord. */
function bastingage(s: Shape): void {
  lambris(s, 0, 8, -0.5, 0.34, 3.12, { tons: COQUE, lustre: 0.2, lame: 2 });
  bloc(s, [4, 0.37, 3.16], 8, 0.09, 0.22, { color: '#4a3424', top: '#8a664a', c: 0.02 });
  for (let k = 0; k < 16; k++) {
    tour(s, [0.25 + k * 0.5, 0.4, 3.18], [[0.055, 0, '#5a4030'], [0.085, 0.16, '#8a6a4a'], [0.04, 0.42, '#6a4a34'], [0.055, 0.6, '#5a4030']], 7, { lustre: 0.25 });
  }
  bloc(s, [4, 1.06, 3.18], 8, 0.13, 0.2, { color: '#6a4228', top: '#b4845a', c: 0.04, lustre: 0.5 });
}

/** Cordage tendu (ou mou) entre deux points. */
function cordage(s: Shape, a: V3, b: V3, mou = 0, r = 0.022): void {
  const p = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * mou, a[2] + (b[2] - a[2]) * t];
  const n = mou ? 8 : 1;
  for (let i = 0; i < n; i++) tube(s, p(i / n), p((i + 1) / n), r, i % 2 ? '#a8845a' : '#94744e', 0.1, 4);
}

/** Lanternes de bord en laiton, pendues à une même corde : un seul maillage qui balance. */
function lanternes(d: Deco, liste: [number, number][], z = 2.75): void {
  const top = 6.0;
  d.move('flap', [0, top, z], (s, g) => {
    for (const [x, y] of liste) {
      const dy = y - top;
      tube(s, [x, 0, 0], [x, dy + 0.34, 0], 0.012, '#4a3424', 0.1, 3);
      tour(s, [x, dy + 0.2, 0], [[0.17, 0, LAITON], [0.1, 0.09, '#e8c060'], [0.03, 0.14, LAITON]], 8, { lustre: 0.8 });
      tour(s, [x, dy - 0.24, 0], [[0.001, -0.02, '#6a4a1a'], [0.15, 0, LAITON], [0.13, 0.07, '#8a6420']], 8, { lustre: 0.8 });
      tour(g, [x, dy - 0.17, 0], [[0.11, 0, '#e8782a'], [0.14, 0.17, '#ffc460'], [0.11, 0.37, '#f09838']], 8, {});
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * TAU + 0.6;
        tube(s, [x + Math.cos(a) * 0.14, dy - 0.19, Math.sin(a) * 0.14], [x + Math.cos(a) * 0.15, dy + 0.21, Math.sin(a) * 0.15], 0.012, LAITON, 0.8, 3);
      }
    }
  });
  for (const [x, y] of liste) d.lueur(x, z - 0.6, 1.2, 0.8, '#ffac48', 0.16 + (y < 3 ? 0.04 : 0));
}

/** La barre du navire accrochée à la coque : une assiette dans chaque secteur. */
function barre(s: Shape, x: number, y: number, z: number): void {
  const p = (a: number, r: number, dz = 0): V3 => [x + Math.cos(a) * r, y + Math.sin(a) * r, z + dz];
  for (let k = 0; k < 16; k++) tube(s, p((k / 16) * TAU, 0.62), p(((k + 1) / 16) * TAU, 0.62), 0.055, k % 2 ? '#8a5a30' : '#9a6a3a', 0.45, 6);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU;
    tube(s, p(a, 0.08), p(a, 0.82), 0.032, '#7a4a28', 0.4, 6);
    tube(s, p(a, 0.7), p(a, 0.9), 0.05, '#a4744a', 0.5, 6);
  }
  s.cyl(0.16, 0.26, 0.26, 12, { color: LAITON, pos: [x, y, z - 0.03], rot: [Math.PI / 2, 0, 0], shade: 0.2 });
  for (let k = 0; k < 8; k += 2) {
    const c = p(((k + 0.5) / 8) * TAU, 0.4, -0.04);
    s.cyl(0.03, 0.36, 0.36, 14, { color: '#d8ccb0', pos: c, rot: [Math.PI / 2, 0, 0], shade: 0.15 });
    s.cyl(0.036, 0.22, 0.22, 12, { color: k % 4 ? '#2a6f8f' : '#b84a32', pos: [c[0], c[1], c[2] - 0.002], rot: [Math.PI / 2, 0, 0], shade: 0 });
    s.cyl(0.04, 0.17, 0.17, 12, { color: '#cfc2a4', pos: [c[0], c[1], c[2] - 0.004], rot: [Math.PI / 2, 0, 0], shade: 0 });
  }
}

/** Marmite de terre ou pot posé au chaud. */
function pot(s: Shape, x: number, y: number, z: number, k: number, c = '#9a4a2c'): void {
  tour(s, [x, y, z], [[0.14 * k, 0, '#4a2014'], [0.23 * k, 0.1 * k, c], [0.22 * k, 0.22 * k, c], [0.15 * k, 0.3 * k, '#6a2c18'], [0.18 * k, 0.33 * k, '#c8704a'], [0.001, 0.34 * k, '#4a2014']], 12, { lustre: 0.45 });
}

/** Pan de coque avec le passe-plat : l'équipage cuisine derrière, à la lumière. */
function passePlat(d: Deco, x0: number, x1: number): void {
  const s = d.s;
  const [o0, o1, b, h] = [x0 + 1.3, x0 + 3.7, 1.22, 2.72];
  const z = 3.3;
  const planches = { tons: COQUE, lustre: 0.25, lame: 1.8 };
  lambris(s, x0, o0, 0, 3.55, z, planches);
  lambris(s, o1, x1, 0, 3.55, z, planches);
  lambris(s, o0, o1, 0, b, z, planches);
  lambris(s, o0, o1, h, 3.55, z, planches);
  // La cuisine : mur chaud, étagère, pots, jambon de vannerie.
  enduit(d.g, o0, o1, b, h, z + 0.6, (x, y) => melange(rgb('#c87830'), rgb('#4a2414'), Math.min(1, Math.hypot((x - (o0 + o1) / 2) / 1.5, (y - 1.7) / 1.1))), 0.3);
  bloc(s, [(o0 + o1) / 2, 2.12, z + 0.5], o1 - o0, 0.07, 0.24, { color: '#4a3020', top: '#7a5434', c: 0.015 });
  for (let k = 0; k < 5; k++) pot(s, o0 + 0.3 + k * 0.45, 2.15, z + 0.5, 0.62 + (k % 3) * 0.14, ['#9a4a2c', '#3a6a5a', '#b8863a'][k % 3]);
  pot(s, o0 + 0.55, b + 0.04, z + 0.25, 1.15);
  pot(s, o1 - 0.45, b + 0.04, z + 0.3, 0.9, '#3a5a6a');
  d.steam(o0 + 0.55, b + 0.5, z + 0.25, 0.55);
  // Tablette du passe-plat et encadrement de bois flotté.
  bloc(s, [(o0 + o1) / 2, b - 0.02, z - 0.16], o1 - o0 + 0.36, 0.11, 0.46, { color: '#7a5434', top: '#c49a6a', c: 0.035, lustre: 0.5 });
  bloc(s, [(o0 + o1) / 2, h + 0.08, z - 0.05], o1 - o0 + 0.36, 0.18, 0.14, { color: '#8a664a', top: '#b4906a', c: 0.04 });
  for (const x of [o0 - 0.08, o1 + 0.08]) bloc(s, [x, (b + h) / 2, z - 0.05], 0.17, h - b, 0.13, { color: '#8a664a', top: '#b4906a', c: 0.04 });
  for (const x of [o0 - 0.08, o1 + 0.08]) for (const y of [b + 0.12, h - 0.12]) s.cyl(0.02, 0.08, 0.08, 8, { color: '#3a2c20', pos: [x, y, z - 0.125], rot: [Math.PI / 2, 0, 0], shade: 0 });
  // Plats en attente sur la tablette, et la cloche de bord.
  s.cyl(0.04, 0.5, 0.42, 14, { color: '#d8ccb0', pos: [o0 + 1.3, b + 0.06, z - 0.2], shade: 0.15 });
  s.ball(0.26, { color: '#d8682c', top: '#f0a048', pos: [o0 + 1.3, b + 0.1, z - 0.2], scale: [1.3, 0.6, 0.9] });
  tour(s, [o1 + 0.45, 2.2, z - 0.18], [[0.15, 0, '#e8c060'], [0.12, 0.05, LAITON], [0.08, 0.2, '#e8c060'], [0.001, 0.24, LAITON]], 10, { lustre: 0.85 });
  tube(s, [o1 + 0.45, 2.44, z - 0.18], [o1 + 0.45, 2.56, z], 0.018, '#3a2c20', 0.4, 4);
  // Lisse haute cassée : c'est une épave.
  for (let k = 0; k < 7; k++) {
    const x = x0 + 0.2 + k * ((x1 - x0 - 0.4) / 6);
    bloc(s, [x, 3.55 + bruit(k, 3) * 0.22, z + 0.02], 0.3, 0.2 + bruit(k, 7) * 0.45, 0.1, { color: '#5a4030', top: '#8a664a', c: 0.04 });
  }
  bloc(s, [(x0 + x1) / 2, 3.55, z - 0.04], x1 - x0, 0.14, 0.16, { color: '#4a3424', top: '#8a664a', c: 0.035 });
}

/** Mât et grand-voile rapiécée qui se gonfle. */
function mature(d: Deco, x: number): void {
  const s = d.s;
  tour(s, [x, 0, 3.5], [[0.24, 0, '#3a2818'], [0.2, 0.5, '#7a5638'], [0.17, 3.0, '#8a6440'], [0.13, 5.9, '#6a4a30']], 10, { lustre: 0.25 });
  for (const y of [0.55, 1.6, 2.7]) tour(s, [x, y, 3.5], [[0.215, 0, '#3a4450'], [0.215, 0.09, '#5a6874']], 10, { lustre: 0.7 });
  const Y = 4.4;
  tube(s, [x - 2.1, Y + 0.05, 3.35], [x + 2.1, Y - 0.03, 3.35], 0.07, '#6a4a30', 0.3, 7);
  d.move('flap', [x, Y, 3.3], (v) => {
    const toile = rgb('#d0bc94');
    nappe(v, 13, 7, (i, j) => {
      const u = (i / 12) * 2 - 1, t = j / 6;
      const bas = 2.25 - 0.3 * Math.abs(u) ** 2 - (i % 4 === 2 && j === 6 ? 0.25 : 0);
      return [u * (1.95 - t * 0.12), -t * bas - 0.06 * (1 - u * u) * t, -0.34 * Math.sin(Math.PI * Math.min(1, t * 0.85)) * (1 - u * u * 0.7)];
    }, (p, i, j) => fois(toile, (i % 3 === 0 ? 0.82 : 0.96) - j * 0.03 + bruit(p[0] * 4, p[1] * 4) * 0.14), { double: true, dedans: (p) => [p[0], p[1], p[2] + 1] });
    // Les pièces rapportées : une nappe à carreaux, un torchon, un sac.
    for (const [px, py, w, h, c] of [[-1.05, -0.8, 0.5, 0.42, '#a8483a'], [0.75, -1.35, 0.62, 0.5, '#4a7a78'], [0.2, -0.55, 0.36, 0.3, '#b08c58']] as [number, number, number, number, string][]) {
      const zp = (xx: number, yy: number) => -0.34 * Math.sin(Math.PI * Math.min(1, (-yy / 2.2) * 0.85)) * (1 - (xx / 1.95) ** 2 * 0.7) - 0.035;
      nappe(v, 4, 4, (i, j) => { const xx = px + (i / 3 - 0.5) * w, yy = py + (j / 3 - 0.5) * h; return [xx, yy, zp(xx, yy)]; },
        (_p, i, j) => fois(rgb(c), (i + j) % 2 ? 1.14 : 0.9), { double: true, dedans: (p) => [p[0], p[1], p[2] + 1] });
    }
  });
  cordage(s, [x - 2.05, Y, 3.3], [x - 3.2, 1.1, 3.1]);
  cordage(s, [x + 2.05, Y, 3.3], [x + 3.2, 1.1, 3.1]);
  cordage(s, [x, 5.6, 3.4], [x - 3.6, 1.1, 3.15], 0.15);
}

function tonneau(s: Shape, x: number, y: number, z: number, k: number): void {
  const r = 0.29 * k;
  tour(s, [x, y, z], [[r * 0.82, 0, '#4a3220'], [r, r * 0.6, '#7a5638'], [r * 1.04, r * 1.1, '#94704c'], [r, r * 1.6, '#7a5638'], [r * 0.82, r * 2.2, '#63462e'], [r * 0.001, r * 2.2, '#a4825c']], 12, { lustre: 0.2 });
  for (const h of [0.3, 1.85]) tour(s, [x, y + r * h, z], [[r * 0.93, 0, '#2a3440'], [r * 0.99, r * 0.16, '#56646e']], 12, { lustre: 0.7 });
}

/** Glène de cordage lovée sur le pont. */
function glene(s: Shape, x: number, z: number, r: number): void {
  for (let k = 0; k < 3; k++) {
    const rr = r - k * r * 0.2;
    for (let j = 0; j < 12; j++) {
      const p = (t: number): V3 => [x + Math.cos(t * TAU) * rr, 0.045 + k * 0.065, z + Math.sin(t * TAU) * rr * 0.6];
      tube(s, p(j / 12), p((j + 1) / 12), 0.038, (j + k) % 2 ? '#a8845a' : '#8a6c48', 0.12, 4);
    }
  }
}

export const passeCambuse: Theme = {
  floor: ['#8a6244', '#7e583c', '#3a281a'],
  wall: ['#553468', '#3a2850', '#2c2450'],
  wallTile: 8,
  bg: '#3a2850',
  flatWall: false,
  floorMap: (sc) => parquet(sc, ['#8a664a', '#97714f', '#7a5a42'], '#33241a', 9),
  floorSize: 4,
  ambiance: { brume: '#8a5060', ton: '#ffeee0', haut: 0.1, sol: 0.88, desat: 0.14, fondu: 0.08 },
  build(d, i) {
    const s = d.s;
    const v = i % 3;
    couchant(d, i);
    if (v === 0) {
      bastingage(s);
      passePlat(d, 1.2, 7.4);
      barre(s, 6.15, 2.0, 3.12);
      ardoise(d, 1.9, 1.95, 1.2, ['MENU DU', 'CAPITAINE :', 'CE QU’IL', 'RESTE.'], { h: 0.1, fond: '#2a3a38', z: 3.12 });
      lanternes(d, [[1.5, 3.3], [6.9, 3.25]]);
      tonneau(s, 0.45, 0, 2.75, 1.05);
    } else if (v === 1) {
      bastingage(s);
      mature(d, 2.3);
      reflets(d, 5.6, i);
      tonneau(s, 3.05, 0, 2.7, 0.95);
      tonneau(s, 3.6, 0, 2.85, 0.75);
      glene(s, 1.4, 2.6, 0.42);
      ardoise(d, 7.0, 1.75, 1.75, ['SORTIE DE SECOURS :', 'À LA NAGE.'], { h: 0.1, fond: '#5a2c24', pieds: true, z: 2.85 });
      lanternes(d, [[6.3, 3.5]]);
    } else {
      bastingage(s);
      reflets(d, 5.0, i);
      // Deux montants et la corde des fanions.
      for (const x of [0.6, 7.4]) tube(s, [x, 0, 3.0], [x, 4.1, 3.0], 0.09, '#6a4a30', 0.3, 7);
      cordage(s, [0.6, 4.0, 3.0], [7.4, 4.0, 3.0], 0.55);
      const tons = ['#a8483a', '#c89038', '#3a7a7a', '#d8c8a0'];
      const liste: Face[] = [];
      for (let k = 1; k < 14; k++) {
        const t = k / 14, x = 0.6 + 6.8 * t, y = 4.0 - Math.sin(t * Math.PI) * 0.55;
        liste.push({ p: [[x - 0.15, y, 2.99], [x + 0.15, y, 2.99], [x + 0.03, y - 0.36, 2.99], [x - 0.01, y - 0.36, 2.99]], c: rgb(tons[k % 4]) });
      }
      faces(s, liste);
      ardoise(d, 3.9, 1.85, 2.9, ['TOUTE PLANCHE MANQUANTE', 'SERA RETENUE SUR LA PAIE.'], { h: 0.12, pieds: true, z: 2.9 });
      lanternes(d, [[1.7, 3.0], [6.2, 3.05]]);
      bloc(s, [6.7, 0.3, 2.65], 0.95, 0.6, 0.6, { color: '#6a4a30', top: '#a4805a', c: 0.05 });
      bloc(s, [6.55, 0.82, 2.7], 0.6, 0.44, 0.46, { color: '#7a5638', top: '#b4906a', c: 0.05 });
      pot(s, 1.35, 0, 2.6, 1.7);
      d.steam(1.35, 0.72, 2.6, 0.5);
    }
    // Premier plan, bas : cordage lové, planche arrachée.
    if (v === 0) {
      glene(s, 1.0, AVANT, 0.45);
      d.ombre(1.0, AVANT, 0.55, 0.3);
    } else if (v === 1) {
      bloc(s, [5.8, 0.07, AVANT], 1.5, 0.12, 0.36, { color: '#6a4a30', top: '#94704c', c: 0.03 });
      for (const x of [5.3, 6.3]) s.cyl(0.05, 0.09, 0.09, 7, { color: '#56646e', pos: [x, 0.14, AVANT], shade: 0 });
      d.ombre(5.8, AVANT, 0.85, 0.26);
    } else {
      tonneau(s, 2.4, 0, AVANT, 0.62);
      d.ombre(2.4, AVANT, 0.3, 0.2);
    }
    d.lueur(4, 0.3, 3.6, 1.6, '#ff9a48', 0.1);
  },
};
