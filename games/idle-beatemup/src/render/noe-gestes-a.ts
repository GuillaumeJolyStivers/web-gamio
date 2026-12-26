// Famille A, « Billot » : bas, mains serrées, rafale sur la planche (COUPS.md §4.1).

import { geste, mains, replacer, vu, type NoeActionDef } from './noe-briques';

export const gestes: Record<string, NoeActionDef> = {
  // Très ramassé sur la planche : la main gauche en griffe recule à chaque coup et la
  // lame la suit, quatorze petits chocs verticaux.
  julienne: geste({
    dur: 0.9, exact: true, prend: 'eminceur', finit: 'petit', sortie: 0.9,
    fx: { timbre: [7400, 430], gerbe: { forme: 'laniere', n: 2, couleurs: ['#7cb83c', '#f2862b', '#eef5d8'], elan: [0.5, 1.3, -0.5], duree: 0.45 } },
  }, (e) => {
    const L = 0.98;
    e.cle(0.08, { hy: 0.44, lean: L, headP: -0.25, headR: 0.1, sourcils: -0.9, twist: 0.2 });
    e.pas('L', 0.01, 0.09, 0.4, 0.3, 0.1).pas('R', 0.04, 0.12, -0.4, -0.3, 0.1);
    e.lame(0.04, 'L', null);
    for (let i = 0; i < 14; i++) {
      const t = 0.13 + i * 0.052;
      const x = 0.66 - i * 0.02;
      // Armé haut, choc à plat sur la planche ; la griffe est juste devant le fil.
      mains(e, t - 0.028, vu(L, x - 0.16, 0.34, -0.36, 0.62, 0.2, 0.76), vu(L, x + 0.22, 0.04, -0.24, 0.4, -0.9, 0), { hz: (i % 2) * 0.02 });
      mains(e, t, vu(L, x - 0.14, 0.05, -0.36, 0.66, -0.12, 0.74), vu(L, x + 0.2, -0.02, -0.24, 0.4, -0.9, 0), { hy: 0.42 + (i % 2) * 0.02 }, 'in');
      e.hits.push(t);
    }
    e.cle(0.87, { hy: 0.8, lean: 0.45, headR: 0 });
    e.lame(0.93, 'L', 'office');
    replacer(e, 0.86, 0.99);
  }),

  // La pointe tenue de la main gauche, le manche qui monte et descend en arc : un
  // grand mouvement de bascule à deux mains sur un seul couteau.
  concasser: geste({
    dur: 0.9, exact: true, prend: 'eminceur', finit: 'pain', sortie: 0.86,
    fx: { timbre: [2300, 130], gerbe: { forme: 'miette', n: 6, couleurs: ['#ffb51f', '#7cb83c', '#f3ead2'], elan: [0.4, 1.8, -0.6], duree: 0.5 } },
  }, (e) => {
    const L = 0.06;
    e.cle(0.09, { hy: 0.93, lean: L, headP: 0.25, sourcils: -0.6 });
    e.pas('L', 0.01, 0.1, 0.24, 0.24).pas('R', 0.04, 0.13, -0.2, -0.24);
    e.lame(0.05, 'L', null);
    const pointe = vu(L, 0.52, 0.34, -0.16, 0.2, -1, 0);
    for (let i = 0; i < 7; i++) {
      const t = 0.17 + i * 0.094;
      const z = -0.4 + (i % 4) * 0.06;
      // Grand arc : le manche monte à hauteur du visage, puis claque à la taille.
      mains(e, t - 0.05, vu(L, 0.16, 1.02, z, 0.47, -0.88, -z), pointe, { twist: 0.35 - (i % 4) * 0.16, hy: 0.98, lean: -0.04 });
      mains(e, t, vu(L, -0.1, 0.34, z, 1, 0, -z), pointe, { twist: 0.3 - (i % 4) * 0.16, hy: 0.86, lean: 0.16 }, 'in');
      e.hits.push(t);
    }
    e.cle(0.82, { hy: 0.86, twist: 0.2, lean: 0.2 });
    e.lame(0.84, 'L', 'office');
    replacer(e, 0.85, 0.99);
  }),

  // Un genou à terre : il scie à l'horizontale, puis quadrille en croix.
  croutons: geste({
    dur: 0.95, exact: true, prend: 'pain', finit: 'pain', sortie: 0.9,
    fx: {
      timbre: [1700, 240],
      gerbe: { forme: 'crouton', n: 2, couleurs: ['#d99a3e', '#f2cf80', '#a8661f'], elan: [0.15, 3.1, -0.5], duree: 0.7 },
    },
  }, (e) => {
    const L = 0.45;
    // Le genou droit au sol : le pied part loin derrière, les hanches tombent.
    e.pas('L', 0.01, 0.11, 0.38, 0.18).pas('R', 0.03, 0.13, -0.52, -0.2);
    e.cle(0.12, { hy: 0.5, lean: L, headP: 0.05, sourcils: -0.5, pR: -0.9 });
    const tient = vu(L, 0.66, 0.24, -0.06, 0.6, -0.8, 0);
    e.lame(0.05, 'L', null);
    for (let i = 0; i < 6; i++) {
      const t = 0.17 + i * 0.062;
      // Va-et-vient à plat : toute la longueur de la lame passe.
      mains(e, t - 0.03, vu(L, 0.04, 0.34 - i * 0.02, -0.34, 0.98, 0, 0.2), tient, {}, 'lin');
      mains(e, t, vu(L, 0.5, 0.3 - i * 0.02, -0.34, 0.98, -0.08, 0.2), tient, { hx: 0.06, hy: 0.5 }, 'in');
      mains(e, t + 0.012, vu(L, 0.5, 0.3 - i * 0.02, -0.34, 0.98, -0.08, 0.2), tient, { hx: -0.03 });
      e.hits.push(t);
    }
    for (let i = 0; i < 6; i++) {
      const t = 0.56 + i * 0.056;
      const k = i % 2 ? -1 : 1;
      // Quadrillage : de haut, une diagonale puis l'autre.
      mains(e, t - 0.028, vu(L, 0.3 - k * 0.14, 0.8, -0.36, 0.55 * k + 0.2, -0.75, 0.2), tient);
      mains(e, t, vu(L, 0.34 + k * 0.14, 0.32, -0.34, 0.55 * k + 0.3, -0.75, 0.2), tient, { twist: 0.2 + k * 0.25, hy: 0.48 }, 'in');
      e.hits.push(t);
    }
    e.lame(0.88, 'L', 'office');
    e.cle(0.9, { hy: 0.74, pR: 0, twist: 0.2 });
    replacer(e, 0.88, 0.99, 'R');
  }),

  // Debout, deux petites lames : un zigzag, les épaules suivent d'un côté puis de
  // l'autre, et il sautille en profondeur.
  dentsDeLoup: geste({
    dur: 0.8, exact: true, prend: 'petit', finit: 'petit', sortie: 0.9, outil: 'office', lame: 'bec',
    fx: { timbre: [6600, 520], gerbe: { forme: 'tranche', n: 1, couleurs: ['#e8d24a', '#8fcf52'], motif: 'zigzag', duree: 0.35 } },
  }, (e) => {
    const L = 0.16;
    e.cle(0.08, { hy: 0.9, lean: L, headP: -0.2, sourcils: -0.7 });
    e.lame(0.03, 'L', 'econome');
    for (let i = 0; i < 10; i++) {
      const t = 0.12 + i * 0.075;
      const d = i % 2 === 0;
      const haut = vu(L, 0.46, 0.92, -0.3, 0.75, 0.66, 0.1), bas = vu(L, 0.52, 0.26, -0.3, 0.8, -0.6, 0.1);
      const arme = vu(L, 0.12, 0.6, -0.5, 0.9, 0, -0.2);
      mains(e, t - 0.036, d ? arme : null, d ? null : arme, {}, 'lin');
      mains(e, t, d ? haut : bas, d ? bas : haut, { twist: d ? -0.55 : 0.75, side: d ? 0.22 : -0.22, hz: d ? 0.14 : -0.14, hy: d ? 0.92 : 0.8 }, 'in');
      e.hits.push(t);
      // Les appuis suivent les épaules, en sautillant.
      if (i % 2 === 1) e.pas(i % 4 === 1 ? 'L' : 'R', t, Math.min(0.9, t + 0.09), i % 4 === 1 ? 0.34 : -0.3, i % 4 === 1 ? 0.3 : -0.32, 0.12);
    }
    e.cle(0.86, { side: 0, hz: 0, twist: 0.2, hy: 0.84 });
    e.lame(0.93, 'L', 'office');
    replacer(e, 0.86, 0.99);
  }),
};
