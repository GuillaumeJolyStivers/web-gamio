// Découpe des ennemis vaincus : morceaux low-poly (tranches, julienne, dés) qui
// volent et rebondissent, gouttes de jus, taches au sol. Les gabarits sont
// construits une fois par (ennemi, coupe) puis clonés (géométrie partagée).

import type { Scene } from '@babylonjs/core/scene';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Shape } from './lowpoly';
import type { EnemyDef } from '../content/types';

export type Cut = 'tranches' | 'julienne' | 'des';

interface Bit {
  mesh: Mesh;
  vel: Vector3;
  spin: Vector3;
  life: number;
  maxLife: number;
  floor: number;
  size: number;
  kind: 'piece' | 'drop' | 'stain' | 'dust';
}

const MAX_BITS = 260;

export class Pieces {
  private templates = new Map<string, Mesh>();
  private bits: Bit[] = [];

  constructor(
    private scene: Scene,
    private mat: StandardMaterial,
  ) {}

  private template(key: string, build: () => Shape): Mesh {
    let m = this.templates.get(key);
    if (!m) {
      m = build().mesh(`tpl-${key}`, this.scene, this.mat);
      m.setEnabled(false);
      this.templates.set(key, m);
    }
    return m;
  }

  private pieceTemplate(def: EnemyDef, cut: Cut): Mesh {
    return this.template(`${def.id}:${cut}`, () => {
      const s = new Shape(false);
      const d = def.sliceD;
      if (cut === 'tranches') {
        s.cyl(0.07, d, d, 7, { color: def.skin, shade: 0 });
        s.cyl(0.074, d * 0.82, d * 0.82, 7, { color: def.flesh, shade: 0 });
      } else if (cut === 'julienne') {
        s.box(0.05, d * 1.1, 0.05, { color: def.flesh, top: def.skin, shade: 0 });
      } else {
        const c = Math.max(0.12, d * 0.38);
        s.box(c, c, c, { color: def.flesh, top: def.skin, shade: 0.1 });
      }
      return s;
    });
  }

  private spawn(tpl: Mesh, pos: Vector3, vel: Vector3, life: number, size: number, kind: Bit['kind'], floor: number): Bit {
    if (this.bits.length >= MAX_BITS) this.remove(0);
    const mesh = tpl.clone(`${tpl.name}-c`, null, true) as Mesh;
    mesh.setEnabled(true);
    mesh.position.copyFrom(pos);
    mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    mesh.scaling.setAll(size);
    const bit: Bit = {
      mesh,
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
        new Shape(false).extrude([[0, 0], [0.05, 0.1], [0.04, 0.26], [0, 0.32], [-0.04, 0.26], [-0.05, 0.1]], 0.02, { color: def.leaf!, shade: 0 }),
      );
      for (let i = 0; i < 3; i++) {
        const p = at.add(new Vector3(0, spreadY * 0.7, 0));
        this.spawn(leaf, p, new Vector3(dir * (0.5 + Math.random() * 2), 4 + Math.random() * 3, (Math.random() - 0.5) * 3), 2.5, scale > 1.5 ? 2 : 1, 'piece', 0.02);
      }
    }
    this.splash(def.juice, at, dir, scale, 16);
    // Tache au sol.
    const stain = this.template(`stain:${def.juice}`, () => new Shape(false).cyl(0.01, 1, 1, 9, { color: def.juice, shade: 0 }));
    const st = this.spawn(stain, new Vector3(at.x + dir * 0.4, 0.012, at.z), Vector3.Zero(), def.stain ?? 4, (0.6 + Math.random() * 0.3) * scale, 'stain', 0.012);
    st.mesh.rotation.set(0, Math.random() * 6, 0);
    st.spin.setAll(0);
  }

  /** Éclaboussure de jus (impact simple ou découpe). */
  splash(color: string, at: Vector3, dir: number, scale = 1, n = 6): void {
    const drop = this.template(`drop:${color}`, () => new Shape(false).box(0.07, 0.07, 0.07, { color, shade: 0 }));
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
      const m = b.mesh;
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
    this.bits[i].mesh.dispose();
    this.bits.splice(i, 1);
  }
}
