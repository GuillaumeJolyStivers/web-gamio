// Ce que la Cambuse pose à l'écran (CARAIBES.md, section 3) : bourses, plumes dorées,
// pointillés, « ! », cordes, ombres d'abordage, mèches, lignes de tir, liseré du mutin et
// le perroquet. Six appels de dessin au plus : une géométrie par famille, en exemplaires
// réécrits à chaque image (`begin`, les poses, `end`).

import type { Scene } from '@babylonjs/core/scene';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import '@babylonjs/core/Meshes/thinInstanceMesh';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder';
import { CreateDisc } from '@babylonjs/core/Meshes/Builders/discBuilder';
import { Shape, vertexColorMaterial } from './lowpoly';

const MAX = 96;

class Lot {
  private m = new Float32Array(MAX * 16);
  private c = new Float32Array(MAX * 4);
  private n = 0;
  private tmp = new Matrix();

  constructor(private mesh: Mesh) {
    mesh.isPickable = false;
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.thinInstanceSetBuffer('matrix', this.m, 16, false);
    mesh.thinInstanceSetBuffer('color', this.c, 4, false);
    this.end();
  }

  begin(): void {
    this.n = 0;
  }

  add(pos: Vector3, scale: Vector3, rot: Quaternion, color = '#ffffff', alpha = 1): void {
    if (this.n >= MAX) return;
    Matrix.ComposeToRef(scale, rot, pos, this.tmp);
    this.tmp.copyToArray(this.m, this.n * 16);
    const c = Color3.FromHexString(color);
    this.c.set([c.r, c.g, c.b, alpha], this.n * 4);
    this.n++;
  }

  end(): void {
    this.mesh.thinInstanceCount = this.n;
    this.mesh.setEnabled(this.n > 0);
    if (!this.n) return;
    this.mesh.thinInstanceBufferUpdated('matrix');
    this.mesh.thinInstanceBufferUpdated('color');
  }
}

const FLAT = Quaternion.FromEulerAngles(Math.PI / 2, 0, 0);
const UPX = new Vector3(1, 0, 0);

export class ButinFx {
  private purses: Lot;
  private plumes: Lot;
  private bars: Lot;
  private rings: Lot;
  private discs: Lot;
  private parrot: Mesh;

  constructor(scene: Scene) {
    const lit = vertexColorMaterial(scene, 'butin');
    lit.emissiveColor = new Color3(0.16, 0.13, 0.08);
    const glow = new StandardMaterial('butin-lueur', scene);
    glow.disableLighting = true;
    glow.diffuseColor = Color3.Black();
    glow.emissiveColor = Color3.White();
    glow.backFaceCulling = false;

    // Bourse : sac de toile ventru, col noué d'un lien rouge, grosse pièce devant.
    const b = new Shape();
    b.ball(0.46, { color: '#c9a86a', top: '#e8d2a0', pos: [0, 0.2, 0], scale: [1, 0.86, 1], shade: 0.35 });
    b.cyl(0.14, 0.14, 0.24, 8, { color: '#d8bc84', pos: [0, 0.42, 0] });
    b.cyl(0.06, 0.18, 0.18, 8, { color: '#d8432f', pos: [0, 0.46, 0], shade: 0 });
    b.cyl(0.1, 0.24, 0.12, 8, { color: '#e8d2a0', pos: [0, 0.54, 0] });
    b.cyl(0.05, 0.2, 0.2, 10, { color: '#ffc62e', top: '#ffe58a', pos: [-0.04, 0.22, -0.22], rot: [Math.PI / 2, 0, 0], shade: 0 });
    b.ball(0.12, { color: '#ffd24a', pos: [0.24, 0.05, -0.14], shade: 0 });
    this.purses = new Lot(b.mesh('bourses', scene, lit));

    // Plume dorée : hampe et barbes en amande.
    const p = new Shape();
    p.ball(0.2, { color: '#f0a818', top: '#ffe070', pos: [0, 0.24, 0], scale: [0.55, 2, 0.28], shade: 0.1 });
    p.box(0.022, 0.5, 0.022, { color: '#8a5a10', pos: [0, 0.18, -0.03], shade: 0 });
    this.plumes = new Lot(p.mesh('plumes', scene, lit));

    const box = CreateBox('butin-traits', { size: 1 }, scene);
    box.material = glow;
    this.bars = new Lot(box);
    const ring = CreateTorus('butin-anneaux', { diameter: 1, thickness: 0.09, tessellation: 24 }, scene);
    ring.material = glow;
    this.rings = new Lot(ring);
    const glowFlat = glow.clone('butin-ombre');
    glowFlat.alpha = 0.45;
    const disc = CreateDisc('butin-disques', { radius: 0.5, tessellation: 22 }, scene);
    disc.material = glowFlat;
    this.discs = new Lot(disc);

    // Gros perroquet : corps rouge, ailes bleues et vertes, bec crochu clair.
    const o = new Shape();
    o.ball(0.34, { color: '#c8261c', top: '#f0483a', pos: [0, 0.24, 0], scale: [0.9, 1.25, 0.9] });
    o.ball(0.27, { color: '#d8362a', top: '#ff6a50', pos: [-0.06, 0.54, 0] });
    o.cyl(0.14, 0.02, 0.13, 7, { color: '#f4ecd4', pos: [-0.22, 0.52, 0], rot: [0, 0, 1.9], shade: 0 });
    o.cyl(0.07, 0.01, 0.07, 6, { color: '#3a3028', pos: [-0.22, 0.45, 0], rot: [0, 0, 2.8], shade: 0 });
    for (const z of [-0.11, 0.11]) {
      o.ball(0.08, { color: '#fff8e8', pos: [-0.14, 0.58, z], shade: 0 });
      o.ball(0.042, { color: '#141414', pos: [-0.175, 0.585, z * 1.08], shade: 0 });
    }
    for (const z of [-0.17, 0.17]) {
      o.ball(0.24, { color: '#1f6ab0', top: '#35a0d8', pos: [0.06, 0.24, z], scale: [1.25, 0.95, 0.3] });
      o.ball(0.16, { color: '#3f9a35', top: '#eaa021', pos: [0.02, 0.31, z * 1.12], scale: [1.1, 0.75, 0.3], shade: 0 });
    }
    for (const [i, c] of ['#1f6ab0', '#eaa021', '#d8432f'].entries()) o.box(0.34, 0.035, 0.06, { color: c, pos: [0.22, 0.02 - i * 0.02, (i - 1) * 0.07], rot: [0, (1 - i) * 0.16, -0.75], shade: 0 });
    for (let i = 0; i < 3; i++) o.cyl(0.16, 0.01, 0.05, 6, { color: '#eaa021', pos: [0.0 + i * 0.05, 0.7 - i * 0.02, 0], rot: [0, 0, -0.5 - i * 0.3] });
    for (const z of [-0.07, 0.07]) o.box(0.1, 0.05, 0.04, { color: '#5a4a3a', pos: [-0.02, 0.01, z], shade: 0 });
    this.parrot = o.mesh('perroquet', scene, lit);
    this.parrot.isPickable = false;
    this.parrot.setEnabled(false);
  }

  begin(): void {
    this.purses.begin();
    this.plumes.begin();
    this.bars.begin();
    this.rings.begin();
    this.discs.begin();
    this.parrot.setEnabled(false);
  }

  end(): void {
    this.purses.end();
    this.plumes.end();
    this.bars.end();
    this.rings.end();
    this.discs.end();
  }

  /** Bourse au sol ; `left` : secondes restantes (elle clignote à la fin). */
  purse(x: number, z: number, t: number, left: number): void {
    const pop = Math.min(1, t * 5);
    const hop = t < 0.35 ? Math.sin((t / 0.35) * Math.PI) * 0.5 : Math.abs(Math.sin(t * 4)) * 0.05;
    const k = 1.25 * pop * (left < 1.5 && Math.floor(left * 8) % 2 ? 0.8 : 1);
    this.purses.add(new Vector3(x, 0.02 + hop, z), new Vector3(k, k, k), Quaternion.FromEulerAngles(0, Math.sin(t * 2) * 0.3, 0));
    const pulse = 0.95 + Math.sin(t * 7) * 0.1;
    this.rings.add(new Vector3(x, 0.05, z), new Vector3(pulse, 0.5, pulse), Quaternion.Identity(), '#ffd23a');
    this.discs.add(new Vector3(x, 0.03, z), new Vector3(pulse * 0.95, pulse * 0.95, 1), FLAT, '#ffb020');
    // Scintillement : une petite étoile à quatre branches.
    const s = Math.max(0, Math.sin(t * 5)) * 0.3;
    for (const a of [0, Math.PI / 2]) this.bars.add(new Vector3(x + 0.22, 0.6 + hop, z - 0.2), new Vector3(s, 0.035, 0.035), Quaternion.FromEulerAngles(0, 0, a + t), '#fff4c0');
  }

  /** « ! » doré au-dessus d'un matelot qui lorgne la bourse. */
  alert(x: number, y: number, z: number, t: number): void {
    const b = y + Math.abs(Math.sin(t * 8)) * 0.1;
    this.bars.add(new Vector3(x, b + 0.3, z), new Vector3(0.14, 0.36, 0.08), Quaternion.Identity(), '#ffe23a');
    this.bars.add(new Vector3(x, b, z), new Vector3(0.14, 0.13, 0.08), Quaternion.Identity(), '#ffe23a');
  }

  /** Pointillé au sol, de (x0, z0) à (x1, z1). */
  dashes(x0: number, z0: number, x1: number, z1: number, t: number, color: string, plein = false, width = 0.09): void {
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.1) return;
    const rot = Quaternion.FromEulerAngles(0, -Math.atan2(z1 - z0, x1 - x0), 0);
    const step = plein ? len : 0.34;
    for (let d = plein ? len / 2 : (t * 0.9) % step; d < len; d += step) {
      const u = d / len;
      this.bars.add(new Vector3(x0 + (x1 - x0) * u, 0.05, z0 + (z1 - z0) * u), new Vector3(plein ? len : 0.19, 0.025, width), rot, color);
    }
  }

  plume(x: number, y: number, z: number, i: number): void {
    this.plumes.add(new Vector3(x + 0.05 + i * 0.13, y, z - 0.08 * i), new Vector3(1.1, 1.1, 1.1), Quaternion.FromEulerAngles(0, 0, -0.25 - i * 0.32));
  }

  /** Corde tendue entre deux points. */
  rope(a: Vector3, b: Vector3): void {
    const d = b.subtract(a);
    const len = d.length();
    if (len < 0.05) return;
    const rot = Quaternion.FromUnitVectorsToRef(UPX, d.scale(1 / len), new Quaternion());
    this.bars.add(Vector3.Center(a, b), new Vector3(len, 0.06, 0.06), rot, '#d9b877');
  }

  /** Ombre d'atterrissage (k de 0 à 1). */
  landing(x: number, z: number, k: number): void {
    const d = 0.35 + k * 0.9;
    this.discs.add(new Vector3(x, 0.04, z), new Vector3(d, d, 1), FLAT, '#1a1008');
    this.rings.add(new Vector3(x, 0.05, z), new Vector3(1.3, 0.4, 1.3), Quaternion.Identity(), '#ffe6a0');
  }

  /** Mèche qui raccourcit (k : part restante) et son étincelle. */
  fuse(x: number, y: number, z: number, k: number, t: number): void {
    const len = 0.12 + 0.62 * k;
    this.bars.add(new Vector3(x - 0.37 + len / 2, y, z), new Vector3(len, 0.07, 0.07), Quaternion.Identity(), '#e8d8b0');
    for (let i = 0; i < 3; i++) {
      const s = 0.2 + Math.sin(t * 40 + i) * 0.06;
      this.bars.add(new Vector3(x - 0.37 + len, y, z - 0.01 * i), new Vector3(s, 0.05, 0.05), Quaternion.FromEulerAngles(0, 0, t * 9 + i * 1.05), i ? '#ffb020' : '#fff2a0');
    }
  }

  /** Mutin : liseré bleu aux pieds et serviette blanche brandie. */
  mutin(x: number, z: number, radius: number, head: number, t: number): void {
    const d = radius * 2 + 0.55 + Math.sin(t * 6) * 0.06;
    this.rings.add(new Vector3(x, 0.07, z), new Vector3(d, 1, d), Quaternion.Identity(), '#3fa8ff');
    this.rings.add(new Vector3(x, 0.05, z), new Vector3(d * 0.8, 0.5, d * 0.8), Quaternion.Identity(), '#bfe4ff');
    const wave = Math.sin(t * 9) * 0.25;
    this.bars.add(new Vector3(x, head + 0.3, z - 0.1), new Vector3(0.045, 0.62, 0.045), Quaternion.FromEulerAngles(0, 0, wave), '#8a6a4a');
    for (let i = 0; i < 4; i++) {
      const u = 0.07 + i * 0.11;
      this.bars.add(new Vector3(x + u - wave * 0.6, head + 0.5 + Math.sin(t * 11 - i) * 0.04, z - 0.1), new Vector3(0.12, 0.28, 0.04), Quaternion.FromEulerAngles(0, 0, Math.sin(t * 11 - i) * 0.2), i % 2 ? '#f4f0e4' : '#fffdf4');
    }
  }

  /** Le perroquet, posé ou en vol. */
  bird(pos: Vector3, t: number, flying: boolean): void {
    this.parrot.setEnabled(true);
    this.parrot.position.copyFrom(pos);
    const flap = flying ? Math.sin(t * 22) * 0.25 : Math.sin(t * 3) * 0.04;
    this.parrot.scaling.set(1.15, 1.15 * (1 + flap * 0.25), 1.15 * (1 + (flying ? Math.abs(flap) * 2 : 0)));
    this.parrot.rotation.set(0, 0.35, flap * 0.5);
  }
}
