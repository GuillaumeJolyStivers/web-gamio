// Les briques communes des gestes de Noé. Un fichier `noe-gestes-*.ts` n'a besoin que
// de ce module (le mode d'emploi est en tête de noe-gestes.ts).
//
//   geste(réglages, écrire)   un geste complet : le squelette de départ et de fin
//   enchaine(e, coups)        une suite de coups, armés et suivis calés tout seuls
//   rafale(e, t0, t1, n, o)   n coups serrés, mains alternées
//   frappe(e, t, main, coup)  un seul coup (voir COUPS dans noe-poses.ts)
//   bras(main, [x,y,z,dx,dy,dz])  une position de main et de lame, écrite pour la droite
//   e.cle(t, {...}, courbe)   une image-clé libre
//   e.pas(pied, t0, t1, x, z) un pas (le pied ne bouge qu'en l'air)
//   bond(e, t0, t1, haut)     un saut sur place, pieds ramassés
//   vrille(e, t0, t1, tours)  un bond avec pirouette
//   replacer(e, t0, t1)       les deux pieds reviennent à la garde
//   degainer(e, t, lame)      la main va à l'étui et prend `lame` (l'ancienne y rentre)
//   rengainer(e, t, main)     la main se vide

import type { Lame } from './noe-lames';
import { Ecrit, GARDE, type Famille, type NoeActionDef, type NomCoup, type FxGeste, type Gerbe, type Lien, type Bloc, type Aliment, type Ancre, type Forme, type P, bras, frappe, lire, COUPS } from './noe-poses';

export { Ecrit, GARDE, COUPS, bras, frappe, lire };
export type { Famille, Lame, NoeActionDef, NomCoup, FxGeste, Gerbe, Lien, Bloc, Aliment, Ancre, Forme, P };

/** Couteau sorti par défaut pour chaque famille. */
export const LAME_DE: Record<Famille, Lame> = { eminceur: 'eminceur', petit: 'bec', pain: 'pain', desosseur: 'desosseur', filet: 'filet' };
export const FAMILLE_DE: Partial<Record<Lame, Famille>> = {
  eminceur: 'eminceur', office: 'petit', bec: 'petit', econome: 'petit', canneleur: 'petit', pain: 'pain', desosseur: 'desosseur', filet: 'filet',
};

/** Prise en main à l'étui : [x, y, z, direction de la lame] (repère du torse). */
const PRISE: Partial<Record<Lame, [number, number, number, number, number, number]>> = {
  // Les trois que l'on voit le plus : la main se pose exactement sur le manche rangé.
  eminceur: [-0.19, 0.31, -0.22, -0.16, -0.7, 0.7],
  filet: [-0.29, 0.82, -0.34, 0.27, -0.71, 0.65],
  pain: [-0.5, 0.72, 0.35, 0.65, -0.45, -0.61],
  desosseur: [0.16, 0.14, -0.3, 0.3, -0.95, 0],
  huitres: [0.16, 0.14, -0.3, 0.3, -0.95, 0],
  fusil: [0.14, 0.08, -0.32, -0.1, -1, 0],
};

/** La main part vers l'étui ; à `t` elle y est, et la lame la suit. */
export function degainer(e: Ecrit, t: number, lame: Lame): void {
  const prise = PRISE[lame] ?? [0.3, 0.46, -0.06, 0.05, 1, -0.1];
  if (lame === 'pain') {
    // Le manche est derrière l'épaule gauche : la gauche le tire, puis le passe.
    const [x, y, z, dx, dy, dz] = prise;
    e.cle(t, { lx: x, ly: y, lz: z, lxd: dx, lyd: dy, lzd: dz });
    e.lame(t, 'L', 'pain');
    const u = Math.min(0.985, t + 0.075);
    e.cle(u, { lx: 0.34, ly: 0.66, lz: 0.04, lxd: 0.1, lyd: 1, lzd: -0.1, ...bras('r', [0.36, 0.56, -0.08, 0.15, 0.98, 0]) });
    e.lame(u, 'R', 'pain');
    e.lame(u + 0.004, 'L', 'office');
    return;
  }
  e.cle(t, bras('r', prise));
  e.lame(t, 'R', lame);
  // La main reste un instant sur le manche.
  if (t < 0.97) e.cle(t + 0.02, bras('r', prise));
}

export function rengainer(e: Ecrit, t: number, main: 'R' | 'L' = 'L'): void {
  e.lame(t, main, null);
}

/** [instant, main, coup, force] */
export type Coups = [number, 'r' | 'l', NomCoup, number?][];

export function enchaine(e: Ecrit, coups: Coups, o: { av?: number; ap?: number } = {}): void {
  coups.forEach(([t, main, nom, force], i) => {
    const voisin = (d: number) => {
      for (let j = i + d; j >= 0 && j < coups.length; j += d) if (coups[j][1] === main) return Math.abs(coups[j][0] - t);
      return 0.3;
    };
    frappe(e, t, main, nom, Math.min(o.av ?? 0.09, voisin(-1) * 0.55), Math.min(o.ap ?? 0.07, voisin(1) * 0.4), { force });
  });
}

/** `n` coups régulièrement répartis de `t0` à `t1`, une main puis l'autre. */
export function rafale(
  e: Ecrit, t0: number, t1: number, n: number,
  o: { coup: NomCoup | NomCoup[]; mains?: ('r' | 'l')[]; force?: (i: number) => number; av?: number; ap?: number },
): number[] {
  const mains = o.mains ?? ['r', 'l'];
  const noms = Array.isArray(o.coup) ? o.coup : [o.coup];
  const temps = Array.from({ length: n }, (_, i) => (n > 1 ? t0 + ((t1 - t0) * i) / (n - 1) : t0));
  enchaine(e, temps.map((t, i) => [t, mains[i % mains.length], noms[i % noms.length], o.force?.(i)]), o);
  return temps;
}

/** Saut sur place de `t0` à `t1` : le corps monte de `haut`, les pieds se ramassent. */
export function bond(e: Ecrit, t0: number, t1: number, haut: number, o: { hy?: number; pli?: [number, number] } = {}): void {
  const d = t1 - t0;
  const [g, dr] = o.pli ?? [haut * 0.6, haut * 0.45];
  e.cle(t0, { rootY: 0, aLy: 0, aRy: 0 });
  e.cle(t0 + d * 0.48, { rootY: haut, aLy: g, aRy: dr, hy: 0.86 }, 'out');
  e.cle(t1, { rootY: 0, aLy: 0, aRy: 0, hy: o.hy ?? 0.64 }, 'in');
}

/** Bond avec `tours` pirouettes (les tours se cumulent d'une vrille à l'autre). */
export function vrille(e: Ecrit, t0: number, t1: number, tours = 1, haut = 0.4): void {
  const depart = lire(e.pistes.yaw ?? [], t0, 0);
  e.cle(t0, { yaw: depart });
  e.cle(t1, { yaw: depart + Math.PI * 2 * tours });
  bond(e, t0, t1, haut);
}

/** Les deux pieds reviennent à leur place de garde, l'un après l'autre. */
export function replacer(e: Ecrit, t0: number, t1: number, premier: 'L' | 'R' = 'L'): void {
  const m = (t0 + t1) / 2;
  const second = premier === 'L' ? 'R' : 'L';
  e.pas(premier, t0, m + 0.02, GARDE[`a${premier}x`], GARDE[`a${premier}z`], 0.08);
  e.pas(second, m - 0.02, t1, GARDE[`a${second}x`], GARDE[`a${second}z`], 0.07);
}

/** [x, y, z, direction de la lame] d'une main, écrite pour la DROITE (la gauche est en miroir). */
export type Main = [number, number, number, number, number, number];

/**
 * Position « comme on la voit » (x devant, y AU-DESSUS DES HANCHES, buste droit) vers
 * le repère du torse penché de `lean` : on écrit ce qu'on veut voir à l'écran.
 */
export function vu(lean: number, x: number, y: number, z: number, dx: number, dy: number, dz: number): Main {
  const c = Math.cos(lean), s = Math.sin(lean);
  return [x * c - y * s, x * s + y * c, z, dx * c - dy * s, dx * s + dy * c, dz];
}

/** Une clé des deux mains d'un coup, plus d'autres canaux. */
export function mains(e: Ecrit, t: number, r: Main | null, l: Main | null, autres: P = {}, courbe: 'io' | 'in' | 'out' | 'lin' = 'io'): void {
  e.cle(t, { ...(r ? bras('r', r) : {}), ...(l ? bras('l', l) : {}), ...autres }, courbe);
}

export interface Reglages {
  /** Effets et sons propres au geste. */
  fx?: FxGeste;
  /** Couteau exact en main au départ (économe, canneleur, huîtres…), sinon celui de la famille. */
  outil?: Lame;
  /** La durée est celle donnée, sans temps de rengaine ajouté (durées de COUPS.md). */
  exact?: boolean;
  /** Durée (s). */
  dur: number;
  /** Famille en main au départ et à la fin. */
  prend: Famille;
  finit: Famille;
  /** Instant (normalisé) où la main part chercher la lame de fin. */
  sortie: number;
  /** La lame de fin, si ce n'est pas celle par défaut de la famille. */
  lame?: Lame;
}

/** Temps ajouté à la fin d'un geste pour aller chercher la lame à son étui (s). */
const RENGAINE: Partial<Record<Famille, number>> = { eminceur: 0.16, filet: 0.16, pain: 0.24 };

/**
 * Un geste : `ecrire` pose les clés (de 0 à 1 sur `dur`) ; la sortie de la lame de fin
 * et le retour en garde sont ajoutés. Quand cette lame a un étui visible (éminceur,
 * filet, pain), le geste s'allonge juste assez pour que la main aille l'y prendre.
 */
export function geste(r: Reglages, ecrire: (e: Ecrit) => void): NoeActionDef {
  const e = new Ecrit();
  ecrire(e);
  const lame = r.lame ?? LAME_DE[r.finit];
  const rab = r.exact ? 0 : (RENGAINE[r.finit] ?? 0);
  const dur = r.dur + rab;
  let sortie = r.sortie;
  if (rab) {
    const k = r.dur / dur;
    for (const piste of Object.values(e.pistes)) for (const c of piste!) c.t *= k;
    for (const l of e.lames) l.t *= k;
    for (let i = 0; i < e.hits.length; i++) e.hits[i] *= k;
    // Le temps de retirer la main du dernier coup, puis d'atteindre le manche.
    sortie = Math.min(0.9, Math.max(r.sortie * k, e.hits[e.hits.length - 1] + 0.13 / dur));
  }
  degainer(e, sortie, lame);
  e.retour(1);
  return { dur, pistes: e.pistes, lames: e.lames, hits: e.hits, from: 'guard', prend: r.prend, finit: r.finit, fx: r.fx, outil: r.outil };
}
