// Poste 2 de la Cambuse, le Jardin : fabrique des fiches. Un corps = une table de
// hauteurs (silhouette partagée par le volume, le visage, les bras et les collisions),
// peinte par une teinte, avec courbure de côté (croissants) et relief (côtes, rides).

import { mk, type Body, type Spec } from './kit';
import { profilTable, feuille, tige } from './forme-corps';
import { fois, lisse, marbre, melange, grain, profil, rgb, tube, galet, ovale, miette, courbeContour, type RGB, type V3 } from './izakaya-braise-outils';
import type { Shape } from '../render/lowpoly';
import type { EnemyDef } from './types';

export { feuille, tige, fois, lisse, marbre, melange, grain, profil, rgb, tube, galet, ovale, miette, courbeContour };
export type { RGB, V3, Shape };

export interface OptsVolume {
  seg?: number;
  rangs?: number;
  lustre?: number;
  n?: number;
  /** Décalage du centre selon la hauteur : de côté (croissant), d'avant en arrière. */
  cz?: (y: number) => number;
  cx?: (y: number) => number;
  relief?: (a: number, y: number) => number;
}

type Table = ReturnType<typeof profilTable>;

/** Volume tiré d'une table de silhouette. */
export function volume(s: Shape, P: Pick<Table, 'y0' | 'y1' | 'front' | 'half'>, teinte: (p: V3) => RGB, o: OptsVolume = {}): void {
  const n = o.rangs ?? 12;
  const rangs = [];
  for (let j = 0; j <= n; j++) {
    // Rangs resserrés aux bouts : sommets arrondis.
    const u = 0.4 * (j / n) + 0.6 * (0.5 - 0.5 * Math.cos((Math.PI * j) / n));
    const y = P.y0 + (P.y1 - P.y0) * u;
    rangs.push({ y, x: P.front(y), z: P.half(y), cx: o.cx?.(y), cz: o.cz?.(y) });
  }
  profil(s, rangs, teinte, { seg: o.seg ?? 22, lustre: o.lustre ?? 0.35, n: o.n, relief: o.relief });
}

type Fiche = Omit<Spec, 'sculpt' | 'shape' | 'kind' | 'h' | 'color' | 'matter' | 'top'> & {
  matter?: Spec['matter'];
  /** Lignes [y, avant, demi-largeur] de bas en haut. */
  table: [number, number, number][];
  /** Peau à hauteur des yeux (paupières). */
  lid: string;
  peint: (p: V3) => RGB;
  vol?: OptsVolume;
  /** Accessoires et détails (avant le visage dans le maillage, peu importe). */
  plus?: (s: Shape, b: Body) => void;
};

/** Fiche complète à partir d'une table de silhouette. */
export function fiche(f: Fiche): EnemyDef {
  const { table, lid, peint, vol, plus, face, ...sp } = f;
  const P = profilTable(table);
  return mk({
    matter: 'legume',
    ...sp,
    kind: 'long',
    h: P.y1 - P.y0,
    color: lid,
    shape: P,
    face: { lid, ...face },
    sculpt: (s, b) => {
      volume(s, P, peint, vol);
      plus?.(s, b);
    },
  });
}

/** Fiche d'un ennemi plat (feuille, palet) : le corps est entièrement à `plus`. */
export function plat(f: Omit<Spec, 'sculpt' | 'color' | 'matter' | 'kind'> & { lid: string; dessine: (s: Shape, b: Body) => void }): EnemyDef {
  const { lid, dessine, face, ...sp } = f;
  return mk({ matter: 'legume', ...sp, kind: 'slab', color: lid, face: { lid, ...face }, sculpt: dessine });
}

/** Dégradé marbré avec anneaux (racines) : `n` cercles sombres irréguliers. */
export function ecorce(bas: string, haut: string, y0: number, y1: number, o: { anneaux?: number; taches?: number; f?: number; terre?: string } = {}): (p: V3) => RGB {
  const base = marbre(bas, haut, y0, y1, o.taches ?? 0.16, o.f ?? 9);
  const terre = o.terre ? rgb(o.terre) : null;
  return (p) => {
    let c = base(p);
    if (o.anneaux) {
      const t = ((p[1] - y0) / (y1 - y0)) * o.anneaux + grain(p, 4, 3) * 0.7;
      c = fois(c, 1 - 0.3 * Math.max(0, Math.cos(t * Math.PI * 2)) ** 10);
    }
    if (terre) c = melange(c, terre, lisse(0.56, 0.78, grain(p, 5.5, 7)) * 0.75);
    return c;
  };
}

/** Bandeau de toile noué (couleur, pans sur le côté) à la hauteur y. */
export function bandana(s: Shape, b: Pick<Body, 'front' | 'half'>, y: number, haut: number, color: string, pois = '#f4ead0'): void {
  const pts: V3[] = Array.from({ length: 12 }, (_, i): V3 => {
    const a = (i / 12) * Math.PI * 2;
    return [Math.cos(a) * (b.front(y) + 0.012), y + Math.cos(a) * 0.012, Math.sin(a) * (b.half(y) + 0.012)];
  });
  tube(s, pts, () => [haut / 2, 0.016], 18, 5, rgb(color), { ferme: true, plat: [0, 1, 0], lustre: 0.1 });
  const z = -(b.half(y) + 0.03);
  miette(s, [-0.04, y, z], haut * 0.55, color);
  for (const [dx, dy] of [[-0.17, -0.02], [-0.11, -0.14]]) tube(s, [[-0.05, y, z], [-0.05 + dx * 0.6, y + dy * 0.3, z - 0.04], [-0.05 + dx, y + dy, z - 0.03]], (t) => [haut * (0.25 + t * 0.25), 0.012], 4, 4, rgb(color), { plat: [0, 1, 0.3] });
  for (const a of [-0.5, 0, 0.5]) miette(s, [Math.cos(a) * (b.front(y) + 0.028), y, Math.sin(a) * (b.half(y) + 0.028)], 0.014, pois, 0.1);
}
