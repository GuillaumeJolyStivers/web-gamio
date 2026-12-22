// Rendu et animation d'un ennemi : squelette générique de « voyou ingrédient »
// (corps + petits bras à gros poings + jambes courtes en baskets), animé en code
// selon son rôle. Le modèle regarde vers +X ; la racine est tournée vers Gaspard.

import type { Scene } from '@babylonjs/core/scene';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Quaternion } from '@babylonjs/core/Maths/math.vector';
import { Shape, vertexColorMaterial, type V3 } from './lowpoly';
import { Shadow } from './shadow';
import type { EnemyDef } from '../content/types';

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

/** Segment de membre : cylindre tendu entre deux points. */
function limbSegment(s: Shape, a: V3, b: V3, width: number, color: string): void {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  // Rotation du cylindre (axe Y) : autour de X puis de Z.
  const rx = Math.atan2(-dz, -dy);
  const rz = Math.asin(Math.max(-1, Math.min(1, dx / len)));
  s.cyl(len, width, width * 0.9, 8, { color, pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], rot: [rx, 0, rz] });
}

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
    if (!base) shared.set(scene, (base = vertexColorMaterial(scene, 'ennemi')));
    this.mat = base;
    const d = def;
    this.root = new TransformNode(d.id, scene);
    this.root.scaling.setAll(d.scale ?? 1);
    // Les gros gabarits pivotent davantage vers la caméra pour montrer leur visage.
    this.root.rotation.y = ENEMY_YAW - (def.role === 'caid' ? 0.45 : def.role === 'costaud' ? 0.2 : 0);
    this.body = this.node('body', this.root, 0, d.legLen, 0);
    this.shadow = new Shadow(scene, Math.max(0.7, d.radius * 2.5) * (d.scale ?? 1));

    this.part('body', this.body, d.body);

    const [sx, sy, sz] = d.shoulder;
    this.armR = this.node('armR', this.body, sx, sy, sz);
    this.armL = this.node('armL', this.body, ...(d.shoulderL ?? [sx, sy, -sz]));
    this.armR.rotationQuaternion = new Quaternion();
    this.armL.rotationQuaternion = new Quaternion();
    for (const [arm, side] of [[this.armR, -1], [this.armL, 1]] as const) {
      // Gants blancs de cartoon : manchette, poing rond et pouce, lisibles de loin.
      const fy = -d.armLen - d.fist * 0.38;
      this.part(`bras${side}`, arm, (s) => {
        // Bras coudé, arqué vers l'extérieur : il contourne le corps au lieu de le couper.
        const bow = side * d.armW * 0.8;
        s.ball(d.armW * 1.7, { color: d.limb, pos: [0, 0, 0] }); // épaule
        limbSegment(s, [0, 0, 0], [-d.armW * 0.25, -d.armLen * 0.48, bow], d.armW, d.limb);
        s.ball(d.armW * 1.06, { color: d.limb, pos: [-d.armW * 0.25, -d.armLen * 0.48, bow] }); // coude
        limbSegment(s, [-d.armW * 0.25, -d.armLen * 0.48, bow], [0, -d.armLen, 0], d.armW * 0.92, d.limb);
        s.cyl(d.fist * 0.3, d.fist * 0.72, d.fist * 0.9, 8, { color: '#d9d3c6', pos: [0, -d.armLen + d.fist * 0.04, 0], shade: 0 });
        s.rbox(d.fist * 1.04, d.fist * 0.92, d.fist * 1.04, d.fist * 0.4, { color: '#e9e4da', top: '#fffdf6', pos: [0.02, fy, 0], shade: 0.15 });
        s.rbox(d.fist * 0.4, d.fist * 0.52, d.fist * 0.36, d.fist * 0.18, { color: '#ece7dd', top: '#fffdf6', pos: [d.fist * 0.42, fy + d.fist * 0.1, side * d.fist * 0.36], rot: [0, 0, 0.35], shade: 0.1 });
      });
      if (d.fistDeco) {
        const m = this.part(`deco${side}`, arm, (s) => d.fistDeco!(s, side));
        if (m) {
          m.position.set(0.02, fy, 0);
          m.scaling.setAll(d.fist / 0.46);
        }
      }
    }
    if (d.offhand) {
      const m = this.part('offhand', this.armL, d.offhand);
      m?.position.set(0.05, -d.armLen - d.fist * 0.4, 0);
    }

    this.legR = this.node('legR', this.root, 0, d.legLen, -d.hipSpread);
    this.legL = this.node('legL', this.root, 0, d.legLen, d.hipSpread);
    for (const leg of [this.legR, this.legL]) {
      this.part('jambe', leg, (s) => {
        s.cyl(d.legLen, d.legW, d.legW * 0.85, 8, { color: d.limb, pos: [0, -d.legLen / 2, 0] });
        // Basket ronde à semelle blanche.
        const sw = d.legW * 2.6;
        s.rbox(sw * 1.4, sw * 0.6, sw, sw * 0.28, { color: d.shoe, pos: [sw * 0.25, -d.legLen + sw * 0.3, 0], shade: 0.1 });
        s.rbox(sw * 1.46, sw * 0.18, sw * 1.06, sw * 0.08, { color: '#f1efe8', pos: [sw * 0.25, -d.legLen + sw * 0.09, 0], shade: 0 });
      });
    }
  }

  /** Pièce du corps : modelée une fois par ennemi, puis clonée (géométrie partagée). */
  private part(name: string, parent: TransformNode, build: (s: Shape) => void): Mesh | null {
    let cache = parts.get(this.scene);
    if (!cache) parts.set(this.scene, (cache = new Map()));
    const key = `${this.def.id}:${name}`;
    let tpl = cache.get(key);
    if (!tpl) {
      const s = new Shape();
      build(s);
      if (s.empty) return null;
      tpl = s.mesh(`modele-${key}`, this.scene, this.mat);
      tpl.isPickable = false;
      tpl.setEnabled(false);
      cache.set(key, tpl);
    }
    const m = tpl.clone(`${parent.name}-m`, parent, true);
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

    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 7);
    this.setFlash(Math.min(1, this.flash));

    const p = this.root.position;
    this.shadow.place(p.x, p.z, p.y);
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
    const want = f > 0 ? (this.flashMat ??= vertexColorMaterial(this.scene, 'flash')) : shared.get(this.scene)!;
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

