// Gestes qui partent du désosseur.

import { bras, geste, rafale, replacer, type NoeActionDef } from './noe-briques';

export const gestes: Record<string, NoeActionDef> = {
  // Piqués droits, en fente d'escrimeur, de plus en plus profonde.
  batonnets: geste({ dur: 0.85, prend: 'desosseur', finit: 'pain', sortie: 0.85 }, (e) => {
    e.cle(0.1, { hy: 0.76, sourcils: -0.9 }).pas('L', 0.03, 0.17, 0.56);
    rafale(e, 0.17, 0.73, 9, { coup: 'estoc', force: (i) => 0.8 + i * 0.06, av: 0.06, ap: 0.04 });
    e.cle(0.45, { hy: 0.72, hx: 0.1 }).cle(0.75, { hy: 0.67, hx: 0.16 });
    e.pas('R', 0.42, 0.56, -0.08);
    replacer(e, 0.78, 0.97, 'R');
  }),
  // Peler à vif : il arrache de grands rubans loin du corps, jambes très écartées,
  // buste cambré, tête renversée. De plus en plus vite, puis tout d'un coup.
  peler: geste({ dur: 1.15, prend: 'desosseur', finit: 'pain', sortie: 0.9 }, (e) => {
    e.cle(0.07, { hy: 0.74, sourcils: -1 }).pas('L', 0.02, 0.12, 0.5, 0.2).pas('R', 0.05, 0.15, -0.46, -0.24);
    let t = 0.17;
    for (let i = 0; i < 10; i++) {
      const droite = i % 2 === 0;
      const d = 0.082 - i * 0.0042;
      // La lame mord devant, puis file très loin : en haut derrière, ou haut devant.
      const mord = droite ? bras('r', [0.56, 0.5, -0.2, 0.95, -0.3, 0.1]) : bras('l', [0.54, 0.45, -0.18, 0.95, -0.3, 0.1]);
      const tire = droite ? bras('r', [-0.46, 1.04, -0.6, -0.85, 0.5, -0.15]) : bras('l', [0.34, 1.2, -0.45, 0.3, 0.95, -0.1]);
      e.cle(t - d * 0.55, mord);
      e.cle(t, { ...tire, lean: -0.24, headP: -0.55, twist: droite ? 0.65 : -0.25, hy: 0.76 - i * 0.008, hx: droite ? -0.08 : 0.04 }, 'out');
      e.cle(t + d * 0.3, tire);
      e.hits.push(t);
      t += d;
    }
    // L'arrachée : ramassé, puis les deux bras écartés en grand, en l'air.
    e.cle(0.8, { ...bras('r', [0.45, 0.3, -0.12, 0.8, -0.5, 0.2]), ...bras('l', [0.45, 0.34, 0.12, 0.8, -0.5, -0.2]), hy: 0.58, lean: 0.85, headP: 0.2, twist: 0.1, rootY: 0, aLy: 0, aRy: 0 });
    e.cle(0.87, { ...bras('r', [-0.52, 0.86, -0.6, -0.95, 0.3, 0]), ...bras('l', [0.6, 1.08, 0.2, 0.75, 0.65, 0]), hy: 0.95, lean: -0.3, headP: -0.65, rootY: 0.3, aLy: 0.14, aRy: 0.08, cri: 1, twist: 0.45 }, 'out');
    e.hits.push(0.87);
    e.cle(0.95, { rootY: 0, aLy: 0, aRy: 0, hy: 0.72, cri: 0, headP: -0.3 }, 'in');
  }),
};
