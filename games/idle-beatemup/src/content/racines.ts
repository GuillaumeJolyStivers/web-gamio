// Famille 1 du poste légumes : les Racines, « Les Enracinés ».
// La famille vitrine : silhouettes sculptées avec les outils de l'atelier (voir
// kit.ts). Repère du corps : origine aux hanches, avant = +X, côté caméra = -Z.

import type { Shape, V3 } from '../render/lowpoly';
import { seg } from '../render/matiere';
import type { EnemyDef } from './types';
import { type Body, type Spec, mk, mounts, necklace } from './kit';
import { type RGB, bruit, ceinture, feuille, fois, galbe, globe, lisse, melange, nappe, profilTable, rgb, tige } from './forme-corps';

const GREEN = '#3f7d28';
const GREEN_TOP = '#8cc63f';
const GOLD = '#e2b33c';

/** Ajuste une fiche `mk` au gabarit propre du personnage (membres, combat). */
function racine(sp: Spec, o: Partial<EnemyDef> & { epaule: number }): EnemyDef {
  const { epaule, ...rest } = o;
  const d = mk(sp);
  return { ...d, ...rest, ...mounts(d.hull!, epaule, rest.armW ?? d.armW) };
}

/** Touffe de fanes : tige puis feuille découpée, par brin [base, coude, pointe, largeur]. */
function fanes(s: Shape, brins: [V3, V3, V3, number][], tigeR: number, tigeC = '#5f9a34', c = GREEN, top = GREEN_TOP): void {
  for (const [a, m, b, l] of brins) {
    const mi: V3 = [(a[0] + m[0]) / 2, (a[1] + m[1]) / 2, (a[2] + m[2]) / 2];
    tige(s, [a, mi, m], tigeR, tigeR * 0.6, tigeC, c, { long: 2, tour: 4 });
    const dz = b[0] - a[0];
    const dx = b[2] - a[2];
    const n = Math.hypot(dz, dx) || 1;
    // Largeur perpendiculaire au plan de la tige, tournée pour rester visible.
    feuille(s, [mi, m, b], l, c, top, { plat: [(-dx / n) * 0.8 + 0.2, 0.25, (dz / n) * 0.8 + 0.35], frise: 0.34 });
  }
}

/** Radicelles : petits poils qui pendent de la peau. */
function radicelles(s: Shape, b: Body, pts: [number, number, number, number][], color: string, r = 0.012): void {
  for (const [y, a, l, d] of pts) {
    const p: V3 = [Math.cos(a) * b.front(y) * 0.95, y, Math.sin(a) * b.half(y) * 0.95];
    const q: V3 = [p[0] + Math.cos(a) * l * 0.7, p[1] - l * d, p[2] + Math.sin(a) * l * 0.7];
    tige(s, [p, [(p[0] + q[0]) / 2 + Math.cos(a) * l * 0.2, (p[1] + q[1]) / 2 + l * 0.12, (p[2] + q[2]) / 2 + Math.sin(a) * l * 0.2], q], r, 0.002, color, color, { tour: 3, long: 3 });
  }
}

// --- Carotte : le petit dur à la crête de fanes ---------------------------------

const carotteForme = profilTable([
  [-0.14, 0.012, 0.012], [-0.05, 0.062, 0.062], [0.12, 0.11, 0.11], [0.32, 0.15, 0.16], [0.52, 0.2, 0.215],
  [0.68, 0.235, 0.265], [0.8, 0.24, 0.275], [0.9, 0.2, 0.23], [0.95, 0.09, 0.1],
]);

export const CAROTTE: EnemyDef = racine(
  {
    id: 'carotte', name: 'Carotte', role: 'sbire', family: 'racines', matter: 'legume',
    kind: 'cone', w: 0.52, h: 1.09, color: '#d8560e', top: '#ff9526', shape: carotteForme,
    eyesAt: 0.745,
    face: { size: 1.16, spread: 0.092, mouth: 'dents', iris: '#5a8a2a', lid: '#f07c1c', skinDark: '#3a1604' },
    sculpt: (s, b) => {
      galbe(s, b, {
        color: '#e4640e', top: '#ff9e2c', lustre: 0.38, segments: 14, rangs: 10, bout: 0.05,
        // Pointe recourbée vers l'arrière, buste penché en avant.
        cambre: (y) => -0.1 * lisse(0.2, -0.14, y) + 0.015 * lisse(0.4, 0.9, y),
        peinture: { anneaux: [0.13, 0.25, 0.36, 0.47, 0.93], grain: 0.06, ombre: 0.1 },
      });
      radicelles(s, b, [[0.2, -2.4, 0.1, 0.5], [0.34, 2.8, 0.08, 0.6], [-0.06, 3.14, 0.08, 1]], '#e89a50');
    },
    extra: (s, b) => {
      // Bandeau noir noué derrière, pans au vent.
      const y = 0.875;
      ceinture(s, b, y, 0.065, '#23232a', { ecart: 0.014, penche: 0.012 });
      const x = -b.front(y) - 0.02;
      globe(s, [x, y, 0], [0.08, 0.07, 0.1], { color: '#23232a', lustre: 0.1 });
      for (const z of [-1, 1]) {
        feuille(s, [[x, y, z * 0.02], [x - 0.14, y + 0.01 * z, z * 0.09], [x - 0.27, y - 0.09 - 0.03 * z, z * 0.12]], 0.085, '#23232a', '#3a3a46', { plat: [0, 1, 0.3 * z], frise: 0, lustre: 0.1 });
      }
      // Crête de fanes rejetée en arrière, comme une coiffure de voyou.
      fanes(s, [
        [[0.03, 0.93, 0], [0.04, 1.14, 0], [-0.2, 1.36, 0], 0.17],
        [[-0.03, 0.93, -0.07], [-0.12, 1.1, -0.15], [-0.42, 1.19, -0.22], 0.16],
        [[-0.03, 0.93, 0.07], [-0.1, 1.12, 0.14], [-0.38, 1.27, 0.2], 0.15],
        [[0.07, 0.93, -0.03], [0.14, 1.1, -0.07], [0.12, 1.29, -0.14], 0.12],
      ], 0.028);
    },
    limb: '#4c7d24', shoe: '#2c2c34', skin: '#e86a14', flesh: '#ffa84a', juice: '#f39a35', leaf: GREEN, hp: 3,
  },
  { legLen: 0.32, legW: 0.07, armLen: 0.31, armW: 0.062, fist: 0.125, epaule: 0.54, sliceD: 0.34, radius: 0.3, speed: 1.6, reach: 1.15, cooldown: 1.6, hipSpread: 0.1 },
);

// --- Radis : la boule de nerfs à casquette ---------------------------------------

const radisForme = profilTable([
  [-0.05, 0.02, 0.02], [0.03, 0.14, 0.14], [0.13, 0.25, 0.26], [0.27, 0.31, 0.33], [0.41, 0.29, 0.31], [0.52, 0.21, 0.23], [0.6, 0.04, 0.04],
]);

export const RADIS: EnemyDef = racine(
  {
    id: 'radis', name: 'Radis', role: 'rapide', family: 'racines', matter: 'legume',
    kind: 'ball', w: 0.64, h: 0.65, color: '#c8143a', shape: radisForme,
    eyesAt: 0.63,
    face: { size: 1.08, spread: 0.1, iris: '#3f8f46', lid: '#d81e40', skinDark: '#3c0410', y: 0.34 },
    sculpt: (s, b) => {
      const blanc = rgb('#f2e6dc');
      const rose = rgb('#f2708a');
      const rouge = rgb('#c8143a');
      const vif = rgb('#ee3a48');
      galbe(s, b, {
        color: '#c8143a', lustre: 0.55, segments: 18, rangs: 12, bout: 0,
        // Ventre blanc qui remonte en flammes, rouge profond puis vif vers le sommet.
        teinte: (p, t, a) => {
          const flamme = t + 0.05 * Math.sin(a * 9) + 0.03 * bruit(p, 12);
          let c: RGB = melange(rouge, vif, lisse(0.55, 0.92, t));
          c = melange(rose, c, lisse(0.27, 0.45, flamme));
          c = melange(blanc, c, lisse(0.17, 0.3, flamme));
          return fois(c, (0.8 + 0.2 * lisse(0, 0.35, t)) * (1 + bruit(p, 16) * 0.05));
        },
      });
      // Longue racine en queue de rat, qui fouette derrière lui.
      tige(s, [[0, -0.02, 0], [-0.06, -0.14, 0], [-0.22, -0.17, 0.02], [-0.36, -0.06, 0.05], [-0.42, 0.06, 0.04]], 0.045, 0.004, '#f2e6dc', '#f4c8c8', { long: 12 });
      radicelles(s, b, [[0.07, 2.4, 0.09, 0.6], [0.07, -2.2, 0.08, 0.7], [0.04, 0.5, 0.06, 0.9]], '#efdcd0', 0.009);
    },
    extra: (s) => {
      // Deux grandes fanes plaquées par la vitesse.
      fanes(s, [
        [[-0.08, 0.56, -0.08], [-0.24, 0.78, -0.2], [-0.56, 0.82, -0.3], 0.21],
        [[-0.08, 0.56, 0.08], [-0.2, 0.84, 0.16], [-0.44, 1.0, 0.24], 0.2],
        [[-0.14, 0.52, 0], [-0.34, 0.6, 0.02], [-0.54, 0.54, 0.04], 0.12],
      ], 0.024, '#b0304a', '#3a7a2c', '#86bc3c');
      // Casquette à l'envers : calotte cousue et visière vers l'arrière.
      const n = seg(16, 9);
      const rows: [number, number][] = [[0.5, 0.245], [0.545, 0.24], [0.61, 0.19], [0.65, 0.11], [0.665, 0]];
      const bleu = rgb('#27458f');
      nappe(s, n, rows.length, (i, j) => {
        const a = (i / n) * Math.PI * 2;
        return [Math.cos(a) * rows[j][1] - 0.01, rows[j][0] + Math.cos(a) * 0.025, Math.sin(a) * rows[j][1] * 1.03];
      }, (_p, i, j) => fois(bleu, (j === 0 ? 0.7 : 0.95 + 0.09 * j) * (i % 4 === 0 ? 0.82 : 1)), { boucle: true, lustre: 0.2, dedans: () => [0, 0.45, 0] });
      nappe(s, 7, 3, (i, j) => {
        const a = (i / 6) * 2 - 1;
        const k = 0.23 + (j / 2) * 0.16 * Math.cos(a * 1.2);
        return [-Math.cos(a * 0.9) * k, 0.492 - (j / 2) * 0.035, Math.sin(a * 0.9) * k];
      }, fois(bleu, 0.68), { double: true, lustre: 0.15, dedans: (p) => [p[0], p[1] - 1, p[2]] });
      globe(s, [-0.01, 0.69, 0], [0.055, 0.035, 0.055], { color: '#f0e8d8' });
    },
    limb: '#4f8230', shoe: '#e4ded0', skin: '#d02840', flesh: '#f4f1ee', juice: '#f2c3cc', leaf: GREEN, hp: 2,
  },
  { legLen: 0.27, legW: 0.06, armLen: 0.23, armW: 0.05, fist: 0.105, epaule: 0.26, sliceD: 0.42, radius: 0.3, speed: 3.2, reach: 1.0, cooldown: 1.1, hipSpread: 0.11 },
);

// --- Panais : le tireur à l'économe ----------------------------------------------

const panaisForme = profilTable([
  [-0.18, 0.01, 0.01], [-0.05, 0.05, 0.05], [0.18, 0.09, 0.095], [0.42, 0.125, 0.135], [0.62, 0.17, 0.19],
  [0.8, 0.21, 0.245], [0.94, 0.2, 0.235], [1.02, 0.11, 0.13], [1.05, 0.04, 0.05],
]);

const cambrePanais = (y: number) => 0.09 * lisse(0.25, -0.18, y) - 0.02 * Math.sin(Math.max(0, y) * 3);

/** Ruban de pelure qui s'enroule autour du corps de `y0` à `y1`. */
function pelure(s: Shape, b: Body, y0: number, y1: number, a0: number, tours: number, large: number): void {
  const pts: V3[] = [];
  const n = Math.round(tours * 9) + 1;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const y = y0 + (y1 - y0) * u;
    const a = a0 + u * tours * Math.PI * 2;
    pts.push([cambrePanais(y) + Math.cos(a) * (b.front(y) + 0.02), y, Math.sin(a) * (b.half(y) + 0.02)]);
  }
  feuille(s, pts, large, '#f0dc9c', '#fff4cc', { plat: [0, 1, 0], frise: 0.1, lustre: 0.35 });
}

export const PANAIS: EnemyDef = racine(
  {
    id: 'panais', name: 'Panais', role: 'tireur', family: 'racines', matter: 'legume',
    kind: 'cone', w: 0.48, h: 1.23, color: '#c9b47c', top: '#f4e8c0', shape: panaisForme,
    eyesAt: 0.735,
    face: { size: 1.12, spread: 0.09, mouth: 'rictus', toothpick: true, iris: '#3a6c9a', lid: '#e8dab0', skinDark: '#4a3414' },
    sculpt: (s, b) => {
      galbe(s, b, {
        color: '#d6c088', top: '#f8ecc6', lustre: 0.22, segments: 15, rangs: 11, bout: 0.05,
        cambre: cambrePanais,
        // Peau ridée et piquetée de terre.
        peinture: { anneaux: [0.1, 0.19, 0.28, 0.4, 0.5, 0.92], grain: 0.08, taches: ['#a08048', 21], ombre: 0.12 },
      });
      radicelles(s, b, [[-0.02, 2.5, 0.13, 0.6], [0.14, -2.2, 0.11, 0.5], [0.28, 0.9, 0.07, 0.8], [0.38, 3.0, 0.12, 0.4]], '#cdb880');
      tige(s, [[0.09, -0.17, 0], [0.13, -0.22, 0], [0.2, -0.2, 0.01]], 0.012, 0.002, '#bda36a');
    },
    extra: (s, b) => {
      pelure(s, b, 0.02, 0.32, 3.6, 1.6, 0.085);
      // Ceinturon de cuir, boucle et économe à la hanche.
      const y = 0.4;
      ceinture(s, b, y, 0.065, '#5a3320', { ecart: 0.022, lustre: 0.45 });
      globe(s, [b.front(y) + 0.03, y, 0], [0.04, 0.085, 0.1], { color: GOLD, lustre: 0.85 });
      const z = -b.half(y) - 0.05;
      tige(s, [[0, y + 0.1, z], [0.01, y - 0.05, z - 0.02]], 0.028, 0.03, '#8a2a24', '#c0453a', { lustre: 0.55 });
      for (const k of [-1, 1]) tige(s, [[0.01, y - 0.05, z - 0.02], [0.02 + k * 0.035, y - 0.13, z - 0.03], [0.025, y - 0.19, z - 0.03]], 0.012, 0.01, '#c8d0da', '#eef2f6', { lustre: 0.85 });
      // Bonnet de laine enfoncé, pointe qui retombe, revers côtelé.
      const gris = rgb('#59606c');
      const n = seg(20, 10);
      const rows: [number, number, number][] = [[0.945, 0.232, 0], [1.02, 0.195, -0.005], [1.1, 0.145, -0.03], [1.17, 0.095, -0.09], [1.2, 0.055, -0.18], [1.17, 0.03, -0.25], [1.15, 0, -0.27]];
      nappe(s, n, rows.length, (i, j) => {
        const a = (i / n) * Math.PI * 2;
        return [rows[j][2] + Math.cos(a) * rows[j][1], rows[j][0] + Math.cos(a) * 0.025, Math.sin(a) * rows[j][1] * 1.1];
      }, (_p, i, j) => fois(gris, (0.86 + 0.06 * j) * (i % 2 ? 1.12 : 0.92)), { boucle: true, lustre: 0, dedans: (p) => [-0.04, p[1] - 0.06, 0] });
      ceinture(s, { front: () => 0.225, half: () => 0.256 }, 0.952, 0.07, '#454b56', { penche: 0.025, lustre: 0 });
      globe(s, [-0.28, 1.13, 0], [0.11, 0.11, 0.11], { color: '#e0d8c4', lustre: 0, peinture: { grain: 0.3 } });
    },
    projectile: (s) => {
      // Un copeau en spirale.
      const pts: V3[] = Array.from({ length: 11 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2.6;
        const r = 0.1 - i * 0.006;
        return [Math.cos(a) * r, Math.sin(a) * r, (i - 5) * 0.012];
      });
      feuille(s, pts, 0.085, '#d8c488', '#f8efcc', { plat: [0, 0, 1], frise: 0, lustre: 0.35 });
    },
    limb: '#8a7c48', shoe: '#5a3a28', skin: '#dccf9f', flesh: '#f4efd9', juice: '#ede3bf', leaf: GREEN, hp: 2,
  },
  { legLen: 0.34, legW: 0.065, armLen: 0.31, armW: 0.056, fist: 0.112, epaule: 0.6, sliceD: 0.3, radius: 0.3, speed: 1.3, reach: 5.2, cooldown: 2.2, hipSpread: 0.1 },
);

// --- Betterave : la montagne de muscles violette ----------------------------------

const betteraveForme = profilTable([
  [0, 0.06, 0.07], [0.1, 0.3, 0.32], [0.3, 0.47, 0.5], [0.55, 0.56, 0.62], [0.82, 0.62, 0.72],
  [1.04, 0.57, 0.7], [1.2, 0.42, 0.52], [1.31, 0.14, 0.18],
]);

export const BETTERAVE: EnemyDef = racine(
  {
    id: 'betterave', name: 'Betterave', role: 'costaud', family: 'racines', matter: 'legume',
    kind: 'ball', w: 1.34, h: 1.31, color: '#5c0c30', top: '#9c1f55', shape: betteraveForme,
    eyesAt: 0.665,
    face: { size: 1.6, spread: 0.165, iris: '#d8641e', lid: '#86164a', skinDark: '#1e0210' },
    sculpt: (s, b) => {
      const bas = rgb('#640c36');
      const haut = rgb('#b4245e');
      const veine = rgb('#d8508a');
      galbe(s, b, {
        color: '#5c0c30', lustre: 0.45, segments: 18, rangs: 11, bout: 0.04,
        // Pectoraux et trapèzes : deux renflements par-dessus la masse.
        bosse: (y, a) => 1 + 0.055 * Math.max(0, Math.cos((a - 0.62) * 2.6), Math.cos((a + 0.62) * 2.6)) * lisse(0.2, 0.34, y) * lisse(0.56, 0.42, y)
          + 0.05 * Math.abs(Math.sin(a)) ** 4 * lisse(0.8, 1.0, y) * lisse(1.25, 1.05, y) + 0.012 * Math.sin(a * 7 + y * 9),
        teinte: (p, t, a) => {
          let c: RGB = melange(bas, haut, lisse(0.1, 0.85, t));
          // Veines claires qui remontent de la pointe et se ramifient.
          const v = Math.abs(Math.sin(a * 6 + 1.6 * Math.sin(t * 6 + a * 2)));
          c = melange(c, veine, lisse(0.16, 0.02, v) * lisse(0.65, 0.2, t) * 0.55);
          c = fois(c, 1 - 0.22 * Math.exp(-(((t - 0.83 - 0.02 * Math.sin(a * 5)) / 0.02) ** 2)));
          // Creux sous les pectoraux.
          c = fois(c, 1 - 0.3 * Math.max(0, Math.cos(a)) ** 2 * Math.exp(-(((p[1] - 0.22) / 0.05) ** 2)));
          return fois(c, 1 + bruit(p, 7) * 0.09);
        },
      });
      tige(s, [[0, 0.04, 0], [-0.03, -0.12, 0], [-0.16, -0.19, 0.02], [-0.32, -0.15, 0.06]], 0.085, 0.006, '#4a0828', '#a5205a', { long: 9 });
      radicelles(s, b, [[0.16, 2.4, 0.16, 0.6], [0.14, -2.3, 0.15, 0.5], [0.26, 3.0, 0.17, 0.3], [0.1, -0.5, 0.09, 0.8], [0.34, 1.9, 0.12, 0.5]], '#8a2450', 0.018);
    },
    extra: (s, b) => {
      // Grosses cicatrices de couteau sur le front et le flanc.
      for (const [y, z, l] of [[1.07, -0.24, 0.2]]) {
        const p = (dy: number, dz: number): V3 => [b.surf(y + dy, z + dz) + 0.012, y + dy, z + dz];
        tige(s, [p(l / 2, l / 3), p(0, 0), p(-l / 2, -l / 3)], 0.016, 0.012, '#f090b0');
        for (const k of [-0.25, 0.2]) tige(s, [p(l * k - 0.02, l * k * 0.6 + 0.045), p(l * k + 0.02, l * k * 0.6 - 0.045)], 0.009, 0.009, '#f090b0', '#f090b0', { tour: 4 });
      }
      necklace(s, 0.095, (u) => {
        const y = 0.5 - (1 - u * u) * 0.2;
        const a = u * 1.65;
        return [(b.front(y) + 0.06) * Math.cos(a), y, (b.half(y) + 0.06) * Math.sin(a)];
      });
      // Tignasse : tiges rouges et grandes feuilles nervurées.
      fanes(s, [
        [[0.02, 1.26, 0], [0.08, 1.56, 0], [-0.12, 1.92, 0.02], 0.46],
        [[-0.06, 1.25, -0.12], [-0.14, 1.52, -0.32], [-0.46, 1.66, -0.55], 0.42],
        [[-0.06, 1.25, 0.12], [-0.1, 1.55, 0.3], [-0.34, 1.76, 0.54], 0.4],
        [[-0.16, 1.2, 0], [-0.42, 1.42, 0.04], [-0.78, 1.38, 0.08], 0.36],
      ], 0.055, '#c01e58', '#2f5a26', '#5f8f34');
    },
    fistDeco: (s) => {
      // Bandages de boxeur tachés de jus.
      ceinture(s, { front: () => 0.2, half: () => 0.19 }, 0.14, 0.1, '#8a2450', { ecart: 0.006 });
    },
    glove: '#ecd4de',
    limb: '#701a40', shoe: '#22181e', skin: '#7a1641', flesh: '#a3205a', juice: '#8b0f3e', leaf: '#3d5e2a', stain: 9, hp: 7,
  },
  { legLen: 0.5, legW: 0.15, armLen: 0.62, armW: 0.175, fist: 0.29, epaule: 0.74, sliceD: 0.8, radius: 0.62, speed: 1.0, reach: 1.5, cooldown: 2.6, hipSpread: 0.25 },
);

// --- Céleri-rave : le vieux briscard à barbe de radicelles -------------------------

const celeriForme = profilTable([
  [0, 0.1, 0.11], [0.08, 0.3, 0.33], [0.24, 0.4, 0.44], [0.46, 0.43, 0.47], [0.66, 0.38, 0.42], [0.8, 0.26, 0.29], [0.88, 0.04, 0.05],
]);

export const CELERI: EnemyDef = racine(
  {
    id: 'celeri', name: 'Céleri-rave', role: 'soutien', family: 'racines', matter: 'legume',
    kind: 'ball', w: 0.94, h: 0.88, color: '#9c8a56', top: '#d8cc9a', shape: celeriForme,
    eyesAt: 0.64,
    face: { size: 1.14, spread: 0.12, mouth: 'moue', lid: '#c2b47e', skinDark: '#5a4a26', y: 0.55 },
    sculpt: (s, b) => {
      galbe(s, b, {
        color: '#98844f', top: '#d9cd9c', lustre: 0.14, segments: 18, rangs: 11, bout: 0,
        // Peau bosselée, plus lisse autour du visage.
        bosse: (y, a) => {
          const loin = lisse(0.9, 0.3, Math.cos(a)) * 0.8 + 0.2 + lisse(0.34, 0.18, y);
          return 1 + loin * (0.075 * Math.sin(a * 6 + y * 13) * Math.sin(y * 19 + a * 2) + 0.03 * Math.sin(a * 11 - y * 31));
        },
        peinture: { grain: 0.12, taches: ['#7e6838', 13], anneaux: [0.2, 0.34], ombre: 0.2 },
      });
      for (const [y, a, d] of [[0.2, 2.2, 0.16], [0.5, -2.1, 0.15]]) {
        globe(s, [Math.cos(a) * b.front(y) * 0.95, y, Math.sin(a) * b.half(y) * 0.95], [d, d * 0.85, d], { color: '#8f7a46', top: '#cbbd8a', lustre: 0.12, segments: 7, rangs: 4 });
      }
      // Pattes de radicelles qui débordent en bas.
      radicelles(s, b, Array.from({ length: 4 }, (_, i): [number, number, number, number] => [0.07 + (i % 3) * 0.04, 0.9 + (i / 3) * 4.5, 0.17 + (i % 2) * 0.07, 0.75]), '#a8905a', 0.022);
    },
    extra: (s, b) => {
      // Barbe et moustache de vieux, en radicelles blondes.
      const pt = (y: number, z: number, e: number): V3 => [b.surf(y, z) + e, y, z];
      for (let i = -3; i <= 3; i++) {
        const z = i * 0.068;
        const bas = 0.02 + Math.abs(i) * 0.036;
        tige(s, [pt(0.31 - Math.abs(i) * 0.004, z * 0.85, 0.01), pt(0.2, z * 1.05, 0.07), [b.surf(bas + 0.1, z * 1.2) + 0.08 - Math.abs(i) * 0.008, bas, z * 1.25]], 0.028, 0.003, '#e6dcb8', '#c8b47c', { tour: 4, long: 4 });
      }
      for (const k of [-1, 1]) {
        tige(s, [pt(0.4, k * 0.01, 0.04), pt(0.385, k * 0.13, 0.065), pt(0.29, k * 0.22, 0.05), pt(0.24, k * 0.3, 0.05)], 0.04, 0.003, '#f0e8c8', '#d8c890', { tour: 4, long: 6 });
      }
      // Casquette plate de vieux briscard, à carreaux, visière courte.
      const drap = rgb('#4e5540');
      const n = seg(13, 9);
      const rows: [number, number, number][] = [[0.775, 0.3, 0], [0.815, 0.37, -0.01], [0.855, 0.355, -0.02], [0.9, 0.25, -0.03], [0.925, 0, -0.03]];
      nappe(s, n, rows.length, (i, j) => {
        const a = (i / n) * Math.PI * 2;
        return [rows[j][2] + Math.cos(a) * rows[j][1], rows[j][0] + Math.cos(a) * 0.035 * (j ? 0.4 : 1), Math.sin(a) * rows[j][1] * 1.07];
      }, (_p, i, j) => fois(drap, (j ? 1.1 : 0.75) * ((i + j) % 2 ? 1.12 : 0.9)), { boucle: true, lustre: 0, dedans: () => [0, 0.72, 0] });
      nappe(s, 7, 3, (i, j) => {
        const a = (i / 6) * 2 - 1;
        const k = 0.29 + (j / 2) * 0.17 * Math.cos(a * 1.25);
        return [Math.cos(a * 0.95) * k, 0.805 - (j / 2) * 0.03, Math.sin(a * 0.95) * k];
      }, fois(drap, 0.72), { double: true, lustre: 0.2, dedans: (p) => [p[0], p[1] - 1, p[2]] });
      globe(s, [-0.03, 0.93, 0], [0.07, 0.035, 0.07], { color: '#3a4030' });
      // Vieilles branches qui dépassent derrière.
      fanes(s, [
        [[-0.2, 0.78, 0.08], [-0.36, 1.0, 0.14], [-0.54, 1.08, 0.2], 0.17],
        [[-0.2, 0.78, -0.08], [-0.34, 0.95, -0.18], [-0.5, 0.96, -0.3], 0.15],
      ], 0.045, '#c4d68a', '#57913a', '#9cc455');
    },
    // Bouclier de radicelles tressées : cercles de racines et brins croisés.
    offhand: (s) => {
      const c = -0.08;
      const R = 0.82;
      const disque = (r: number) => (y: number) => Math.sqrt(Math.max(0, r * r - (y - c) ** 2));
      galbe(s, { y0: c - 0.33 * R, y1: c + 0.33 * R, front: (y) => (disque(0.33 * R)(y) > 0 ? 0.035 : 0), half: disque(0.33 * R) }, { color: '#4a3820', lustre: 0.1, bout: 0, pos: [0.1, 0, 0], segments: 8, rangs: 3 });
      const n = seg(13, 9);
      for (const [r, ep, col] of [[0.35, 0.036, '#8f7444'], [0.23, 0.028, '#b89c62'], [0.11, 0.026, '#9a804c']] as const) {
        const pts: V3[] = Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return [0.15 + (i % 2) * 0.02, c + Math.sin(a) * r * R, Math.cos(a) * r * R];
        });
        tige(s, [...pts, pts[0]], ep, ep, col, col, { long: n, tour: 3 });
      }
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.3;
        const p = (r: number, d: number, x: number): V3 => [x, c + Math.sin(a + d) * r * R, Math.cos(a + d) * r * R];
        tige(s, [p(0.02, 0, 0.2), p(0.17, 0.25, 0.175), p(0.33, -0.05, 0.185), p(0.43, 0.15, 0.14)], 0.022, 0.004, '#d8c48c', '#8f7444', { tour: 3, long: 4 });
      }
      globe(s, [0.17, c, 0], [0.09, 0.14, 0.14], { color: '#cdbd86', lustre: 0.3 });
    },
    glove: '#d9ceb0',
    limb: '#7d6e46', shoe: '#4a3624', skin: '#bdb07e', flesh: '#efe8cf', juice: '#e2dcb8', leaf: '#7aa84a', hp: 4,
  },
  { legLen: 0.34, legW: 0.08, armLen: 0.33, armW: 0.076, fist: 0.132, epaule: 0.2, sliceD: 0.6, radius: 0.45, speed: 1.2, reach: 2.8, cooldown: 3.0, hipSpread: 0.15 },
);

// --- Big Ruta : le parrain au manteau de fanes -------------------------------------

const rutaForme = profilTable([
  [0, 0.14, 0.16], [0.16, 0.66, 0.72], [0.46, 0.99, 1.08], [0.86, 1.13, 1.23], [1.3, 1.13, 1.2],
  [1.72, 0.98, 1.03], [2.06, 0.72, 0.76], [2.28, 0.4, 0.42], [2.36, 0.13, 0.14],
]);

/**
 * Manteau : un pan d'étoffe de feuilles, des épaules jusqu'aux chevilles, ouvert
 * devant, puis un col de grandes fanes et de fourrure.
 */
function manteau(s: Shape, b: Body): void {
  const n = seg(21, 13);
  const nv = seg(7, 5);
  const sombre = rgb('#1f4a1c');
  const clair = rgb('#4c8a2c');
  const arc = (i: number) => 1.35 + (i / (n - 1)) * (Math.PI * 2 - 2.7);
  for (const [e, k, dy] of [[0.09, 1, 0]]) {
    nappe(
      s, n, nv,
      (i, j) => {
        const a = arc(i);
        const t = j / (nv - 1);
        // Bas dentelé comme un bord de feuille, qui s'évase derrière.
        const bas = -0.34 + (i % 2 ? 0.2 : 0) + dy;
        const y = 1.86 + (bas - 1.86) * t + 0.12 * Math.max(0, Math.cos(a)) * (1 - t);
        const yy = Math.max(0.9, y);
        const evase = 1 + 0.2 * t ** 3;
        const pli = 1 + 0.035 * Math.sin(a * 11) * t;
        return [Math.cos(a) * (b.front(yy) + e) * evase * pli, y, Math.sin(a) * (b.half(yy) + e) * evase * pli];
      },
      (p, i, j) => {
        const nervure = i % 4 === 2 ? 1.35 : 1;
        return fois(melange(clair, sombre, j / (nv - 1)), k * nervure * (1 + bruit(p, 6) * 0.1));
      },
      { double: true, lustre: 0.2, dedans: (p) => [p[0] * 0.5, p[1], p[2] * 0.5] },
    );
  }
  // Liseré doré des deux bords ouverts.
  for (const i of [0, n - 1]) {
    const a = arc(i);
    const p = (y: number, ev = 1): V3 => [Math.cos(a) * (b.front(Math.max(0.9, y)) + 0.11) * ev, y, Math.sin(a) * (b.half(Math.max(0.9, y)) + 0.11) * ev];
    tige(s, [p(1.9), p(1.45), p(0.9), p(0.3, 1.04), p(-0.32, 1.2)], 0.035, 0.035, GOLD, '#f6dc7a', { lustre: 0.85, long: 12, tour: 5 });
  }
}

function col(s: Shape, b: Body): void {
  const y = 1.9;
  const n = 13;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const devant = c > 0.55;
    const rx = b.front(y) + 0.06;
    const rz = b.half(y) + 0.06;
    const base: V3 = [c * rx, y - (devant ? 0.02 : 0.08), sn * rz];
    // Devant : petites feuilles relevées qui dégagent le visage.
    const long = devant ? 0.22 : 0.56 + (i % 3) * 0.12;
    const haut = devant ? 0.06 : i % 2 ? 0.44 : 0.14;
    const mil: V3 = [base[0] + c * long * 0.55, base[1] + haut * 0.75, base[2] + sn * long * 0.55];
    const fin: V3 = [base[0] + c * long * (devant ? 1.2 : 1), base[1] + haut * (devant ? -1 : 0.95) - (i % 2 ? 0 : 0.14), base[2] + sn * long];
    feuille(s, [base, mil, fin], devant ? 0.24 : 0.42, i % 2 ? '#2f6a22' : '#3f8228', i % 2 ? '#6fac3c' : '#98cc48', { plat: [-sn, 0.1, c], frise: 0.32 });
  }
  // Boudin de fourrure vert sombre.
  const nu = seg(26, 16);
  const nv = seg(6, 5);
  const poil = rgb('#2c5a20');
  nappe(s, nu, nv, (i, j) => {
    const a = (i / nu) * Math.PI * 2;
    const t = (j / (nv - 1)) * Math.PI * 2;
    const touffe = 1 + (i % 2 ? 0.28 : -0.05) * (j % 2 ? 1 : 0.5);
    const r = 0.11 * touffe;
    return [Math.cos(a) * (b.front(y) + 0.02 + Math.cos(t) * r), y - 0.02 + Math.sin(t) * r, Math.sin(a) * (b.half(y) + 0.02 + Math.cos(t) * r)];
  }, (p, i, j) => fois(poil, (i % 2 ? 1.45 : 1) * (0.8 + 0.3 * Math.sin((j / (nv - 1)) * Math.PI)) * (1 + bruit(p, 11) * 0.15)), {
    boucle: true, lustre: 0.05,
    dedans: (p) => {
      const a = Math.atan2(p[2], p[0]);
      return [Math.cos(a) * b.front(y), y, Math.sin(a) * b.half(y)];
    },
  });
}

export const BIG_RUTA: EnemyDef = racine(
  {
    id: 'big-ruta', name: 'Big Ruta', role: 'caid', family: 'racines', matter: 'legume', ingredient: 'Fane de Big Ruta',
    kind: 'ball', w: 2.46, h: 2.36, color: '#d9a83c', top: '#6d2a6a', shape: rutaForme,
    eyesAt: 0.625,
    face: { size: 2.9, spread: 0.31, shades: true, toothpick: true, lid: '#c89640', skinDark: '#35102e', y: 1.43 },
    sculpt: (s, b) => {
      const jaune = rgb('#e0b446');
      const creme = rgb('#f2d67e');
      const violet = rgb('#762a6c');
      const prune = rgb('#4a1650');
      galbe(s, b, {
        color: '#d9a83c', lustre: 0.38, segments: 26, rangs: 18, bout: 0.03,
        // Bajoues et plis : un visage de parrain.
        bosse: (y, a) => 1 + 0.05 * Math.max(0, Math.cos((a - 0.55) * 2.4), Math.cos((a + 0.55) * 2.4)) * lisse(0.45, 0.7, y) * lisse(1.15, 0.9, y) + 0.008 * Math.sin(a * 9 + y * 7),
        teinte: (p, t, a) => {
          // Collet violet qui descend en flammes sur la chair jaune.
          const bord = t + 0.045 * Math.sin(a * 7) + 0.03 * Math.sin(a * 17) + 0.03 * bruit(p, 6);
          let c: RGB = melange(jaune, creme, Math.max(0, Math.cos(a)) * lisse(0.15, 0.4, t) * lisse(0.6, 0.4, t));
          c = melange(c, violet, lisse(0.65, 0.76, bord));
          c = melange(c, prune, lisse(0.82, 1, t));
          // Cicatrices de feuilles en haut, pli sous la bouche.
          c = fois(c, 1 - 0.22 * (Math.exp(-(((t - 0.87) / 0.012) ** 2)) + Math.exp(-(((t - 0.94) / 0.012) ** 2))));
          c = fois(c, 1 - 0.2 * Math.max(0, Math.cos(a)) ** 3 * Math.exp(-(((p[1] - 0.45) / 0.04) ** 2)));
          return fois(c, (0.88 + 0.12 * lisse(0, 0.45, t)) * (1 + bruit(p, 5) * 0.07));
        },
      });
      tige(s, [[0, 0.06, 0], [-0.05, -0.2, 0], [-0.3, -0.3, 0.05], [-0.6, -0.24, 0.12]], 0.16, 0.012, '#c09030', '#e0b446', { long: 9 });
      radicelles(s, b, [[0.22, 2.3, 0.3, 0.6], [0.2, -2.3, 0.28, 0.5], [0.16, -0.5, 0.18, 0.8], [0.4, 3.1, 0.3, 0.4]], '#c09a48', 0.032);
    },
    extra: (s, b) => {
      manteau(s, b);
      // Moustache fine de parrain.
      for (const k of [-1, 1]) {
        const p = (y: number, z: number): V3 => [b.surf(y, z * k) + 0.06, y, z * k];
        tige(s, [p(1.16, 0.02), p(1.19, 0.2), p(1.13, 0.4), p(1.16, 0.5)], 0.045, 0.006, '#35102e', '#35102e', { tour: 5, long: 8 });
      }
      col(s, b);
      // Grosse chaîne et médaillon.
      necklace(s, 0.125, (u) => {
        const y = 0.9 - (1 - u * u) * 0.34;
        const a = u * 1.45;
        return [(b.front(y) + 0.09) * Math.cos(a), y, (b.half(y) + 0.09) * Math.sin(a)];
      });
      const x = b.front(0.52) + 0.14;
      globe(s, [x, 0.5, 0], [0.09, 0.3, 0.3], { color: '#c8982c', top: '#f6dc7a', lustre: 0.85 });
      globe(s, [x + 0.045, 0.5, 0], [0.05, 0.13, 0.13], { color: '#b02438', lustre: 0.75 });
      // Sommet : un bouquet de fanes en panache.
      fanes(s, [
        [[0, 2.3, 0], [0.1, 2.66, 0], [-0.2, 3.05, 0], 0.5],
        [[-0.08, 2.3, -0.16], [-0.16, 2.62, -0.42], [-0.55, 2.8, -0.74], 0.46],
        [[-0.08, 2.3, 0.16], [-0.14, 2.66, 0.4], [-0.46, 2.9, 0.72], 0.44],
        [[0.08, 2.3, -0.08], [0.24, 2.56, -0.2], [0.22, 2.84, -0.44], 0.3],
      ], 0.075, '#8a3a7a');
    },
    // Chevalières en or et manchette de fourrure.
    fistDeco: (s) => {
      for (const [z, g] of [[-0.12, 0.13], [0.01, 0.15], [0.13, 0.12]]) globe(s, [0.195, -0.09, z], [g, 0.09, 0.11], { color: GOLD, top: '#f6dc7a', lustre: 0.85, segments: 7, rangs: 4 });
      globe(s, [0.26, -0.09, 0.01], [0.06, 0.07, 0.08], { color: '#b02438', lustre: 0.75, segments: 6, rangs: 4 });
    },
    glove: '#e8dcc4',
    limb: '#2c4a1e', shoe: '#1c1418', skin: '#c79a3c', flesh: '#f2d27a', juice: '#e8c25a', leaf: '#3d7a2b', hp: 14,
  },
  { legLen: 0.72, legW: 0.2, armLen: 1.02, armW: 0.25, fist: 0.39, epaule: 1.14, sliceD: 1.0, radius: 1.35, speed: 0.9, reach: 2.4, cooldown: 2.4, hipSpread: 0.46, scale: 1.2 },
);

export const RACINES = { CAROTTE, RADIS, PANAIS, BETTERAVE, CELERI, BIG_RUTA };
export const RACINES_LIST: EnemyDef[] = [CAROTTE, RADIS, PANAIS, BETTERAVE, CELERI, BIG_RUTA];
