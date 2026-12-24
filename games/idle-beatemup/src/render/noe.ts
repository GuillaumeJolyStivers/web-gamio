// Noé « Sifflet », demi-chef de partie à la découpe : modèle, squelette et animations.
// PAS ENCORE BRANCHÉ DANS LE JEU (lot 3). Repère : il regarde vers +X, côté droit -Z.
//
//   const noe = new Noe(scene);             // { bas: true } : qualité basse
//   noe.combat = 1;                         // 0 : repos (et ses manies) ; 1 : garde
//   noe.walk = 0..1; noe.run = 0..1;        // le jeu avance `root` à NOE_VITESSE
//   noe.rate = 1;                           // vitesse des gestes (Cadence)
//   noe.play('sifflets', (i) => toucher(i), () => suivant());
//   noe.update(dt);                         // chaque image
//
// INTERFACE (sur le modèle d'Iris) : NOE_ACTIONS[nom] = { dur, hits, prend, finit,
// vol, demiTour, hold, from }. `Noe.duration(nom)` : durée de base ; `noe.duree(nom)`
// ajoute le dégainage (0,35 s) si la main ne tient pas la bonne famille
// (`noe.enchaine(nom)` le dit d'avance). `noe.famille` : le couteau tenu.
// Déplacement : le modèle ne quitte pas `root`. Pendant `vol`, le jeu déplace `root`
// (saut, retour). Après une action `demiTour` (le saut), Noé regarde de l'autre côté
// (`noe.sens` = -1) jusqu'au retour, sans que le jeu ait à tourner quoi que ce soit.
//
// Coût : 2 appels de dessin (corps pelliculé avec harnais et lames, ombre).

import type { Scene } from '@babylonjs/core/scene';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Shadow } from './shadow';
import { type Pose, solveTwoBone } from './pose';
import { Patron, Squelette, peau, type Os, OS } from './noe-squelette';
import { type NoeLook, NOE_LOOK, materiauNoe } from './noe-matiere';
import { SOMMET, tete } from './noe-tete';
import { torse } from './noe-torse';
import { ETUIS, ROULEAU, harnais } from './noe-harnais';
import { CUISSE, L1, L2, PIED_H, TIBIA, bras, index, jambe } from './noe-membres';
import { PORTEE, couteau, type Lame } from './noe-lames';
import { Ecrit, GARDE, REPOS, lire, type NoeActionDef, type NoeK, type Echange, type Famille, type Pistes } from './noe-poses';
import { degainer } from './noe-briques';
import { FAMILLE_DE, GESTES, LAME_DE, type NoeGeste } from './noe-gestes';
import { SCENES, type NoeScene } from './noe-scenes';

export type NoeAction = NoeGeste | NoeScene;
export type { NoeActionDef, NoeGeste, NoeScene, Famille, Lame };
export { NOE_LOOK, type NoeLook };
export const NOE_ACTIONS: Record<string, NoeActionDef> = { ...GESTES, ...SCENES };

/** Vitesse (unités par seconde) à laquelle avancer `root` pour que les pieds tiennent au sol. */
export const NOE_VITESSE = { marche: 1.7, course: 3.8 };

/** Durée du dégainage quand le geste ne raccorde pas. */
export const DEGAINAGE = 0.35;

/** Même rapport tête / corps que Gaspard (un peu moins d'un cinquième). */
const HEAD_SCALE = 1.04;
/** Buste et bras allongés : les morceaux sont sculptés puis étirés en hauteur. */
const LONG_BUSTE = 1.08;
const LONG_BRAS = 1.075;
const ETIRE: Partial<Record<Os, number>> = { torso: LONG_BUSTE, shL: LONG_BRAS, shR: LONG_BRAS, elL: LONG_BRAS, elR: LONG_BRAS };
const EPAULE: [number, number] = [0.575 * LONG_BUSTE, 0.268];
const HANCHE = 0.096;
/** Un peu plus petit que Gaspard, chignon compris. */
const TAILLE = 0.95;
const LAMES = Object.keys(ETUIS) as Lame[];
/** Durée d'un trajet de couteau entre l'étui et la main (s). */
const TRAJET = 0.13;

/** Sculpte tout le personnage ; chaque couteau est dans son propre repère (prise à l'origine). */
export function tailler(look: NoeLook, bas = false): Patron {
  const s = new Patron(bas);
  tete(s, look);
  torse(s, look);
  harnais(s, look);
  for (const cote of [1, -1] as const) {
    bras(s, look, cote);
    jambe(s, look, cote);
  }
  index(s);
  for (const m of s.morceaux) {
    const k = ETIRE[m.os];
    if (k) m.pos = m.pos.map((v, i) => (i % 3 === 1 ? v * k : v));
  }
  for (const l of LAMES) {
    s.sur(l);
    couteau(s, l, { o: [0, 0, 0], d: [0, 1, 0], t: [1, 0, 0], rab: l === 'filet' || l === 'pain' ? 0.09 : 0 }, look);
  }
  return s;
}

const smooth01 = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
const CANAUX = Object.keys(GARDE) as NoeK[];

/** Repère d'un couteau (dans le mesh) : position, orientation, échelle. */
interface Lieu {
  p: Vector3;
  q: Quaternion;
  k: number;
}

interface EtatLame {
  /** Main qui le tient, ou null : il est à l'étui. */
  main: 'R' | 'L' | null;
  /** 0 → 1 : trajet en cours depuis `de`. */
  u: number;
  de: Lieu;
  ici: Lieu;
}

const lieu = (): Lieu => ({ p: new Vector3(), q: new Quaternion(), k: 1 });
const copie = (l: Lieu): Lieu => ({ p: l.p.clone(), q: l.q.clone(), k: l.k });

export class Noe {
  readonly root: TransformNode;
  readonly mat: StandardMaterial;
  private squelette: Squelette;
  private mesh: Mesh | null = null;
  private shadow: Shadow;
  private n = new Map<string, TransformNode>();
  private look: NoeLook = { ...NOE_LOOK };
  private bas: boolean;

  /** 0 = repos, 1 = garde. */
  combat = 0;
  /** Vitesse des gestes (Cadence). */
  rate = 1;
  /** 0 = immobile, 1 = marche. */
  walk = 0;
  /** 0 = marche, 1 = course (avec `walk` à 1). */
  run = 0;
  /** Manies au repos (à couper pour une démonstration ou le Vestiaire). */
  manies = true;
  /** +1 : il regarde vers +X du `root` ; -1 après un saut. */
  sens: 1 | -1 = 1;

  private t = 0;
  private flash = 0;
  /** Orientation de la lame de chaque main (repère du torse). */
  private roulisR = new Quaternion();
  private roulisL = new Quaternion();
  private action: NoeAction | null = null;
  private def: NoeActionDef | null = null;
  private actionT = 0;
  private dur = 1;
  /** Part de la durée prise par le dégainage, avant le geste lui-même. */
  private avance = 0;
  private echanges: Echange[] = [];
  /** Pistes de l'action en cours (avec, s'il le faut, le dégainage en tête). */
  private pistes: Pistes = {};
  /** Appelé à chaque impact, quel que soit `onHit` : effets et sons (decoupe-fx). */
  readonly impacts: ((action: NoeAction, i: number, total: number) => void)[] = [];
  private nextHit = 0;
  private onHit: ((i: number) => void) | null = null;
  private onDone: (() => void) | null = null;
  private pose: Pose<NoeK> = { ...REPOS };
  private from: Pose<NoeK> = { ...REPOS };
  private base: Pose<NoeK> = { ...REPOS };
  private fondu = 1;
  private cran = 0;
  private marche = 0;
  private clignement = 2.2;
  private repos = 3;
  private tenu: Record<'R' | 'L', Lame | null> = { R: 'eminceur', L: 'office' };
  private lames = new Map<Lame, EtatLame>(LAMES.map((l) => [l, { main: l === 'eminceur' ? 'R' : l === 'office' ? 'L' : null, u: 1, de: lieu(), ici: lieu() }]));

  constructor(private scene: Scene, o: { bas?: boolean } = {}) {
    this.bas = o.bas ?? false;
    this.mat = materiauNoe(scene);
    this.shadow = new Shadow(scene, 0.9);
    this.root = new TransformNode('noe', scene);
    const node = (nom: string, parent: TransformNode, x = 0, y = 0, z = 0) => {
      const n = new TransformNode(`noe-${nom}`, scene);
      n.parent = parent;
      n.position.set(x, y, z);
      this.n.set(nom, n);
      return n;
    };
    const body = node('body', this.root);
    body.scaling.setAll(TAILLE);
    const hips = node('hips', body, 0, REPOS.hy, 0);
    const torso = node('torso', hips);
    const head = node('head', torso, 0.008, 0.648 * LONG_BUSTE, 0);
    head.scaling.setAll(HEAD_SCALE);
    for (const [c, s] of [['L', 1], ['R', -1]] as const) {
      const leg = node(`leg${c}`, hips, 0, -0.01, HANCHE * s);
      const knee = node(`knee${c}`, leg, 0, -CUISSE, 0);
      node(`foot${c}`, knee, 0, -TIBIA, 0);
      // Repère des hanches porté par la cuisse (le tablier y est taillé).
      node(`robe${c}`, leg, 0, 0.01, -HANCHE * s);
      const sh = node(`sh${c}`, torso, 0, EPAULE[0], EPAULE[1] * s);
      const el = node(`el${c}`, sh, 0, -L1 * LONG_BRAS, 0);
      node(`hand${c}`, el, 0, -L2 * LONG_BRAS, 0);
    }
    node('index', this.n.get('elL')!, 0, -L2 * LONG_BRAS, 0);
    for (const nom of ['bouche', 'cri', 'paupieres', 'sourcils', 'brin', 'langue']) node(nom, head);
    // Les couteaux sont posés dans le repère du mesh : ils voyagent d'un os à l'autre.
    for (const l of LAMES) node(l, this.root);

    this.squelette = new Squelette('noeOs', scene);
    for (const nom of OS) this.squelette.lier(nom, this.n.get(nom)!);
    this.dress();
    this.update(0);
  }

  private dress(): void {
    if (this.mesh) {
      this.mesh.skeleton = null;
      this.mesh.dispose();
    }
    this.mesh = peau('noeCorps', this.scene, tailler(this.look, this.bas), this.mat, this.squelette.skeleton);
    this.mesh.parent = this.root;
  }

  setLook(look: NoeLook): void {
    if (JSON.stringify(look) === JSON.stringify(this.look)) return;
    this.look = { ...look };
    this.dress();
  }

  /** Qualité basse : moins de facettes, piqûres et rivets retirés. */
  setDetail(bas: boolean): void {
    if (bas === this.bas) return;
    this.bas = bas;
    this.dress();
  }

  /** Nombre de triangles du modèle (hors ombre). */
  get triangles(): number {
    return (this.mesh?.getTotalIndices() ?? 0) / 3;
  }

  get busy(): boolean {
    return this.action !== null;
  }

  get currentAction(): NoeAction | null {
    return this.action;
  }

  /** Famille du couteau tenu en main droite. */
  get famille(): Famille {
    return FAMILLE_DE[this.tenu.R ?? 'eminceur'] ?? 'eminceur';
  }

  /** Vrai si le geste raccorde : pas de dégainage. */
  enchaine(a: NoeAction): boolean {
    const p = NOE_ACTIONS[a].prend;
    return !p || p === this.famille;
  }

  static duration(a: NoeAction): number {
    return NOE_ACTIONS[a].dur;
  }

  duree(a: NoeAction): number {
    return (NOE_ACTIONS[a].dur + (this.enchaine(a) ? 0 : DEGAINAGE)) / (NOE_ACTIONS[a].hits?.length ? this.rate : 1);
  }

  /** Lance une action depuis la pose affichée ; `onHit(i)` à chaque impact. */
  play(a: NoeAction, onHit?: (i: number) => void, onDone?: () => void): void {
    const def = NOE_ACTIONS[a];
    const raccord = this.enchaine(a);
    this.finir(false);
    this.action = a;
    this.def = def;
    this.dur = def.dur + (raccord ? 0 : DEGAINAGE);
    this.avance = raccord ? 0 : DEGAINAGE / this.dur;
    this.echanges = def.lames.map((e) => ({ ...e, t: this.avance + e.t * (1 - this.avance) }));
    this.pistes = def.pistes;
    if (!raccord) {
      // La main va d'abord chercher le couteau de départ à son étui.
      const prefixe = new Ecrit();
      for (const [c, piste] of Object.entries(def.pistes) as [NoeK, NonNullable<Pistes[NoeK]>][]) {
        prefixe.pistes[c] = piste.map((k) => ({ ...k, t: this.avance + k.t * (1 - this.avance) }));
      }
      degainer(prefixe, this.avance * 0.6, def.outil ?? LAME_DE[def.prend!]);
      this.pistes = prefixe.pistes;
      this.echanges = [...prefixe.lames, ...this.echanges].sort((x, y) => x.t - y.t);
    } else if (def.outil && this.tenu.R !== def.outil) {
      // Même famille, autre lame : un échange éclair au départ.
      this.prendre('R', def.outil);
    }
    // Les gestes repartent avec l'office à gauche.
    if (def.from === 'guard' && a !== 'releve' && this.tenu.L !== 'office' && this.tenu.R !== 'office') this.prendre('L', 'office');
    this.actionT = 0;
    this.nextHit = 0;
    this.onHit = onHit ?? null;
    this.onDone = onDone ?? null;
  }

  /** Pas de côté, vers la salle (la caméra) ou vers le mur, selon la place. */
  esquiver(vers: 'salle' | 'mur', onDone?: () => void): void {
    this.play((vers === 'salle') === (this.sens === 1) ? 'esquive' : 'esquiveFond', undefined, onDone);
  }

  stop(): void {
    this.finir(false);
    this.onHit = null;
    this.onDone = null;
  }

  hurtFlash(): void {
    this.flash = 1;
  }

  /** Quitte l'action en cours et fond depuis la pose affichée. */
  private finir(complet: boolean): void {
    // Saut et retour : le demi-tour est acquis dès que le corps a passé la moitié.
    if (this.def?.demiTour && (complet || Math.abs(this.pose.yaw) > Math.PI / 2)) {
      this.sens = this.sens === 1 ? -1 : 1;
      this.pose.yaw -= Math.PI;
    }
    const tour = Math.PI * 2;
    this.pose.yaw -= Math.round(this.pose.yaw / tour) * tour;
    this.pose.pitch -= Math.round(this.pose.pitch / tour) * tour;
    this.from = { ...this.pose };
    this.fondu = 0;
    this.action = null;
    this.def = null;
  }

  /** Met `lame` dans la main (l'ancienne retourne à son étui). */
  private prendre(main: 'R' | 'L', lame: Lame | null): void {
    const avant = this.tenu[main];
    if (avant === lame) return;
    const partir = (l: Lame, vers: 'R' | 'L' | null) => {
      const e = this.lames.get(l)!;
      if (e.main) this.tenu[e.main] = null;
      e.de = copie(e.ici);
      e.u = 0;
      e.main = vers;
    };
    if (avant) partir(avant, null);
    if (lame) partir(lame, main);
    this.tenu[main] = lame;
  }

  /** Couteau tenu par une main (null : main vide). */
  couteauEn(main: 'R' | 'L'): Lame | null {
    return this.tenu[main];
  }

  /** Segment de la lame tenue (monde), du tiers à la pointe ; null s'il vole encore. */
  trait(main: 'R' | 'L'): { lame: Lame; base: Vector3; pointe: Vector3 } | null {
    const l = this.tenu[main];
    if (!l || this.lames.get(l)!.u < 1) return null;
    const m = this.n.get(l)!.computeWorldMatrix(true);
    return {
      lame: l,
      base: Vector3.TransformCoordinates(new Vector3(0, PORTEE[l] * 0.55, 0), m),
      pointe: Vector3.TransformCoordinates(new Vector3(0, PORTEE[l], 0), m),
    };
  }

  /** Avancement (0 à 1) de l'action en cours. */
  get progres(): number {
    return this.action ? Math.min(1, this.actionT) : 0;
  }

  /** Position (monde) d'un pied. */
  pied(cote: 'R' | 'L'): Vector3 {
    return this.n.get(`foot${cote}`)!.computeWorldMatrix(true).getTranslation().clone();
  }

  /** Position (monde) d'une main : pour poser un aliment dedans. */
  main(cote: 'R' | 'L'): Vector3 {
    return this.n.get(`hand${cote}`)!.computeWorldMatrix(true).getTranslation().clone();
  }

  /** Bout de la lame tenue (monde). */
  pointe(cote: 'D' | 'G'): Vector3 {
    const l = this.tenu[cote === 'D' ? 'R' : 'L'];
    if (!l) return this.anchor('torso');
    return Vector3.TransformCoordinates(new Vector3(0, PORTEE[l], 0), this.n.get(l)!.computeWorldMatrix(true));
  }

  /** Point visé par l'aperçu : tête, buste, ou lame droite (« knife », comme `Hero`). */
  anchor(part: 'head' | 'torso' | 'knife'): Vector3 {
    this.root.computeWorldMatrix(true);
    const [nom, p]: [string, [number, number, number]] =
      part === 'head' ? ['head', [0, SOMMET * 0.68, 0]] : part === 'torso' ? ['torso', [0, 0.38, 0]] : [this.tenu.R ?? 'eminceur', [0, 0.18, 0]];
    return Vector3.TransformCoordinates(new Vector3(...p), this.n.get(nom)!.computeWorldMatrix(true));
  }

  /** Posture de base : repos ↔ garde, respiration, appuis, marche et course. */
  private updateBase(dt: number): void {
    const t = this.t;
    const b = this.base;
    this.cran += (this.combat - this.cran) * Math.min(1, dt * 9);
    const c = smooth01(this.cran);
    for (const k of CANAUX) b[k] = REPOS[k] + (GARDE[k] - REPOS[k]) * c;
    // Passage repos ↔ garde : les pieds se lèvent le temps de changer de place.
    const bond = Math.sin(Math.PI * Math.min(1, Math.max(0, this.cran))) * Math.abs(this.combat - this.cran > 0.02 || this.cran - this.combat > 0.02 ? 1 : 0);
    b.aLy += bond * 0.05;
    b.aRy += bond * 0.04;
    const w = smooth01(this.walk);
    const calme = 1 - w;

    // Respiration : le buste, les mains et la tête, chacun avec son retard.
    const br = Math.sin(t * 2.9);
    b.hy += br * 0.008 * calme;
    b.lean += br * 0.022 * calme;
    b.headP -= Math.sin(t * 2.9 - 0.7) * 0.025 * calme;
    b.ry += Math.sin(t * 2.9 - 1.1) * 0.016 * calme;
    b.ly += Math.sin(t * 2.9 - 1.9) * 0.018 * calme;
    b.ryd += Math.sin(t * 2.9 - 1.5) * 0.06 * calme;
    b.lyd += Math.sin(t * 2.9 - 2.4) * 0.04 * calme;

    // Au repos, il passe lentement d'un appui sur l'autre et surveille la salle.
    const poids = Math.sin(t * 0.83) * (1 - c) * calme;
    b.hz += poids * 0.075;
    b.side += poids * 0.05;
    b.hipT += poids * 0.07;
    b.hy -= Math.abs(Math.cos(t * 0.83)) * 0.012 * (1 - c) * calme;
    b.headY += (Math.sin(t * 0.47) * 0.28 + Math.sin(t * 1.31) * 0.07) * (1 - c) * calme;
    b.headR += Math.sin(t * 0.83 - 0.6) * 0.06 * (1 - c) * calme;
    // En garde, il rebondit sur la pointe des pieds et balance le buste.
    const rebond = Math.abs(Math.sin(t * 4.1)) * c * calme;
    b.hy += rebond * 0.03;
    b.pL -= rebond * 0.14;
    b.pR -= rebond * 0.1;
    b.hx += Math.sin(t * 2.05) * 0.035 * c * calme;
    b.hz += Math.sin(t * 1.37) * 0.035 * c * calme;
    b.twist += Math.sin(t * 2.05 - 0.8) * 0.07 * c * calme;
    b.rz += Math.sin(t * 4.1 - 1.2) * 0.014 * c * calme;
    b.lx += Math.sin(t * 4.1 - 2.1) * 0.018 * c * calme;

    if (w <= 0.001) {
      this.marche = 0;
      return;
    }
    const r = smooth01(this.run);
    const periode = 0.66 - 0.18 * r;
    const appui = 0.6 - 0.24 * r;
    const vitesse = (NOE_VITESSE.marche + (NOE_VITESSE.course - NOE_VITESSE.marche) * r) / TAILLE;
    this.marche = (this.marche + dt / periode) % 1;
    const pas = vitesse * appui * periode;
    const pied = (phase: number): [number, number, number] => {
      // À l'appui, le pied recule à la vitesse exacte du sol ; puis il repasse en l'air.
      if (phase < appui) return [pas * (0.5 - phase / appui), 0, 0];
      const u = (phase - appui) / (1 - appui);
      // Trajectoire raccordée en vitesse aux deux bouts : ni accroc ni glissade.
      const m = (-pas / appui) * (1 - appui);
      const u2 = u * u, u3 = u2 * u;
      const x = (2 * u3 - 3 * u2 + 1) * (-pas / 2) + (u3 - 2 * u2 + u) * m + (-2 * u3 + 3 * u2) * (pas / 2) + (u3 - u2) * m;
      return [x, Math.sin(Math.PI * u) * (0.13 + 0.2 * r), Math.sin(Math.PI * 2 * u) * (0.35 + 0.35 * r)];
    };
    for (const [cote, dephase, z] of [['L', 0, 0.12], ['R', 0.5, -0.12]] as const) {
      const [x, y, pointe] = pied((this.marche + dephase) % 1);
      b[`a${cote}x`] += (x + 0.02 - b[`a${cote}x`]) * w;
      b[`a${cote}y`] += y * w;
      b[`a${cote}z`] += (z - b[`a${cote}z`]) * w;
      b[`p${cote}`] += pointe * w;
    }
    const ph = this.marche * Math.PI * 2;
    b.hy += ((0.87 - 0.07 * r) - b.hy) * w + Math.cos(ph * 2 - 2.4 * (1 - r)) * (0.02 + 0.035 * r) * w;
    b.lean += (0.3 + 0.35 * r - b.lean) * w + Math.cos(ph * 2) * 0.03 * w;
    b.twist += (Math.cos(ph) * (0.22 + 0.16 * r) - b.twist) * w;
    b.hipT -= Math.cos(ph) * 0.16 * w;
    b.hz += Math.sin(ph) * 0.03 * w;
    b.headP += (-0.22 - 0.2 * r - b.headP) * w;
    // Les bras balancent ; en course, les deux lames filent en arrière.
    b.rx += (0.3 - Math.cos(ph) * 0.16 - b.rx) * w;
    b.lx += (0.3 + Math.cos(ph) * 0.16 - b.lx) * w;
    b.ry += (0.3 - b.ry) * w + Math.abs(Math.sin(ph)) * 0.04 * w;
    b.ly += (0.45 - b.ly) * w + Math.abs(Math.cos(ph)) * 0.04 * w;
    for (const m of ['r', 'l'] as const) {
      const s = m === 'r' ? -1 : 1;
      const k = w * r;
      b[`${m}x`] += (-0.24 - b[`${m}x`]) * k;
      b[`${m}y`] += (0.4 - b[`${m}y`]) * k;
      b[`${m}z`] += (s * 0.45 - b[`${m}z`]) * k;
      b[`${m}xd`] += (-0.95 - b[`${m}xd`]) * k;
      b[`${m}yd`] += (-0.1 - b[`${m}yd`]) * k;
      b[`${m}zd`] += (s * 0.3 - b[`${m}zd`]) * k;
    }
  }

  /**
   * Tient la pose d'impact un instant (environ deux images de plus), puis rattrape :
   * les instants d'impact et la durée du geste ne changent pas.
   */
  private tenir(t: number, def: NoeActionDef): number {
    const hits = def.hits;
    if (!hits?.length) return t;
    let i = hits.length - 1;
    while (i >= 0 && hits[i] > t) i--;
    if (i < 0) return t;
    const suivant = hits[i + 1] ?? 1;
    const d = Math.min(0.045 / this.dur, (suivant - hits[i]) * 0.3);
    const u = t - hits[i];
    if (u >= d * 2.2 || d <= 0) return t;
    return u < d ? hits[i] : hits[i] + (u - d) * ((d * 2.2) / (d * 1.2));
  }

  update(dt: number): void {
    this.t += dt;
    this.updateBase(dt);
    const p = this.pose;
    this.fondu = Math.min(1, this.fondu + dt / 0.2);
    const k = smooth01(this.fondu);

    if (this.action && this.def) {
      const def = this.def;
      this.actionT += (dt * (def.hits?.length ? this.rate : 1)) / this.dur;
      const at = Math.min(1, this.actionT);
      const local = Math.max(0, (at - this.avance) / (1 - this.avance));
      const vu = this.tenir(local, def);
      // Canaux animés : lus au temps « tenu » ; les autres rejoignent la base.
      for (const c of CANAUX) {
        const piste = this.pistes[c];
        const depart = this.from[c];
        // Pendant le dégainage de tête (at < avance), le temps n'est pas borné.
        const t = !this.avance ? vu : at < this.avance ? at : this.avance + vu * (1 - this.avance);
        p[c] = piste ? lire(piste, t, depart) : depart + (this.base[c] - depart) * smooth01((at * this.dur) / 0.2);
      }
      // La respiration ne s'arrête jamais, même pose tenue.
      p.lean += Math.sin(this.t * 2.9) * 0.018;
      p.ry += Math.sin(this.t * 2.9 - 1.1) * 0.01;
      p.ly += Math.sin(this.t * 2.9 - 1.9) * 0.012;
      p.headP += Math.sin(this.t * 2.9 - 0.7) * 0.02;
      if (def.hold && this.actionT > 1) {
        p.headY += Math.sin(this.t * 1.1) * 0.07;
        p.hz += this.action === 'victoire' ? Math.sin(this.t * 1.7) * 0.03 : 0;
      }
    } else {
      for (const c of CANAUX) p[c] = this.from[c] + (this.base[c] - this.from[c]) * k;
      // Pendant le fondu, un pied qui change de place se soulève au lieu de glisser.
      for (const cote of ['L', 'R'] as const) {
        const d = Math.hypot(this.base[`a${cote}x`] - this.from[`a${cote}x`], this.base[`a${cote}z`] - this.from[`a${cote}z`]);
        if (this.walk < 0.05) p[`a${cote}y`] += Math.sin(Math.PI * k) * Math.min(0.09, d * 0.5);
      }
    }

    // Changements de couteau prévus par l'action.
    if (this.action) {
      const at = Math.min(1, this.actionT);
      while (this.echanges.length && this.echanges[0].t <= at) {
        const e = this.echanges.shift()!;
        this.prendre(e.main, e.lame);
      }
    } else if (this.combat < 0.5) {
      // Au repos, il revient à l'éminceur et à l'office.
      this.prendre('R', 'eminceur');
      this.prendre('L', 'office');
    } else if (this.tenu.L !== 'office') {
      // En garde sans geste (après `stop()` par exemple) : un outil resté en main
      // gauche retourne à son étui. Si la droite tient l'office, la gauche se vide.
      if (this.tenu.R !== 'office') this.prendre('L', 'office');
      else if (this.tenu.L) this.prendre('L', null);
    }

    this.apply(p, dt);

    // Les impacts partent après la mise en pose.
    if (this.action && this.def) {
      const def = this.def;
      const geste = this.action;
      const at = Math.min(1, this.actionT);
      const hits = def.hits ?? [];
      while (this.action === geste && this.nextHit < hits.length && at >= this.avance + hits[this.nextHit] * (1 - this.avance)) {
        // L'index avance même sans `onHit` (`onHit?.(i++)` ne l'évaluerait pas).
        const i = this.nextHit++;
        for (const f of this.impacts) f(geste, i, hits.length);
        this.onHit?.(i);
      }
      if (this.action === geste && this.actionT >= 1 && !def.hold) {
        // Les échanges de la dernière image ne doivent pas se perdre.
        for (const e of this.echanges.splice(0)) this.prendre(e.main, e.lame);
        const done = this.onDone;
        this.onDone = null;
        this.finir(true);
        done?.();
      }
    }

    // Manies : au repos, sans rien à faire, il s'occupe les mains.
    if (!this.action && this.manies && this.combat < 0.5 && this.walk < 0.05) {
      this.repos -= dt;
      if (this.repos <= 0) {
        this.repos = 3 + 3 * Math.abs(Math.sin(this.t * 7.1));
        const choix: NoeAction[] = ['maniJongle', 'maniAiguise', 'maniCompte'];
        this.play(choix[Math.floor(Math.abs(Math.sin(this.t * 3.7)) * 2.99)]);
      }
    } else if (!this.action?.startsWith('mani')) this.repos = Math.max(this.repos, 3);
    if (this.action?.startsWith('mani') && (this.combat >= 0.5 || this.walk >= 0.05)) this.stop();

    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 6);
    this.mat.emissiveColor.set(this.flash * 0.8, this.flash * 0.5, this.flash * 0.45);
    const at = this.n.get('hips')!.computeWorldMatrix(true).getTranslation();
    this.shadow.place(at.x, at.z, Math.max(0, p.rootY), 1 + Math.min(1, Math.abs(p.pitch)) * (p.rootY < 0.4 ? 0.8 : 0));
    this.squelette.maj(this.root);
  }

  private apply(p: Pose<NoeK>, dt: number): void {
    const n = (nom: string) => this.n.get(nom)!;
    const body = n('body');
    // Le salto tourne autour du ventre, la chute autour des talons.
    const salto = this.action === 'retour';
    const pivot = salto ? 1.0 * TAILLE : 0;
    const cap = p.yaw + (this.sens === -1 ? Math.PI : 0);
    const recul = Math.sin(p.pitch) * pivot;
    body.position.set(recul * Math.cos(cap), p.rootY + pivot * (1 - Math.cos(p.pitch)), -recul * Math.sin(cap));
    body.rotation.set(0, cap, p.pitch);
    const hips = n('hips');
    // Les hanches ne montent jamais plus haut que ce que les jambes permettent : un
    // pied posé reste posé, on fléchit au lieu de traîner la semelle.
    let hy = p.hy;
    const c = Math.cos(p.hipT), sn = Math.sin(p.hipT);
    for (const [cote, s] of [['L', 1], ['R', -1]] as const) {
      const dx = p[`a${cote}x`] - (p.hx + sn * HANCHE * s);
      const dz = p[`a${cote}z`] - (p.hz + c * HANCHE * s);
      const long = CUISSE + TIBIA - 0.006;
      const reste = Math.sqrt(Math.max(0.04, long * long - dx * dx - dz * dz));
      hy = Math.min(hy, PIED_H + p[`a${cote}y`] + reste + 0.01);
    }
    hips.position.set(p.hx, hy, p.hz);
    hips.rotation.y = p.hipT;
    const torso = n('torso');
    torso.rotation.set(p.side, p.twist - p.hipT, -p.lean);
    n('head').rotation.set(-p.side * 0.7 + p.headR, p.headY - p.twist * 0.55, -p.headP);
    for (const c of ['L', 'R'] as const) this.poserJambe(p, c);

    const inv = new Matrix();
    this.root.computeWorldMatrix(true);
    torso.computeWorldMatrix(true).invertToRef(inv);
    const local = (nom: string, x: number, y: number, z: number) =>
      Vector3.TransformCoordinates(Vector3.TransformCoordinates(new Vector3(x, y, z), n(nom).computeWorldMatrix(true)), inv);
    /** Volumes du corps, dans le repère du torse : la lame les contourne. */
    const volumes: [Vector3, Vector3, number][] = [
      [new Vector3(0, -0.02, 0), new Vector3(0, 0.56, 0), 0.19],
      [local('head', 0, 0.22, 0), local('head', 0, 0.48, 0), 0.22],
      [local('legL', 0, 0, 0), local('kneeL', 0, 0, 0), this.look.tablier ? 0.15 : 0.11],
      [local('legR', 0, 0, 0), local('kneeR', 0, 0, 0), this.look.tablier ? 0.15 : 0.11],
      [local('kneeL', 0, 0, 0), local('footL', 0, 0, 0), 0.08],
      [local('kneeR', 0, 0, 0), local('footR', 0, 0, 0), 0.08],
    ];

    if (this.look.rouleau) volumes.push([local('hips', ...ROULEAU.a), local('hips', ...ROULEAU.b), ROULEAU.r + 0.02]);

    // Le sol, vu du torse.
    const bas = Vector3.TransformCoordinates(Vector3.TransformCoordinates(Vector3.Zero(), this.root.getWorldMatrix()), inv);
    const haut = Vector3.TransformNormal(new Vector3(0, 1, 0), inv).normalize();
    const sol = Math.abs(p.pitch) < 0.3 ? { p: bas, n: haut } : null;

    const compte = p.index > 0.5;
    for (const [c, s] of [['L', 1], ['R', -1]] as const) {
      const r = c === 'L' ? 'l' : 'r';
      const sh = n(`sh${c}`);
      const el = n(`el${c}`);
      const cible = new Vector3(p[`${r}x`], p[`${r}y`], p[`${r}z`]);
      // La main ne rentre pas dans le buste.
      if (cible.y < 0.62 && cible.y > -0.05) {
        const rx = cible.x / 0.21, rz = cible.z / 0.3;
        const d = Math.hypot(rx, rz);
        if (d < 1) {
          if (d < 0.2) cible.x = 0.21;
          else { cible.x /= d; cible.z /= d; }
        }
      }
      const q = sh.rotationQuaternion ?? new Quaternion();
      el.rotation.z = solveTwoBone(sh, el, cible, new Vector3(p[`${r}xc`], p[`${r}yc`], p[`${r}zc`]), L1 * LONG_BRAS, L2 * LONG_BRAS, q);
      sh.rotationQuaternion = q;
      const brasQ = q.multiply(Quaternion.RotationAxis(new Vector3(0, 0, 1), el.rotation.z));
      const avant = new Vector3(0, -1, 0).applyRotationQuaternion(brasQ);
      const paume = sh.position.add(new Vector3(0, -L1 * LONG_BRAS, 0).applyRotationQuaternion(q)).addInPlace(new Vector3(0, -L2 * LONG_BRAS, 0).applyRotationQuaternion(brasQ));

      const d = new Vector3(p[`${r}xd`], p[`${r}yd`], p[`${r}zd`]).normalize();
      const tenue = this.tenu[c];
      if (tenue) this.ecarter(paume, d, PORTEE[tenue] * ETUIS[tenue].main, volumes, sol);
      let x = avant.subtract(d.scale(Vector3.Dot(avant, d)));
      if (x.lengthSquared() < 1e-3) x = new Vector3(0, 0, s);
      x.normalize();
      // Le poing suit l'avant-bras ; la lame, elle, tourne pour montrer son plat à la
      // salle (vue de chant, elle ne serait qu'un fil).
      const plat = new Vector3(d.y, -d.x, 0).addInPlace(x.scale(0.3));
      plat.subtractInPlace(d.scale(Vector3.Dot(plat, d)));
      const roulis = plat.lengthSquared() > 0.02 ? plat.normalize() : x;
      (c === 'L' ? this.roulisL : this.roulisR).copyFrom(Quaternion.RotationQuaternionFromAxis(roulis.clone(), d.clone(), Vector3.Cross(roulis, d)));
      const q2 = Quaternion.RotationQuaternionFromAxis(x.clone(), d.clone(), Vector3.Cross(x, d));
      const main = n(`hand${c}`);
      main.rotationQuaternion = Quaternion.Inverse(brasQ).multiply(q2);
      main.scaling.setAll(c === 'L' && compte ? 1e-4 : 1);
      if (c === 'L') {
        const vise = new Vector3(-0.3, -0.25, -1).normalize();
        const haut = new Vector3(0, 1, 0);
        haut.subtractInPlace(vise.scale(Vector3.Dot(haut, vise))).normalize();
        n('index').rotationQuaternion = Quaternion.Inverse(brasQ).multiply(Quaternion.RotationQuaternionFromAxis(vise.clone(), haut.clone(), Vector3.Cross(vise, haut)));
        n('index').scaling.setAll(compte ? 1 : 1e-4);
      }
    }
    this.poserLames(p, dt);

    // Visage.
    this.clignement -= dt;
    if (this.clignement < -0.11) this.clignement = 2.2 + 2.4 * Math.abs(Math.sin(this.t * 7.7));
    const voir = (nom: string, oui: boolean) => n(nom).scaling.setAll(oui ? 1 : 1e-4);
    voir('paupieres', p.yeux > 0.5 || this.clignement < 0);
    voir('cri', p.cri > 0.5);
    voir('bouche', p.cri <= 0.5);
    voir('langue', p.langue > 0.5);
    n('sourcils').position.y = p.sourcils * 0.008;
    // Le brin de ficelle suit avec du retard.
    n('brin').rotation.set(Math.sin(this.t * 3.1) * 0.03 + p.side * 0.12, 0, Math.sin(this.t * 2.3) * 0.04 - p.rootY * 0.12);
  }

  /** Jambe en IK : la hanche suit, le pied reste où on l'a posé. */
  private poserJambe(p: Pose<NoeK>, c: 'L' | 'R'): void {
    const n = (nom: string) => this.n.get(nom)!;
    const s = c === 'L' ? 1 : -1;
    const leg = n(`leg${c}`);
    const knee = n(`knee${c}`);
    // Cible de la cheville (repère du corps) ramenée dans celui des hanches.
    const qh = Quaternion.FromEulerAngles(0, p.hipT, 0);
    const cible = new Vector3(p[`a${c}x`], PIED_H + p[`a${c}y`], p[`a${c}z`]).subtractInPlace(n('hips').position);
    cible.applyRotationQuaternionInPlace(Quaternion.Inverse(qh));
    const q = leg.rotationQuaternion ?? new Quaternion();
    knee.rotation.z = solveTwoBone(leg, knee, cible, new Vector3(1, 0, s * 0.22), CUISSE, TIBIA, q);
    leg.rotationQuaternion = q;
    // Le pied reste à plat (pointe ouverte), quoi que fassent les jambes.
    const monde = qh.multiply(q).multiply(Quaternion.RotationAxis(new Vector3(0, 0, 1), knee.rotation.z));
    n(`foot${c}`).rotationQuaternion = Quaternion.Inverse(monde).multiply(Quaternion.FromEulerAngles(0, -s * 0.14, p[`p${c}`]));
  }

  /** Incline la lame tant qu'elle passerait dans le corps (repère du torse). */
  private ecarter(o: Vector3, d: Vector3, long: number, volumes: [Vector3, Vector3, number][], sol: { p: Vector3; n: Vector3 } | null): void {
    for (let tour = 0; tour < 5; tour++) {
      let pire = 0;
      const pousse = new Vector3();
      let ou = 0;
      for (let i = 2; i <= 8; i++) {
        const u = (long * i) / 8;
        const q = o.add(d.scale(u));
        for (const [a, b, rayon] of volumes) {
          const ab = b.subtract(a);
          const t = Math.max(0, Math.min(1, Vector3.Dot(q.subtract(a), ab) / (ab.lengthSquared() || 1)));
          const ecart = q.subtract(a.add(ab.scale(t)));
          const l = ecart.length();
          if (rayon - l > pire) {
            pire = rayon - l;
            pousse.copyFrom(l > 1e-4 ? ecart.scale(1 / l) : new Vector3(1, 0, 0));
            ou = u;
          }
        }
      }
      if (sol) {
        const h = Vector3.Dot(o.add(d.scale(long)).subtractInPlace(sol.p), sol.n);
        if (0.03 - h > pire) {
          pire = 0.03 - h;
          pousse.copyFrom(sol.n);
          ou = long;
        }
      }
      if (pire <= 0.005) return;
      d.addInPlace(pousse.scale((pire / Math.max(0.12, ou)) * 1.1)).normalize();
    }
  }

  /** Chaque couteau : en main, à l'étui, ou en trajet entre les deux. */
  private poserLames(p: Pose<NoeK>, dt: number): void {
    const n = (nom: string) => this.n.get(nom)!;
    const inv = this.root.computeWorldMatrix(true).clone().invert();
    const rel = (nom: string) => n(nom).computeWorldMatrix(true).multiply(inv);
    const cible = lieu();
    const s = new Vector3();
    for (const nom of LAMES) {
      const e = this.lames.get(nom)!;
      const etui = ETUIS[nom];
      if (e.main) {
        rel(`hand${e.main}`).decompose(s, cible.q, cible.p);
        rel('torso').decompose(s, cible.q);
        cible.q.multiplyInPlace(e.main === 'L' ? this.roulisL : this.roulisR);
        cible.k = TAILLE * etui.main;
        // La prise est un peu au-dessus du centre du poing.
        cible.p.addInPlace(new Vector3(0, 0.004, 0).applyRotationQuaternion(cible.q));
      } else {
        const os = rel(etui.os);
        const d = new Vector3(...etui.d).normalize();
        const t = new Vector3(...etui.t);
        t.subtractInPlace(d.scale(Vector3.Dot(t, d))).normalize();
        const y = etui.os === 'torso' ? LONG_BUSTE : 1;
        const local = Quaternion.RotationQuaternionFromAxis(t.clone(), d.clone(), Vector3.Cross(t, d));
        const q = new Quaternion();
        os.decompose(s, q);
        cible.q.copyFrom(q.multiply(local));
        cible.p.copyFrom(Vector3.TransformCoordinates(new Vector3(etui.o[0], etui.o[1] * y, etui.o[2]), os));
        cible.k = TAILLE * (etui.k ?? 1);
      }
      const ici = e.ici;
      if (e.u < 1 && dt > 0) e.u = Math.min(1, e.u + (dt * this.rate) / TRAJET);
      else if (dt === 0) e.u = 1;
      const u = smooth01(e.u);
      Vector3.LerpToRef(e.de.p, cible.p, u, ici.p);
      Quaternion.SlerpToRef(e.de.q, cible.q, u, ici.q);
      ici.k = e.de.k + (cible.k - e.de.k) * u;
      if (e.u < 1) {
        // La main est à l'étui : il en sort droit. Sinon il jaillit en cloche et tourne.
        const loin = Vector3.Distance(e.de.p, cible.p);
        ici.p.y += Math.sin(Math.PI * u) * Math.min(0.16, loin * 0.3);
        if (loin > 0.35) ici.q.multiplyInPlace(Quaternion.RotationAxis(new Vector3(0, 0, 1), Math.PI * 2 * u));
      }
      if (e.u < 1 && dt > 0) this.contourner(ici, PORTEE[nom], Math.sin(Math.PI * u), rel);
      const noeud = n(nom);
      noeud.position.copyFrom(ici.p);
      noeud.rotationQuaternion = noeud.rotationQuaternion ?? new Quaternion();
      noeud.rotationQuaternion.copyFrom(ici.q);
      noeud.scaling.setAll(ici.k);
      // Lancer et rattraper : la lame monte en tournoyant au-dessus de la main.
      if (e.main && (p.jetL > 0.5 ? 'L' : 'R') === e.main && p.jet > 0 && p.jet < 1) {
        noeud.position.y += 4 * p.jet * (1 - p.jet) * 0.6;
        noeud.rotationQuaternion.multiplyInPlace(Quaternion.RotationAxis(new Vector3(0, 0, 1), -Math.PI * 4 * p.jet));
      }
    }
  }

  /**
   * En vol, un couteau passe AUTOUR du corps : on l'écarte du buste et de la tête (repère
   * du mesh). `poids` s'annule aux deux bouts, où il touche l'étui ou la main.
   */
  private contourner(l: Lieu, long: number, poids: number, rel: (nom: string) => Matrix): void {
    const torse = rel('torso');
    const tete = rel('head');
    const volumes: [Vector3, Vector3, number][] = [
      [Vector3.TransformCoordinates(new Vector3(0, -0.04, 0), torse), Vector3.TransformCoordinates(new Vector3(0, 0.6, 0), torse), 0.22],
      [Vector3.TransformCoordinates(new Vector3(0, 0.22, 0), tete), Vector3.TransformCoordinates(new Vector3(0, 0.45, 0), tete), 0.24],
    ];
    if (this.look.rouleau) {
      const hanches = rel('hips');
      volumes.push([Vector3.TransformCoordinates(Vector3.FromArray(ROULEAU.a), hanches), Vector3.TransformCoordinates(Vector3.FromArray(ROULEAU.b), hanches), ROULEAU.r]);
    }
    const axe = new Vector3(0, long * l.k, 0).applyRotationQuaternion(l.q);
    const force = Math.min(1, poids * 2.5);
    for (let tour = 0; tour < 3; tour++) {
      let pire = 0;
      const pousse = new Vector3();
      for (let i = 0; i <= 6; i++) {
        const q = l.p.add(axe.scale(i / 6));
        for (const [a, b, rayon] of volumes) {
          const ab = b.subtract(a);
          const t = Math.max(0, Math.min(1, Vector3.Dot(q.subtract(a), ab) / (ab.lengthSquared() || 1)));
          const ecart = q.subtract(a.add(ab.scale(t)));
          const d = ecart.length();
          if (rayon - d > pire) {
            pire = rayon - d;
            pousse.copyFrom(d > 1e-4 ? ecart.scale(1 / d) : new Vector3(0, 0, -1));
          }
        }
      }
      if (pire <= 0.005) return;
      l.p.addInPlace(pousse.scale(pire * force));
    }
  }

  dispose(): void {
    if (this.mesh) {
      this.mesh.skeleton = null;
      this.mesh.dispose();
      this.mesh = null;
    }
    this.squelette.dispose();
    this.shadow.dispose();
    this.mat.dispose();
    this.root.dispose();
  }
}
