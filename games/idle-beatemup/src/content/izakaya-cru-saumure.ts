// Sculptures de la Saumure : concombre battu, gari, umeboshi, takuan, wakame, le
// Père Saumure.

import type { Shape } from '../render/lowpoly';
import type { Body } from './kit';
import { bille, colonne, derriere, face_, fois, forme, grain, lisse, melange, membre, nappe, puissance, pastille, peau, rampe, decaler, rgb, ruban, type RGB, type V3 } from './izakaya-cru-formes';

export function concombre(s: Shape, b: Body): void {
  const f = forme(b, 2, 0.16, 0.06);
  const peauC = rampe([0, '#1e4c16'], [0.3, '#35701f'], [0.7, '#58983a'], [1, '#3c7826']);
  peau(s, f, (a, t, p) => {
    const raie = Math.sin(a * 9) > 0.5 ? 1.2 : 0.95;
    return fois(melange(peauC(t), rgb('#98c060'), lisse(0.25, 0, t) * 0.4), raie * (0.9 + 0.2 * grain(p)));
  }, { rangs: 11, seg: 18, lustre: 0.55, relief: (a, t) => 1 + 0.04 * Math.sin(a * 9) + 0.06 * Math.sin(t * 13 + a * 2) * lisse(0.9, 0.2, Math.cos(a)) });
  const av = face_(f);
  // Fêlures du coup de rouleau : chair claire et pépins.
  const chair = rgb('#d4ec9c');
  for (const [pts, l] of [[[[-0.13, 0.04], [-0.04, 0.12], [-0.06, 0.18], [0.03, 0.27]], 0.055], [[[0.14, 0.62], [0.08, 0.7], [0.11, 0.78], [0.05, 0.85]], 0.04], [[[0.15, 0.14], [0.11, 0.22], [0.14, 0.3]], 0.026]] as const) {
    ruban(s, av, pts as unknown as [number, number][], (t) => l * Math.sin(Math.PI * (0.06 + 0.88 * t)) * (1 + 0.4 * Math.sin(t * 19)), 0.008, chair, { pas: 12, lustre: 0.75 });
  }
  for (const [z, y] of [[-0.06, 0.14], [-0.03, 0.2], [0.11, 0.73]]) pastille(s, av, z, y, 0.008, 0.012, 0.013, rgb('#f4f0c0'), { seg: 5, lustre: 0.8 });
  // Picots.
  for (const [y, z] of [[0.3, 0.13], [0.52, -0.14], [0.7, -0.1], [0.36, -0.15], [0.62, 0.14], [0.12, 0.09]]) bille(s, av(z, y, 0.006), 0.018, 0.02, 0.02, rgb('#b4d878'), 0.5, 6, 3);
  // Bout cassé en biseau, avec son cœur de graines.
  const y = b.y1 - 0.005;
  colonne(s, [{ y: y - 0.05, x: 0.15, z: 0.15 }, { y: y + 0.035, x: 0.135, z: 0.135 }, { y: y + 0.045, x: 0.08, z: 0.08 }], 20, (p) => (Math.hypot(p[0], p[2]) > 0.138 ? rgb('#2c6018') : Math.hypot(p[0], p[2]) > 0.1 ? rgb('#cce890') : rgb('#e8f4bc')), { lustre: 0.75 });
  for (let i = 0; i < 4; i++) bille(s, [Math.cos(i * 1.05) * 0.055, y + 0.048, Math.sin(i * 1.05) * 0.055], 0.016, 0.008, 0.016, rgb('#f8f4c8'), 0.8, 6, 3);
  membre(s, [[0, y + 0.03, 0], [-0.03, y + 0.11, 0.02], [-0.09, y + 0.14, 0.03]], 0.05, 0.028, rgb('#8a9a4a'), { long: 5, tour: 6 });
}

/**
 * Pétale de gingembre mariné : lame fine, froissée et déchirée, rose au pied,
 * presque blanche (translucide) au bord, fibres dans la longueur.
 */
function petale(s: Shape, pied: V3, angle: number, long: number, large: number, phase: number, clair = 1): void {
  const nu = 7;
  const nv = 5;
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const fond = rgb('#ee7c98');
  const milieu = rgb('#f8b4bc');
  const bord = rgb('#ffd4d0');
  nappe(
    s, nu, nv,
    (i, j) => {
      const u = (i / (nu - 1)) * 2 - 1;
      const v = j / (nv - 1);
      const w = u * large * Math.sin(Math.PI * (0.12 + 0.76 * v)) * (1 + 0.16 * Math.sin(v * 9 + phase + u * 2));
      // Bout large et arrondi, un peu froissé.
      const l = v * long * (1 - 0.26 * u * u * v + 0.05 * Math.sin(u * 5 + phase) * v);
      const froisse = 0.085 * Math.sin(u * 4 + phase) * v + 0.05 * v * v * Math.sin(phase);
      return [pied[0] + froisse, pied[1] + ca * l - sa * w, pied[2] + sa * l + ca * w];
    },
    (p, i, j) => {
      const v = j / (nv - 1);
      const c = v < 0.5 ? melange(fond, milieu, v * 2) : melange(milieu, bord, v * 2 - 1);
      return fois(c, clair * (i % 2 && j < nv - 1 ? 0.88 : 1.02) * (0.96 + 0.08 * grain(p)));
    },
    { double: true, lustre: 0.65, dedans: derriere },
  );
}

export function gari(s: Shape, b: Body): void {
  const r = b.w / 2;
  // La tranche du milieu, de contour irrégulier, portant le visage.
  const seg = 22;
  const k = [0, 0.55, 0.85, 1];
  const fond = rgb('#f48ca4');
  const bord = rgb('#ffe4e0');
  for (const sens of [1, -1]) {
    nappe(
      s, seg, k.length,
      (i, j) => {
        const a = (i / seg) * Math.PI * 2;
        const d = k[j] * r * (1 + (0.13 * Math.sin(2 * a + 1) + 0.08 * Math.sin(3 * a + 4) + 0.04 * Math.sin(7 * a)) * k[j]);
        return [sens * 0.022 * (1 - k[j]) + 0.03 * Math.sin(a * 3 + 2) * k[j] * k[j], r + Math.cos(a) * d, Math.sin(a) * d];
      },
      (p, _i, j) => fois(melange(fond, bord, k[j] ** 3), 0.95 + 0.1 * grain(p)),
      { boucle: true, lustre: 0.82, dedans: (p) => [p[0] - sens, p[1], p[2]] },
    );
  }
  // Pétales en désordre, derrière et autour.
  for (const [y, z, a, l, w, x, ph] of [
    [0.3, 0.14, 1.25, 0.27, 0.13, -0.07, 1], [0.22, 0.12, 2.15, 0.25, 0.1, -0.11, 4], [0.42, 0.1, 0.55, 0.3, 0.09, -0.09, 2.4],
    [0.32, -0.14, -1.45, 0.28, 0.12, -0.08, 5], [0.2, -0.1, -2.35, 0.23, 0.11, -0.12, 0.3], [0.44, -0.08, -0.75, 0.22, 0.08, -0.13, 3.3],
  ]) petale(s, [x, y, z], a, l, w, ph, 0.95);
  const av: (z: number, y: number, e: number) => V3 = (z, y, e) => [0.028 + e, y, z];
  // Fibres dans la longueur, sous le visage.
  for (const [z0, z1] of [[-0.03, -0.15], [0.02, 0.08], [0.06, 0.19]]) ruban(s, av, [[z0, 0.17], [(z0 + z1) / 2 + 0.02, 0.11], [z1, 0.06]], (t) => 0.012 * (1 - t) + 0.003, 0.006, rgb('#e05c7c'), { pas: 5, lustre: 0.8 });
}

/** Rides d'un umeboshi : plis profonds, sauf autour du visage. */
const ride = (a: number, t: number): number => Math.sin(a * 7 + Math.sin(t * 9) * 2.2) * Math.sin(t * 8 + Math.sin(a * 3) * 1.6);

export function umeboshi(s: Shape, b: Body): void {
  const f = forme(b, 2);
  const chair = rampe([0, '#560c1c'], [0.35, '#94182e'], [0.7, '#bc3048'], [1, '#d8566a']);
  const loin = (a: number, t: number) => 1 - lisse(0.55, 0.9, Math.cos(a)) * Math.exp(-(((t - 0.56) / 0.2) ** 2));
  peau(s, f, (a, t, p) => {
    const r = ride(a, t);
    const sel = grain([Math.round(p[0] * 30), Math.round(p[1] * 30), Math.round(p[2] * 30)], 0.19);
    const c = fois(chair(t), r < -0.35 ? 1 - 0.34 * (0.4 + 0.6 * loin(a, t)) : r > 0.45 ? 1.17 : 1);
    return sel > 0.945 && loin(a, t) > 0.5 ? melange(c, rgb('#f8e0e0'), 0.75) : c;
  }, { rangs: 13, seg: 24, lustre: 0.7, relief: (a, t) => 1 + 0.06 * ride(a, t) * loin(a, t) });
  // Feuille de shiso et pédoncule, sous le béret.
  nappe(
    s, 5, 3,
    (i, j) => {
      const u = i / 4;
      const w = Math.sin(Math.PI * u) * 0.11 * (j - 1) * (i % 2 ? 0.8 : 1);
      return [-0.1 + u * 0.36, b.y1 - 0.06 + u * 0.24 - u * u * 0.08 + (j !== 1 ? 0.025 : 0), 0.14 + u * 0.1 + w];
    },
    (_p, i, j) => (j === 1 ? rgb('#8ac050') : fois(rgb('#48862a'), i % 2 ? 1.2 : 0.95)),
    { double: true, lustre: 0.3, dedans: (p) => [p[0], p[1] - 1, p[2]] },
  );
}

export function prune(s: Shape): void {
  bille(s, [0, 0, 0], 0.085, 0.075, 0.08, (p) => melange(rgb('#700c20'), rgb('#e04860'), lisse(-0.05, 0.08, p[1] + 0.03 * Math.sin(p[0] * 70) * Math.sin(p[2] * 60))), 0.75, 14, 9);
}

/** Feuille de radis blanc : limbe découpé autour d'une nervure courbe. */
function fane(s: Shape, pied: V3, bout: V3, largeur: number): void {
  const mi: V3 = [(pied[0] + bout[0]) / 2 - 0.02, (pied[1] + bout[1]) / 2 + 0.12, (pied[2] + bout[2]) / 2];
  const at = (u: number): V3 => [0, 1, 2].map((k) => (1 - u) ** 2 * pied[k] + 2 * u * (1 - u) * mi[k] + u * u * bout[k]) as V3;
  const n = 7;
  nappe(
    s, 3, n,
    (i, j) => {
      const u = j / (n - 1);
      const p = at(u);
      const w = largeur * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.05)) * (j % 2 ? 0.55 : 1) * (u > 0.15 ? 1 : 0.2);
      return [p[0] + (i === 1 ? 0 : 0.025), p[1], p[2] + (i - 1) * w];
    },
    (_p, i, j) => (i === 1 ? rgb('#b0d070') : fois(melange(rgb('#3a6a1c'), rgb('#88bc40'), j / n), j % 2 ? 0.85 : 1)),
    { double: true, lustre: 0.25, dedans: derriere },
  );
}

export function takuan(s: Shape, b: Body): void {
  const f = forme(b, 2.1, 0.14, 0.2);
  const jaune = rampe([0, '#b87c08'], [0.3, '#e4ac14'], [0.65, '#f8cc2c'], [1, '#ffdc48']);
  const sillon = (t: number) => Math.max(...[0.1, 0.27, 0.82].map((y) => Math.exp(-(((t - y) / 0.022) ** 2))));
  peau(s, f, (a, t, p) => {
    const fibre = Math.sin(a * 23 + Math.sin(t * 5)) > 0.75 ? 1.09 : 1;
    return fois(jaune(t), fibre * (1 - 0.3 * sillon(t)) * (0.95 + 0.1 * grain(p)));
  }, { rangs: 15, seg: 13, lustre: 0.62, relief: (a, t) => 1 - 0.05 * sillon(t) + 0.015 * Math.sin(a * 3 + t * 7) });
  const av = face_(f);
  // Petites fossettes à radicelles.
  for (const [y, z] of [[0.18, -0.24], [0.42, 0.28], [1.28, -0.22], [1.36, 0.2]]) pastille(s, av, z, y, 0.035, 0.012, 0.004, rgb('#9a6c08'), { seg: 6, lustre: 0.4 });
  // Collet vert pâle et bouquet de fanes.
  const y = b.y1;
  colonne(s, [{ y: y - 0.04, x: 0.22, z: 0.22 }, { y: y + 0.08, x: 0.17, z: 0.17 }, { y: y + 0.16, x: 0.09, z: 0.09 }], 14, (p) => melange(rgb('#e8c838'), rgb('#98b848'), lisse(y - 0.05, y + 0.1, p[1])), { lustre: 0.4 });
  for (const [x, z, bx, by, bz, l] of [[-0.05, -0.08, -0.2, 0.4, -0.55, 0.14], [-0.1, 0, -0.42, 0.62, -0.06, 0.17], [-0.05, 0.08, -0.18, 0.45, 0.52, 0.14], [0.02, -0.03, 0.14, 0.52, -0.2, 0.12]]) {
    fane(s, [x, y + 0.12, z], [bx, y + by + 0.06, bz], l);
  }
}

/** Ruban de wakame : lanière plate, froissée, à nervure centrale claire. */
function algue(s: Shape, pts: V3[], l0: number, l1: number, phase: number): void {
  const bas = rgb('#0e3a24');
  const haut = rgb('#2c8a4c');
  membre(s, pts, l0, l1, (p, i) => fois(melange(bas, haut, lisse(0, 0.95, p[1])), i === 0 || i === 3 ? 1.45 : 1), {
    long: 7, tour: 5, aplati: 0.22, lustre: 0.8, plat: [0.3, 0, 1], onde: (t) => 0.72 + 0.42 * Math.abs(Math.sin(t * 15 + phase)),
  });
}

export function wakame(s: Shape, b: Body): void {
  const f = forme(b, 2);
  const corps = rampe([0, '#0c3420'], [0.4, '#1c603a'], [0.8, '#308452'], [1, '#1c603a']);
  peau(s, f, (a, t, p) => fois(corps(t), (Math.sin(a * 11 + t * 7) > 0.62 ? 1.25 : 0.96) * (0.92 + 0.16 * grain(p))), { rangs: 9, seg: 18, lustre: 0.78, relief: (a, t) => 1 + 0.04 * Math.sin(a * 11 + t * 7) * lisse(0.85, 0.4, Math.cos(a)) });
  const y = b.y1;
  for (const k of [-1, 1]) {
    algue(s, [[0.02, y - 0.04, k * 0.06], [0.02, y - 0.06, k * 0.34], [0.05, 0.45, k * 0.43], [-0.02, 0.24, k * 0.54], [0.06, 0.02, k * 0.48]], 0.2, 0.09, k);
    algue(s, [[-0.1, y - 0.02, k * 0.04], [-0.26, 0.68, k * 0.24], [-0.36, 0.42, k * 0.34], [-0.34, 0.08, k * 0.42]], 0.3, 0.14, k * 2);
    algue(s, [[0, y - 0.02, 0], [0.01, y + 0.18, k * 0.1], [-0.02, y + 0.17, k * 0.25], [-0.04, y + 0.03, k * 0.34]], 0.16, 0.05, k * 3);
  }
  algue(s, [[-0.04, y - 0.02, 0.02], [0.08, y + 0.2, 0], [0.24, y + 0.16, -0.05], [0.33, y + 0.03, -0.08]], 0.14, 0.05, 1);
  // Gouttes et grains de sésame.
  const av = face_(f);
  for (const [gy, z] of [[0.12, 0.1], [0.19, -0.16], [0.08, -0.04], [0.24, 0.21]]) pastille(s, av, z, gy, 0.017, 0.01, 0.006, rgb('#f8ecc0'), { seg: 6, lustre: 0.7, angle: z * 6 });
}

export function bouclierAlgue(s: Shape): void {
  const n = s.taille;
  // Plaque de kombu séché : brune et ambrée, nervurée, fleurie de sel. Elle tranche
  // avec le vert du wakame.
  const seg = 20;
  const bord = (i: number, k: number): [number, number] => {
    const a = (i / seg) * Math.PI * 2;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const d = k * (1 + 0.08 * Math.sin(a * 9) * k);
    return [puissance(c, 3.2) * 0.25 * d, puissance(sn, 3.2) * 0.17 * d];
  };
  const x = (k: number) => 0.13 + 0.045 * (1 - k * k);
  for (const sens of [1, -1]) {
    nappe(
      s, seg, 3,
      (i, j) => {
        const k = [0, 0.66, 1][j];
        const [y, z] = bord(i, k);
        return [sens > 0 ? x(k) : x(k) - 0.035, y, z];
      },
      (p, i, j) => fois(j === 2 ? rgb('#a87c30') : melange(rgb('#3a2808'), rgb('#6c4c14'), j), (i % 3 === 0 ? 1.2 : 0.95) * (0.9 + 0.2 * grain(p))),
      { boucle: true, lustre: 0.55, dedans: (p) => [p[0] - sens, p[1], p[2]] },
    );
  }
  const tour: V3[] = Array.from({ length: 11 }, (_, i) => {
    const [y, z] = bord((i % 10) * 2, 1);
    return [x(1), y, z];
  });
  membre(s, tour, 0.034, 0.034, rgb('#f0d890'), { long: 16, tour: 4, lustre: 0.4 });
  membre(s, [[x(0.9) + 0.012, -0.23, 0], [x(0) + 0.014, 0, 0.012], [x(0.9) + 0.012, 0.23, 0]], 0.05, 0.02, rgb('#d8b050'), { long: 8, tour: 4, lustre: 0.55 });
  for (const [y, z] of [[0.12, 0.08], [-0.1, -0.07]]) bille(s, [x(0.6) + 0.012, y, z], 0.01, 0.018, 0.018, rgb('#fffaf0'), 0.8, 6, 3);
  decaler(s, n, 0.16, -0.03);
}

export function pereSaumure(s: Shape, b: Body): void {
  const r = b.w / 2;
  const douves = 18;
  const seg = douves * 3;
  // Le tonneau : douves bombées, joints creux, veines du bois.
  const bombe: [number, number][] = [[0, 0], [0, 0.9], [0.06, 0.96], [0.34, 1.025], [0.8, 1.04], [1.34, 1.02], [1.86, 0.97], [1.94, 0.95], [1.8, 0.88], [1.8, 0]];
  const bois = ['#a86c34', '#8c5628', '#bc8044', '#9a6230'].map(rgb);
  nappe(
    s, seg, bombe.length,
    (i, j) => {
      const a = (i / seg) * Math.PI * 2;
      const joint = i % 3 === 0 && j > 1 && j < 7 ? 0.975 : 1;
      const k = bombe[j][1] * r * joint;
      return [Math.cos(a) * k, bombe[j][0], Math.sin(a) * k];
    },
    (p, i, j) => {
      const d = Math.floor(i / 3);
      let c: RGB = fois(bois[(d * 7) % 4], 0.92 + 0.16 * grain([d, j, 0]));
      if (i % 3 === 0) c = fois(c, 0.55);
      if (i % 3 === 2 && grain([d, 1, 2]) > 0.4) c = fois(c, 0.84);
      if (j >= 7) return fois(rgb('#e0b878'), j === 8 ? 0.7 : 1);
      return fois(c, (0.72 + 0.28 * lisse(0, 0.6, p[1])) * (0.95 + 0.1 * grain(p)));
    },
    { boucle: true, lustre: 0.38, dedans: (p) => (p[1] > 1.79 && Math.hypot(p[0], p[2]) < r * 0.96 ? [p[0], p[1] - 1, p[2]] : [0, p[1], 0]) },
  );
  // Cerclages de bambou tressé.
  for (const [y, k] of [[0.11, 0.98], [0.31, 1.015], [1.72, 1.0]] as const) {
    const pts: V3[] = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      pts.push([Math.cos(a) * r * k, y, Math.sin(a) * r * k]);
    }
    membre(s, [...pts.filter((_p, i) => i % 2 === 0), pts[0]], 0.11, 0.11, (_p, i, j) => ((i + j) % 2 ? rgb('#d8c088') : rgb('#a88c54')), { long: 24, tour: 5, lustre: 0.45, aplati: 0.8, plat: [0, 1, 0] });
  }
  // Saumure visible sur le bord et légumes qui débordent.
  colonne(s, [{ y: 1.78, x: r * 0.87, z: r * 0.87 }, { y: 1.89, x: r * 0.84, z: r * 0.84 }], 18, (p) => melange(rgb('#8a9a3c'), rgb('#d8d478'), lisse(1.8, 1.9, p[1]) * grain(p, 0.7)), { lustre: 0.85 });
  membre(s, [[-0.2, 1.8, -0.62], [-0.3, 2.25, -0.95], [-0.36, 2.55, -1.12]], 0.32, 0.2, (p) => melange(rgb('#e0a010'), rgb('#ffdc50'), lisse(1.9, 2.5, p[1])), { long: 5, tour: 9, lustre: 0.65 });
  membre(s, [[-0.2, 1.82, 0.64], [-0.3, 2.22, 0.98], [-0.3, 2.42, 1.22]], 0.26, 0.2, (_p, i) => fois(rgb('#4a8c2c'), i % 3 ? 1 : 1.35), { long: 7, tour: 9, lustre: 0.55, onde: (t) => 1 + 0.07 * Math.sin(t * 34) });
  for (const z of [-0.5, 0.5]) bille(s, [0.5, 1.9, z], 0.17, 0.13, 0.17, (p) => melange(rgb('#7a1428'), rgb('#d04860'), lisse(1.86, 2.02, p[1])), 0.7, 10, 6);
  // La pierre de presse, sur son couvercle, avec sa corde.
  colonne(s, [{ y: 1.86, x: 0.62, z: 0.66, cx: -0.1 }, { y: 1.97, x: 0.64, z: 0.68, cx: -0.1 }], 18, (p, i) => fois(rgb('#c89458'), (i % 4 ? 1 : 0.7) * (0.92 + 0.16 * grain(p))), { lustre: 0.35 });
  const roc = (p: V3) => {
    const g = grain([Math.round(p[0] * 11), Math.round(p[1] * 11), Math.round(p[2] * 11)], 0.37);
    return fois(melange(rgb('#54565e'), rgb('#a8a8ac'), lisse(1.95, 2.55, p[1])), g > 0.83 ? 1.22 : g < 0.14 ? 0.76 : 1);
  };
  const forme_: [number, number][] = [[1.95, 0.45], [2.02, 0.66], [2.18, 0.72], [2.36, 0.6], [2.5, 0.38], [2.57, 0.1]];
  nappe(
    s, 16, forme_.length + 2,
    (i, j) => {
      const [y, d] = forme_[Math.min(forme_.length - 1, Math.max(0, j - 1))];
      const a = (i / 16) * Math.PI * 2;
      const bosse = 1 + 0.11 * Math.sin(a * 3 + y * 9) + 0.07 * Math.sin(a * 5 - y * 13);
      const k = j === 0 || j === forme_.length + 1 ? 0 : d * bosse;
      return [-0.1 + Math.cos(a) * k * 1.02, y, Math.sin(a) * k * 1.1];
    },
    roc,
    { boucle: true, lustre: 0.25, dedans: (p) => [-0.1, Math.min(2.45, Math.max(2.05, p[1])), 0] },
  );
  const corde: V3[] = [[-0.1, 2.02, -0.76], [-0.1, 2.38, -0.66], [-0.1, 2.58, -0.32], [-0.1, 2.62, 0], [-0.1, 2.58, 0.34], [-0.1, 2.38, 0.68], [-0.1, 2.02, 0.76]];
  membre(s, corde, 0.1, 0.1, (_p, i, j) => ((i + j) % 3 ? rgb('#e0c890') : rgb('#a88850')), { long: 14, tour: 5 });
  bille(s, [-0.02, 2.64, 0], 0.13, 0.09, 0.11, rgb('#d8c088'), 0.3, 10, 5);
  // Moustache de sel, tombante et grumeleuse, et sourcils givrés.
  const sel = (p: V3) => fois(melange(rgb('#c8ccd0'), rgb('#fffaf0'), lisse(0.6, 0.92, p[1])), 0.9 + 0.2 * grain(p, 2));
  for (const k of [-1, 1]) {
    membre(s, [[r + 0.07, 0.83, k * 0.02], [r + 0.11, 0.86, k * 0.24], [r + 0.02, 0.76, k * 0.46], [r - 0.08, 0.54, k * 0.58]], 0.25, 0.025, sel, { long: 10, tour: 7, lustre: 0.7, onde: (t) => 0.8 + 0.3 * Math.abs(Math.sin(t * 17)) });
    membre(s, [[r + 0.01, 0.82, k * 0.12], [r + 0.04, 0.68, k * 0.27], [r - 0.02, 0.55, k * 0.3]], 0.14, 0.015, sel, { long: 8, tour: 7, lustre: 0.7 });
  }
  for (const [y, z] of [[0.62, -0.06], [0.54, 0.08], [0.25, 0.3], [0.27, -0.42], [0.6, 0.72]]) bille(s, face_(forme(b))(z, y, 0.05), 0.022, 0.022, 0.022, rgb('#fffaf0'), 0.9, 6, 3);
}
