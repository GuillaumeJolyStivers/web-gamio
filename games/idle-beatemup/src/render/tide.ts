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
// Le volume est un bouillon translucide (alpha par sommet : plus clair là où la
// lumière traverse la lèvre, fondu à l'arrière) dont la surface ondule à chaque
// image, pour qu'on lise toujours les petits ennemis à travers.
// Aucun shader particulier : couleurs par sommet, sans éclairage. Au pire 24
// appels de dessin (vague, écume, garnitures, vapeur, flèches, traces), rien au
// repos ; environ 9 000 triangles, moins de 6 000 en qualité basse.

import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { CreateIcoSphereVertexData } from '@babylonjs/core/Meshes/Builders/icoSphereBuilder';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Shape, vertexColorMaterial, type V3 } from './lowpoly';
import { courbe, nappe, rgb, melange, lisse, cloche, tube, type RGB } from './hero-forme';

/** Profondeur couverte par la vague (le couloir de jeu et un peu plus). */
const Z0 = -3.3;
const Z1 = 2.05;
const SLICES = 36;
/** Points d'une coupe, après lissage du profil. */
const ROWS = 24;
/**
 * Profil de la vague : x depuis le front (vers l'arrière), y, couleur, opacité.
 * La lèvre se recourbe vers -X ; le creux dessous est sombre, la paroi mince du
 * rouleau laisse passer la lumière, le dos s'efface en nappe.
 */
const PROFILE: [number, number, string, number][] = [
  [0.02, 0.0, '#c9761c', 0.85],
  [0.26, 0.09, '#76320a', 0.84],
  [0.36, 0.3, '#94460a', 0.74],
  [0.28, 0.52, '#e58a1c', 0.5],
  [0.07, 0.65, '#ffbe45', 0.68],
  [-0.13, 0.68, '#fff6df', 0.97],
  [-0.05, 0.83, '#fffdf2', 0.97],
  [0.22, 0.93, '#ffe9ae', 0.9],
  [0.56, 0.86, '#f8b63e', 0.68],
  [1.02, 0.59, '#e2911f', 0.6],
  [1.62, 0.3, '#c87618', 0.52],
  [2.25, 0.12, '#b86a18', 0.34],
  [2.85, 0.01, '#b06418', 0],
];
/** Hauteur de la vague (la lèvre culmine vers 1,2 m : les sbires restent lisibles à travers). */
const RISE = 1.22;
/** Coupe lissée, calculée une fois : x, y, couleur et opacité de chaque rang. */
const SECTION = Array.from({ length: ROWS }, (_, i) => {
  const u = i / (ROWS - 1);
  const [x, y] = courbe(PROFILE.map((p) => [p[0], p[1], 0] as V3), u);
  const at = u * (PROFILE.length - 1);
  const k = Math.min(PROFILE.length - 2, Math.floor(at));
  const a = PROFILE[k];
  const b = PROFILE[k + 1];
  return { u, x, y: Math.max(0, y) * RISE, c: melange(rgb(a[2]), rgb(b[2]), at - k), a: a[3] + (b[3] - a[3]) * (at - k) };
});
const FOAM: RGB = [1, 0.98, 0.92];
const CUT = rgb('#ffd27a');
const CUT_BASE = rgb('#8a3e08');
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
  /** Sommets de la vague, réécrits à chaque image (surface qui ondule). */
  private positions = new Float32Array((SLICES + 1) * ROWS * 3 + ROWS * 3 + 3);
  private colors = new Float32Array((SLICES + 1) * ROWS * 4 + ROWS * 4 + 4);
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
    // L'opacité de l'eau, des traces et de la vapeur est portée par les sommets.
    this.water = mat('maree-bouillon', 1);
    this.opaque = mat('maree-ecume', 1);
    this.decal = mat('maree-trace', 0.9);
    this.mist = mat('maree-vapeur', 0.9);
    this.body = this.buildBody();
    this.buildFoam();
    this.buildToppings();
    this.buildArrows();
    this.buildTrails();
    this.buildSteam();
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
    this.wave(swell);
    this.foam.forEach((f, i) => {
      f.position.set(this.x + 0.04 * Math.sin(k * 11 + i * 3), 0.035 * Math.sin(k * 15 + i * 2.4), 0.04 * Math.sin(k * 6 + i * 4));
      f.scaling.y = swell;
    });
    this.toppings.forEach((m, i) => {
      m.position.set(this.x + 0.1 * Math.sin(k * 3 + i * 2), (swell - 1) * 0.6 + 0.05 * Math.sin(k * 7 + i * 2.7), 0.1 * Math.sin(k * 2.3 + i));
    });
    this.steam.forEach((m, i) => {
      const u = (k * 0.55 + i / this.steam.length) % 1;
      const z = Z0 + 0.5 + ((i * 1.9) % (Z1 - Z0 - 0.7));
      m.position.set(this.x + 0.4 + u * 1.1 + 0.12 * Math.sin(k * 2 + i), 1.05 * swell + u * 1.15, z);
      const size = (0.7 + u * 1.1) * (0.5 + 0.5 * h);
      m.scaling.set(size, size * 1.2, size);
      m.visibility = Math.min(1, Math.sin(Math.PI * u) * 2.2) * Math.min(1, h * 1.3);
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
    this.toppings.forEach((m, i) => m.setEnabled(on && (!this.low || i < 2)));
    // En qualité basse : trois volutes au lieu de huit, sans garnitures de rechange.
    this.steam.forEach((m, i) => m.setEnabled(on && (!this.low || i % 3 === 0)));
    if (!on) for (const m of this.arrows) m.setEnabled(false);
  }

  private all(): Mesh[] {
    return [this.body, ...this.foam, ...this.toppings, ...this.steam, ...this.arrows, ...this.trails.map((t) => t.mesh)];
  }

  // --- Modèles -------------------------------------------------------------------

  /**
   * Corps : la coupe lissée balayée sur la profondeur, plus la tranche côté caméra.
   * Les tranches lointaines sont dessinées d'abord (la transparence se trie ainsi).
   */
  private buildBody(): Mesh {
    const indices: number[] = [];
    for (let j = SLICES - 1; j >= 0; j--) {
      for (let i = ROWS - 2; i >= 0; i--) {
        const a = j * ROWS + i;
        const b = a + ROWS;
        indices.push(a, b + 1, b, a, a + 1, b + 1);
      }
    }
    const cap = (SLICES + 1) * ROWS;
    for (let i = 0; i < ROWS - 1; i++) indices.push(cap + ROWS, cap + i + 1, cap + i);
    const mesh = new Mesh('maree-vague', this.scene);
    this.shape(1);
    const vd = new VertexData();
    vd.positions = this.positions;
    vd.colors = this.colors;
    vd.indices = indices;
    vd.applyToMesh(mesh, true);
    mesh.material = this.water;
    mesh.hasVertexAlpha = true;
    mesh.alwaysSelectAsActiveMesh = true;
    this.water.backFaceCulling = false;
    return mesh;
  }

  /** Calcule la surface : houle qui court, veines claires, liseré d'écume. */
  private shape(h: number): void {
    const t = this.time;
    const { positions: p, colors: c } = this;
    let v = 0;
    const put = (x: number, y: number, z: number, col: RGB, a: number) => {
      p.set([x, y, z], v * 3);
      c.set([col[0], col[1], col[2], a], v * 4);
      v++;
    };
    for (let j = 0; j <= SLICES; j++) {
      const z = Z0 + ((Z1 - Z0) * j) / SLICES;
      const top = crest(z) * h;
      const w = wobble(z) + 0.05 * Math.sin(z * 3.7 - t * 6);
      for (const r of SECTION) {
        const ripple = Math.sin(z * 5.2 - t * 8 + r.u * 9) * 0.6 + Math.sin(z * 11 + t * 5 - r.u * 15) * 0.4;
        const calm = lisse(0, 0.12, r.u) * (1 - lisse(0.82, 1, r.u));
        const x = r.x + w * (r.y > 0.05 ? 1 : 0.5) + ripple * 0.022 * calm;
        const y = Math.max(0.012, r.y * top + ripple * 0.028 * calm * Math.min(1, h * 1.5));
        // Veines de courant qui glissent vers l'arrière, et dentelle sur le dos.
        const vein = Math.max(0, Math.sin(z * 4.3 + Math.sin(r.u * 7 - t * 3) * 2.2 + r.u * 5));
        const streak = vein ** 8 * calm;
        const lace = lisse(0.55, 0.95, Math.sin(z * 9 + r.u * 31 - t * 7) * Math.sin(z * 5.3 - r.u * 17 + t * 4) + cloche(r.u - 0.55, 0.14) * 0.55);
        const lip = cloche(r.u - 0.47, 0.07);
        const white = Math.min(1, streak * 0.45 + lace * 0.7 + lip * 0.4);
        const shade = 0.9 + 0.1 * Math.sin(z * 2.2 + t * 2) + 0.06 * ripple;
        const col = melange([r.c[0] * shade, r.c[1] * shade, r.c[2] * shade], FOAM, white);
        put(x, y, z, col, Math.min(0.97, r.a + white * 0.3 * Math.min(1, r.a * 3)));
      }
    }
    // Tranche : on voit dans la soupe, plus dense au fond, avec un liseré clair.
    for (let i = 0; i < ROWS; i++) {
      const r = SECTION[i];
      put(p[i * 3], p[i * 3 + 1], Z0, melange(r.c, CUT, 0.25), r.a * 0.85);
    }
    put(0.75 + wobble(Z0), 0.04, Z0, CUT_BASE, 0.72);
  }

  private wave(h: number): void {
    this.shape(h);
    this.body.updateVerticesData(VertexBuffer.PositionKind, this.positions);
    this.body.updateVerticesData(VertexBuffer.ColorKind, this.colors);
  }

  /** Bulle d'écume : petite sphère, ombrée dessous, reflet dessus. */
  private bubble(s: Shape, d: number, pos: V3, tint: string, squash = 0.85): void {
    s.add(CreateIcoSphereVertexData({ radius: d / 2, subdivisions: d > 0.21 ? 2 : 1, flat: false }), { color: tint, top: '#ffffff', pos, scale: [1, squash, 1], shade: 0.16 }, true);
  }

  /** Écume de la lèvre et du pied, en deux maillages qui tressautent en décalé. */
  private buildFoam(): void {
    for (const half of [0, 1]) {
      const s = new Shape(false);
      for (let j = half; j < 32; j += 2) {
        const z = Z0 + 0.06 + ((Z1 - Z0 - 0.12) * j) / 31;
        const y = crest(z) * RISE;
        const w = wobble(z);
        const n = ((j * 7) % 5) / 5;
        // Grappe au bout de la lèvre : une grosse bulle et ses filles.
        this.bubble(s, 0.17 + n * 0.09, [-0.05 + w, 0.8 * y, z], '#f6e2b4');
        this.bubble(s, 0.09 + n * 0.04, [-0.15 + w, 0.7 * y - n * 0.06, z + 0.09], '#f4dca8');
        this.bubble(s, 0.1, [0.14 + w, 0.92 * y, z - 0.07], '#f8e8c0', 0.7);
        if (j % 4 < 2) this.bubble(s, 0.05, [-0.2 + w - n * 0.12, 0.56 * y - n * 0.2, z - 0.05], '#fff2d0');
        // Mousse au ras du sol : on voit exactement où est le front.
        this.bubble(s, 0.16 + n * 0.08, [0.03 + w * 0.5, 0.035, z], '#f2d9a0', 0.45);
        this.bubble(s, 0.08, [-0.11 + w * 0.5 - n * 0.08, 0.025, z + 0.11], '#fbeac0', 0.5);
      }
      this.foam.push(s.mesh(`maree-ecume${half}`, this.scene, this.opaque));
    }
  }

  /** Garnitures portées par la vague : œuf, rondelle à spirale, ciboule, champignon, algue. */
  private buildToppings(): void {
    /** Point de la surface, à `u` sur la coupe. */
    const at = (z: number, u: number, lift = 0.05): V3 => {
      const r = SECTION[Math.round(u * (ROWS - 1))];
      return [r.x + wobble(z), r.y * crest(z) + lift, z];
    };
    const groups = [new Shape(false), new Shape(false), new Shape(false)];
    // Chaque garniture est inclinée vers la caméra pour se lire de la salle.
    const TILT = -0.55;
    const tilted = (p: V3, x: number, z: number): V3 => [p[0] + x, p[1] - z * Math.sin(TILT), p[2] + z * Math.cos(TILT)];
    const disc = (s: Shape, p: V3, x: number, z: number, lift: number, d: number, th: number, color: string, top = color, sx = 1): void => {
      const c = tilted(p, x, z);
      s.cyl(th, d * 0.94, d, 12, { color, top, pos: [c[0], c[1] + lift, c[2]], rot: [TILT, 0, 0], scale: [sx, 1, 1], shade: 0.08 });
    };
    /** Demi-œuf mollet : blanc, jaune coulant, reflet. */
    const egg = (s: Shape, p: V3): void => {
      disc(s, p, 0, 0, 0, 0.42, 0.11, '#e9dcc0', '#fffdf2', 1.15);
      disc(s, p, 0.01, -0.01, 0.062, 0.23, 0.02, '#f08a10', '#ffb224', 1.1);
      disc(s, p, 0.02, -0.02, 0.076, 0.13, 0.012, '#e86a08');
      disc(s, p, -0.035, 0.035, 0.085, 0.045, 0.008, '#ffe9a0');
    };
    /** Rondelle à bord festonné et spirale rose. */
    const slice = (s: Shape, p: V3): void => {
      disc(s, p, 0, 0, 0, 0.36, 0.07, '#efe4d8', '#fffaf4');
      for (let k = 0; k < 11; k++) disc(s, p, Math.cos(k * 0.571) * 0.175, Math.sin(k * 0.571) * 0.175, 0, 0.085, 0.066, '#efe4d8', '#fffaf4');
      const spiral: V3[] = [];
      for (let k = 0; k <= 14; k++) {
        const a = k * 0.72;
        const rad = 0.018 + k * 0.0085;
        const c = tilted(p, Math.cos(a) * rad, Math.sin(a) * rad);
        spiral.push([c[0], c[1] + 0.047, c[2]]);
      }
      tube(s, spiral, (t) => [0.022 * (1 - 0.3 * t), 0.012], 28, 5, rgb('#e8508a'));
    };
    /** Rondelles de ciboule : anneaux verts, cœur pâle. */
    const scallion = (s: Shape, p: V3): void => {
      for (const [dx, dz, d] of [[0, 0, 0.14], [0.17, 0.12, 0.12], [-0.12, 0.2, 0.11], [0.12, -0.16, 0.09]]) {
        disc(s, p, dx, dz, 0.01, d, 0.07, '#3f8a2a', '#8fca50');
        disc(s, p, dx, dz, 0.047, d * 0.6, 0.01, '#cfe89a');
        disc(s, p, dx, dz, 0.053, d * 0.28, 0.008, '#6a9a3a');
      }
    };
    /** Champignon entaillé en croix : chapeau bombé, lamelles claires. */
    const mushroom = (s: Shape, p: V3): void => {
      s.ball(0.34, { color: '#5a2e14', top: '#b4733c', pos: [p[0], p[1] + 0.02, p[2]], rot: [TILT, 0, 0], scale: [1.05, 0.55, 1], shade: 0.35 });
      disc(s, p, 0, 0, -0.045, 0.3, 0.03, '#c9a272', '#e6c796');
      for (const a of [0.6, -0.95]) {
        s.box(0.2, 0.022, 0.035, { color: '#ecd2a0', pos: [p[0], p[1] + 0.108, p[2] - 0.035], rot: [TILT, a, 0], shade: 0 });
      }
    };
    /** Feuille d'algue gaufrée, dressée dans le bouillon. */
    const nori = (s: Shape, p: V3): void => {
      nappe(s, 6, 6, (i, j) => [p[0] - 0.18 + i * 0.072 + j * 0.02, p[1] - 0.06 + j * 0.085 - i * 0.012, p[2] + Math.sin(i * 1.7 + j) * 0.022 + j * 0.035],
        (_p, i, j) => melange(rgb('#0c1c12'), rgb('#3a6040'), j / 6 + ((i * 7 + j * 3) % 4) * 0.08), { double: true, dedans: (q) => [q[0], q[1], q[2] + 1] });
    };
    const [a, b, c] = groups;
    egg(a, at(-2.35, 0.64));
    slice(a, at(0.1, 0.7, 0.07));
    scallion(a, at(1.25, 0.58));
    nori(a, at(-0.75, 0.66));
    slice(b, at(-1.55, 0.72, 0.07));
    egg(b, at(0.75, 0.75));
    scallion(b, at(-2.8, 0.78));
    mushroom(c, at(-0.15, 0.55, 0.08));
    nori(c, at(1.5, 0.7));
    mushroom(c, at(-2.05, 0.8, 0.06));
    scallion(c, at(-1.05, 0.56));
    groups.forEach((s, i) => this.toppings.push(s.mesh(`maree-garniture${i}`, this.scene, this.opaque)));
  }

  /** Volutes : disques à bord fondu tournés vers la caméra. */
  private buildSteam(): void {
    const s = new Shape(false);
    for (const [dx, dy, r, a] of [[0, 0, 0.36, 0.62], [0.17, 0.2, 0.24, 0.5], [-0.15, 0.3, 0.19, 0.42]]) {
      const seg = 14;
      nappe(s, seg, 3, (i, j) => {
        const t = (i / seg) * Math.PI * 2;
        const rr = r * [0, 0.55, 1][j] * (1 + 0.12 * Math.sin(t * 3 + dx * 20));
        return [dx + Math.cos(t) * rr, dy + Math.sin(t) * rr * 0.9, -dy * 0.1];
      }, [1, 0.97, 0.9], { boucle: true, lustre: 1 - a, dedans: (q) => [q[0], q[1], q[2] + 1] });
    }
    const puff = s.mesh('maree-bouffee', this.scene, this.mist);
    // `nappe` met la même opacité partout : on fond le bord ici.
    const col = puff.getVerticesData(VertexBuffer.ColorKind)!;
    for (let i = 0; i < col.length / 4; i++) {
      const ring = Math.floor((i % 42) / 14);
      col[i * 4 + 3] *= [1, 0.6, 0][ring];
    }
    puff.setVerticesData(VertexBuffer.ColorKind, col);
    puff.hasVertexAlpha = true;
    puff.billboardMode = Mesh.BILLBOARDMODE_ALL;
    for (let i = 0; i < 8; i++) this.steam.push(i ? puff.clone(`maree-bouffee${i}`) : puff);
  }

  /** Flèches d'écume au sol (contour sombre pour les sols clairs). */
  private buildArrows(): void {
    // Chevron pointé vers -X, à plat : un boudin effilé, liseré sombre dessous.
    const chevron = (s: Shape, z: number): void => {
      const pts: V3[] = [[0.3, 0, z - 0.42], [0.02, 0, z - 0.17], [-0.24, 0, z], [0.02, 0, z + 0.17], [0.3, 0, z + 0.42]];
      for (const [w, y, color] of [[0.18, 0.014, '#5a2604'], [0.11, 0.035, '#fff1d0']] as const) {
        const taper = (t: number): [number, number] => [w * (0.35 + 0.65 * Math.sin(Math.PI * t)), 0.008];
        tube(s, pts.map((q) => [q[0], y, q[2]] as V3), taper, 14, 6, rgb(color), { plat: [1, 0, 0] });
      }
      this.bubble(s, 0.09, [-0.4, 0.03, z + 0.1], '#f6e2b4', 0.5);
    };
    for (let i = 0; i < 3; i++) {
      const s = new Shape(false);
      for (const z of [-2.1, -0.6, 0.9]) chevron(s, z);
      this.arrows.push(s.mesh(`maree-fleche${i}`, this.scene, this.opaque));
    }
  }

  /** Flaques à bord fondu et leurs bulles, réutilisées en boucle. */
  private buildTrails(): void {
    for (let n = 0; n < 3; n++) {
      const s = new Shape(false);
      /** Flaque : cœur, pourtour irrégulier, bord transparent. */
      const pool = (x: number, z: number, d: number, y: number, k: number): void => {
        const seg = 11;
        const pos: number[] = [];
        const col: number[] = [];
        const nor: number[] = [];
        const idx: number[] = [];
        const rings: [number, string, number][] = [[0, '#c8842c', 0.42], [0.72, '#b06c1c', 0.55], [1, '#e8b458', 0]];
        for (const [rad, hex, a] of rings) {
          for (let i = 0; i < seg; i++) {
            const t = (i / seg) * Math.PI * 2;
            const r = (d / 2) * rad * (1 + 0.22 * Math.sin(t * 3 + k) + 0.1 * Math.sin(t * 5 + k * 2));
            pos.push(x + Math.cos(t) * r * 1.25, y, z + Math.sin(t) * r * 0.8);
            col.push(...rgb(hex), a);
            nor.push(0, 1, 0);
          }
        }
        for (let j = 0; j < 2; j++) {
          for (let i = 0; i < seg; i++) {
            const a = j * seg + i;
            const b = j * seg + ((i + 1) % seg);
            idx.push(a, b, b + seg, a, b + seg, a + seg);
          }
        }
        s.brut(pos, idx, col, nor);
      };
      for (let i = 0; i < 6; i++) {
        const z = Z0 + 0.5 + i * 0.9 + 0.25 * Math.sin(i * 3 + n * 2);
        const x = 0.35 * Math.sin(i * 2.3 + n * 4);
        const d = 0.95 + 0.35 * Math.sin(i * 1.7 + n);
        pool(x, z, d, 0.006 + i * 0.0006, i + n * 3);
        // Reflet et bulles qui restent.
        s.cyl(0.004, d * 0.22, d * 0.22, 8, { color: '#ffe2a0', pos: [x - d * 0.2, 0.012, z + 0.08], scale: [1.8, 1, 0.35], shade: 0 });
        if (i % 2) this.bubble(s, 0.07, [x + d * 0.35, 0.016, z + Math.sin(i + n) * 0.3], '#f6dca0', 0.5);
      }
      const base = s.mesh(`maree-trace${n}`, this.scene, this.decal);
      base.hasVertexAlpha = true;
      this.decal.backFaceCulling = false;
      this.trails.push({ mesh: base, age: DRY });
      for (let c = 1; n + 3 * c < TRAILS; c++) this.trails.push({ mesh: base.clone(`maree-trace${n}-${c}`), age: DRY });
    }
    // On alterne les trois formes.
    this.trails = [0, 3, 6, 1, 4, 7, 2, 5].map((i) => this.trails[i]);
  }
}
