// Famille C, « Travail en main » : debout, l'aliment dans la main gauche, c'est le
// poignet qui tourne (COUPS.md §4.1).

import { geste, mains, replacer, vu, type NoeActionDef } from './noe-briques';

export const gestes: Record<string, NoeActionDef> = {
  // Une croix sur le dessus, puis la peau tirée à deux doigts très haut.
  monder: geste({
    dur: 0.85, exact: true, prend: 'petit', finit: 'eminceur', sortie: 0.87, outil: 'office',
    fx: {
      timbre: [5600, 360],
      gerbe: { forme: 'petale', n: 2, couleurs: ['#ffb51f', '#ff9d14'], envers: '#fff3bd', motif: 'petales', duree: 0.9 },
      aliment: { teinte: '#ffb51f', t0: 0.09, t1: 0.95 },
      liens: [{ de: 0.55, a: 0.86, p0: 'mainL', p1: 'mainR', couleurs: ['#ffb51f', '#ffc94a'], epaisseur: 0.05, fleche: -0.06 }],
    },
  }, (e) => {
    const L = 0.08;
    const tient = vu(L, 0.46, 0.5, -0.1, 0.1, 1, 0);
    e.cle(0.08, { hy: 0.92, lean: L, headP: 0.2, sourcils: -0.4, twist: 0.2 });
    e.pas('L', 0.01, 0.09, 0.14, 0.18).pas('R', 0.03, 0.11, -0.1, -0.16);
    // La croix : deux traits de haut en bas, deux en travers.
    const croix: [number, number, number, number][] = [[0.34, 0.9, 0.34, 0.6], [0.4, 0.92, 0.4, 0.58], [0.2, 0.74, 0.52, 0.74], [0.2, 0.68, 0.54, 0.68]];
    croix.forEach(([x0, y0, x1, y1], i) => {
      const t = 0.17 + i * 0.09;
      mains(e, t - 0.045, vu(L, x0 - 0.06, y0, -0.36, 0.7, -0.6, 0.3), tient);
      mains(e, t, vu(L, x1, y1, -0.3, 0.75, -0.6, 0.3), tient, {}, 'in');
      e.hits.push(t);
    });
    // Quatre tirettes : la main monte, redescend saisir, remonte plus haut.
    for (let i = 0; i < 4; i++) {
      const t = 0.58 + i * 0.075;
      mains(e, t - 0.04, vu(L, 0.36, 0.72, -0.28, 0.3, -0.95, 0), tient, { headP: 0.15 });
      mains(e, t, vu(L, 0.12 - i * 0.05, 1.12 + i * 0.05, -0.42, -0.3, 0.95, 0), tient, { headP: -0.3, lean: -0.04, twist: 0.35 }, 'out');
      e.hits.push(t);
    }
    e.lame(0.93, 'L', 'office');
    replacer(e, 0.86, 0.99);
  }),

  // Le nez sur l'ouvrage, la langue tirée, il pique des étoiles.
  historier: geste({
    dur: 0.9, exact: true, prend: 'petit', finit: 'desosseur', sortie: 0.9, outil: 'bec',
    fx: {
      timbre: [8200, 640],
      gerbe: { forme: 'etincelle', n: 7, couleurs: ['#fff3b0', '#ffd84a'], motif: 'etoile', duree: 0.4 },
      aliment: { teinte: '#ff8fb0', t0: 0.09, t1: 0.95, k: 0.85 },
    },
  }, (e) => {
    const L = 0.82;
    const tient = vu(L, 0.8, 0.44, -0.1, 0.1, 1, 0);
    e.cle(0.09, { hy: 0.72, hx: -0.14, lean: L, headP: -0.45, headR: 0.34, headY: 0.2, sourcils: 0.6, langue: 1, twist: 0.15 });
    e.lame(0.04, 'L', null);
    e.pas('L', 0.01, 0.1, 0.24, 0.14).pas('R', 0.04, 0.13, -0.1, -0.14);
    for (let i = 0; i < 9; i++) {
      const t = 0.17 + i * 0.076;
      const a = i * 2.513;
      // Les pointes de l'étoile, l'une après l'autre.
      const x = 0.54 + Math.cos(a) * 0.2, y = 0.6 + Math.sin(a) * 0.22;
      mains(e, t - 0.038, vu(L, x - 0.14, y + 0.1, -0.34, 0.8, -0.5, 0.3), tient);
      mains(e, t, vu(L, x, y, -0.26, 0.85, -0.3, 0.35), tient, { headR: 0.34 - (i % 3) * 0.05, hy: 0.72 - (i % 2) * 0.02 }, 'in');
      e.hits.push(t);
    }
    e.cle(0.87, { langue: 0, headR: 0, headY: -0.1, lean: 0.4, hx: 0 });
    e.lame(0.93, 'L', 'office');
    replacer(e, 0.86, 0.99);
  }),

  // Le citron en bas, de grands traits vers soi, puis le ruban claqué au-dessus de
  // la tête.
  zester: geste({
    dur: 0.8, exact: true, prend: 'petit', finit: 'filet', sortie: 0.88, outil: 'canneleur',
    fx: {
      timbre: [7600, 470],
      gerbe: { forme: 'zeste', n: 3, couleurs: ['#ffe14a', '#f7f0c8'], motif: 'spirale', duree: 0.55 },
      aliment: { teinte: '#ffe23c', t0: 0.09, t1: 0.95, k: 0.8 },
      liens: [{ de: 0.7, a: 0.85, p0: 'mainL', p1: 'mainR', couleurs: ['#ffe14a', '#f2c11e'], epaisseur: 0.03, fleche: 0.16, segments: 14 }],
    },
  }, (e) => {
    const L = 0.2;
    const tient = vu(L, 0.5, 0.26, -0.12, 0.2, 1, 0);
    e.cle(0.08, { hy: 0.84, lean: L, headP: 0.25, twist: 0.25, sourcils: -0.3 });
    e.lame(0.04, 'L', null);
    e.pas('L', 0.01, 0.09, 0.34, 0.16).pas('R', 0.03, 0.11, -0.28, -0.18);
    for (let i = 0; i < 10; i++) {
      const t = 0.14 + i * 0.056;
      mains(e, t - 0.028, vu(L, 0.7, 0.86, -0.34, -0.1, -0.98, 0.2), tient, { hx: 0.06, lean: 0.26, twist: -0.1 });
      mains(e, t, vu(L, -0.12, 0.2, -0.5, 0.92, -0.3, 0.25), tient, { hx: -0.08, lean: 0.12, twist: 0.55 }, 'in');
      e.hits.push(t);
    }
    // Le coup de fouet : tout le corps se déplie.
    mains(e, 0.68, vu(0.4, 0.55, 0.3, -0.3, 0.8, -0.5, 0.2), tient, { lean: 0.4, hy: 0.7 });
    mains(e, 0.76, vu(-0.18, -0.1, 1.28, -0.45, -0.6, 0.8, 0), tient, { lean: -0.18, hy: 0.96, hx: -0.08, headP: -0.35, twist: 0.6, cri: 1 }, 'out');
    e.hits.push(0.76);
    e.cle(0.82, { cri: 0 });
    e.lame(0.93, 'L', 'office');
    replacer(e, 0.86, 0.99);
  }),

  // Le légume à bout de bras, l'économe qui file dessus : une fontaine de copeaux.
  copeaux: geste({
    dur: 0.9, exact: true, prend: 'petit', finit: 'pain', sortie: 0.87, outil: 'econome',
    fx: {
      timbre: [6000, 340],
      gerbe: { forme: 'copeau', n: 3, couleurs: ['#f2862b', '#f3ead2', '#ffb45e'], motif: 'fontaine', duree: 0.75 },
      aliment: { teinte: '#ffa347', t0: 0.09, t1: 0.95, quarts: true },
    },
  }, (e) => {
    const L = -0.1;
    const tient = vu(L, 0.76, 0.76, -0.14, 0.9, 0.4, 0);
    e.cle(0.09, { hy: 0.93, lean: L, headP: -0.05, hx: 0.08, sourcils: -0.6, twist: 0.1, lyc: -1 });
    e.lame(0.04, 'L', null);
    e.pas('L', 0.01, 0.1, 0.36, 0.15).pas('R', 0.04, 0.13, -0.36, -0.2);
    for (let i = 0; i < 12; i++) {
      const t = 0.15 + i * 0.057;
      const y = 0.86 + (i % 3) * 0.04;
      // Le bras droit tendu lui aussi : de près de l'épaule jusqu'au légume.
      mains(e, t - 0.03, vu(L, 0.2, y - 0.06, -0.34, 0.85, 0.5, 0.2), tient, { hx: 0.03 }, 'lin');
      mains(e, t, vu(L, 0.66, y + 0.12, -0.28, 0.8, 0.55, 0.25), tient, { hx: 0.11, hy: 0.93 - (i % 2) * 0.03 }, 'in');
      e.hits.push(t);
    }
    e.cle(0.84, { hx: 0, lean: 0.3, lyc: -0.9 });
    e.lame(0.85, 'L', 'office');
    replacer(e, 0.84, 0.99);
  }),

  // Accroupi, le coquillage au creux de la taille : il pique, tourne le poignet,
  // « clac », la noix saute et il la cueille dans sa paume.
  noix: geste({
    dur: 0.85, exact: true, prend: 'desosseur', finit: 'petit', sortie: 0.9, outil: 'huitres',
    fx: {
      timbre: [3800, 700],
      gerbe: { forme: 'miette', n: 3, couleurs: ['#d9d2c4', '#f3ead2'], elan: [0.8, 1.6, -0.6], duree: 0.4 },
      aliment: { teinte: '#b9b4c4', t0: 0.09, t1: 0.95, coquille: true },
      blocs: [{
        ancre: 'mainL', forme: 'noix', taille: [0.21, 0.2, 0.21], couleur: '#fff6e8',
        cles: [[0.64, 0.02, 0.22, 0, 0], [0.71, -0.02, 0.85, -0.1, 3], [0.79, 0.0, 0.14, -0.05, 6.28], [0.9, 0.0, 0.14, -0.05, 6.28]],
      }],
    },
  }, (e) => {
    const L = 0.12;
    const tient = vu(L, 0.5, 0.2, -0.1, 0.2, 1, 0);
    e.cle(0.1, { hy: 0.42, lean: L, headP: 0.3, sourcils: -0.8, twist: 0.3 });
    e.lame(0.04, 'L', null);
    e.pas('L', 0.01, 0.11, 0.46, 0.34, 0.12).pas('R', 0.03, 0.13, -0.42, -0.34, 0.1);
    for (let i = 0; i < 4; i++) {
      const t = 0.2 + i * 0.12;
      // Le coude part haut sur le côté, puis le poignet vrille dans la coquille.
      mains(e, t - 0.06, vu(L, 0.16, 0.56, -0.54, 0.6, -0.8, 0.1), tient, { side: 0.12 });
      mains(e, t - 0.012, vu(L, 0.36, 0.34, -0.3, 0.7, -0.7, 0.2), tient, {}, 'in');
      mains(e, t + 0.025, vu(L, 0.4, 0.32, -0.3, 0.95, 0.3, -0.4), tient, { side: -0.12, twist: 0.05 });
      e.hits.push(t);
    }
    // Clac : le bras s'ouvre derrière, la paume passe sous la noix.
    mains(e, 0.68, vu(-0.1, -0.35, 0.86, -0.55, -0.8, 0.5, -0.2), vu(0.1, 0.42, 0.24, -0.04, 0.9, 0.1, 0), { lean: 0.05, hy: 0.62, headP: -0.45, twist: 0.7, side: 0 }, 'out');
    e.hits.push(0.68);
    mains(e, 0.8, vu(0.2, -0.3, 0.6, -0.52, -0.7, 0.5, -0.2), vu(0.2, 0.36, 0.34, -0.06, 0.9, 0.3, 0), { headP: 0.1, hy: 0.56 });
    e.lame(0.93, 'L', 'office');
    replacer(e, 0.86, 0.99);
  }),
};
