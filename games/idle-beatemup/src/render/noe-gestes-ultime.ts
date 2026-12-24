// « Tout le harnais ! » : les neuf lames l'une après l'autre, quarante petits coups.

import { bras, Ecrit, frappe, GARDE, type Lame, type NoeActionDef, type NomCoup } from './noe-briques';

const ultime = (): NoeActionDef => {
  const e = new Ecrit();
  e.cle(0.05, { hy: 0.68, lean: 0.7, sourcils: -1, cri: 0, ...bras('r', [0.3, 0.5, 0.08, -0.2, 0.95, 0.1]), ...bras('l', [0.3, 0.6, -0.08, -0.2, 0.95, -0.1]) });
  e.cle(0.08, { cri: 1 }).cle(0.14, { cri: 0 });
  const suites: [Lame, NomCoup[]][] = [
    ['eminceur', ['biais', 'revers', 'biais', 'fauche', 'estoc']], ['office', ['menu', 'menu', 'menu', 'menu', 'estoc']],
    ['bec', ['cuillere', 'biais', 'cuillere', 'revers']], ['econome', ['menu', 'fauche', 'menu', 'revers']],
    ['canneleur', ['fauche', 'revers', 'fauche', 'revers']], ['filet', ['biais', 'revers', 'fauche', 'biais', 'revers']],
    ['pain', ['hache', 'fauche', 'hache', 'revers']], ['desosseur', ['estoc', 'estoc', 'plonge', 'estoc', 'cuillere']],
    ['huitres', ['plonge', 'plonge', 'plonge']],
  ];
  const total = suites.reduce((n, [, s]) => n + s.length, 0);
  let i = 0;
  suites.forEach(([lame, coups], k) => {
    // Les petites lames passent à gauche, les grandes restent à droite.
    const main = k % 2 && k < 5 ? 'l' : 'r';
    e.lame(0.1 + (i / total) * 0.76 - 0.012, main === 'r' ? 'R' : 'L', lame);
    for (const nom of coups) {
      frappe(e, 0.1 + ((i + 0.7) / total) * 0.76, main, nom, 0.012, 0.007, { force: 0.9 });
      i++;
    }
  });
  // Appuis : il sautille, change de pied, finit par un bond.
  for (let k = 0; k < 6; k++) {
    const t = 0.14 + k * 0.115;
    e.pas(k % 2 ? 'R' : 'L', t, t + 0.07, k % 2 ? -0.3 + (k % 3) * 0.09 : 0.26 + (k % 3) * 0.12, undefined, 0.1);
    e.cle(t + 0.035, { hy: 0.82 }).cle(t + 0.08, { hy: 0.7 });
  }
  e.cle(0.87, { hy: 0.6, rootY: 0, aLy: 0, aRy: 0 });
  e.cle(0.92, { rootY: 0.6, hy: 0.9, aLy: 0.3, aRy: 0.22, ...bras('r', [0.3, 1.0, -0.2, -0.3, 0.9, 0.3]), ...bras('l', [0.3, 1.0, 0.2, -0.3, 0.9, 0.3]) }, 'out');
  e.cle(0.96, { rootY: 0, hy: 0.6, lean: 0.85, aLy: 0, aRy: 0, cri: 1, ...bras('r', [0.5, 0.25, -0.42, 0.7, -0.5, -0.5]), ...bras('l', [0.5, 0.3, -0.42, 0.7, -0.5, -0.5]) }, 'in');
  // Le quarantième : les deux lames ensemble.
  e.hits.push(0.96);
  e.lame(0.975, 'R', 'eminceur').lame(0.975, 'L', 'office');
  e.pas('L', 0.97, 1, GARDE.aLx, GARDE.aLz, 0.04).pas('R', 0.97, 1, GARDE.aRx, GARDE.aRz, 0.04);
  e.retour(1);
  return { dur: 3.6, pistes: e.pistes, lames: e.lames, hits: e.hits, from: 'guard', finit: 'eminceur' };
};

export const gestes: Record<string, NoeActionDef> = { ultime: ultime() };
