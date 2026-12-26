// Famille F, « ouverture » : lame à plat, puis on écarte.
//   ouvrir        planté, main à plat sur le dessus, scie au milieu, le chapeau se lève
//   portefeuille  taille à plat, saute face à la salle, ouvre comme un livre, referme d'un doigt
//   ecrouter      quatre faces (haut, devant, bas, derrière), un quart de tour entre chaque
//   goujonnettes  treize petits coups en biais, à reculons, la tête compte
//   quadriller    deux grandes passes croisées à 45°, puis la pose du peintre

import { geste, replacer, bond, type NoeActionDef, type Bloc } from './noe-briques';
import { coup, memeLame, serrer, tenir, type Vu } from './noe-gestes-d';

/** Les traits du quadrillage sur la cible : trois dans un sens, puis trois croisés. */
const TRAITS: Bloc[] = [0, 1, 2, 3, 4, 5].map((i): Bloc => {
  const sens = i < 3 ? 1 : -1;
  const d = ((i % 3) - 1) * 0.15;
  const t = (i < 3 ? 0.16 : 0.5) + (i % 3) * 0.09;
  const x = 0.07 - d * sens * 0.7, y = 0.04 + d * 0.7;
  return { ancre: 'cible', taille: [0.56, 0.035, 0.02], couleur: '#4a2410', cles: [[t, x, y, -0.36, sens * 0.79], [0.97, x, y, -0.36, sens * 0.79]] };
});

export const gestes: Record<string, NoeActionDef> = {
  ouvrir: geste({
    dur: 0.85, exact: true, prend: 'pain', finit: 'filet', sortie: 0.9,
    fx: {
      timbre: [2800, 190], gerbe: { forme: 'miette', n: 3, couleurs: ['#e9b86a', '#f7dfae'] },
      // Le chapeau : posé sur la cible, puis il suit la main qui le lève.
      blocs: [
        { ancre: 'cible', taille: [0.44, 0.12, 0.38], couleur: '#c98a45', cles: [[0.14, 0, 0.36, -0.1, 0], [0.7, 0, 0.36, -0.1, 0]] },
        { ancre: 'mainL', taille: [0.44, 0.12, 0.38], couleur: '#c98a45', cles: [[0.701, 0.12, 0.08, -0.1, 0.1], [0.78, 0.1, 0.1, -0.1, 0.45], [0.96, 0.06, 0.1, -0.1, 0.7]] },
      ],
    },
  }, (e) => {
    e.lame(0.04, 'L', null);
    const dessus: Vu = [0.66, 0.54, 0.14, 1, -0.05, 0];
    e.cle(0.12, { hy: 0.7, sourcils: -0.5, twist: 0.3, headP: -0.15, ...tenir(0.5, [0.02, 0.42, -0.46, 1, 0, 0.05], dessus) });
    e.pas('L', 0.02, 0.12, 0.46, 0.2).pas('R', 0.06, 0.16, -0.34, -0.26);
    // La scie : longue, bien à plat, le coude loin derrière puis le bras tendu.
    for (let i = 0; i < 5; i++) {
      const t = 0.22 + i * 0.1;
      coup(e, t, 0.05, 0.035,
        { ...tenir(0.4, [-0.06, 0.42 - i * 0.012, -0.5, 1, 0.02, 0.05], dessus), twist: 0.7, hx: -0.08 },
        { ...tenir(0.62, [0.7, 0.4 - i * 0.012, -0.3, 1, -0.02, 0.05], dessus), twist: -0.15, hx: 0.12 },
        { ...tenir(0.58, [0.6, 0.4 - i * 0.012, -0.3, 1, 0, 0.05], dessus), twist: 0 });
    }
    // Il retire la lame et soulève le chapeau d'un geste de maître d'hôtel.
    coup(e, 0.82, 0.09, 0.05,
      { ...tenir(0.62, [0.2, 0.4, -0.5, 1, 0, 0], [0.66, 0.5, 0.14, 1, 0, 0]), hy: 0.62 },
      { ...tenir(-0.14, [-0.26, 0.46, -0.56, -0.95, -0.15, 0], [0.52, 1.16, 0.32, 0.2, 1, 0]), hy: 0.96, hx: -0.06, headP: -0.55, twist: 0.4, cri: 1 },
      tenir(-0.18, [-0.3, 0.5, -0.56, -0.95, -0.1, 0], [0.36, 1.2, 0.38, -0.5, 0.9, 0]));
    e.cle(0.9, { cri: 0 });
    e.lame(0.92, 'L', 'office');
    replacer(e, 0.88, 0.995);
    serrer(e, 0.9);
  }),
  portefeuille: geste({
    dur: 0.85, exact: true, prend: 'filet', finit: 'pain', sortie: 0.91,
    fx: {
      timbre: [5100, 310], gerbe: { forme: 'tranche', n: 2, couleurs: ['#f6d9c0', '#f0d2a8'] },
      // Les deux moitiés qui s'ouvrent comme un livre, puis se referment.
      blocs: [-1, 1].map((c): Bloc => ({
        ancre: 'cible', taille: [0.34, 0.09, 0.3], couleur: c < 0 ? '#f6d9c0' : '#f0d2a8',
        cles: [[0.5, c * 0.02, 0.1, -0.32, c * 1.5], [0.58, c * 0.3, 0.02, -0.32, c * 0.25], [0.64, c * 0.3, 0.02, -0.32, c * 0.25], [0.7, c * 0.04, 0.1, -0.32, c * 1.5]],
      })),
    },
  }, (e) => {
    e.cle(0.08, { hy: 0.72, sourcils: -0.6, twist: 0.6, yaw: 0, ...tenir(0.45, [0.04, 0.7, -0.52, 0.9, 0, -0.45], [0.36, 0.62, 0.2, 0.6, 0.8, 0]) });
    e.pas('L', 0.02, 0.11, 0.42, 0.2);
    // Cinq tranches à plat, de haut en bas : la tranche du livre.
    for (let i = 0; i < 5; i++) {
      const t = 0.14 + i * 0.075;
      const y = 0.82 - i * 0.14;
      const libre: Vu = [0.34, 0.66, 0.26, 0.5, 0.85, 0];
      coup(e, t, 0.035, 0.028,
        { ...tenir(0.34 + i * 0.07, [0.04, y, -0.56, 0.75, 0, -0.65], libre), twist: 0.65 },
        { ...tenir(0.4 + i * 0.07, [0.66, y - 0.02, -0.28, 1, 0, 0.05], libre), twist: -0.25 },
        tenir(0.4 + i * 0.07, [0.4, y - 0.02, -0.08, 0.5, 0, 0.85], libre));
      e.cle(t, { hy: 0.82 - i * 0.04 });
    }
    // Il saute face à la salle, les deux mains jointes, et ouvre le livre en grand.
    e.cle(0.49, { ...tenir(0.3, [0.42, 0.6, -0.06, 0.1, 1, 0], [0.42, 0.6, 0.06, 0.1, 1, 0]), yaw: 0, headY: -0.1, rootY: 0, aLy: 0, aRy: 0, hy: 0.66 });
    bond(e, 0.49, 0.59, 0.16, { hy: 0.72 });
    e.cle(0.59, { yaw: 1.35 });
    e.cle(0.64, { ...tenir(0.05, [0.14, 0.82, -0.56, 0.1, 0.75, -0.65], [0.14, 0.82, 0.56, 0.1, 0.75, 0.65]), hy: 0.88, hx: 0, twist: 0, headP: -0.2, headY: 0, cri: 1 }, 'out');
    e.hits.push(0.62);
    e.cle(0.7, { cri: 0 });
    // Il le referme : une main, puis l'autre d'une pichenette.
    coup(e, 0.73, 0.03, 0.03,
      tenir(0.05, [0.14, 0.86, -0.58, 0.1, 0.75, -0.65], [0.14, 0.86, 0.58, 0.1, 0.75, 0.65]),
      { ...tenir(0.14, [0.47, 0.62, 0.05, 0.1, 1, 0], [0.14, 0.82, 0.56, 0.1, 0.75, 0.65]), headR: 0.16 },
      tenir(0.14, [0.47, 0.62, 0.05, 0.1, 1, 0], [0.16, 0.84, 0.52, 0.1, 0.75, 0.65]));
    coup(e, 0.81, 0.04, 0.03,
      tenir(0.1, [0.47, 0.62, -0.02, 0.1, 1, 0], [0.24, 0.86, 0.44, 0.2, 0.9, 0.3]),
      { ...tenir(0.34, [0.46, 0.58, -0.04, 0.1, 1, 0], [0.5, 0.6, 0.04, 0.5, 0.85, 0]), hy: 0.8, sourcils: 0.7 },
      tenir(0.34, [0.46, 0.58, -0.04, 0.1, 1, 0], [0.46, 0.62, 0.08, 0.3, 0.95, 0]));
    e.cle(0.83, { yaw: 1.35, rootY: 0, aLy: 0, aRy: 0 });
    bond(e, 0.83, 0.92, 0.14);
    e.cle(0.92, { yaw: 0, headR: 0 });
    // La gauche repasse en garde par l'avant, sans raser la poitrine.
    e.cle(0.9, tenir(0.34, undefined, [0.56, 0.62, 0.22, 0.4, 0.9, 0]));
    replacer(e, 0.93, 0.999);
    serrer(e, 0.92);
  }),
  ecrouter: geste({
    dur: 0.9, exact: true, prend: 'pain', finit: 'petit', sortie: 0.91,
    fx: { timbre: [2300, 140], gerbe: { forme: 'crouton', n: 3, couleurs: ['#c98a45', '#e9b86a', '#a8672f'] } },
  }, (e) => {
    e.cle(0.05, { hy: 0.8, sourcils: -0.8, yaw: 0 });
    e.lame(0.05, 'L', null);
    const pose: Vu = [0.2, 0.56, 0.42, 0.3, 0.9, 0.3];
    // Face 1, le dessus : la lame à plat, très haut.
    coup(e, 0.17, 0.09, 0.05,
      { ...tenir(0, [-0.2, 1.12, -0.46, -0.6, 0.75, 0], pose), twist: 0.6 },
      { ...tenir(0.14, [0.5, 1.06, -0.26, 1, 0, 0], pose), hy: 0.94, twist: -0.1, headP: -0.45 },
      tenir(0.2, [0.66, 0.96, -0.24, 0.9, -0.4, 0], pose));
    const quart = (t0: number, t1: number, yaw: number) => {
      const yaws = e.pistes.yaw!;
      e.cle(t0, { yaw: yaws[yaws.length - 1].v, rootY: 0, aLy: 0, aRy: 0 });
      bond(e, t0, t1, 0.14, { hy: 0.7 });
      e.cle(t1, { yaw });
    };
    // Face 2, le devant : de haut en bas, lame debout, tourné vers la salle.
    quart(0.23, 0.33, 0.8);
    coup(e, 0.38, 0.05, 0.05,
      tenir(0.1, [0.4, 1.08, -0.3, 0.2, 1, 0], pose),
      { ...tenir(0.55, [0.62, 0.32, -0.3, 0.85, 0.5, 0], pose), hy: 0.68, headP: -0.2 },
      tenir(0.62, [0.56, 0.14, -0.3, 0.9, 0.1, 0], pose));
    // Face 3, le dessous : accroupi, deux coups en sciant au ras du sol, dos tourné de trois quarts.
    quart(0.43, 0.52, -0.6);
    e.cle(0.52, { hy: 0.5 });
    for (const t of [0.56, 0.63]) {
      coup(e, t, 0.035, 0.03,
        { ...tenir(0.6, [0, 0.14, -0.48, 1, 0, 0], pose), twist: 0.6, hy: 0.52 },
        { ...tenir(0.75, [0.68, 0.1, -0.28, 1, 0, 0], pose), twist: -0.2, hy: 0.48 },
        tenir(0.7, [0.55, 0.12, -0.28, 1, 0, 0], pose));
    }
    // Face 4, le dos de la croûte : de bas en haut, et il revient.
    quart(0.67, 0.75, 0);
    coup(e, 0.77, 0.025, 0.035,
      tenir(0.7, [0.4, 0.12, -0.36, 0.9, -0.3, 0], pose),
      { ...tenir(0.1, [0.62, 0.86, -0.3, 0.55, 0.85, 0], pose), hy: 0.92 },
      tenir(-0.04, [0.3, 1.12, -0.34, -0.3, 0.95, 0], pose));
    // La croûte saute : revers à l'horizontale.
    coup(e, 0.86, 0.045, 0.04,
      { ...tenir(0.05, [0.3, 0.78, -0.08, 0.2, 0.2, 0.95], pose), twist: -0.5 },
      { ...tenir(0.2, [0.3, 0.76, -0.66, 0.85, 0.1, -0.5], pose), twist: 0.55, hy: 0.82, cri: 1 },
      tenir(0.18, [-0.2, 0.8, -0.62, -0.5, 0.2, -0.85], pose));
    e.cle(0.91, { cri: 0 });
    e.lame(0.93, 'L', 'office');
    replacer(e, 0.88, 0.995);
    serrer(e, 0.93);
  }),
  goujonnettes: geste({
    dur: 0.95, exact: true, prend: 'filet', finit: 'pain', sortie: 0.91,
    fx: { timbre: [6200, 400], gerbe: { forme: 'laniere', n: 1, couleurs: ['#fbe9d9', '#efd9c2'], motif: 'file' } },
  }, (e) => {
    e.lame(0.04, 'L', null);
    e.cle(0.08, { hy: 0.84, sourcils: -0.4, headP: 0.05, hx: 0.16, index: 0 });
    e.cle(0.09, { index: 1 }, 'lin');
    e.pas('L', 0.01, 0.1, 0.5, 0.17);
    for (let i = 0; i < 13; i++) {
      const t = 0.14 + i * 0.058;
      const k = i / 12;
      // La main gauche compte, levée devant ; elle monte avec le total.
      const compte: Vu = [0.3 - k * 0.1, 0.72 + k * 0.3 + (i % 2) * 0.03, 0.2, 0.2, 1, 0];
      coup(e, t, 0.028, 0.022,
        tenir(0.2, [0.36, 0.86, -0.42, 0.75, 0.65, 0], compte),
        tenir(0.34, [0.66, 0.4, -0.3, 0.95, -0.3, 0], compte),
        tenir(0.3, [0.56, 0.42, -0.34, 1, -0.1, 0], compte));
      // La tête compte avec lui : un hochement par lanière.
      e.cle(t, { headP: 0.28, hx: 0.16 - k * 0.4, hy: 0.84 - (i % 2) * 0.04 }, 'in');
      e.cle(t + 0.028, { headP: -0.2 }, 'out');
    }
    // Trois pas en arrière sans cesser de trancher.
    e.pas('R', 0.2, 0.31, -0.5, -0.19, 0.11).pas('L', 0.4, 0.51, 0.08, 0.17, 0.11).pas('R', 0.62, 0.73, -0.66, -0.19, 0.11).pas('L', 0.75, 0.85, -0.06, 0.17, 0.09);
    e.cle(0.9, { ...tenir(0.0, [-0.2, 0.8, -0.56, -0.7, 0.7, 0], [0.28, 1.04, 0.22, 0.1, 1, 0]), hy: 0.95, headP: -0.45, hx: -0.2, sourcils: 0.8 });
    e.cle(0.93, { index: 1 }).cle(0.94, { index: 0 }, 'lin');
    e.lame(0.95, 'L', 'office');
    e.cle(0.99, { hx: 0 });
    replacer(e, 0.89, 0.999, 'R');
    serrer(e, 0.91);
  }),
  quadriller: memeLame({
    dur: 0.9, prend: 'filet',
    fx: { timbre: [7000, 430], gerbe: { forme: 'miette', n: 2, couleurs: ['#8a5326', '#f6d9c0'] }, blocs: TRAITS },
  }, (e) => {
    e.lame(0.04, 'L', null);
    const equerre: Vu = [-0.24, 0.62, 0.44, -0.6, 0.7, 0.2];
    e.cle(0.08, { hy: 0.88, sourcils: -0.8, twist: 0.4, ...tenir(0.1, [-0.02, 1.08, -0.44, -0.5, 0.85, 0], equerre) });
    e.pas('L', 0.02, 0.12, 0.44, 0.2);
    // Première passe : six traits qui descendent à 45°, de plus en plus près.
    for (let i = 0; i < 6; i++) {
      const t = 0.14 + i * 0.05;
      const d = i * 0.025;
      coup(e, t, 0.027, 0.019,
        { ...tenir(0.04, [0.04 + d, 1.14 - d, -0.42, -0.1, 1, 0], equerre), twist: 0.6, hy: 0.93 },
        { ...tenir(0.4, [0.56 + d, 0.62 - d, -0.3, 0.72, 0.7, 0], equerre), twist: 0.05, hy: 0.76 },
        { ...tenir(0.58, [0.52 + d, 0.24, -0.24, 0.72, -0.7, 0], equerre), twist: -0.25, hy: 0.68 });
    }
    // Seconde passe, croisée : six traits qui remontent.
    for (let i = 0; i < 6; i++) {
      const t = 0.46 + i * 0.05;
      const d = i * 0.025;
      coup(e, t, 0.027, 0.019,
        { ...tenir(0.62, [0.14 + d, 0.14 + d, -0.46, 0.7, -0.7, 0], equerre), twist: 0.5, hy: 0.64 },
        { ...tenir(0.34, [0.6 + d, 0.6 + d, -0.3, 0.72, 0.7, 0], equerre), twist: 0, hy: 0.78 },
        { ...tenir(0.06, [0.42 + d, 1.06 + d, -0.28, 0.1, 1, 0], equerre), twist: -0.3, hy: 0.92 });
    }
    // La pose : un pas en arrière, cambré, le pouce levé à bout de bras, la lame en
    // pinceau derrière l'oreille, la tête penchée.
    e.pas('R', 0.72, 0.81, -0.5, -0.19, 0.1);
    e.cle(0.81, { ...tenir(-0.2, [-0.34, 0.82, -0.56, -0.55, 0.85, 0], [0.54, 0.8, 0.12, 0.05, 1, 0]), hy: 0.96, hx: -0.12, headP: -0.14, headR: 0.3, headY: -0.3, sourcils: 0.9, twist: 0.3, index: 0 });
    e.cle(0.82, { index: 1 }, 'lin');
    e.cle(0.9, { ...tenir(-0.2, [-0.36, 0.84, -0.56, -0.55, 0.85, 0], [0.54, 0.82, 0.12, 0.05, 1, 0]), headR: 0.3 });
    e.cle(0.905, { index: 0 }, 'lin');
    e.lame(0.91, 'L', 'office');
    e.cle(0.97, { headR: 0, hx: 0 });
    replacer(e, 0.88, 0.995, 'R');
  }),
};
