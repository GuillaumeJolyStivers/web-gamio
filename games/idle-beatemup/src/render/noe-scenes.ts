// Le reste : saut « Derrière ! » et retour, esquives, touché, K.O., relevé, victoire
// et les manies de repos.

import { Ecrit, GARDE, REPOS, type NoeActionDef, bras, frappe } from './noe-poses';

export type NoeScene =
  | 'saut' | 'retour' | 'esquive' | 'esquiveFond' | 'esquiveBasse' | 'esquiveArriere' | 'riposte' | 'touche' | 'ko' | 'releve' | 'victoire'
  | 'maniJongle' | 'maniAiguise' | 'maniCompte';

const def = (e: Ecrit, dur: number, o: Partial<NoeActionDef> = {}): NoeActionDef => ({ dur, pistes: e.pistes, lames: e.lames, hits: e.hits, from: 'guard', ...o });

/** « Derrière ! » : appel profond, vol groupé avec demi-tour, réception et sept coups. */
const saut = (): NoeActionDef => {
  const e = new Ecrit();
  e.cle(0.13, { hy: 0.56, lean: 0.85, headP: -0.6, sourcils: -0.9, ...bras('r', [-0.2, 0.34, -0.44, -0.7, -0.6, -0.2]), ...bras('l', [-0.2, 0.4, 0.44, -0.7, -0.5, 0.2]) });
  e.cle(0.16, { rootY: 0, aLy: 0, aRy: 0, yaw: 0, aLx: GARDE.aLx, aRx: GARDE.aRx });
  e.cle(0.22, { hy: 0.96, lean: 0.3, rootY: 0.35, cri: 1 }, 'in');
  e.cle(0.36, { rootY: 1.55, hy: 0.86, lean: 0.55, aLx: 0.24, aLy: 0.52, aRx: -0.16, aRy: 0.4, pL: 0.3, pR: -0.6, ...bras('r', [0.1, 1.02, -0.42, -0.6, 0.6, -0.4]), ...bras('l', [0.45, 0.7, 0.34, 0.9, 0.2, 0.3]) }, 'out');
  e.cle(0.3, { yaw: 0 }).cle(0.46, { yaw: Math.PI });
  e.cle(0.45, { rootY: 1.35 }, 'lin');
  e.cle(0.56, { rootY: 0, hy: 0.62, lean: 0.8, aLx: GARDE.aLx, aRx: GARDE.aRx, aLy: 0, aRy: 0, pL: 0, pR: 0, cri: 0 }, 'in');
  frappe(e, 0.575, 'r', 'plonge', 0.05, 0.03);
  e.cle(0.57, { hy: 0.6 });
  frappe(e, 0.64, 'l', 'biais', 0.04, 0.025);
  frappe(e, 0.69, 'r', 'revers', 0.04, 0.025);
  frappe(e, 0.74, 'l', 'revers', 0.04, 0.025);
  frappe(e, 0.79, 'r', 'biais', 0.04, 0.025);
  frappe(e, 0.84, 'l', 'fauche', 0.04, 0.025);
  frappe(e, 0.9, 'r', 'fauche', 0.045, 0.04, { force: 1.4 });
  e.cle(0.66, { hy: 0.72 });
  e.retour(1, GARDE, ['yaw']);
  return def(e, 1.45, { vol: [0.18, 0.56], demiTour: true });
};

/** « Au passe. » : un salto avant par-dessus la mêlée le ramène près de Gaspard. */
const retour = (): NoeActionDef => {
  const e = new Ecrit();
  e.cle(0.18, { hy: 0.56, lean: 0.9, ...bras('r', [-0.2, 0.34, -0.44, -0.7, -0.6, -0.2]), ...bras('l', [-0.2, 0.4, 0.44, -0.7, -0.5, 0.2]) });
  e.cle(0.2, { rootY: 0, aLy: 0, aRy: 0, yaw: 0, pitch: 0, aLx: GARDE.aLx, aRx: GARDE.aRx });
  e.cle(0.28, { hy: 0.96, lean: 0.4, rootY: 0.4 }, 'in');
  // Le salto : un tour complet, genoux à la poitrine, lames écartées.
  e.cle(0.45, { rootY: 1.7, hy: 0.8, lean: 0.9, aLx: 0.34, aLy: 0.55, aRx: 0.18, aRy: 0.5, pitch: -Math.PI, ...bras('r', [0.3, 0.4, -0.55, 0.2, 0.2, -0.96]), ...bras('l', [0.3, 0.4, 0.55, 0.2, 0.2, 0.96]) }, 'out');
  e.cle(0.64, { pitch: -Math.PI * 2 }, 'lin');
  e.cle(0.56, { rootY: 1.35 }, 'lin');
  e.cle(0.58, { yaw: 0 }).cle(0.74, { yaw: Math.PI });
  e.cle(0.74, { rootY: 0, aLx: GARDE.aLx, aRx: GARDE.aRx, aLy: 0, aRy: 0, hy: 0.58, lean: 0.75 }, 'in');
  e.cle(0.86, { hy: 0.87, lean: 0.4 }, 'out');
  e.retour(1, GARDE, ['pitch', 'yaw']);
  return def(e, 1.15, { vol: [0.22, 0.74], demiTour: true });
};

/**
 * Esquive de côté : un pas CROISÉ en profondeur (vers la salle, ou vers le mur), le
 * buste qui s'incline à l'opposé. `s` = 1 : vers -Z du corps ; -1 : vers +Z.
 */
const pasDeCote = (s: 1 | -1): NoeActionDef => {
  const e = new Ecrit();
  // Le pied du côté du coup passe DEVANT l'autre ; l'autre suit et le dépasse.
  const croise: 'L' | 'R' = s === 1 ? 'L' : 'R';
  const suit: 'L' | 'R' = s === 1 ? 'R' : 'L';
  e.cle(0.05, { hy: 0.76 });
  e.pas(croise, 0.0, 0.2, 0.34, -s * 0.66, 0.2);
  e.pas(suit, 0.16, 0.36, -0.22, -s * 1.0, 0.16);
  e.cle(0.12, { side: s * 0.2 });
  e.cle(0.3, {
    hz: -s * 0.78, hx: -0.04, hy: 0.7, side: s * 0.55, lean: 0.25, twist: 0.2 + s * 0.6, hipT: s * 0.5, headP: -0.1, headY: -s * 0.5, headR: -s * 0.25, sourcils: 0.7,
    ...bras('r', [0.42, 0.74, -0.3, 0.45, 0.88, -0.15]), ...bras('l', [-0.2, 0.85, 0.55, -0.6, 0.75, 0.2]),
  }, 'out');
  e.cle(0.56, { hz: -s * 0.82, side: s * 0.42 });
  e.pas(suit, 0.6, 0.82, GARDE[`a${suit}x`], GARDE[`a${suit}z`], 0.14);
  e.pas(croise, 0.76, 0.98, GARDE[`a${croise}x`], GARDE[`a${croise}z`], 0.18);
  e.cle(0.9, { hz: 0, side: 0, hipT: GARDE.hipT });
  e.retour(1);
  return def(e, 0.7);
};

/** Esquive basse : il s'efface sous le coup, presque au sol. */
const esquiveBasse = (): NoeActionDef => {
  const e = new Ecrit();
  e.pas('L', 0.02, 0.26, 0.56, 0.28).pas('R', 0.04, 0.28, -0.42, -0.3, 0.06);
  e.cle(0.3, { hy: 0.42, lean: 1.0, hx: -0.06, side: -0.12, headP: -0.75, twist: -0.25, sourcils: -0.5, ...bras('r', [0.2, 0.32, -0.6, -0.3, -0.1, -0.95]), ...bras('l', [0.52, 0.86, 0.2, 0.3, 0.95, 0]) }, 'out');
  e.cle(0.58, { hy: 0.46, lean: 0.95 });
  e.cle(0.9, { hy: 0.83 });
  e.pas('R', 0.62, 0.86, GARDE.aRx, GARDE.aRz, 0.07).pas('L', 0.7, 0.96, GARDE.aLx, GARDE.aLz);
  e.retour(1);
  return def(e, 0.6);
};

/** Esquive en arrière : un petit bond, les lames croisées devant. */
const esquiveArriere = (): NoeActionDef => {
  const e = new Ecrit();
  e.cle(0.12, { hy: 0.66, rootY: 0, aLy: 0, aRy: 0, aLx: GARDE.aLx, aRx: GARDE.aRx });
  e.cle(0.38, { rootY: 0.36, hy: 0.86, hx: -0.34, lean: -0.2, aLx: 0.02, aLy: 0.3, aRx: -0.5, aRy: 0.16, pL: 0.25, headP: 0, sourcils: 0.6, ...bras('r', [0.44, 0.5, -0.08, 0.2, 0.75, 0.63]), ...bras('l', [0.48, 0.58, 0.08, 0.2, 0.75, -0.63]) }, 'out');
  e.cle(0.62, { rootY: 0, hy: 0.62, hx: -0.3, lean: 0.55, aLx: 0.0, aLy: 0, aRx: -0.52, aRy: 0, pL: 0 }, 'in');
  e.pas('L', 0.7, 0.94, GARDE.aLx, undefined, 0.1).pas('R', 0.72, 0.96, GARDE.aRx, undefined, 0.08);
  e.retour(1);
  return def(e, 0.55);
};

/** Riposte de l'esquive parfaite : quatre coups éclair. */
const riposte = (): NoeActionDef => {
  const e = new Ecrit();
  e.cle(0.1, { hy: 0.7, sourcils: -1, cri: 1 }).pas('L', 0.02, 0.18, 0.56);
  frappe(e, 0.22, 'r', 'estoc', 0.12, 0.05, { force: 1.2 });
  frappe(e, 0.37, 'l', 'biais', 0.1, 0.05);
  frappe(e, 0.52, 'r', 'revers', 0.1, 0.05);
  frappe(e, 0.68, 'l', 'cuillere', 0.1, 0.08, { force: 1.3 });
  e.cle(0.3, { cri: 0 }).pas('L', 0.76, 0.96, GARDE.aLx);
  e.retour(1);
  return def(e, 0.65);
};

/** Touché : la tête part, un pied recule pour rattraper. */
const touche = (): NoeActionDef => {
  const e = new Ecrit();
  e.cle(0.2, { lean: -0.12, headP: 0.4, headR: 0.2, hx: -0.14, twist: -0.3, yeux: 1, sourcils: 0.9, ...bras('r', [0.3, 0.55, -0.55, 0.6, 0.5, -0.6]), ...bras('l', [0.15, 0.7, 0.5, 0.2, 0.8, 0.5]) }, 'out');
  e.pas('R', 0.04, 0.32, -0.44, undefined, 0.07);
  e.cle(0.45, { yeux: 0, lean: 0.66, headP: -0.2, hy: 0.74 });
  e.pas('R', 0.6, 0.92, GARDE.aRx, undefined, 0.08);
  e.retour(1);
  return def(e, 0.42);
};

/** À terre : les jambes lâchent, il tombe sur le dos et reste là, sonné. */
const ko = (): NoeActionDef => {
  const e = new Ecrit();
  e.cle(0.18, { lean: -0.2, headP: 0.5, hx: -0.12, hy: 0.78, yeux: 1, sourcils: 1, cri: 1 }, 'out');
  e.cle(0.2, { rootY: 0, pitch: 0, aLy: 0, aRy: 0 });
  e.cle(0.56, { pitch: 1.5, rootY: 0.17, hy: 0.8, hx: 0, lean: -0.1, aLx: 0.44, aLy: 0.3, aRx: 0.2, aRy: 0.1, ...bras('r', [0.1, 0.75, -0.66, 0, 0.7, -0.7]), ...bras('l', [0.05, 0.85, 0.62, 0, 0.8, 0.6]) }, 'in');
  e.cle(0.68, { pitch: 1.36, rootY: 0.27, aLy: 0.44, aRy: 0.2, headP: -0.1 }, 'out');
  e.cle(0.82, { pitch: 1.52, rootY: 0.17, aLx: 0.3, aLy: 0.05, aRx: -0.08, aRy: -0.02, headP: 0.1, headR: 0.3, cri: 0, lean: 0 }, 'in');
  return def(e, 1.1, { hold: true });
};

/** « À mi-temps. » : roulade en arrière, coup de reins, le revoilà en garde. */
const releve = (): NoeActionDef => {
  const e = new Ecrit();
  e.cle(0.0, { pitch: 1.52, rootY: 0.17, hy: 0.8, aLx: 0.3, aLy: 0.05, aRx: -0.08, aRy: -0.02, lean: 0 });
  e.cle(0.16, { yeux: 0, sourcils: -0.8, headP: -0.5 });
  e.cle(0.3, { pitch: 1.75, rootY: 0.34, lean: 0.75, aLx: 0.7, aLy: 0.8, aRx: 0.55, aRy: 0.7, ...bras('r', [0.45, 0.4, -0.3, 0.9, 0.2, 0]), ...bras('l', [0.45, 0.4, 0.3, 0.9, 0.2, 0]) });
  e.cle(0.48, { pitch: 0.55, rootY: 0.75, hy: 0.86, lean: 0.4, aLx: 0.36, aLy: 0.3, aRx: -0.1, aRy: 0.2, cri: 1 }, 'in');
  e.cle(0.62, { pitch: 0, rootY: 0, hy: 0.6, lean: 0.75, aLx: GARDE.aLx, aLy: 0, aRx: GARDE.aRx, aRy: 0, cri: 0 }, 'in');
  e.cle(0.8, { hy: 0.88, lean: 0.4 }, 'out');
  e.retour(1);
  return def(e, 1.0);
};

/** Victoire : il range l'office, compte ses couteaux, jongle avec l'économe, salue. */
const victoire = (): NoeActionDef => {
  const e = new Ecrit();
  e.cle(0.1, { hy: 0.93, lean: 0.02, twist: 0.3, side: 0.07, headP: 0.1, headY: -0.14, headR: -0.14, hipT: -0.08, sourcils: 0.5, aLy: 0, aRy: 0, ...bras('r', [0.24, 0.38, -0.44, 0.2, 0.9, -0.38]) });
  e.pas('L', 0.02, 0.12, 0.14, 0.2).pas('R', 0.05, 0.15, -0.06, -0.14);
  e.lame(0.12, 'L', null);
  e.cle(0.12, { index: 0 }).cle(0.13, { index: 1 }, 'lin');
  // Il pointe les étuis un à un : « Douze. Treize. Quatorze. »
  const etuis: [number, number, number][] = [[0.36, 0.44, 0.14], [0.37, 0.44, 0.04], [0.36, 0.44, -0.1], [0.3, 0.22, 0.14]];
  etuis.forEach(([x, y, z], i) => {
    const t = 0.18 + i * 0.09;
    e.cle(t, { lx: x + 0.04, ly: y + 0.04, lz: z, lxd: 0.1, lyd: 1, lzd: 0.1, headP: 0.34 + (i > 2 ? 0.1 : 0), headY: -0.14 - z * 0.4 });
    e.cle(t + 0.035, { lx: x - 0.02, ly: y, lz: z }, 'in');
    e.cle(t + 0.06, { lx: x + 0.04, ly: y + 0.04, lz: z }, 'out');
    e.hits.push(t + 0.035);
  });
  e.cle(0.54, { index: 1 }).cle(0.55, { index: 0 }, 'lin');
  e.lame(0.55, 'L', 'econome');
  e.cle(0.6, { lx: 0.4, ly: 0.5, lz: 0.32, lxd: 0.2, lyd: 0.98, lzd: 0, headP: -0.1, headY: -0.3, jetL: 1, jet: 0 });
  e.cle(0.62, { ly: 0.42 }).cle(0.66, { ly: 0.58 }, 'out');
  e.cle(0.65, { jet: 0 }).cle(0.84, { jet: 1 }, 'lin').cle(0.845, { jet: 0 }, 'lin');
  e.cle(0.74, { headP: -0.45 }).cle(0.85, { ly: 0.48, headP: -0.15 }).cle(0.9, { ly: 0.56 });
  e.cle(1, { headP: -0.18, headY: -0.34, headR: 0.14, lean: -0.04, sourcils: 0.8, ...bras('r', [0.3, 0.62, -0.5, -0.15, 0.96, -0.24]) });
  return def(e, 3.4, { hold: true });
};

// --- Manies de repos (les mains reviennent à la pose de repos) ----------------------

const maniJongle = (): NoeActionDef => {
  const e = new Ecrit();
  e.cle(0.16, { lx: 0.4, ly: 0.46, lz: 0.34, lxd: 0.2, lyd: 0.98, lzd: 0, headY: -0.35, headP: -0.05, jetL: 1, jet: 0 });
  for (const [a, b] of [[0.24, 0.46], [0.54, 0.76]]) {
    e.cle(a - 0.05, { ly: 0.38 }).cle(a, { ly: 0.56, jet: 0 }, 'in');
    e.cle(b, { jet: 1, ly: 0.46 }, 'lin').cle(b + 0.005, { jet: 0 }, 'lin').cle(b + 0.05, { ly: 0.38 }, 'out');
    e.cle(a + 0.11, { headP: -0.4 }).cle(b, { headP: -0.05 });
  }
  e.cle(0.86, { sourcils: 0.7, headR: 0.16, jetL: 1 });
  e.retour(1, REPOS);
  return def(e, 2.4, { from: 'rest' });
};

const maniAiguise = (): NoeActionDef => {
  const e = new Ecrit();
  e.cle(0.1, { lx: 0.2, ly: 0.08, lz: 0.34, lxd: 0, lyd: -1, lzd: 0, rx: 0.3, ry: 0.4, rz: -0.3 });
  e.lame(0.1, 'L', 'fusil');
  e.cle(0.2, { lx: 0.42, ly: 0.4, lz: 0.16, lxd: 0.25, lyd: 0.82, lzd: -0.52, headP: 0.24, headY: -0.1, lean: 0.18 });
  e.cle(0.22, { rxd: 0.3, ryd: 0.3, rzd: 0.9, rx: 0.42, ry: 0.66, rz: -0.26 });
  for (let i = 0; i < 4; i++) {
    const t = 0.27 + i * 0.13;
    e.cle(t, { rx: 0.5, ry: 0.68, rz: -0.22, ryd: 0.45 });
    e.cle(t + 0.06, { rx: 0.44, ry: 0.42, rz: -0.14, ryd: 0.15 }, 'in');
    e.hits.push(t + 0.05);
  }
  e.cle(0.82, { headP: -0.2, headY: -0.3, sourcils: 0.6 });
  e.lame(0.88, 'L', 'office');
  e.cle(0.87, { lx: 0.2, ly: 0.08, lz: 0.34, lyd: -1, lxd: 0 });
  e.retour(1, REPOS);
  return def(e, 2.6, { from: 'rest' });
};

const maniCompte = (): NoeActionDef => {
  const e = new Ecrit();
  e.lame(0.08, 'L', null);
  e.cle(0.1, { index: 0 }).cle(0.11, { index: 1 }, 'lin');
  [[0.36, 0.45, 0.13], [0.37, 0.45, -0.02], [0.36, 0.45, -0.13]].forEach(([x, y, z], i) => {
    const t = 0.2 + i * 0.18;
    e.cle(t, { lx: x + 0.04, ly: y + 0.04, lz: z, lxd: 0.1, lyd: 1, lzd: 0.1, headP: 0.36, headY: -z, lean: 0.2 });
    e.cle(t + 0.07, { lx: x - 0.02, ly: y, lz: z }, 'in');
    e.cle(t + 0.13, { lx: x + 0.04, ly: y + 0.04 }, 'out');
    e.hits.push(t + 0.07);
  });
  e.cle(0.78, { headP: -0.14, headR: -0.18, sourcils: 0.8 }).cle(0.84, { headP: 0.08 }).cle(0.9, { headP: -0.16 });
  e.cle(0.86, { index: 1 }).cle(0.87, { index: 0 }, 'lin');
  e.lame(0.88, 'L', 'office');
  e.retour(1, REPOS);
  return def(e, 2.8, { from: 'rest' });
};

export const SCENES: Record<NoeScene, NoeActionDef> = {
  saut: saut(), retour: retour(), esquive: pasDeCote(1), esquiveFond: pasDeCote(-1), esquiveBasse: esquiveBasse(), esquiveArriere: esquiveArriere(), riposte: riposte(),
  touche: touche(), ko: ko(), releve: releve(), victoire: victoire(), maniJongle: maniJongle(), maniAiguise: maniAiguise(), maniCompte: maniCompte(),
};
