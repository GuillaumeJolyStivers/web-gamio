// La Criée, famille 2 — Poissons du récif, « Les Écumeurs » : sardine à bandana,
// poisson volant, poisson-perroquet, poisson-coffre, citron vert et le Vivaneau
// Rouge-Gueule, mâchoire en avant et sabre-arête au poing.

import type { Shape } from '../render/lowpoly';
import type { Body } from './kit';
import { mk } from './kit';
import { ceinture, galbe, profilTable } from './forme-corps';
import { bille, colonne, courbe, face_, fois, forme, grain, irise, lisse, melange, membre, nageoire, nappe, pastille, pointe, rampe, rgb, ruban, voile, decaler, type V3 } from './cambuse-criee-formes';

/** Queue fourchue : racine en `c`, lobes étalés vers l'arrière. */
function queue(s: Shape, c: V3, k: number, haut: V3, racine: string, bout: string): void {
  // `haut` : direction dans laquelle s'ouvrent les deux lobes.
  const p = (a: number, l: number): V3 => [c[0] - a * k, c[1] + haut[1] * l * k, c[2] + haut[2] * l * k];
  for (const s2 of [-1, 1]) {
    voile(s, [p(-0.02, 0.02 * s2), p(0.05, 0.05 * s2)], [p(0.14, 0.22 * s2), p(0.3, 0.34 * s2), p(0.22, 0.15 * s2), p(0.16, 0.0)], 3, nageoire(racine, bout), { lustre: 0.6 });
  }
}

// --- Sbire : la sardine à bandana --------------------------------------------------

function sardine(s: Shape, b: Body): void {
  const ventre = rgb('#e2ecee');
  const flancC = rgb('#86aac6');
  const dos = rgb('#1e4470');
  galbe(s, b, {
    color: '#86aac6', segments: 18, rangs: 11, bout: 0, lustre: 0.8,
    teinte: (p, t, a) => {
      const c0 = Math.cos(a);
      let c = melange(melange(dos, flancC, lisse(-0.7, 0.1, c0)), ventre, lisse(0.35, 0.9, c0));
      c = fois(c, 1 + 0.1 * Math.sin(p[1] * 62) * Math.sin(a * 14 + p[1] * 20));
      return irise(melange(c, dos, lisse(0.8, 1, t) * 0.7), p, 0.2, 11);
    },
  });
  // Ligne latérale et taches.
  const av = face_(forme(b, 2));
  for (const k of [-1, 1]) {
    for (let i = 0; i < 2; i++) pastille(s, av, k * (0.14 - i * 0.008), 0.24 + i * 0.075, 0.018, 0.018, 0.004, rgb('#1c3058'), { lustre: 0.6, seg: 6 });
    voile(s, [[0, 0.37, k * 0.19], [0, 0.29, k * 0.18]], [[-0.02, 0.36, k * 0.34], [-0.05, 0.24, k * 0.32], [-0.04, 0.2, k * 0.22]], 2, nageoire('#5a82a8', '#cfe0ea'), { lustre: 0.6 });
  }
  // La queue, étalée au sol derrière lui : il se tient dessus.
  for (const k of [-1, 1]) {
    voile(s, [[0, 0.14, k * 0.02], [-0.06, 0.04, k * 0.05]], [[-0.04, 0.3, k * 0.34], [-0.1, 0.2, k * 0.46], [-0.12, 0.02, k * 0.4], [-0.1, -0.1, k * 0.36], [-0.1, -0.02, k * 0.16]], 4, nageoire('#1e4470', '#8ac8e8'), { lustre: 0.65, feston: 0.16 });
  }
  // Bandana rouge à pois, noué derrière.
  const y = 0.68;
  galbe(s, { y0: y, y1: b.y1 + 0.03, front: (v) => (v > b.y1 - 0.01 ? 0.07 : b.front(v) + 0.018), half: (v) => (v > b.y1 - 0.01 ? 0.075 : b.half(v) + 0.018) }, {
    color: '#c43a2a', segments: 16, rangs: 6, bout: 0.03, lustre: 0.12,
    teinte: (p, t) => (t < 0.14 ? rgb('#8a2018') : fois(rgb('#c43a2a'), 0.85 + 0.3 * t + 0.08 * Math.sin(p[2] * 40))),
  });
  for (const [z, yy] of [[-0.09, 0.75], [0.05, 0.73], [0.02, 0.83], [-0.04, 0.8], [0.12, 0.76]]) pastille(s, (zz, v, e) => [(b.front(v) + 0.02) * Math.sqrt(Math.max(0, 1 - (zz / (b.half(v) + 0.02)) ** 2)) + e, v, zz], z, yy, 0.018, 0.018, 0.004, rgb('#f0e6cc'), { seg: 6, lustre: 0.1 });
  for (const k of [-1, 1]) membre(s, [[-0.17, 0.72, k * 0.03], [-0.28, 0.7, k * 0.09], [-0.33, 0.58, k * 0.14]], 0.08, 0.015, rgb('#a82c20'), { long: 4, tour: 4, aplati: 0.35 });
}

// --- Rapide : le poisson volant ------------------------------------------------------

function volant(s: Shape, b: Body): void {
  const ventre = rgb('#dce8ec');
  const bleu = rgb('#2c70b0');
  const dos = rgb('#0e2c58');
  galbe(s, b, {
    color: '#2c70b0', segments: 18, rangs: 11, bout: 0, lustre: 0.75,
    cambre: (y) => -0.1 * (1 - y / b.y1),
    teinte: (p, t, a) => {
      let c = melange(melange(bleu, dos, lisse(0.55, 0.9, t)), ventre, lisse(0.2, 0.8, Math.cos(a)) * (1 - lisse(0.6, 0.85, t)));
      c = fois(c, 0.95 + 0.1 * grain(p));
      return irise(c, p, 0.18, 9);
    },
  });
  // Longues ailes à rayons, relevées.
  for (const k of [-1, 1]) {
    voile(
      s, [[-0.02, 0.42, k * 0.18], [-0.1, 0.22, k * 0.17]],
      [[0.04, 0.66, k * 0.5], [0, 1.06, k * 1.0], [-0.14, 0.82, k * 1.16], [-0.18, 0.42, k * 0.95], [-0.18, 0.08, k * 0.46]],
      5, (u, v, creux) => fois(melange(rgb('#3a86b8'), rgb('#d8f4f8'), v * (1 - u * 0.4)), creux ? 1.12 : 0.82), { feston: 0.12, lustre: 0.65 },
    );
    membre(s, [[0.01, 0.42, k * 0.2], [0.04, 0.67, k * 0.52], [0, 1.05, k * 1.0]], 0.045, 0.012, rgb('#1c4a78'), { long: 6, tour: 4, lustre: 0.6 });
  }
  queue(s, [-0.24, 0.12, 0], 1.0, [0, 1, 0.25], '#1c4a78', '#8accdc');
  voile(s, [[-0.06, b.y1 - 0.02, 0], [-0.2, 0.4, 0]], [[-0.14, b.y1 + 0.16, 0], [-0.34, 0.54, 0], [-0.26, 0.36, 0]], 3, nageoire('#0e2c58', '#4a90c0'));
}

// --- Tireur : le poisson-perroquet -------------------------------------------------

function perroquet(s: Shape, b: Body): void {
  const vert = rampe([0, '#1c6a6a'], [0.4, '#2aa090'], [0.75, '#48b8a0'], [1, '#2a7ab0']);
  galbe(s, b, {
    color: '#2aa090', segments: 20, rangs: 12, bout: 0, lustre: 0.6,
    teinte: (p, t, a) => {
      // Écailles en croissants, liserées de rose.
      const e = Math.sin(a * 13 + (Math.floor(p[1] * 13) % 2) * Math.PI) * Math.sin(p[1] * 41);
      let c = vert(t);
      if (Math.cos(a) < 0.6 && e > 0.35) c = melange(c, rgb('#e8688a'), 0.65);
      const joue = Math.exp(-(((t - 0.34) / 0.12) ** 2)) * lisse(0.45, 0.9, Math.cos(a));
      return fois(melange(c, rgb('#f0a040'), joue * 0.8), 0.94 + 0.1 * grain(p));
    },
  });
  // Le bec : deux plaques soudées, bombées, avec leur jointure.
  const x = b.front(0.22);
  const bec = (y: number, ry: number, rz: number, dx: number) =>
    bille(s, [x + dx - 0.02, y, 0], 0.13, ry, rz, (p) => melange(rgb('#7ac8b0'), rgb('#eef0d8'), lisse(y - ry, y + ry, p[1])), 0.75, 14, 7);
  bec(0.275, 0.085, 0.16, 0.02);
  bec(0.15, 0.065, 0.125, -0.005);
  membre(s, [[x + 0.02, 0.21, -0.14], [x + 0.11, 0.208, -0.07], [x + 0.13, 0.205, 0], [x + 0.11, 0.208, 0.07], [x + 0.02, 0.21, 0.14]], 0.022, 0.022, rgb('#12403c'), { long: 8, tour: 3 });
  // Crête dorsale longue et basse, queue en croissant, pectorales.
  voile(s, [[-0.06, b.y1 - 0.02, 0], [-0.3, 0.46, 0], [-0.22, 0.14, 0]], [[-0.1, b.y1 + 0.17, 0], [-0.42, b.y1 - 0.02, 0], [-0.47, 0.4, 0], [-0.32, 0.12, 0]], 5, nageoire('#2a7ab0', '#e8688a'), { feston: 0.18 });
  queue(s, [-0.3, 0.28, 0], 1.15, [0, 1, 0.45], '#1c6a6a', '#f0a040');
  for (const k of [-1, 1]) voile(s, [[-0.04, 0.34, k * 0.31], [-0.04, 0.2, k * 0.28]], [[-0.1, 0.42, k * 0.52], [-0.16, 0.22, k * 0.54], [-0.12, 0.1, k * 0.36]], 3, nageoire('#2a7ab0', '#f0c860'), { lustre: 0.6 });
}

/** Une boulette de sable crachée, avec ses grains. */
function sable(s: Shape): void {
  const c = (p: V3) => fois(rgb('#d9b06a'), 0.8 + 0.35 * grain([Math.round(p[0] * 40), Math.round(p[1] * 40), Math.round(p[2] * 40)]));
  bille(s, [0, 0, 0], 0.1, 0.09, 0.1, c, 0.1, 10, 6);
  for (const [x, y, z, r] of [[0.13, 0.03, 0.02, 0.035], [-0.12, 0.05, 0.04, 0.045], [-0.2, 0.02, -0.03, 0.028], [0.02, 0.11, -0.05, 0.03], [-0.08, -0.08, -0.04, 0.035]]) bille(s, [x, y, z], r, r, r, c, 0.1, 6, 3);
}

// --- Costaud : le poisson-coffre -----------------------------------------------------

function coffre(s: Shape, b: Body): void {
  const jaune = rampe([0, '#a8701c'], [0.3, '#d8981e'], [0.75, '#eaac24'], [1, '#c88a1c']);
  galbe(s, b, {
    color: '#eaa021', n: 4.6, segments: 28, rangs: 14, bout: 0.14, lustre: 0.55,
    teinte: (p, t, a) => {
      let c = jaune(t);
      if (Math.cos(a) > 0.3) c = melange(c, rgb('#f0d488'), lisse(0.34, 0.08, t));
      return fois(c, 0.94 + 0.12 * grain(p));
    },
  });
  // Plaques hexagonales cernées, en quinconce, sur les côtés et le front.
  const av = face_(forme(b, 4.6, 0.1, 0.1));
  for (let j = 0; j < 5; j++) {
    for (let i = -3; i <= 3; i++) {
      const y = 0.16 + j * 0.19;
      const z = (i + (j % 2) * 0.5) * 0.155;
      if (Math.abs(z) > 0.45 || (y > 0.3 && y < 0.82 && Math.abs(z) < 0.3)) continue;
      pastille(s, av, z, y, 0.066, 0.066, 0.004, rgb('#7a5014'), { seg: 6, lustre: 0.4 });
      pastille(s, av, z, y, 0.034, 0.034, 0.008, rgb('#4aa0b8'), { seg: 6, lustre: 0.75 });
    }
  }
  for (const k of [-1, 1]) {
    // Cornes au front, petites nageoires qui ne servent à rien.
    pointe(s, [0.26, 0.9, k * 0.34], [0.48, 1.16, k * 0.46], 0.075, rgb('#c88a1c'), rgb('#fae8b8'), 6, 0.5);
    voile(s, [[-0.05, 0.6, k * 0.5], [-0.05, 0.4, k * 0.5]], [[-0.1, 0.7, k * 0.74], [-0.16, 0.48, k * 0.78], [-0.1, 0.32, k * 0.62]], 3, nageoire('#c88a1c', '#f8dc80'), { lustre: 0.55 });
    pointe(s, [0.34, 0.06, k * 0.3], [0.52, 0.0, k * 0.36], 0.05, rgb('#a8701c'), rgb('#f0d488'), 5);
  }
  membre(s, [[-0.42, 0.5, 0], [-0.58, 0.56, 0]], 0.2, 0.14, rgb('#d8981e'), { long: 2, tour: 6 });
  queue(s, [-0.58, 0.56, 0], 1.2, [0, 1, 0.3], '#a8701c', '#f8dc80');
  // Petite bouche en cul-de-poule : deux lèvres posées sur la moue.
  for (const [y, r] of [[0.34, 0.1], [0.27, 0.085]] as const) {
    const x = b.front(y) - 0.02;
    membre(s, [[x, y, -r], [x + 0.07, y + (y > 0.3 ? 0.02 : -0.02), 0], [x, y, r]], 0.05, 0.05, rgb('#e88a70'), { long: 6, tour: 5, lustre: 0.6, onde: (t) => 0.5 + 0.9 * Math.sin(Math.PI * t) });
  }
}

// --- Soutien : le citron vert ------------------------------------------------------

/** Rondelle de citron vert : quartiers translucides, peau blanche et zeste, dans le plan voulu. */
function rondelle(s: Shape, p: (x: number, y: number, h: number) => V3, r: number, dehors: V3): void {
  const n = 16;
  const ks: [number, string][] = [[1.02, '#3f7a20'], [0.9, '#78b42c'], [0.84, '#ecf4cc'], [0.74, '#b8dc58'], [0.1, '#e0f29c'], [0, '#eaf6b4']];
  nappe(s, n, ks.length, (i, j) => {
    const a = (i / n) * Math.PI * 2;
    return p(Math.cos(a) * r * ks[j][0], Math.sin(a) * r * ks[j][0], j >= 3 ? 0.012 : 0);
  }, (_q, i, j) => {
    const c = rgb(ks[j][1]);
    return j >= 3 && j <= 4 && i % 2 === 0 ? rgb('#f0f8d8') : fois(c, 0.94 + 0.1 * (i % 2));
  }, { boucle: true, lustre: 0.8, dedans: () => dehors });
}

function citron(s: Shape, b: Body): void {
  galbe(s, b, {
    color: '#5a9a28', segments: 18, rangs: 9, bout: 0, lustre: 0.55,
    // Flancs pincés par la presse.
    bosse: (y, a) => 1 - 0.09 * Math.exp(-(((y - 0.46) / 0.12) ** 2)) * Math.max(0, Math.sin(a * 6)),
    teinte: (p, t, a) => {
      const g = grain([Math.round(p[0] * 34), Math.round(p[1] * 34), Math.round(p[2] * 34)], 0.23);
      const c = melange(rgb('#3c6e18'), rgb('#86bc30'), lisse(0, 0.8, t));
      return fois(c, (g > 0.8 ? 1.2 : g < 0.15 ? 0.86 : 1) * (1 - 0.12 * Math.max(0, Math.sin(a * 6)) * lisse(0.5, 0.85, t)));
    },
  });
  // La coupe, en haut, bombée et de travers.
  const r = b.front(b.y1);
  rondelle(s, (x, z, h) => [x, b.y1 + 0.02 + h * 3 - x * 0.12, z], r * 1.02, [0, -1, 0]);
  // Le jus qui déborde et ravive.
  for (const [a, l] of [[0.9, 0.2], [2.4, 0.12], [4.9, 0.16]] as const) {
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    membre(s, [[x, b.y1 + 0.02, z], [x * 1.14, b.y1 - l * 0.5, z * 1.14], [x * 1.18, b.y1 - l, z * 1.18]], 0.035, 0.055, rgb('#d8f070'), { long: 4, tour: 5, lustre: 0.95 });
  }
  for (const [x, y, z] of [[0.1, 0.78, -0.22], [-0.04, 0.9, 0.04], [0.14, 0.74, 0.22]]) bille(s, [x, y, z], 0.03, 0.045, 0.03, rgb('#e4f890'), 0.95, 7, 4);
  // Bout de tige et sa feuille.
  membre(s, [[-0.26, 0.4, 0], [-0.4, 0.42, 0.02]], 0.07, 0.05, rgb('#6a7a28'), { long: 2, tour: 6 });
  voile(s, [[-0.38, 0.42, 0.02], [-0.4, 0.45, 0.02]], [[-0.46, 0.62, 0.2], [-0.56, 0.52, 0.32], [-0.46, 0.38, 0.2]], 2, nageoire('#2a5a1c', '#5a9a30'), { feston: 0.08 });
}

function bouclierRondelle(s: Shape): void {
  const n = s.taille;
  rondelle(s, (x, y, h) => [0.15 + h * 2, 0.05 + y, x], 0.245, [-1, 0.05, 0]);
  rondelle(s, (x, y) => [0.085, 0.05 + y, x], 0.245, [1, 0.05, 0]);
  const tour: V3[] = Array.from({ length: 9 }, (_, i) => [0.118, 0.05 + Math.sin((i / 8) * Math.PI * 2) * 0.25, Math.cos((i / 8) * Math.PI * 2) * 0.25]);
  membre(s, tour, 0.07, 0.07, rgb('#4a8a24'), { long: 16, tour: 4, lustre: 0.55 });
  decaler(s, n, 0.29, 0.02);
}

// --- Caïd : Vivaneau Rouge-Gueule --------------------------------------------------

function vivaneau(s: Shape, b: Body): void {
  const rouge = rampe([0, '#e07a6a'], [0.25, '#d84a38'], [0.6, '#c02a22'], [1, '#7c1418']);
  galbe(s, b, {
    color: '#c02a22', segments: 30, rangs: 22, bout: 0, lustre: 0.65,
    teinte: (p, t, a) => {
      const c0 = Math.cos(a);
      let c = melange(rouge(t), rgb('#f4c4ac'), lisse(0.35, 0.95, c0) * lisse(0.5, 0.15, t));
      const e = Math.sin(a * 17 + (Math.floor(p[1] * 7) % 2) * Math.PI) * Math.sin(p[1] * 22);
      if (c0 < 0.45) c = fois(c, e > 0.4 ? 1.22 : e < -0.55 ? 0.82 : 1);
      return irise(fois(c, 0.95 + 0.1 * grain(p)), p, 0.07, 3);
    },
  });
  const av = face_(forme(b, 2));
  // Ouïes en arcs doublés.
  for (const k of [-1, 1]) {
    for (const [dz, coul, l] of [[0, '#5a0a10', 0.06], [0.07, '#f49a80', 0.028]] as const) {
      ruban(s, av, [[k * (0.42 + dz), 0.72], [k * (0.56 + dz), 1.1], [k * (0.56 + dz), 1.5], [k * (0.4 + dz), 1.82]], (t) => l * (0.2 + Math.sin(Math.PI * t)), 0.014, rgb(coul), { pas: 12, lustre: 0.6 });
    }
  }
  // La mâchoire inférieure, en avant : grosse lèvre en fer à cheval et crocs.
  const y = 0.8;
  const x = b.front(y);
  const jaw: V3[] = [[x - 0.2, y + 0.2, -0.48], [x + 0.14, y + 0.03, -0.34], [x + 0.3, y - 0.02, 0], [x + 0.14, y + 0.03, 0.34], [x - 0.2, y + 0.2, 0.48]];
  membre(s, jaw, 0.19, 0.19, (p) => melange(rgb('#8a1418'), rgb('#f08068'), lisse(y - 0.08, y + 0.14, p[1])), { long: 16, tour: 8, lustre: 0.7, onde: (t) => 0.6 + 0.55 * Math.sin(Math.PI * t) });
  bille(s, [x + 0.04, y - 0.03, 0], 0.24, 0.14, 0.34, (p) => melange(rgb('#a82420'), rgb('#e8a090'), lisse(y - 0.18, y + 0.05, p[1])), 0.6, 14, 6);
  for (let i = 0; i < 7; i++) {
    const u = 0.17 + (i / 6) * 0.66;
    const p = courbe(jaw, u);
    const l = i === 1 || i === 5 ? 0.24 : 0.11;
    pointe(s, [p[0] - 0.02, p[1] + 0.06, p[2]], [p[0] + 0.01, p[1] + 0.06 + l, p[2] * 0.97], 0.045, rgb('#e8d8a8'), rgb('#f4f0e0'), 4, 0.7);
  }
  // Lèvre du haut, retroussée.
  membre(s, [[x - 0.14, 1.04, -0.36], [x + 0.08, 1.12, -0.18], [x + 0.13, 1.14, 0], [x + 0.08, 1.12, 0.18], [x - 0.14, 1.04, 0.36]], 0.09, 0.09, rgb('#8a1418'), { long: 12, tour: 6, lustre: 0.7 });
  // Crête en iroquoise : rayons durs de la nuque au dos.
  const base: V3[] = [[0.3, b.y1 - 0.14, 0], [-0.08, b.y1 - 0.03, 0], [-0.44, 1.7, 0], [-0.62, 1.1, 0]];
  const bord: V3[] = [[0.52, b.y1 + 0.26, 0], [-0.04, b.y1 + 0.5, 0], [-0.7, b.y1 + 0.14, 0], [-1.04, 1.6, 0], [-0.9, 0.9, 0]];
  voile(s, base, bord, 7, (_u, v, creux) => fois(melange(rgb('#a81c1c'), rgb('#f8a030'), v * v), creux ? 1.06 : 0.8), { feston: 0.34 });
  for (let i = 0; i < 6; i++) {
    const u = i / 5;
    const p0 = courbe(base, u);
    const p1 = courbe(bord, u);
    membre(s, [p0, p1], 0.06, 0.006, rgb('#f8c858'), { long: 3, tour: 4, lustre: 0.6 });
  }
  for (const k of [-1, 1]) {
    voile(s, [[-0.1, 1.18, k * 0.72], [-0.1, 0.82, k * 0.66]], [[-0.14, 1.42, k * 1.12], [-0.22, 1.08, k * 1.38], [-0.24, 0.66, k * 1.14], [-0.16, 0.58, k * 0.74]], 5, nageoire('#8a1418', '#f88a48'), { bombe: [0.08, 0, 0] });
  }
  membre(s, [[-0.4, 0.45, 0], [-0.74, 0.5, 0]], 0.34, 0.2, rgb('#b02420'), { long: 3, tour: 7 });
  queue(s, [-0.72, 0.52, 0], 2.0, [0, 1, 0.5], '#8a1418', '#f8a030');
  // Ceinturon de capitaine et sa boucle en coquille.
  ceinture(s, b, 0.42, 0.14, '#2a1a14', { lustre: 0.45, ecart: 0.02 });
  bille(s, [b.front(0.42) + 0.04, 0.42, 0], 0.05, 0.11, 0.13, (p) => melange(rgb('#a86a18'), rgb('#ffe080'), lisse(0.34, 0.52, p[1])), 0.85, 12, 6);
}

/** Sabre taillé dans une grande arête : échine courbe, côtes en dents et garde de corde. */
function sabreArete(s: Shape): void {
  const os = rampe([0, '#c8b890'], [0.6, '#e8e0c8'], [1, '#f0ecdc']);
  membre(s, [[0, -0.14, 0], [0.02, 0.14, 0]], 0.09, 0.085, rgb('#4a2a18'), { long: 3, tour: 7, lustre: 0.3, onde: (t) => 1 + 0.1 * Math.sin(t * 30) });
  bille(s, [0, -0.17, 0], 0.07, 0.06, 0.07, rgb('#d8a030'), 0.85, 8, 5);
  membre(s, [[0.02, 0.16, -0.2], [0.05, 0.12, 0], [0.02, 0.16, 0.2]], 0.07, 0.07, rgb('#c9a466'), { long: 6, tour: 6, lustre: 0.2 });
  const lame: V3[] = [[0.02, 0.18, 0], [0.08, 0.55, 0], [0.2, 0.9, 0], [0.44, 1.18, 0]];
  membre(s, lame, 0.09, 0.012, (p) => os(p[1]), { long: 10, tour: 6, lustre: 0.55 });
  for (let i = 0; i < 6; i++) {
    const p = courbe(lame, 0.1 + i * 0.14);
    const l = 0.24 - i * 0.022;
    pointe(s, [p[0] + 0.02, p[1], 0], [p[0] + l * 0.85, p[1] + l * 0.55, 0], 0.03, rgb('#d8c8a0'), rgb('#f4f0e0'), 4, 0.55);
    pointe(s, [p[0] - 0.02, p[1], 0], [p[0] - l * 0.6, p[1] - l * 0.1, 0], 0.024, rgb('#c8b890'), rgb('#e8e0c8'), 3, 0.55);
  }
}

export const RECIF = {
  sbire: mk({
    id: 'sardine-bandana', name: 'Sardine à bandana', role: 'sbire', family: 'recif', matter: 'viande', ingredient: 'Hareng',
    kind: 'bean', w: 0.46, h: 0.9, color: '#86aac6', eyesAt: 0.6,
    shape: profilTable([[0, 0.05, 0.05], [0.12, 0.11, 0.1], [0.3, 0.2, 0.2], [0.5, 0.23, 0.245], [0.68, 0.2, 0.21], [0.83, 0.11, 0.12], [0.9, 0.015, 0.015]]),
    face: { brow: 'colere', mouth: 'rictus', lid: '#5a80a4', skinDark: '#0e1a2c' },
    limb: '#2a4a70', shoe: '#a83a2a', radius: 0.32, skin: '#7a96b0', flesh: '#e0a890', juice: '#c8d8e8', hp: 3,
    sculpt: sardine,
  }),
  rapide: mk({
    id: 'poisson-volant', name: 'Poisson volant', role: 'rapide', family: 'recif', matter: 'viande',
    kind: 'bean', w: 0.56, h: 0.62, color: '#2c70b0', eyesAt: 0.62, scale: 1.25,
    shape: profilTable([[0, 0.03, 0.02], [0.1, 0.14, 0.11], [0.3, 0.29, 0.22], [0.45, 0.31, 0.23], [0.56, 0.22, 0.17], [0.62, 0.03, 0.02]]),
    face: { brow: 'sournois', mouth: 'dents', lid: '#1c5088', skinDark: '#06182c', iris: '#e8a020' },
    limb: '#1c4a78', shoe: '#e6d8b8', radius: 0.45, skin: '#2a68a8', flesh: '#e8b8a0', juice: '#bfe4ee', hp: 2,
    sculpt: volant,
  }),
  tireur: mk({
    id: 'poisson-perroquet', name: 'Poisson-perroquet', role: 'tireur', family: 'recif', matter: 'viande',
    kind: 'ball', w: 0.7, h: 0.72, color: '#2aa090', eyesAt: 0.67, face: { brow: 'sournois', mouth: 'moue', lid: '#1c8078', skinDark: '#062420', iris: '#e86020' },
    projectile: sable,
    limb: '#1c6a6a', shoe: '#e8688a', radius: 0.4, skin: '#2aa090', flesh: '#e0e8d0', juice: '#d9b06a', hp: 2,
    sculpt: perroquet,
  }),
  costaud: mk({
    id: 'poisson-coffre', name: 'Poisson-coffre', role: 'costaud', family: 'recif', matter: 'viande',
    kind: 'stick', w: 0.92, h: 1.0, d: 1.04, color: '#eaa021', eyesAt: 0.66,
    shape: profilTable([[0, 0.42, 0.46], [0.5, 0.47, 0.54], [1.0, 0.42, 0.47]]),
    face: { x: 0.475, brow: 'colere', mouth: 'moue', lid: '#c8881c', size: 1.25, spread: 0.13, iris: '#2a86a8' },
    limb: '#8a5a14', shoe: '#2a5a6a', radius: 0.62, skin: '#d8981e', flesh: '#f4ead0', juice: '#f0d488', stain: 5, hp: 7,
    sculpt: coffre,
  }),
  soutien: mk({
    id: 'citron-vert', name: 'Citron vert', role: 'soutien', family: 'recif', matter: 'legume',
    kind: 'ball', w: 0.72, h: 0.66, color: '#5a9a28', eyesAt: 0.6,
    shape: profilTable([[0, 0.08, 0.08], [0.08, 0.25, 0.26], [0.28, 0.355, 0.37], [0.5, 0.33, 0.345], [0.66, 0.25, 0.26]]),
    face: { brow: 'blase', mouth: 'moue', lid: '#4a861c', skinDark: '#122004' },
    offhand: bouclierRondelle,
    limb: '#3a6418', shoe: '#eaa021', radius: 0.42, skin: '#5a9a28', flesh: '#d8ec90', juice: '#c8ec40', leaf: '#3f7a35', hp: 4,
    sculpt: citron,
  }),
  caid: mk({
    id: 'vivaneau', name: 'Vivaneau Rouge-Gueule', role: 'caid', family: 'recif', matter: 'viande', ingredient: 'Arête-sabre du Vivaneau',
    kind: 'bean', w: 1.6, h: 2.3, color: '#c02a22', eyesAt: 0.66,
    shape: profilTable([[0, 0.14, 0.16], [0.3, 0.46, 0.5], [0.75, 0.62, 0.72], [1.25, 0.66, 0.76], [1.75, 0.52, 0.62], [2.08, 0.3, 0.36], [2.3, 0.06, 0.08]]),
    face: { brow: 'colere', mouth: 'dents', lid: '#a01c1c', skinDark: '#24040a', iris: '#f0b020', size: 2.1, spread: 0.19 },
    offhand: sabreArete,
    limb: '#7c1418', shoe: '#20140e', radius: 1.0, skin: '#b8241e', flesh: '#f8d0c0', juice: '#e8a090', scale: 1.15, hp: 14,
    sculpt: vivaneau,
  }),
};
