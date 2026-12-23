// L'école du lélé à l'écran : le bois lélé (il remplace le couteau le temps d'un coup),
// les effets de chaque coup et les quelques accessoires (pâte, coco, grand faitout).
//
// Appels de dessin : un pour le lélé (à la place de la lame, masquée), un pour tous les
// traits, gouttes et flammes, et au plus deux pour les accessoires visibles.
//
//   const lele = new LeleFx(scene, hero.root);
//   lele.start(id, durée, action);        // avec hero.play
//   lele.impact(i, cibles);               // à chaque impact ; renvoie un mot à afficher
//   lele.update(dt, hero.currentAction);  // après hero.update
//   lele.clear();                         // changement de stage, KO

import type { Scene } from '@babylonjs/core/scene';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Shape, vertexColorMaterial } from './lowpoly';
import type { LeleMove } from '../game/moves-lele';

export interface LeleTarget {
  x: number;
  /** Centre du corps. */
  y: number;
  z: number;
  radius: number;
}

type Rgba = [number, number, number, number];
type V = Vector3;

const WHITE: Rgba = [1, 0.98, 0.93, 0.98];
const CREAM: Rgba = [1, 0.9, 0.66, 0.9];
const GOLD: Rgba = [1, 0.72, 0.16, 0.95];
const OIL: Rgba = [0.9, 0.55, 0.05, 0.85];
const HOT: Rgba = [1, 0.95, 0.55, 1];
const FIRE: Rgba = [1, 0.45, 0.05, 0.92];
const RED: Rgba = [0.82, 0.14, 0.07, 0.95];
const GREEN: Rgba = [0.34, 0.66, 0.18, 0.95];
const SEA: Rgba = [0.18, 0.72, 0.72, 0.9];
const DEEP: Rgba = [0.08, 0.38, 0.55, 0.85];
const FLOUR: Rgba = [0.95, 0.9, 0.8, 0.8];
const DARK: Rgba = [0.14, 0.09, 0.06, 0.9];
const SMOKE: Rgba = [0.5, 0.45, 0.42, 0.55];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3;
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const fade = (c: Rgba, a: number): Rgba => [c[0], c[1], c[2], c[3] * clamp01(a)];
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const v3 = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Étoiles du lélé, au-dessus de la poignée (repère du maillage). */
const TETE = 1.04;
const MAX_QUADS = 640;
const MAX_QUADS_LOW = 260;

// --- Lot de quadrilatères lumineux ---------------------------------------------------

class Batch {
  private mesh: Mesh;
  private positions: Float32Array;
  private colors: Float32Array;
  private n = 0;
  private drawn = 0;

  constructor(scene: Scene, mat: StandardMaterial, private cap: number) {
    this.positions = new Float32Array(cap * 12);
    this.colors = new Float32Array(cap * 16);
    const indices: number[] = [];
    for (let q = 0; q < cap; q++) indices.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3);
    const vd = new VertexData();
    vd.positions = this.positions;
    vd.colors = this.colors;
    vd.indices = indices;
    this.mesh = new Mesh('lele-traits', scene);
    vd.applyToMesh(this.mesh, true);
    this.mesh.material = mat;
    this.mesh.hasVertexAlpha = true;
    this.mesh.alwaysSelectAsActiveMesh = true;
    this.mesh.isPickable = false;
    this.mesh.setEnabled(false);
  }

  begin(): void {
    this.n = 0;
  }

  quad(a: V, b: V, c: V, d: V, color: Rgba): void {
    if (this.n >= this.cap) return;
    const p = this.n * 12;
    const k = this.n * 16;
    const pts = [a, b, c, d];
    for (let i = 0; i < 4; i++) {
      this.positions[p + i * 3] = pts[i].x;
      this.positions[p + i * 3 + 1] = pts[i].y;
      this.positions[p + i * 3 + 2] = pts[i].z;
      this.colors.set(color, k + i * 4);
    }
    this.n++;
  }

  /** Trait effilé aux deux bouts, dans le plan de l'écran. */
  line(a: V, b: V, width: number, color: Rgba): void {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const side = v3((-dy / len) * width * 0.5, (dx / len) * width * 0.5, 0);
    const mid = Vector3.Lerp(a, b, 0.5);
    this.quad(a, mid.add(side), b, mid.subtract(side), color);
  }

  /** Losange face à la caméra : goutte, grain, étincelle. */
  dot(p: V, r: number, color: Rgba, tall = 1): void {
    this.quad(v3(p.x, p.y + r * tall, p.z), v3(p.x + r, p.y, p.z), v3(p.x, p.y - r * tall, p.z), v3(p.x - r, p.y, p.z), color);
  }

  /** Anneau à plat (sol, surface d'un bouillon), ou arc de `from` à `to`. */
  ring(c: V, r: number, width: number, color: Rgba, from = 0, to = Math.PI * 2, n = 22, squash = 0.72): void {
    let prev: [V, V] | null = null;
    for (let i = 0; i <= n; i++) {
      const a = from + ((to - from) * i) / n;
      const co = Math.cos(a);
      const si = Math.sin(a) * squash;
      const cur: [V, V] = [v3(c.x + co * (r - width), c.y, c.z + si * (r - width)), v3(c.x + co * r, c.y, c.z + si * r)];
      if (prev) this.quad(prev[0], prev[1], cur[1], cur[0], color);
      prev = cur;
    }
  }

  end(): void {
    const on = this.n > 0;
    this.mesh.setEnabled(on);
    if (!on && !this.drawn) return;
    if (this.drawn > this.n) this.positions.fill(0, this.n * 12, this.drawn * 12);
    this.drawn = this.n;
    this.mesh.updateVerticesData(VertexBuffer.PositionKind, this.positions);
    this.mesh.updateVerticesData(VertexBuffer.ColorKind, this.colors);
  }

  dispose(): void {
    this.mesh.dispose();
  }
}

interface Drop {
  p: V;
  v: V;
  g: number;
  life: number;
  t: number;
  size: number;
  color: Rgba;
  tall: number;
}

/** Un effet qui se dessine tant qu'il vit ; `k` va de 0 à 1. */
interface Shot {
  t: number;
  life: number;
  delay: number;
  draw: (k: number, x: number) => void;
}

export class LeleFx {
  private batch: Batch;
  private readonly glow: StandardMaterial;
  private readonly solid: StandardMaterial;
  private stick: Mesh | null = null;
  private knife: AbstractMesh | null = null;
  private body: TransformNode | null = null;
  private move: LeleMove | null = null;
  private action = '';
  private time = 0;
  private dur = 1;
  private clock = 0;
  private shown = 0;
  private spin = 0;
  private spinSpeed = 0;
  private drops: Drop[] = [];
  private shots: Shot[] = [];
  private trail: { a: V; b: V; born: number }[] = [];
  private acc = 0;
  private dough: Mesh | null = null;
  private coco: [Mesh, Mesh] | null = null;
  private cocoAt = v3(0, 0, 0);
  private cocoT = -1;
  private cracks = 0;
  private cocoSplit = -1;
  private pot: Mesh | null = null;
  private potT = -1;
  private potDur = 1;
  private potAt = v3(0, 0, 0);
  private rolled = v3(0, 0, 0);
  private rolling = false;
  private low = false;

  constructor(private scene: Scene, private hero: TransformNode) {
    const glow = new StandardMaterial('lele-lueur', scene);
    glow.disableLighting = true;
    glow.emissiveColor = Color3.White();
    glow.backFaceCulling = false;
    glow.disableDepthWrite = true;
    glow.fogEnabled = false;
    this.glow = glow;
    this.solid = vertexColorMaterial(scene, 'lele-bois');
    this.batch = new Batch(scene, glow, MAX_QUADS);
  }

  setLowDetail(low: boolean): void {
    if (low === this.low) return;
    this.low = low;
    this.batch.dispose();
    this.batch = new Batch(this.scene, this.glow, low ? MAX_QUADS_LOW : MAX_QUADS);
  }

  // --- Modèles -------------------------------------------------------------------

  /** Le bois lélé : une tige de la taille d'un bâton de marche, cinq branches en étoile. */
  private buildStick(): Mesh {
    const s = new Shape();
    const bois = '#c8915a';
    const clair = '#e8c08a';
    const fonce = '#8a5a30';
    // Manche, un peu noueux.
    s.cyl(0.72, 0.115, 0.125, 8, { color: fonce, top: bois, pos: [0, -0.13, 0], smooth: true });
    s.cyl(0.74, 0.1, 0.115, 8, { color: bois, top: clair, pos: [0, 0.6, 0], smooth: true });
    for (const [y, d] of [[-0.48, 0.16], [0.3, 0.145], [0.66, 0.135]] as const) s.cyl(0.055, d, d, 8, { color: fonce, pos: [0, y, 0] });
    // Poignée ficelée de toile.
    for (let i = 0; i < 4; i++) s.cyl(0.045, 0.15, 0.15, 8, { color: i % 2 ? '#e6d8b8' : '#d8432f', pos: [0, -0.02 - i * 0.05, 0] });
    // Couronne : un nœud, puis cinq grosses branches coudées qui remontent aux pointes.
    s.ball(0.24, { scale: [1, 0.85, 1], color: fonce, top: bois, pos: [0, TETE - 0.05, 0] });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      const co = Math.cos(a);
      const si = Math.sin(a);
      s.cyl(0.4, 0.085, 0.12, 6, { color: bois, pos: [co * 0.19, TETE - 0.01, -si * 0.19], rot: [0, a, -1.42], smooth: true });
      s.cyl(0.2, 0.06, 0.095, 6, { color: clair, pos: [co * 0.385, TETE + 0.09, -si * 0.385], rot: [0, a, -0.45], smooth: true });
      s.ball(0.095, { color: '#fff0c8', pos: [co * 0.43, TETE + 0.18, -si * 0.43] });
    }
    s.cyl(0.16, 0.03, 0.1, 6, { color: clair, pos: [0, TETE + 0.1, 0] });
    const m = s.mesh('lele-bois', this.scene, this.solid);
    m.isPickable = false;
    m.alwaysSelectAsActiveMesh = true;
    m.setEnabled(false);
    return m;
  }

  /** Affiche le lélé à la place de la lame (ou rend la lame). */
  private show(on: boolean): void {
    if (!this.knife || this.knife.isDisposed()) {
      this.knife = this.hero.getChildMeshes(false).find((m) => m.name === 'knifeMesh') ?? null;
    }
    if (!this.knife) return;
    if (on) {
      this.stick ??= this.buildStick();
      this.stick.parent = this.knife.parent;
      this.stick.position.copyFrom(this.knife.position);
      this.stick.setEnabled(true);
      this.knife.setEnabled(false);
    } else {
      this.stick?.setEnabled(false);
      this.knife.setEnabled(true);
    }
  }

  private world(local: V): V | null {
    const m = this.stick;
    if (!m || !m.isEnabled()) return null;
    const chain: TransformNode[] = [];
    for (let n: TransformNode | null = m; n; n = n.parent as TransformNode | null) chain.push(n);
    for (let i = chain.length - 1; i >= 0; i--) chain[i].computeWorldMatrix(true);
    return Vector3.TransformCoordinates(local, m.getWorldMatrix());
  }

  private head(): V | null {
    return this.world(v3(0, TETE, 0));
  }

  // --- Le coup ---------------------------------------------------------------------

  start(move: LeleMove, duration: number, action: string): void {
    const was = this.shown > 0;
    this.endProps();
    this.move = move;
    this.action = action;
    this.time = 0;
    this.dur = Math.max(0.1, duration);
    this.shown = this.dur + 0.5;
    this.trail.length = 0;
    this.spinSpeed = 0;
    this.show(true);
    // Il apparaît : une couronne d'étincelles et un nuage de farine.
    if (!was) {
      const h = this.hero.position;
      const at = v3(h.x + 0.35, 1.2, h.z - 0.5);
      this.shot(0.28, (k) => {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const r = 0.15 + easeOut(k) * 0.6;
          this.batch.line(at.add(v3(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 0)), at.add(v3(Math.cos(a) * r, Math.sin(a) * r, 0)), 0.06, fade(GOLD, 1 - k));
        }
      });
      this.puff(v3(h.x + 0.3, 0.9, h.z - 0.45), 8, FLOUR, 1.1);
    }
    const h = this.hero.position;
    if (move === 'lacherCuillere') this.dough = this.buildDough();
    if (move === 'ouvrirCoco') {
      this.cracks = 0;
      this.cocoSplit = -1;
      this.cocoT = 0;
      this.cocoAt.set(h.x + 1.35, 1.25, h.z - 0.25);
      this.coco ??= [this.buildCoco(-1), this.buildCoco(1)];
      for (const c of this.coco) c.setEnabled(true);
    }
    if (move === 'grandeMarmite') {
      this.pot ??= this.buildPot();
      this.potT = 0;
      this.potDur = this.dur;
      this.potAt.set(h.x + 1.55, 0, h.z + 0.05);
      this.pot.setEnabled(true);
      this.pot.position.set(this.potAt.x, -1, this.potAt.z);
    }
  }

  /** Impact `i`. Renvoie l'onomatopée à afficher, s'il y en a une. */
  impact(i: number, targets: readonly LeleTarget[]): { text: string; color: string; at: V } | null {
    const move = this.move;
    if (!move) return null;
    const h = this.hero.position;
    const front = targets[0];
    const say = (text: string, color: string, dy = 0.9) => ({
      text, color, at: front ? v3(front.x, front.y + dy, front.z - 0.4) : v3(h.x + 1.5, 2, h.z - 0.4),
    });
    switch (move) {
      case 'tourLele':
        for (const t of targets) {
          // Chaque anneau monte plus haut et plus large : « ça monte ».
          const y = Math.max(0.15, t.y - 0.55 + i * 0.3);
          const col = i < 2 ? WHITE : i < 4 ? CREAM : GOLD;
          this.shot(0.42, (k) => {
            const c = v3(t.x, y + k * 0.12, t.z);
            this.batch.ring(c, t.radius * (0.7 + i * 0.22) + easeOut(k) * 0.35, 0.11 - k * 0.07, fade(col, 1 - k));
          });
          this.puff(v3(t.x - t.radius * 0.6, y, t.z - t.radius), 3 + i, col, 0.9 + i * 0.25);
        }
        return i === 4 && front ? say('Ça monte !', '#ffd34d', 1.25) : null;
      case 'chiquetaille':
        for (const t of targets) {
          const sgn = i % 2 ? -1 : 1;
          const c = v3(t.x, t.y + (i - 1.5) * 0.12, t.z - t.radius - 0.15);
          this.shot(0.3, (k) => {
            const grow = easeOut(k / 0.25);
            for (let n = -1; n <= 1; n++) {
              const a = c.add(v3(-sgn * 0.42 + n * 0.17, 0.42, 0));
              const b = c.add(v3(sgn * 0.42 + n * 0.17, -0.42, 0));
              this.batch.line(a, Vector3.Lerp(a, b, grow), 0.1 * (1 - k), fade(RED, 1 - k * 0.6));
              this.batch.line(a, Vector3.Lerp(a, b, grow), 0.045 * (1 - k), WHITE);
            }
          });
          // Des filaments de morue qui volent.
          for (let n = 0; n < (this.low ? 3 : 7); n++) this.drop(c, v3(rnd(-2.4, 2.4), rnd(0.8, 3.2), rnd(-1, 0.3)), 9, rnd(0.35, 0.7), 0.04, n % 3 ? WHITE : CREAM, 2.6);
        }
        return null;
      case 'lacherCuillere': {
        this.dough?.setEnabled(false);
        const at = front ? v3(front.x, 0.05, front.z - 0.1) : v3(h.x + 1.5, 0.05, h.z);
        this.fountain(at, GOLD, OIL, 1.5, 34);
        for (const t of targets) {
          // La friture crépite encore un moment autour de chaque cible.
          this.shot(1.1, (k, x) => {
            for (let n = 0; n < (this.low ? 4 : 10); n++) {
              const a = n * 2.4 + Math.floor(x * 9) * 1.7;
              const r = t.radius * (0.7 + 0.5 * ((n * 0.37) % 1));
              const up = (x * 2.6 + n * 0.31) % 1;
              this.batch.dot(v3(t.x + Math.cos(a) * r, 0.08 + up * 0.55, t.z + Math.sin(a) * r * 0.7 - 0.2), 0.075 * (1 - up) * (1 - k) + 0.012, fade(n % 3 ? GOLD : HOT, 1 - k));
            }
            this.batch.ring(v3(t.x, 0.03, t.z), t.radius + 0.35, 0.14 * (1 - k), fade(OIL, 1 - k));
          });
        }
        return say('Tssss !', '#ffb21e', 0.8);
      }
      case 'blaff': {
        const at = front ? v3(front.x, 0.05, front.z - 0.1) : v3(h.x + 1.6, 0.05, h.z);
        // Une colonne de bouillon, sa couronne, et les ronds au sol.
        this.shot(0.6, (k) => {
          const up = easeOut(k / 0.35) * (1 - smooth((k - 0.45) / 0.55));
          for (let n = -3; n <= 3; n++) {
            const x = at.x + n * 0.15;
            const top = (2.9 - Math.abs(n) * 0.55) * up;
            this.batch.line(v3(x, 0, at.z - 0.3), v3(x + n * 0.1 * up, top, at.z - 0.3), 0.3 * (1 - k * 0.6), fade(Math.abs(n) % 2 ? SEA : DEEP, 1 - k * 0.5));
            this.batch.dot(v3(x + n * 0.12 * up, top + 0.08, at.z - 0.35), 0.12 * (1 - k), WHITE, 1.4);
          }
          for (let r = 0; r < 3; r++) {
            const kk = clamp01(k * 1.4 - r * 0.18);
            if (kk > 0) this.batch.ring(v3(at.x, 0.03 + r * 0.004, at.z), 0.3 + easeOut(kk) * (1.5 - r * 0.25), 0.16 * (1 - kk), fade(r ? SEA : WHITE, 1 - kk));
          }
        });
        this.fountain(at, SEA, WHITE, 1.2, 26);
        return say('BLAFF !', '#7fe8e8', 1.5);
      }
      case 'roussir': {
        const z = front ? (front.z + h.z) / 2 : h.z;
        // La ligne de chaleur file devant lui, puis brûle encore.
        this.shot(1.5, (k, x) => {
          const run = easeOut(x / 0.22);
          const n = this.low ? 9 : 18;
          for (let j = 0; j < n; j++) {
            const u = j / (n - 1);
            if (u > run) break;
            const px = h.x + 0.6 + u * 3.3;
            const flick = 0.65 + 0.35 * Math.sin(this.clock * 17 + j * 2.3);
            const tall = (0.2 + 0.42 * flick) * (1 - smooth((k - 0.6) / 0.4));
            const pz = z - 0.28 + Math.sin(j * 1.7) * 0.14;
            this.batch.quad(v3(px - 0.16, 0.02, pz), v3(px - 0.02, tall * 1.3, pz), v3(px + 0.02, tall * 1.1, pz), v3(px + 0.16, 0.02, pz), fade(FIRE, 1 - k * 0.5));
            this.batch.quad(v3(px - 0.07, 0.02, pz - 0.02), v3(px, tall * 0.75, pz - 0.02), v3(px, tall * 0.7, pz - 0.02), v3(px + 0.07, 0.02, pz - 0.02), fade(HOT, 1 - k));
            this.batch.quad(v3(px - 0.19, 0.015, z - 0.45), v3(px - 0.19, 0.015, z - 0.05), v3(px + 0.19, 0.015, z - 0.05), v3(px + 0.19, 0.015, z - 0.45), fade(DARK, 0.6 * (1 - k)));
          }
        });
        for (let n = 0; n < (this.low ? 10 : 26); n++) {
          this.drop(v3(h.x + rnd(0.8, 3.6), rnd(0.05, 0.3), z - 0.4), v3(rnd(-0.6, 0.6), rnd(1, 3.2), rnd(-0.4, 0.4)), 3.5, rnd(0.4, 1), rnd(0.025, 0.05), [RED, GOLD, GREEN, HOT][n % 4], 1);
        }
        return null;
      }
      case 'coupPilon': {
        const at = v3(h.x + 0.95, 0.04, h.z - 0.1);
        this.shot(0.55, (k) => {
          for (let r = 0; r < 3; r++) {
            const kk = clamp01(k * 1.5 - r * 0.2);
            if (kk > 0) this.batch.ring(at.add(v3(0, r * 0.004, 0)), 0.25 + easeOut(kk) * (2.0 - r * 0.45), 0.2 * (1 - kk) + 0.015, fade(r === 1 ? RED : WHITE, 1 - kk));
          }
          // Des fissures en étoile.
          for (let n = 0; n < 9; n++) {
            const a = (n / 9) * Math.PI * 2 + 0.2;
            const len = (0.6 + 0.5 * ((n * 0.41) % 1)) * easeOut(k / 0.15);
            const mid = at.add(v3(Math.cos(a + 0.18) * len * 0.55, 0, Math.sin(a + 0.18) * len * 0.4));
            const end = at.add(v3(Math.cos(a) * len, 0, Math.sin(a) * len * 0.72));
            const side = v3(-Math.sin(a) * 0.05 * (1 - k), 0, Math.cos(a) * 0.05 * (1 - k));
            this.batch.quad(at.add(side), mid.add(side), mid.subtract(side), at.subtract(side), fade(DARK, 1 - k));
            this.batch.quad(mid.add(side), end, end, mid.subtract(side), fade(DARK, 1 - k));
          }
        });
        for (let n = 0; n < (this.low ? 10 : 24); n++) {
          const a = rnd(0, Math.PI * 2);
          this.drop(at, v3(Math.cos(a) * rnd(1, 3), rnd(2, 4.5), Math.sin(a) * rnd(0.5, 1.5)), 11, rnd(0.45, 0.8), rnd(0.035, 0.065), n % 3 === 0 ? WHITE : n % 3 === 1 ? RED : GREEN, 1);
        }
        return say('Poum !', '#ff6a4a', 0.7);
      }
      case 'ouvrirCoco': {
        this.cracks = i + 1;
        const c = this.cocoAt;
        const big = i === 2;
        this.shot(big ? 0.45 : 0.22, (k) => {
          const n = big ? 12 : 6;
          for (let j = 0; j < n; j++) {
            const a = (j / n) * Math.PI * 2 + i;
            const r0 = 0.36 + easeOut(k) * (big ? 0.9 : 0.3);
            const r1 = r0 + (big ? 0.55 : 0.25) * (1 - k);
            this.batch.line(c.add(v3(Math.cos(a) * r0, Math.sin(a) * r0, -0.4)), c.add(v3(Math.cos(a) * r1, Math.sin(a) * r1, -0.4)), big ? 0.11 : 0.07, fade(big ? HOT : WHITE, 1 - k));
          }
        });
        if (big) {
          this.cocoSplit = 0;
          this.fountain(c, WHITE, CREAM, 0.9, 30);
          return say('Crac !', '#ffffff', 0.9);
        }
        return { text: 'toc', color: '#f4e4c0', at: c.add(v3(i ? 0.35 : -0.35, 0.45, -0.3)) };
      }
      case 'roulerDombre': {
        for (const t of targets) this.puff(v3(t.x, 0.35, t.z - t.radius), 7, FLOUR, 1.6);
        return say('Ça roule !', '#f4e4c0', 0.9);
      }
      case 'leleMoulinet':
        for (const t of targets) this.puff(v3(t.x - t.radius * 0.5, t.y, t.z - t.radius), 3, i % 2 ? WHITE : CREAM, 1.2);
        return null;
      case 'grandeMarmite': {
        const c = this.potAt;
        const last = i === 3;
        this.shot(last ? 0.9 : 0.6, (k) => {
          // Une grande vague ronde qui couvre tout l'écran.
          for (let r = 0; r < 3; r++) {
            const kk = clamp01(k * 1.3 - r * 0.12);
            if (kk > 0) this.batch.ring(v3(c.x, 0.05 + r * 0.004, c.z), 0.9 + easeOut(kk) * (last ? 6.5 : 4.5) - r * 0.4, (last ? 0.55 : 0.32) * (1 - kk), fade([GOLD, FIRE, CREAM][r], (1 - kk) * 0.95), 0, Math.PI * 2, 36, 0.55);
          }
          if (!last) return;
          const up = easeOut(k / 0.3) * (1 - smooth((k - 0.5) / 0.5));
          for (let n = -5; n <= 5; n++) {
            const x = c.x + n * 0.22;
            const top = 0.9 + (3.3 - Math.abs(n) * 0.35) * up;
            this.batch.line(v3(c.x + n * 0.08, 0.9, c.z - 0.6), v3(x + n * 0.18 * up, top, c.z - 0.6), 0.34 * (1 - k * 0.7), fade(n % 2 ? GOLD : OIL, 1 - k * 0.5));
          }
        });
        this.fountain(v3(c.x, 1.0, c.z), GOLD, last ? HOT : SEA, last ? 1.8 : 1.0, last ? 40 : 14);
        for (const t of targets) this.puff(v3(t.x, t.y, t.z - t.radius), 4, i % 2 ? SEA : GOLD, 1.5);
        return last ? say('Court-bouillon !', '#ffd34d', 1.6) : null;
      }
    }
  }

  // --- Chaque image ----------------------------------------------------------------

  update(dt: number, action: string | null): void {
    this.clock += dt;
    this.batch.begin();
    const current = !!this.move && action === this.action;
    if (this.shown > 0) {
      this.shown -= dt;
      // Un autre coup (ou un coup encaissé) : la lame revient tout de suite.
      if (this.shown <= 0 || (action !== null && action !== this.action)) {
        this.shown = 0;
        this.show(false);
        this.move = null;
        this.endProps();
      } else this.show(true);
    }
    if (this.move && this.shown > 0) {
      this.time += dt;
      const u = this.time / this.dur;
      if (current || u < 1) this.during(this.move, clamp01(u), dt);
    } else this.roll(0);
    if (this.stick?.isEnabled()) {
      this.spin += this.spinSpeed * dt;
      this.stick.rotation.y = this.spin;
      // Il surgit avec un petit rebond.
      const k = clamp01(this.time / 0.14);
      this.stick.scaling.setAll(this.shown > 0 && this.time < 0.14 ? 0.5 + 0.65 * k - 0.15 * k * k : 1);
    }
    this.drawTrail();
    this.drawShots(dt);
    this.drawDrops(dt);
    this.animateCoco(dt);
    this.animatePot(dt);
    this.batch.end();
  }

  /** Ce qui suit le geste, image par image. */
  private during(move: LeleMove, u: number, dt: number): void {
    const h = this.hero.position;
    const head = this.head();
    this.acc += dt;
    const every = (s: number) => {
      if (this.acc < s) return false;
      this.acc = 0;
      return true;
    };
    this.spinSpeed = move === 'tourLele' ? 34 : move === 'grandeMarmite' ? 12 : move === 'leleMoulinet' ? 24 : 0;
    this.roll(move === 'roulerDombre' ? u : 0);
    if (!head) return;
    switch (move) {
      case 'tourLele': {
        if (u < 0.14 || u > 0.82) return;
        const k = (u - 0.14) / 0.68;
        // La spirale de mousse grimpe autour des étoiles.
        const n = this.low ? 12 : 30;
        for (let i = 0; i < n; i++) {
          const s = i / n;
          const a = s * Math.PI * 5 + this.clock * 14;
          const r = (0.22 + 0.42 * k) * (1 - s * 0.45);
          const p = v3(head.x + Math.cos(a) * r, Math.max(0.05, head.y - 0.25 + s * (0.3 + k * 0.85)), head.z + Math.sin(a) * r * 0.6 - 0.1);
          const q = v3(head.x + Math.cos(a + 0.6) * r, p.y + 0.04, head.z + Math.sin(a + 0.6) * r * 0.6 - 0.1);
          this.batch.line(p, q, 0.085 * (1 - s * 0.6), fade(s < 0.4 ? WHITE : CREAM, 0.95 - s * 0.5));
        }
        if (every(0.035)) this.drop(head.add(v3(rnd(-0.25, 0.25), rnd(-0.1, 0.2), -0.15)), v3(rnd(-0.3, 0.3), rnd(0.5, 1.2 + k), 0), -0.6, rnd(0.3, 0.6), rnd(0.03, 0.04 + k * 0.05), WHITE, 1);
        return;
      }
      case 'chiquetaille': {
        const a = this.world(v3(0, 0.6, 0));
        if (a && u > 0.2 && u < 0.76) this.trail.push({ a, b: head, born: this.clock });
        return;
      }
      case 'lacherCuillere': {
        if (!this.dough || u > 0.55) return;
        this.dough.setEnabled(true);
        // Elle se détache du bout et tombe devant lui.
        const k = smooth((u - 0.44) / 0.11);
        this.dough.position.set(head.x + (h.x + 1.55 - head.x) * k, head.y + 0.12 + (0.2 - head.y) * k, head.z - 0.15);
        this.dough.scaling.set(1 - 0.15 * k, 1 + 0.45 * Math.sin(k * Math.PI), 1 - 0.15 * k);
        return;
      }
      case 'blaff': {
        if (u < 0.18 || u > 0.5) {
          const a = this.world(v3(0, 0.55, 0));
          if (a && u > 0.48 && u < 0.62) this.trail.push({ a, b: head.add(v3(0, 0, -0.05)), born: this.clock });
          return;
        }
        // L'armé se charge : des traits convergent vers les étoiles.
        const k = (u - 0.18) / 0.32;
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 + 0.3;
          const s = (this.clock * 2.6 + i * 0.37) % 1;
          const r0 = 0.95 * (1 - s) + 0.2;
          this.batch.line(head.add(v3(Math.cos(a) * r0, Math.sin(a) * r0, -0.2)), head.add(v3(Math.cos(a) * (r0 - 0.24), Math.sin(a) * (r0 - 0.24), -0.2)), 0.055, fade(SEA, k * s));
        }
        this.batch.dot(head.add(v3(0, 0, -0.25)), 0.08 + 0.12 * k * (0.7 + 0.3 * Math.sin(this.clock * 30)), fade(WHITE, k));
        return;
      }
      case 'roussir': {
        if (u < 0.24 || u > 0.72) return;
        const p = v3(head.x, 0.06, head.z - 0.1);
        this.batch.dot(p, 0.2 + 0.05 * Math.sin(this.clock * 27), fade(FIRE, 0.9), 0.8);
        this.batch.dot(p.add(v3(0, 0, -0.01)), 0.1, HOT);
        if (every(0.03)) {
          this.drop(p, v3(rnd(-0.8, 0.8), rnd(0.8, 2.4), rnd(-0.5, 0.2)), 4, rnd(0.3, 0.7), 0.035, Math.random() < 0.5 ? HOT : FIRE, 1);
          this.drop(p, v3(rnd(-0.2, 0.2), rnd(0.5, 1), 0), -0.3, rnd(0.6, 1), rnd(0.07, 0.13), SMOKE, 1);
        }
        return;
      }
      case 'coupPilon': {
        const a = this.world(v3(0, -0.5, 0));
        if (a && u > 0.42 && u < 0.56) this.trail.push({ a, b: head, born: this.clock });
        if (u > 0.74 && u < 0.92 && every(0.05)) this.drop(v3(h.x + 0.7, 0.1, h.z - 0.4), v3(rnd(-1, 1), rnd(1, 2), 0), 8, 0.4, 0.035, Math.random() < 0.5 ? RED : GREEN, 1);
        return;
      }
      case 'ouvrirCoco': {
        const a = this.world(v3(0, 0.55, 0));
        if (a && ((u > 0.16 && u < 0.26) || (u > 0.38 && u < 0.48) || (u > 0.66 && u < 0.82))) this.trail.push({ a, b: head, born: this.clock });
        return;
      }
      case 'roulerDombre': {
        if (u < 0.24 || u > 0.62) return;
        const at = v3(h.x + this.rolled.x, 0, h.z);
        // Sillage de farine, roue blanche autour de la boule, petits dombrés semés.
        const spin = this.clock * 16;
        for (let r = 0; r < 2; r++) this.ringUp(v3(at.x, 0.72, at.z - 0.55), 0.86 + r * 0.12, 0.09 - r * 0.03, fade(r ? CREAM : WHITE, 0.8), spin + r * 2, spin + r * 2 + 4.2);
        for (let i = 1; i <= 4; i++) this.batch.line(v3(at.x - 0.6 - i * 0.12, 0.25 + i * 0.22, at.z - 0.5), v3(at.x - 1.5 - i * 0.2, 0.25 + i * 0.22, at.z - 0.5), 0.07, fade(FLOUR, 0.8 - i * 0.14));
        if (every(0.05)) {
          this.puff(v3(at.x - 0.5, 0.15, at.z - 0.3), 3, FLOUR, 0.8);
          this.drop(v3(at.x - 0.3, 0.12, at.z - 0.6), v3(rnd(-0.8, 0), rnd(1.5, 2.6), 0), 9, 0.7, 0.085, CREAM, 0.85);
        }
        return;
      }
      case 'leleMoulinet': {
        if (u < 0.18 || u > 0.86) return;
        const a = this.world(v3(0, 0.5, 0));
        if (a) this.trail.push({ a, b: head, born: this.clock });
        const spin = this.clock * 19;
        for (let r = 0; r < 3; r++) {
          this.batch.ring(v3(h.x, 0.18 + r * 0.55, h.z), 1.5 + r * 0.25, 0.07, fade(r === 1 ? CREAM : WHITE, 0.75), spin + r * 2.1, spin + r * 2.1 + 2.4, 12);
        }
        if (every(0.05)) this.drop(v3(h.x + rnd(-1.5, 1.8), rnd(0.1, 1.2), h.z - 0.7), v3(rnd(-2, 2), rnd(0.5, 1.6), 0), 3, 0.5, 0.045, Math.random() < 0.5 ? WHITE : CREAM, 1.8);
        return;
      }
      case 'grandeMarmite': {
        if (u < 0.2 || u > 0.86) return;
        const c = this.potAt;
        const k = smooth((u - 0.2) / 0.5);
        // Le tourbillon sort de la marmite et s'élargit jusqu'aux bords.
        const spin = this.clock * 7;
        const arms = this.low ? 3 : 5;
        for (let j = 0; j < arms; j++) {
          let prev: V | null = null;
          for (let i = 0; i <= 14; i++) {
            const s = i / 14;
            const a = spin + (j / arms) * Math.PI * 2 + s * 3.2;
            const r = 0.7 + s * (0.8 + 3.6 * k);
            const p = v3(c.x + Math.cos(a) * r, Math.max(0.06, 0.96 - s * 1.4), c.z + Math.sin(a) * r * 0.45);
            if (prev) this.batch.line(prev, p, 0.24 * (1 - s) + 0.04, fade(j % 2 ? GOLD : CREAM, 0.9 - s * 0.6));
            prev = p;
          }
        }
        // Les ingrédients tournent avec.
        for (let i = 0; i < (this.low ? 6 : 14); i++) {
          const a = spin * 0.8 + i * 1.33;
          const r = 0.8 + ((i * 0.29) % 1) * (1 + 2.2 * k);
          this.batch.dot(v3(c.x + Math.cos(a) * r, 1.1 + Math.sin(a * 2 + i) * 0.25 + (i % 3) * 0.3 * k, c.z + Math.sin(a) * r * 0.45 - 0.2), 0.1, [RED, GREEN, GOLD, WHITE][i % 4], i % 2 ? 1.6 : 0.8);
        }
        return;
      }
    }
  }

  /** Anneau dressé face à la caméra (la roulade). */
  private ringUp(c: V, r: number, width: number, color: Rgba, from: number, to: number): void {
    let prev: [V, V] | null = null;
    for (let i = 0; i <= 14; i++) {
      const a = from + ((to - from) * i) / 14;
      const w = width * (i / 14);
      const cur: [V, V] = [v3(c.x + Math.cos(-a) * (r - w), c.y + Math.sin(-a) * (r - w), c.z), v3(c.x + Math.cos(-a) * r, c.y + Math.sin(-a) * r, c.z)];
      if (prev) this.batch.quad(prev[0], prev[1], cur[1], cur[0], color);
      prev = cur;
    }
  }

  /**
   * La roulade : deux tours du corps autour de son centre, posés par-dessus la pose
   * (hero.update réécrit la position à chaque image jouée ; on repart de la sienne).
   */
  private roll(u: number): void {
    const k = clamp01((u - 0.22) / 0.38);
    const on = k > 0 && k < 1;
    if (!on && !this.rolling) return;
    this.body ??= this.hero.getChildTransformNodes(false).find((n) => n.name === 'body') ?? null;
    const b = this.body;
    if (!b) return;
    const p = b.position;
    // En pause, la position n'a pas été réécrite : on retire d'abord notre décalage.
    const moved = this.rolling && p.x === this.rolled.y && p.y === this.rolled.z;
    const baseX = moved ? p.x - this.lastOff[0] : p.x;
    const baseY = moved ? p.y - this.lastOff[1] : p.y;
    const a = on ? smooth(k * 0.9 + 0.05 * Math.sin(k * Math.PI)) * Math.PI * 4 : 0;
    const c = 0.72;
    this.lastOff = on ? [-Math.sin(a) * c, c - Math.cos(a) * c] : [0, 0];
    b.rotation.z = -a;
    p.x = baseX + this.lastOff[0];
    p.y = baseY + this.lastOff[1];
    this.rolled.set(baseX, p.x, p.y);
    this.rolling = on;
  }

  private lastOff: [number, number] = [0, 0];

  // --- Particules et effets -----------------------------------------------------

  private shot(life: number, draw: (k: number, x: number) => void, delay = 0): void {
    this.shots.push({ t: 0, life, delay, draw });
  }

  private drop(p: V, v: V, g: number, life: number, size: number, color: Rgba, tall: number): void {
    if (this.drops.length >= (this.low ? 90 : 220)) return;
    this.drops.push({ p: p.clone(), v, g, life, t: 0, size, color, tall });
  }

  private puff(at: V, n: number, color: Rgba, force: number): void {
    for (let i = 0; i < (this.low ? Math.ceil(n / 2) : n); i++) {
      const a = rnd(0, Math.PI * 2);
      this.drop(at, v3(Math.cos(a) * rnd(0.3, 1.4) * force, Math.sin(a) * rnd(0.3, 1.2) * force, rnd(-0.3, 0.1)), 2, rnd(0.25, 0.55), rnd(0.05, 0.11), color, 1);
    }
  }

  private fountain(at: V, a: Rgba, b: Rgba, force: number, n: number): void {
    for (let i = 0; i < (this.low ? n / 2 : n); i++) {
      const ang = rnd(0, Math.PI * 2);
      this.drop(at, v3(Math.cos(ang) * rnd(0.4, 2.6) * force, rnd(2, 5.5) * Math.sqrt(force), Math.sin(ang) * rnd(0.2, 1) * force), 12, rnd(0.4, 0.95), rnd(0.035, 0.085), i % 3 ? a : b, 1.7);
    }
  }

  private drawDrops(dt: number): void {
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.t += dt;
      if (d.t >= d.life) {
        this.drops.splice(i, 1);
        continue;
      }
      d.v.y -= d.g * dt;
      d.p.addInPlaceFromFloats(d.v.x * dt, d.v.y * dt, d.v.z * dt);
      if (d.p.y < 0.03) {
        d.p.y = 0.03;
        d.v.set(d.v.x * 0.5, 0, d.v.z * 0.5);
      }
      const k = d.t / d.life;
      this.batch.dot(d.p, d.size * (1 - k * 0.5), fade(d.color, 1 - k * k), d.tall);
    }
  }

  private drawShots(dt: number): void {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.t += dt;
      const x = s.t - s.delay;
      if (x < 0) continue;
      if (x >= s.life) {
        this.shots.splice(i, 1);
        continue;
      }
      s.draw(x / s.life, x);
    }
  }

  /** Traînée du manche : bois clair et liseré blanc. */
  private drawTrail(): void {
    const LIFE = 0.16;
    while (this.trail.length && this.clock - this.trail[0].born > LIFE) this.trail.shift();
    for (let i = 1; i < this.trail.length; i++) {
      const p = this.trail[i - 1];
      const q = this.trail[i];
      if (q.born - p.born > 0.06) continue;
      const k = 1 - clamp01((this.clock - q.born) / LIFE);
      // Entre deux images les étoiles sautent loin : quelques pas pour l'arrondi.
      const m = (s: number, a: V, b: V) => Vector3.Lerp(a, b, s);
      this.batch.quad(m(0.55, p.a, p.b), p.b, q.b, m(0.55, q.a, q.b), fade(CREAM, 0.5 * k));
      this.batch.quad(m(0.9, p.a, p.b), p.b, q.b, m(0.9, q.a, q.b), fade(WHITE, 0.95 * k));
    }
  }

  // --- Accessoires -----------------------------------------------------------------

  private buildDough(): Mesh {
    if (this.dough) return this.dough;
    const s = new Shape();
    s.ball(0.36, { scale: [1, 0.94, 1], color: '#d98a1c', top: '#f6c453' });
    for (const [x, y, z, r] of [[0.13, 0.06, -0.06, 0.16], [-0.12, -0.04, -0.08, 0.15], [0, 0.13, -0.05, 0.14], [0.02, -0.12, -0.1, 0.13]] as const) {
      s.ball(r, { color: '#e8a22e', top: '#ffd36a', pos: [x, y, z] });
    }
    for (let i = 0; i < 5; i++) s.ball(0.035, { color: '#3f7a35', pos: [Math.cos(i * 2.2) * 0.12, Math.sin(i * 1.7) * 0.1, -0.17] });
    const m = s.mesh('lele-pate', this.scene, this.solid);
    m.isPickable = false;
    m.setEnabled(false);
    return m;
  }

  /** Une moitié de coco verte, chair blanche à l'intérieur. */
  private buildCoco(side: number): Mesh {
    const s = new Shape();
    const rings = 5;
    for (let i = 0; i < rings; i++) {
      const u0 = i / rings;
      const u1 = (i + 1) / rings;
      const r = (u: number) => 0.33 * Math.sqrt(1 - u * u * 0.94);
      s.cyl(0.33 / rings, 2 * r(u1), 2 * r(u0), 12, { color: i % 2 ? '#4f8a2a' : '#6aa832', pos: [side * (u0 + u1) * 0.5 * 0.33, 0, 0], rot: [0, 0, -side * Math.PI / 2], smooth: true, shade: 0 });
    }
    s.cyl(0.02, 0.62, 0.62, 12, { color: '#d9c58a', pos: [side * 0.004, 0, 0], rot: [0, 0, Math.PI / 2], shade: 0 });
    s.cyl(0.02, 0.5, 0.5, 12, { color: '#fdf6e2', pos: [-side * 0.008, 0, 0], rot: [0, 0, Math.PI / 2], shade: 0 });
    const m = s.mesh('lele-coco', this.scene, this.solid);
    m.isPickable = false;
    m.setEnabled(false);
    return m;
  }

  private animateCoco(dt: number): void {
    if (this.cocoT < 0 || !this.coco) return;
    this.cocoT += dt;
    const c = this.cocoAt;
    const pop = easeOut(this.cocoT / 0.14);
    if (this.cocoSplit >= 0) this.cocoSplit += dt;
    const x = Math.max(0, this.cocoSplit);
    // Chaque coup sec la secoue ; au troisième, les deux moitiés s'envolent et retombent.
    this.coco.forEach((m, i) => {
      const side = i ? 1 : -1;
      m.position.set(
        c.x + side * (x * 2.1 + (this.cracks ? 0.006 * this.cracks : 0)),
        Math.max(0.2, c.y + (this.cocoSplit >= 0 ? x * 3 - x * x * 9 : Math.sin(this.cocoT * 40) * 0.012 * this.cracks)),
        c.z - 0.2,
      );
      m.scaling.setAll(pop * (1 - smooth((x - 0.55) / 0.2)));
      m.rotation.set(0, side * Math.min(1, x * 4) * 1.0, -side * x * 4);
    });
    // Les fêlures qui courent sur la ligne.
    if (this.cracks && this.cocoSplit < 0) {
      const h = 0.34 * Math.min(1, this.cracks / 2.2);
      let prev = v3(c.x, c.y + 0.33, c.z - 0.55);
      for (let i = 1; i <= 6; i++) {
        const next = v3(c.x + (i % 2 ? 0.06 : -0.06), c.y + 0.33 - (i / 6) * h * 2, c.z - 0.55);
        this.batch.line(prev, next, 0.04 + 0.015 * this.cracks, WHITE);
        prev = next;
      }
    }
    if (x > 0.75 || this.cocoT > this.dur + 0.3) this.hideCoco();
  }

  private hideCoco(): void {
    this.cocoT = -1;
    if (this.coco) for (const m of this.coco) m.setEnabled(false);
  }

  /** Le grand faitout de fonte, son bouillon doré et ses anses. */
  private buildPot(): Mesh {
    const s = new Shape();
    s.cyl(0.2, 1.45, 1.05, 18, { color: '#1d1c1f', top: '#34323a', pos: [0, 0.16, 0], smooth: true });
    s.cyl(0.55, 1.6, 1.45, 18, { color: '#34323a', top: '#4a4752', pos: [0, 0.53, 0], smooth: true });
    s.cyl(0.1, 1.75, 1.72, 18, { color: '#5a5662', pos: [0, 0.84, 0], smooth: true });
    s.cyl(0.02, 1.55, 1.55, 18, { color: '#d9781c', pos: [0, 0.9, 0], shade: 0 });
    s.cyl(0.02, 1.05, 1.05, 16, { color: '#eaa021', pos: [0.08, 0.915, 0], shade: 0 });
    for (const x of [-0.92, 0.92]) {
      s.box(0.22, 0.09, 0.34, { color: '#8a5a30', pos: [x, 0.68, 0] });
    }
    for (let i = 0; i < 7; i++) {
      const a = i * 2.3;
      const r = 0.25 + (i % 3) * 0.17;
      s.ball(0.16, { scale: [1, 0.62, 1], color: ['#d8432f', '#3f7a35', '#f4e4c0'][i % 3], pos: [Math.cos(a) * r, 0.93, Math.sin(a) * r] });
    }
    const m = s.mesh('lele-faitout', this.scene, this.solid);
    m.isPickable = false;
    m.setEnabled(false);
    return m;
  }

  private animatePot(dt: number): void {
    if (this.potT < 0 || !this.pot) return;
    this.potT += dt;
    const u = this.potT / this.potDur;
    const up = easeOut((u - 0.06) / 0.14);
    const out = smooth((u - 1.05) / 0.16);
    this.pot.position.set(this.potAt.x, -1.1 * (1 - up) - 1.1 * out, this.potAt.z);
    this.pot.scaling.set(1 + 0.06 * Math.sin(this.clock * 24) * up, 1, 1 + 0.06 * Math.sin(this.clock * 24) * up);
    if (u > 1.22) {
      this.potT = -1;
      this.pot.setEnabled(false);
    }
  }

  private endProps(): void {
    this.roll(0);
    this.dough?.setEnabled(false);
    this.hideCoco();
    this.potT = -1;
    this.pot?.setEnabled(false);
    this.spinSpeed = 0;
    this.spin = 0;
  }

  /** Retire tout ce qui est à l'écran et rend la lame. */
  clear(): void {
    this.move = null;
    this.shown = 0;
    this.show(false);
    this.endProps();
    this.drops.length = 0;
    this.shots.length = 0;
    this.trail.length = 0;
    this.batch.begin();
    this.batch.end();
  }

  dispose(): void {
    this.clear();
    this.batch.dispose();
    this.stick?.dispose();
    this.dough?.dispose();
    this.pot?.dispose();
    this.coco?.forEach((m) => m.dispose());
    this.stick = this.dough = this.pot = null;
    this.coco = null;
    this.glow.dispose();
    this.solid.dispose();
  }
}

