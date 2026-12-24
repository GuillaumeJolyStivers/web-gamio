// Le harnais de découpe : bretelles, sangle de poitrine, ceinture, étuis de poitrine,
// fourreaux croisés dans le dos, étuis de ceinture et de cuisses — et chaque lame à
// sa place (la couleur du manche dit la famille).

import type { V3 } from './lowpoly';
import { type RGB, fois, melange, nappe, pastille, rgb, ruban, tube } from './hero-forme';
import type { Patron, Poids } from './noe-squelette';
import type { NoeLook } from './noe-matiere';
import { type Lame, repere, type Pose3 } from './noe-lames';
import { buste, devant, dos } from './noe-torse';

/** Demi-écart des hanches (voir noe.ts). */
const HANCHE = 0.096;

/** Le rouleau du Paquetage, en capsule (repère des hanches) : les lames le contournent. */
export const ROULEAU = { a: [-0.15, 0.06, -0.325] as V3, b: [-0.165, 0.085, -0.055] as V3, r: 0.082 };

const DORE = '#e8d9a8';

/** Où chaque couteau dort : l'os qui le porte et sa place dans ce repère. */
export interface Etui extends Pose3 {
  os: 'torso' | 'hips' | 'legL' | 'legR';
  /** Échelle une fois en main (au repos, il prend `k`, plus discret). */
  main: number;
}

export const ETUIS: Record<Lame, Etui> = {
  // Dos : les deux grands manches croisés, et l'éminceur en biais dans les reins.
  filet: { os: 'torso', o: [-0.29, 0.76, -0.33], d: [0.27, -0.71, 0.65], t: [0, 0.67, 0.74], k: 1.22, main: 1.22 },
  pain: { os: 'torso', o: [-0.53, 0.66, 0.34], d: [0.65, -0.45, -0.61], t: [0, -0.8, 0.59], k: 1.22, main: 1.18 },
  eminceur: { os: 'torso', o: [-0.19, 0.29, -0.2], d: [-0.16, -0.7, 0.7], t: [0, 0.7, 0.7], k: 0.8, main: 1.46 },
  // Poitrine.
  office: { os: 'torso', o: [0.17, 0.405, 0.135], d: [0.05, 1, 0.14], t: [0, 0, 1], k: 0.92, main: 1.75 },
  bec: { os: 'torso', o: [0.182, 0.425, 0.07], d: [0.05, 1, 0], t: [0, 0, -1], k: 1.05, main: 1.7 },
  econome: { os: 'torso', o: [0.182, 0.425, -0.068], d: [0.05, 1, 0], t: [0, 0, -1], k: 1.05, main: 1.6 },
  canneleur: { os: 'torso', o: [0.168, 0.43, -0.135], d: [0.05, 1, -0.16], t: [0, 0, -1], k: 1.05, main: 1.6 },
  // Ceinture.
  desosseur: { os: 'hips', o: [0.075, 0.075, 0.212], d: [0.02, -1, 0.2], t: [1, 0, 0], k: 0.95, main: 1.55 },
  huitres: { os: 'hips', o: [0.075, 0.08, -0.232], d: [0.05, -1, -0.2], t: [1, 0, 0], k: 1.15, main: 1.7 },
  // Cuisses.
  fusil: { os: 'legR', o: [0.04, -0.09, -0.116], d: [-0.06, -1, -0.02], t: [1, 0, 0], k: 1.12, main: 1.25 },
  ciseaux: { os: 'legL', o: [0.104, -0.14, 0.05], d: [-0.05, -1, 0.05], t: [0, 0, 1], k: 1.2, main: 1.6 },
};

function cuirDe(look: NoeLook): (p: V3) => RGB {
  const c = rgb(look.harnais);
  return (p) => fois(c, 0.88 + 0.28 * Math.min(0.5, Math.max(-0.2, p[1] - 0.2)) + 0.05 * Math.sin(p[1] * 90 + p[2] * 70));
}

/** Piqûres claires le long d'un chemin. */
function couture(s: Patron, pts: V3[], n: number): void {
  if (s.bas) return;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.floor((i / n) * (pts.length - 1))];
    const b = pts[Math.floor((i / n) * (pts.length - 1)) + 1];
    const u = (i / n) * (pts.length - 1) - Math.floor((i / n) * (pts.length - 1));
    const at = (t: number): V3 => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t + (k === 0 ? 0.0085 : 0)) as V3;
    tube(s, [at(Math.min(1, u + 0.05)), at(Math.min(1, u + 0.25))], () => [0.0035, 0.0025], 1, 3, rgb(DORE), { plat: [0, 0, 1] });
  }
}

function boucle(s: Patron, c: V3, r: number, plat: V3 = [1, 0, 0]): void {
  const n = 6;
  tube(s, Array.from({ length: n }, (_, i): V3 => {
    const a = (i / n) * Math.PI * 2 + Math.PI / 4;
    return [c[0], c[1] + Math.sin(a) * r, c[2] + Math.cos(a) * r];
  }), () => [0.0075, 0.0075], n, 4, rgb('#d9c48c'), { ferme: true, plat, lustre: 0.85 });
}

/** Étui : une poche de cuir en trapèze, posée devant le buste. */
function poche(s: Patron, look: NoeLook, z: number): void {
  const c = rgb(look.harnais);
  const ys = [0.29, 0.305, 0.36, 0.415];
  const w = [0.045, 0.06, 0.066, 0.072];
  const nu = 5;
  nappe(s, nu, ys.length, (i, j) => {
    const u = i / (nu - 1) - 0.5;
    const zz = z + u * 2 * w[j];
    const bombe = j === 0 || i === 0 || i === nu - 1 ? 0.012 : 0.052 - 0.01 * Math.abs(u);
    return devant(zz, ys[j], bombe);
  }, (_p, i, j) => fois(c, (j === 0 ? 0.68 : j === 3 ? 1.02 : 0.92) * (i === 0 || i === nu - 1 ? 0.8 : 1)), { lustre: 0.35, dedans: (p) => [-0.1, p[1], p[2]] });
  // Rabat renforcé et rivets.
  tube(s, Array.from({ length: 5 }, (_, i) => devant(z + (i / 4 - 0.5) * 2 * 0.07, 0.408, 0.05 - (i === 0 || i === 4 ? 0.032 : 0))),
    () => [0.0125, 0.008], 4, 4, fois(c, 0.62), { plat: [0, 1, 0], lustre: 0.35 });
  if (!s.bas) for (const d of [-0.038, 0.038]) pastille(s, devant, z + d, 0.408, 0.007, 0.007, 0.062, rgb('#f0e0b0'), { seg: 5, bombe: 0.004, lustre: 0.85 });
}

/** Fourreau plat le long d'une lame rangée (de `a` à `b` sur sa longueur). */
function fourreau(s: Patron, look: NoeLook, p: Pose3, a: number, b: number, large: number): void {
  const m = repere(p);
  const c = rgb(look.harnais);
  const plat = m(1, 0, 0).map((v, i) => v - m(0, 0, 0)[i]) as V3;
  tube(s, [m(0, a, 0), m(0, (a + b) / 2, 0), m(0, b, 0)], (t) => [large * (1 - 0.35 * t * t), 0.017], s.n(5, 3), s.n(8, 6),
    (q) => fois(c, 0.74 + 0.3 * Math.max(0, q[1] - 0.2)), { plat, lustre: 0.3 });
  tube(s, [m(0, a - 0.012, 0), m(0, a + 0.03, 0)], () => [large * 1.14, 0.022], 1, s.n(8, 6), fois(c, 0.55), { plat, lustre: 0.35 });
}

/** Le Paquetage : le rouleau à couteaux dans les reins, sa bandoulière en travers. */
function rouleau(s: Patron, couleur: string): void {
  const c = rgb(couleur);
  s.sur('torso');
  const face: V3[] = [dos(0.12, 0.6, 0.04), [-0.01, 0.685, 0.155], devant(0.14, 0.58, 0.045), devant(0.06, 0.42, 0.05), devant(-0.05, 0.25, 0.05), devant(-0.13, 0.13, 0.04), [0.01, 0.12, -0.2]];
  tube(s, face, () => [0.03, 0.01], s.n(20, 14), 4, fois(c, 0.8), { plat: [0, 0, 1], lustre: 0.2 });
  s.sur('hips');
  const n = s.n(10, 8);
  // Court, sur la hanche droite : le fourreau de l'éminceur passe à côté.
  tube(s, [[-0.15, 0.06, -0.31], [-0.175, 0.068, -0.19], [-0.165, 0.085, -0.06]], () => [0.076, 0.076], s.n(4, 3), n, (p) => fois(c, 0.9 + 1.2 * Math.max(-0.1, p[1] - 0.08)), { plat: [0, 1, 0], lustre: 0.15 });
  // Le bout du rouleau : la toile enroulée, puis deux sangles.
  tube(s, [[-0.149, 0.059, -0.318], [-0.148, 0.058, -0.332]], () => [0.052, 0.052], 1, n, rgb('#d9c9a2'), { plat: [0, 1, 0] });
  tube(s, [[-0.148, 0.058, -0.33], [-0.147, 0.057, -0.34]], () => [0.024, 0.024], 1, n, fois(c, 0.6), { plat: [0, 1, 0] });
  for (const [x, y, z] of [[-0.168, 0.066, -0.24], [-0.17, 0.08, -0.1]]) {
    tube(s, [[x, y, z - 0.018], [x, y + 0.001, z + 0.018]], () => [0.085, 0.085], 1, n, rgb('#c97a2b'), { plat: [0, 1, 0], lustre: 0.35 });
  }
}

/** Haut et bas du tablier (repère des hanches). */
const TABLIER_Y = [0.035, -0.045, -0.13, -0.22, -0.31];

/** Point de la face du tablier : il épouse le devant des deux cuisses et ponte entre elles. */
export function facetablier(z: number, rang: number): V3 {
  const rx = [0.098, 0.098, 0.095, 0.086, 0.076][rang];
  const a = Math.min(1, Math.max(0, Math.abs(z) - HANCHE) / 0.092);
  return [rx * Math.sqrt(1 - a * a) + (rang ? 0.036 : 0.042), TABLIER_Y[rang], z];
}

/** Influences d'un sommet : les hanches en haut, puis chaque cuisse de son côté. */
export const poidsTablier: Poids = (p) => {
  const h = p[1] > 0 ? 1 : p[1] > -0.07 ? 0.35 : 0;
  const g = Math.min(1, Math.max(0, 0.5 + p[2] / 0.09));
  return [['hips', h], ['robeL', (1 - h) * g], ['robeR', (1 - h) * (1 - g)]];
};

/** Le tablier ciré du poissonnier : court, d'un seul tenant devant, noué à la taille. */
function tablier(s: Patron, couleur: string): void {
  const c = rgb(couleur);
  s.sur('hips');
  s.poids = poidsTablier;
  const nu = s.n(17, 11);
  // Un peu évasé vers le bas.
  const demi = [0.155, 0.17, 0.178, 0.18, 0.182];
  nappe(s, nu, TABLIER_Y.length, (i, j) => facetablier((i / (nu - 1) - 0.5) * 2 * demi[j], j),
    (_p, i, j) => fois(c, (j === TABLIER_Y.length - 1 ? 0.72 : 0.92 + 0.14 * Math.cos((i / (nu - 1) - 0.5) * 7)) * (i === 0 || i === nu - 1 ? 0.75 : 1)),
    { double: true, lustre: 0.75, dedans: (p) => [-0.1, p[1], p[2]] });
  s.sur('torso');
  const tour = s.n(18, 12);
  tube(s, Array.from({ length: tour }, (_, i) => buste((i / tour) * Math.PI * 2, 0.04, 0.03)), () => [0.04, 0.012], tour, 4, fois(c, 0.82), { ferme: true, plat: [0, 1, 0], lustre: 0.6 });
}

export function harnais(s: Patron, look: NoeLook): void {
  const c = rgb(look.harnais);
  const cuir = cuirDe(look);
  s.sur('torso');

  // --- Dans le dos : les deux grands couteaux croisés ------------------------------
  fourreau(s, look, ETUIS.filet, 0.26, 0.59, 0.043);
  fourreau(s, look, ETUIS.pain, 0.25, 0.57, 0.056);
  fourreau(s, look, { ...ETUIS.eminceur, k: 1 }, 0.14, 0.4, 0.04);
  // Les pattes de cuir qui tiennent les fourreaux écartés du dos.
  for (const p of [ETUIS.filet, ETUIS.pain]) {
    const q = repere(p)(0, 0.3, 0);
    tube(s, [dos(q[2] * 0.5, 0.45, 0.014), q], () => [0.03, 0.012], 1, 4, fois(c, 0.7), { plat: [0, 0, 1], lustre: 0.3 });
  }

  // --- Bretelles : de la ceinture, par-dessus l'épaule, jusqu'au dos ----------------
  for (const k of [-1, 1]) {
    const face: V3[] = [devant(k * 0.082, 0.08, 0.03), devant(k * 0.084, 0.2, 0.026), devant(k * 0.094, 0.33, 0.026), devant(k * 0.11, 0.46, 0.024), devant(k * 0.122, 0.56, 0.022), devant(k * 0.122, 0.625, 0.02)];
    const chemin: V3[] = [...face, [-0.008, 0.668, k * 0.135], dos(k * 0.112, 0.61, 0.022), dos(k * 0.07, 0.48, 0.022), dos(-k * 0.03, 0.3, 0.022), dos(-k * 0.09, 0.14, 0.024)];
    if (look.cordage) {
      // Deux torons qui s'enroulent : clair et foncé, en alternance.
      const toron = (p: V3) => rgb(Math.sin((p[1] + p[2] * 0.6) * 150) > 0 ? '#e8d6a8' : '#8d7444');
      tube(s, chemin, () => [0.024, 0.02], s.n(27, 20), 4, toron, { plat: [0, 0, 1], lustre: 0.15 });
    } else {
      tube(s, chemin, () => [0.028, 0.0095], s.n(18, 12), 4, cuir, { plat: [0, 0, 1], lustre: 0.35 });
      couture(s, face, 3);
    }
    boucle(s, devant(k * 0.119, 0.53, 0.034), 0.022);
  }
  // Sangle de poitrine.
  const sangle = Array.from({ length: 16 }, (_, i) => buste((i / 16) * Math.PI * 2, 0.3, 0.022));
  tube(s, sangle, () => [0.026, 0.0095], s.n(17, 14), 4, fois(c, 0.86), { ferme: true, plat: [0, 1, 0], lustre: 0.35 });
  boucle(s, devant(0, 0.3, 0.036), 0.026);

  // --- Poitrine : à gauche l'office et le bec d'oiseau, à droite l'économe et le canneleur ---
  s.sur('torso');
  poche(s, look, 0.103);
  poche(s, look, -0.103);

  // --- Ceinture -------------------------------------------------------------------
  s.sur('torso');
  const tour = s.n(18, 12);
  tube(s, Array.from({ length: tour }, (_, i) => buste((i / tour) * Math.PI * 2, 0.085, 0.022)), () => [0.04, 0.012], tour, 4, fois(c, 0.94), { ferme: true, plat: [0, 1, 0], lustre: 0.4 });
  pastille(s, devant, 0, 0.085, 0.044, 0.042, 0.038, rgb('#d9c48c'), { seg: s.n(10, 7), bombe: 0.012, lustre: 0.85 });
  pastille(s, devant, 0, 0.085, 0.022, 0.021, 0.052, rgb('#8a6a3a'), { seg: 6, bombe: 0.004, lustre: 0.8 });
  // Étuis de ceinture : désosseur à gauche, couteau à huîtres à droite.
  s.sur('hips');
  for (const type of ['desosseur', 'huitres'] as const) {
    const pose = ETUIS[type];
    if (type === 'desosseur') fourreau(s, look, pose, 0.12, 0.29, 0.034);
    else {
      const m = repere(pose);
      tube(s, [m(0, -0.012, 0), m(0, 0.026, 0)], () => [0.04, 0.03], 1, s.n(8, 6), fois(c, 0.7), { plat: [1, 0, 0], lustre: 0.35 });
    }
  }

  // --- Cuisses : fusil à droite, ciseaux à gauche -----------------------------------
  for (const k of [-1, 1] as const) {
    s.sur(k < 0 ? 'legR' : 'legL');
    const n = s.n(9, 7);
    for (const y of [-0.175]) {
      tube(s, Array.from({ length: n }, (_, i): V3 => {
        const a = (i / n) * Math.PI * 2;
        const r = 0.09;
        return [0.006 + Math.cos(a) * r, y + Math.cos(a) * 0.008, Math.sin(a) * (r - 0.006)];
      }), () => [0.019, 0.008], n, 4, fois(c, 0.9), { ferme: true, plat: [0, 1, 0], lustre: 0.35 });
    }
    // Montant qui remonte à la ceinture.
    tube(s, [[0.02, -0.15, k * 0.092], [0.028, -0.06, k * 0.078], [0.03, 0.03, k * 0.058]], () => [0.017, 0.007], 3, 4, fois(c, 0.8), { plat: [1, 0, 0], lustre: 0.35 });
    if (k < 0) {
      tube(s, [[0.02, -0.14, -0.106], [0.012, -0.265, -0.102]], () => [0.028, 0.015], 1, s.n(8, 6), fois(c, 0.62), { plat: [1, 0, 0], lustre: 0.35 });
    } else {
      tube(s, [[0.096, -0.225, 0.056], [0.078, -0.32, 0.056]], (t) => [0.03 - 0.014 * t, 0.015], 2, s.n(8, 6), melange(c, [0, 0, 0], 0.35), { plat: [0, 0, 1], lustre: 0.35 });
    }
  }
  if (look.rouleau) rouleau(s, look.rouleau);
  if (look.tablier) tablier(s, look.tablier);
  s.sur('torso');
  ruban(s, devant, [[-0.11, 0.094], [0, 0.103], [0.11, 0.094]], () => 0.006, 0.037, rgb(DORE), { pas: s.n(8, 5) });
}
