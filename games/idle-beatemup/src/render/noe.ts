// Noé « Sifflet », demi-chef de partie à la découpe : modèle, squelette et cinq poses.
// PAS ENCORE BRANCHÉ DANS LE JEU. Repère : il regarde vers +X, son côté droit est -Z.
//
//   const noe = new Noe(scene);                 // { bas: true } : qualité basse
//   noe.play('garde');                          // 'repos' | 'garde' | 'derriere' | 'esquive' | 'victoire'
//   noe.update(dt);                             // chaque image
//   noe.anchor('head' | 'torso' | 'knife');     // comme `Hero` et `Iris` (Vestiaire)
//   noe.pointe('D' | 'G');                      // bout d'une lame, pour les traînées
//
// Coût : 2 appels de dessin (corps pelliculé avec harnais et lames, ombre).

import type { Scene } from '@babylonjs/core/scene';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Shadow } from './shadow';
import { type Pose, lerpPose, solveTwoBone } from './pose';
import { Patron, Squelette, peau, type Os } from './noe-squelette';
import { type NoeLook, NOE_LOOK, materiauNoe } from './noe-matiere';
import { tete } from './noe-tete';
import { torse } from './noe-torse';
import { ETUI_OFFICE, harnais } from './noe-harnais';
import { CUISSE, L1, L2, PIED_H, TIBIA, bras, index, jambe } from './noe-membres';
import { PORTEE, couteau } from './noe-lames';
import { NOE_POSES, REPOS, type NoeK, type NoePose } from './noe-poses';

export { NOE_LOOK, type NoeLook, type NoePose };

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
/** Les deux lames en main, agrandies pour se lire en combat. */
const LAME_D = 1.46;
const LAME_G = 1.75;

/** Sculpte tout le personnage. Les lames en main sont dans le repère de leur os. */
export function tailler(look: NoeLook, bas = false): Patron {
  const s = new Patron(bas);
  tete(s);
  torse(s, look);
  harnais(s, look);
  for (const cote of [1, -1] as const) {
    bras(s, look, cote);
    jambe(s, look, cote);
  }
  index(s);
  // La paume tient le haut du manche : la lame commence au-dessus du poing.
  s.sur('lameR');
  couteau(s, 'eminceur', { o: [0, 0, 0], d: [0, 1, 0], t: [1, 0, 0], k: LAME_D });
  s.sur('lameL');
  couteau(s, 'office', { o: [0, 0, 0], d: [0, 1, 0], t: [1, 0, 0], k: LAME_G });
  for (const m of s.morceaux) {
    const k = ETIRE[m.os];
    if (k) m.pos = m.pos.map((v, i) => (i % 3 === 1 ? v * k : v));
  }
  return s;
}

const smooth01 = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

export class Noe {
  readonly root: TransformNode;
  readonly mat: StandardMaterial;
  private squelette: Squelette;
  private mesh: Mesh | null = null;
  private shadow: Shadow;
  private n = new Map<string, TransformNode>();
  private look: NoeLook = { ...NOE_LOOK };
  private bas: boolean;
  private t = 0;
  /** 0 = repos, 1 = garde (quand aucune pose n'est jouée). */
  combat = 0;
  private action: NoePose | null = null;
  private pose: Pose<NoeK> = { ...REPOS };
  private from: Pose<NoeK> = { ...REPOS };
  private base: Pose<NoeK> = { ...REPOS };
  private fondu = 1;
  private clignement = 2.2;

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
    const hips = node('hips', body, 0, 0.95, 0);
    const torso = node('torso', hips);
    const head = node('head', torso, 0.008, 0.648 * LONG_BUSTE, 0);
    head.scaling.setAll(HEAD_SCALE);
    for (const [c, s] of [['L', 1], ['R', -1]] as const) {
      const leg = node(`leg${c}`, hips, 0, -0.01, HANCHE * s);
      const knee = node(`knee${c}`, leg, 0, -CUISSE, 0);
      node(`foot${c}`, knee, 0, -TIBIA, 0);
      const sh = node(`sh${c}`, torso, 0, EPAULE[0], EPAULE[1] * s);
      const el = node(`el${c}`, sh, 0, -L1 * LONG_BRAS, 0);
      node(`hand${c}`, el, 0, -L2 * LONG_BRAS, 0);
      node(`lame${c}`, torso);
    }
    node('index', this.n.get('elL')!, 0, -L2 * LONG_BRAS, 0);
    for (const nom of ['bouche', 'cri', 'paupieres', 'sourcils']) node(nom, head);
    // Le brin de ficelle pivote à son nœud.
    node('brin', head);

    this.squelette = new Squelette('noeOs', scene);
    const os: Os[] = ['hips', 'torso', 'head', 'legL', 'legR', 'kneeL', 'kneeR', 'footL', 'footR', 'shL', 'shR', 'elL', 'elR', 'handL', 'handR', 'index', 'lameL', 'lameR', 'bouche', 'cri', 'paupieres', 'sourcils', 'brin'];
    for (const nom of os) this.squelette.lier(nom, this.n.get(nom)!);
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
    return this.fondu < 1;
  }

  get currentAction(): NoePose | null {
    return this.action;
  }

  /** Prend une pose et la tient (fondu depuis la pose affichée). */
  play(a: NoePose): void {
    this.from = { ...this.pose };
    this.action = a;
    this.fondu = 0;
  }

  stop(): void {
    if (!this.action) return;
    this.from = { ...this.pose };
    this.action = null;
    this.fondu = 0;
  }

  /** Bout d'une lame en main (monde). */
  pointe(cote: 'D' | 'G'): Vector3 {
    const m = this.n.get(cote === 'D' ? 'lameR' : 'lameL')!.computeWorldMatrix(true);
    return Vector3.TransformCoordinates(new Vector3(0, cote === 'D' ? PORTEE.eminceur * LAME_D : PORTEE.office * LAME_G, 0), m);
  }

  /** Point visé par l'aperçu : tête, buste, ou éminceur (« knife », comme `Hero`). */
  anchor(part: 'head' | 'torso' | 'knife'): Vector3 {
    this.root.computeWorldMatrix(true);
    const [nom, p]: [string, [number, number, number]] =
      part === 'head' ? ['head', [0, 0.34, 0]] : part === 'torso' ? ['torso', [0, 0.36, 0]] : ['lameR', [0, 0.22, 0]];
    return Vector3.TransformCoordinates(new Vector3(...p), this.n.get(nom)!.computeWorldMatrix(true));
  }

  update(dt: number): void {
    this.t += dt;
    lerpPose(NOE_POSES.repos, NOE_POSES.garde, smooth01(this.combat), this.base);
    const but = this.action ? NOE_POSES[this.action] : this.base;
    this.fondu = Math.min(1, this.fondu + dt / 0.22);
    if (this.fondu < 1) lerpPose(this.from, but, smooth01(this.fondu), this.pose);
    else Object.assign(this.pose, but);
    this.apply(this.pose, dt);
    const at = this.n.get('body')!.computeWorldMatrix(true).getTranslation();
    this.shadow.place(at.x, at.z, Math.max(0, this.pose.rootY));
    this.squelette.maj(this.root);
  }

  private apply(p: Pose<NoeK>, dt: number): void {
    const n = (nom: string) => this.n.get(nom)!;
    const br = dt ? Math.sin(this.t * 2.9) : 0;
    const body = n('body');
    body.position.set(p.rootX, 0, 0);
    body.rotation.y = p.yaw;
    const hips = n('hips');
    hips.position.set(0, 0.95, p.side * 0.2);
    hips.rotation.y = p.hipT;
    const torso = n('torso');
    torso.rotation.set(p.side, p.twist - p.hipT, -p.lean - br * 0.012);
    n('head').rotation.set(-p.side * 0.7 + p.headR, p.headY - p.twist * 0.35, -p.headP + br * 0.014);
    for (const [c, s] of [['L', 1], ['R', -1]] as const) {
      const hip = p[`hip${c}`];
      const knee = p[`knee${c}`];
      const ec = p[`ec${c}`];
      n(`leg${c}`).rotation.set(-s * ec, -s * 0.12, hip);
      n(`knee${c}`).rotation.z = knee;
      // Le pied reste à plat, quoi que fasse la jambe.
      n(`foot${c}`).rotation.set(s * ec, -s * 0.06, -(hip + knee) + p[`pied${c}`]);
    }

    const compte = smooth01(p.compte);
    for (const [c, s] of [['L', 1], ['R', -1]] as const) {
      const r = c === 'L' ? 'l' : 'r';
      const sh = n(`sh${c}`);
      const el = n(`el${c}`);
      sh.position.y = EPAULE[0] + br * 0.004;
      const tic = c === 'L' ? compte * Math.abs(Math.sin(this.t * 7)) * 0.022 : 0;
      const cible = new Vector3(p[`${r}x`] + tic, p[`${r}y`] + 0.03 + br * 0.006, p[`${r}z`] - tic * (c === 'L' ? 3 : 0));
      const q = sh.rotationQuaternion ?? new Quaternion();
      el.rotation.z = solveTwoBone(sh, el, cible, new Vector3(p[`${r}xc`], p[`${r}yc`], p[`${r}zc`]), L1 * LONG_BRAS, L2 * LONG_BRAS, q);
      sh.rotationQuaternion = q;
      const bras = q.multiply(Quaternion.RotationAxis(new Vector3(0, 0, 1), el.rotation.z));
      const avant = new Vector3(0, -1, 0).applyRotationQuaternion(bras);

      // Poignet : il serre le manche, la lame dans la direction voulue.
      const d = new Vector3(p[`${r}xd`], p[`${r}yd`], p[`${r}zd`]).normalize();
      let x = avant.subtract(d.scale(Vector3.Dot(avant, d)));
      if (x.lengthSquared() < 1e-3) x = new Vector3(0, 0, s);
      x.normalize();
      const tenu = Quaternion.RotationQuaternionFromAxis(x.clone(), d.clone(), Vector3.Cross(x, d));
      const main = n(`hand${c}`);
      main.rotationQuaternion = Quaternion.Inverse(bras).multiply(tenu);
      const paume = sh.position.add(new Vector3(0, -L1 * LONG_BRAS, 0).applyRotationQuaternion(q)).addInPlace(new Vector3(0, -L2 * LONG_BRAS, 0).applyRotationQuaternion(bras));

      const lame = n(`lame${c}`);
      // La prise de la lame est un peu au-dessus du centre du poing.
      lame.position.copyFrom(paume).addInPlace(d.scale(0.004));
      lame.rotationQuaternion = tenu;
      if (c === 'L') {
        const range = p.compte > 0.5;
        if (range) {
          // L'office retourne dans son étui de poitrine.
          const dd = new Vector3(...ETUI_OFFICE.d).normalize();
          const t = new Vector3(...ETUI_OFFICE.t);
          t.subtractInPlace(dd.scale(Vector3.Dot(t, dd))).normalize();
          lame.position.set(ETUI_OFFICE.o[0], ETUI_OFFICE.o[1] * LONG_BUSTE, ETUI_OFFICE.o[2]);
          lame.rotationQuaternion = Quaternion.RotationQuaternionFromAxis(t.clone(), dd.clone(), Vector3.Cross(t, dd));
        }
        lame.scaling.setAll(range ? (ETUI_OFFICE.k ?? 1) / LAME_G : 1);
        // Index tendu vers les étuis, à la place du poing.
        const vise = new Vector3(-0.3, -0.25, -1).normalize();
        const haut = new Vector3(0, 1, 0);
        haut.subtractInPlace(vise.scale(Vector3.Dot(haut, vise))).normalize();
        n('index').rotationQuaternion = Quaternion.Inverse(bras).multiply(Quaternion.RotationQuaternionFromAxis(vise.clone(), haut.clone(), Vector3.Cross(vise, haut)));
        main.scaling.setAll(range ? 1e-4 : 1);
        n('index').scaling.setAll(range ? 1 : 1e-4);
      }
    }

    // Visage.
    this.clignement -= dt;
    if (this.clignement < -0.11) this.clignement = 2.2 + 2.4 * Math.abs(Math.sin(this.t * 7.7));
    const voir = (nom: string, oui: boolean) => n(nom).scaling.setAll(oui ? 1 : 1e-4);
    voir('paupieres', p.yeux > 0.5 || this.clignement < 0);
    voir('cri', p.cri > 0.5);
    voir('bouche', p.cri <= 0.5);
    n('sourcils').position.y = p.sourcils * 0.008;
    // Le brin vole un peu quand il saute.
    n('brin').rotation.x = 0;

    // Les pieds au sol : on abaisse le corps jusqu'à la semelle la plus basse.
    this.root.computeWorldMatrix(true);
    let sol = Infinity;
    for (const c of ['L', 'R']) {
      const m = n(`foot${c}`).computeWorldMatrix(true);
      for (const x of [-0.07, 0.17]) sol = Math.min(sol, Vector3.TransformCoordinates(new Vector3(x, -PIED_H, 0), m).y);
    }
    body.position.y = this.root.getAbsolutePosition().y - sol + p.rootY;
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
