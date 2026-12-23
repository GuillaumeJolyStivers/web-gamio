// Gestes qui partent du filet de sole.

import { bras, geste, vrille, type NoeActionDef } from './noe-briques';

export const gestes: Record<string, NoeActionDef> = {
  // Tour complet : deux pirouettes sautées, lames à plat tout autour.
  jardiniere: geste({ dur: 0.95, prend: 'filet', finit: 'petit', sortie: 0.9, lame: 'econome' }, (e) => {
    e.cle(0.11, { hy: 0.66, twist: 0.7, sourcils: -0.6 });
    for (const t of [0.05, 0.9]) e.cle(t, { ...bras('r', [0.12, 0.54, -0.6, 0.35, 0, -0.94]), ...bras('l', [0.12, 0.62, -0.58, 0.3, 0, -0.95]) });
    for (const [a, b] of [[0.14, 0.44], [0.52, 0.82]]) {
      vrille(e, a, b);
      for (let i = 0; i < 6; i++) e.hits.push(a + (b - a) * (0.12 + i * 0.15));
    }
    e.cle(0.48, { hy: 0.68 });
  }),
  // Il saute, plonge la lame la première, puis ébarbe aux ciseaux.
  habiller: geste({ dur: 1.0, prend: 'filet', finit: 'desosseur', sortie: 0.88 }, (e) => {
    e.cle(0.1, { hy: 0.62, lean: 0.75, sourcils: -0.8, ...bras('r', [-0.1, 0.4, -0.45, 0.7, -0.6, 0]), ...bras('l', [-0.15, 0.45, 0.45, 0.4, -0.8, 0]) });
    e.cle(0.14, { rootY: 0, aLy: 0, aRy: 0 });
    e.cle(0.28, { rootY: 0.95, hy: 0.86, lean: 0.1, aLy: 0.36, aRy: 0.24, ...bras('r', [0.2, 1.1, -0.3, 0.45, -0.89, 0]), ...bras('l', [-0.1, 0.8, 0.55, -0.5, 0.3, 0.8]) }, 'out');
    e.cle(0.42, { rootY: 0, hy: 0.58, lean: 0.95, aLy: 0, aRy: 0, cri: 1, ...bras('r', [0.52, 0.34, -0.2, 0.55, -0.83, 0]) }, 'in');
    e.hits.push(0.42);
    e.lame(0.48, 'L', 'ciseaux');
    e.cle(0.5, { cri: 0, hy: 0.66 });
    for (let i = 0; i < 4; i++) {
      const t = 0.56 + i * 0.075;
      e.cle(t - 0.04, bras('l', [0.3, 0.95 - i * 0.04, 0.16, 0.7, 0.7, -0.1]));
      e.cle(t, { ...bras('l', [0.54, 0.72 - i * 0.04, 0.06, 0.95, 0.15, -0.2]), twist: -0.3 - (i % 2) * 0.15 }, 'in');
      e.hits.push(t);
    }
    e.lame(0.87, 'L', 'office');
    e.cle(0.84, { hy: 0.74 });
  }),
};
