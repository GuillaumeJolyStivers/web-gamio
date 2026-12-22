// Sculptures des Écailleux : saumon, sardine, ikura, thon, shiso, Capitaine Daurade.

import type { Shape } from '../render/lowpoly';
import type { Body } from './kit';
import { bille, colonne, courbe, face_, flanc, fois, forme, grain, irise, lisse, melange, membre, nageoire, nappe, pastille, peau, perle, rampe, rgb, ruban, voile, decaler, type V3 } from './izakaya-cru-formes';

/** Queue fourchue au sommet d'un poisson debout : deux lobes à rayons. */
function queue(s: Shape, y: number, k: number, racine: string, bout: string, x = -0.02): void {
  for (const side of [-1, 1]) {
    voile(
      s,
      [[x, y - 0.06 * k, 0], [x, y + 0.08 * k, side * 0.03 * k]],
      [[x - 0.04 * k, y + 0.02 * k, side * 0.26 * k], [x - 0.02, y + 0.26 * k, side * 0.34 * k], [x, y + 0.46 * k, side * 0.36 * k], [x, y + 0.22 * k, side * 0.1 * k], [x, y + 0.2 * k, 0]],
      4, nageoire(racine, bout), { bombe: [0.03 * k, 0, 0] },
    );
  }
  bille(s, [x, y, 0], 0.07 * k, 0.1 * k, 0.09 * k, rgb(racine), 0.5);
}

export function saumon(s: Shape, b: Body): void {
  const f = forme(b, 5, 0.1, 0.34);
  const chair = rampe([0, '#c84e20'], [0.3, '#ee6e30'], [0.72, '#fc8a48'], [1, '#ffa46c']);
  const peauArg = rgb('#8a9aa8');
  const dos = rgb('#2c4054');
  peau(s, f, (a, t, p) => {
    // La peau argentée habille l'arrière du morceau, le dos sombre en haut.
    const arriere = lisse(0.05, -0.55, Math.cos(a));
    const c = fois(chair(t), 0.95 + 0.1 * grain(p));
    const cuir = irise(melange(peauArg, dos, lisse(0.3, 0.9, t)), p, 0.25, 9);
    return melange(c, fois(cuir, grain(p, 2) > 0.8 ? 0.8 : 1), arriere);
  }, { rangs: 10, seg: 18, lustre: 0.5 });
  // Persillé : chevrons de gras courbes, qui passent sous la bouche et au-dessus des yeux.
  const av = face_(f);
  const gras = rgb('#ffd4bc');
  for (const [y, l] of [[0.07, 0.03], [0.15, 0.036], [0.235, 0.028], [0.66, 0.03], [0.74, 0.022]] as const) {
    const w = f.z(y) * 0.9;
    ruban(s, av, [[-w, y + 0.075], [-w * 0.45, y + 0.012], [0, y - 0.012], [w * 0.45, y + 0.012], [w, y + 0.075]], (t) => l * (0.25 + Math.sin(Math.PI * t)), 0.004, gras, { pas: 8, lustre: 0.55 });
  }
  // Le trait de gras brun entre chair et peau, sur les flancs.
  for (const side of [-1, 1] as const) {
    ruban(s, flanc(f, side), [[-0.02, 0.06], [-0.04, 0.4], [-0.025, 0.72]], (t) => 0.025 + 0.02 * Math.sin(Math.PI * t), 0.004, rgb('#8a3a2a'), { pas: 8, lustre: 0.4 });
  }
}

export function sardine(s: Shape, b: Body): void {
  const f = forme(b, 2);
  const ventre = rgb('#e4eef4');
  const flancC = rgb('#8aa8c4');
  const dos = rgb('#1c3a66');
  peau(s, f, (a, t, p) => {
    const cote = Math.cos(a);
    let c = melange(melange(dos, flancC, lisse(-0.7, 0.1, cote)), ventre, lisse(0.3, 0.85, cote));
    // Haut de la tête plus sombre, écailles en damier discret.
    c = melange(c, dos, lisse(0.78, 0.97, t) * 0.8);
    const ecaille = Math.sin(p[1] * 70) * Math.sin(a * 16 + p[1] * 20);
    return irise(fois(c, 1 + 0.09 * ecaille), p, 0.22, 11);
  }, { rangs: 11, seg: 18, lustre: 0.78 });
  const av = face_(f);
  // Ouïes, bande latérale et chapelet de points.
  for (const k of [-1, 1]) {
    ruban(s, av, [[k * 0.1, 0.62], [k * 0.14, 0.45], [k * 0.09, 0.3]], (t) => 0.006 + 0.016 * Math.sin(Math.PI * t), 0.004, rgb('#3a5a7a'), { pas: 8, lustre: 0.6 });
    ruban(s, flanc(f, k as 1 | -1), [[0.02, 0.08], [-0.03, 0.4], [0.02, 0.7]], (t) => 0.008 + 0.02 * Math.sin(Math.PI * t), 0.004, rgb('#3ac8c0'), { pas: 10, lustre: 0.8 });
    for (let i = 0; i < 4; i++) pastille(s, av, k * 0.055, 0.07 + i * 0.055, 0.016 - i * 0.001, 0.016, 0.004, rgb('#1c3058'), { lustre: 0.6, seg: 6 });
    // Pectorales.
    voile(s, [[0.02, 0.4, k * 0.19], [0.02, 0.32, k * 0.19]], [[0.02, 0.36, k * 0.36], [-0.04, 0.22, k * 0.33], [-0.03, 0.2, k * 0.24]], 3, nageoire('#6a8aa8', '#cfe0ea'), { lustre: 0.6 });
  }
  voile(s, [[-0.13, 0.62, 0], [-0.17, 0.4, 0]], [[-0.2, 0.74, 0], [-0.33, 0.56, 0], [-0.24, 0.38, 0]], 3, nageoire('#1c3a66', '#5a8ab8'));
  queue(s, b.y1 - 0.01, 0.78, '#244670', '#8ac0e0');
}

/** Œuf de saumon : bille translucide, noyau sombre et deux reflets. */
function oeuf(s: Shape, c: V3, r: number, seg = 10, rangs = 6): void {
  const bas = rgb('#c83808');
  const milieu = rgb('#f86818');
  const clair = rgb('#ffbc48');
  bille(s, c, r, r, r, (p) => {
    const h = (p[1] - c[1]) / r;
    // La lumière traverse : le bas opposé à la lampe s'éclaire.
    const travers = lisse(0.2, 1, -h * 0.7 + (p[2] - c[2]) / r);
    return melange(melange(bas, milieu, lisse(-0.8, 0.4, h)), clair, Math.max(travers * 0.8, lisse(0.75, 1, h)));
  }, 0.9, seg, rangs);
  bille(s, [c[0] + r * 0.62, c[1] + r * 0.45, c[2] - r * 0.52], r * 0.17, r * 0.17, r * 0.17, rgb('#fff0d0'), 0.95, 5, 3);
}

export function ikura(s: Shape, b: Body): void {
  const f = forme(b, 2);
  const c = rampe([0, '#c03404'], [0.35, '#ee5c12'], [0.65, '#ff8024'], [1, '#ffb454']);
  peau(s, f, (a, t, p) => {
    const travers = lisse(0.2, 0.9, Math.sin(a)) * lisse(0.55, 0.1, t);
    return melange(fois(c(t), 0.97 + 0.06 * grain(p)), rgb('#ffa838'), travers);
  }, { rangs: 10, seg: 18, lustre: 0.88 });
  // Le noyau, deviné sous la peau, et le grand reflet.
  const av = face_(f);
  pastille(s, av, 0.13, 0.13, 0.075, 0.06, 0.003, rgb('#d03c06'), { lustre: 0.85 });
  pastille(s, av, -0.15, 0.46, 0.045, 0.028, 0.004, rgb('#fff0d0'), { lustre: 0.95, angle: 0.6, bombe: 0.004 });
  // La grappe autour du meneur, posée sur une petite feuille.
  const eggs: [number, number, number, number][] = [
    [-0.05, 0.66, 0.02, 0.12], [-0.02, 0.54, 0.27, 0.12], [-0.02, 0.54, -0.27, 0.11], [-0.12, 0.33, 0.33, 0.13],
    [-0.12, 0.3, -0.33, 0.12], [-0.3, 0.5, 0.1, 0.14], [-0.04, 0.82, 0.1, 0.08],
  ];
  for (const [x, y, z, r] of eggs) oeuf(s, [x, y, z], r, 9, 5);
}

export function oeufLance(s: Shape): void {
  oeuf(s, [0, 0, 0], 0.095, 12);
}

export function thon(s: Shape, b: Body): void {
  const f = forme(b, 6, 0.07, 0.08);
  const chair = rampe([0, '#6a0c24'], [0.25, '#a8142e'], [0.7, '#c4243e'], [1, '#e04a58']);
  const dos = rgb('#10203c');
  const argent = rgb('#a8bccc');
  peau(s, f, (a, t, p) => {
    // Chair rouge devant et sur une partie des flancs, peau bleu nuit à ventre argenté derrière.
    const arriere = lisse(-0.15, -0.5, Math.cos(a));
    const c = fois(chair(t), 0.93 + 0.14 * grain(p));
    const cuir = irise(melange(argent, dos, lisse(0.16, 0.5, t + 0.04 * Math.sin(p[2] * 14))), p, 0.2, 6);
    return melange(c, cuir, arriere);
  }, { rangs: 8, seg: 18, lustre: 0.55 });
  // Bandana noué autour du haut du pavé, qui suit sa section carrée.
  const tour = [[b.y1 - 0.2, 0.004], [b.y1 - 0.18, 0.018], [b.y1 - 0.1, 0.018], [b.y1 - 0.075, 0.004]];
  colonne(s, tour.map(([y, e]) => ({ y, x: f.x(y) + e, z: f.z(y) + e })), 24, (p) => (p[1] > b.y1 - 0.12 ? rgb('#3a3a40') : rgb('#1d1d1f')), { n: 6, lustre: 0.15 });
  for (const k of [-1, 1]) membre(s, [[-0.36, b.y1 - 0.13, 0.04 * k], [-0.48, b.y1 - 0.18, 0.1 * k], [-0.52, b.y1 - 0.34, 0.16 * k]], 0.1, 0.04, rgb('#26262a'), { long: 4, tour: 5, aplati: 0.35 });
  const av = face_(f);
  // Persillé : nappes de gras en arcs, avec de fines ramifications.
  const gras = rgb('#f4a8a4');
  const fin = rgb('#e8828a');
  const z = 0.47;
  for (const [y, l] of [[0.12, 0.03], [0.25, 0.022], [0.4, 0.03], [1.06, 0.018], [1.17, 0.03], [1.27, 0.018]] as const) {
    ruban(s, av, [[-z, y - 0.09], [-z * 0.5, y - 0.01], [0, y + 0.025], [z * 0.5, y - 0.02], [z, y - 0.1]], (t) => l * (0.2 + Math.sin(Math.PI * t) * (0.8 + 0.3 * Math.sin(t * 17))), 0.004, gras, { pas: 8, lustre: 0.6 });
  }
  for (const [pz, py, dz, dy] of [[-0.3, 0.17, 0.16, 0.05], [0.14, 0.3, 0.2, 0.04], [-0.12, 0.46, -0.18, 0.04], [-0.26, 1.1, -0.15, 0.04]]) {
    ruban(s, av, [[pz, py], [pz + dz * 0.5, py + dy * 0.8], [pz + dz, py + dy]], (t) => 0.012 * (1 - t) + 0.003, 0.004, fin, { pas: 6, lustre: 0.55 });
  }
  for (const k of [-1, 1] as const) {
    const fl = flanc(f, k);
    // Flancs : la peau remonte en liseré sur la chair et porte la pectorale dorée.
    for (const y of [0.3, 0.55]) ruban(s, fl, [[-0.08, y - 0.04], [0.08, y], [0.25, y - 0.05]], (t) => 0.006 + 0.022 * Math.sin(Math.PI * t), 0.004, gras, { pas: 8, lustre: 0.55 });
    voile(s, [[-0.1, 0.86, k * 0.53], [-0.1, 0.66, k * 0.53]], [[-0.22, 0.78, k * 0.8], [-0.34, 0.52, k * 0.94], [-0.24, 0.52, k * 0.72], [-0.14, 0.6, k * 0.56]], 3, nageoire('#c89018', '#ffe468'), { bombe: [0, 0, k * 0.04] });
    // Queue en croissant.
    voile(
      s, [[-0.24, b.y1 - 0.06, 0], [-0.24, b.y1 + 0.1, k * 0.03]],
      [[-0.26, b.y1 + 0.02, k * 0.36], [-0.27, b.y1 + 0.26, k * 0.6], [-0.28, b.y1 + 0.66, k * 0.7], [-0.27, b.y1 + 0.36, k * 0.34], [-0.25, b.y1 + 0.24, 0]],
      4, nageoire('#142a50', '#5a90c8'), { bombe: [0.03, 0, 0], feston: 0.08 },
    );
  }
  // Pinnules jaunes en dents de scie sur l'arête du dessus.
  for (let i = 0; i < 4; i++) {
    const pz = -0.3 + i * 0.2;
    voile(s, [[0.12, b.y1 - 0.04, pz - 0.06], [0.12, b.y1 - 0.04, pz + 0.06]], [[0.11, b.y1 + 0.02, pz - 0.05], [0.07, b.y1 + 0.17, pz + 0.05], [0.11, b.y1 + 0.01, pz + 0.07]], 1, nageoire('#c89018', '#ffe468'));
  }
}

/**
 * Feuille de shiso dentelée, dans le plan (y, z) à l'abscisse x, bombée. La pointe est
 * en haut ; `ombre` assombrit le limbe (ombre portée peinte).
 */
function feuille(s: Shape, cy: number, r: number, x: number, ep: number, ombre: (p: V3) => number): void {
  const sombre = rgb('#1d561a');
  const vert = rgb('#3a8a2a');
  const clair = rgb('#8cc652');
  const seg = 28;
  const bord = (i: number) => {
    const a = (i / seg) * Math.PI * 2;
    const pointe = 1 + 0.46 * Math.exp(-((Math.atan2(Math.sin(a), Math.cos(a)) / 0.3) ** 2));
    // Dents en crocs, franches.
    return r * pointe * (i % 2 ? 0.82 : 1.1);
  };
  const ks = [0, 0.42, 0.72, 1];
  for (const [sens, dx] of [[1, ep / 2], [-1, -ep / 2]] as const) {
    nappe(
      s, seg, ks.length,
      (i, j) => {
        const a = (i / seg) * Math.PI * 2;
        const k = ks[j];
        const d = j === 3 ? bord(i) : bord(i - (i % 2) + 1) * k * 1.12;
        const pli = j === 1 || j === 2 ? 0.02 * Math.sin(a * 9) * sens : 0;
        return [x + dx * (1 - k * k) + 0.06 * k * k + pli, cy + Math.cos(a) * d, Math.sin(a) * d];
      },
      (p, i, j) => {
        const c = j === 3 ? melange(vert, clair, i % 2 ? 0.1 : 0.85) : j === 0 ? melange(vert, clair, 0.3) : melange(vert, sombre, i % 4 < 2 ? 0.6 : 0);
        return fois(c, (0.92 + 0.16 * grain(p)) * ombre(p));
      },
      { boucle: true, lustre: 0.3, dedans: (p) => [p[0] - sens, p[1], p[2]] },
    );
  }
}

export function shiso(s: Shape, b: Body): void {
  const r = b.w / 2;
  // Ombre du bouclier, portée sur le bas de la feuille, côté bouclier.
  const ombre = (p: V3) => 1 - 0.55 * Math.exp(-(((p[2] - 0.2) / 0.17) ** 2) - ((p[1] - 0.09) / 0.15) ** 2);
  feuille(s, r, r, 0, 0.1, ombre);
  const x = b.front(0.3) + 0.006;
  const c = rgb('#c4e88a');
  const nerf = (pts: V3[], d0: number, d1: number) => membre(s, pts, d0, d1, (p) => fois(c, ombre(p)), { long: 4, tour: 4 });
  nerf([[x - 0.01, 0.0, 0], [x + 0.01, r * 0.3, 0], [x, r * 0.62, 0]], 0.05, 0.022);
  nerf([[x, r * 1.42, 0], [x + 0.02, r * 1.82, 0], [x + 0.02, r * 2.38, 0]], 0.028, 0.006);
  for (const k of [-1, 1]) {
    for (const [a, portee] of [[0.3, 0.86], [0.8, 0.94], [1.45, 0.8]]) {
      const y = r * a;
      nerf([[x, y, k * 0.02], [x + 0.014, y + 0.04, k * r * 0.55], [0.05, y + 0.13, k * r * portee]], 0.024, 0.004);
    }
  }
  membre(s, [[0, 0.04, 0], [-0.02, -0.05, 0.02], [-0.07, -0.09, 0.05]], 0.06, 0.03, rgb('#8ac060'), { long: 3, tour: 4 });
}

/** Bouclier : grande feuille ronde de shiso rouge, revers pourpre en avant, liseré clair. */
export function bouclierShiso(s: Shape): void {
  const n = s.taille;
  const seg = 24;
  // Contour en cœur large, à pointe courte vers le bas : rien à voir avec le corps.
  const bord = (i: number): [number, number] => {
    const a = (i / seg) * Math.PI * 2;
    const k = (i % 2 ? 0.92 : 1.05) * (1 + 0.28 * Math.exp(-((Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI)) / 0.34) ** 2))) * (1 - 0.2 * Math.exp(-((Math.atan2(Math.sin(a), Math.cos(a)) / 0.25) ** 2)));
    return [Math.cos(a) * 0.19 * k, Math.sin(a) * 0.215 * k];
  };
  const x = (k: number) => 0.13 + 0.055 * (1 - k * k);
  for (const sens of [1, -1]) {
    nappe(
      s, seg, 3,
      (i, j) => {
        const k = [0, 0.6, 1][j];
        const [y, z] = bord(i);
        return [sens > 0 ? x(k) : x(k) - 0.035, y * k, z * k];
      },
      (p, i, j) => (sens > 0 ? fois(j === 2 ? rgb('#b03a86') : melange(rgb('#6a1650'), rgb('#94286c'), j), (i % 4 < 2 ? 1 : 0.82) * (0.92 + 0.16 * grain(p))) : rgb('#2f6a24')),
      { boucle: true, lustre: 0.45, dedans: (p) => [p[0] - sens, p[1], p[2]] },
    );
  }
  const tour: V3[] = Array.from({ length: 13 }, (_, i) => {
    const [y, z] = bord((i % 12) * 2);
    return [x(1), y, z];
  });
  membre(s, tour, 0.028, 0.028, rgb('#d8f49a'), { long: 20, tour: 4, lustre: 0.5 });
  const nerf = rgb('#ffc4e4');
  membre(s, [[x(1) + 0.012, -0.22, 0], [x(0.4) + 0.012, -0.08, 0], [x(0) + 0.014, 0.03, 0], [x(0.8) + 0.012, 0.14, 0]], 0.03, 0.008, nerf, { long: 6, tour: 4 });
  for (const k of [-1, 1]) {
    for (const [y, dy] of [[-0.09, 0.05], [0.02, 0.09]]) membre(s, [[x(0.4) + 0.012, y, 0], [x(0.65) + 0.012, y + dy * 0.5, k * 0.09], [x(0.95) + 0.012, y + dy, k * 0.17]], 0.018, 0.004, nerf, { long: 4, tour: 3 });
  }
  decaler(s, n, 0.2, -0.03);
}

export function daurade(s: Shape, b: Body): void {
  const f = forme(b, 2);
  const ventre = rgb('#f8e0d8');
  const rose = rgb('#e8848c');
  const dos = rgb('#8a3858');
  const or = rgb('#f0c058');
  peau(s, f, (a, t, p) => {
    const cote = Math.cos(a);
    let c = melange(melange(dos, rose, lisse(-0.8, 0, cote)), ventre, lisse(0.35, 0.95, cote) * lisse(0.85, 0.35, t));
    // Bandeau d'or entre les yeux (daurade royale), front sombre.
    c = melange(c, dos, lisse(0.72, 0.96, t) * 0.75);
    c = melange(c, or, Math.exp(-(((t - 0.7) / 0.04) ** 2)) * lisse(0.2, 0.8, cote) * 0.85);
    return irise(fois(c, 0.95 + 0.1 * grain(p)), p, 0.14, 3.4);
  }, { rangs: 16, seg: 28, lustre: 0.66 });
  const av = face_(f);
  // Écailles : croissants en quinconce, hors du visage.
  const clair = rgb('#ffd0d0');
  const sombre = rgb('#b4485c');
  const arriere = face_(f, -1);
  let n = 0;
  for (let j = 0; j < 9; j++) {
    const y = 0.24 + j * 0.2;
    const w = f.z(y);
    for (let i = -3; i <= 3; i++) {
      const z = (i + (j % 2) * 0.5) * 0.25;
      if (Math.abs(z) > w * 0.86) continue;
      // Visage, lèvres et cache-œil restent nets.
      if (y > 0.8 && y < 1.95 && Math.abs(z) < 0.6) continue;
      ruban(s, av, [[z - 0.085, y + 0.05], [z, y - 0.02], [z + 0.085, y + 0.05]], (t) => 0.006 + 0.022 * Math.sin(Math.PI * t), 0.006, n++ % 3 ? sombre : clair, { pas: 4, lustre: 0.75 });
      if (j === 3 && i % 2) ruban(s, arriere, [[z - 0.1, y + 0.06], [z, y - 0.02], [z + 0.1, y + 0.06]], () => 0.03, 0.006, clair, { pas: 3, lustre: 0.7 });
    }
  }
  // Points bleus.
  for (const [y, z] of [[0.3, -0.3], [0.33, 0.34], [0.5, 0.02], [0.54, -0.55], [0.56, 0.58], [2.08, -0.3], [2.1, 0.32], [1.98, 0.02], [1.6, 0.68], [1.62, -0.68]]) {
    pastille(s, av, z, y, 0.05, 0.05, 0.012, rgb('#48b0f0'), { lustre: 0.85, bombe: 0.012 });
  }
  // Lèvres charnues : supérieure en arc, inférieure lourde et boudeuse.
  for (const [y, d, k, bas] of [[1.19, 0.15, 0.3, false], [0.92, 0.19, 0.27, true]] as const) {
    const x = b.front(y);
    membre(
      s, [[x - 0.09, y - (bas ? -0.05 : 0.08), -k], [x + 0.06, y + (bas ? 0.005 : -0.01), -k * 0.55], [x + 0.1, y + (bas ? -0.02 : 0.035), 0], [x + 0.06, y + (bas ? 0.005 : -0.01), k * 0.55], [x - 0.09, y - (bas ? -0.05 : 0.08), k]],
      d * 0.62, d * 0.62, (p) => melange(rgb('#c85868'), rgb('#ffc0b4'), lisse(y - 0.05, y + 0.08, p[1])), { long: 14, tour: 9, lustre: 0.72, onde: (t) => 0.55 + 0.75 * Math.sin(Math.PI * t) },
    );
  }
  for (const k of [-1, 1] as const) {
    // Opercule : un arc sombre doublé d'un liseré clair.
    for (const [dz, coul, l] of [[0, '#8a2440', 0.07], [0.07, '#ffc0b8', 0.03]] as const) {
      ruban(s, av, [[k * (0.5 + dz), 0.72], [k * (0.68 + dz), 1.05], [k * (0.73 + dz), 1.42], [k * (0.58 + dz), 1.82]], (t) => l * (0.2 + Math.sin(Math.PI * t)), 0.012, rgb(coul), { pas: 14, lustre: 0.6 });
    }
    // Grandes pectorales à rayons.
    voile(
      s, [[-0.12, 1.34, k * 0.84], [-0.12, 0.92, k * 0.82]],
      [[-0.14, 1.62, k * 1.32], [-0.2, 1.3, k * 1.82], [-0.22, 0.84, k * 1.7], [-0.2, 0.6, k * 1.34], [-0.16, 0.74, k * 0.92]],
      6, nageoire('#b83a58', '#ffc0a0'), { bombe: [0.12, 0, k * 0.05] },
    );
  }
  // Crête dorsale épineuse, de la nuque au bas du dos.
  voile(
    s, [[-0.42, 2.26, 0], [-0.7, 1.7, 0], [-0.74, 1.0, 0], [-0.6, 0.6, 0]],
    [[-0.6, 2.74, 0], [-1.14, 2.34, 0], [-1.3, 1.72, 0], [-1.22, 1.12, 0], [-0.82, 0.55, 0]],
    7, (_u, v, creux) => fois(melange(rgb('#a82c4c'), rgb('#ffcc60'), v * v), creux ? 1.05 : 0.82), { feston: 0.24 },
  );
  for (let i = 0; i < 6; i++) {
    const u = i / 5;
    const p0 = courbe([[-0.42, 2.26, 0], [-0.7, 1.7, 0], [-0.74, 1.0, 0], [-0.6, 0.6, 0]], u);
    const p1 = courbe([[-0.6, 2.74, 0], [-1.14, 2.34, 0], [-1.3, 1.72, 0], [-1.22, 1.12, 0], [-0.82, 0.55, 0]], u);
    membre(s, [p0, [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, 0], p1], 0.07, 0.008, rgb('#f8d8a0'), { long: 4, tour: 5, lustre: 0.6 });
  }
  queue(s, b.y1 - 0.06, 1.7, '#a82c4c', '#ffb8a0', -0.1);
  // Cache-œil de cuir, liseré d'or, et sa sangle qui fait le tour de la tête.
  const xo = b.front(1.47) + 0.085;
  bille(s, [xo - 0.02, 1.48, -0.19], 0.07, 0.21, 0.19, (p) => melange(rgb('#0e0a08'), rgb('#4a3428'), lisse(1.5, 1.68, p[1])), 0.55, 14, 8);
  membre(s, [[xo, 1.69, -0.19], [xo + 0.01, 1.62, -0.34], [xo + 0.01, 1.48, -0.39], [xo + 0.01, 1.33, -0.33], [xo, 1.27, -0.19], [xo + 0.01, 1.33, -0.05], [xo + 0.01, 1.48, 0.0], [xo + 0.01, 1.62, -0.05], [xo, 1.69, -0.19]], 0.03, 0.03, rgb('#e2b33c'), { long: 20, tour: 5, lustre: 0.85 });
  const sangle: [number, number][] = [[-0.86, 1.3], [-0.5, 1.5], [-0.26, 1.66]];
  ruban(s, av, sangle, () => 0.055, 0.03, rgb('#1a120c'), { pas: 10, lustre: 0.45 });
  ruban(s, av, [[-0.1, 1.67], [0.3, 1.8], [0.8, 1.9]], () => 0.055, 0.03, rgb('#1a120c'), { pas: 10, lustre: 0.45 });
  // Ventre : trois plis d'embonpoint sous la chaîne.
  for (const y of [0.24]) ruban(s, av, [[-0.35, y + 0.08], [0, y], [0.35, y + 0.08]], (t) => 0.006 + 0.02 * Math.sin(Math.PI * t), 0.008, rgb('#c87878'), { pas: 8, lustre: 0.5 });
  perle(s, [b.front(0.64) + 0.1, 0.62, 0], 0.09, '#b87818', '#ffe888', 0.85);
}

