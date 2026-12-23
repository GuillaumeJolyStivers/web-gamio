// Gestes qui partent de l'éminceur.

import { enchaine, geste, rafale, replacer, type NoeActionDef } from './noe-briques';

export const gestes: Record<string, NoeActionDef> = {
  // Coupes en biais, deux fois plus vite que l'œil, en avançant d'un grand pas.
  sifflets: geste({ dur: 0.85, prend: 'eminceur', finit: 'filet', sortie: 0.83 }, (e) => {
    e.cle(0.1, { hy: 0.78, sourcils: -0.8 });
    e.pas('L', 0.04, 0.2, 0.52);
    enchaine(e, [[0.18, 'r', 'biais'], [0.29, 'l', 'biais'], [0.4, 'r', 'revers'], [0.5, 'l', 'revers'], [0.61, 'r', 'biais', 1.3], [0.7, 'l', 'fauche']]);
    e.pas('R', 0.3, 0.46, -0.06);
    replacer(e, 0.76, 0.97, 'R');
  }),
  // Des rubans : bas sur ses jambes, les deux lames hachent très serré.
  chiffonnade: geste({ dur: 0.8, prend: 'eminceur', finit: 'petit', sortie: 0.83 }, (e) => {
    e.cle(0.1, { hy: 0.72, sourcils: -0.9, headP: -0.3 }).pas('L', 0.02, 0.14, 0.4, 0.22).pas('R', 0.06, 0.18, -0.26, -0.24);
    rafale(e, 0.17, 0.73, 10, { coup: 'menu', force: (i) => 1 + i * 0.03, av: 0.05, ap: 0.035 });
    for (let i = 0; i < 6; i++) e.cle(0.17 + i * 0.11, { hy: 0.72 + (i % 2) * 0.035, hz: (i % 2 ? 1 : -1) * 0.05 });
    replacer(e, 0.8, 0.98);
  }),
};
