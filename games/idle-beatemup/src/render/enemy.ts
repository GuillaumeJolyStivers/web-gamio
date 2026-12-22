// Rendu et animation d'un ennemi : squelette générique de « voyou ingrédient »
// (corps + petits bras à gros poings + jambes courtes en baskets), animé en code
// selon son rôle. Le modèle regarde vers +X ; la racine est tournée vers Gaspard.

import type { Scene } from '@babylonjs/core/scene';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Shape, vertexColorMaterial } from './lowpoly';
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

/** Pivot de 3/4 vers la caméra (ennemis tournés vers -X). */
export const ENEMY_YAW = Math.PI - 0.4;

export class EnemyView {
  readonly root: TransformNode;
  readonly mat: StandardMaterial;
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
  private hitSquash = 0;
  /** Vrai à l'image où un gros gabarit repose un pied. */
  footfall = false;
  private steps = 0;
  /** Vitesse de marche normalisée (0..1). */
  moving = 0;
  /** Recul visuel (avancée de la charge du rapide). */
  private lunge = 0;

  constructor(
    private scene: Scene,
    readonly def: EnemyDef,
  ) {
    this.mat = vertexColorMaterial(scene, `mat-${def.id}`);
    const d = def;
    this.root = new TransformNode(d.id, scene);
    this.root.scaling.setAll(d.scale ?? 1);
    // Les gros gabarits pivotent davantage vers la caméra pour montrer leur visage.
    this.root.rotation.y = ENEMY_YAW - (def.role === 'caid' ? 0.45 : def.role === 'costaud' ? 0.2 : 0);
    this.body = this.node('body', this.root, 0, d.legLen, 0);

    const body = new Shape();
    d.body(body);
    this.attach(body, this.body);

    const [sx, sy, sz] = d.shoulder;
    this.armR = this.node('armR', this.body, sx, sy, sz);
    this.armL = this.node('armL', this.body, sx, sy, -sz);
    for (const [arm, side] of [[this.armR, -1], [this.armL, 1]] as const) {
      const s = new Shape();
      s.cyl(d.armLen, d.armW, d.armW * 0.9, 5, { color: d.limb, pos: [0, -d.armLen / 2, 0] });
      // Gants blancs pour les poings : lisibles de loin.
      s.box(d.fist * 1.04, d.fist * 0.92, d.fist * 1.04, { color: '#e9e4da', top: '#fffdf6', pos: [0.02, -d.armLen - d.fist * 0.38, 0], shade: 0.15 });
      if (d.fistDeco) {
        const deco = new Shape();
        d.fistDeco(deco, side);
        if (!deco.empty) {
          const m = deco.mesh(`${d.id}-deco`, this.scene, this.mat);
          m.parent = arm;
          m.position.set(0.02, -d.armLen - d.fist * 0.38, 0);
          m.scaling.setAll(d.fist / 0.46);
          this.meshes.push(m);
        }
      }
      this.attach(s, arm);
    }
    if (d.offhand) {
      const oh = new Shape();
      d.offhand(oh);
      const m = oh.mesh(`${d.id}-offhand`, scene, this.mat);
      m.parent = this.armL;
      m.position.set(0.05, -d.armLen - d.fist * 0.4, 0);
      this.meshes.push(m);
    }

    this.legR = this.node('legR', this.root, 0, d.legLen, -d.hipSpread);
    this.legL = this.node('legL', this.root, 0, d.legLen, d.hipSpread);
    for (const leg of [this.legR, this.legL]) {
      const s = new Shape();
      s.cyl(d.legLen, d.legW, d.legW * 0.85, 5, { color: d.limb, pos: [0, -d.legLen / 2, 0] });
      const sw = d.legW * 2.6;
      s.box(sw * 1.4, sw * 0.55, sw, { color: d.shoe, pos: [sw * 0.25, -d.legLen + sw * 0.27, 0], shade: 0.1 });
      s.box(sw * 1.42, sw * 0.15, sw * 1.02, { color: '#f1efe8', pos: [sw * 0.25, -d.legLen + sw * 0.07, 0], shade: 0 });
      this.attach(s, leg);
    }
  }

  private node(name: string, parent: TransformNode, x: number, y: number, z: number): TransformNode {
    const n = new TransformNode(`${this.def.id}-${name}`, this.scene);
    n.parent = parent;
    n.position.set(x, y, z);
    return n;
  }

  private attach(shape: Shape, parent: TransformNode): void {
    const m = shape.mesh(`${parent.name}-m`, this.scene, this.mat);
    m.parent = parent;
    this.meshes.push(m);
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
    this.hitSquash = crit ? 1.25 : 1;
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
    this.t += dt;
    const d = this.def;
    const t = this.t;
    const big = d.role === 'costaud' || d.role === 'caid';
    const stepF = d.role === 'rapide' ? 14 : big ? 5 : 9;
    const ph = t * stepF;
    const w = this.moving;
    const step = Math.floor(ph / Math.PI);
    this.footfall = big && w > 0.3 && step !== this.steps;
    this.steps = step;

    // Attitude de base : poings levés, dandinement de petite frappe.
    let armR = 0.9 + Math.sin(t * 3) * 0.08;
    let armL = 0.7 + Math.sin(t * 3 + 1) * 0.08;
    let lean = 0.05;
    let bodyY = d.legLen + Math.abs(Math.sin(ph)) * 0.05 * w + Math.sin(t * 2.5) * 0.015;
    let roll = Math.sin(ph) * 0.12 * w + Math.sin(t * 1.7) * 0.03;
    let legSw = Math.sin(ph) * 0.6 * w;
    let lungeX = 0;
    if (d.role === 'rapide') bodyY += Math.max(0, Math.sin(ph)) * 0.12 * w; // sautille
    if (d.role === 'soutien') armL = 1.5; // bouclier devant
    if (d.role === 'tireur') armR = 0.3 + Math.sin(t * 2) * 0.1;

    if (this.anim) {
      const a = this.anim === 'attack' ? ATTACK[d.role] : { dur: 0.28, hitAt: 2 };
      this.animT += dt / a.dur;
      const x = Math.min(1, this.animT);
      if (this.anim === 'hit') {
        const k = Math.sin(x * Math.PI);
        lean -= 0.45 * k;
        armR -= 0.8 * k;
        armL -= 0.8 * k;
      } else {
        const wind = smooth(0, a.hitAt * 0.8, x) * (1 - smooth(a.hitAt * 0.8, a.hitAt, x));
        const strike = smooth(a.hitAt * 0.8, a.hitAt, x) * (1 - smooth(a.hitAt + 0.15, 1, x));
        switch (d.role) {
          case 'sbire':
            armR = armR - 1.2 * wind + 1.0 * strike;
            lean += -0.15 * wind + 0.35 * strike;
            break;
          case 'rapide':
            lean += -0.2 * wind + 0.6 * strike;
            lungeX = -0.25 * wind + 0.7 * strike;
            break;
          case 'tireur':
            armR = 0.3 - 2.6 * wind + 1.9 * strike;
            lean += -0.2 * wind + 0.25 * strike;
            break;
          case 'soutien':
            armL = 1.5 + 0.6 * strike;
            armR = 0.9 + 2.0 * (wind + strike) * 0.6;
            bodyY += 0.12 * strike;
            break;
          case 'costaud':
          case 'caid':
            armR = 0.9 + 2.1 * wind - 0.2 * strike;
            armL = 0.7 + 2.3 * wind - 0.1 * strike;
            lean += -0.3 * wind + 0.45 * strike;
            bodyY += 0.15 * wind - 0.1 * strike;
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

    this.lunge += (lungeX - this.lunge) * Math.min(1, dt * 20);
    this.hitSquash = Math.max(0, this.hitSquash - dt * 5);
    const sq = this.hitSquash;
    this.body.position.set(this.lunge, bodyY, 0);
    this.body.rotation.set(roll, 0, -lean);
    this.body.scaling.set(1 + 0.18 * sq, 1 - 0.2 * sq, 1 + 0.18 * sq);
    this.armR.rotation.z = armR;
    this.armL.rotation.z = armL;
    this.armR.rotation.x = -0.25;
    this.armL.rotation.x = 0.25;
    this.legR.rotation.z = legSw;
    this.legL.rotation.z = -legSw;

    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 7);
    const f = Math.min(1, this.flash);
    this.mat.emissiveColor = new Color3(f, f, f);
  }

  dispose(): void {
    this.root.dispose(false, false);
    for (const m of this.meshes) m.dispose();
    this.mat.dispose();
  }
}

function smooth(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a || 1)));
  return t * t * (3 - 2 * t);
}

