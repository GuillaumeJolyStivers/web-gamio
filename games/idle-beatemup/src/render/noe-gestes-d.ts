// Famille D, « pointe et contournement » : Manchonner, Dénerver, Dégraisser, Casser la
// croûte de sel. Chacun se distingue par la hauteur, la direction et le déplacement :
//   manchonner  la raclette part basse et loin, remonte VERS LUI ; il recule
//   denerver    fente qui AVANCE, lame à plat au ras, l'autre main tire le nerf haut derrière
//   degraisser  presque à genoux, les hanches glissent, il passe CÔTÉ SALLE
//   croute      tout en haut : quatre coups de talon par-dessus la tête, puis le couvercle

import { bras, Ecrit, geste, replacer, type NoeActionDef, type FxGeste } from './noe-briques';

/** [x, y, z, dx, dy, dz] d'une main, tel qu'on la VOIT (hanches à l'origine ; z < 0 à sa droite, côté salle, z > 0 à sa gauche, pour les deux mains). */
export type Vu = [number, number, number, number, number, number];

/**
 * Buste penché de `lean` et mains posées comme on les voit : on défait la pente du
 * buste, sans quoi toutes les lames piqueraient vers le sol.
 */
export function tenir(lean: number, r?: Vu, l?: Vu): Record<string, number> {
  const c = Math.cos(lean), s = Math.sin(lean);
  const torse = ([x, y, z, dx, dy, dz]: Vu): Vu => [x * c - y * s, x * s + y * c, z, dx * c - dy * s, dx * s + dy * c, dz];
  // `bras` écrit la gauche en miroir de la droite : on la remet à sa place.
  const miroir = ([x, y, z, dx, dy, dz]: Vu): Vu => [x, y, -z, dx, dy, -dz];
  return { lean, ...(r ? bras('r', torse(r)) : {}), ...(l ? bras('l', miroir(torse(l))) : {}) };
}

/** Un coup à `t` : armé `av` avant, impact tenu, puis le bras file `ap` après. */
export function coup(
  e: Ecrit, t: number, av: number, ap: number,
  arme: Record<string, number>, impact: Record<string, number>, suivi: Record<string, number>,
): void {
  e.cle(t - av, arme, 'io');
  e.cle(t, impact, 'in');
  e.cle(t + ap * 0.4, impact, 'lin');
  e.cle(t + ap, suivi, 'out');
  e.hits.push(t);
}

/**
 * Resserre tout ce qui est écrit d'un facteur `k` : la durée reste celle de COUPS.md et
 * la main garde le temps d'aller chercher la lame de fin.
 */
export function serrer(e: Ecrit, k: number): void {
  for (const piste of Object.values(e.pistes)) for (const c of piste!) c.t *= k;
  for (const l of e.lames) l.t *= k;
  for (let i = 0; i < e.hits.length; i++) e.hits[i] *= k;
}

/**
 * Geste qui finit avec la lame qu'il a déjà : rien à aller chercher à l'étui, la garde
 * revient simplement.
 */
export function memeLame(r: { dur: number; prend: 'eminceur' | 'desosseur' | 'filet'; fx: FxGeste }, ecrire: (e: Ecrit) => void): NoeActionDef {
  const e = new Ecrit();
  ecrire(e);
  e.retour(1);
  return { dur: r.dur, pistes: e.pistes, lames: e.lames, hits: e.hits, from: 'guard', prend: r.prend, finit: r.prend, fx: r.fx };
}

export const gestes: Record<string, NoeActionDef> = {
  // La raclette : il va chercher loin et bas, et tire vers lui en remontant, de plus en
  // plus haut, en reculant. La main gauche tient le manche de l'os, tendue devant.
  manchonner: geste({
    dur: 0.85, exact: true, prend: 'desosseur', finit: 'eminceur', sortie: 0.89,
    fx: { timbre: [3900, 230], gerbe: { forme: 'ruban', n: 2, couleurs: ['#f6e3cf', '#e79a8a'], elan: [-1.6, 1.5, -0.3] } },
  }, (e) => {
    e.lame(0.04, 'L', null);
    e.cle(0.11, { hy: 0.66, sourcils: -0.8, headP: -0.2, twist: 0.1, ...tenir(0.75, [0.72, 0.16, -0.22, 0.75, -0.6, 0], [0.62, 0.55, 0.12, 0.6, 0.8, 0]) });
    e.pas('L', 0.01, 0.11, 0.54);
    for (let i = 0; i < 7; i++) {
      const t = 0.17 + i * 0.092;
      const k = i / 6;
      const L = 0.7 - k * 0.6;
      const os: Vu = [0.56 - k * 0.14, 0.46 + k * 0.42, 0.12, 0.45, 0.9, 0];
      const fort = i === 6 ? 1 : 0;
      coup(e, t, 0.05, 0.04,
        tenir(L + 0.08, [0.74 - k * 0.14, 0.12 + k * 0.5, -0.24, 0.8, -0.55, 0], os),
        { ...tenir(L, [0.34 - k * 0.12 - fort * 0.4, 0.34 + k * 0.54 + fort * 0.2, -0.36, 0.95, 0.15 + fort * 0.55, 0], os), twist: 0.35 + (i % 2) * 0.12 + fort * 0.4 },
        tenir(L - 0.04, [0.2 - k * 0.2 - fort * 0.5, 0.4 + k * 0.56 + fort * 0.25, -0.44, 0.9, 0.45, 0], os));
      e.cle(t, { hy: 0.64 + k * 0.28, hx: 0.12 - k * 0.3, headP: -0.15 - k * 0.3 });
    }
    e.pas('R', 0.3, 0.42, -0.5, undefined, 0.1);
    e.pas('L', 0.55, 0.67, 0.12, undefined, 0.1);
    e.cle(0.84, { cri: 1 }).cle(0.89, { cri: 0 });
    e.lame(0.9, 'L', 'office');
    replacer(e, 0.83, 0.99, 'R');
    serrer(e, 0.9);
  }),
  // Le long filet : la main gauche pince le nerf et le tire haut derrière lui, la
  // lame file à plat dessous, de plus en plus loin devant. Fente, puis l'arrachée.
  denerver: geste({
    dur: 0.9, exact: true, prend: 'desosseur', finit: 'eminceur', sortie: 0.89,
    fx: {
      timbre: [4800, 270], gerbe: { forme: 'miette', n: 2, couleurs: ['#f7e9da', '#e79a8a'] },
      liens: [
        { de: 0.12, a: 0.73, p0: 'cible', p1: 'mainL', couleurs: ['#fff6e6', '#f0d9c4'], epaisseur: 0.022, segments: 12 },
        { de: 0.74, a: 0.9, p0: 'piedL', p1: 'mainL', couleurs: ['#fff6e6', '#f0d9c4'], epaisseur: 0.02, fleche: -0.25, segments: 14 },
      ],
    },
  }, (e) => {
    e.lame(0.04, 'L', null);
    e.cle(0.1, { hy: 0.64, sourcils: -0.9, headP: -0.35, twist: 0.45, ...tenir(0.8, [0.36, 0.18, -0.34, 1, -0.1, 0], [0.55, 0.28, 0.06, 0.8, -0.5, 0]) });
    e.pas('L', 0.02, 0.13, 0.62, 0.16).pas('R', 0.08, 0.18, -0.44, -0.24);
    for (let i = 0; i < 7; i++) {
      const t = 0.17 + i * 0.085;
      const k = i / 6;
      // Le nerf monte et recule à chaque coup : la ligne tendue s'allonge.
      const nerf: Vu = [0.3 - k * 0.52, 0.5 + k * 0.56, 0.2, 0.3, 1, 0];
      coup(e, t, 0.045, 0.035,
        tenir(0.78, [0.3 + k * 0.1, 0.16, -0.36, 1, -0.12, 0], nerf),
        { ...tenir(0.82, [0.7 + k * 0.1, 0.2, -0.24, 1, 0.02, 0], nerf), twist: 0.15 },
        tenir(0.8, [0.6 + k * 0.1, 0.26, -0.3, 1, 0.12, 0], nerf));
      e.cle(t, { hy: 0.62 - k * 0.1, hx: 0.02 + k * 0.26, headY: -0.14 + (i % 2) * 0.05 });
    }
    e.pas('L', 0.44, 0.55, 0.8, 0.16, 0.06);
    // L'arrachée : redressé d'un coup, le filet brandi tout en haut.
    coup(e, 0.83, 0.06, 0.04,
      tenir(0.85, [0.6, 0.12, -0.34, 1, -0.1, 0], [0.1, 0.7, 0.22, 0.2, 1, 0]),
      { ...tenir(-0.06, [0.52, 0.34, -0.42, 0.95, -0.3, 0], [-0.24, 1.14, 0.24, -0.5, 0.85, 0]), hy: 0.9, hx: 0, headP: -0.45, cri: 1, twist: -0.3 },
      tenir(-0.1, [0.5, 0.34, -0.44, 0.95, -0.3, 0], [-0.3, 1.16, 0.26, -0.6, 0.8, 0]));
    e.cle(0.89, { cri: 0 });
    e.lame(0.92, 'L', 'office');
    replacer(e, 0.88, 0.995);
    serrer(e, 0.9);
  }),
  // Presque à genoux : il se laisse glisser d'un appui sur l'autre, côté salle, et
  // pèle la graisse à petits coups de poignet, la lame couchée.
  degraisser: geste({
    dur: 0.85, exact: true, prend: 'desosseur', finit: 'filet', sortie: 0.89,
    fx: { timbre: [5400, 340], gerbe: { forme: 'copeau', n: 2, couleurs: ['#fff3d6', '#f4dfae'], elan: [0.5, 1.4, -1.2] } },
  }, (e) => {
    e.cle(0.1, { hy: 0.46, sourcils: -0.7, headP: -0.45, twist: 0.5, side: 0.16, pR: -0.6, ...tenir(0.5, [-0.04, 0.2, -0.5, 1, -0.1, -0.1], [-0.3, 0.58, 0.4, -0.7, 0.7, 0]) });
    // Un petit bond de côté : le genou arrière au ras du sol.
    e.pas('L', 0.01, 0.1, 0.5, -0.04, 0.1).pas('R', 0.05, 0.14, -0.52, -0.46, 0.08);
    for (let i = 0; i < 9; i++) {
      const t = 0.17 + i * 0.075;
      const k = i / 8;
      const derriere: Vu = [-0.3 + k * 0.1, 0.56 + (i % 2) * 0.08, 0.4, -0.7, 0.7, 0];
      coup(e, t, 0.035, 0.03,
        tenir(0.48, [0.3, 0.12, -0.46, 1, -0.1, -0.1], derriere),
        tenir(0.56, [0.66, 0.16, -0.32, 1, 0.1, 0.1], derriere),
        tenir(0.46, [0.52, 0.34, -0.36, 0.8, 0.6, 0.1], derriere));
      e.cle(t, { hx: -0.22 + k * 0.46, hy: 0.46 + (i % 2) * 0.025, hz: -0.02 - k * 0.14, twist: 0.5 - k * 0.55 });
    }
    e.pas('R', 0.52, 0.62, -0.26, -0.5, 0.06);
    e.cle(0.84, { ...tenir(0.3, [0.2, 0.7, -0.44, 0.7, 0.7, 0], [0, 0.55, 0.36, 0, 1, 0]), hx: 0, hy: 0.72, hz: 0, side: 0, pR: 0 });
    replacer(e, 0.83, 0.995, 'R');
    serrer(e, 0.9);
  }),
  // Quatre coups de talon du couteau à pain, le manche en bas, chacun parti d'au-dessus
  // de la tête ; puis la main gauche soulève le couvercle de sel et le jette derrière.
  croute: geste({
    dur: 0.85, exact: true, prend: 'pain', finit: 'desosseur', sortie: 0.92,
    fx: {
      timbre: [1900, 120], gerbe: { forme: 'miette', n: 5, couleurs: ['#fbf8f0', '#e4ded0'] },
      // Le couvercle de sel : posé sur la cible, il se soulève puis bascule derrière.
      blocs: [
        { ancre: 'cible', taille: [0.46, 0.11, 0.4], couleur: '#f3efe4', cles: [[0.08, 0, 0.42, -0.1, 0], [0.64, 0, 0.42, -0.1, 0], [0.74, -0.16, 0.82, -0.15, 0.5], [0.86, -0.62, 1.1, -0.2, 1.7], [0.97, -0.95, 0.5, -0.2, 3]] },
        { ancre: 'cible', taille: [0.3, 0.07, 0.3], couleur: '#dcd4c2', cles: [[0.08, 0, 0.51, -0.14, 0], [0.64, 0, 0.51, -0.14, 0], [0.74, -0.2, 0.92, -0.2, 0.5], [0.86, -0.68, 1.16, -0.25, 1.7], [0.97, -1.02, 0.5, -0.25, 3]] },
      ],
    },
  }, (e) => {
    e.lame(0.04, 'L', null);
    e.cle(0.08, { hy: 0.82, sourcils: -1, twist: 0.15 });
    e.pas('L', 0.02, 0.12, 0.46, 0.2);
    const garde: Vu = [0.2, 0.5, 0.34, 0.5, 0.85, 0];
    [0.18, 0.31, 0.44, 0.58].forEach((t, i) => {
      const gros = i === 3 ? 1 : 0;
      coup(e, t, 0.085, 0.04,
        { ...tenir(-0.08 - gros * 0.08, [0.14, 1.12 + gros * 0.06, -0.34, -0.55, 0.83, 0], garde), hy: 0.95 + gros * 0.03, headP: -0.3, rootY: 0, aLy: 0, aRy: 0 },
        { ...tenir(0.66 + gros * 0.1, [0.6, 0.48 - gros * 0.04, -0.3, -0.25, 0.97, 0], garde), hy: 0.68 - gros * 0.08, headP: 0.05, cri: gros },
        { ...tenir(0.56, [0.56, 0.58, -0.32, -0.3, 0.95, 0], garde), hy: 0.74, cri: 0 });
    });
    e.pas('R', 0.33, 0.43, -0.34, undefined, 0.1);
    // Le couvercle : il passe les doigts dessous, puis le lève à bout de bras.
    e.cle(0.69, { ...tenir(0.72, [0.14, 0.42, -0.46, -0.8, 0.5, 0], [0.64, 0.24, 0.02, 0.9, -0.3, 0]), hy: 0.6, headP: 0.05 });
    e.cle(0.8, { ...tenir(-0.14, [0.14, 0.34, -0.5, -0.9, 0.35, 0], [0.24, 1.2, 0.18, -0.4, 0.9, 0]), hy: 0.95, headP: -0.55, headY: -0.3, sourcils: 0.6 }, 'out');
    e.cle(0.86, { ...tenir(-0.16, [0.14, 0.34, -0.5, -0.9, 0.35, 0], [-0.1, 1.16, 0.24, -0.85, 0.5, 0]) });
    e.lame(0.92, 'L', 'office');
    replacer(e, 0.85, 0.995);
    serrer(e, 0.95);
  }),
};
