// Poses de base de Noé et outils d'écriture des animations. Une action est faite de
// PISTES indépendantes (un canal = une suite d'instants, de valeurs et de courbes) :
// les deux bras, le buste et chaque pied s'animent chacun à leur rythme.
//
// Repère du torse : +X devant, -Z côté droit (celui de la caméra). Chaque main a une
// cible (rx, ry, rz / lx, ly, lz), la direction de sa lame (r?d / l?d) et un pôle de
// coude (r?c / l?c). Les PIEDS sont des cibles au sol (a?x, a?z ; `a?y` les lève) et
// les jambes les rejoignent : un pied posé ne glisse pas, quoi que fassent les hanches.

import { type Ease, type Pose, ease } from './pose';
import type { Lame } from './noe-lames';

export type NoeK =
  | 'rootY' | 'pitch' | 'yaw' | 'hx' | 'hy' | 'hz' | 'lean' | 'twist' | 'side' | 'hipT' | 'headP' | 'headY' | 'headR'
  | 'aLx' | 'aLy' | 'aLz' | 'aRx' | 'aRy' | 'aRz' | 'pL' | 'pR'
  | 'rx' | 'ry' | 'rz' | 'rxd' | 'ryd' | 'rzd' | 'rxc' | 'ryc' | 'rzc'
  | 'lx' | 'ly' | 'lz' | 'lxd' | 'lyd' | 'lzd' | 'lxc' | 'lyc' | 'lzc'
  /** `jet` : 0→1, la lame d'une main est lancée et rattrapée (`jetL` 1 : main gauche). */
  | 'jet' | 'jetL'
  /** 1 : la main gauche compte, index tendu. */
  | 'index' | 'cri' | 'yeux' | 'sourcils'
  /** 1 : il tire la langue (application). */
  | 'langue';

export type P = Partial<Pose<NoeK>>;

/** Garde : la base des combats. */
export const GARDE: Pose<NoeK> = {
  rootY: 0, pitch: 0, yaw: 0, hx: 0, hy: 0.83, hz: 0, lean: 0.5, twist: 0.2, side: 0, hipT: 0.06, headP: -0.4, headY: -0.14, headR: 0,
  aLx: 0.3, aLy: 0, aLz: 0.17, aRx: -0.24, aRy: 0, aRz: -0.19, pL: 0, pR: 0,
  rx: 0.46, ry: 0.33, rz: -0.37, rxd: 0.92, ryd: 0.3, rzd: -0.24, rxc: -0.5, ryc: -0.7, rzc: -0.8,
  lx: 0.4, ly: 0.69, lz: 0.23, lxd: 0.4, lyd: 0.91, lzd: 0.04, lxc: -0.3, lyc: -0.9, lzc: 0.8,
  jet: 0, jetL: 0, index: 0, cri: 0, yeux: 0, sourcils: -0.5, langue: 0,
};

/** Repos : plus droit, déhanché, les deux lames prêtes. */
export const REPOS: Pose<NoeK> = {
  ...GARDE,
  hy: 0.9, lean: 0.24, twist: 0.14, side: 0.03, hipT: -0.02, headP: -0.2, headY: -0.08, headR: -0.07,
  aLx: 0.19, aRx: -0.15, aLz: 0.15, aRz: -0.16,
  rx: 0.42, ry: 0.24, rz: -0.39, rxd: 0.9, ryd: -0.4, rzd: -0.24,
  lx: 0.4, ly: 0.54, lz: 0.23, lxd: 0.66, lyd: 0.75, lzd: 0.04, sourcils: 0,
};

export interface Cle {
  t: number;
  v: number;
  e: Ease;
}
export type Pistes = Partial<Record<NoeK, Cle[]>>;

/** Changement de couteau : à `t`, la main prend `lame` (l'ancienne rentre chez elle). */
export interface Echange {
  t: number;
  main: 'R' | 'L';
  lame: Lame | null;
}

export type Famille = 'eminceur' | 'petit' | 'pain' | 'desosseur' | 'filet';

// --- Effets et sons propres à un geste (données, lues par decoupe-fx et decoupe-sfx) ------

export type Forme =
  | 'de' | 'des' | 'copeau' | 'ruban' | 'batonnet' | 'tranche' | 'ecaille' | 'etincelle' | 'laniere' | 'rondelle' | 'miette' | 'noix' | 'crouton' | 'ficelle' | 'zeste' | 'petale';

/** Point d'accroche. 'cible' = `fx.cible`, sinon 0,9 devant Noé à hauteur 0,9. */
export type Ancre = 'mainR' | 'mainL' | 'pointeR' | 'pointeL' | 'piedR' | 'piedL' | 'cible';

/** Ce qu'un geste arrache à chaque impact (triplé au dernier). */
export interface Gerbe {
  forme: Forme;
  n: number;
  couleurs: string[];
  /** Revers d'un pétale (deuxième épaisseur, claire). */
  envers?: string;
  /** Durée de vie (s). */
  duree?: number;
  /** Vitesse moyenne [x, y, z] : x devant Noé, z < 0 vers la salle. Remplace le motif. */
  elan?: [number, number, number];
  /**
   * 'gerbe' (défaut) : éclats ; 'ruban' : longue chaîne qui file ; 'spirale' : chaîne en
   * tire-bouchon ; 'fontaine' : jet vers le haut ; 'file' : posés en file derrière lui ;
   * 'etoile' ; 'croix' : deux traits croisés ; 'quadrillage' ; 'zigzag' ; 'saut' : un
   * seul gros morceau qui bondit. 'etincelle' sans motif : au croisement des deux lames.
   */
  motif?: 'gerbe' | 'petales' | 'ruban' | 'spirale' | 'fontaine' | 'file' | 'etoile' | 'croix' | 'quadrillage' | 'zigzag' | 'saut';
}

/** Bout tendu (ficelle, peau, nerf) entre deux accroches, pendant `de` → `a` (progres). */
export interface Lien {
  de: number;
  a: number;
  p0: Ancre;
  p1: Ancre;
  /** Alternées d'un maillon à l'autre. */
  couleurs: string[];
  epaisseur: number;
  /** Affaissement au milieu. */
  fleche?: number;
  segments?: number;
}

/** Bloc animé (couvercle, chapeau) : clés [u = progres, x devant, y, z, rz] depuis l'ancre. */
export interface Bloc {
  ancre: Ancre;
  taille: [number, number, number];
  couleur: string;
  /** Forme propre au lieu d'un pavé. */
  forme?: 'noix';
  cles: [number, number, number, number, number][];
}

/** Aliment à pans tenu dans la main gauche, qui peut tourner d'un quart à chaque impact. */
export interface Aliment {
  teinte: string;
  t0: number;
  t1: number;
  /** Taille (1 : un navet). */
  k?: number;
  quarts?: boolean;
  /** Coquillage : aplati, à côtes. */
  coquille?: boolean;
  /** Il saute à partir de cet instant. */
  saut?: number;
}

export interface FxGeste {
  /** [tranchant (Hz), choc (Hz)]. */
  timbre?: [number, number];
  gerbe?: Gerbe;
  liens?: Lien[];
  blocs?: Bloc[];
  aliment?: Aliment;
}

export interface NoeActionDef {
  fx?: FxGeste;
  /** Couteau exact tenu au départ (sinon celui par défaut de la famille `prend`). */
  outil?: Lame;
  dur: number;
  pistes: Pistes;
  lames: Echange[];
  /** Instants d'impact (normalisés). */
  hits?: number[];
  from: 'guard' | 'rest';
  /** Reste sur la dernière pose (toujours vivante) jusqu'au prochain `play` ou `stop`. */
  hold?: boolean;
  /** Famille attendue en main droite au départ, et tenue à la fin (dominos). */
  prend?: Famille;
  finit?: Famille;
  /** Fenêtre (normalisée) pendant laquelle le jeu doit déplacer `root` (saut). */
  vol?: [number, number];
  /** Le personnage finit retourné (il fait face à l'autre côté). */
  demiTour?: boolean;
}

/** Valeur d'une piste à l'instant `t` ; `depart` vaut avant la première clé. */
export function lire(cles: Cle[], t: number, depart: number): number {
  let pt = 0;
  let pv = depart;
  for (const c of cles) {
    if (t <= c.t) return c.t - pt < 1e-6 ? c.v : pv + (c.v - pv) * ease(c.e, (t - pt) / (c.t - pt));
    pt = c.t;
    pv = c.v;
  }
  return pv;
}

/** Écriture d'une action : on pose des clés, les pistes se rangent toutes seules. */
export class Ecrit {
  readonly pistes: Pistes = {};
  readonly lames: Echange[] = [];
  readonly hits: number[] = [];

  cle(t: number, p: P, e: Ease = 'io'): this {
    for (const [k, v] of Object.entries(p) as [NoeK, number][]) {
      const piste = (this.pistes[k] ??= []);
      const c = { t: Math.min(1, Math.max(0, t)), v, e };
      let i = piste.length;
      while (i > 0 && piste[i - 1].t > c.t + 1e-6) i--;
      if (i > 0 && Math.abs(piste[i - 1].t - c.t) <= 1e-6) piste[i - 1] = c;
      else piste.splice(i, 0, c);
    }
    return this;
  }

  /** Un pas : le pied se lève, se déplace en l'air, se repose. */
  pas(pied: 'L' | 'R', t0: number, t1: number, x: number, z?: number, haut = 0.09): this {
    const d = t1 - t0;
    const vise: P = { [`a${pied}x`]: x, ...(z === undefined ? {} : { [`a${pied}z`]: z }) };
    const ici: P = {};
    for (const k of Object.keys(vise) as NoeK[]) ici[k] = lire(this.pistes[k] ?? [], t0, GARDE[k]);
    this.cle(t0, { ...ici, [`a${pied}y`]: 0 });
    this.cle(t0 + d * 0.15, ici);
    this.cle(t0 + d * 0.5, { [`a${pied}y`]: haut }, 'out');
    this.cle(t0 + d * 0.85, vise);
    this.cle(t1, { ...vise, [`a${pied}y`]: 0 }, 'in');
    return this;
  }

  lame(t: number, main: 'R' | 'L', lame: Lame | null): this {
    this.lames.push({ t, main, lame });
    this.lames.sort((a, b) => a.t - b.t);
    return this;
  }

  /** Revient à la pose `fin` à l'instant `t` pour tous les canaux touchés. */
  retour(t: number, base: Pose<NoeK> = GARDE, sauf: NoeK[] = []): this {
    const p: P = {};
    for (const k of Object.keys(this.pistes) as NoeK[]) {
      if (sauf.includes(k)) continue;
      const derniere = this.pistes[k]![this.pistes[k]!.length - 1];
      if (derniere.t < t) p[k] = base[k];
    }
    return this.cle(t, p);
  }
}

// --- Coups ---------------------------------------------------------------------------

/** [x, y, z, dx, dy, dz] d'une main droite. */
type Main = [number, number, number, number, number, number];
interface Coup {
  arme: Main;
  impact: Main;
  suivi: Main;
  /** Torsion à l'armé et à l'impact (main droite), buste à l'impact. */
  tw: [number, number];
  lean: number;
}

export const COUPS = {
  /** Taille en biais, de l'épaule vers la hanche opposée. */
  biais: { arme: [0.14, 0.92, -0.46, -0.35, 0.93, -0.1], impact: [0.54, 0.55, -0.22, 0.9, 0.22, 0.3], suivi: [0.34, 0.24, 0.02, 0.5, -0.65, 0.55], tw: [0.55, -0.35], lean: 0.55 },
  /** Revers montant, de l'intérieur vers l'extérieur. */
  revers: { arme: [0.32, 0.3, -0.04, 0.3, -0.5, 0.8], impact: [0.56, 0.56, -0.3, 0.95, 0.15, -0.2], suivi: [0.3, 0.86, -0.54, 0.15, 0.8, -0.58], tw: [-0.35, 0.45], lean: 0.42 },
  /** Piqué droit devant. */
  estoc: { arme: [0.06, 0.45, -0.4, 1, 0.06, -0.05], impact: [0.62, 0.54, -0.2, 1, 0, 0.06], suivi: [0.52, 0.52, -0.24, 1, -0.05, 0], tw: [0.5, -0.3], lean: 0.58 },
  /** Fauche à plat, de l'extérieur vers l'intérieur. */
  fauche: { arme: [0.08, 0.56, -0.58, 0.2, 0.1, -0.97], impact: [0.58, 0.52, -0.2, 1, 0, 0.05], suivi: [0.28, 0.52, 0.14, 0.15, 0, 1], tw: [0.6, -0.45], lean: 0.45 },
  /** Grand hachoir par-dessus la tête. */
  hache: { arme: [0.1, 1.08, -0.42, -0.65, 0.76, -0.1], impact: [0.58, 0.52, -0.22, 1, -0.15, 0.05], suivi: [0.46, 0.22, -0.22, 0.6, -0.8, 0.05], tw: [0.3, -0.2], lean: 0.7 },
  /** Au ras du sol. */
  ras: { arme: [0.08, 0.22, -0.56, 0.2, -0.3, -0.93], impact: [0.54, 0.08, -0.26, 0.95, -0.3, 0], suivi: [0.28, 0.14, 0.08, 0.15, -0.3, 0.94], tw: [0.55, -0.4], lean: 0.75 },
  /** Coup de bas en haut. */
  cuillere: { arme: [0.14, 0.14, -0.36, 0.6, -0.6, -0.1], impact: [0.5, 0.64, -0.2, 0.55, 0.83, 0], suivi: [0.4, 0.88, -0.22, 0.05, 1, 0], tw: [0.3, -0.2], lean: 0.35 },
  /** Poignard vers le bas. */
  plonge: { arme: [0.22, 1.0, -0.34, 0.5, -0.86, 0], impact: [0.52, 0.38, -0.2, 0.55, -0.83, 0], suivi: [0.46, 0.28, -0.2, 0.4, -0.9, 0], tw: [0.2, -0.15], lean: 0.75 },
  /** Petit coup de poignet, serré. */
  menu: { arme: [0.42, 0.64, -0.27, 0.5, 0.86, 0], impact: [0.52, 0.42, -0.24, 0.96, -0.28, 0], suivi: [0.48, 0.48, -0.25, 0.85, 0.3, 0], tw: [0.18, -0.12], lean: 0.55 },
} satisfies Record<string, Coup>;
export type NomCoup = keyof typeof COUPS;

export const bras = (m: 'r' | 'l', v: Main): P => {
  const s = m === 'r' ? 1 : -1;
  return { [`${m}x`]: v[0], [`${m}y`]: v[1], [`${m}z`]: v[2] * s, [`${m}xd`]: v[3], [`${m}yd`]: v[4], [`${m}zd`]: v[5] * s } as P;
};

/**
 * Les coups sont écrits comme on les VOIT ; le buste penché ferait piquer toutes les
 * lames vers le sol, on redresse donc la main et la lame d'autant.
 */
function redresse(v: Main, lean: number): Main {
  const tourne = (x: number, y: number, a: number): [number, number] => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  // Extrêmes amplifiés : la main part plus loin de l'épaule (l'IK borne le bras), pour
  // que le geste se lise encore à 390 px.
  const [x, y] = tourne(v[0] * 1.14, (v[1] - 0.62) * 1.18, lean * 0.55);
  const [dx, dy] = tourne(v[3], v[4], lean * 0.9);
  return [x, y + 0.62, -0.27 + (v[2] + 0.27) * 1.15, dx, dy, v[5]];
}

/**
 * Un coup à l'instant `t` : armé `av` avant, impact, suivi `ap` après. Le buste et le
 * poids du corps accompagnent. Enregistre l'impact.
 */
export function frappe(e: Ecrit, t: number, main: 'r' | 'l', nom: NomCoup, av: number, ap: number, o: { force?: number; muet?: boolean } = {}): void {
  const c: Coup = COUPS[nom];
  const s = main === 'r' ? 1 : -1;
  const f = o.force ?? 1;
  const l0 = 0.5 - (c.lean - 0.5) * 0.5;
  const l1 = 0.5 + (c.lean - 0.5) * f * 1.25;
  e.cle(t - av, { ...bras(main, redresse(c.arme, l0)), twist: c.tw[0] * s * f * 1.4, lean: l0 - 0.06, hx: -0.12 * f }, 'io');
  // Impact claqué, tenu un instant (il se lit), puis le bras file.
  e.cle(t, { ...bras(main, redresse(c.impact, l1)), twist: c.tw[1] * s * f * 1.4, lean: l1, hx: 0.17 * f }, 'in');
  e.cle(t + ap * 0.45, bras(main, redresse(c.impact, l1)), 'lin');
  e.cle(t + ap * 1.35, bras(main, redresse(c.suivi, l1)), 'io');
  if (!o.muet) e.hits.push(t);
}
