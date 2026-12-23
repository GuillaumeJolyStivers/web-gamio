// Effets de l'école du sabre : trait de lame, entailles, séparation retardée de la
// cible en tranches rangées (sashimi), ruban de légume, braise sur la lame, gel et
// plateau de service du « Grand plateau ».
//
// Appels de dessin : un seul maillage pour tous les traits, entailles, étincelles et
// givres ; un pour le ruban ; un pour le plateau ; un par cible séparée (au plus
// MAX_SEPARATIONS, et il remplace les 5 ou 6 maillages de l'ennemi retiré).
//
// Découpe étalée : à l'impact, la cible est seulement photographiée (des clones figés
// qui partagent sa géométrie). Les tranches se calculent ensuite par petits bouts
// (BUDGET_MS par image), une cible à la fois, et se gardent en cache par modèle
// d'ennemi et par coupe. Seul le corps est tranché ; bras, jambes et objets tenus
// s'effacent à l'ouverture.
//
//   const sabre = new SabreFx(scene, hero.root);
//   sabre.start(id, durée);             // avec hero.play
//   const coupees = sabre.impact(i, cibles);  // à chaque impact, avant de retirer les vues
//   sabre.update(dt);                   // après hero.update
//   sabre.clear();                      // changement de stage, KO

import type { Scene } from '@babylonjs/core/scene';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Shape } from './lowpoly';
import { materiauEnnemi } from './matiere';
import type { SabreMove } from '../game/moves-sabre';

export interface SabreTarget {
  /** Racine de la vue de l'ennemi (`e.view.root`) : ses maillages sont copiés. */
  root: TransformNode;
  /** Centre du corps (monde). */
  center: Vector3;
  /** Rayon au sol (`def.radius`). */
  radius: number;
  /** Couleurs de la tranche (`def.flesh`, `def.skin`). */
  flesh: string;
  skin: string;
  /** Vaincue par cet impact : elle est séparée en tranches. */
  dead: boolean;
}

type Rgba = [number, number, number, number];
type Arrangement = 'eventail' | 'plateau';

interface Style {
  /** Fenêtres (instants normalisés de l'animation) où la lame laisse un trait. */
  trails: [number, number][];
  /** Plan de coupe (normale dans le plan de l'écran) et nombre de tranches. */
  cut: [number, number];
  slices: number;
  /** La cible s'ouvre plus tard que d'ordinaire : part de la durée du geste. */
  lateAt?: number;
  /** Inclinaisons des entailles sur une cible encore debout, par impact (rad). */
  marks: number[];
  ember?: boolean;
}

const DELAY = 0.15;

const STYLES: Record<SabreMove, Style> = {
  leveeFilets: { trails: [[0.215, 0.33], [0.45, 0.6], [0.745, 0.9]], cut: [0, 1], slices: 4, marks: [0.04, -0.05, 0.02] },
  couteauHuitre: { trails: [[0.36, 0.74]], cut: [1, 0.15], slices: 2, marks: [1.5] },
  attendri: { trails: [[0.27, 0.73]], cut: [0.7, 0.7], slices: 6, marks: [0.8, -0.8, 0.6, -0.6, 1.0, -1.0] },
  ruban: { trails: [[0.22, 0.86]], cut: [0, 1], slices: 6, marks: [0.1, -0.12, 0.08] },
  lamesTransparentes: {
    trails: [[0.175, 0.25], [0.315, 0.39], [0.455, 0.53], [0.595, 0.67], [0.735, 0.81]], cut: [0.9, 0.45], slices: 7,
    marks: [2.0, 2.0, 2.0, 2.0, 2.0],
  },
  trancheTiree: { trails: [[0.43, 0.68]], cut: [0.3, 0.95], slices: 3, marks: [-0.25] },
  misACuit: { trails: [[0.56, 0.9]], cut: [1, 0.1], slices: 5, marks: [-0.15], ember: true },
  courant: { trails: [[0.54, 0.76]], cut: [0, 1], slices: 3, marks: [0.25] },
  // La cible ne tombe qu'une fois la lame rangée.
  couteauAuRepos: { trails: [[0.44, 0.56]], cut: [0.12, 1], slices: 2, lateAt: 0.35, marks: [0.05] },
  grandPlateau: {
    trails: [[0.11, 0.62], [0.76, 0.88]], cut: [1, 0], slices: 3, marks: [0.75, -0.75, 0.05, -1.1, 1.1, 1.57],
  },
};

const MAX_SEPARATIONS = 6;
/** Découpes gardées en mémoire (modèle × coupe) ; la plus ancienne sort. */
const MAX_CACHE = 36;
const MAX_QUADS = 520;
const MAX_QUADS_LOW = 220;
const TRAIL_LIFE = 0.17;
const SEP_LIFE = 1.9;
/** Temps de calcul accordé à la découpe dans une image (ms). */
const BUDGET_MS = 3;
/** Au repos, les tranches : taille, écart entre deux, direction de la face montrée. */
const REST_SCALE = 0.72;
const REST_STEP = 0.44;
const REST_FACE = new Vector3(0.3, 0.52, -0.8).normalize();
const PLATE_COLUMN = 1.55;
/** Un sommet : position, normale, couleur (l'alpha porte le lustre du matériau). */
const STRIDE = 10;
/** Bas et pointe de la lame dans le repère du maillage `knife`. */
const BLADE_IN = new Vector3(0.1, 0.45, 0);
const BLADE_TIP = new Vector3(0.07, 1.58, 0);

const WHITE: Rgba = [1, 1, 1, 0.98];
const STEEL: Rgba = [0.55, 0.82, 1, 0.55];
const EDGE: Rgba = [0.12, 0.34, 0.72, 0.7];
const HOT: Rgba = [1, 0.95, 0.6, 1];
const FIRE: Rgba = [1, 0.45, 0.06, 0.75];
const CHAR: Rgba = [0.6, 0.1, 0.02, 0.7];
const FROST: Rgba = [0.82, 0.95, 1, 0.9];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3;
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const fade = (c: Rgba, a: number): Rgba => [c[0], c[1], c[2], c[3] * a];

// --- Lot de quadrilatères lumineux (un seul maillage) --------------------------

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
    this.mesh = new Mesh('sabre-traits', scene);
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

  quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, ca: Rgba, cb: Rgba, cc: Rgba, cd: Rgba): void {
    if (this.n >= this.cap) return;
    const p = this.n * 12;
    const k = this.n * 16;
    const pts = [a, b, c, d];
    const cols = [ca, cb, cc, cd];
    for (let i = 0; i < 4; i++) {
      this.positions[p + i * 3] = pts[i].x;
      this.positions[p + i * 3 + 1] = pts[i].y;
      this.positions[p + i * 3 + 2] = pts[i].z;
      this.colors.set(cols[i], k + i * 4);
    }
    this.n++;
  }

  /** Trait effilé aux deux bouts, dans le plan de l'écran. */
  line(a: Vector3, b: Vector3, width: number, color: Rgba): void {
    const d = b.subtract(a);
    const len = Math.hypot(d.x, d.y) || 1;
    const side = new Vector3((-d.y / len) * width * 0.5, (d.x / len) * width * 0.5, 0);
    const mid = Vector3.Lerp(a, b, 0.5);
    this.quad(a, mid.add(side), b, mid.subtract(side), color, color, color, color);
  }

  end(): void {
    const on = this.n > 0;
    this.mesh.setEnabled(on);
    if (!on && !this.drawn) return;
    // Les quadrilatères abandonnés sont réduits à un point.
    if (this.drawn > this.n) this.positions.fill(0, this.n * 12, this.drawn * 12);
    this.drawn = this.n;
    this.mesh.updateVerticesData(VertexBuffer.PositionKind, this.positions);
    this.mesh.updateVerticesData(VertexBuffer.ColorKind, this.colors);
  }

  dispose(): void {
    this.mesh.dispose();
  }
}

// --- Découpe d'une cible en tranches -------------------------------------------

/** Sommet : STRIDE nombres. */
type Vert = number[];

/** Un maillage de l'ennemi, tel qu'il était à l'impact. */
interface Source {
  pos: ArrayLike<number>;
  nor: ArrayLike<number>;
  col: ArrayLike<number>;
  idx: ArrayLike<number>;
  world: Matrix;
}

/** Tranches d'un modèle d'ennemi, dans le repère de son corps : calculées une fois. */
interface Geo {
  verts: Float32Array;
  indices: Uint32Array;
  ranges: { first: number; count: number }[];
  normal: Vector3;
  /** Extrémités des traits de coupe. */
  seams: [Vector3, Vector3][];
}

interface Slice {
  first: number;
  count: number;
  cx: number;
  cy: number;
  cz: number;
  /** Place et orientation de repos. */
  to: Vector3;
  rot: Quaternion;
}

interface Separation {
  key: string;
  body: Source[];
  limbs: Source[];
  /** La cible figée, montrée tant que les tranches ne sont pas prêtes et ouvertes. */
  ghosts: AbstractMesh[];
  job: Generator<void, Geo> | null;
  geo: Geo | null;
  mesh: Mesh | null;
  base: Float32Array;
  normals: Float32Array;
  positions: Float32Array;
  nor: Float32Array;
  slices: Slice[];
  /** Bras et jambes : premier sommet (la fin du tableau). */
  limbsAt: number;
  open: boolean;
  t: number;
  delay: number;
  mode: Arrangement;
  order: number;
  cutCount: number;
  cut: Vector3;
  center: Vector3;
  radius: number;
  scale: number;
  flesh: string;
  skin: string;
  /** Segments de coupe affichés avant l'ouverture. */
  lines: [Vector3, Vector3][];
}

function mixVert(a: Vert, b: Vert, t: number): Vert {
  return a.map((v, i) => v + (b[i] - v) * t);
}

/** Garde la part du polygone où `dist` est du signe voulu ; note les points sur le plan. */
function clip(poly: Vert[], n: Vector3, c: number, keep: 1 | -1, seam: Vert[] | null): Vert[] {
  const out: Vert[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = (a[0] * n.x + a[1] * n.y + a[2] * n.z - c) * keep;
    const db = (b[0] * n.x + b[1] * n.y + b[2] * n.z - c) * keep;
    if (da >= 0) out.push(a);
    if (da >= 0 !== db >= 0) {
      const m = mixVert(a, b, da / (da - db));
      out.push(m);
      seam?.push(m);
    }
  }
  return out;
}

/** Enveloppe convexe (chaîne monotone) des points d'une coupe, dans le plan (u, v). */
function hull(pts: [number, number][]): [number, number][] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: [number, number], a: [number, number], b: [number, number]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: [number, number][]) => {
    const h: [number, number][] = [];
    for (const q of list) {
      while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop();
      h.push(q);
    }
    h.pop();
    return h;
  };
  return half(p).concat(half(p.reverse()));
}

const rgbOf = (hex: string): [number, number, number] => {
  const c = Color3.FromHexString(hex);
  return [c.r, c.g, c.b];
};

export class SabreFx {
  private batch: Batch;
  private readonly glow: StandardMaterial;
  private readonly solid: StandardMaterial;
  private knife: AbstractMesh | null = null;
  private move: SabreMove | null = null;
  private time = 0;
  private dur = 1;
  private clock = 0;
  private prevPos = new Vector3();
  private prevRot = new Quaternion();
  private hasPrev = false;
  private samples: { a: Vector3; b: Vector3; born: number; run: number; ember: boolean }[] = [];
  private run = 0;
  private marks: { a: Vector3; b: Vector3; t: number; life: number; delay: number; width: number; ember: boolean }[] = [];
  private frost: { at: Vector3; radius: number; t: number }[] = [];
  private seps: Separation[] = [];
  private cache = new Map<string, Geo>();
  private deadline = 0;
  private spark = false;
  private readonly slicedMat: StandardMaterial;
  private readonly frozenMat: StandardMaterial;
  private veg: { mesh: Mesh; positions: Float32Array; colors: Float32Array; t: number; dur: number; at: Vector3 } | null = null;
  private plate: Mesh | null = null;
  private plateT = -1;
  private plateX = 0;
  private plateZ = 0;
  private plateW = 1;
  private low = false;

  constructor(private scene: Scene, private hero: TransformNode) {
    const glow = new StandardMaterial('sabre-lueur', scene);
    glow.disableLighting = true;
    glow.emissiveColor = Color3.White();
    glow.backFaceCulling = false;
    glow.disableDepthWrite = true;
    glow.fogEnabled = false;
    this.glow = glow;
    const solid = new StandardMaterial('sabre-tranches', scene);
    solid.specularColor = Color3.Black();
    solid.backFaceCulling = false;
    this.solid = solid;
    // Les tranches gardent la matière des ennemis.
    this.slicedMat = materiauEnnemi(scene, 'sabre-chair');
    this.slicedMat.backFaceCulling = false;
    this.frozenMat = materiauEnnemi(scene, 'sabre-givre');
    this.frozenMat.backFaceCulling = false;
    this.frozenMat.emissiveColor = new Color3(0.22, 0.42, 0.62);
    this.frozenMat.diffuseColor = new Color3(0.6, 0.75, 0.9);
    this.batch = new Batch(scene, glow, MAX_QUADS);
  }

  setLowDetail(low: boolean): void {
    if (low === this.low) return;
    this.low = low;
    this.batch.dispose();
    this.batch = new Batch(this.scene, this.glow, low ? MAX_QUADS_LOW : MAX_QUADS);
  }

  /** Un coup commence. `duration` : durée réelle de l'animation (s). */
  start(move: SabreMove, duration: number): void {
    this.move = move;
    this.time = 0;
    this.dur = Math.max(0.1, duration);
    this.hasPrev = false;
    this.dropVeg();
    if (move === 'ruban') this.buildVeg();
  }

  /** Impact `i` du coup en cours. Renvoie les cibles qu'il a découpées lui-même. */
  impact(i: number, targets: SabreTarget[]): Set<SabreTarget> {
    const done = new Set<SabreTarget>();
    const move = this.move;
    if (!move) return done;
    const st = STYLES[move];
    const finale = move === 'grandPlateau' && i >= 5;
    const angle = st.marks[i % st.marks.length];
    let k = 0;
    for (const t of targets) {
      const front = t.center.z - t.radius - 0.12;
      const half = t.radius * 1.5 + 0.3;
      const jitter = move === 'attendri' ? 0.28 : move === 'lamesTransparentes' ? 0.12 : 0;
      const heights = move === 'leveeFilets' ? [0.34, -0.02, -0.4] : null;
      const y = t.center.y + (heights ? heights[i % 3] : (Math.random() - 0.5) * jitter * 2) + (move === 'lamesTransparentes' ? (i - 2) * 0.07 : 0);
      const x = t.center.x + (Math.random() - 0.5) * jitter;
      const reach = move === 'attendri' ? 0.55 : move === 'trancheTiree' ? 1.5 : 1;
      const dx = Math.cos(angle) * half * reach;
      const dy = Math.sin(angle) * half * reach;
      this.marks.push({
        a: new Vector3(x - dx, y - dy, front), b: new Vector3(x + dx, y + dy, front), t: 0,
        life: finale ? 0.3 : move === 'couteauAuRepos' ? 0.6 : 0.34, delay: move === 'attendri' ? 0 : 0.03, width: 0.085,
        ember: !!st.ember,
      });
      if (move === 'grandPlateau' && i === 4) this.frost.push({ at: t.center.clone(), radius: t.radius + 0.35, t: 0 });
      if (t.dead && this.seps.length < MAX_SEPARATIONS && this.capture(t, st, finale ? 'plateau' : 'eventail', k)) {
        done.add(t);
        k++;
      }
    }
    // L'éclair de la lame au repos traverse tout, même à vide.
    if (move === 'couteauAuRepos') {
      const h = this.hero.position;
      this.marks.push({
        a: new Vector3(h.x - 0.4, 1.4, h.z - 0.6), b: new Vector3(h.x + 5.2, 1.52, h.z - 0.6), t: 0, life: 0.5, delay: 0, width: 0.077,
        ember: false,
      });
    }
    if (finale) this.showPlate(Math.max(1, k));
    // La pose de l'impact n'est appliquée qu'après cet appel : l'éclat attend `update`.
    if (move === 'couteauHuitre') this.spark = true;
    return done;
  }

  update(dt: number): void {
    this.clock += dt;
    this.batch.begin();
    if (this.move) {
      this.time += dt;
      const u = this.time / this.dur;
      const st = STYLES[this.move];
      this.sampleBlade(u, st);
      if (st.ember) this.drawEmbers(u);
      if (u >= 1) this.move = null;
    }
    if (this.spark) this.sparkle();
    this.drawTrails();
    this.drawMarks(dt);
    this.drawFrost(dt);
    this.prepare();
    for (let i = this.seps.length - 1; i >= 0; i--) {
      if (!this.animate(this.seps[i], dt)) {
        this.drop(this.seps[i]);
        this.seps.splice(i, 1);
      }
    }
    this.animateVeg(dt);
    this.animatePlate(dt);
    this.batch.end();
  }

  /** Retire tout ce qui est à l'écran. */
  clear(): void {
    this.move = null;
    this.hasPrev = false;
    this.samples.length = 0;
    this.marks.length = 0;
    this.frost.length = 0;
    for (const s of this.seps) this.drop(s);
    this.seps.length = 0;
    this.dropVeg();
    this.plate?.setEnabled(false);
    this.plateT = -1;
    this.batch.begin();
    this.batch.end();
  }

  dispose(): void {
    this.clear();
    this.batch.dispose();
    this.plate?.dispose();
    this.plate = null;
    this.glow.dispose();
    this.solid.dispose();
    this.slicedMat.dispose();
    this.frozenMat.dispose();
    this.cache.clear();
  }

  /** Éclat à la pointe (la charnière saute). */
  private sparkle(): void {
    this.spark = false;
    const world = this.blade();
    if (!world) return;
    const tip = Vector3.TransformCoordinates(BLADE_TIP, world);
    tip.z -= 0.15;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI;
      const r = i % 2 ? 0.22 : 0.42;
      const d = new Vector3(Math.cos(a) * r, Math.sin(a) * r, 0);
      this.marks.push({ a: tip.subtract(d), b: tip.add(d), t: 0, life: 0.3, delay: 0, width: i % 2 ? 0.05 : 0.08, ember: false });
    }
  }

  // --- Lame --------------------------------------------------------------------

  /** Le maillage de la lame est reconstruit quand l'apparence change. */
  private blade(): Matrix | null {
    if (!this.knife || this.knife.isDisposed()) {
      this.knife = this.hero.getChildMeshes(false).find((m) => m.name === 'knifeMesh') ?? null;
    }
    if (!this.knife) return null;
    const chain: TransformNode[] = [];
    for (let n: TransformNode | null = this.knife; n; n = n.parent as TransformNode | null) chain.push(n);
    for (let i = chain.length - 1; i >= 0; i--) chain[i].computeWorldMatrix(true);
    return this.knife.getWorldMatrix();
  }

  private sampleBlade(u: number, st: Style): void {
    const inside = st.trails.findIndex(([a, b]) => u >= a && u <= b);
    const world = this.blade();
    if (!world) return;
    const pos = new Vector3();
    const rot = new Quaternion();
    world.decompose(undefined, rot, pos);
    if (inside >= 0 && this.hasPrev) {
      // La lame peut balayer un quart de tour entre deux images : on reconstitue l'arc.
      const steps = this.low ? 3 : 7;
      const tipNow = Vector3.TransformCoordinates(BLADE_TIP, world);
      const before = Matrix.Compose(Vector3.OneReadOnly, this.prevRot, this.prevPos);
      const moved = Vector3.Distance(tipNow, Vector3.TransformCoordinates(BLADE_TIP, before));
      if (moved > 0.07 && moved < 4) {
        const run = this.run * 10 + inside;
        for (let i = 1; i <= steps; i++) {
          const k = i / steps;
          const m = Matrix.Compose(Vector3.OneReadOnly, Quaternion.Slerp(this.prevRot, rot, k), Vector3.Lerp(this.prevPos, pos, k));
          this.samples.push({
            a: Vector3.TransformCoordinates(BLADE_IN, m), b: Vector3.TransformCoordinates(BLADE_TIP, m),
            born: this.clock - (1 - k) * 0.016, run, ember: !!st.ember,
          });
        }
      }
    } else if (inside < 0) this.run++;
    this.prevPos.copyFrom(pos);
    this.prevRot.copyFrom(rot);
    this.hasPrev = true;
  }

  private drawTrails(): void {
    while (this.samples.length && this.clock - this.samples[0].born > TRAIL_LIFE) this.samples.shift();
    for (let i = 1; i < this.samples.length; i++) {
      const p = this.samples[i - 1];
      const q = this.samples[i];
      if (p.run !== q.run || q.born - p.born > 0.05) continue;
      const kp = (1 - clamp01((this.clock - p.born) / TRAIL_LIFE)) ** 1.3;
      const kq = (1 - clamp01((this.clock - q.born) / TRAIL_LIFE)) ** 1.3;
      // Le trait s'amincit vers la queue.
      const at = (s: typeof p, k: number, x: number) => Vector3.Lerp(s.a, s.b, 1 - (1 - x) * (0.3 + 0.7 * k));
      const band = (from: number, to: number, cf: Rgba, ct: Rgba) =>
        this.batch.quad(at(p, kp, from), at(p, kp, to), at(q, kq, to), at(q, kq, from), fade(cf, kp), fade(ct, kp), fade(ct, kq), fade(cf, kq));
      const halo = q.ember ? FIRE : STEEL;
      const core = q.ember ? HOT : WHITE;
      if (!this.low) band(0.35, 0.82, fade(halo, 0), halo);
      band(0.82, 0.93, halo, core);
      band(0.93, 1.0, core, core);
      if (!this.low) band(1.0, 1.035, q.ember ? CHAR : EDGE, fade(q.ember ? CHAR : EDGE, 0.3));
    }
  }

  private drawMarks(dt: number): void {
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const m = this.marks[i];
      m.t += dt;
      const x = m.t - m.delay;
      if (x < 0) continue;
      if (x >= m.life) {
        this.marks.splice(i, 1);
        continue;
      }
      const grow = easeOut(x / 0.05);
      const thin = 1 - smooth((x - m.life * 0.4) / (m.life * 0.6));
      const b = Vector3.Lerp(m.a, m.b, grow);
      if (!this.low) this.batch.line(m.a, b, m.width * 2.3 * thin, m.ember ? CHAR : EDGE);
      this.batch.line(m.a, b, m.width * thin, m.ember ? HOT : WHITE);
    }
  }

  /** Braises : sur le fil de la lame, et au sol tant qu'elle chauffe. */
  private drawEmbers(u: number): void {
    const world = this.blade();
    if (!world || u < 0.1 || u > 0.94) return;
    const heat = smooth((u - 0.1) / 0.3) * (1 - smooth((u - 0.82) / 0.12));
    const n = this.low ? 5 : 14;
    // Un liseré incandescent le long de la lame.
    const a = Vector3.TransformCoordinates(BLADE_IN, world);
    const b = Vector3.TransformCoordinates(BLADE_TIP, world);
    a.z -= 0.09;
    b.z -= 0.09;
    this.batch.line(a, b, 0.2 * heat, fade(FIRE, 0.6 * heat));
    this.batch.line(a, b, 0.07 * heat, fade(HOT, heat));
    const dot = (p: Vector3, r: number, c: Rgba) =>
      this.batch.quad(p.add(new Vector3(0, r * 1.4, 0)), p.add(new Vector3(r, 0, 0)), p.add(new Vector3(0, -r, 0)), p.add(new Vector3(-r, 0, 0)), c, c, c, c);
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) / n;
      const flick = 0.5 + 0.5 * Math.sin(this.clock * 23 + i * 2.7);
      const at = Vector3.TransformCoordinates(Vector3.Lerp(BLADE_IN, BLADE_TIP, s), world);
      at.z -= 0.1;
      dot(at, (0.02 + 0.035 * flick) * heat, fade(flick > 0.6 ? HOT : FIRE, heat));
      // Escarbilles qui montent.
      const rise = (this.clock * 1.7 + i * 0.37) % 1;
      if (i % 2 === 0) dot(at.add(new Vector3(Math.sin(i * 5 + this.clock * 6) * 0.08, rise * 0.55, 0)), 0.022 * (1 - rise), fade(HOT, heat));
    }
    if (u > 0.56) return;
    // Le lit de braises devant lui.
    const h = this.hero.position;
    const glow = smooth((u - 0.06) / 0.1) * (1 - smooth((u - 0.44) / 0.12));
    for (let i = 0; i < (this.low ? 7 : 18); i++) {
      const at = new Vector3(h.x + 0.85 + ((i * 0.137) % 0.9), 0.05 + 0.03 * (i % 3), h.z - 0.5 - ((i * 0.071) % 0.35));
      const flick = 0.5 + 0.5 * Math.sin(this.clock * 11 + i * 1.9);
      dot(at, 0.075 * glow, flick > 0.55 ? HOT : flick > 0.2 ? FIRE : CHAR);
    }
  }

  private drawFrost(dt: number): void {
    for (let i = this.frost.length - 1; i >= 0; i--) {
      const f = this.frost[i];
      f.t += dt;
      if (f.t > 0.95) {
        this.frost.splice(i, 1);
        continue;
      }
      const grow = easeOut(f.t / 0.18);
      const a = 1 - smooth((f.t - 0.65) / 0.3);
      // Aiguilles de givre au sol.
      const n = this.low ? 6 : 12;
      for (let k = 0; k < n; k++) {
        const ang = (k / n) * Math.PI * 2;
        const r = f.radius * grow * (k % 2 ? 1 : 0.7);
        const c = new Vector3(f.at.x, 0.03, f.at.z);
        const tip = c.add(new Vector3(Math.cos(ang) * r * 1.3, 0, Math.sin(ang) * r));
        const side = new Vector3(-Math.sin(ang) * 0.09, 0, Math.cos(ang) * 0.09);
        this.batch.quad(c, Vector3.Lerp(c, tip, 0.5).add(side), tip, Vector3.Lerp(c, tip, 0.5).subtract(side), fade(FROST, a * 0.5), fade(FROST, a), fade(FROST, a), fade(FROST, a));
      }
      // Éclats qui brillent autour du corps.
      for (let k = 0; k < (this.low ? 3 : 7); k++) {
        const p = new Vector3(f.at.x + Math.cos(k * 2.4) * f.radius, f.at.y + Math.sin(k * 1.7) * 0.6, f.at.z - f.radius);
        const s = 0.11 * a * Math.max(0, Math.sin(f.t * 14 + k * 2));
        this.batch.line(p.add(new Vector3(-s, 0, 0)), p.add(new Vector3(s, 0, 0)), s * 0.35, FROST);
        this.batch.line(p.add(new Vector3(0, -s, 0)), p.add(new Vector3(0, s, 0)), s * 0.35, FROST);
      }
    }
  }

  // --- Tranches ----------------------------------------------------------------

  /** À l'impact : on photographie la cible, sans rien calculer. */
  private capture(target: SabreTarget, st: Style, mode: Arrangement, order: number): boolean {
    const body: Source[] = [];
    const limbs: Source[] = [];
    const ghosts: AbstractMesh[] = [];
    let size = 0;
    for (const mesh of target.root.getChildMeshes(false)) {
      if (!mesh.isEnabled()) continue;
      const pos = mesh.getVerticesData(VertexBuffer.PositionKind);
      const nor = mesh.getVerticesData(VertexBuffer.NormalKind);
      const col = mesh.getVerticesData(VertexBuffer.ColorKind);
      const idx = mesh.getIndices();
      if (!pos || !nor || !col || !idx) continue;
      const world = mesh.computeWorldMatrix(true).clone();
      const src = { pos, nor, col, idx, world };
      if (mesh.parent?.name.endsWith('-body')) {
        body.push(src);
        size += pos.length / 3;
      } else limbs.push(src);
      // Un maillage neuf sur la même géométrie : bien moins cher que `clone`.
      const geometry = (mesh as Mesh).geometry;
      if (geometry) {
        const ghost = new Mesh('sabre-fantome', this.scene);
        geometry.applyToMesh(ghost);
        ghost.hasVertexAlpha = true;
        ghost.isPickable = false;
        ghost.material = mode === 'plateau' ? this.frozenMat : this.slicedMat;
        ghost.freezeWorldMatrix(world);
        ghosts.push(ghost);
      }
    }
    if (!body.length) {
      for (const g of ghosts) g.dispose();
      return false;
    }
    const cut = new Vector3(st.cut[0], st.cut[1], 0).normalize();
    const cutCount = Math.min(this.low ? 3 : 4, st.slices);
    this.seps.push({
      key: `${target.root.name}:${size}:${st.cut}:${cutCount}:${st.ember ? 'braise' : ''}`,
      body, limbs, ghosts, job: null, geo: null, mesh: null,
      base: new Float32Array(), normals: new Float32Array(), positions: new Float32Array(), nor: new Float32Array(),
      slices: [], limbsAt: 0, open: false, t: 0, delay: st.lateAt ? st.lateAt * this.dur : DELAY, mode, order, cutCount, cut,
      center: target.center.clone(), radius: target.radius, scale: target.root.scaling.x,
      flesh: target.flesh, skin: st.ember ? '#8a4a22' : target.skin, lines: [],
    });
    return true;
  }

  /** Avance la découpe en attente, dans la limite du budget ; une mise en scène par image. */
  private prepare(): void {
    this.deadline = performance.now() + BUDGET_MS;
    for (const s of this.seps) {
      if (s.mesh) continue;
      if (performance.now() >= this.deadline) return;
      s.geo ??= this.cache.get(s.key) ?? null;
      if (!s.geo) {
        s.job ??= this.slice(s);
        const step = s.job.next();
        if (!step.done) return;
        s.geo = step.value;
        s.job = null;
        this.cache.set(s.key, s.geo);
        if (this.cache.size > MAX_CACHE) this.cache.delete(this.cache.keys().next().value!);
        // La mise en scène attendra l'image suivante si le budget est entamé.
        if (performance.now() > this.deadline - BUDGET_MS / 2) return;
      }
      this.stage(s, s.geo);
      return;
    }
  }

  private over(): boolean {
    return performance.now() > this.deadline;
  }

  /** Tranche le corps dans son propre repère, en rendant la main quand le temps est pris. */
  private *slice(s: Separation): Generator<void, Geo> {
    // La coupe est pensée à l'écran : on la ramène dans le repère du corps debout.
    const inv = s.body[0].world.clone().invert();
    const n = Vector3.TransformNormal(s.cut, inv).normalize();
    const parts: { data: Float32Array; idx: ArrayLike<number> }[] = [];
    let lo = Infinity;
    let hi = -Infinity;
    for (const src of s.body) {
      const total = src.pos.length / 3;
      const data = new Float32Array(total * STRIDE);
      for (let i = 0; i < total; i++) {
        const o = i * STRIDE;
        for (let c = 0; c < 3; c++) {
          data[o + c] = src.pos[i * 3 + c];
          data[o + 3 + c] = src.nor[i * 3 + c];
        }
        for (let c = 0; c < 4; c++) data[o + 6 + c] = src.col[i * 4 + c];
        const d = data[o] * n.x + data[o + 1] * n.y + data[o + 2] * n.z;
        lo = Math.min(lo, d);
        hi = Math.max(hi, d);
        if (!(i & 511) && this.over()) yield;
      }
      parts.push({ data, idx: src.idx });
    }

    const count = s.cutCount;
    const cuts = Array.from({ length: count - 1 }, (_, i) => lo + ((hi - lo) * (i + 1)) / count);
    // Chaque tranche : d'abord les sommets d'origine qui y tombent, puis ceux des coupes.
    const size = new Array<number>(count).fill(0);
    const tables: { slab: Uint8Array; local: Uint32Array }[] = [];
    for (const part of parts) {
      const total = part.data.length / STRIDE;
      const slab = new Uint8Array(total);
      const local = new Uint32Array(total);
      for (let i = 0; i < total; i++) {
        const o = i * STRIDE;
        const d = part.data[o] * n.x + part.data[o + 1] * n.y + part.data[o + 2] * n.z;
        let k = 0;
        while (k < cuts.length && d > cuts[k]) k++;
        slab[i] = k;
        local[i] = size[k]++;
        if (!(i & 1023) && this.over()) yield;
      }
      tables.push({ slab, local });
    }
    const whole = size.slice();
    const extra: number[][] = Array.from({ length: count }, () => []);
    const faces: number[][] = Array.from({ length: count }, () => []);
    const seams: Vert[][] = cuts.map(() => []);
    const add = (k: number, v: Vert): number => {
      for (let c = 0; c < STRIDE; c++) extra[k].push(v[c]);
      return size[k]++;
    };
    for (let j = 0; j < parts.length; j++) {
      const { slab, local } = tables[j];
      const { data, idx } = parts[j];
      for (let i = 0; i < idx.length; i += 3) {
        if (!(i & 127) && this.over()) yield;
        const i0 = idx[i];
        const i1 = idx[i + 1];
        const i2 = idx[i + 2];
        const a = slab[i0];
        const b = slab[i1];
        const c = slab[i2];
        if (a === b && b === c) {
          faces[a].push(local[i0], local[i1], local[i2]);
          continue;
        }
        const tri = [i0, i1, i2].map((v) => Array.from(data.subarray(v * STRIDE, (v + 1) * STRIDE)));
        for (let k = Math.min(a, b, c); k <= Math.max(a, b, c); k++) {
          let poly = tri;
          if (k > 0) poly = clip(poly, n, cuts[k - 1], 1, null);
          if (k < cuts.length && poly.length) poly = clip(poly, n, cuts[k], -1, seams[k]);
          if (poly.length < 3) continue;
          const ids = poly.map((v) => add(k, v));
          for (let f = 2; f < ids.length; f++) faces[k].push(ids[0], ids[f - 1], ids[f]);
        }
      }
    }
    if (this.over()) yield;

    // Les faces de coupe : peau en couronne, chair au centre.
    const u = Vector3.Cross(n, Math.abs(n.z) < 0.9 ? new Vector3(0, 0, 1) : new Vector3(1, 0, 0)).normalize();
    const w = Vector3.Cross(n, u);
    // Sur l'écran, le trait suit la perpendiculaire à la coupe.
    const along = Vector3.TransformNormal(new Vector3(-s.cut.y, s.cut.x, 0), inv).normalize();
    const skin = rgbOf(s.skin);
    const flesh = rgbOf(s.flesh);
    // Une fine ligne de gras dans une chair qui garde sa vraie couleur.
    const pale = flesh.map((x) => x + (1 - x) * 0.12);
    const gras = flesh.map((x) => x + (1 - x) * 0.55);
    const lines: [Vector3, Vector3][] = [];
    for (let k = 0; k < seams.length; k++) {
      const seam = seams[k];
      if (seam.length < 3) continue;
      const ring = hull(seam.map((v) => [v[0] * u.x + v[1] * u.y + v[2] * u.z, v[0] * w.x + v[1] * w.y + v[2] * w.z]));
      if (ring.length < 3) continue;
      const mu = ring.reduce((t, q) => t + q[0], 0) / ring.length;
      const mv = ring.reduce((t, q) => t + q[1], 0) / ring.length;
      for (const side of [1, -1]) {
        const at = (q: [number, number], shrink: number, color: number[]): number => {
          const a = mu + (q[0] - mu) * shrink;
          const b = mv + (q[1] - mv) * shrink;
          const d = cuts[k] - side * 0.004;
          return add(side > 0 ? k : k + 1, [
            u.x * a + w.x * b + n.x * d, u.y * a + w.y * b + n.y * d, u.z * a + w.z * b + n.z * d,
            n.x * side, n.y * side, n.z * side, color[0], color[1], color[2], 1,
          ]);
        };
        const list = faces[side > 0 ? k : k + 1];
        const centre = at([mu, mv], 1, pale);
        const out = ring.map((q) => at(q, 0.97, skin));
        const inSkin = ring.map((q) => at(q, 0.8, skin));
        const inFlesh = ring.map((q) => at(q, 0.8, flesh));
        const g1 = ring.map((q) => at(q, 0.58, flesh));
        const g2 = ring.map((q) => at(q, 0.5, gras));
        const g3 = ring.map((q) => at(q, 0.42, pale));
        for (let i = 0; i < ring.length; i++) {
          const j = (i + 1) % ring.length;
          list.push(out[i], out[j], inSkin[j], out[i], inSkin[j], inSkin[i], g3[i], g3[j], centre);
          for (const [a, b] of [[inFlesh, g1], [g1, g2], [g2, g3]]) list.push(a[i], a[j], b[j], a[i], b[j], b[i]);
        }
      }
      let min = seam[0];
      let max = seam[0];
      const dot = (v: Vert) => v[0] * along.x + v[1] * along.y + v[2] * along.z;
      for (const v of seam) {
        if (dot(v) < dot(min)) min = v;
        if (dot(v) > dot(max)) max = v;
      }
      lines.push([new Vector3(min[0], min[1], min[2]), new Vector3(max[0], max[1], max[2])]);
    }
    if (this.over()) yield;

    const total = size.reduce((t, x) => t + x, 0);
    const verts = new Float32Array(total * STRIDE);
    const ranges = size.map((c, k) => ({ first: size.slice(0, k).reduce((t, x) => t + x, 0), count: c }));
    for (let j = 0; j < parts.length; j++) {
      const { slab, local } = tables[j];
      const data = parts[j].data;
      for (let i = 0; i < slab.length; i++) {
        verts.set(data.subarray(i * STRIDE, (i + 1) * STRIDE), (ranges[slab[i]].first + local[i]) * STRIDE);
        if (!(i & 1023) && this.over()) yield;
      }
    }
    for (let k = 0; k < count; k++) verts.set(extra[k], (ranges[k].first + whole[k]) * STRIDE);
    if (this.over()) yield;
    const indices = new Uint32Array(faces.reduce((t, f) => t + f.length, 0));
    let f = 0;
    for (let k = 0; k < count; k++) {
      for (const i of faces[k]) indices[f++] = ranges[k].first + i;
      if (this.over()) yield;
    }
    return { verts, indices, ranges: ranges.filter((r) => r.count > 0), normal: n, seams: lines };
  }

  /** Pose les tranches du modèle là où se tenait cette cible (maillage encore caché). */
  private stage(s: Separation, geo: Geo): void {
    const sliced = geo.verts.length / STRIDE;
    const limbVerts = s.limbs.reduce((t, l) => t + l.pos.length / 3, 0);
    const total = sliced + limbVerts;
    const base = new Float32Array(total * 3);
    const normals = new Float32Array(total * 3);
    const colors = new Float32Array(total * 4);
    const indices = new Uint32Array(geo.indices.length + s.limbs.reduce((t, l) => t + l.idx.length, 0));
    const place = (v: number, m: ArrayLike<number>, x: number, y: number, z: number, a: number, b: number, c: number) => {
      const o = v * 3;
      base[o] = x * m[0] + y * m[4] + z * m[8] + m[12];
      base[o + 1] = x * m[1] + y * m[5] + z * m[9] + m[13];
      base[o + 2] = x * m[2] + y * m[6] + z * m[10] + m[14];
      const nx = a * m[0] + b * m[4] + c * m[8];
      const ny = a * m[1] + b * m[5] + c * m[9];
      const nz = a * m[2] + b * m[6] + c * m[10];
      const len = Math.hypot(nx, ny, nz) || 1;
      normals[o] = nx / len;
      normals[o + 1] = ny / len;
      normals[o + 2] = nz / len;
    };
    const world = s.body[0].world;
    const g = geo.verts;
    for (let v = 0; v < sliced; v++) {
      const o = v * STRIDE;
      place(v, world.m, g[o], g[o + 1], g[o + 2], g[o + 3], g[o + 4], g[o + 5]);
      colors[v * 4] = g[o + 6];
      colors[v * 4 + 1] = g[o + 7];
      colors[v * 4 + 2] = g[o + 8];
      colors[v * 4 + 3] = g[o + 9];
    }
    indices.set(geo.indices);
    let v = sliced;
    let f = geo.indices.length;
    for (const l of s.limbs) {
      const count = l.pos.length / 3;
      for (let i = 0; i < count; i++) {
        place(v + i, l.world.m, l.pos[i * 3], l.pos[i * 3 + 1], l.pos[i * 3 + 2], l.nor[i * 3], l.nor[i * 3 + 1], l.nor[i * 3 + 2]);
        for (let c = 0; c < 4; c++) colors[(v + i) * 4 + c] = l.col[i * 4 + c];
      }
      for (let i = 0; i < l.idx.length; i++) indices[f++] = v + l.idx[i];
      v += count;
    }
    s.base = base;
    s.normals = normals;
    s.limbsAt = sliced;
    s.positions = base.slice();
    s.nor = normals.slice();
    s.slices = geo.ranges.map((r) => {
      const min = [Infinity, Infinity, Infinity];
      const max = [-Infinity, -Infinity, -Infinity];
      for (let i = r.first; i < r.first + r.count; i++) {
        for (let c = 0; c < 3; c++) {
          const x = base[i * 3 + c];
          if (x < min[c]) min[c] = x;
          if (x > max[c]) max[c] = x;
        }
      }
      return {
        first: r.first, count: r.count, cx: (min[0] + max[0]) / 2, cy: (min[1] + max[1]) / 2, cz: (min[2] + max[2]) / 2,
        to: new Vector3(), rot: new Quaternion(),
      };
    });
    this.arrange(s);
    const front = s.center.z - s.radius - 0.1;
    s.lines = geo.seams.map(([a, b]) => {
      const p = Vector3.TransformCoordinates(a, world);
      const q = Vector3.TransformCoordinates(b, world);
      p.z = q.z = front;
      const over = q.subtract(p).normalize().scale(0.18);
      return [p.subtract(over), q.add(over)];
    });
    const mesh = new Mesh('sabre-tranches', this.scene);
    const vd = new VertexData();
    vd.positions = s.positions;
    vd.normals = s.nor;
    vd.colors = colors;
    vd.indices = indices;
    vd.applyToMesh(mesh, true);
    mesh.material = s.mode === 'plateau' ? this.frozenMat : this.slicedMat;
    mesh.hasVertexAlpha = true;
    mesh.isPickable = false;
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.setEnabled(false);
    s.mesh = mesh;
  }

  /**
   * Place de repos : une rangée régulière, chaque tranche montrant sa chair, comme
   * sur un plateau de sushis.
   */
  private arrange(s: Separation): void {
    const step = REST_STEP * s.scale;
    const span = step * (s.slices.length - 1);
    const h = this.hero.position;
    const plate = s.mode === 'plateau';
    const back = plate ? s.order >= 3 : s.order % 2 === 1;
    const x0 = plate ? h.x + 1.9 + (s.order % 3) * PLATE_COLUMN - span / 2 : s.center.x - span / 2 + 0.25;
    const z = plate ? h.z + (back ? 0.5 : -0.45) : s.center.z + (back ? 0.55 : -0.2);
    const floor = plate ? (back ? 0.36 : 0.16) : 0.02;
    const p = new Vector3();
    const m = new Matrix();
    s.slices.forEach((sl, i) => {
      // La dernière tranche n'a de face coupée que de l'autre côté.
      const face = i === s.slices.length - 1 && i > 0 ? s.cut.scale(-1) : s.cut;
      Quaternion.FromUnitVectorsToRef(face, REST_FACE, sl.rot);
      sl.rot.toRotationMatrix(m);
      let low = Infinity;
      for (let v = sl.first; v < sl.first + sl.count; v++) {
        p.set(s.base[v * 3] - sl.cx, s.base[v * 3 + 1] - sl.cy, s.base[v * 3 + 2] - sl.cz);
        low = Math.min(low, p.x * m.m[1] + p.y * m.m[5] + p.z * m.m[9]);
      }
      sl.to.set(x0 + i * step, floor - low * REST_SCALE, z);
    });
  }

  private drop(s: Separation): void {
    for (const g of s.ghosts) g.dispose();
    s.ghosts.length = 0;
    s.mesh?.dispose();
  }

  private animate(s: Separation, dt: number): boolean {
    s.t += dt;
    if (!s.open) {
      // Les traits de coupe brillent sur la cible encore entière.
      const k = easeOut(s.t / 0.06);
      for (const [a, b] of s.lines) this.batch.line(a, Vector3.Lerp(a, b, k), 0.05, WHITE);
      // Si le calcul a pris du retard, l'ouverture l'attend.
      if (s.t < s.delay || !s.mesh) return true;
      s.open = true;
      s.delay = s.t;
      for (const g of s.ghosts) g.dispose();
      s.ghosts.length = 0;
      s.mesh.setEnabled(true);
    }
    const mesh = s.mesh!;
    const x = s.t - s.delay;
    const hold = s.mode === 'plateau' ? 0.3 : 0;
    const life = SEP_LIFE + hold + (s.mode === 'plateau' ? 0.6 : 0);
    if (x > life) return false;
    if (s.mode === 'plateau' && x > hold) mesh.material = this.slicedMat;
    const count = s.slices.length;
    // Une fois rangées, les tranches ne bougent plus jusqu'à leur disparition.
    if (x - dt > 0.62 + hold + count * 0.045 && x < life - 0.32) return true;
    // Bras et jambes s'effacent dès l'ouverture.
    if (x - dt < 0.16) {
      const keep = 1 - smooth(x / 0.14);
      for (let o = s.limbsAt * 3; o < s.base.length; o += 3) {
        s.positions[o] = s.center.x + (s.base[o] - s.center.x) * keep;
        s.positions[o + 1] = s.center.y + (s.base[o + 1] - s.center.y) * keep;
        s.positions[o + 2] = s.center.z + (s.base[o + 2] - s.center.z) * keep;
      }
    }
    const q = new Quaternion();
    const m = new Matrix();
    s.slices.forEach((sl, i) => {
      const mid = i - (count - 1) / 2;
      // 1. Elle s'ouvre : chaque tranche glisse le long de la coupe.
      const open = easeOut(x / 0.16);
      let px = sl.cx + s.cut.x * mid * 0.13 * open - s.cut.y * mid * 0.05 * open;
      let py = sl.cy + s.cut.y * mid * 0.13 * open + s.cut.x * mid * 0.05 * open;
      let pz = sl.cz;
      // 2. Elle se range, l'une après l'autre.
      const k = clamp01((x - 0.26 - hold - i * 0.045) / 0.34);
      const e = smooth(k);
      px += (sl.to.x - px) * e;
      py += (sl.to.y - py) * k * k + Math.sin(Math.PI * k) * 0.3;
      pz += (sl.to.z - pz) * e;
      const gone = 1 - smooth((x - (life - 0.3) - i * 0.02) / 0.25);
      const size = (1 + (REST_SCALE - 1) * e) * gone;
      Quaternion.SlerpToRef(Quaternion.Identity(), sl.rot, e, q);
      q.toRotationMatrix(m);
      const r = m.m;
      for (let v = sl.first; v < sl.first + sl.count; v++) {
        const o = v * 3;
        const dx = (s.base[o] - sl.cx) * size;
        const dy = (s.base[o + 1] - sl.cy) * size;
        const dz = (s.base[o + 2] - sl.cz) * size;
        s.positions[o] = px + dx * r[0] + dy * r[4] + dz * r[8];
        s.positions[o + 1] = py + dx * r[1] + dy * r[5] + dz * r[9];
        s.positions[o + 2] = pz + dx * r[2] + dy * r[6] + dz * r[10];
        const a = s.normals[o];
        const b = s.normals[o + 1];
        const c = s.normals[o + 2];
        s.nor[o] = a * r[0] + b * r[4] + c * r[8];
        s.nor[o + 1] = a * r[1] + b * r[5] + c * r[9];
        s.nor[o + 2] = a * r[2] + b * r[6] + c * r[10];
      }
    });
    mesh.updateVerticesData(VertexBuffer.PositionKind, s.positions);
    mesh.updateVerticesData(VertexBuffer.NormalKind, s.nor);
    return true;
  }

  // --- Plateau -----------------------------------------------------------------

  private showPlate(count: number): void {
    if (!this.plate) {
      const s = new Shape(false);
      // Planche de service laquée sur deux pieds, garnie de gingembre et de wasabi.
      s.box(4.9, 0.07, 1.9, { color: '#d9a866', top: '#e8bd7c', pos: [0, 0.115, 0], shade: 0 });
      s.box(4.96, 0.025, 1.96, { color: '#8a2018', pos: [0, 0.083, 0], shade: 0 });
      // Gradin du second rang.
      s.box(4.6, 0.2, 0.75, { color: '#c08c50', top: '#d9a866', pos: [0, 0.25, 0.5], shade: 0 });
      s.box(4.62, 0.03, 0.77, { color: '#8a2018', pos: [0, 0.36, 0.5], shade: 0 });
      for (const x of [-1.8, 1.8]) s.box(0.22, 0.08, 1.6, { color: '#3a1a10', pos: [x, 0.04, 0], shade: 0 });
      for (let i = 0; i < 5; i++) s.cyl(0.02, 0.2, 0.2, 7, { color: '#f4a8b0', pos: [-2.25 + i * 0.035, 0.17 + i * 0.018, -0.55 + i * 0.03], rot: [0.25, 0, 0.2], shade: 0 });
      s.cyl(0.14, 0.02, 0.22, 6, { color: '#7ac048', pos: [-2.2, 0.22, 0.45], shade: 0.1 });
      for (let i = 0; i < 3; i++) s.extrude([[0, 0], [0.09, 0.12], [0, 0.36], [-0.09, 0.12]], 0.015, { color: '#3f8a34', pos: [2.28, 0.16, -0.5 + i * 0.18], rot: [-1.2, 0.4 * (i - 1), -0.5], shade: 0 });
      this.plate = s.mesh('sabre-plateau', this.scene, this.solid);
      this.plate.isPickable = false;
    }
    const h = this.hero.position;
    const columns = Math.min(count, 3);
    this.plateX = h.x + 1.9 + ((columns - 1) * PLATE_COLUMN) / 2;
    // Plus court s'il y a moins de convives.
    this.plateW = (columns * PLATE_COLUMN + 0.35) / 4.96;
    this.plateZ = h.z;
    this.plate.setEnabled(true);
    this.plateT = 0;
  }

  private animatePlate(dt: number): void {
    if (this.plateT < 0 || !this.plate) return;
    this.plateT += dt;
    if (this.plateT > 2.6) {
      this.plate.setEnabled(false);
      this.plateT = -1;
      return;
    }
    const inK = easeOut(this.plateT / 0.22);
    const out = smooth((this.plateT - 2.3) / 0.3);
    this.plate.position.set(this.plateX + (1 - inK) * 3, -out * 0.25, this.plateZ);
    this.plate.scaling.set(this.plateW * (1 - out), 1, 1 - out);
  }

  // --- Ruban de légume ----------------------------------------------------------

  private buildVeg(): void {
    const segs = this.low ? 48 : 120;
    const positions = new Float32Array((segs + 1) * 9);
    const colors = new Float32Array((segs + 1) * 12);
    const indices: number[] = [];
    for (let i = 0; i < segs; i++) {
      for (let r = 0; r < 2; r++) {
        const a = i * 3 + r;
        indices.push(a, a + 1, a + 4, a, a + 4, a + 3);
      }
    }
    for (let i = 0; i <= segs; i++) {
      // Concombre : peau sombre sur un bord, chair claire, liseré vert sur l'autre.
      const c = i % 7 < 2 ? 0.06 : 0;
      colors.set([0.13, 0.45, 0.14, 1, 0.83 - c, 0.95 - c, 0.62 - c, 1, 0.42, 0.72, 0.24, 1], i * 12);
    }
    const mesh = new Mesh('sabre-ruban', this.scene);
    const vd = new VertexData();
    vd.positions = positions;
    vd.colors = colors;
    vd.indices = indices;
    vd.applyToMesh(mesh, true);
    mesh.material = this.glow;
    mesh.hasVertexAlpha = true;
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.isPickable = false;
    mesh.setEnabled(false);
    this.veg = { mesh, positions, colors, t: 0, dur: this.dur, at: this.hero.position.clone() };
  }

  private animateVeg(dt: number): void {
    const v = this.veg;
    if (!v) return;
    v.t += dt;
    const end = v.dur + 0.45;
    if (v.t > end) {
      this.dropVeg();
      return;
    }
    const grow = smooth((v.t / v.dur - 0.22) / 0.56);
    if (grow <= 0) return;
    v.mesh.setEnabled(true);
    const fall = smooth((v.t - v.dur * 0.86) / (end - v.dur * 0.86));
    const segs = v.positions.length / 9 - 1;
    const h = this.hero.position;
    for (let i = 0; i <= segs; i++) {
      const s = (i / segs) * grow;
      const a = s * Math.PI * 6 + 0.6;
      const r = 0.95 + s * 1.15 + fall * 0.5;
      const x = h.x + Math.cos(a) * r;
      const z = h.z + Math.sin(a) * r * 0.75;
      const y = Math.max(0.05, 0.3 + s * 1.55 + Math.sin(a * 3) * 0.05 - fall * (0.9 + s));
      // La largeur vrille le long de la spirale ; les deux bouts sont effilés.
      const w = 0.1 * Math.min(1, Math.min(i, segs - i) / 6 + 0.15) * (1 - fall * 0.5);
      const tilt = Math.sin(a * 1.5) * 0.9;
      for (let k = 0; k < 3; k++) {
        const o = i * 9 + k * 3;
        v.positions[o] = x + Math.cos(a) * Math.sin(tilt) * w * (k - 1);
        v.positions[o + 1] = y + Math.cos(tilt) * w * (k - 1);
        v.positions[o + 2] = z + Math.sin(a) * Math.sin(tilt) * w * (k - 1);
        v.colors[i * 12 + k * 4 + 3] = 1 - smooth((fall - 0.6) / 0.4);
      }
    }
    v.mesh.updateVerticesData(VertexBuffer.PositionKind, v.positions);
    v.mesh.updateVerticesData(VertexBuffer.ColorKind, v.colors);
  }

  private dropVeg(): void {
    this.veg?.mesh.dispose();
    this.veg = null;
  }
}
