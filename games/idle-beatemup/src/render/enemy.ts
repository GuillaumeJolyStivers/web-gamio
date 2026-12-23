// Rendu et animation d'un ennemi : squelette générique de « voyou ingrédient »
// (corps + petits bras à gros poings + jambes courtes en baskets), animé en code
// selon son rôle. Le modèle regarde vers +X ; la racine est tournée vers Gaspard.

import type { Scene } from '@babylonjs/core/scene';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Quaternion } from '@babylonjs/core/Maths/math.vector';
import { Shape } from './lowpoly';
import { DETAIL, materiauEnnemi, niveauBas, preparer } from './matiere';
import { bras, gant, jambe } from '../content/forme-membres';
import { Shadow } from './shadow';
import type { EnemyDef } from '../content/types';
import { LidRig, construireCorps, construireCouvercle, finir } from './enemy-lid';

export type EnemyAnim = 'attack' | 'hit';

interface AttackShape {
  dur: number;
  hitAt: number;
}

const ATTACK: Record<EnemyDef['role'], AttackShape> = {
  sbire: { dur: 0.55, hitAt: 0.55 },
  rapide: { dur: 0.45, hitAt: 0.5 },
  costaud: { dur: 0.95, hitAt: 0.62 },
  tireur: { dur: 0.75, hitAt: 0.58 },
  soutien: { dur: 1.0, hitAt: 0.5 },
  caid: { dur: 1.25, hitAt: 0.62 },
};

/** Matériau commun à tous les ennemis (hors éclair d'impact). */
const shared = new WeakMap<Scene, StandardMaterial>();
/** Pièces déjà modelées : la géométrie est partagée entre ennemis identiques. */
const parts = new WeakMap<Scene, Map<string, Mesh>>();

const qSwing = new Quaternion();
const qSplay = new Quaternion();

/** Pivot de 3/4 vers la caméra (ennemis tournés vers -X). */
export const ENEMY_YAW = Math.PI - 0.4;

export class EnemyView {
  readonly root: TransformNode;
  /** Matériau courant : commun, ou propre à l'ennemi pendant le flash blanc. */
  private mat: StandardMaterial;
  private flashMat: StandardMaterial | null = null;
  private body: TransformNode;
  private armL: TransformNode;
  private armR: TransformNode;
  private legL: TransformNode;
  private legR: TransformNode;
  private meshes: Mesh[] = [];
  private rig: LidRig | null = null;
  /** Pièces mobiles d'un boss (`def.rig`) et l'heure de chaque phase atteinte. */
  private pieces: { node: TransformNode; piece: NonNullable<EnemyDef['rig']>[number] }[] = [];
  private stages: number[] = [];
  private t = Math.random() * 10;
  private anim: EnemyAnim | null = null;
  private animT = 0;
  private hitFired = false;
  private onHit: (() => void) | null = null;
  private flash = 0;
  private shadow: Shadow;
  /** Ressorts d'encaissement : bascule en arrière et écrasement (valeur, vitesse). */
  private tilt = 0;
  private tiltV = 0;
  private squash = 0;
  private squashV = 0;
  /** Variations individuelles (rythme, ampleur) : pas deux voyous identiques. */
  private readonly tempo = 0.86 + Math.random() * 0.28;
  private readonly amp = 0.82 + Math.random() * 0.36;
  private readonly lean0 = (Math.random() - 0.5) * 0.08;
  private phase = Math.random() * Math.PI * 2;
  private walkW = 0;
  /** Écartement courant de chaque bras (contournement du corps). */
  private splay: [number, number] = [0.24, 0.24];
  /** Angles lissés (évite les à-coups quand une attaque est interrompue). */
  private cur = { armR: 0.9, armL: 0.7, lean: 0.05, lunge: 0 };
  /** Vrai à l'image où un gros gabarit repose un pied. */
  footfall = false;
  private steps = 0;
  /** Vitesse de marche normalisée (0..1). */
  moving = 0;

  constructor(
    private scene: Scene,
    readonly def: EnemyDef,
  ) {
    let base = shared.get(scene);
    if (!base) shared.set(scene, (base = materiauEnnemi(scene, 'ennemi')));
    this.mat = base;
    const d = def;
    this.root = new TransformNode(d.id, scene);
    this.root.scaling.setAll(d.scale ?? 1);
    // Les gros gabarits pivotent davantage vers la caméra pour montrer leur visage.
    this.root.rotation.y = ENEMY_YAW - (def.role === 'caid' ? 0.45 : def.role === 'costaud' ? 0.2 : 0);
    this.body = this.node('body', this.root, 0, d.legLen, 0);
    this.shadow = new Shadow(scene, Math.max(0.7, d.radius * 2.5) * (d.scale ?? 1));

    const corps = d.lid
      ? this.part('body', this.body, (s) => construireCorps(s, d), (tpl) => finir(tpl, d, 'body'))
      : this.part('body', this.body, d.body);
    if (d.lid && corps) {
      const pivot = this.node('lid', this.body, 0, 0, 0);
      const lid = this.part('lid', pivot, (s) => construireCouvercle(s, d), (tpl) => finir(tpl, d, 'lid'));
      if (lid) this.rig = new LidRig(d, corps, lid, pivot);
    }

    const [sx, sy, sz] = d.shoulder;
    this.armR = this.node('armR', this.body, sx, sy, sz);
    this.armL = this.node('armL', this.body, ...(d.shoulderL ?? [sx, sy, -sz]));
    this.armR.rotationQuaternion = new Quaternion();
    this.armL.rotationQuaternion = new Quaternion();
    for (const [arm, side] of [[this.armR, -1], [this.armL, 1]] as const) {
      const fy = -d.armLen - d.fist * 0.38;
      this.part(`bras${side}`, arm, (s) => {
        // Bras coudé, arqué vers l'extérieur : il contourne le corps au lieu de le couper.
        bras(s, d.armLen, d.armW, side, d.limb);
        gant(s, d.fist, fy, side, d.glove);
        // Bagues et bandages fondus dans le bras : pas de maillage en plus.
        if (d.fistDeco) {
          const deco = new Shape(DETAIL.k === 1);
          d.fistDeco(deco, side);
          s.greffer(deco, [0.02, fy, 0], d.fist / 0.46);
        }
      });
    }
    if (d.offhand) {
      const m = this.part('offhand', this.armL, d.offhand);
      m?.position.set(0.05, -d.armLen - d.fist * 0.4, 0);
      // Le soutien tend le bras (≈ 1,5 rad) : on redresse ce qu'il tient.
      if (m && d.role === 'soutien') m.rotation.z = -1.4;
    }

    for (const piece of d.rig ?? []) {
      const node = this.node(piece.id, this.body, ...piece.at);
      if (piece.quaternion) node.rotationQuaternion = new Quaternion();
      this.part(piece.id, node, piece.build);
      node.setEnabled(!piece.depuis);
      this.pieces.push({ node, piece });
    }

    this.legR = this.node('legR', this.root, 0, d.legLen, -d.hipSpread);
    this.legL = this.node('legL', this.root, 0, d.legLen, d.hipSpread);
    for (const leg of [this.legR, this.legL]) {
      this.part('jambe', leg, (s) => jambe(s, d.legLen, d.legW, d.limb, d.shoe));
    }
  }

  /** Pièce du corps : modelée une fois par ennemi, puis clonée (géométrie partagée). */
  private part(name: string, parent: TransformNode, build: (s: Shape) => void, apres?: (tpl: Mesh) => void): Mesh | null {
    let cache = parts.get(this.scene);
    if (!cache) parts.set(this.scene, (cache = new Map()));
    const bas = niveauBas();
    const key = `${this.def.id}:${name}${bas ? ':bas' : ''}`;
    let tpl = cache.get(key);
    if (!tpl) {
      DETAIL.k = bas ? 0.62 : 1;
      const s = new Shape(!bas);
      build(s);
      DETAIL.k = 1;
      if (s.empty) return null;
      tpl = preparer(s.mesh(`modele-${key}`, this.scene, shared.get(this.scene)!));
      tpl.isPickable = false;
      tpl.setEnabled(false);
      apres?.(tpl);
      cache.set(key, tpl);
    }
    const m = preparer(tpl.clone(`${parent.name}-m`, parent, true));
    m.material = this.mat;
    m.setEnabled(true);
    this.meshes.push(m);
    return m;
  }

  private node(name: string, parent: TransformNode, x: number, y: number, z: number): TransformNode {
    const n = new TransformNode(`${this.def.id}-${name}`, this.scene);
    n.parent = parent;
    n.position.set(x, y, z);
    return n;
  }

  get busy(): boolean {
    return this.anim !== null;
  }

  get attacking(): boolean {
    return this.anim === 'attack';
  }

  static attackDuration(def: EnemyDef): number {
    return ATTACK[def.role].dur;
  }

  attack(onHit: () => void): void {
    this.anim = 'attack';
    this.animT = 0;
    this.hitFired = false;
    this.onHit = onHit;
  }

  hurt(crit = false): void {
    // Critique : le blanc reste saturé plus longtemps.
    this.flash = crit ? 1.9 : 1;
    // Impulsion sur les ressorts : recul puis rebond élastique (les gros bougent moins).
    const mass = this.def.role === 'caid' ? 0.45 : this.def.role === 'costaud' ? 0.65 : 1;
    this.tiltV += (crit ? 10 : 6.5) * mass * this.amp;
    this.squashV += (crit ? 7 : 4.8) * mass;
    if (this.anim !== 'attack' || this.def.role !== 'caid') {
      this.anim = 'hit';
      this.animT = 0;
      this.onHit = null;
    }
  }

  /** Phases franchies par un caïd : ses pièces mobiles suivent. */
  setStage(n: number): void {
    while (this.stages.length < n) this.stages.push(this.t);
  }

  // --- Couvercle (carapace) : sans effet pour les ennemis sans `def.lid`. ---

  /** 0 ouvert, 1 fermé. */
  get lid(): number {
    return this.rig?.value ?? 0;
  }

  /** Ferme (1) ou rouvre (0) en `duration` secondes (0,7 à la fermeture, 1,4 au retour). */
  setLid(target: number, duration?: number): void {
    this.rig?.set(target, duration);
  }

  /** Coup sur la coquille fermée : secousse, étincelle, une fissure de plus. */
  lidHit(): void {
    this.rig?.hit();
  }

  /** Coquille brisée : elle saute, l'ennemi titube `stun` secondes. */
  lidBreak(stun?: number): void {
    this.rig?.rupture(stun);
  }

  /** Position du centre du corps (monde) pour les morceaux et le jus. */
  centerY(): number {
    return (this.def.legLen + 0.4) * (this.def.scale ?? 1);
  }

  update(dt: number): void {
    const d = this.def;
    this.t += dt;
    const t = this.t * this.tempo;
    const big = d.role === 'costaud' || d.role === 'caid';
    const stepF = (d.role === 'rapide' ? 14 : big ? 5.4 : 9) * this.tempo;
    this.walkW += (this.moving - this.walkW) * Math.min(1, dt * 9);
    const w = this.walkW;
    this.phase += dt * stepF;
    const ph = this.phase;
    const amp = this.amp;
    const step = Math.floor(ph / Math.PI);
    this.footfall = big && w > 0.3 && step !== this.steps;
    this.steps = step;

    // Attitude de base : poings levés, respiration, dandinement de petite frappe.
    let armR = 0.9 + Math.sin(t * 3) * 0.14 - Math.sin(ph) * 0.3 * w * amp;
    let armL = 0.7 + Math.sin(t * 3 + 1.4) * 0.14 + Math.sin(ph) * 0.3 * w * amp;
    let lean = 0.05 + this.lean0 + Math.sin(t * 1.3) * 0.03 + 0.12 * w;
    const hop = Math.abs(Math.sin(ph));
    let bodyY = d.legLen + hop * (big ? 0.09 : 0.075) * w * amp + Math.sin(t * 2.5) * 0.018;
    let roll = Math.sin(ph) * 0.16 * w * amp + Math.sin(t * 1.7) * 0.045 * (1 - w);
    let yaw = Math.sin(ph - 0.6) * 0.16 * w + Math.sin(t * 0.9) * 0.06 * (1 - w);
    // Écrasement (> 0) / étirement (< 0) : respiration et appuis.
    let sq = Math.sin(t * 2.5 - 0.6) * 0.022 * (1 - w) + (0.45 - hop) * 0.13 * w;
    const legSw = Math.sin(ph) * 0.62 * w * amp;
    let lungeX = 0;
    let tremble = 0;
    if (d.role === 'rapide') bodyY += Math.max(0, Math.sin(ph)) * 0.13 * w; // sautille
    if (d.role === 'soutien') armL = 1.5 + Math.sin(t * 2) * 0.06; // bouclier devant
    if (d.role === 'tireur') armR = 0.3 + Math.sin(t * 2) * 0.14;

    if (this.anim) {
      const a = this.anim === 'attack' ? ATTACK[d.role] : { dur: 0.28, hitAt: 2 };
      this.animT += dt / a.dur;
      const x = Math.min(1, this.animT);
      if (this.anim === 'attack') {
        const h = a.hitAt;
        const go = h * 0.76; // fin de l'armé, départ de la frappe
        // Anticipation lente, frappe sèche, dépassement puis récupération amortie.
        const wind = x < go ? smooth(0, go * 0.85, x) : 1 - smooth(go, h, x);
        const rec = smooth(h + 0.12, 1, x);
        const strike =
          x < go ? 0 : x < h ? ((x - go) / (h - go)) ** 2 : (1 + 0.3 * Math.sin(Math.PI * Math.min(1, (x - h) / 0.18))) * (1 - rec);
        const settle = -Math.sin(Math.PI * rec) * 0.16; // contre-mouvement du retour
        const s = strike + settle;
        sq += 0.14 * wind - 0.1 * strike * (1 - rec);
        if (big) tremble = Math.sin(this.t * 55) * 0.025 * wind * wind;
        switch (d.role) {
          case 'sbire':
            armR += -1.4 * wind + 1.15 * s;
            armL += 0.4 * wind - 0.5 * s;
            lean += -0.2 * wind + 0.4 * s;
            yaw += -0.35 * wind + 0.45 * s;
            lungeX = -0.1 * wind + 0.22 * s;
            break;
          case 'rapide':
            lean += -0.28 * wind + 0.65 * s;
            armR += -0.9 * wind + 0.9 * s;
            armL += -0.9 * wind + 0.6 * s;
            lungeX = -0.3 * wind + 0.7 * s;
            break;
          case 'tireur':
            armR += -2.9 * wind + 1.7 * s;
            lean += -0.28 * wind + 0.32 * s;
            yaw += -0.4 * wind + 0.4 * s;
            break;
          case 'soutien':
            armL += 0.2 * wind + 0.65 * s;
            armR += 1.0 * wind + 1.3 * s;
            bodyY += -0.06 * wind + 0.14 * s;
            break;
          case 'costaud':
          case 'caid':
            armR += 2.2 * wind - 0.3 * s;
            armL += 2.45 * wind - 0.2 * s;
            // Les caïds, énormes, se penchent moins : leur visage reste lisible.
            lean += (-0.34 * wind + 0.5 * s) * (d.role === 'caid' ? 0.55 : 1);
            bodyY += 0.16 * wind - 0.13 * s;
            lungeX = -0.12 * wind + 0.3 * s;
            break;
        }
        if (!this.hitFired && x >= a.hitAt) {
          this.hitFired = true;
          this.onHit?.();
        }
      }
      if (this.animT >= 1) {
        this.anim = null;
        this.onHit = null;
      }
    }

    // Ressorts d'encaissement, intégrés à petit pas pour rester stables.
    for (let left = dt; left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      this.tiltV += (-190 * this.tilt - 10 * this.tiltV) * h;
      this.tilt += this.tiltV * h;
      this.squashV += (-330 * this.squash - 13 * this.squashV) * h;
      this.squash += this.squashV * h;
    }

    const k = Math.min(1, dt * 30);
    const c = this.cur;
    c.armR += (armR - c.armR) * k;
    c.armL += (armL - c.armL) * k;
    c.lean += (lean - c.lean) * k;
    c.lunge += (lungeX - c.lunge) * k;

    const total = Math.max(-0.22, Math.min(0.3, sq + this.squash));
    this.body.position.set(c.lunge - this.tilt * 0.3 + tremble, bodyY - total * 0.12, 0);
    this.body.rotation.set(roll, yaw, -(c.lean - this.tilt));
    this.body.scaling.set(1 + 0.75 * total, 1 - total, 1 + 0.75 * total);
    this.poseArm(this.armR, 0, -1, c.armR - this.tilt * 1.8, roll * 0.5 + this.squash, dt);
    this.poseArm(this.armL, 1, 1, c.armL - this.tilt * 1.5, -roll * 0.5 + this.squash, dt);
    this.legR.rotation.z = legSw - this.tilt * 0.25;
    this.legL.rotation.z = -legSw - this.tilt * 0.25;
    // La jambe qui avance se lève.
    const lift = d.legLen * 0.22 * w;
    this.legR.position.y = d.legLen + Math.max(0, Math.cos(ph)) * lift;
    this.legL.position.y = d.legLen + Math.max(0, -Math.cos(ph)) * lift;

    if (this.rig) this.poseLid(dt, this.rig);
    if (this.pieces.length) this.animatePieces();

    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 7);
    this.setFlash(Math.min(1, this.flash));

    const p = this.root.position;
    this.shadow.place(p.x, p.z, p.y);
  }

  private animatePieces(): void {
    const etape = this.stages.length;
    const since = (n: number) => this.t - (this.stages[n - 1] ?? this.t);
    for (const { node, piece } of this.pieces) {
      const on = etape >= (piece.depuis ?? 0);
      if (node.isEnabled(false) !== on) node.setEnabled(on);
      if (on) piece.anim(node, this.t, etape, since);
    }
  }

  /** Applique la fermeture au squelette : corps posé, bras rentrés, jambes repliées. */
  private poseLid(dt: number, rig: LidRig): void {
    const d = this.def;
    const p = rig.update(dt);
    const libre = 1 - p.still;
    const b = this.body;
    b.position.x = b.position.x * libre + p.dx;
    b.position.y += (d.lid!.rest - b.position.y) * p.sink;
    b.rotation.set(b.rotation.x * libre + p.roll, b.rotation.y * libre + p.yaw, b.rotation.z * libre - p.lean);
    b.scaling.set(1 + (b.scaling.x - 1) * libre, 1 + (b.scaling.y - 1) * libre, 1 + (b.scaling.z - 1) * libre);
    for (const arm of [this.armR, this.armL]) {
      arm.setEnabled(p.arms < 0.97);
      arm.scaling.setAll(Math.max(0.01, 1 - p.arms));
    }
    // Les jambes se replient sous la coquille : on ne voit plus que les pieds.
    const k = 1 + (Math.min(1, (d.lid!.rest + 0.08) / d.legLen) * 0.6 - 1) * p.sink;
    for (const leg of [this.legR, this.legL]) {
      leg.scaling.y = k;
      leg.position.y = leg.position.y * (1 - p.sink) + d.legLen * k * p.sink;
      leg.rotation.z *= libre;
    }
  }

  /**
   * Oriente un bras : balancement `swing` (avant/arrière), puis écartement calculé
   * pour que le coude et le gant restent hors du corps, quelle que soit la pose.
   */
  private poseArm(arm: TransformNode, i: 0 | 1, side: 1 | -1, swing: number, extra: number, dt: number): void {
    const d = this.def;
    const hand = d.armLen + d.fist * 0.38;
    let want = 0.24 + Math.max(-0.1, extra);
    while (want < 1.4 && (this.blocked(arm, side, swing, want, hand, d.fist * 0.5) || this.blocked(arm, side, swing, want, d.armLen * 0.55, d.armW * 0.5))) want += 0.1;
    // S'écarte vite (pour ne pas traverser), se referme en douceur.
    const prev = this.splay[i];
    const s = (this.splay[i] = prev + (want - prev) * Math.min(1, dt * (want > prev ? 30 : 7)));
    Quaternion.RotationYawPitchRollToRef(0, 0, swing, qSwing);
    Quaternion.RotationYawPitchRollToRef(0, -side * s, 0, qSplay);
    qSwing.multiplyToRef(qSplay, arm.rotationQuaternion!);
  }

  /** Le point du bras à la distance `len` de l'épaule est-il dans le corps (marge `r`) ? */
  private blocked(arm: TransformNode, side: 1 | -1, swing: number, splay: number, len: number, r: number): boolean {
    const h = this.def.hull;
    if (!h) return false;
    const x = arm.position.x + len * Math.cos(splay) * Math.sin(swing);
    const y = arm.position.y - len * Math.cos(splay) * Math.cos(swing);
    const z = arm.position.z + side * len * Math.sin(splay);
    if (y < h.y0 - r * 0.5 || y > h.y1 + r) return false;
    // Retour dans le repère du corps avant son pivot.
    const c = Math.cos(h.turn);
    const sn = Math.sin(h.turn);
    const u = Math.abs(x * c - z * sn) / (h.rx(y) + r);
    const v = Math.abs(x * sn + z * c) / (h.rz(y) + r);
    return h.box ? Math.max(u, v) < 1 : u * u + v * v < 1;
  }

  private setFlash(f: number): void {
    const want = f > 0 ? (this.flashMat ??= materiauEnnemi(this.scene, 'flash')) : shared.get(this.scene)!;
    if (want !== this.mat) {
      this.mat = want;
      for (const m of this.meshes) m.material = want;
    }
    if (f > 0) want.emissiveColor.set(f, f, f);
  }

  dispose(): void {
    this.shadow.dispose();
    this.root.dispose(false, false);
    for (const m of this.meshes) m.dispose();
    this.flashMat?.dispose();
  }
}

function smooth(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a || 1)));
  return t * t * (3 - 2 * t);
}

