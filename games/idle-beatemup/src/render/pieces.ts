// Découpe des ennemis vaincus : morceaux low-poly (tranches, julienne, dés) qui
// volent et rebondissent, gouttes de jus, taches au sol. Les gabarits sont
// construits une fois par (ennemi, coupe) et dessinés en exemplaires (`thinInstances`) :
// un seul appel de dessin par gabarit, quel que soit le nombre de morceaux en l'air.

import type { Scene } from '@babylonjs/core/scene';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import '@babylonjs/core/Meshes/thinInstanceMesh';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Shape, type V3 } from './lowpoly';
import { materiauEnnemi, preparer } from './matiere';
import { type RGB, feuille, fois, galbe, globe, melange, nappe, rgb } from '../content/forme-corps';
import type { EnemyDef } from '../content/types';

export type Cut = 'tranches' | 'julienne' | 'des';

/** Un gabarit et les matrices de ses exemplaires vivants. */
interface Gabarit {
  mesh: Mesh;
  matrices: Float32Array;
  n: number;
}

interface Bit {
  gabarit: Gabarit;
  position: Vector3;
  rotation: Vector3;
  scaling: Vector3;
  vel: Vector3;
  spin: Vector3;
  life: number;
  maxLife: number;
  floor: number;
  size: number;
  kind: 'piece' | 'drop' | 'stain' | 'dust';
}

const MAX_BITS = 260;

const qTmp = new Quaternion();
const mTmp = new Matrix();

/** Rondelle couchée (axe Y) : peau, liseré clair, chair fibreuse et cœur. */
function rondelle(s: Shape, def: EnemyDef, d: number): void {
  const R = d / 2;
  const e = Math.max(0.045, d * 0.09);
  const peau = rgb(def.skin);
  const chair = rgb(def.flesh);
  const jus = rgb(def.juice);
  const coeur = melange(chair, jus, 0.6);
  const clair = melange(chair, [1, 1, 1], 0.3);
  const n = 14;
  // [rayon relatif, hauteur relative, couleur], du dessous au centre du dessus.
  const rangs: [number, number, RGB][] = [
    [0, -0.5, coeur], [0.9, -0.5, chair], [1, -0.3, fois(peau, 0.8)], [1.01, 0.3, peau], [0.92, 0.52, fois(peau, 0.9)],
    [0.85, 0.5, clair], [0.66, 0.54, chair], [0.45, 0.52, fois(chair, 0.84)], [0.36, 0.55, clair], [0.2, 0.62, coeur], [0, 0.6, fois(coeur, 0.85)],
  ];
  nappe(s, n, rangs.length, (i, j) => {
    const a = (i / n) * Math.PI * 2;
    const r = R * rangs[j][0] * (1 + 0.04 * Math.sin(a * 3 + 1));
    return [Math.cos(a) * r, e * rangs[j][1], Math.sin(a) * r];
  }, (_p, i, j) => (j >= 5 && j <= 8 && i % 3 === 0 ? melange(rangs[j][2], [1, 1, 1], 0.22) : rangs[j][2]), { boucle: true, lustre: 0.45, dedans: (p) => [p[0] * 0.8, 0, p[2] * 0.8] });
}

/** Bâtonnet de julienne : chair striée, un flanc garde la peau. */
function batonnet(s: Shape, def: EnemyDef, l: number, c: number): void {
  const peau = rgb(def.skin);
  const chair = rgb(def.flesh);
  const anneau: [number, number][] = [[1, 0], [0.5, 0.9], [-0.7, 0.75], [-0.7, -0.75], [0.5, -0.9]];
  const ys: [number, number][] = [[-l / 2, 0], [-l / 2, 0.8], [0, 1], [l / 2, 0.85], [l / 2, 0]];
  nappe(s, 5, ys.length, (i, j): V3 => [anneau[i][0] * c * 0.55 * ys[j][1] + Math.sin((j / 4) * Math.PI) * c * 0.4, ys[j][0], anneau[i][1] * c * 0.55 * ys[j][1]],
    (_p, i, j) => (i === 0 ? peau : fois(chair, (i % 2 ? 1.08 : 0.88) * (j === 2 ? 1.05 : 0.95))), { boucle: true, lustre: 0.4, dedans: (p) => [0, p[1] * 0.8, 0] });
}

/** Quartier de dé : cinq faces de chair fibreuse, une calotte de peau bombée. */
function quartier(s: Shape, def: EnemyDef, c: number): void {
  const peau = rgb(def.skin);
  const h = c / 2;
  const chair = rgb(def.flesh);
  galbe(s, { y0: -h, y1: h, front: () => h, half: () => h }, {
    color: def.flesh, n: 7, segments: 12, rangs: 5, bout: c * 0.12, lustre: 0.4,
    teinte: (p, t, a) => (p[1] > h * 0.55 ? fois(peau, 0.95 + 0.15 * Math.cos(a * 2)) : fois(chair, 0.82 + 0.22 * t + 0.1 * Math.sin(a * 9))),
  });
}

/** Flaque de jus au contour irrégulier, bord plus sombre. */
function flaque(juice: string): Shape {
  const s = new Shape(false);
  const c = rgb(juice);
  const n = 18;
  const r = [0, 0.3, 0.44, 0.5];
  nappe(s, n, 4, (i, j) => {
    const a = (i / n) * Math.PI * 2;
    const k = r[j] * (1 + (j > 1 ? 0.11 * Math.sin(a * 5) + 0.09 * Math.sin(a * 3 + 2) : 0));
    return [Math.cos(a) * k, j === 3 ? 0 : 0.008, Math.sin(a) * k];
  }, (_p, _i, j) => fois(c, [1.12, 0.95, 0.85, 0.7][j]), { boucle: true, lustre: 0.55, dedans: (p) => [p[0], -1, p[2]] });
  return s;
}

export class Pieces {
  private templates = new Map<string, Gabarit>();
  private bits: Bit[] = [];

  private mat: StandardMaterial;

  /** `_mat` est gardé pour l'appelant : les morceaux ont la matière des ennemis. */
  constructor(
    private scene: Scene,
    _mat?: StandardMaterial,
  ) {
    this.mat = materiauEnnemi(scene, 'morceaux');
    // Juste avant le rendu : un morceau né après `update` se voit dès cette image.
    scene.onBeforeRenderObservable.add(() => this.ecrire());
  }

  private template(key: string, build: () => Shape): Gabarit {
    let g = this.templates.get(key);
    if (!g) {
      const mesh = preparer(build().mesh(`tpl-${key}`, this.scene, this.mat));
      mesh.setEnabled(false);
      mesh.isPickable = false;
      // La boîte englobante reste celle du gabarit : pas de tri par le champ de la caméra.
      mesh.alwaysSelectAsActiveMesh = true;
      g = { mesh, matrices: new Float32Array(16 * 16), n: 0 };
      mesh.thinInstanceSetBuffer('matrix', g.matrices, 16, false);
      this.templates.set(key, g);
    }
    return g;
  }

  /** Recopie les morceaux vivants dans les exemplaires de leur gabarit. */
  private ecrire(): void {
    for (const g of this.templates.values()) g.n = 0;
    for (const b of this.bits) {
      const g = b.gabarit;
      if ((g.n + 1) * 16 > g.matrices.length) {
        const plus = new Float32Array(g.matrices.length * 2);
        plus.set(g.matrices);
        g.matrices = plus;
        g.mesh.thinInstanceSetBuffer('matrix', plus, 16, false);
      }
      Quaternion.RotationYawPitchRollToRef(b.rotation.y, b.rotation.x, b.rotation.z, qTmp);
      Matrix.ComposeToRef(b.scaling, qTmp, b.position, mTmp);
      mTmp.copyToArray(g.matrices, g.n++ * 16);
    }
    for (const g of this.templates.values()) {
      g.mesh.setEnabled(g.n > 0);
      if (!g.n) continue;
      g.mesh.thinInstanceCount = g.n;
      g.mesh.thinInstanceBufferUpdated('matrix');
    }
  }

  private pieceTemplate(def: EnemyDef, cut: Cut): Gabarit {
    return this.template(`${def.id}:${cut}`, () => {
      const s = new Shape(false);
      const d = def.sliceD;
      if (cut === 'tranches') rondelle(s, def, d);
      else if (cut === 'julienne') batonnet(s, def, d * 1.15, 0.055);
      else quartier(s, def, Math.max(0.13, d * 0.36));
      return s;
    });
  }

  private spawn(tpl: Gabarit, pos: Vector3, vel: Vector3, life: number, size: number, kind: Bit['kind'], floor: number): Bit {
    if (this.bits.length >= MAX_BITS) this.remove(0);
    const bit: Bit = {
      gabarit: tpl,
      position: pos.clone(),
      rotation: new Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
      scaling: new Vector3(size, size, size),
      vel,
      spin: new Vector3((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16),
      life: 0,
      maxLife: life,
      floor,
      size,
      kind,
    };
    this.bits.push(bit);
    return bit;
  }

  /** Découpe un ennemi : `dir` = sens du coup (+1 vers la droite). */
  burst(def: EnemyDef, cut: Cut, at: Vector3, dir: number, scale = 1): void {
    const tpl = this.pieceTemplate(def, cut);
    const count = Math.round((cut === 'tranches' ? 6 : cut === 'julienne' ? 11 : 9) * (scale > 1.5 ? 2.5 : 1));
    const spreadY = (def.legLen + 0.6) * scale;
    for (let i = 0; i < count; i++) {
      const p = at.add(new Vector3((Math.random() - 0.5) * 0.3 * scale, (Math.random() - 0.3) * spreadY * 0.6, (Math.random() - 0.5) * 0.4 * scale));
      const v = new Vector3(dir * (1.5 + Math.random() * 3.5), 3 + Math.random() * 4.5, (Math.random() - 0.5) * 4);
      this.spawn(tpl, p, v, 2.2 + Math.random() * 0.8, scale > 1.5 ? 1.6 : 1, 'piece', 0.04);
    }
    if (def.leaf) {
      const leaf = this.template(`leaf:${def.leaf}`, () =>
        {
          const s = new Shape(false);
          feuille(s, [[0, -0.14, 0], [0.02, 0.02, 0], [-0.02, 0.18, 0]], 0.13, def.leaf!, def.leaf!, { plat: [1, 0, 0], frise: 0.3 });
          return s;
        },
      );
      for (let i = 0; i < 3; i++) {
        const p = at.add(new Vector3(0, spreadY * 0.7, 0));
        this.spawn(leaf, p, new Vector3(dir * (0.5 + Math.random() * 2), 4 + Math.random() * 3, (Math.random() - 0.5) * 3), 2.5, scale > 1.5 ? 2 : 1, 'piece', 0.02);
      }
    }
    this.splash(def.juice, at, dir, scale, 16);
    // Tache au sol.
    const stain = this.template(`stain:${def.juice}`, () => flaque(def.juice));
    const st = this.spawn(stain, new Vector3(at.x + dir * 0.4, 0.012, at.z), Vector3.Zero(), def.stain ?? 4, (0.6 + Math.random() * 0.3) * scale, 'stain', 0.012);
    st.rotation.set(0, Math.random() * 6, 0);
    st.spin.setAll(0);
  }

  /** Éclaboussure de jus (impact simple ou découpe). */
  splash(color: string, at: Vector3, dir: number, scale = 1, n = 6): void {
    const drop = this.template(`drop:${color}`, () => {
      const s = new Shape(false);
      globe(s, [0, 0, 0], [0.085, 0.11, 0.085], { color, lustre: 0.7, segments: 5, rangs: 3 });
      return s;
    });
    for (let i = 0; i < n; i++) {
      const v = new Vector3(dir * (1 + Math.random() * 4), 1.5 + Math.random() * 4, (Math.random() - 0.5) * 3);
      this.spawn(drop, at.add(new Vector3(0, (Math.random() - 0.5) * 0.4 * scale, 0)), v, 0.45 + Math.random() * 0.35, (0.7 + Math.random() * 0.8) * Math.min(2, scale), 'drop', 0.03);
    }
  }

  /** Petite poussière au sol sous un pas lourd. */
  dust(at: Vector3, radius: number): void {
    const tpl = this.template('dust', () => new Shape(false).box(0.11, 0.07, 0.11, { color: '#cdbfa6', shade: 0 }));
    for (let i = 0; i < 4; i++) {
      const side = i % 2 ? 1 : -1;
      const p = at.add(new Vector3((Math.random() - 0.5) * radius, 0, side * radius * 0.5));
      const v = new Vector3((Math.random() - 0.3) * 0.9, 0.35 + Math.random() * 0.4, side * (0.4 + Math.random() * 0.6));
      this.spawn(tpl, p, v, 0.35 + Math.random() * 0.2, 0.7 + Math.random() * 0.7, 'dust', 0.04);
    }
  }

  update(dt: number): void {
    for (let i = this.bits.length - 1; i >= 0; i--) {
      const b = this.bits[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.remove(i);
        continue;
      }
      const m = b;
      if (b.kind === 'stain') {
        // La tache s'étale vite puis s'efface lentement.
        const k = Math.min(1, b.life / 0.25) * (1 - Math.max(0, (b.life - b.maxLife * 0.7) / (b.maxLife * 0.3)));
        m.scaling.set(b.size * k, 1, b.size * k * 0.7);
        continue;
      }
      if (b.kind === 'dust') {
        m.position.addInPlace(b.vel.scale(dt));
        m.scaling.setAll(b.size * (1 - b.life / b.maxLife));
        continue;
      }
      b.vel.y -= 20 * dt;
      m.position.addInPlace(b.vel.scale(dt));
      if (m.position.y < b.floor) {
        m.position.y = b.floor;
        if (b.kind === 'drop') {
          b.life = Math.max(b.life, b.maxLife - 0.08);
        } else {
          b.vel.y = Math.abs(b.vel.y) * 0.32;
          b.vel.x *= 0.55;
          b.vel.z *= 0.55;
          b.spin.scaleInPlace(0.5);
          if (Math.abs(b.vel.y) < 0.6) {
            b.vel.y = 0;
            // Couché à plat sur le carrelage.
            m.rotation.x *= 0.8;
            m.rotation.z *= 0.8;
          }
        }
      }
      m.rotation.addInPlace(b.spin.scale(dt));
      const fade = b.maxLife - b.life;
      if (fade < 0.35) m.scaling.setAll(b.size * Math.max(0, fade / 0.35));
    }
  }

  private remove(i: number): void {
    this.bits.splice(i, 1);
  }
}
