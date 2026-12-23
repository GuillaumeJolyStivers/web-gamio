// Gestes qui partent d'un petit couteau (office, bec d'oiseau, économe, canneleur).

import { bras, COUPS, frappe, geste, rafale, replacer, type NoeActionDef } from './noe-briques';

export const gestes: Record<string, NoeActionDef> = {
  // Sept faces : le poignet tourne autour de la cible, le septième coup est critique.
  tourner: geste({ dur: 0.92, prend: 'petit', finit: 'desosseur', sortie: 0.89 }, (e) => {
    e.cle(0.08, { hy: 0.78, sourcils: -0.8, headR: 0.1 }).pas('L', 0.02, 0.14, 0.44);
    for (let i = 0; i < 6; i++) {
      const t = 0.16 + i * 0.085;
      const a = (i / 6) * Math.PI * 2;
      e.cle(t - 0.045, bras('r', [0.44, 0.52 + Math.cos(a) * 0.2, -0.24 + Math.sin(a) * 0.18, 0.55, Math.cos(a) * 0.8, Math.sin(a) * 0.8]));
      e.cle(t, bras('r', [0.56, 0.52 + Math.cos(a + 0.9) * 0.11, -0.2 + Math.sin(a + 0.9) * 0.1, 0.95, -Math.cos(a) * 0.3, -Math.sin(a) * 0.3]), 'in');
      e.cle(t, { twist: Math.sin(a) * 0.3, hz: -Math.sin(a) * 0.07, hy: 0.76 + Math.cos(a) * 0.05 });
      e.hits.push(t);
    }
    e.cle(0.69, { ...bras('r', COUPS.cuillere.arme as [number, number, number, number, number, number]), hy: 0.6, twist: 0.6, cri: 0 });
    frappe(e, 0.77, 'r', 'cuillere', 0.0001, 0.08, { force: 1.4 });
    e.cle(0.77, { hy: 0.95, cri: 1 }, 'in').cle(0.86, { cri: 0 });
    e.pas('L', 0.84, 0.97, 0.3);
  }),
  // Une glissade : il fond sur la garde en deux bonds rasants et la strie.
  canneler: geste({ dur: 0.88, prend: 'petit', finit: 'filet', sortie: 0.85 }, (e) => {
    e.cle(0.1, { hy: 0.74, sourcils: -0.7 });
    e.pas('L', 0.05, 0.2, 0.68, 0.14, 0.14).pas('R', 0.12, 0.3, 0.1, -0.22, 0.07);
    e.cle(0.3, { hx: 0.24, hy: 0.66 });
    rafale(e, 0.2, 0.69, 8, { coup: ['fauche', 'fauche', 'revers', 'revers'], av: 0.06, ap: 0.045 }).forEach((t) => e.cle(t, { hx: 0.24 }));
    replacer(e, 0.72, 0.97, 'R');
  }),
};
