// Gestes qui partent d'un petit couteau (office, bec d'oiseau, économe, canneleur).

import { bras, geste, rafale, replacer, type NoeActionDef } from './noe-briques';

export const gestes: Record<string, NoeActionDef> = {
  // Sept faces : l'aliment tenu haut devant lui (decoupe-fx le dessine et le fait
  // tourner d'un quart à chaque coup), le bec d'oiseau fait le tour. Debout, grandi.
  tourner: geste({ dur: 1.12, prend: 'petit', finit: 'desosseur', sortie: 0.9 }, (e) => {
    e.cle(0.06, { hy: 0.93, lean: 0.02, headP: 0.04, headR: 0.1, sourcils: -0.8, twist: 0.2 });
    e.pas('L', 0.02, 0.12, 0.16, 0.2).pas('R', 0.06, 0.16, -0.08, -0.16);
    e.lame(0.05, 'L', null);
    const haut = { lx: 0.5, ly: 0.9, lz: 0.1, lxd: 0.1, lyd: 1, lzd: 0 };
    e.cle(0.1, haut).cle(0.86, haut);
    for (let i = 0; i < 7; i++) {
      const t = 0.17 + i * 0.1;
      // Sept quarts de tour, en grand, autour de l'aliment (0,5 ; 0,92).
      const sur = (a: number): [number, number, number, number, number, number] => {
        const x = 0.34 + Math.cos(a) * 0.26, y = 0.86 + Math.sin(a) * 0.4;
        const d = Math.hypot(0.5 - x, 0.92 - y) || 1;
        return [x, y, -0.4, (0.5 - x) / d, (0.92 - y) / d, 0.35];
      };
      const a = -Math.PI / 2 - (i * Math.PI) / 2;
      e.cle(t - 0.05, bras('r', sur(a + Math.PI / 2)), 'lin');
      e.cle(t - 0.016, bras('r', sur(a + Math.PI / 4)), 'lin');
      e.cle(t, bras('r', sur(a)), 'lin');
      e.cle(t, { hy: i % 2 ? 0.9 : 0.95, twist: 0.2 + Math.cos(a) * 0.16, side: Math.sin(a) * 0.08, hz: Math.cos(a) * 0.05 });
      e.hits.push(t);
    }
    // Le dernier quart se finit les bras grands ouverts : l'aliment saute, taillé.
    e.cle(0.86, { ...bras('r', [-0.32, 1.02, -0.62, -0.75, 0.6, -0.2]), lx: 0.62, ly: 1.1, cri: 1, lean: -0.2, headP: -0.4, side: 0 }, 'out');
    e.cle(0.9, { cri: 0 });
    e.lame(0.93, 'L', 'office');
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
