// Gestes qui partent du désosseur.

import { bras, frappe, geste, rafale, replacer, type NoeActionDef } from './noe-briques';

export const gestes: Record<string, NoeActionDef> = {
  // Piqués droits, en fente d'escrimeur, de plus en plus profonde.
  batonnets: geste({ dur: 0.85, prend: 'desosseur', finit: 'pain', sortie: 0.85 }, (e) => {
    e.cle(0.1, { hy: 0.76, sourcils: -0.9 }).pas('L', 0.03, 0.17, 0.56);
    rafale(e, 0.17, 0.73, 9, { coup: 'estoc', force: (i) => 0.8 + i * 0.06, av: 0.06, ap: 0.04 });
    e.cle(0.45, { hy: 0.72, hx: 0.1 }).cle(0.75, { hy: 0.67, hx: 0.16 });
    e.pas('R', 0.42, 0.56, -0.08);
    replacer(e, 0.78, 0.97, 'R');
  }),
  // Peler à vif : une spirale continue qui s'accélère, et l'arrachée finale.
  peler: geste({ dur: 1.1, prend: 'desosseur', finit: 'pain', sortie: 0.91 }, (e) => {
    e.cle(0.08, { hy: 0.78, sourcils: -1, headP: -0.3 }).pas('L', 0.02, 0.14, 0.42, 0.2);
    let t = 0.15;
    for (let i = 0; i < 10; i++) {
      const main = i % 2 ? 'l' : 'r';
      const s = i % 2 ? -1 : 1;
      const d = 0.07 - i * 0.0028;
      e.cle(t - d * 0.6, bras(main, [0.4, 0.68 - i * 0.04, -0.34, 0.6, 0.6, -0.55]));
      e.cle(t, { ...bras(main, [0.56, 0.6 - i * 0.04, -0.14, 0.9, -0.1, 0.4]), twist: -s * 0.3, hz: Math.sin(i * 2.1) * 0.05, hy: 0.78 - i * 0.016 }, 'in');
      e.cle(t + d * 0.4, bras(main, [0.4, 0.5 - i * 0.035, 0, 0.5, -0.5, 0.7]), 'out');
      e.hits.push(t);
      t += d;
    }
    e.cle(t + 0.015, { ...bras('r', [0.1, 0.2, -0.45, 0.6, -0.5, -0.6]), hy: 0.6, twist: 0.7, lean: 0.8 });
    frappe(e, 0.82, 'r', 'cuillere', 0.0001, 0.06, { force: 1.6 });
    e.cle(0.82, { hy: 0.96, rootY: 0.12, aLy: 0.1, aRy: 0.1, cri: 1, lean: 0.1 }, 'in').cle(0.9, { rootY: 0, aLy: 0, aRy: 0, cri: 0, hy: 0.76 }, 'in');
    e.pas('L', 0.91, 0.99, 0.3, 0.17);
  }),
};
