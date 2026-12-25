// Iris « Ravigote » : le squelette et les animations, jumelle de `Hero` (hero.ts).
//
// BRANCHEMENT (à faire dans la scène du jeu, combat.ts / main.ts) :
//   const iris = new Iris(scene);
//   iris.root.position.set(x, 0, z);          // derrière Gaspard, à gauche, un peu au fond
//   iris.setLook(composeIrisLook(choix));     // content/cosmetics-iris.ts
//   iris.setSauce('piquante');                // avant chaque tir : réservoirs, becs, flacons, reflet
//   iris.combat = 1;                          // 0 : carnet ; 1 : pistolets (dégainé automatique)
//   iris.walk = 0..1; iris.run = 0..1; iris.rate = vitesse de tir;
//   iris.play('tirAcideD', (i) => { const b = iris.bec(coteDuTir('tirAcideD', i)); tirer(b.position, b.direction); });
//   iris.update(dt);                          // chaque image
// Victoires et `ko` restent figées jusqu'à `play('releve')`, `play(…)` ou `stop()`.
// Instants de tir : en-tête de iris-poses.ts. Portrait : iris-portrait.ts.
// APERÇU DU VESTIAIRE (wardrobe-apercu.ts n'a pas été touché ; il ne construit que `Hero`).
// À y changer :
//   1. Une interface commune, à déclarer là-bas (ou dans un heros-commun.ts) :
//        interface HeroVisuel<A extends string, L> {
//          readonly root: TransformNode;
//          combat: number;
//          setLook(look: L): void;
//          play(a: A, onHit?: (i: number) => void, onDone?: () => void): void;
//          stop(): void;
//          update(dt: number): void;
//          anchor(part: 'head' | 'torso' | 'knife'): Vector3;   // « knife » : l'arme
//        }
//      `Hero` (HeroAction, HeroLook) et `Iris` (IrisAction, IrisLook) la remplissent telles quelles.
//   2. `HeroPreview` : remplacer `readonly hero: Hero` + `new Hero(scene)` par un champ
//      `hero: HeroVisuel<…>` choisi par l'identifiant ('gaspard' | 'iris') ; pour changer de
//      héros, détruire la scène d'aperçu et en recréer une (ou `iris.dispose()` ; `Hero`
//      n'a pas encore de `dispose`, à lui ajouter si on le remplace à chaud).
//   3. `play` : le Vestiaire passe `IRIS_COSMETIC_BY_ID[id].action` pour Iris.
//   4. Cadrages `FRAMES` : Iris est plus petite d'environ 0,2 ; la zone « corps » vise
//      y = 1,3 au lieu de 1,4. Zone « lame » : `anchor('knife')` donne son pistolet droit.
//   5. `update` doit être appelé avec la scène d'aperçu (les maillages en sont) : rien
//      d'autre à faire, `new Iris(sceneApercu)` suffit.
//
// `bec(…).direction` est celle du canon affiché (il tourne pendant l'ultime) : pour viser
// juste, partir de `position` et aller vers la cible. `arrivee` part 3,2 m derrière `root`.
// Coût : 3 appels de dessin (corps pelliculé, verre, ombre), environ 9 000 triangles.
// `dispose()` libère tout ; `setLook` libère les anciens maillages.

import type { Scene } from '@babylonjs/core/scene';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { type SauceId, SAUCES } from '../game/sauces';
import { materiauHeros } from './hero-matiere';
import { rgb } from './hero-forme';
import { Shadow } from './shadow';
import { type Pose, lerpPose, sampleKeys, solveTwoBone } from './pose';
import { Peau, Squelette, type Os } from './iris-squelette';
import { IRIS_LOOK, type IrisLook, tailler } from './iris-wardrobe';
import { AttitudeProps } from './attitude-props';
import { GARDE, IRIS_ACTIONS, IRIS_POSES, REPOS, type IrisAction, type IrisK } from './iris-poses';
import { BEC, ETUI } from './iris-equip';
import { PAN_A, PAN_B } from './iris-corps';
import { QUEUE1, QUEUE2 } from './iris-tete';

export { IRIS_LOOK, type IrisLook, type IrisAction };
export { coteDuTir } from './iris-poses';

/** Teinte que prend le reflet du tablier selon la sauce (clin d'œil au jus de chou rouge). */
export const REFLETS: Record<SauceId, string> = {
  piquante: '#c22f7c',
  acide: '#f2478f', // acide : le chou rouge vire au rose
  grasse: '#8b46c4',
  sucree: '#8b46c4',
  salee: '#6a4cc8',
  mousse: '#2fb574', // base : il vire au vert
  chien: '#3f8a4a',
  cocoGivree: '#5aa8c8',
  boucanee: '#8a5ab0',
};

const L1 = 0.265;
const L2 = 0.272;
const GUN_SCALE = 1.16;
const HEAD_SCALE = 1.2;
const TAIL = 0.34;

const smooth01 = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

const MENE: IrisK[] = ['rootX', 'lean', 'twist', 'side', 'hipT', 'hipsY'];
const TRAINE: IrisK[] = ['headP', 'headY', 'headR', 'shrug'];

/** Ressort amorti pour les étoffes et les cheveux. */
class Ressort {
  x = 0;
  v = 0;
  pas(cible: number, raideur: number, frein: number, dt: number): number {
    this.v += ((cible - this.x) * raideur - this.v * frein) * dt;
    this.x += this.v * dt;
    return this.x;
  }
  raz(): void {
    this.x = 0;
    this.v = 0;
  }
}

export class Iris {
  readonly root: TransformNode;
  readonly mat: StandardMaterial;
  private verreMat: StandardMaterial;
  private squelette: Squelette;
  private peau: Peau | null = null;
  private verre: Peau | null = null;
  private shadow: Shadow;
  private n = new Map<string, TransformNode>();
  private look: IrisLook = { ...IRIS_LOOK };
  private sauce: SauceId = 'piquante';

  private t = 0;
  /** 0 = repos (carnet), 1 = garde (les deux pistolets). */
  combat = 0;
  /** Vitesse des tirs. */
  rate = 1;
  /** 0 = immobile, 1 = marche. */
  walk = 0;
  /** 0 = marche, 1 = course (avec `walk` à 1). */
  run = 0;
  private action: IrisAction | null = null;
  private actionT = 0;
  private attitudeProps: AttitudeProps | null = null;
  private onHit: ((i: number) => void) | null = null;
  private onDone: (() => void) | null = null;
  private nextHit = 0;
  private flash = 0;
  private pose: Pose<IrisK> = { ...REPOS };
  private base: Pose<IrisK> = { ...REPOS };
  private lag: Pose<IrisK> = { ...REPOS };
  private keys = IRIS_POSES.hit;
  private tail: Pose<IrisK> | null = null;
  private tailT = 0;
  private walkPhase = 0;
  private clignement = 2.5;
  private ressorts = Array.from({ length: 14 }, () => new Ressort());
  private avant = { twist: 0, x: 0, y: 0 };

  constructor(private scene: Scene) {
    this.mat = materiauHeros(scene, 'irisMat');
    const v = new StandardMaterial('irisVerre', scene);
    v.diffuseColor = new Color3(0.85, 0.96, 1);
    v.emissiveColor = new Color3(0.06, 0.09, 0.11);
    v.specularColor = new Color3(0.9, 0.95, 1);
    v.specularPower = 48;
    v.alpha = 0.24;
    this.verreMat = v;
    this.shadow = new Shadow(scene, 0.95);
    this.root = new TransformNode('iris', scene);
    const node = (nom: string, parent: TransformNode, x = 0, y = 0, z = 0) => {
      const n = new TransformNode(`iris-${nom}`, scene);
      n.parent = parent;
      n.position.set(x, y, z);
      this.n.set(nom, n);
      return n;
    };
    const body = node('body', this.root);
    const hips = node('hips', body, 0, REPOS.hipsY, 0);
    const torso = node('torso', hips);
    const head = node('head', torso, 0.008, 0.682, 0);
    head.scaling.setAll(HEAD_SCALE);
    for (const [c, s] of [['L', 1], ['R', -1]] as const) {
      const leg = node(`leg${c}`, hips, 0, 0, 0.102 * s);
      node(`knee${c}`, leg, 0, -0.43, 0);
      const sh = node(`sh${c}`, torso, 0, 0.592, 0.252 * s);
      const el = node(`el${c}`, sh, 0, -L1, 0);
      node(`hand${c}`, el, 0, -L2, 0);
      node(`gun${c}`, torso).scaling.setAll(GUN_SCALE);
      const a = node(`manteauA${c}`, hips, PAN_A[0], PAN_A[1], PAN_A[2] * s);
      node(`manteauB${c}`, a, PAN_B[0] - PAN_A[0], PAN_B[1] - PAN_A[1], (PAN_B[2] - PAN_A[2]) * s);
    }
    node('foulard', torso, -0.07, 0.71, 0);
    const m1 = node('meche1', head, ...QUEUE1);
    node('meche2', m1, QUEUE2[0] - QUEUE1[0], QUEUE2[1] - QUEUE1[1], QUEUE2[2] - QUEUE1[2]);
    for (const nom of ['paupieres', 'bouche', 'boucheO', 'boucheAie', 'sourcils']) node(nom, head);
    for (const nom of ['carnet', 'crayon', 'flacon1', 'flacon2']) node(nom, torso);

    this.squelette = new Squelette('irisOs', scene);
    const direct: Os[] = ['hips', 'torso', 'head', 'legL', 'legR', 'kneeL', 'kneeR', 'shL', 'shR', 'elL', 'elR', 'handL', 'handR', 'gunL', 'gunR', 'paupieres', 'bouche', 'boucheO', 'boucheAie', 'sourcils', 'carnet', 'crayon', 'flacon1', 'flacon2'];
    for (const os of direct) this.squelette.lier(os, this.n.get(os)!);
    for (const [c, s] of [['L', 1], ['R', -1]] as const) {
      this.squelette.lier(`manteauA${c}`, this.n.get(`manteauA${c}`)!, new Vector3(PAN_A[0], PAN_A[1], PAN_A[2] * s));
      this.squelette.lier(`manteauB${c}`, this.n.get(`manteauB${c}`)!, new Vector3(PAN_B[0], PAN_B[1], PAN_B[2] * s));
    }
    this.squelette.lier('foulard', this.n.get('foulard')!, new Vector3(-0.07, 0.71, 0));
    this.squelette.lier('meche1', m1, new Vector3(...QUEUE1));
    this.squelette.lier('meche2', this.n.get('meche2')!, new Vector3(...QUEUE2));
    this.dress();
    this.update(0);
  }

  /** (Re)sculpte les deux maillages selon `look`, en libérant les précédents. */
  private dress(): void {
    this.peau?.dispose();
    this.verre?.dispose();
    const { peau, verre } = tailler(this.look);
    this.peau = new Peau('irisCorps', this.scene, peau, this.mat, this.squelette.skeleton);
    this.peau.mesh.hasVertexAlpha = true;
    // Les poches à douille n'ont pas de verre : pas de maillage vide.
    this.verre = verre.triangles ? new Peau('irisVerre', this.scene, verre, this.verreMat, this.squelette.skeleton) : null;
    this.peau.mesh.parent = this.root;
    if (this.verre) this.verre.mesh.parent = this.root;
    this.teinter();
  }

  setLook(look: IrisLook): void {
    if (JSON.stringify(look) === JSON.stringify(this.look)) return;
    this.look = { ...look };
    this.dress();
  }

  /** Sauce en cours : réservoirs, becs, cartouchière et reflet du tablier. */
  setSauce(id: SauceId): void {
    if (id === this.sauce) return;
    this.sauce = id;
    this.teinter();
  }

  get currentSauce(): SauceId {
    return this.sauce;
  }

  private teinter(): void {
    const tablier = rgb(this.look.manteauColor);
    this.peau!.teinter(rgb(SAUCES[this.sauce].color), rgb(REFLETS[this.sauce]), tablier);
  }

  /** Nombre de triangles du modèle (hors ombre). */
  get triangles(): number {
    return ((this.peau?.mesh.getTotalIndices() ?? 0) + (this.verre?.mesh.getTotalIndices() ?? 0)) / 3;
  }

  /** Point et direction d'un bec (monde), là où naît le projectile. */
  bec(cote: 'D' | 'G'): { position: Vector3; direction: Vector3 } {
    const m = this.n.get(cote === 'D' ? 'gunR' : 'gunL')!.computeWorldMatrix(true);
    const position = Vector3.TransformCoordinates(new Vector3(...BEC), m);
    const direction = Vector3.TransformNormal(new Vector3(1, 0, 0), m).normalize();
    return { position, direction };
  }

  /** Point visé par l'aperçu : tête, buste, ou pistolet (« knife » : le droit, comme `Hero`). */
  anchor(part: 'head' | 'torso' | 'knife' | 'gunL' | 'gunR'): Vector3 {
    this.root.computeWorldMatrix(true);
    const [nom, p]: [string, [number, number, number]] =
      part === 'head' ? ['head', [0, 0.33, 0]] : part === 'torso' ? ['torso', [0, 0.36, 0]] : [part === 'gunL' ? 'gunL' : 'gunR', [0.09, 0.07, 0]];
    return Vector3.TransformCoordinates(new Vector3(...p), this.n.get(nom)!.computeWorldMatrix(true));
  }

  get busy(): boolean {
    return this.action !== null;
  }

  get currentAction(): IrisAction | null {
    return this.action;
  }

  static duration(a: IrisAction): number {
    return IRIS_ACTIONS[a].dur;
  }

  /** Lance une action, depuis la pose affichée ; `onHit(i)` à chaque tir. */
  play(a: IrisAction, onHit?: (i: number) => void, onDone?: () => void): void {
    const from = this.deplier({ ...this.pose });
    const keys = IRIS_POSES[a];
    this.keys = [{ ...keys[0], p: from }, ...keys.slice(1)];
    this.tail = null;
    this.action = a;
    this.actionT = 0;
    this.nextHit = 0;
    this.onHit = onHit ?? null;
    this.onDone = onDone ?? null;
  }

  stop(): void {
    if (this.action) this.finir();
    this.action = null;
    this.onHit = null;
    this.onDone = null;
  }

  hurtFlash(): void {
    this.flash = 1;
  }

  /** Ramène les tours complets (toupie, moulinets) à l'angle équivalent. */
  private deplier(p: Pose<IrisK>): Pose<IrisK> {
    const tour = (v: number, ref: number) => ref + Math.atan2(Math.sin(v - ref), Math.cos(v - ref));
    p.twist = tour(p.twist, this.base.twist);
    p.yaw = tour(p.yaw, 0);
    p.rS = tour(p.rS, 0);
    p.lS = tour(p.lS, 0);
    return p;
  }

  private finir(): void {
    this.tail = this.deplier({ ...this.pose });
    this.tailT = 0;
  }

  /** Posture de base : carnet ↔ garde, respiration et marche. */
  private updateBase(dt: number): void {
    const t = this.t;
    const b = this.base;
    const c = smooth01(this.combat);
    lerpPose(REPOS, GARDE, c, b);
    // Dégainé : à mi-chemin les mains passent aux étuis, et le carnet se range.
    const pince = Math.max(0, 1 - Math.abs(c - 0.55) / 0.45);
    for (const [k, v] of [['rx', 0.09], ['ry', 0.1], ['rz', -0.22], ['lx', 0.09], ['ly', 0.1], ['lz', 0.22]] as const) b[k] += (v - b[k]) * smooth01(pince);
    b.rG = b.lG = c > 0.55 ? 1 : 0;
    b.carnet = c < 0.25 ? 1 : 0;
    b.crayon = b.carnet;
    b.rRz += -1.57 * smooth01(pince);
    b.lRz += -1.57 * smooth01(pince);

    const w = smooth01(this.walk);
    const still = 1 - w;
    // Repos : elle gribouille par rafales, puis relève le nez pour observer.
    const calme = (1 - c) * still;
    const rafale = smooth01(Math.sin(t * 0.9) * 2.2 + 0.6);
    b.rx += Math.sin(t * 13) * 0.011 * calme * rafale;
    b.rz += (Math.sin(t * 7.3) * 0.02 + Math.sin(t * 1.7) * 0.02) * calme * rafale;
    const leve = smooth01((Math.sin(t * 0.9 + 3.6) - 0.6) * 3);
    b.headP -= leve * 0.36 * calme;
    b.headY += leve * 0.3 * calme;
    b.sourcils += leve * calme;

    // Respiration : vive, elle ne tient pas en place.
    const br = Math.sin(t * 2.9);
    b.hipsY += br * (0.006 + 0.012 * c) * still;
    b.lean += br * 0.018 * c * still;
    b.headP -= Math.sin(t * 2.9 - 0.6) * 0.022 * still;
    b.headR += Math.sin(t * 1.3) * 0.04 * still;
    b.ry += Math.sin(t * 2.9 - 0.9) * 0.016 * c * still;
    b.ly += Math.sin(t * 2.9 - 1.7) * 0.016 * c * still;
    b.rRz += Math.sin(t * 2.9 - 1.3) * 0.04 * c * still;
    b.lRz += Math.sin(t * 2.9 - 2.1) * 0.04 * c * still;
    b.twist += Math.sin(t * 1.45) * 0.05 * c * still;
    b.shrug += (br + 1) * 0.06 * still;

    // En garde, elle sautille d'un appui sur l'autre.
    const saut = Math.abs(Math.sin(t * 4.2)) * c * still;
    b.hipsY += saut * 0.022;
    b.rootX += Math.sin(t * 2.1) * 0.035 * c * still;

    if (w <= 0.001) {
      this.walkPhase = 0;
      return;
    }
    const r = smooth01(this.run);
    this.walkPhase += dt * (9.4 + 3 * r);
    this.enjambee(b, w, r);
    const ph = this.walkPhase;
    const sw = Math.sin(ph);
    const co = Math.cos(ph);
    const amp = w * (1 + r);
    b.hipsY += (-Math.cos(ph * 2) * 0.034 - 0.012) * amp;
    b.rootY += Math.max(0, -Math.cos(ph * 2)) * 0.07 * r * w;
    b.lean += (0.09 + Math.cos(ph * 2 - 0.7) * 0.025) * w + 0.22 * r * w;
    b.hipT += sw * 0.13 * w;
    b.twist -= sw * 0.16 * amp;
    b.side += co * 0.05 * w;
    b.headP -= Math.cos(ph * 2 - 1.1) * 0.04 * w + 0.1 * r * w;
    b.rx += sw * 0.09 * amp;
    b.lx -= sw * 0.09 * amp;
    b.ry += (-Math.cos(ph * 2 - 0.9) * 0.02) * amp;
    b.ly += (-Math.cos(ph * 2 - 1.3) * 0.02) * amp;
  }

  /** Le mouvement des jambes seul : marche, course, et petit pas pendant un tir. */
  private enjambee(p: Pose<IrisK>, w: number, r: number): void {
    const sw = Math.sin(this.walkPhase);
    const co = Math.cos(this.walkPhase);
    const long = (0.6 + 0.4 * r) * w;
    p.hipL += sw * long;
    p.hipR -= sw * long;
    p.kneeL -= (Math.max(0, co) ** 2 * (1 + 0.6 * r) + Math.max(0, -co) * 0.12) * w;
    p.kneeR -= (Math.max(0, -co) ** 2 * (1 + 0.6 * r) + Math.max(0, co) * 0.12) * w;
  }

  update(dt: number): void {
    this.t += dt;
    (this.attitudeProps ??= new AttitudeProps(this.scene)).update(this.action, this.actionT, { main: this.n.get('handL'), droite: this.n.get('handR') });
    this.updateBase(dt);
    if (this.action) {
      const def = IRIS_ACTIONS[this.action];
      this.actionT += (dt * (def.hits ? this.rate : 1)) / def.dur;
      const at = Math.min(1, this.actionT);
      const p = this.pose;
      sampleKeys(this.keys, at, p);
      const ramp = smooth01(at / 0.3) * (1 - smooth01((at - 0.8) / 0.2));
      // Le buste mène, la tête suit.
      for (const [sec, noms] of [[0.03, MENE], [-0.06, TRAINE]] as const) {
        sampleKeys(this.keys, Math.min(1, Math.max(0, at + (sec / def.dur) * ramp)), this.lag);
        for (const k of noms) p[k] = this.lag[k];
      }
      // Petit pas de placement sans lâcher le geste.
      if (def.hits && this.walk > 0.05) this.enjambee(p, this.walk * 0.55, 0);
    } else if (this.tail) {
      this.tailT += (dt * this.rate) / TAIL;
      lerpPose(this.tail, this.base, smooth01(this.tailT), this.pose);
      if (this.tailT >= 1) this.tail = null;
    } else Object.assign(this.pose, this.base);
    this.apply(this.pose, dt);

    // Les tirs partent après la mise en pose : le bec est bien là où on le voit.
    if (this.action) {
      const def = IRIS_ACTIONS[this.action];
      const geste = this.action;
      const at = Math.min(1, this.actionT);
      while (def.hits && this.action === geste && this.nextHit < def.hits.length && at >= def.hits[this.nextHit]) {
        const i = this.nextHit++;
        this.onHit?.(i);
      }
      if (this.action === geste && this.actionT >= 1) {
        if (def.hold) this.actionT = 1;
        else {
          const done = this.onDone;
          this.finir();
          this.action = null;
          this.onDone = null;
          done?.();
        }
      }
    }

    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 6);
    this.mat.emissiveColor.set(this.flash * 0.8, this.flash * 0.5, this.flash * 0.45);
    const at = this.n.get('body')!.computeWorldMatrix(true).getTranslation();
    const down = Math.min(1, Math.max(0, -this.pose.lean - 0.5));
    this.shadow.place(at.x, at.z, Math.max(0, this.pose.rootY), 1 + down * 0.8);
    this.squelette.maj(this.root);
  }

  private apply(p: Pose<IrisK>, dt: number): void {
    const n = (nom: string) => this.n.get(nom)!;
    const body = n('body');
    body.position.set(p.rootX, p.rootY, 0);
    body.rotation.y = p.yaw;
    const hips = n('hips');
    hips.position.y = p.hipsY;
    hips.position.z = p.side * 0.25;
    hips.rotation.y = p.hipT;
    const torso = n('torso');
    torso.rotation.set(p.side, p.twist - p.hipT, -p.lean);
    n('head').rotation.set(-p.side * 0.7 + p.headR, p.headY - p.twist * 0.45, -p.headP);
    n('legL').rotation.set(-0.05 - p.ecart, 0, p.hipL);
    n('legR').rotation.set(0.05 + p.ecart, 0, p.hipR);
    n('kneeL').rotation.z = p.kneeL;
    n('kneeR').rotation.z = p.kneeR;

    const qTorse = Quaternion.FromEulerVector(torso.rotation);
    const inv = Quaternion.Inverse(qTorse);
    for (const c of ['R', 'L'] as const) {
      const s = c === 'L' ? 1 : -1;
      const r = c === 'L' ? 'l' : 'r';
      const sh = n(`sh${c}`);
      const el = n(`el${c}`);
      sh.position.y = 0.592 + p.shrug * 0.05;
      const cible = new Vector3(p[`${r}x`], p[`${r}y`], p[`${r}z`]);
      const q = sh.rotationQuaternion ?? new Quaternion();
      el.rotation.z = solveTwoBone(sh, el, cible, new Vector3(-0.5, -0.8, 0.85 * s), L1, L2, q);
      sh.rotationQuaternion = q;
      const bras = q.multiply(Quaternion.RotationAxis(new Vector3(0, 0, 1), el.rotation.z));
      const main = sh.position.add(new Vector3(0, -L1, 0).applyRotationQuaternion(q)).addInPlace(new Vector3(0, -L2, 0).applyRotationQuaternion(bras));

      // Poignet : libre (dans le prolongement de l'avant-bras) ou orienté par l'objet tenu.
      const g = smooth01(p[`${r}G`]);
      const axe = new Vector3(1, 0, 0);
      const x = new Vector3(0, -1, 0).addInPlace(axe.scale(axe.y));
      x.normalize();
      const libre = Quaternion.RotationQuaternionFromAxis(x, axe, Vector3.Cross(x, axe));
      const tenu = Quaternion.FromEulerAngles(p[`${r}Rx`], p[`${r}Ry`], p[`${r}Rz`]);
      const local = Quaternion.Inverse(bras).multiply(tenu);
      n(`hand${c}`).rotationQuaternion = Quaternion.Slerp(libre, local, smooth01(Math.max(p[`${r}H`], g)));

      // Pistolet : à la hanche (repère des hanches) ou dans la paume.
      const etui = new Vector3(ETUI[0], ETUI[1], ETUI[2] * s).applyRotationQuaternion(inv);
      const qEtui = inv.multiply(Quaternion.FromEulerAngles(0.22 * -s, 0, -1.85));
      const paume = bras.multiply(n(`hand${c}`).rotationQuaternion!);
      const qMain = paume.multiply(Quaternion.RotationAxis(new Vector3(0, 0, 1), p[`${r}S`]));
      const gun = n(`gun${c}`);
      Vector3.LerpToRef(etui, main, g, gun.position);
      gun.rotationQuaternion = Quaternion.Slerp(qEtui, qMain, g);
      // Rengainé, il se fait plus discret.
      gun.scaling.setAll(GUN_SCALE * (0.82 + 0.18 * g));

      if (c === 'L') {
        n('carnet').scaling.setAll(p.carnet > 0.5 ? 1 : 0.8);
        // Carnet : dans la main gauche, ou accroché au dos de la ceinture.
        const carnet = n('carnet');
        if (p.carnet > 0.5) {
          carnet.position.copyFrom(main).addInPlaceFromFloats(0.055, 0.045, -0.075);
          carnet.rotationQuaternion = Quaternion.FromEulerAngles(-0.15, 0.25, 0.75);
        } else {
          // Glissé dans la ceinture, au creux du dos, couverture dehors.
          carnet.position.copyFrom(new Vector3(-0.168, 0.03, -0.055).applyRotationQuaternion(inv));
          carnet.rotationQuaternion = inv.multiply(Quaternion.FromEulerAngles(0.25, 0, -1.45));
        }
      } else {
        const crayon = n('crayon');
        crayon.position.copyFrom(main).addInPlaceFromFloats(0.02, 0.005, 0.025);
        crayon.rotationQuaternion = Quaternion.FromEulerAngles(0, -1.25, -0.55);
        crayon.scaling.setAll(p.crayon > 0.5 ? 1 : 1e-4);
      }
    }
    for (const [nom, k, x, y, z] of [['flacon1', p.f1, p.f1x, p.f1y, p.f1z], ['flacon2', p.f2, p.f2x, p.f2y, p.f2z]] as const) {
      const f = n(nom);
      f.position.set(x, y, z);
      f.scaling.setAll(k > 0.05 ? k : 1e-4);
      // En l'air, il tourne sur lui-même.
      f.rotation.z = -smooth01((y - 0.52) / 0.5) * 5.5;
    }

    // Visage : clignements, bouche, sourcils.
    this.clignement -= dt;
    if (this.clignement < -0.11) this.clignement = 2 + 2.6 * Math.abs(Math.sin(this.t * 7.7));
    const voir = (nom: string, oui: boolean) => n(nom).scaling.setAll(oui ? 1 : 1e-4);
    const b = Math.round(p.bouche);
    voir('paupieres', p.yeux > 0.5 || this.clignement < 0);
    voir('bouche', b === 0);
    voir('boucheO', b === 1);
    voir('boucheAie', b === 2);
    n('sourcils').position.y = p.sourcils * 0.013;

    this.etoffes(p, dt);
  }

  /** Pans du manteau, queue de cheval et foulard : ressorts poussés par les gestes. */
  private etoffes(p: Pose<IrisK>, dt: number): void {
    const n = (nom: string) => this.n.get(nom)!;
    const h = n('head').computeWorldMatrix(true).getTranslation();
    this.root.computeWorldMatrix(true);
    const q = Vector3.TransformCoordinates(h, this.root.getWorldMatrix().clone().invert());
    const d = Math.max(dt, 1e-3);
    const borne = (v: number, m: number) => Math.min(m, Math.max(-m, v));
    const tourne = dt ? borne(Math.atan2(Math.sin(p.twist + p.yaw - this.avant.twist), Math.cos(p.twist + p.yaw - this.avant.twist)) / d, 24) : 0;
    const vx = dt ? borne((q.x - this.avant.x) / d, 4) : 0;
    const vy = dt ? borne((q.y - this.avant.y) / d, 4) : 0;
    this.avant.twist = p.twist + p.yaw;
    this.avant.x = q.x;
    this.avant.y = q.y;
    const bas = smooth01((-p.lean - 0.45) / 0.8);
    const envol = Math.min(1.15, Math.abs(tourne) * 0.085);
    const R = this.ressorts;
    const pas = Math.max(1, Math.ceil(dt / (1 / 90)));
    let zL = 0, zR = 0, ecart = 0, zB = 0, m = 0, m2 = 0, f = 0, mv = 0;
    const cibleZ = (jambe: number) => Math.min(0, jambe) * 0.85 - 0.3 * this.walk - borne(vx * 0.14, 0.5) - Math.max(0, vy) * 0.12;
    for (let i = 0; i < pas; i++) {
      const s = dt / pas;
      zL = R[0].pas(cibleZ(p.hipL), 90, 9, s);
      zR = R[1].pas(cibleZ(p.hipR), 90, 9, s);
      ecart = R[2].pas(envol + Math.max(0, -vy) * 0.16, 70, 7, s);
      zB = R[3].pas(-borne(vx * 0.12, 0.45) - 0.14 * this.walk - R[0].v * 0.035, 55, 6, s);
      m = R[4].pas(-vy * 0.3 - borne(vx * 0.13, 0.4) - 0.1 * this.walk + 0.03 * Math.sin(this.t * 2.2), 60, 6, s);
      m2 = R[5].pas(-vy * 0.35 - borne(vx * 0.1, 0.35), 45, 5, s);
      f = R[6].pas(-vy * 0.4 + borne(vx * 0.2, 0.6) + 0.35 * this.walk + 0.07 * Math.sin(this.t * 3.4), 50, 5, s);
      mv = R[7].pas(borne(-tourne * 0.07, 0.9), 60, 7, s);
    }
    for (const [c, s, z] of [['L', 1, zL], ['R', -1, zR]] as const) {
      n(`manteauA${c}`).rotation.set(-s * ecart * 0.75, 0, z * (1 - bas) - 1.3 * bas + p.pans * 1.3);
      n(`manteauB${c}`).rotation.set(-s * (ecart * 0.45), 0, zB * (1 - bas) - 0.15 * bas + p.pans * 0.35);
    }
    n('meche1').rotation.set(0, mv * 0.6, m + bas * 0.5);
    n('meche2').rotation.set(0, mv * 0.6, m2 + bas * 0.3);
    n('foulard').rotation.set(0, mv, -f);
  }

  dispose(): void {
    this.peau?.dispose();
    this.verre?.dispose();
    this.peau = this.verre = null;
    this.squelette.dispose();
    this.shadow.dispose();
    this.mat.dispose();
    this.verreMat.dispose();
    this.root.dispose();
  }
}
