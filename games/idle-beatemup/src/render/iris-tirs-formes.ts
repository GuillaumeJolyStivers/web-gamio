// Les neuf secondes formes de tir d'Iris (COUPS.md §1.3 et §4.2), une par sauce,
// main droite et gauche par la même fonction. Chacune a sa silhouette, différente
// des neuf tirs de base :
//   Fontaine à Regrets      : les deux mains sur la pompe, arc-boutée en arrière, elle glisse ;
//   Rondelle Ricochet       : jet de côté à la hanche, puis la main en visière, elle compte ;
//   Parquet au Beurre       : accroupie, elle étale au ras du sol en demi-cercle ;
//   Praline à Retardement   : lancer par-dessus la tête, puis les mains sur les oreilles ;
//   Averse de Gros Sel      : genou haut, pompe à la verticale, puis parapluie imaginaire ;
//   Cumulus Savant          : elle souffle sur l'embout, puis pousse des deux paumes ;
//   Confetti d'Oignon-Pays  : grand saut de côté, jambes écartées, le bras balaie à plat ;
//   Boule Polaire           : geste de boules, puis elle souffle sur ses doigts ;
//   Rideau Qui Pique        : à reculons, elle secoue les pans de sa veste.
// `onHit(0)` : le jet quitte le bec (le Confetti : onHit 0, 1, 2).

import type { SauceId } from '../game/sauces';
import type { IrisActionDef, IrisK } from './iris-poses';
import type { Cle, K, Main } from './iris-tirs';

export type IrisForme = `forme${Capitalize<SauceId>}${Main}`;

export const nomDeForme = (s: SauceId, main: Main): IrisForme => `forme${(s[0].toUpperCase() + s.slice(1)) as Capitalize<SauceId>}${main}`;

type Geste = (main: Main, dur: number, hits: number[], cles: Cle[], fin?: Partial<Record<IrisK, number>>) => IrisActionDef;

export function formesDeTir(geste: Geste): Record<IrisForme, IrisActionDef> {
  /** Fontaine : les deux mains sur une pompe, talons plantés ; le recul la fait glisser. */
  const piquante = (m: Main): IrisActionDef => {
    const tenu = (rootX: number, secousse: number, lean: number): K => ({
      ax: 0.5, ay: 0.46 + secousse, az: 0.05, aRz: 0.06 + secousse * 2, vise: 1, bx: 0.36, by: 0.36 + secousse, bz: -0.02, bG: 0, tw: 0.1,
      av: [0.85, -0.05], ar: [-0.5, -1.15],
      o: { rootX, lean, headP: 0.2, sourcils: -0.8, bouche: 2, shrug: 0.5 },
    });
    return geste(m, 1.0, [0.2], [
      [0.1, { ax: 0.3, ay: 0.7, az: 0.1, aRz: 1.2, bx: 0.26, by: 0.6, bz: 0, bG: 0, av: [0.4, -0.7], ar: [-0.2, -0.5], o: { lean: 0.12, headP: -0.1 } }, 'out'],
      [0.2, tenu(0.12, 0, -0.16), 'out'],
      [0.32, tenu(0.0, 0.03, -0.24), 'lin'],
      [0.44, tenu(-0.12, -0.02, -0.3), 'lin'],
      [0.56, tenu(-0.24, 0.035, -0.36), 'lin'],
      [0.68, tenu(-0.36, -0.025, -0.4), 'lin'],
      [0.82, tenu(-0.46, 0.05, -0.46), 'lin'],
    ]);
  };

  /** Ricochet : un palet lancé à la hanche, puis pliée en avant, la main en visière, elle compte. */
  const acide = (m: Main): IrisActionDef => {
    const s = m === 'D' ? 1 : -1;
    // La main libre en visière, devant le front ; elle se hausse à chaque rebond compté.
    const compte = (haut: number): K => ({
      ax: -0.3, ay: 0.3, az: 0.5, aRz: -0.9, bx: 0.46, by: 1.06, bz: -0.1, bG: 0, bRz: 0.1, tw: 0.35, av: [1.15, -1.2 + haut * 0.4], ar: [-0.8, -0.15 - haut * 0.2],
      o: { yaw: 0.35, lean: 0.56 - haut * 0.2, rootX: 0.08, headP: -0.42 - haut * 0.1, headY: 0.1 * s, sourcils: 0.9, bouche: haut > 0 ? 1 : 0 },
    });
    return geste(m, 0.82, [0.3], [
      [0.18, { ax: -0.42, ay: 0.3, az: 0.36, aRz: -0.2, aRy: 0.9, bx: 0.44, by: 0.56, bz: -0.04, tw: -1.0, av: [0.8, -1.25], ar: [-0.45, -0.9], o: { lean: 0.3, side: -0.3 * s, sourcils: -0.6 } }, 'out'],
      [0.3, { ax: 0.56, ay: 0.14, az: 0.18, aRz: 0.0, vise: 1, bx: -0.34, by: 0.66, bz: 0.46, tw: 0.7, av: [1.25, -1.35], ar: [-1.0, -0.15], o: { lean: 0.55, side: 0.34 * s, rootX: 0.14, headP: -0.3, bouche: 1 } }, 'in'],
      [0.46, compte(0), 'out'],
      [0.56, compte(1), 'io'],
      [0.66, compte(-0.3), 'io'],
      [0.76, compte(1), 'io'],
      [0.86, compte(0), 'io'],
    ]);
  };

  /** Parquet : accroupie, les deux talons sous elle, la pompe décrit un demi-cercle au sol. */
  const grasse = (m: Main): IrisActionDef => {
    const s = m === 'D' ? 1 : -1;
    const bas = (ax: number, az: number, aRy: number, yaw: number): K => ({
      ax, ay: 0.16, az, aRz: 0.55, aRy, bx: -0.12, by: 0.5, bz: 0.5, bG: 0, tw: 0.2, av: [1.75, -2.35], ar: [0.75, -2.3],
      o: { yaw, lean: 0.75, headP: -0.45, side: 0.06 * s, sourcils: -0.3, bouche: 1 },
    });
    return geste(m, 0.9, [0.3], [
      [0.14, { ax: 0.2, ay: 0.8, az: 0.4, aRz: 0.9, bx: 0.2, by: 0.7, bz: 0.4, bG: 0, av: [0.35, -0.6], ar: [-0.2, -0.4], o: { lean: -0.12, rootY: 0.06, bouche: 1, sourcils: 0.7 } }, 'out'],
      [0.3, bas(0.22, 0.56, 1.3, -0.3), 'in'],
      [0.52, bas(0.55, 0.22, 0.2, 0.25), 'lin'],
      [0.74, bas(0.38, -0.2, -0.9, 0.85), 'lin'],
    ]);
  };

  /** Praline : lancer par-dessus la tête, puis elle se bouche les oreilles et attend. */
  const sucree = (m: Main): IrisActionDef => {
    const oreilles = (hipsY: number, o: K['o'] = {}): K => ({
      // Les pompes à l'étui : les deux mains sont libres.
      ax: 0.06, ay: 0.98, az: 0.46, aG: 0, bx: 0.06, by: 0.98, bz: 0.46, bG: 0, tw: 0, av: [0.55, -1.35], ar: [-0.1, -1.0],
      o: { yaw: 1.2, headY: -0.4, hipsY, lean: 0.2, headP: 0.18, yeux: 1, bouche: 2, shrug: 1, sourcils: -0.6, ...o },
    });
    return geste(m, 1.0, [0.3], [
      [0.18, { ax: -0.38, ay: 0.86, az: 0.34, aRz: 2.3, bx: 0.46, by: 0.7, bz: 0.2, bRz: 0.4, tw: -0.6, av: [1.0, -0.9], ar: [-0.45, -0.6], o: { lean: -0.36, headP: -0.2, sourcils: 0.6, bouche: 1 } }, 'out'],
      [0.3, { ax: 0.34, ay: 1.04, az: 0.3, aRz: 0.65, vise: 1, bx: -0.2, by: 0.4, bz: 0.4, tw: 0.5, av: [0.8, -0.5], ar: [-0.85, -0.6], o: { lean: 0.3, rootX: 0.12, bouche: 1, sourcils: 1 } }, 'in'],
      [0.46, oreilles(0.72), 'out'],
      [0.62, oreilles(0.68, { headR: 0.14 }), 'io'],
      [0.74, oreilles(0.72, { headR: -0.14 }), 'io'],
      [0.86, oreilles(0.86, { rootY: 0.12, yeux: 0, bouche: 1, sourcils: 1.3, shrug: 0.3, headP: -0.2 }), 'out'],
    ]);
  };

  /** Averse : genou haut, la pompe droit vers le plafond, puis le parapluie qui s'ouvre. */
  const salee = (m: Main): IrisActionDef => {
    const genou = { av: [1.55, -1.75] as [number, number], ar: [-0.06, -0.02] as [number, number] };
    const tir: K = { ax: 0.18, ay: 1.12, az: 0.34, aRz: 1.55, bx: 0.3, by: 0.3, bz: 0.3, bRz: -0.4, tw: 0.05, ...genou, o: { hipsY: 0.93, lean: -0.1, headP: -0.5, sourcils: 1, bouche: 1 } };
    const abri = (by: number, dos: number): K => ({
      ax: 0.26, ay: 0.64, az: 0.06, aG: 0, bx: 0.26, by, bz: 0.04, bG: 0, tw: 0, av: [0.35, -0.75], ar: [-0.15, -0.55],
      o: { yaw: 1.05, headY: -0.3, lean: dos, headP: 0.22, headR: 0.18, shrug: 0.9, yeux: 1, bouche: 0 },
    });
    return geste(m, 0.92, [0.3], [
      [0.16, { ax: 0.34, ay: 0.14, az: 0.34, aRz: -1.2, bx: 0.3, by: 0.2, bz: 0.34, av: [0.7, -1.4], ar: [-0.2, -1.0], o: { lean: 0.4, headP: 0.25, sourcils: -0.5 } }, 'out'],
      [0.3, tir, 'out'],
      [0.48, { ...tir, ay: 1.16 }, 'lin'],
      [0.62, abri(0.7, 0.2), 'io'],
      [0.76, abri(1.14, 0.26), 'out'],
      [0.88, abri(1.1, 0.3), 'lin'],
    ]);
  };

  /** Cumulus : elle souffle dans l'embout, range les pompes et pousse le nuage des deux paumes. */
  const mousse = (m: Main): IrisActionDef => {
    const paumes = (x: number, lean: number, rootX: number): K => ({
      ax: x, ay: 0.56, az: 0.2, aG: 0, aRz: 1.57, bx: x, by: 0.56, bz: 0.2, bG: 0, bRz: 1.57, tw: 0, av: [0.95, -1.15], ar: [-0.8, -0.1],
      o: { lean, rootX, headP: -0.25, bouche: 1, sourcils: 0.3 },
    });
    return geste(m, 1.1, [0.28], [
      [0.14, { ax: 0.34, ay: 0.72, az: 0.02, aRz: 0.1, vise: 1, bx: 0.3, by: 0.66, bz: -0.02, bG: 0, av: [0.25, -0.35], ar: [-0.15, -0.2], o: { yaw: 0.3, lean: -0.2, headP: -0.12, shrug: 0.8, bouche: 1, sourcils: 0.8 } }, 'out'],
      [0.28, { ax: 0.38, ay: 0.68, az: 0.02, aRz: 0.05, vise: 1, bx: 0.33, by: 0.62, bz: -0.02, bG: 0, av: [0.5, -0.6], ar: [-0.3, -0.3], o: { lean: 0.22, headP: 0.12, yeux: 1, bouche: 2 } }, 'in'],
      [0.42, paumes(0.14, -0.05, -0.08), 'io'],
      [0.58, paumes(0.55, 0.36, 0.14), 'out'],
      [0.7, paumes(0.3, 0.16, 0.06), 'io'],
      [0.84, paumes(0.56, 0.38, 0.18), 'out'],
    ]);
  };

  /** Confetti : un grand saut de côté, les jambes en ciseaux, le bras balaie à plat. */
  const chien = (m: Main): IrisActionDef => {
    const saut = (aRy: number, az: number, ax: number, rootY: number, av: [number, number], ar: [number, number], yaw: number): K => ({
      ax, ay: 0.6, az, aRz: 0, aRy, bx: -0.02, by: 0.92, bz: 0.5, bG: 0, tw: az * -0.4, av, ar,
      o: { yaw, rootY, hipsY: 0.93, lean: -0.05, headY: -yaw * 0.4, bouche: 1, sourcils: 0.8 },
    });
    return geste(m, 0.86, [0.3, 0.44, 0.58], [
      [0.16, { ax: -0.06, ay: 0.4, az: 0.5, aRz: 0, aRy: 1.6, bx: 0.3, by: 0.4, bz: -0.04, tw: -0.5, av: [0.9, -1.5], ar: [-0.35, -1.3], o: { lean: 0.3, sourcils: -0.3 } }, 'out'],
      [0.3, saut(1.1, 0.55, 0.3, 0.26, [0.95, -0.15], [-0.95, -0.2], 0.1), 'out'],
      [0.44, saut(0.0, 0.2, 0.56, 0.4, [1.2, -0.05], [-1.15, -0.1], 0.3), 'lin'],
      [0.58, saut(-1.1, -0.12, 0.46, 0.26, [0.95, -0.15], [-0.95, -0.2], 0.55), 'lin'],
      [0.74, { ax: 0.26, ay: 0.5, az: -0.2, aRy: -1.4, bx: -0.1, by: 0.7, bz: 0.5, bG: 0, av: [0.8, -1.3], ar: [-0.2, -1.0], o: { yaw: 0.6, lean: 0.2 } }, 'in'],
    ]);
  };

  /** Boule : le geste du joueur de boules, puis elle souffle sur ses doigts gelés. */
  const coco = (m: Main): IrisActionDef => {
    const doigts = (ax: number, ay: number, o: K['o'] = {}): K => ({
      ax, ay, az: 0.08, aG: 0, aRz: 1.4, bx: -0.04, by: 0.2, bz: 0.36, bG: 0, tw: -0.1, av: [0.3, -0.45], ar: [-0.15, -0.25],
      o: { yaw: 0.8, lean: 0.1, headP: 0.2, yeux: 1, bouche: 1, shrug: 0.7, sourcils: 0.9, ...o },
    });
    const lache: K = { ax: 0.5, ay: 0.14, az: 0.22, aRz: 1.0, vise: 1, bx: -0.3, by: 0.82, bz: 0.46, bG: 0, tw: 0.55, av: [1.3, -1.5], ar: [-1.15, -1.05], o: { lean: 0.8, rootX: 0.2, headP: -0.6, sourcils: -0.4, bouche: 1 } };
    return geste(m, 1.04, [0.34], [
      [0.2, { ax: -0.42, ay: 0.72, az: 0.34, aRz: -2.0, bx: 0.46, by: 0.56, bz: 0.14, bG: 0, tw: -0.55, av: [0.5, -0.65], ar: [-0.35, -0.3], o: { lean: 0.28, headP: -0.15, sourcils: -0.5 } }, 'out'],
      [0.34, lache, 'in'],
      [0.5, { ...lache, ax: 0.52, ay: 0.3 }, 'out'],
      [0.64, doigts(0.3, 0.68), 'io'],
      [0.74, doigts(0.34, 0.62, { headR: 0.14 }), 'io'],
      [0.83, doigts(0.3, 0.69, { headR: -0.14, bouche: 2 }), 'io'],
      [0.91, doigts(0.36, 0.6), 'io'],
    ]);
  };

  /** Rideau : à reculons, elle secoue les pans de sa veste pour chasser sa propre fumée. */
  const boucanee = (m: Main): IrisActionDef => {
    const s = m === 'D' ? 1 : -1;
    const secoue = (haut: number, rootX: number, pied: number): K => ({
      // Les deux mains au bas de la veste, qu'elles font claquer.
      ax: 0.3, ay: 0.16 + haut * 0.5, az: 0.46 + haut * 0.1, aG: 0, bx: 0.3, by: 0.16 + haut * 0.5, bz: 0.46 + haut * 0.1, bG: 0, tw: 0,
      av: pied > 0 ? [0.55, -0.15] : [-0.1, -1.1], ar: pied > 0 ? [-0.1, -1.1] : [0.55, -0.15],
      o: { yaw: 0.95, rootX, pans: 0.45 + haut * 0.75, lean: 0.14 - haut * 0.3, headY: -0.35 * s, headP: 0.1 - haut * 0.2, yeux: haut > 0.5 ? 1 : 0, bouche: 1 },
    });
    return geste(m, 1.08, [0.16], [
      [0.16, { ax: 0.46, ay: 0.3, az: 0.16, aRz: -0.45, vise: 1, bx: 0.3, by: 0.3, bz: 0.4, av: [0.7, -0.9], ar: [-0.4, -0.6], o: { lean: 0.34, sourcils: -0.6 } }, 'out'],
      [0.3, secoue(0, 0.04, 1), 'io'],
      [0.42, secoue(1, -0.08, -1), 'out'],
      [0.54, secoue(0, -0.18, 1), 'in'],
      [0.66, secoue(1, -0.28, -1), 'out'],
      [0.78, secoue(0, -0.36, 1), 'in'],
      [0.9, secoue(0.9, -0.42, -1), 'out'],
    ]);
  };

  const FORMES: Record<SauceId, (m: Main) => IrisActionDef> = { piquante, acide, grasse, sucree, salee, mousse, chien, cocoGivree: coco, boucanee };
  return Object.fromEntries((['D', 'G'] as const).flatMap((m) => (Object.keys(FORMES) as SauceId[]).map((s) => [nomDeForme(s, m), FORMES[s](m)]))) as Record<IrisForme, IrisActionDef>;
}
