// Les couteaux de Noé, ses deux outils et la façon de les poser. Chaque lame est
// sculptée dans son repère : la prise à l'origine, la pointe vers +Y, le tranchant
// vers +X, le plat selon Z. `Pose3` la place ensuite où l'on veut (main, étui, dos).

import type { V3 } from './lowpoly';
import { type RGB, fois, nappe, rgb, table, tube } from './hero-forme';
import type { Patron } from './noe-squelette';
import { MANCHES, type NoeLook } from './noe-matiere';

/** Finitions du Vestiaire, pour le couteau en cours de sculpture. */
let finition = { nacre: false, damas: false };

export type Lame =
  | 'eminceur' | 'office' | 'bec' | 'econome' | 'canneleur' | 'filet' | 'pain' | 'desosseur' | 'huitres' | 'fusil' | 'ciseaux';

export interface Pose3 {
  /** Centre de la prise. */
  o: V3;
  /** Vers la pointe. */
  d: V3;
  /** Côté du tranchant. */
  t: V3;
  /** Échelle. */
  k?: number;
  /** Longueur ajoutée au bas du manche (les deux grands, dans le dos). */
  rab?: number;
}

const unite = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Passage du repère de la lame à celui de l'os. */
export function repere(p: Pose3): (x: number, y: number, z: number) => V3 {
  const d = unite(p.d);
  const s = p.t[0] * d[0] + p.t[1] * d[1] + p.t[2] * d[2];
  const t = unite([p.t[0] - d[0] * s, p.t[1] - d[1] * s, p.t[2] - d[2] * s]);
  const n: V3 = [t[1] * d[2] - t[2] * d[1], t[2] * d[0] - t[0] * d[2], t[0] * d[1] - t[1] * d[0]];
  const k = p.k ?? 1;
  return (x, y, z) => [0, 1, 2].map((i) => p.o[i] + (t[i] * x + d[i] * y + n[i] * z) * k) as V3;
}

const METAL = 0.85;
const ACIER = rgb('#cdd6df');

/** [y, tranchant (x), dos (x), demi-épaisseur] du talon à la pointe. */
function fer(s: Patron, m: ReturnType<typeof repere>, stations: number[][], teinte = ACIER): void {
  // Sur les trois grandes lames seulement : ailleurs, les veines ne se voient pas.
  if (finition.damas && stations[stations.length - 1][0] > 0.4) {
    // Des stations en plus pour que les veines du damas aient de quoi onduler.
    stations = stations.flatMap((st, i) => (i ? [1, 2].map((k) => st.map((v, j) => stations[i - 1][j] + (v - stations[i - 1][j]) * (k / 2))) : [st]));
  }
  const centres = stations.map(([y, a, b]) => m((a + b) / 2, y, 0));
  nappe(
    s, 4, stations.length,
    (i, j) => {
      const [y, a, b, e] = stations[j];
      return i === 0 ? m(a, y, 0) : i === 2 ? m(b, y, 0) : m(a + (b - a) * 0.6, y, i === 1 ? e : -e);
    },
    // Le fil est plus clair que le dos : la lame accroche la lumière.
    (_p, i, j) => fois(teinte, (i === 0 ? 1.18 : i === 2 ? 0.66 : 0.95) * (finition.damas && i !== 0 && (j + (i === 2 ? 1 : 0)) % 2 ? 0.55 : 1)),
    {
      boucle: true, lustre: METAL,
      dedans: (p) => {
        let best = centres[0];
        let mn = Infinity;
        for (const c of centres) {
          const q = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2;
          if (q < mn) { mn = q; best = c; }
        }
        return best;
      },
    },
  );
}

function manche(s: Patron, m: ReturnType<typeof repere>, hex: string, long: number, gros: number, k: number, rivets = true, rab = 0): void {
  const nacre = finition.nacre && hex !== MANCHES.outil;
  const c = rgb(nacre ? '#f2eee8' : hex);
  const h = long / 2;
  tube(s, [m(-0.004, -h - rab, 0), m(0, -h * 0.4 - rab * 0.6, 0), m(0, h * 0.3, 0), m(0, h, 0)], (t) => {
    const [r] = table([[0, 1.16], [0.14, 1.04], [0.5, 0.9], [0.82, 1.02], [1, 0.96]], t);
    return [gros * r * k, gros * r * 0.72 * k];
  }, 3, s.n(7, 5), (p, _i, j) => (nacre
    ? rgb(['#f6f1ea', '#e9d6e6', '#d3e6ea'][(j + (p[0] > 0 ? 1 : 0)) % 3])
    : fois(c, 0.92 + 0.1 * ((j + (p[0] > 0 ? 1 : 0)) % 2))), { plat: sousVecteur(m, [1, 0, 0]), lustre: 0.45 });
  // Virole d'acier.
  tube(s, [m(0, h - 0.002, 0), m(0, h + 0.022, 0)], () => [gros * 1.12 * k, gros * 0.66 * k], 1, s.n(7, 5), nacre ? rgb(hex) : ACIER, { plat: sousVecteur(m, [1, 0, 0]), lustre: METAL });
  if (rivets && !s.bas && k > 1.05) {
    for (const y of [-h * 0.45, h * 0.4]) {
      tube(s, [m(0, y, -gros * 0.8), m(0, y, gros * 0.8)], () => [0.0065 * k, 0.0065 * k], 1, 3, [0.95, 0.93, 0.88], { plat: sousVecteur(m, [0, 1, 0]), lustre: 0.8 });
    }
  }
}

const sousVecteur = (m: ReturnType<typeof repere>, v: V3): V3 => {
  const a = m(0, 0, 0);
  const b = m(...v);
  return [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
};

/** Longueur utile (de la prise à la pointe), pour les effets et les contrôles. */
export const PORTEE: Record<Lame, number> = {
  eminceur: 0.5, office: 0.25, bec: 0.19, econome: 0.19, canneleur: 0.18, filet: 0.54, pain: 0.52, desosseur: 0.3, huitres: 0.15, fusil: 0.42, ciseaux: 0.24,
};

export function couteau(s: Patron, type: Lame, p: Pose3, look?: NoeLook): void {
  finition = { nacre: !!look?.nacre, damas: !!look?.damas };
  const m = repere(p);
  const k = p.k ?? 1;
  const plat = sousVecteur(m, [1, 0, 0]);
  if (type === 'eminceur') {
    manche(s, m, MANCHES.eminceur, 0.15, 0.029, k);
    fer(s, m, [[0.092, 0.05, -0.022, 0.008], [0.16, 0.066, -0.024, 0.009], [0.27, 0.062, -0.025, 0.008], [0.37, 0.045, -0.024, 0.007], [0.45, 0.018, -0.019, 0.005], [0.505, -0.008, -0.01, 0.0005]]);
  } else if (type === 'office') {
    manche(s, m, MANCHES.petit, 0.14, 0.027, k);
    fer(s, m, [[0.088, 0.03, -0.017, 0.007], [0.15, 0.033, -0.018, 0.007], [0.215, 0.022, -0.016, 0.005], [0.26, -0.008, -0.01, 0.0005]]);
  } else if (type === 'bec') {
    manche(s, m, MANCHES.petit, 0.11, 0.022, k, false);
    // Lame en crochet, comme un bec : elle part en arrière puis replonge.
    fer(s, m, [[0.075, 0.012, -0.014, 0.006], [0.115, -0.004, -0.031, 0.006], [0.155, 0.0, -0.033, 0.005], [0.18, 0.018, -0.012, 0.004], [0.172, 0.04, 0.038, 0.0005]]);
  } else if (type === 'econome') {
    manche(s, m, MANCHES.petit, 0.11, 0.022, k, false);
    // Deux branches, une fente et la traverse : l'économe.
    for (const x of [-0.02, 0.02]) tube(s, [m(x * 0.4, 0.075, 0), m(x, 0.105, 0), m(x, 0.175, 0), m(x * 0.6, 0.188, 0)], () => [0.008 * k, 0.006 * k], 4, 4, ACIER, { plat, lustre: METAL });
    tube(s, [m(-0.016, 0.187, 0), m(0.016, 0.187, 0)], () => [0.008 * k, 0.006 * k], 1, 4, ACIER, { plat: sousVecteur(m, [0, 1, 0]), lustre: METAL });
    tube(s, [m(0.012, 0.11, 0), m(-0.008, 0.165, 0)], () => [0.005 * k, 0.003 * k], 1, 4, fois(ACIER, 0.7), { plat, lustre: METAL });
  } else if (type === 'canneleur') {
    manche(s, m, MANCHES.petit, 0.11, 0.022, k, false);
    // Une tige et une tête ronde percée, avec sa petite dent.
    tube(s, [m(0, 0.072, 0), m(0, 0.125, 0)], () => [0.008 * k, 0.006 * k], 1, 4, ACIER, { plat, lustre: METAL });
    const n = s.n(8, 6);
    tube(s, Array.from({ length: n }, (_, i): V3 => {
      const a = (i / n) * Math.PI * 2;
      return m(Math.sin(a) * 0.024, 0.148 + Math.cos(a) * 0.024, 0);
    }), () => [0.009 * k, 0.006 * k], n, 4, ACIER, { ferme: true, plat: sousVecteur(m, [0, 0, 1]), lustre: METAL });
    tube(s, [m(0.02, 0.16, 0), m(0.04, 0.178, 0)], (t) => [(0.008 - 0.006 * t) * k, 0.005 * k], 1, 4, ACIER, { plat, lustre: METAL });
  } else if (type === 'filet') {
    manche(s, m, MANCHES.filet, 0.16, 0.031, k, true, p.rab);
    // Étroit et souple : la lame se cambre.
    fer(s, m, [[0.098, 0.026, -0.018, 0.006], [0.19, 0.02, -0.02, 0.006], [0.3, 0.012, -0.026, 0.005], [0.4, 0.008, -0.026, 0.004], [0.48, 0.008, -0.016, 0.003], [0.54, 0.012, 0.008, 0.0005]]);
  } else if (type === 'pain') {
    manche(s, m, MANCHES.pain, 0.16, 0.032, k, true, p.rab);
    const st: number[][] = [];
    const n = s.n(11, 8);
    for (let i = 0; i <= n; i++) {
      const y = 0.098 + (i / n) * 0.4;
      st.push([y, i % 2 ? 0.052 : 0.028, -0.026, 0.006]);
    }
    st.push([0.515, 0.018, -0.018, 0.003], [0.522, 0, -0.004, 0.0005]);
    fer(s, m, st);
  } else if (type === 'desosseur') {
    manche(s, m, MANCHES.desosseur, 0.13, 0.026, k);
    fer(s, m, [[0.085, 0.022, -0.016, 0.007], [0.13, 0.008, -0.014, 0.006], [0.2, 0.008, -0.016, 0.005], [0.26, 0.016, -0.014, 0.004], [0.305, -0.016, -0.02, 0.0005]]);
  } else if (type === 'huitres') {
    manche(s, m, MANCHES.desosseur, 0.1, 0.028, k, false);
    tube(s, [m(0, 0.062, 0), m(0, 0.08, 0)], () => [0.038 * k, 0.026 * k], 1, s.n(8, 6), ACIER, { plat, lustre: METAL });
    fer(s, m, [[0.078, 0.022, -0.022, 0.011], [0.115, 0.02, -0.02, 0.009], [0.148, 0.002, -0.004, 0.001]]);
  } else if (type === 'fusil') {
    manche(s, m, MANCHES.outil, 0.13, 0.028, k, false);
    tube(s, [m(0, 0.075, 0), m(0, 0.42, 0)], (t) => [(0.0125 - 0.005 * t) * k, (0.0125 - 0.005 * t) * k], s.n(2, 2), s.n(6, 4), fois(ACIER, 0.82), { plat, lustre: METAL });
    if (!s.bas) {
      const n = 6;
      tube(s, Array.from({ length: n }, (_, i): V3 => m(Math.cos((i / n) * 6.283) * 0.018, -0.085 + Math.sin((i / n) * 6.283) * 0.018, 0)),
        () => [0.0055 * k, 0.0055 * k], n, 3, fois(ACIER, 0.8), { ferme: true, plat: sousVecteur(m, [0, 0, 1]), lustre: METAL });
    }
  } else {
    // Ciseaux à volaille : deux anneaux, deux lames croisées et leur vis.
    for (const c of [-1, 1]) {
      const n = 6;
      tube(s, Array.from({ length: n }, (_, i): V3 => {
        const a = (i / n) * Math.PI * 2;
        return m(c * 0.036 + Math.sin(a) * 0.026, -0.035 + Math.cos(a) * 0.034, c * 0.004);
      }), () => [0.01 * k, 0.008 * k], n, 4, rgb(MANCHES.outil), { ferme: true, plat: sousVecteur(m, [0, 0, 1]), lustre: 0.5 });
      tube(s, [m(c * 0.028, -0.003, c * 0.004), m(0, 0.07, c * 0.006), m(-c * 0.022, 0.15, c * 0.006), m(-c * 0.024, 0.215, c * 0.004)],
        (t) => [(0.014 - 0.012 * t * t) * k, 0.005 * k], s.n(4, 3), 4, ACIER, { plat, lustre: METAL });
    }
    tube(s, [m(0, 0.07, -0.016), m(0, 0.07, 0.016)], () => [0.01 * k, 0.01 * k], 1, 5, rgb('#6b6f78') as RGB, { plat: sousVecteur(m, [0, 1, 0]), lustre: 0.8 });
  }
}
