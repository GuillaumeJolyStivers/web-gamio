// Gestes de combat d'Iris : un tir par sauce (main droite et gauche), le changement
// d'embout entre deux boucles, les capacités et les réactions. Chaque sauce a sa
// silhouette, lisible de loin :
//   piquante : fente basse, les bras en ciseaux (un haut, un bas) ;
//   acide    : grandie et cambrée, le pistolet au ciel, une jambe en arrière ;
//   grasse   : grande fente au ras du sol, l'autre bras jeté en arrière ;
//   sucrée   : pirouette lente sur une jambe, un bras en couronne ;
//   salée    : face à la salle, main à la hanche, elle saupoudre à bout de bras ;
//   mousse   : les deux pistolets, puis le recul qui la jette en arrière ;
//   chien    : à genoux, le bocal secoué à deux mains, puis un coup de poignet au ras du sol ;
//   coco givrée : la sorbetière à la hanche, moulinée, puis bras tendu et tête détournée ;
//   boucanée : elle souffle dans l'embout, balaie en reculant et chasse la fumée.
// Les images-clés sont décrites pour la main qui tire (`a`) et l'autre (`b`), puis
// recopiées à droite ou à gauche. Repères et conventions : iris-poses.ts.

import type { SauceId } from '../game/sauces';
import type { IrisActionDef, IrisK } from './iris-poses';
import type { Key } from './pose';
import { formesDeTir, nomDeForme, type IrisForme } from './iris-tirs-formes';

export type Main = 'D' | 'G';
export type IrisTir = `tir${Capitalize<SauceId>}${Main}` | `embout${Main}` | IrisForme;

/**
 * Image-clé vue de la main qui tire. `az`, `bz` : écart vers l'extérieur ; `tw` :
 * l'épaule qui tire passe devant ; `vise` : 1 = canon tourné vers l'ennemi quel que
 * soit le buste ; `av` / `ar` : [hanche, genou] de la jambe avant / arrière (les
 * pieds restent au sol sauf `rootY`).
 */
export interface K {
  ax?: number; ay?: number; az?: number; aRz?: number; aRy?: number; aS?: number; aG?: number;
  bx?: number; by?: number; bz?: number; bRz?: number; bRy?: number; bS?: number; bG?: number;
  tw?: number; vise?: number; bvise?: number;
  av?: [number, number]; ar?: [number, number];
  f1?: [number, number, number];
  o?: Partial<Record<IrisK, number>>;
}

/** Yaw du repos en scène (`root.rotation.y`, game/duo.ts). */
export const YAW_SCENE = -0.35;

const enTour = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Hauteur de hanches qui garde le pied le plus bas au sol. */
export const pieds = (h1: number, k1: number, h2: number, k2: number): number =>
  Math.max(0.43 * Math.cos(h1) + 0.45 * Math.cos(h1 + k1), 0.43 * Math.cos(h2) + 0.45 * Math.cos(h2 + k2)) + 0.048;

function cle(main: Main, k: K): Partial<Record<IrisK, number>> {
  const a = main === 'D' ? 'r' : 'l';
  const b = main === 'D' ? 'l' : 'r';
  const s = main === 'D' ? -1 : 1;
  const p: Partial<Record<IrisK, number>> = { ...k.o };
  const met = (n: string, v: number | undefined) => {
    if (v !== undefined) p[n as IrisK] = v;
  };
  // Main gauche : le bras est derrière le corps, elle s'ouvre vers la salle.
  if (main === 'G') p.yaw = (p.yaw ?? 0) + 0.5;
  met(`${a}x`, k.ax);
  met(`${a}y`, k.ay);
  met(`${a}z`, k.az === undefined ? undefined : k.az * s);
  met(`${a}Rz`, k.aRz);
  met(`${a}S`, k.aS);
  met(`${a}G`, k.aG);
  met(`${b}x`, k.bx);
  met(`${b}y`, k.by);
  met(`${b}z`, k.bz === undefined ? undefined : -k.bz * s);
  met(`${b}Rz`, k.bRz);
  met(`${b}S`, k.bS);
  met(`${b}G`, k.bG);
  if (k.tw !== undefined) p.twist = k.tw * s;
  const vise = enTour(-YAW_SCENE - (p.yaw ?? 0) - (p.twist ?? 0));
  if (k.aRy !== undefined || k.vise !== undefined) p[`${a}Ry`] = -s * (k.aRy ?? 0) + vise * (k.vise ?? 0);
  if (k.bRy !== undefined || k.bvise !== undefined) p[`${b}Ry`] = s * (k.bRy ?? 0) + vise * (k.bvise ?? 0);
  if (k.av && k.ar) {
    // Main droite : jambe gauche devant ; main gauche : jambe droite devant.
    const [f, r] = main === 'D' ? (['L', 'R'] as const) : (['R', 'L'] as const);
    p[`hip${f}`] = k.av[0];
    p[`knee${f}`] = k.av[1];
    p[`hip${r}`] = k.ar[0];
    p[`knee${r}`] = k.ar[1];
    p.hipsY ??= pieds(k.av[0], k.av[1], k.ar[0], k.ar[1]);
  }
  if (k.f1) [p.f1, p.f1x, p.f1y, p.f1z] = [1, k.f1[0], k.f1[1], k.f1[2] * s];
  return p;
}

export type Cle = [number, K, Key<IrisK>['ease']?];

function geste(main: Main, dur: number, hits: number[], cles: Cle[], fin: Partial<Record<IrisK, number>> = {}): IrisActionDef {
  return {
    dur, from: 'guard', hits,
    keys: [{ t: 0, p: {} }, ...cles.map(([t, k, ease]) => ({ t, ease: ease ?? ('io' as const), p: cle(main, k) })), { t: 1, ease: 'io', p: fin }],
  };
}

// --- Les six sauces ---------------------------------------------------------------

/** Rafale croisée : les bras s'ouvrent, se croisent, puis échangent haut et bas. */
function piquante(m: Main): IrisActionDef {
  const bas: [number, number] = [0.95, -1.3];
  const der: [number, number] = [-0.75, -0.45];
  const haut: K = { bx: 0.52, by: 0.94, bz: 0.2, bRz: 0.85, bvise: 1 };
  const dessous: K = { bx: 0.44, by: 0.2, bz: 0.14, bRz: -0.75, bvise: 1 };
  const un: K = { ax: 0.45, ay: 0.18, az: 0.14, aRz: -0.75, vise: 1, ...haut, tw: 0.35, av: bas, ar: der, o: { lean: 0.3, rootX: 0.1, sourcils: -0.6, bouche: 1 } };
  const deux: K = { ax: 0.46, ay: 0.98, az: 0.32, aRz: 0.85, vise: 1, ...dessous, tw: -0.35, av: bas, ar: der, o: { lean: 0.14, rootX: 0.02, bouche: 1, sourcils: -0.6 } };
  return geste(m, 0.72, [0.3, 0.55], [
    [0.17, { ax: -0.34, ay: 0.9, az: 0.46, aRz: 2.4, bx: -0.3, by: 0.2, bz: 0.48, bRz: -2.2, tw: -0.25, av: [0.45, -0.95], ar: [-0.2, -0.8], o: { lean: -0.14, headP: -0.1, sourcils: -0.5 } }, 'out'],
    [0.3, un, 'in'],
    [0.42, un, 'lin'],
    [0.55, deux, 'in'],
    [0.72, deux, 'lin'],
  ]);
}

/** Jet en cloche, par-dessus l'épaule de Gaspard : elle ramasse, puis se grandit. */
function acide(m: Main): IrisActionDef {
  const haut: K = { ax: 0.27, ay: 1.08, az: 0.42, aRz: 1.0, vise: 1, bx: 0.02, by: 0.16, bz: 0.36, bRz: -1.3, tw: 0.15, av: [0.08, -0.04], ar: [-0.45, -1.75], o: { lean: -0.3, rootY: 0.11, hipsY: 0.93, headP: -0.34, headR: 0.1, sourcils: 1, bouche: 1 } };
  return geste(m, 0.74, [0.36], [
    [0.2, { ax: -0.2, ay: 0.2, az: 0.4, aRz: -0.9, bx: 0.46, by: 0.66, bz: 0.14, bRz: 0.1, tw: -0.5, av: [0.75, -1.3], ar: [-0.35, -1.0], o: { lean: 0.36, headP: 0.05, sourcils: -0.4 } }, 'out'],
    [0.36, haut, 'out'],
    [0.62, { ...haut, ay: 1.04, aRz: 0.85 }, 'lin'],
    [0.8, { ax: 0.5, ay: 0.62, az: 0.24, aRz: 0.1, vise: 1, av: [0.45, -0.6], ar: [-0.3, -0.3], o: { lean: 0.08 } }, 'in'],
  ]);
}

/** Au ras du sol : elle lève le genou, puis plonge en grande fente. */
function grasse(m: Main): IrisActionDef {
  const fente: K = { ax: 0.47, ay: 0.6, az: 0.22, aRz: 0.9, vise: 1, bx: -0.38, by: 0.6, bz: 0.34, bRz: -0.4, tw: 0.3, av: [1.35, -1.45], ar: [-1.0, -0.08], o: { lean: 0.9, headP: -0.6, rootX: 0.18, sourcils: -0.5 } };
  return geste(m, 0.74, [0.36], [
    [0.18, { ax: -0.26, ay: 0.86, az: 0.46, aRz: 0.5, bx: 0.4, by: 0.42, bz: 0.24, tw: -0.45, av: [1.15, -1.7], ar: [-0.05, -0.1], o: { lean: -0.18, rootX: -0.1, rootY: 0.05, bouche: 1, sourcils: 0.6 } }, 'out'],
    [0.36, fente, 'in'],
    [0.66, { ...fente, ax: 0.5, ay: 0.56, o: { ...fente.o, rootX: 0.24 } }, 'lin'],
  ]);
}

/** Spirale lente : un tour complet sur une jambe, l'autre bras en couronne. */
function sucree(m: Main): IrisActionDef {
  const T = Math.PI * 2;
  const danse = (yaw: number, plus: K = {}): K => ({
    ax: 0.14, ay: 0.66, az: 0.74, aRz: 0.1, aRy: 0.9, bx: 0.02, by: 1.14, bz: 0.04, bRz: 2.6, tw: 0.1,
    av: [0.03, -0.02], ar: [0.75, -2.0], ...plus,
    o: { yaw, lean: -0.1, side: 0.1, rootY: 0.09, hipsY: 0.93, headR: 0.22, headP: -0.12, yeux: 1, bouche: 0 },
  });
  return geste(m, 0.9, [0.55], [
    [0.14, { ax: 0.24, ay: 0.45, az: 0.0, aRz: 0.4, bx: 0.24, by: 0.55, bz: 0.02, tw: -0.5, av: [0.55, -1.0], ar: [-0.3, -0.8], o: { yaw: -0.5, lean: 0.2 } }, 'out'],
    [0.26, danse(T * 0.22), 'in'],
    [0.38, danse(T * 0.6), 'lin'],
    [0.55, { ...danse(T), ax: 0.48, ay: 0.66, az: 0.32, aRy: 0, vise: 1 }, 'out'],
    [0.74, { ...danse(T * 1.015), ax: 0.48, ay: 0.68, az: 0.34, aRy: 0, vise: 1 }, 'lin'],
  ], { yaw: T });
}

/** Saupoudrage : elle pivote face à la salle et secoue à bout de bras, la hanche sortie. */
function salee(m: Main): IrisActionDef {
  const k = (ay: number, aRz: number, side: number): K => ({
    ax: 0.1, ay, az: 0.6, aRz, vise: 1, bx: -0.04, by: 0.1, bz: 0.36, bG: 0, tw: -0.15,
    av: [0.06, -0.04], ar: [-0.04, -0.02],
    o: { yaw: 1.3, side, ecart: 0.26, headY: -0.55, headP: -0.22, headR: -side, lean: -0.06, hipsY: 0.89, yeux: 1, bouche: 1, sourcils: 0.6 },
  });
  return geste(m, 0.78, [0.32], [
    [0.14, { ax: 0.26, ay: 0.4, az: 0.06, aRz: 1.4, bx: 0.2, by: 0.3, bz: 0.3, av: [0.5, -0.9], ar: [-0.2, -0.6], o: { yaw: 0.35, lean: 0.25, headP: 0.2 } }, 'out'],
    [0.3, k(1.18, -0.5, 0.24), 'out'],
    [0.38, k(1.05, -1.35, 0.08), 'io'],
    [0.46, k(1.2, -0.4, 0.26), 'io'],
    [0.54, k(1.05, -1.35, 0.06), 'io'],
    [0.62, k(1.2, -0.4, 0.26), 'io'],
    [0.7, k(1.08, -1.2, 0.14), 'io'],
  ]);
}

/** Mousse : les deux pompes à bout de bras, puis le recul qui la soulève. */
function mousse(m: Main): IrisActionDef {
  const tendu: K = { ax: 0.54, ay: 0.42, az: 0.16, aRz: 0.05, vise: 1, bx: 0.52, by: 0.36, bz: 0.16, bRz: 0.0, bvise: 1, tw: 0.05, av: [1.1, -1.35], ar: [-0.9, -0.15], o: { lean: 0.42, headP: -0.25, rootX: 0.14, bouche: 1, sourcils: -0.4 } };
  const recul: K = { ax: -0.16, ay: 0.92, az: 0.54, aRz: 2.0, bx: -0.2, by: 0.86, bz: 0.56, bRz: 2.1, tw: 0, av: [1.35, -0.6], ar: [-0.3, -0.6], o: { lean: -0.62, rootX: -0.42, rootY: 0.12, hipsY: 0.9, headP: 0.2, bouche: 1, sourcils: 1.2 } };
  return geste(m, 0.82, [0.32, 0.33], [
    [0.18, { ax: 0.14, ay: 0.12, az: 0.34, aRz: 0.1, bx: 0.14, by: 0.12, bz: 0.34, bRz: 0.1, tw: 0, av: [0.8, -1.35], ar: [-0.3, -1.1], o: { lean: 0.36, headP: -0.12, sourcils: -0.5 } }, 'out'],
    [0.32, tendu, 'in'],
    [0.4, tendu, 'lin'],
    [0.55, recul, 'out'],
    [0.7, { ...recul, ay: 0.82, by: 0.76, o: { ...recul.o, rootY: 0, hipsY: 0.82, rootX: -0.4, lean: -0.36 } }, 'io'],
  ]);
}

/** Changement d'embout : pistolet au nez, une dose versée, on visse, on ressert. */
function embout(m: Main): IrisActionDef {
  const face = (by: number, bx: number, f1: number, o: K['o'] = {}): K => ({
    ax: 0.5, ay: 0.42, az: 0.16, aRz: 1.45, aRy: 0.3, bx: bx + 0.15, by: by - 0.08, bz: 0.0, bG: 0, f1: [0.5, f1 - 0.08, 0.14],
    av: [0.3, -0.45], ar: [-0.2, -0.25], o: { yaw: 0.65, lean: 0.02, headP: 0.18, headR: 0.14, sourcils: -0.3, ...o },
  });
  return geste(m, 0.9, [0.78], [
    [0.14, face(1.0, 0.36, 1.0, { headP: -0.05 }), 'out'],
    [0.28, face(0.86, 0.34, 0.86), 'io'],
    [0.38, face(0.93, 0.3, 0.93, { bouche: 1 }), 'io'],
    [0.48, face(0.84, 0.36, 0.84), 'io'],
    [0.58, { ax: 0.2, ay: 0.8, az: 0.3, aRz: 2.2, bx: 0.3, by: 0.4, bz: 0.3, av: [0.35, -0.5], ar: [-0.25, -0.3], o: { lean: -0.12, yeux: 1 } }, 'out'],
    [0.78, { ax: 0.53, ay: 0.55, az: 0.24, aRz: 0.05, vise: 1, bx: 0.14, by: 0.6, bz: 0.4, bRz: 1.3, tw: 0.3, av: [0.7, -0.75], ar: [-0.55, -0.2], o: { lean: 0.22, rootX: 0.08 } }, 'in'],
    [0.86, { ax: 0.4, ay: 0.64, az: 0.24, aRz: 0.55, vise: 1, av: [0.6, -0.65], ar: [-0.45, -0.25], o: { lean: 0.04 } }, 'out'],
  ]);
}

/** Chien : genou à terre, le bocal secoué à deux mains, puis lancé d'un coup de poignet bas. */
function chien(m: Main): IrisActionDef {
  // Genou arrière au sol, pied avant à plat.
  const genoux = { av: [1.5, -1.5] as [number, number], ar: [-0.05, -1.55] as [number, number] };
  const bocal = (ay: number, roule: number, o: K['o'] = {}): K => ({
    ax: 0.4, ay, az: 0.13, aG: 0, aRz: roule, bx: 0.4, by: ay, bz: 0.13, bG: 0, f1: [0.43, ay + 0.02, 0], tw: 0, ...genoux,
    o: { yaw: 0.55, lean: 0.2, headP: 0.12, sourcils: -0.5, bouche: 1, ...o },
  });
  return geste(m, 0.92, [0.66], [
    [0.14, bocal(0.42, 0, { headP: 0.3 }), 'out'],
    [0.22, bocal(0.86, 0.9, { lean: 0.04, headP: -0.15 }), 'io'],
    [0.29, bocal(0.46, -0.6), 'io'],
    [0.36, bocal(0.86, 0.9, { lean: 0.04, headP: -0.15 }), 'io'],
    [0.43, bocal(0.46, -0.6), 'io'],
    // Elle arme derrière la hanche, puis le poignet claque au ras du sol.
    [0.54, { ax: -0.3, ay: 0.3, az: 0.34, aRz: -1.6, bx: 0.36, by: 0.6, bz: 0.14, bG: 0, tw: -0.7, ...genoux, o: { lean: 0.18, sourcils: -0.7 } }, 'out'],
    [0.66, { ax: 0.55, ay: 0.14, az: 0.2, aRz: 0.15, vise: 1, bx: -0.3, by: 0.52, bz: 0.4, bG: 0, tw: 0.55, ...genoux, o: { lean: 0.55, rootX: 0.1, headP: -0.35, bouche: 1, sourcils: -0.5 } }, 'in'],
    [0.82, { ax: 0.54, ay: 0.3, az: 0.24, aRz: 0.7, vise: 1, bx: -0.3, by: 0.54, bz: 0.4, bG: 0, tw: 0.5, ...genoux, o: { lean: 0.46, rootX: 0.08, headP: -0.3, yeux: 1 } }, 'out'],
  ]);
}

/** Coco givrée : elle mouline la sorbetière à la hanche, puis tire bras tendu en détournant la tête. */
function cocoGivree(m: Main): IrisActionDef {
  const s = m === 'D' ? 1 : -1;
  // La main libre tourne la manivelle au-dessus de la sorbetière, calée sur la hanche.
  const tour = (i: number): K => {
    const a = (i / 4) * Math.PI * 2;
    return {
      ax: 0.2, ay: 0.14, az: 0.3, aRz: -0.5, bx: 0.3 + Math.cos(a) * 0.14, by: 0.44 + Math.sin(a) * 0.13, bz: 0.02, bG: 0,
      f1: [0.3, 0.27, 0.06], tw: 0.1, av: [0.35, -0.7], ar: [-0.3, -0.5],
      o: { side: -0.14 * s, lean: 0.2 + Math.sin(a) * 0.05, headP: 0.3, headR: 0.12 * s, sourcils: -0.3, bouche: i % 2 },
    };
  };
  const froid: K = {
    ax: 0.56, ay: 0.82, az: 0.3, aRz: 0, vise: 1, bx: -0.16, by: 0.9, bz: 0.2, bRz: 1.6, bG: 0, tw: 0.45, av: [0.5, -0.45], ar: [-0.55, -0.2],
    o: { lean: -0.2, headY: 0.95 * s, headP: -0.16, headR: -0.2 * s, yeux: 1, bouche: 2, sourcils: 1.2, shrug: 0.6 },
  };
  return geste(m, 0.98, [0.66], [
    [0.1, tour(0), 'out'], [0.17, tour(1), 'lin'], [0.23, tour(2), 'lin'], [0.29, tour(3), 'lin'], [0.35, tour(4), 'lin'], [0.41, tour(5), 'lin'], [0.47, tour(6), 'lin'],
    [0.66, froid, 'out'],
    [0.84, { ...froid, ay: 0.86, o: { ...froid.o, rootX: -0.08 } }, 'lin'],
  ]);
}

/** Boucanée : elle souffle dans l'embout, balaie en reculant et chasse la fumée de l'autre main. */
function boucanee(m: Main): IrisActionDef {
  const s = m === 'D' ? 1 : -1;
  const souffle = (o: K['o']): K => ({
    ax: 0.34, ay: 0.8, az: 0.02, aRz: 1.5, aRy: -0.3, bx: 0.14, by: 0.18, bz: 0.4, bG: 0, tw: -0.1, av: [0.3, -0.45], ar: [-0.2, -0.25],
    o: { yaw: 0.7, lean: 0.04, headP: 0.1, ...o },
  });
  // Le balayage : le bras part de côté et traverse, le corps recule d'un pas.
  const balaie = (az: number, rootX: number, vent: number): K => ({
    ax: 0.46 - Math.abs(az) * 0.2, ay: 0.46, az, aRz: 0.05, aRy: az * 1.4, vise: 0.6,
    bx: 0.3, by: 0.86 + vent * 0.14, bz: 0.12 + vent * 0.22, bRz: 1.4 + vent, bG: 0, tw: az * 0.5, av: [0.75, -0.55], ar: [-0.55, -0.75],
    o: { rootX, lean: -0.22, headY: -0.3 * s * vent, headP: -0.05, yeux: vent > 0 ? 1 : 0, bouche: 1, sourcils: -0.3 },
  });
  return geste(m, 0.96, [0.46], [
    [0.14, souffle({ headP: 0.22, sourcils: 0.6, lean: -0.1 }), 'out'],
    [0.3, souffle({ lean: 0.18, headP: 0.02, yeux: 1, bouche: 2, shrug: 0.5 }), 'io'],
    [0.46, balaie(0.72, -0.08, 0.6), 'out'],
    [0.6, balaie(0.3, -0.2, -0.6), 'lin'],
    [0.74, balaie(-0.08, -0.32, 0.8), 'lin'],
    [0.86, balaie(0.4, -0.36, -0.5), 'io'],
  ]);
}

const TIRS: Record<SauceId, (m: Main) => IrisActionDef> = { piquante, acide, grasse, sucree, salee, mousse, chien, cocoGivree, boucanee };

/** Saupoudrage : toujours de la main gauche, la seule qu'on voit quand elle fait face. */
export const mainDuTir = (s: SauceId, main: Main): Main => (s === 'salee' ? 'G' : main);

/** `forme` 2 : le geste de la seconde forme (iris-tirs-formes.ts) ; il part au premier `onHit`. */
export const nomDuTir = (s: SauceId, main: Main, forme?: 2): IrisTir =>
  forme === 2 ? nomDeForme(s, main) : `tir${(s[0].toUpperCase() + s.slice(1)) as Capitalize<SauceId>}${main}`;

export const IRIS_TIRS = Object.fromEntries(
  (['D', 'G'] as const).flatMap((m) => [
    ...(Object.keys(TIRS) as SauceId[]).map((s) => [nomDuTir(s, m), TIRS[s](m)]),
    [`embout${m}`, embout(m)],
  ]).concat(Object.entries(formesDeTir(geste))),
) as Record<IrisTir, IrisActionDef>;

// --- Capacités et réactions -------------------------------------------------------

export type IrisScene = 'capDouble' | 'capNappage' | 'capBouillon' | 'capParavent' | 'sursaut' | 'reposLunettes';

/** `face` : pivot ajouté à toute la scène, pour que la salle voie le geste. */
const scene = (dur: number, from: 'guard' | 'rest', cles: Cle[], fin: Partial<Record<IrisK, number>> = {}, face = 0, m: Main = 'D'): IrisActionDef => ({
  dur, from, keys: [{ t: 0, p: {} }, ...cles.map(([t, k, ease]) => ({ t, ease: ease ?? ('io' as const), p: cle(m, { ...k, o: { ...k.o, yaw: (k.o?.yaw ?? 0) + face } }) })), { t: 1, ease: 'io', p: fin }],
});

const T = Math.PI * 2;
const croix: K = { ax: 0.24, ay: 1.08, az: -0.04, aRz: 2.0, bx: 0.3, by: 1.0, bz: -0.04, bRz: 1.1, tw: 0, av: [0.25, -0.5], ar: [-0.2, -0.35], o: { lean: -0.16, headP: -0.2, bouche: 1, sourcils: 1 } };
const ouvert: K = { ax: 0.1, ay: 0.62, az: 0.76, aRz: 0.1, aRy: 1.1, bx: 0.1, by: 0.62, bz: 0.76, bRz: 0.1, bRy: 1.1, tw: 0, av: [0.4, -0.6], ar: [-0.3, -0.4] };
const mur: K = { ax: 0.4, ay: 0.95, az: 0.36, aRz: 1.35, bx: 0.4, by: 0.92, bz: 0.36, bRz: 1.45, tw: 0, av: [0.9, -1.0], ar: [-0.75, -0.15], o: { lean: 0.16, headP: -0.1, sourcils: -0.5, bouche: 1 } };

export const IRIS_SCENES: Record<IrisScene, IrisActionDef> = {
  // Double dose : les deux moulinets au-dessus de la tête, puis en position, très bas.
  capDouble: scene(1.0, 'guard', [
    [0.16, { ax: 0.2, ay: 0.3, az: 0.3, aRz: -1.2, bx: 0.2, by: 0.3, bz: 0.3, bRz: -1.2, av: [0.7, -1.2], ar: [-0.3, -0.9], o: { lean: 0.3 } }, 'out'],
    [0.38, { ...croix, aS: T * 2, bS: T * 2, o: { ...croix.o, rootY: 0.16, hipsY: 0.93 } }, 'out'],
    [0.6, { ...croix, aS: T * 3, bS: T * 3 }, 'in'],
    [0.76, { ax: 0.5, ay: 0.4, az: 0.34, aRz: -0.1, vise: 1, bx: 0.3, by: 0.9, bz: 0.3, bRz: 0.5, aS: T * 3, bS: T * 3, av: [1.0, -1.25], ar: [-0.8, -0.3], o: { lean: 0.34, sourcils: -0.8 } }, 'out'],
    [0.88, { ax: 0.5, ay: 0.4, az: 0.34, aRz: -0.1, vise: 1, bx: 0.3, by: 0.9, bz: 0.3, bRz: 0.5, aS: T * 3, bS: T * 3, av: [1.0, -1.25], ar: [-0.8, -0.3], o: { lean: 0.34, sourcils: -0.8 } }, 'lin'],
  ], { rS: T * 3, lS: T * 3 }),
  // Grand nappage : elle arrose en tournant, les bras en croix.
  capNappage: scene(1.15, 'guard', [
    [0.18, { ax: 0.24, ay: 0.4, az: -0.02, aRz: 0.2, bx: 0.24, by: 0.6, bz: -0.02, av: [0.6, -1.1], ar: [-0.35, -0.9], o: { yaw: -0.8, lean: 0.25 } }, 'out'],
    [0.34, { ...ouvert, o: { yaw: T * 0.3, rootY: 0.1, hipsY: 0.93, bouche: 1, sourcils: 1 } }, 'in'],
    [0.5, { ...ouvert, o: { yaw: T * 0.75, rootY: 0.18, hipsY: 0.93, bouche: 1, sourcils: 1 } }, 'lin'],
    [0.66, { ...ouvert, o: { yaw: T * 1.2, rootY: 0.12, hipsY: 0.93, bouche: 1, sourcils: 1 } }, 'lin'],
    [0.82, { ax: 0.1, ay: 1.05, az: 0.42, aRz: 1.4, bx: 0.3, by: 0.3, bz: 0.4, bRz: -0.8, av: [0.75, -0.9], ar: [-0.6, -0.15], o: { yaw: T + 0.6, lean: -0.14, headY: -0.3, bouche: 1, sourcils: 1 } }, 'out'],
    [0.9, { ax: 0.1, ay: 1.05, az: 0.42, aRz: 1.4, bx: 0.3, by: 0.3, bz: 0.4, bRz: -0.8, av: [0.75, -0.9], ar: [-0.6, -0.15], o: { yaw: T + 0.6, lean: -0.14, headY: -0.3, sourcils: 1 } }, 'lin'],
  ], { yaw: T }),
  // Bouillon : elle range une pompe, secoue la fiole et la lance à Gaspard.
  capBouillon: scene(1.4, 'guard', [
    [0.14, { bx: 0.3, by: 0.5, bz: 0.14, bG: 0, f1: [0.34, 0.54, -0.14], o: { headP: 0.2 } }, 'out'],
    [0.24, { bx: 0.32, by: 0.78, bz: 0.14, bG: 0, f1: [0.36, 0.82, -0.14] }, 'io'],
    [0.32, { bx: 0.3, by: 0.52, bz: 0.14, bG: 0, f1: [0.34, 0.56, -0.14] }, 'io'],
    [0.4, { bx: 0.32, by: 0.8, bz: 0.14, bG: 0, f1: [0.36, 0.84, -0.14], o: { bouche: 1, sourcils: 1 } }, 'io'],
    // Grand élan, puis l'envoi.
    [0.56, { bx: -0.3, by: 0.3, bz: 0.34, bG: 0, f1: [-0.34, 0.3, -0.34], av: [0.85, -1.2], ar: [-0.4, -0.9], o: { lean: 0.28, twist: -0.4 } }, 'out'],
    [0.68, { bx: 0.4, by: 0.98, bz: 0.2, bG: 0, f1: [0.75, 1.25, -0.1], av: [0.5, -0.4], ar: [-0.6, -0.3], o: { lean: -0.05, rootY: 0.08, hipsY: 0.93, twist: 0.4, headP: -0.3, bouche: 1, sourcils: 1 } }, 'in'],
    [0.82, { bx: 0.4, by: 0.96, bz: 0.22, bG: 0, f1: [1.5, 1.15, 0], av: [0.5, -0.45], ar: [-0.5, -0.3], o: { headP: -0.2, headR: 0.2, yeux: 1 } }, 'out'],
    [0.83, { bx: 0.4, by: 0.96, bz: 0.22, bG: 0, o: { f1: 0, headR: 0.2 } }, 'lin'],
  ], {}, 0.15, 'G'),
  // Paravent : les deux pompes balaient du sol au plafond et tiennent le mur.
  capParavent: scene(1.2, 'guard', [
    [0.18, { ax: 0.42, ay: 0.12, az: 0.34, aRz: -0.7, bx: 0.42, by: 0.12, bz: 0.34, bRz: -0.7, av: [1.0, -1.6], ar: [-0.3, -1.3], o: { lean: 0.55, headP: -0.3, sourcils: -0.5 } }, 'out'],
    [0.4, mur, 'out'],
    [0.5, { ...mur, ay: 0.86, by: 1.0 }, 'io'],
    [0.62, { ...mur, ay: 1.0, by: 0.84 }, 'io'],
    [0.82, mur, 'io'],
  ], {}, 0.45),
  // Ça saute ! Elle bondit en arrière, les bras devant le nez.
  sursaut: scene(0.7, 'guard', [
    [0.22, { ax: 0.3, ay: 0.82, az: 0.14, aRz: 1.6, bx: 0.3, by: 0.74, bz: 0.14, bRz: 1.5, av: [0.9, -1.5], ar: [0.1, -1.1], o: { rootX: -0.22, rootY: 0.16, hipsY: 0.93, lean: -0.34, headP: -0.2, bouche: 2, sourcils: 1.3 } }, 'out'],
    [0.5, { ax: 0.28, ay: 0.8, az: 0.16, aRz: 1.5, bx: 0.28, by: 0.72, bz: 0.16, bRz: 1.4, av: [0.7, -1.1], ar: [-0.35, -0.7], o: { rootX: -0.3, lean: -0.14, bouche: 1, sourcils: 1.3 } }, 'in'],
  ], {}, 0.8),
  // Attente : elle remonte ses lunettes, le menton relevé, puis inspecte la salle.
  reposLunettes: scene(2.4, 'rest', [
    [0.18, { ax: 0.2, ay: 0.86, az: 0.1, o: { headP: 0.22, lean: 0.06 } }, 'out'],
    [0.3, { ax: 0.21, ay: 0.95, az: 0.09, o: { headP: -0.12, sourcils: 0.6 } }, 'out'],
    [0.42, { ax: 0.21, ay: 0.94, az: 0.09, o: { headP: -0.14, sourcils: 0.8, yeux: 1 } }, 'lin'],
    [0.6, { ax: 0.1, ay: 0.2, az: 0.34, o: { headP: -0.1, headY: -0.5, lean: -0.06, hipsY: 0.93 } }, 'io'],
    [0.8, { ax: 0.1, ay: 0.2, az: 0.34, o: { headP: -0.12, headY: 0.3, headR: 0.14, bouche: 1 } }, 'io'],
  ], {}, 0.85),
};
