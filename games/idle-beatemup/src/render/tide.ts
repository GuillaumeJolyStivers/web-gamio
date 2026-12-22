// La marée de bouillon (région 2) : PARTIE VISUELLE SEULEMENT. Une vague low-poly qui
// traverse le couloir vers -X, avec crête mousseuse, vapeur, garnitures qui flottent,
// flèches d'écume pendant l'annonce et traces mouillées qui sèchent. La logique
// (moment, position du front, dégâts, recul) reste au jeu : voir ENNEMIS.md.
//
//   const tide = new Tide(scene);
//   tide.announce(heroX + 8, 2);   // « Marée ! » : le bouillon gonfle à droite, 2 s
//   tide.setFront(x);              // à chaque image du passage, x décroissant
//   tide.setFront(null);           // la vague retombe (les traces sèchent seules)
//   tide.update(dt);               // à chaque image, toujours
//   tide.setLowDetail(low);        // sans vapeur ni garnitures animées
//   tide.dispose();
//
// Aucun shader particulier : couleurs par sommet, sans éclairage. Au pire 17
// appels de dessin (vague, mousse, garnitures, vapeur, traces), rien au repos.

import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Shape, vertexColorMaterial } from './lowpoly';

/** Profondeur couverte par la vague (le couloir de jeu et un peu plus). */
const Z0 = -3.3;
const Z1 = 2.05;
const SLICES = 14;
/** Profil de la vague : x depuis le front (vers l'arrière), y, couleur. Crête vers -X. */
const PROFILE: [number, number, string][] = [
  [0.1, 0.01, '#a85414'],
  [0.34, 0.3, '#c87020'],
  [0.26, 0.6, '#e89830'],
  [-0.08, 0.74, '#fff4d8'],
  [0.2, 0.92, '#fff8e8'],
  [0.56, 0.84, '#f4bc50'],
  [1.0, 0.52, '#e09830'],
  [1.7, 0.2, '#c87820'],
  [2.5, 0.01, '#b06818'],
];
const TRAILS = 8;
/** Distance entre deux traces, et durée de séchage (s). */
const TRAIL_STEP = 1.35;
const DRY = 4.5;
/** Retombée de la vague (s). */
const FALL = 0.35;

interface Trail {
  mesh: Mesh;
  age: number;
}

/** Hauteur relative de la vague selon la profondeur : ondulée, plus basse aux bouts. */
function crest(z: number): number {
  const u = (z - Z0) / (Z1 - Z0);
  const ends = Math.min(1, 0.42 + Math.min(u, 1 - u) * 5);
  return ends * (1 + 0.13 * Math.sin(z * 2.9) + 0.07 * Math.sin(z * 6.7 + 1));
}

/** Avancée ou retrait du front selon la profondeur. */
const wobble = (z: number): number => 0.14 * Math.sin(z * 2.1 + 0.6) + 0.07 * Math.sin(z * 5.3);

export class Tide {
  private water: StandardMaterial;
  private opaque: StandardMaterial;
  private decal: StandardMaterial;
  private mist: StandardMaterial;
  private body: Mesh;
  private foam: Mesh[] = [];
  private toppings: Mesh[] = [];
  private steam: Mesh[] = [];
  private arrows: Mesh[] = [];
  private trails: Trail[] = [];
  private nextTrail = 0;
  private lastDrop = Infinity;
  private time = 0;
  private low = false;
  private phase: 'off' | 'announce' | 'run' | 'fall' = 'off';
  /** Temps écoulé dans la phase, et durée de l'annonce. */
  private t = 0;
  private duration = 2;
  private x = 0;

  constructor(private scene: Scene) {
    const mat = (name: string, alpha: number): StandardMaterial => {
      const m = vertexColorMaterial(scene, name);
      m.disableLighting = true;
      m.emissiveColor = Color3.White();
      m.alpha = alpha;
      return m;
    };
    this.water = mat('maree-bouillon', 0.84);
    this.opaque = mat('maree-ecume', 1);
    this.decal = mat('maree-trace', 0.55);
    this.mist = mat('maree-vapeur', 0.22);
    this.body = this.buildBody();
    this.buildFoam();
    this.buildToppings();
    this.buildArrows();
    this.buildTrails();
    const puff = new Shape(false).ball(0.5, { color: '#fff8ec', shade: 0.1 }).mesh('maree-bouffee', scene, this.mist);
    for (let i = 0; i < 4; i++) this.steam.push(i ? puff.clone(`maree-bouffee${i}`) : puff);
    for (const m of this.all()) {
      m.isPickable = false;
      m.setEnabled(false);
    }
  }

  /** Une marée est-elle visible (annonce, passage ou retombée) ? Hors traces. */
  get active(): boolean {
    return this.phase !== 'off';
  }

  /**
   * Annonce : le bouillon gonfle en `x` (à placer au bord droit de l'écran, environ
   * `heroX + 8` en paysage et `heroX + 4.5` en portrait) et des flèches d'écume filent
   * vers la gauche pendant `duration` secondes.
   */
  announce(x: number, duration = 2): void {
    this.phase = 'announce';
    this.t = 0;
    this.duration = Math.max(0.1, duration);
    this.x = x;
    this.show(true);
    for (const a of this.arrows) a.setEnabled(true);
    this.place();
  }

  /** Position du front d'écume (le bord gauche de la vague), ou `null` : elle retombe. */
  setFront(x: number | null): void {
    if (x === null) {
      if (this.phase === 'off' || this.phase === 'fall') return;
      this.phase = 'fall';
      this.t = 0;
      this.lastDrop = Infinity;
      for (const a of this.arrows) a.setEnabled(false);
      return;
    }
    if (this.phase !== 'run') {
      this.phase = 'run';
      this.t = 0;
      this.lastDrop = Infinity;
      this.show(true);
      for (const a of this.arrows) a.setEnabled(false);
    }
    this.x = x;
    // Traces laissées derrière la vague, tous les TRAIL_STEP mètres.
    const back = x + 2.1;
    if (this.lastDrop === Infinity) this.lastDrop = back + TRAIL_STEP;
    while (this.lastDrop - back >= TRAIL_STEP) {
      this.lastDrop -= TRAIL_STEP;
      this.drop(this.lastDrop);
    }
    this.place();
  }

  update(dt: number): void {
    this.time += dt;
    for (const tr of this.trails) {
      if (tr.age >= DRY) continue;
      tr.age += dt;
      const left = 1 - tr.age / DRY;
      if (left <= 0) tr.mesh.setEnabled(false);
      else {
        tr.mesh.visibility = Math.min(1, left * 1.6);
        tr.mesh.scaling.set(0.75 + 0.25 * left, 1, 0.8 + 0.2 * left);
      }
    }
    if (this.phase === 'off') return;
    this.t += dt;
    if (this.phase === 'fall' && this.t >= FALL) {
      this.phase = 'off';
      this.show(false);
      return;
    }
    this.place();
  }

  setLowDetail(low: boolean): void {
    this.low = low;
    if (this.phase !== 'off') this.show(true);
  }

  dispose(): void {
    for (const m of this.all()) m.dispose();
    for (const m of [this.water, this.opaque, this.decal, this.mist]) m.dispose();
  }

  // --- Animation -----------------------------------------------------------------

  private place(): void {
    const k = this.time;
    let h = 1;
    if (this.phase === 'announce') {
      const u = Math.min(1, this.t / this.duration);
      h = 0.18 + 0.55 * u * u + 0.05 * Math.sin(k * 22) * u;
      // Les flèches s'allument l'une après l'autre, vers la gauche.
      this.arrows.forEach((a, i) => {
        a.position.x = this.x - 1.6 - i * 1.7 - ((k * 1.5) % 0.5);
        a.visibility = 0.35 + 0.65 * Math.max(0, Math.sin(k * 9 - i * 1.3));
      });
    } else if (this.phase === 'fall') h = 1 - this.t / FALL;
    else h = Math.min(1, 0.7 + this.t * 2);
    const swell = h * (1 + 0.07 * Math.sin(k * 13));
    this.body.position.x = this.x;
    this.body.scaling.y = swell;
    this.foam.forEach((f, i) => {
      f.position.set(this.x + 0.04 * Math.sin(k * 11 + i * 3), 0.035 * Math.sin(k * 15 + i * 2.4), 0.04 * Math.sin(k * 6 + i * 4));
      f.scaling.y = swell;
    });
    this.toppings.forEach((m, i) => {
      m.position.set(this.x + 0.12 * Math.sin(k * 3 + i * 2), (swell - 1) * 0.5 + 0.08 * Math.sin(k * 7 + i * 2.7), 0.1 * Math.sin(k * 2.3 + i));
      m.rotation.x = 0.04 * Math.sin(k * 5 + i * 3);
    });
    this.steam.forEach((m, i) => {
      const u = (k * 0.9 + i / this.steam.length) % 1;
      const z = Z0 + 0.7 + ((i * 2.45) % (Z1 - Z0 - 1));
      m.position.set(this.x + 0.3 + u * 0.9, 0.75 * swell + u * 0.95, z);
      m.scaling.setAll(Math.sin(Math.PI * u) * (0.55 + u) * h);
    });
  }

  private drop(x: number): void {
    const tr = this.trails[this.nextTrail];
    this.nextTrail = (this.nextTrail + 1) % this.trails.length;
    tr.age = 0;
    tr.mesh.position.set(x, 0, 0);
    tr.mesh.visibility = 1;
    tr.mesh.scaling.set(1, 1, 1);
    tr.mesh.setEnabled(true);
  }

  private show(on: boolean): void {
    this.body.setEnabled(on);
    for (const m of this.foam) m.setEnabled(on);
    for (const m of this.toppings) m.setEnabled(on);
    for (const m of this.steam) m.setEnabled(on && !this.low);
    if (!on) for (const m of this.arrows) m.setEnabled(false);
  }

  private all(): Mesh[] {
    return [this.body, ...this.foam, ...this.toppings, ...this.steam, ...this.arrows, ...this.trails.map((t) => t.mesh)];
  }

  // --- Modèles -------------------------------------------------------------------

  /** Corps : le profil extrudé sur la profondeur, à facettes, ombrage cuit. */
  private buildBody(): Mesh {
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    const rgb = PROFILE.map((p) => Color3.FromHexString(p[2]));
    const point = (i: number, j: number): [number, number, number] => {
      const z = Z0 + ((Z1 - Z0) * j) / SLICES;
      const [px, py] = PROFILE[i];
      return [px + wobble(z) * (py > 0.05 ? 1 : 0.5), Math.max(0.01, py * crest(z)), z];
    };
    const tri = (a: [number, number], b: [number, number], c: [number, number], light: number): void => {
      for (const [i, j] of [a, b, c]) {
        const p = point(i, j);
        indices.push(positions.length / 3);
        positions.push(...p);
        const col = rgb[i];
        colors.push(col.r * light, col.g * light, col.b * light, 1);
      }
    };
    const n = PROFILE.length;
    for (let j = 0; j < SLICES; j++) {
      for (let i = 0; i < n - 1; i++) {
        // Facettes alternées : on lit le relief sans éclairage.
        const k = (i + j) % 2 ? 1 : 0.9;
        tri([i, j], [i + 1, j + 1], [i + 1, j], k);
        tri([i, j], [i, j + 1], [i + 1, j + 1], k * 0.95);
      }
    }
    // Tranche côté caméra.
    for (let i = 1; i < n - 1; i++) tri([0, 0], [i + 1, 0], [i, 0], 0.82);
    const vd = new VertexData();
    vd.positions = positions;
    vd.indices = indices;
    vd.colors = colors;
    const normals: number[] = [];
    VertexData.ComputeNormals(positions, indices, normals);
    vd.normals = normals;
    const mesh = new Mesh('maree-vague', this.scene);
    vd.applyToMesh(mesh);
    mesh.material = this.water;
    this.water.backFaceCulling = false;
    return mesh;
  }

  /** Mousse de la crête et du pied, en deux maillages qui tressautent en décalé. */
  private buildFoam(): void {
    for (const half of [0, 1]) {
      const s = new Shape(false);
      for (let j = half; j < 22; j += 2) {
        const z = Z0 + 0.1 + ((Z1 - Z0 - 0.2) * j) / 21;
        const y = crest(z);
        const d = 0.2 + ((j * 7) % 5) * 0.028;
        s.ball(d, { color: '#f4e4c0', top: '#ffffff', pos: [0.02 + wobble(z), 0.82 * y, z], shade: 0.18 });
        s.ball(d * 0.7, { color: '#f4e4c0', top: '#ffffff', pos: [0.26 + wobble(z), 0.92 * y, z + 0.12], shade: 0.18 });
        // Liseré au ras du sol : on voit exactement où est le front.
        s.ball(d * 0.95, { color: '#fff4dc', top: '#ffffff', pos: [0.02 + wobble(z) * 0.5, 0.04, z], scale: [1, 0.45, 1.25], shade: 0.1 });
      }
      this.foam.push(s.mesh(`maree-mousse${half}`, this.scene, this.opaque));
    }
  }

  /** Garnitures portées par la vague : œuf, rondelle à spirale, ciboule, champignon, algue. */
  private buildToppings(): void {
    const at = (z: number, x: number): [number, number, number] => {
      const i = x < 0.8 ? 0.86 : x < 1.1 ? 0.56 : 0.34;
      return [x + wobble(z), i * crest(z), z];
    };
    const a = new Shape(false);
    const b = new Shape(false);
    const egg = (s: Shape, p: [number, number, number]): void => {
      s.ball(0.38, { color: '#f4ecd8', top: '#ffffff', pos: p, scale: [1, 0.55, 0.8], shade: 0.15 });
      s.ball(0.19, { color: '#f89010', top: '#ffc830', pos: [p[0] - 0.02, p[1] + 0.09, p[2] - 0.03], scale: [1, 0.6, 1], shade: 0 });
    };
    const slice = (s: Shape, p: [number, number, number]): void => {
      s.cyl(0.07, 0.38, 0.38, 10, { color: '#fffaf4', pos: p, rot: [-0.5, 0, 0.3], shade: 0 });
      s.cyl(0.075, 0.22, 0.22, 8, { color: '#e8508a', pos: [p[0], p[1] + 0.006, p[2] - 0.004], rot: [-0.5, 0, 0.3], shade: 0 });
      s.cyl(0.08, 0.1, 0.1, 8, { color: '#fffaf4', pos: [p[0], p[1] + 0.01, p[2] - 0.008], rot: [-0.5, 0, 0.3], shade: 0 });
    };
    const scallion = (s: Shape, p: [number, number, number]): void => {
      for (const [dx, dz] of [[0, 0], [0.18, 0.14], [-0.1, 0.22]]) {
        s.cyl(0.08, 0.14, 0.14, 8, { color: '#4f9a32', top: '#a8d870', pos: [p[0] + dx, p[1], p[2] + dz], rot: [-0.4, 0, dx], shade: 0 });
        s.cyl(0.085, 0.06, 0.06, 6, { color: '#e8f4c8', pos: [p[0] + dx, p[1] + 0.004, p[2] + dz], rot: [-0.4, 0, dx], shade: 0 });
      }
    };
    egg(a, at(-2.2, 0.7));
    slice(a, at(0.1, 1.0));
    scallion(a, at(1.2, 0.75));
    a.box(0.32, 0.03, 0.4, { color: '#10241a', top: '#2a5238', pos: at(-0.7, 1.45), rot: [0.3, 0.6, 0.25] });
    slice(b, at(-1.5, 1.2));
    egg(b, at(0.7, 1.35));
    scallion(b, at(-2.8, 1.1));
    b.ball(0.34, { color: '#6a3a1c', top: '#b87a44', pos: at(-0.2, 0.62), scale: [1, 0.5, 1] });
    this.toppings.push(a.mesh('maree-garniture0', this.scene, this.opaque), b.mesh('maree-garniture1', this.scene, this.opaque));
  }

  /** Flèches d'écume au sol (contour sombre pour les sols clairs). */
  private buildArrows(): void {
    // Chevron pointé vers -X, à plat : deux branches.
    const chevron = (s: Shape, z: number, w: number, y: number, color: string): void => {
      for (const k of [-1, 1]) s.box(0.62 + w, 0.012, w, { color, pos: [0, y, z + k * 0.2], rot: [0, -k * 0.72, 0], shade: 0 });
    };
    for (let i = 0; i < 3; i++) {
      const s = new Shape(false);
      for (const z of [-2.1, -0.6, 0.9]) {
        chevron(s, z, 0.26, 0.014, '#6a3408');
        chevron(s, z, 0.14, 0.028, '#fff4d8');
      }
      this.arrows.push(s.mesh(`maree-fleche${i}`, this.scene, this.opaque));
    }
  }

  /** Flaques irrégulières et leurs bulles, réutilisées en boucle. */
  private buildTrails(): void {
    for (let n = 0; n < 3; n++) {
      const s = new Shape(false);
      for (let i = 0; i < 6; i++) {
        const z = Z0 + 0.5 + i * 0.9 + 0.25 * Math.sin(i * 3 + n * 2);
        const x = 0.35 * Math.sin(i * 2.3 + n * 4);
        const d = 0.85 + 0.35 * Math.sin(i * 1.7 + n);
        s.cyl(0.004, d, d, 9, { color: '#b87424', pos: [x, 0.006 + i * 0.0006, z], scale: [1.25, 1, 0.8], shade: 0 });
        s.cyl(0.004, d * 0.4, d * 0.4, 7, { color: '#e8b860', pos: [x - d * 0.2, 0.012, z + 0.06], shade: 0 });
        for (let k = 0; k < 2; k++) {
          s.cyl(0.005, 0.09, 0.09, 6, { color: '#fff8e8', pos: [x + d * (k - 0.4) * 0.8, 0.018, z + Math.sin(i + k * 3 + n) * 0.3], shade: 0 });
        }
      }
      const base = s.mesh(`maree-trace${n}`, this.scene, this.decal);
      this.trails.push({ mesh: base, age: DRY });
      for (let c = 1; n + 3 * c < TRAILS; c++) this.trails.push({ mesh: base.clone(`maree-trace${n}-${c}`), age: DRY });
    }
    // On alterne les trois formes.
    this.trails = [0, 3, 6, 1, 4, 7, 2, 5].map((i) => this.trails[i]);
  }
}
