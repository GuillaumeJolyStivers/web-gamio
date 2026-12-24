// Famille E, « outil à deux mains » : Coup de fusil, Débrider, Crapaudine. Les deux
// mains travaillent devant la poitrine ; la main libre sort l'outil et le range.
//   fusil       debout, pieds joints, mains croisées hautes ; une seule grande taille à la fin
//   debrider    deux « clic » devant lui, puis la ficelle déroulée en grands moulinets, il recule
//   crapaudine  les ciseaux montent des genoux au-dessus de la tête, puis les deux bras s'écartent

import { geste, replacer, type NoeActionDef } from './noe-briques';
import { coup, memeLame, serrer, tenir, type Vu } from './noe-gestes-d';

export const gestes: Record<string, NoeActionDef> = {
  fusil: memeLame({
    dur: 0.75, prend: 'eminceur',
    fx: { timbre: [6500, 900], gerbe: { forme: 'etincelle', n: 6, couleurs: ['#fff3b0', '#ffb238', '#ffffff'], duree: 0.28 } },
  }, (e) => {
    // La gauche plonge à la cuisse, le fusil jaillit et se plante devant la poitrine.
    e.cle(0.07, { hy: 0.86, sourcils: -0.4, ...tenir(0.34, [0.2, 0.62, -0.5, 0.4, 0.9, 0], [0.1, 0.1, -0.04, 0, -1, 0]) });
    e.lame(0.07, 'L', 'fusil');
    const acier: Vu = [0.38, 0.6, 0.1, 0.35, 0.9, 0];
    e.cle(0.17, { ...tenir(0.06, [0.24, 0.98, -0.32, 0.2, 0.3, 0.9], acier), hy: 0.96, headP: 0.2, headY: -0.12, twist: 0.3 });
    e.pas('L', 0.03, 0.13, 0.14, 0.14).pas('R', 0.07, 0.17, -0.1, -0.15);
    for (let i = 0; i < 5; i++) {
      const t = 0.23 + i * 0.09;
      // De part et d'autre du fusil, du talon à la pointe : la lame fend de haut en bas.
      const s = i % 2 ? 1 : -1;
      coup(e, t, 0.045, 0.03,
        { ...tenir(0.04, [0.26, 0.98, -0.18 - s * 0.14, 0.25, 0.3, 0.9 * s], acier), twist: 0.3 + s * 0.18 },
        { ...tenir(0.12, [0.48, 0.56, -0.16 - s * 0.1, 0.45, -0.1, 0.85 * s], acier), twist: 0.3 - s * 0.12 },
        tenir(0.1, [0.52, 0.44, -0.2 - s * 0.14, 0.55, -0.3, 0.75 * s], acier));
      e.cle(t, { hy: 0.93 + (i % 2) * 0.03, headR: s * 0.1 });
    }
    // La taille d'essai : grand pas, le fusil parti loin derrière.
    e.pas('L', 0.65, 0.76, 0.56, 0.17, 0.08);
    coup(e, 0.78, 0.09, 0.05,
      { ...tenir(-0.05, [-0.12, 1.14, -0.46, -0.6, 0.8, 0], [0.34, 0.6, 0.2, 0.5, 0.85, 0]), twist: 0.75, hy: 0.93 },
      { ...tenir(0.72, [0.6, 0.34, -0.24, 0.9, -0.3, 0.25], [-0.18, 0.5, 0.42, -0.9, -0.2, 0]), twist: -0.4, hy: 0.62, hx: 0.16, cri: 1, headR: 0, headP: -0.45 },
      tenir(0.66, [0.34, 0.12, 0.02, 0.5, -0.6, 0.6], [0.1, 0.12, 0, -0.1, -1, 0]));
    e.cle(0.86, { cri: 0 });
    e.lame(0.88, 'L', 'office');
    replacer(e, 0.85, 0.995);
  }),
  debrider: geste({
    dur: 0.85, exact: true, prend: 'eminceur', finit: 'desosseur', sortie: 0.92,
    fx: {
      timbre: [5900, 520], gerbe: { forme: 'ficelle', n: 2, couleurs: ['#fdf6ea', '#c9a46a'] },
      liens: [{ de: 0.18, a: 0.74, p0: 'cible', p1: 'mainR', couleurs: ['#fdf6ea', '#fdf6ea', '#c9a46a'], epaisseur: 0.024, fleche: 0.16, segments: 18 }],
    },
  }, (e) => {
    e.cle(0.07, { hy: 0.8, sourcils: -0.5, ...tenir(0.36, [0.4, 0.5, -0.4, 0.95, 0.3, 0], [0.12, 0.1, 0.12, 0, -1, 0]) });
    e.lame(0.07, 'L', 'ciseaux');
    e.pas('L', 0.02, 0.12, 0.44, 0.2);
    // Clic, clic : les ciseaux piquent la ficelle, la lame la tient.
    const tient: Vu = [0.44, 0.44, -0.34, 0.9, 0.4, 0.1];
    for (const [t, y] of [[0.18, 0.66], [0.3, 0.52]]) {
      coup(e, t, 0.05, 0.04,
        tenir(0.28, tient, [0.32, y + 0.14, 0.02, 0.8, 0.5, 0]),
        { ...tenir(0.42, tient, [0.66, y, -0.06, 1, -0.05, -0.15]), hy: 0.76, hx: 0.08 },
        tenir(0.34, tient, [0.5, y + 0.06, 0, 0.95, 0.25, -0.1]));
    }
    // Il accroche la ficelle et la déroule : deux grands moulinets, en reculant.
    const loin: Vu = [0.56, 0.62, 0.14, 0.95, 0.3, 0];
    const cercle = (t: number, a: number) => {
      const c = Math.cos(a), s = Math.sin(a);
      e.cle(t, { ...tenir(0.22 - s * 0.3, [0.02 + c * 0.44, 0.7 + s * 0.48, -0.5, c * 0.9 - s * 0.35, s * 0.9 + c * 0.35, 0], loin), twist: 0.2 - c * 0.45, headP: -0.25 - s * 0.3, headY: -0.3 }, 'lin');
    };
    for (let i = 0; i <= 12; i++) cercle(0.38 + i * 0.033, -0.4 + i * (Math.PI / 3.5));
    for (const t of [0.44, 0.56, 0.68]) e.hits.push(t);
    e.cle(0.44, { hy: 0.86, hx: 0 }).cle(0.6, { hy: 0.92, hx: -0.1 }).cle(0.75, { hy: 0.86, hx: -0.14 });
    e.pas('R', 0.42, 0.54, -0.5, undefined, 0.1);
    e.pas('L', 0.6, 0.72, 0.1, undefined, 0.1);
    // Tout saute : les deux bras ouverts.
    coup(e, 0.83, 0.05, 0.04,
      tenir(0.55, [0.36, 0.4, -0.3, 0.8, -0.2, 0.4], [0.4, 0.45, 0.1, 0.8, -0.2, -0.3]),
      { ...tenir(-0.16, [-0.34, 1.02, -0.56, -0.7, 0.7, 0], [0.52, 0.96, 0.22, 0.7, 0.7, 0]), hy: 0.96, cri: 1, headP: -0.45 },
      tenir(-0.14, [-0.38, 0.98, -0.58, -0.8, 0.6, 0], [0.56, 0.9, 0.24, 0.8, 0.6, 0]));
    e.cle(0.89, { cri: 0 });
    e.lame(0.92, 'L', 'office');
    replacer(e, 0.88, 0.995, 'R');
    serrer(e, 0.95);
  }),
  crapaudine: memeLame({
    dur: 0.95, prend: 'desosseur',
    fx: { timbre: [4200, 290], gerbe: { forme: 'noix', n: 2, couleurs: ['#e7b07a', '#f6e3cf'] } },
  }, (e) => {
    // Accroupi, les ciseaux au ras du sol ; le désosseur maintient.
    e.cle(0.11, { hy: 0.46, sourcils: -0.9, headP: -0.2, ...tenir(0.66, [0.5, 0.2, -0.36, 0.9, -0.4, 0], [0.62, -0.02, 0.04, 0.95, 0.25, 0]) });
    e.lame(0.07, 'L', 'ciseaux');
    e.pas('L', 0.02, 0.12, 0.36, 0.3, 0.1).pas('R', 0.05, 0.15, -0.3, -0.3, 0.1);
    // Huit coups de ciseaux de bas en haut : tout le corps se déplie avec eux.
    for (let i = 0; i < 8; i++) {
      const t = 0.17 + i * 0.07;
      const k = i / 7;
      const L = 0.62 - k * 0.66;
      const y = 0.02 + k * 1.14;
      const pince: Vu = [0.42 - k * 0.18, 0.14 + k * 0.42, -0.4, 0.9, -0.3 + k * 0.4, 0];
      coup(e, t, 0.038, 0.028,
        tenir(L, pince, [0.44 - k * 0.14, y - 0.02, 0.06, 0.55, 0.8, 0]),
        { ...tenir(L - 0.03, pince, [0.66 - k * 0.34, y + 0.12, 0.02, 0.8, 0.6, 0]), twist: 0.2 + (i % 2 ? -0.14 : 0.14) },
        tenir(L - 0.04, pince, [0.56 - k * 0.3, y + 0.1, 0.04, 0.5, 0.85, 0]));
      e.cle(t, { hy: 0.46 + k * 0.5, headP: -0.2 - k * 0.35, pL: -0.5 * Math.max(0, k - 0.6), pR: -0.5 * Math.max(0, k - 0.6) });
    }
    // Ramassé, mains jointes…
    e.cle(0.74, { ...tenir(0.6, [0.4, 0.42, -0.14, 0.95, 0.1, 0.2], [0.4, 0.42, 0.1, 0.95, 0.1, -0.2]), hy: 0.62, pL: 0, pR: 0, headP: -0.1, rootY: 0, aLy: 0, aRy: 0 });
    e.hits.push(0.74);
    // … puis il ouvre la bête des deux bras, en sautant.
    e.cle(0.83, { ...tenir(-0.24, [-0.42, 0.78, -0.62, -0.95, 0.15, -0.2], [0.62, 0.86, 0.28, 0.95, 0.2, 0.2]), hy: 0.96, rootY: 0.3, aLy: 0.16, aRy: 0.1, cri: 1, headP: -0.5, twist: 0.55 }, 'out');
    e.hits.push(0.83);
    e.cle(0.91, { rootY: 0, aLy: 0, aRy: 0, hy: 0.66, cri: 0, headP: -0.3 }, 'in');
    e.lame(0.91, 'L', 'office');
    replacer(e, 0.87, 0.995);
  }),
};
