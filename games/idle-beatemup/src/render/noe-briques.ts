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
import { Ecrit, GARDE, type Famille, type NoeActionDef, type NomCoup, bras, frappe, lire, COUPS } from './noe-poses';

export { Ecrit, GARDE, COUPS, bras, frappe, lire };
export type { Famille, Lame, NoeActionDef, NomCoup };

/** Couteau sorti par défaut pour chaque famille. */
export const LAME_DE: Record<Famille, Lame> = { eminceur: 'eminceur', petit: 'bec', pain: 'pain', desosseur: 'desosseur', filet: 'filet' };
export const FAMILLE_DE: Partial<Record<Lame, Famille>> = {
  eminceur: 'eminceur', office: 'petit', bec: 'petit', econome: 'petit', canneleur: 'petit', pain: 'pain', desosseur: 'desosseur', filet: 'filet',
};

/** Où la main droite va chercher chaque lame (les absentes : à la poitrine). */
const PRISE: Partial<Record<Lame, [number, number, number, number, number, number]>> = {
  filet: [-0.04, 0.95, -0.44, 0.2, -0.75, 0.6],
  pain: [-0.02, 0.98, -0.3, -0.3, -0.6, -0.7],
  desosseur: [0.16, 0.14, -0.3, 0.3, -0.95, 0],
  huitres: [0.16, 0.14, -0.3, 0.3, -0.95, 0],
  eminceur: [-0.14, 0.34, -0.38, -0.2, -0.6, 0.75],
  fusil: [0.14, 0.08, -0.32, -0.1, -1, 0],
};

/** La main droite part vers l'étui ; à `t` + `apres`, la lame jaillit. */
export function degainer(e: Ecrit, t: number, lame: Lame, apres = 0): void {
  e.cle(t, bras('r', PRISE[lame] ?? [0.3, 0.46, -0.06, 0.05, 1, -0.1]));
  e.lame(t + apres, 'R', lame);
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

export interface Reglages {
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

/** Un geste : `ecrire` pose les clés ; la sortie de lame et le retour en garde sont ajoutés. */
export function geste(r: Reglages, ecrire: (e: Ecrit) => void): NoeActionDef {
  const e = new Ecrit();
  ecrire(e);
  degainer(e, r.sortie, r.lame ?? LAME_DE[r.finit]);
  e.retour(1);
  return { dur: r.dur, pistes: e.pistes, lames: e.lames, hits: e.hits, from: 'guard', prend: r.prend, finit: r.finit };
}
