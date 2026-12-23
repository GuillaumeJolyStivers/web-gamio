// La Criée, famille 1 — Morue, « Les Dessalés » : la morue arrive salée et sèche.
// Miette effilochée, filet sec, salière de gros sel, morue entière, bassine de trempage
// et le Grand Dessalé, raide comme une voile.

import type { Shape } from '../render/lowpoly';
import type { Body } from './kit';
import { mk } from './kit';
import { ceinture, galbe, profilTable } from './forme-corps';
import { bille, colonne, corde, cristaux, face_, fois, forme, goutte, grain, lisse, melange, membre, nageoire, nappe, pointe, rampe, rgb, ruban, voile, type RGB, type V3 } from './cambuse-criee-formes';

const CHAIR = rampe([0, '#c4b290'], [0.35, '#e0d6ba'], [0.75, '#ece6d0'], [1, '#e4dcc2']);
const CUIR = rampe([0, '#6e6450'], [0.5, '#8a8270'], [1, '#5a5446']);

/** Robe de morue salée : chair ivoire devant, peau grise au dos, voile de sel. */
function morue(b: Body, y: number): (p: V3, t: number, a: number) => RGB {
  void y;
  return (p, t, a) => {
    const dos = lisse(0.05, -0.45, Math.cos(a));
    const g = grain([Math.round(p[0] * 30), Math.round(p[1] * 30), Math.round(p[2] * 30)], 0.19);
    // Bords latéraux roussis par le séchage.
    const bord = lisse(0.62, 0.98, Math.abs(p[2]) / Math.max(0.02, b.half(p[1])));
    let c = melange(CHAIR(t), rgb('#b89a66'), bord * 0.7);
    c = fois(c, 0.94 + 0.1 * grain(p));
    if (g > 0.9) c = melange(c, rgb('#eef0e8'), 0.7);
    const peau = fois(CUIR(t), grain(p, 2) > 0.75 ? 0.75 : 1.05);
    return melange(c, peau, dos);
  };
}

/** Fibres de chair : traits courbes plus sombres, hors du visage. */
function fibres(s: Shape, b: Body, liste: [number, number, number, number][], couleur = '#b39460'): void {
  const av = face_(forme(b, 4));
  for (const [z0, y0, z1, y1] of liste) {
    ruban(s, av, [[z0, y0], [(z0 + z1) / 2 + 0.02, (y0 + y1) / 2 - 0.025], [z1, y1]], (t) => 0.003 + 0.014 * Math.sin(Math.PI * t), 0.006, rgb(couleur), { pas: 5, lustre: 0.25 });
  }
}

// --- Sbire : la miette ------------------------------------------------------------

function miette(s: Shape, b: Body): void {
  galbe(s, b, {
    color: '#dcc89c', segments: 14, rangs: 9, lustre: 0.25,
    bosse: (y, a) => 1 + 0.2 * Math.sin(a * 5 + y * 23) * Math.sin(y * 29 + a * 2) * (Math.cos(a) > 0.55 ? 0.15 : 1),
    teinte: (p, t, a) => {
      const meche = Math.sin(a * 11 + p[1] * 19);
      return fois(CHAIR(t), 0.9 + 0.12 * meche + 0.08 * grain(p));
    },
  });
  // Lanières effilochées : larges, plates et frisées, la tignasse et les franges.
  const tons = ['#eee4c8', '#d4bc8c', '#e6d6ae', '#c2a878'];
  for (let i = 0; i < 24; i++) {
    const haut = i < 14;
    const a = haut ? (i / 14) * Math.PI * 2 + (i % 2) * 0.25 : Math.PI * (0.36 + ((i - 14) / 9) * 1.28);
    const y = haut ? b.y1 - 0.08 - (i % 3) * 0.04 : 0.1 + ((i - 14) % 3) * 0.1;
    const rx = b.front(y) * 0.85;
    const rz = b.half(y) * 0.85;
    const c = Math.cos(a);
    const n = Math.sin(a);
    const p: V3 = [c * rx, y, n * rz];
    const l = 0.14 + grain([i, 1, 2]) * 0.1;
    const t = (i % 2 ? 1 : -1) * 0.07;
    const m: V3 = [p[0] + c * l * 0.6 - n * t, p[1] + (haut ? l * 0.9 : -0.01), p[2] + n * l * 0.6 + c * t];
    const q: V3 = [p[0] + c * l * 1.1 + n * t, p[1] + (haut ? l * 0.75 : -l * 0.7), p[2] + n * l * 1.1 - c * t];
    const fin: V3 = [q[0] - c * 0.02 - n * t, q[1] - 0.06 + (i % 3) * 0.04, q[2] - n * 0.02 + c * t];
    membre(s, [p, m, q, fin], 0.13, 0.02, rgb(tons[i % 4]), { long: 4, tour: 4, lustre: 0.2, aplati: 0.28 });
  }
}

// --- Rapide : le filet sec ---------------------------------------------------------

function filet(s: Shape, b: Body): void {
  galbe(s, b, { color: '#e4d6b4', n: 3.5, segments: 16, rangs: 14, bout: 0, lustre: 0.3, teinte: morue(b, 0) });
  fibres(s, b, [
    [-0.2, 0.2, 0.04, 0.07], [-0.24, 0.27, 0.16, 0.1], [0.04, 0.2, 0.22, 0.27],
    [-0.14, 0.72, 0.02, 0.9], [0.02, 0.72, 0.13, 0.82], [-0.27, 0.56, -0.17, 0.66],
  ]);
  // Liseré de peau sur toute la tranche, et le bout de queue qui rebique.
  for (const k of [-1, 1]) {
    const bord: V3[] = [[-0.01, 0.03, k * 0.04], [0, 0.22, k * 0.215], [0, 0.47, k * 0.355], [-0.01, 0.74, k * 0.19], [-0.01, 0.96, k * 0.015]];
    membre(s, bord, 0.04, 0.03, rgb('#7a705a'), { long: 9, tour: 4, lustre: 0.4 });
  }
  membre(s, [[-0.02, 0.92, 0], [-0.04, 1.05, 0.02], [0.05, 1.08, 0.06]], 0.07, 0.008, rgb('#a8905e'), { long: 4, tour: 4, aplati: 0.4 });
}

// --- Tireur : la salière -------------------------------------------------------------

function saliere(s: Shape, b: Body): void {
  const sel = 0.34;
  galbe(s, b, {
    color: '#a8d4d4', segments: 18, rangs: 14, bout: 0.05, lustre: 0.85,
    teinte: (p, _t, a) => {
      const niveau = sel + 0.018 * Math.sin(a * 3) + 0.012 * Math.sin(a * 7);
      const reflet = Math.exp(-(((a - 0.95) / 0.16) ** 2)) * 0.5 + Math.exp(-(((a - 5.55) / 0.1) ** 2)) * 0.35;
      let c: RGB;
      if (p[1] < 0.05) c = rgb('#5a8a94');
      else if (p[1] < niveau) {
        // Le gros sel derrière le verre : grains serrés.
        const g = grain([Math.round(p[0] * 24), Math.round(p[1] * 24), Math.round(p[2] * 24)], 0.3);
        c = melange(rgb('#c4cfc8'), rgb('#f4f0e0'), g);
      } else c = melange(rgb('#70a8b2'), rgb('#bce4e2'), lisse(sel, b.y1, p[1]));
      return melange(c, rgb('#f0fcfa'), reflet);
    },
  });
  // Capuchon de métal à collerette, dôme percé.
  const y = b.y1;
  colonne(s, [
    { y: y - 0.05, x: 0.245, z: 0.245 }, { y: y + 0.01, x: 0.265, z: 0.265 }, { y: y + 0.035, x: 0.23, z: 0.23 },
    { y: y + 0.13, x: 0.215, z: 0.215 }, { y: y + 0.19, x: 0.16, z: 0.16 }, { y: y + 0.22, x: 0.05, z: 0.05 }, { y: y + 0.222, x: 0.001, z: 0.001 },
  ], 18, (p) => fois(melange(rgb('#70808a'), rgb('#d8e0e2'), lisse(y - 0.05, y + 0.22, p[1])), Math.abs(p[1] - y - 0.075) < 0.012 ? 0.62 : 1), { lustre: 0.85 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const r = i % 3 ? 0.115 : 0.055;
    bille(s, [Math.cos(a) * r, y + 0.232 - r * 0.45, Math.sin(a) * r], 0.02, 0.014, 0.02, rgb('#1c2024'), 0.3, 5, 3);
  }
  // Gros grains serrés contre le verre, en bas.
  const grains: [number, number, number, number][] = [];
  for (let i = 0; i < 20; i++) {
    const a = -1.7 + (i % 10) * 0.37 + (i % 3) * 0.08;
    const gy = 0.07 + Math.floor(i / 10) * 0.085 + grain([i, 0, 3]) * 0.03;
    grains.push([Math.cos(a) * 0.245, gy, Math.sin(a) * 0.245, 0.035 + grain([i, 1, 3]) * 0.02]);
  }
  cristaux(s, grains);
  // Filet de sel sur l'épaule et grains au capuchon.
  cristaux(s, [[0.04, y + 0.26, 0.02, 0.06], [0.1, y + 0.21, -0.09, 0.045], [-0.02, y + 0.24, -0.1, 0.035], [0.25, y - 0.02, -0.12, 0.05], [0.27, y - 0.14, -0.14, 0.035]]);
}

function poignee(s: Shape): void {
  cristaux(s, [[0, 0, 0, 0.11], [0.1, 0.04, -0.05, 0.075], [-0.08, 0.06, 0.04, 0.07], [0.04, -0.09, 0.06, 0.06], [0.14, -0.05, 0.02, 0.05], [-0.1, -0.05, -0.05, 0.05]]);
}

// --- Costaud : la morue entière ----------------------------------------------------

function entiere(s: Shape, b: Body): void {
  galbe(s, b, { color: '#e4d6b4', n: 3.5, segments: 26, rangs: 18, bout: 0, lustre: 0.3, teinte: morue(b, 1) });
  // Arête centrale sous le menton, côtes en chevrons.
  fibres(s, b, [[0, 0.04, 0, 0.34]], '#9a7a48');
  const cotes: [number, number, number, number][] = [];
  for (const k of [-1, 1]) {
    for (const [y, l] of [[0.14, 0.1], [0.25, 0.2], [0.36, 0.3]]) cotes.push([k * 0.02, y - 0.05, k * l, y + 0.03]);
    cotes.push([k * 0.36, 0.52, k * 0.5, 0.64], [k * 0.34, 0.95, k * 0.5, 0.87], [k * 0.08, 1.12, k * 0.2, 1.05]);
  }
  fibres(s, b, cotes);
  for (const k of [-1, 1]) {
    // Ailes de la découpe : deux nageoires raides aux pointes.
    voile(s, [[0, 0.98, k * 0.56], [0, 0.66, k * 0.48]], [[-0.02, 1.08, k * 0.78], [-0.02, 0.8, k * 0.82], [-0.02, 0.6, k * 0.66]], 3, nageoire('#8a7a58', '#c8b488'), { feston: 0.2, lustre: 0.3 });
    // Queue fourchue au sommet.
    voile(
      s, [[-0.02, b.y1 - 0.1, 0], [-0.02, b.y1 + 0.06, k * 0.05]],
      [[-0.04, b.y1 + 0.02, k * 0.24], [-0.04, b.y1 + 0.2, k * 0.36], [-0.04, b.y1 + 0.48, k * 0.46], [-0.03, b.y1 + 0.24, k * 0.18], [-0.02, b.y1 + 0.16, 0]],
      4, nageoire('#8a7450', '#d0bc8c'), { bombe: [0.03, 0, 0], lustre: 0.3 },
    );
  }
  cristaux(s, [
    [0.1, 0.86, 0.4, 0.05], [0.12, 0.78, -0.44, 0.06], [0.09, 0.97, -0.3, 0.045], [0.1, 0.45, 0.3, 0.05],
    [0.11, 0.22, -0.16, 0.04], [0.08, 1.14, 0.1, 0.045], [0.05, 0.62, -0.53, 0.05], [0.05, 0.7, 0.52, 0.045],
  ]);
}

// --- Soutien : la bassine de trempage ----------------------------------------------

function bassine(s: Shape, b: Body): void {
  const tons = ['#8a5a30', '#a06c3a', '#7a4c28'].map(rgb);
  galbe(s, b, {
    color: '#8a5a30', segments: 16, rangs: 6, bout: 0.02, lustre: 0.3,
    teinte: (p, t, a) => {
      const k = Math.floor((a / (Math.PI * 2)) * 16 + 0.5);
      return fois(tons[((k % 3) + 3) % 3], (0.8 + 0.34 * t) * (0.92 + 0.16 * grain([p[1], k, 0])));
    },
  });
  for (const y of [0.09, 0.4]) ceinture(s, b, y, 0.065, '#3a4450', { lustre: 0.7, ecart: 0.018 });
  ceinture(s, b, b.y1 - 0.012, 0.075, '#c89858', { lustre: 0.35, ecart: 0.03 });
  // L'eau : disque à rides concentriques, juste au-dessus du fond fermé.
  const rx = b.front(b.y1) * 0.93;
  const rz = b.half(b.y1) * 0.93;
  const ks = [1, 0.75, 0.5, 0.22, 0];
  nappe(s, 16, ks.length, (i, j) => {
    const a = (i / 16) * Math.PI * 2;
    return [Math.cos(a) * rx * ks[j], b.y1 + 0.012 + (j % 2) * 0.012, Math.sin(a) * rz * ks[j]];
  }, (_p, i, j) => fois(j % 2 ? rgb('#7ac8c8') : rgb('#2f8a9a'), 0.95 + 0.1 * Math.sin(i * 1.7)), { boucle: true, lustre: 0.92, dedans: (p) => [p[0], p[1] - 1, p[2]] });
  // Morceaux qui trempent et grosses gerbes.
  for (const [x, z, r] of [[-0.14, -0.2, 0.12], [0.06, 0.2, 0.1], [-0.22, 0.16, 0.09]]) {
    membre(s, [[x - r, b.y1 - 0.01, z], [x, b.y1 + r * 0.9, z + 0.02], [x + r, b.y1, z - 0.02]], r * 1.1, r * 0.7, (p) => fois(rgb('#e2d0a4'), 0.9 + 0.2 * grain(p)), { long: 5, tour: 5, lustre: 0.5, aplati: 0.6 });
  }
  for (const [x, y, z, r] of [[0.28, 0.14, -0.36, 0.05], [0.3, 0.2, 0.34, 0.046]]) goutte(s, [x, b.y1 + y, z], r);
  for (const k of [-1, 1]) membre(s, [[0.16, b.y1, k * 0.36], [0.22, b.y1 + 0.18, k * 0.45], [0.26, b.y1 + 0.1, k * 0.58]], 0.09, 0.015, rgb('#a8e0dc'), { long: 5, tour: 4, lustre: 0.9, aplati: 0.5 });
  // Un torchon à carreaux sur le bord.
  const av = face_(forme(b, 2));
  ruban(s, av, [[0.3, 0.49], [0.35, 0.36], [0.33, 0.22]], () => 0.12, 0.028, rgb('#c84030'), { pas: 5, lustre: 0.05 });
  ruban(s, av, [[0.31, 0.45], [0.36, 0.35], [0.34, 0.23]], () => 0.025, 0.034, rgb('#e6d8b8'), { pas: 5, lustre: 0.05 });
}

/** Louche de bois qui déborde d'eau de trempage. */
function louche(s: Shape): void {
  membre(s, [[0.02, -0.06, 0], [0.07, 0.16, 0], [0.12, 0.3, 0]], 0.06, 0.055, rgb('#a87840'), { long: 4, tour: 6, lustre: 0.35 });
  colonne(s, [{ y: 0.29, x: 0.02, z: 0.02, cx: 0.13 }, { y: 0.32, x: 0.11, z: 0.11, cx: 0.14 }, { y: 0.4, x: 0.14, z: 0.14, cx: 0.15 }], 9, (p) => fois(rgb('#b8864a'), 0.8 + p[1]), { lustre: 0.35 });
  bille(s, [0.15, 0.4, 0], 0.125, 0.025, 0.125, rgb('#6ac0c8'), 0.95, 8, 3);
  goutte(s, [0.26, 0.28, 0.05], 0.03);
  goutte(s, [0.24, 0.14, -0.06], 0.024);
}

// --- Caïd : le Grand Dessalé -----------------------------------------------------

function grandDessale(s: Shape, b: Body): void {
  galbe(s, b, { color: '#e4d6b4', n: 3.5, segments: 34, rangs: 30, bout: 0, lustre: 0.3, teinte: morue(b, 2) });
  // Plis de la voile : longues nervures sous le menton et au-dessus des yeux.
  const av = face_(forme(b, 3.5));
  for (const y of [0.3, 0.52, 1.66, 1.98]) {
    const w = b.half(y) * 0.86;
    ruban(s, av, [[-w, y + 0.06], [0, y - 0.03], [w, y + 0.06]], (t) => 0.008 + 0.02 * Math.sin(Math.PI * t), 0.006, rgb('#a8884e'), { pas: 10, lustre: 0.25 });
  }
  const stries: [number, number, number, number][] = [];
  for (const k of [-1, 1]) {
    stries.push([k * 0.05, 0.12, k * 0.3, 0.26], [k * 0.34, 0.16, k * 0.66, 0.32], [k * 0.5, 0.62, k * 0.72, 0.5], [k * 0.45, 0.8, k * 0.62, 0.72], [k * 0.06, 1.78, k * 0.18, 1.9]);
  }
  fibres(s, b, stries);
  // Ralingue : le cordage qui borde la voile.
  for (const k of [-1, 1]) {
    const bord: V3[] = [[0.02, 0.02, k * 0.76], [0.03, 0.16, k * 1.01], [0.02, 0.5, k * 0.83], [0.02, 1.0, k * 0.61], [0.02, 1.5, k * 0.39], [0.01, 2.0, k * 0.21], [0, 2.44, k * 0.04]];
    corde(s, bord, 0.07, '#b89458', 26);
    for (const [y, z] of [[0.16, 1.02], [1.0, 0.62], [2.0, 0.22]]) bille(s, [0.03, y, k * z], 0.055, 0.055, 0.055, rgb('#5a6068'), 0.8, 6, 4);
    // Fanion de queue au sommet, en fourche.
    voile(
      s, [[-0.02, 2.38, 0], [-0.02, 2.5, k * 0.02]],
      [[-0.03, 2.44, k * 0.14], [-0.04, 2.62, k * 0.26], [-0.04, 2.88, k * 0.34], [-0.03, 2.64, k * 0.1], [-0.02, 2.58, 0]],
      3, nageoire('#8a7450', '#d0bc8c'), { lustre: 0.3 },
    );
  }
  // Croûte de sel : un bourrelet de gros cristaux à la base, des plaques sur les flancs.
  const sel: [number, number, number, number][] = [];
  for (let i = 0; i < 30; i++) {
    const z = -0.9 + (i / 29) * 1.8;
    sel.push([0.14 + grain([i, 0, 0]) * 0.05, 0.05 + grain([i, 1, 0]) * 0.09, z, 0.09 + grain([i, 2, 0]) * 0.06]);
  }
  for (let i = 0; i < 26; i++) {
    const k = i % 2 ? 1 : -1;
    const y = 0.25 + (i / 26) * 1.9;
    sel.push([0.15 - y * 0.02, y, k * b.half(y) * (0.74 + grain([i, 3, 0]) * 0.2), 0.045 + grain([i, 4, 0]) * 0.055]);
  }
  cristaux(s, sel);
  // Sourcils de sel en stalactites et écharpe rouge nouée à la taille.
  for (const [z, l] of [[-0.62, 0.17], [-0.52, 0.11], [0.52, 0.13], [0.62, 0.19]]) pointe(s, [0.17, 0.72, z], [0.18, 0.72 - l, z], 0.035, rgb('#c8d4d8'), rgb('#f0f4f0'), 4, 0.8);
  ruban(s, av, [[-0.82, 0.42], [-0.3, 0.33], [0.3, 0.34], [0.82, 0.45]], () => 0.13, 0.016, rgb('#b83a2a'), { pas: 16, lustre: 0.1 });
  membre(s, [[0.2, 0.42, -0.6], [0.3, 0.2, -0.68], [0.26, -0.02, -0.66]], 0.12, 0.04, rgb('#c84430'), { long: 6, tour: 5, aplati: 0.3 });
  membre(s, [[0.2, 0.42, -0.6], [0.3, 0.26, -0.5], [0.28, 0.08, -0.46]], 0.11, 0.04, rgb('#a8301e'), { long: 6, tour: 5, aplati: 0.3 });
}

const sailProfil = profilTable([
  [0, 0.1, 0.72], [0.15, 0.17, 1.0], [0.5, 0.18, 0.82], [1.0, 0.17, 0.6],
  [1.5, 0.15, 0.39], [2.0, 0.12, 0.21], [2.35, 0.08, 0.08], [2.45, 0.05, 0.04],
]);

const caid = mk({
  id: 'grand-dessale', name: 'Le Grand Dessalé', role: 'caid', family: 'morue', matter: 'viande', ingredient: 'Croûte de sel du Grand Dessalé',
  kind: 'slab', w: 2.0, h: 2.45, d: 0.36, color: '#e4d6b4', shape: sailProfil, eyesAt: 0.47, acc: [['boucle', '#e2b33c']],
  face: { x: 0.19, brow: 'colere', mouth: 'moue', iris: '#2a86a8', lid: '#b89c68' },
  limb: '#8a7450', shoe: '#3a2a20', skin: '#7a7260', flesh: '#ecdfbc', juice: '#e8e4d4', radius: 1.0, scale: 1.12, hp: 14,
  sculpt: grandDessale,
});
// Deux jambes maigres, hautes comme des mâts.
caid.legLen = 0.82;
caid.legW = 0.085;

export const MORUE = {
  sbire: mk({
    id: 'miette-morue', name: 'Miette de morue', role: 'sbire', family: 'morue', matter: 'viande',
    kind: 'ball', w: 0.56, h: 0.58, color: '#dcc89c', face: { brow: 'colere', mouth: 'cri', lid: '#b89868' },
    limb: '#8a7048', shoe: '#2a4a5a', radius: 0.36, skin: '#c8ac78', flesh: '#ecdfbc', juice: '#e8e0c8', hp: 3,
    sculpt: miette,
  }),
  rapide: mk({
    id: 'filet-sec', name: 'Filet sec', role: 'rapide', family: 'morue', matter: 'viande',
    kind: 'slab', w: 0.72, h: 0.96, d: 0.14, color: '#e4d6b4', eyesAt: 0.55,
    shape: profilTable([[0, 0.03, 0.035], [0.22, 0.065, 0.215], [0.47, 0.075, 0.36], [0.74, 0.06, 0.19], [0.96, 0.02, 0.015]]),
    face: { x: 0.082, brow: 'sournois', mouth: 'dents', lid: '#b89c68', size: 0.95, spread: 0.075 },
    limb: '#8a7a58', shoe: '#a83a2a', radius: 0.32, skin: '#7a7260', flesh: '#ecdfbc', juice: '#e8e4d4', hp: 2,
    sculpt: filet,
  }),
  tireur: mk({
    id: 'saliere-sel', name: 'Salière de gros sel', role: 'tireur', family: 'morue', matter: 'legume', ingredient: 'Gros sel',
    kind: 'drum', w: 0.5, h: 0.7, color: '#9ac4c8', eyesAt: 0.66, face: { brow: 'sournois', mouth: 'moue', lid: '#5f8a94', skinDark: '#10242c', iris: '#c86a20' },
    projectile: poignee,
    limb: '#3a5a66', shoe: '#20303a', skin: '#8ab8c0', flesh: '#eef0e6', juice: '#e8ecec', hp: 2,
    sculpt: saliere,
  }),
  costaud: mk({
    id: 'morue-entiere', name: 'Morue entière', role: 'costaud', family: 'morue', matter: 'viande',
    kind: 'slab', w: 1.25, h: 1.34, d: 0.3, color: '#e4d6b4', eyesAt: 0.55, acc: [['boucle', '#e2b33c']],
    shape: profilTable([[0, 0.07, 0.07], [0.2, 0.11, 0.2], [0.5, 0.14, 0.45], [0.82, 0.14, 0.62], [1.02, 0.12, 0.5], [1.18, 0.09, 0.24], [1.34, 0.06, 0.08]]),
    face: { x: 0.148, brow: 'colere', mouth: 'dents', lid: '#b89c68' },
    limb: '#6e6450', radius: 0.62, skin: '#7a7260', flesh: '#ecdfbc', juice: '#e8e4d4', stain: 4, hp: 7,
    sculpt: entiere,
  }),
  soutien: mk({
    id: 'bassine-trempage', name: 'Bassine de trempage', role: 'soutien', family: 'morue', matter: 'viande', ingredient: 'Morue trempée',
    kind: 'drum', w: 1.0, h: 0.56, color: '#8a5a30', eyesAt: 0.6,
    shape: profilTable([[0, 0.36, 0.42], [0.08, 0.41, 0.48], [0.56, 0.49, 0.58]]),
    face: { brow: 'blase', mouth: 'moue', lid: '#b07a44', size: 1.05, spread: 0.1 },
    offhand: louche,
    limb: '#5a3a20', shoe: '#2a6a78', radius: 0.55, skin: '#8a5a30', flesh: '#e2d0a4', juice: '#8ad0d0', hp: 4,
    sculpt: bassine,
  }),
  caid,
};
// La bassine trotte sur deux petites pattes.
MORUE.soutien.legLen = 0.22;
MORUE.soutien.legW = 0.1;
