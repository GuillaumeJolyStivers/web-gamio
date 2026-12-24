// Gestes qui partent du couteau à pain.

import { bras, geste, rafale, replacer, type NoeActionDef } from './noe-briques';

export const gestes: Record<string, NoeActionDef> = {
  // Gros dés : le couteau à pain à pleine volée, on entend le billot.
  mirepoix: geste({ dur: 0.92, prend: 'pain', finit: 'eminceur', sortie: 0.89 }, (e) => {
    e.cle(0.08, { hy: 0.9, sourcils: -0.7 }).pas('L', 0.04, 0.18, 0.46);
    rafale(e, 0.2, 0.8, 5, { coup: ['hache', 'revers', 'hache', 'fauche', 'hache'], mains: ['r'], force: (i) => [1.2, 1, 1, 1, 1.4][i], av: 0.1, ap: 0.05 });
    for (const t of [0.2, 0.5, 0.8]) e.cle(t - 0.08, { hy: 0.92 }).cle(t + 0.01, { hy: 0.7 }, 'in');
    e.cle(0.12, bras('l', [0.18, 0.6, 0.44, 0.2, 0.3, 0.93])).cle(0.8, bras('l', [-0.05, 0.62, 0.52, -0.5, 0.4, 0.75]));
    e.pas('L', 0.86, 0.98, 0.3);
  }),
  // Au ras du sol : presque assis, il balaie les chevilles de tout le monde.
  paysanne: geste({ dur: 0.9, prend: 'pain', finit: 'eminceur', sortie: 0.85 }, (e) => {
    e.cle(0.12, { hy: 0.56, sourcils: -0.6 }).pas('L', 0.02, 0.16, 0.44, 0.3).pas('R', 0.04, 0.18, -0.34, -0.3);
    rafale(e, 0.2, 0.725, 8, { coup: 'ras', av: 0.07, ap: 0.05 }).forEach((t, i) => e.cle(t, { hz: (i % 2 ? -1 : 1) * 0.09, hy: 0.56 + (i % 2) * 0.03 }));
    e.cle(0.84, { hy: 0.72 });
    replacer(e, 0.82, 0.99);
  }),
};
