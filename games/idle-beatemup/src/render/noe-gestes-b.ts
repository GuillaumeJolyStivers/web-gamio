// Famille B, « Grande passe » : pas glissé, lame à plat, long arc (COUPS.md §4.1).

import { geste, mains, replacer, vu, type NoeActionDef } from './noe-briques';

export const gestes: Record<string, NoeActionDef> = {
  // Trois petits bonds en avant, un long tranché à chaque élan ; les rondelles
  // restent en file derrière lui.
  rouelles: geste({
    dur: 0.9, exact: true, prend: 'eminceur', finit: 'filet', sortie: 0.87,
    fx: { timbre: [4200, 260], gerbe: { forme: 'rondelle', n: 1, couleurs: ['#f2862b', '#ffb45e'], motif: 'file', duree: 1.2 } },
  }, (e) => {
    const L = 0.36;
    e.cle(0.07, { hy: 0.8, lean: L, sourcils: -0.6 });
    for (let b = 0; b < 3; b++) {
      const t0 = 0.08 + b * 0.21;
      const x = 0.14 * (b + 1);
      // Le bond : les deux pieds glissent ensemble vers l'avant.
      e.pas('L', t0, t0 + 0.11, 0.26 + x, 0.19, 0.13).pas('R', t0 + 0.02, t0 + 0.13, -0.3 + x, -0.21, 0.1);
      e.cle(t0, { hx: x - 0.14 }).cle(t0 + 0.12, { hx: x, hy: 0.9 }).cle(t0 + 0.2, { hy: 0.74 });
      for (let k = 0; k < 3; k++) {
        const t = t0 + 0.07 + k * 0.062;
        // Long arc à plat : de loin derrière à loin devant.
        mains(e, t - 0.04, vu(L, -0.3, 0.6 + k * 0.08, -0.56, -0.7, 0.2, -0.6), vu(L, -0.34, 0.44, -0.4, -0.9, -0.2, -0.3), { twist: 0.8 }, 'io');
        mains(e, t, vu(L, 0.64, 0.5 - k * 0.05, -0.24, 0.97, -0.2, 0.15), vu(L, -0.4, 0.62, -0.45, -0.85, 0.4, -0.3), { twist: -0.45 }, 'in');
        e.hits.push(t);
      }
    }
    e.cle(0.76, { hx: 0.34, hy: 0.84 });
    e.pas('R', 0.74, 0.86, -0.24, -0.19, 0.12).pas('L', 0.82, 0.96, 0.3, 0.17, 0.16);
    e.cle(0.96, { hx: 0 });
  }),

  // Un tour complet sur le pied gauche, le bras tendu à hauteur de tête : toute la
  // mêlée y passe.
  araser: geste({
    dur: 0.95, exact: true, prend: 'pain', finit: 'desosseur', sortie: 0.9,
    fx: { timbre: [2000, 180], gerbe: { forme: 'tranche', n: 3, couleurs: ['#8fcf52', '#eef5d8', '#4e9e34'], elan: [0.6, 2.2, -0.5], duree: 0.6 } },
  }, (e) => {
    const bras = [0.04, 0.86, -0.82, 0.12, 0.04, -1] as const;
    const autre = [-0.1, 0.8, -0.8, -0.2, 0.2, -0.95] as const;
    // Élan : le corps se visse, puis pivote d'un bloc sur le pied d'appui.
    e.pas('L', 0.02, 0.13, 0.0, 0.03, 0.07);
    e.cle(0.15, { hy: 0.84, lean: 0.12, twist: 0.85, sourcils: -0.8, yaw: 0, aRy: 0, aRx: -0.24, aRz: -0.19 });
    mains(e, 0.14, [-0.3, 0.9, -0.6, -0.8, 0.1, -0.5], [0.45, 0.7, -0.3, 0.9, 0.2, -0.2]);
    mains(e, 0.22, [...bras], [...autre], { twist: 0.1 });
    e.cle(0.24, { aRy: 0.42, aRx: -0.36, aRz: -0.28, pR: -0.7, hy: 0.9 });
    e.cle(0.22, { yaw: 0 }).cle(0.74, { yaw: Math.PI * 2 }, 'io');
    mains(e, 0.74, [...bras], [...autre], { twist: -0.2, hy: 0.88 });
    for (let i = 0; i < 7; i++) e.hits.push(0.27 + i * 0.075);
    mains(e, 0.8, [0.55, 0.8, 0.02, 0.6, 0.0, 0.8], [-0.35, 0.75, -0.55, -0.8, 0.2, -0.5], { twist: -0.65, lean: 0.3 }, 'out');
    e.cle(0.84, { aRy: 0, pR: 0, aRx: -0.24, aRz: -0.19, hy: 0.74 }, 'in');
    e.pas('L', 0.86, 0.98, 0.3, 0.17);
  }),

  // Couché en fente, la lame presque parallèle au sol : de longues escalopes, le bras
  // libre levé derrière comme un escrimeur.
  escaloper: geste({
    dur: 0.9, exact: true, prend: 'filet', finit: 'eminceur', sortie: 0.87,
    fx: { timbre: [5000, 300], gerbe: { forme: 'tranche', n: 2, couleurs: ['#fdf1e0', '#f3e2c6'], elan: [1.6, 0.9, -0.4], duree: 0.6 } },
  }, (e) => {
    const L = 0.95;
    e.pas('L', 0.01, 0.11, 0.62, 0.34, 0.1).pas('R', 0.03, 0.13, -0.5, -0.26, 0.05);
    e.cle(0.12, { hy: 0.52, lean: 0.82, side: 0.3, headP: -0.55, headR: -0.15, sourcils: -0.7, lyc: 0.4 });
    const libre = vu(L, -0.3, 0.9, -0.34, -0.55, 0.83, -0.1);
    e.lame(0.05, 'L', null);
    for (let i = 0; i < 7; i++) {
      const t = 0.17 + i * 0.093;
      // Du pied arrière au-delà du genou avant, au ras de la planche.
      mains(e, t - 0.05, vu(L, -0.2, 0.2 + (i % 2) * 0.06, -0.62, 0.8, 0.02, -0.6), libre, { twist: 0.75, hx: -0.1 });
      mains(e, t, vu(L, 0.82, 0.04 + (i % 2) * 0.05, -0.34, 0.99, -0.02, 0.15), libre, { twist: -0.25, hx: 0.18 }, 'in');
      mains(e, t + 0.018, vu(L, 0.84, 0.1, -0.28, 0.96, 0.12, 0.25), libre);
      e.hits.push(t);
    }
    e.cle(0.83, { hy: 0.66, side: 0, headR: 0, hx: 0 });
    e.lame(0.86, 'L', 'office');
    replacer(e, 0.83, 0.99, 'R');
  }),

  // Il coince le bout du pied et tire en reculant, trois secousses puis l'arrachée.
  depouiller: geste({
    dur: 0.85, exact: true, prend: 'filet', finit: 'petit', sortie: 0.9,
    fx: {
      timbre: [3100, 190],
      gerbe: { forme: 'laniere', n: 3, couleurs: ['#cfd8de', '#9fb4c4'], elan: [-1.8, 2.0, -0.4], duree: 0.6 },
      liens: [{ de: 0.2, a: 0.72, p0: 'piedR', p1: 'mainL', couleurs: ['#c9d6e0', '#93a9bb'], epaisseur: 0.055, fleche: 0.04 }],
    },
  }, (e) => {
    // Le pied droit avance et écrase le bout de la peau.
    e.pas('R', 0.01, 0.13, 0.46, -0.14, 0.2);
    e.lame(0.04, 'L', null);
    mains(e, 0.17, vu(0.8, 0.62, 0.12, -0.32, 0.9, -0.4, 0.2), vu(0.8, 0.6, 0.06, -0.06, 0.4, -0.9, 0), { hy: 0.56, lean: 0.8, sourcils: -0.9, headP: 0.0 });
    const tire: [number, number, number][] = [[0.22, 0.34, 0.45], [0.42, 0.0, 0.12], [0.62, -0.22, -0.16]];
    tire.forEach(([t, x, lean], i) => {
      // La main gauche tire la peau en remontant ; la lame reste en dessous.
      mains(e, t, vu(lean, 0.55 - i * 0.06, 0.2 + i * 0.04, -0.34, 0.95, -0.2, 0.2), vu(lean, x - 0.1, 0.5 + i * 0.12, -0.12, 0.2, 0.98, 0), { lean, hx: -0.08 - i * 0.08, hy: 0.6 + i * 0.07, twist: -0.1 - i * 0.2 });
      mains(e, t + 0.08, vu(lean, 0.6 - i * 0.06, 0.24, -0.34, 0.95, -0.2, 0.2), vu(lean, x, 0.48 + i * 0.12, -0.12, 0.2, 0.98, 0));
      e.hits.push(t + 0.02);
    });
    e.pas('L', 0.34, 0.5, -0.02, 0.2, 0.1);
    mains(e, 0.74, vu(-0.4, 0.3, 0.7, -0.5, 0.7, 0.6, -0.3), vu(-0.4, -0.55, 1.05, -0.3, -0.7, 0.7, 0), { lean: -0.4, hx: -0.34, hy: 0.86, cri: 1, headP: 0.1, twist: -0.75 }, 'out');
    e.hits.push(0.74);
    e.cle(0.8, { cri: 0 });
    e.lame(0.86, 'L', 'office');
    e.pas('R', 0.74, 0.88, -0.24, -0.19, 0.14).pas('L', 0.84, 0.98, 0.3, 0.17, 0.1);
    e.cle(0.98, { hx: 0 });
  }),
};
