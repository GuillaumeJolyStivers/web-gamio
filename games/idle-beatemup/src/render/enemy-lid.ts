// Couvercle mobile des ennemis à carapace (`EnemyDef.lid`) : géométrie et animation.
//
// Un seul maillage en plus : la valve haute, qui pivote autour de sa charnière. Les
// fissures, les éclats et les étoiles d'étourdissement vivent dans ce même maillage
// (réduits à un point tant qu'ils ne servent pas). La chair qui s'aplatit et les yeux
// dans la fente sont des sommets du corps, déplacés seulement pendant le mouvement.
// Sans appel à `set`, `hit` ou `rupture`, la géométrie reste partagée entre exemplaires.

import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Shape, type V3 } from './lowpoly';
import type { EnemyDef, LidDef } from '../content/types';

/** Nombre de sommets que `Shape.mesh` produira (les pièces à facettes sont dépliées). */
function sommets(s: Shape): number {
  const pieces = (s as unknown as { parts: { positions: number[]; indices: number[]; normals: number[] | null }[] }).parts;
  return pieces.reduce((n, p) => n + (p.normals ? p.positions.length / 3 : p.indices.length), 0);
}

/** Étendue [début, fin) d'un groupe de sommets. */
type Plage = [number, number];

interface Meta {
  pos: Float32Array;
  nor: Float32Array;
  /** Corps : chair [0, chair), base fixe, puis yeux de la fente. Couvercle : voir plages. */
  chair: number;
  yeux: Plage;
  fissures: Plage[];
  eclats: Plage[];
}

const metas = new Map<string, Meta>();

const turned = (turn: number, p: V3): V3 => [p[0] * Math.cos(turn) + p[2] * Math.sin(turn), p[1], -p[0] * Math.sin(turn) + p[2] * Math.cos(turn)];

/** Réduit une plage de sommets à un point (invisible). */
function replier(pos: Float32Array, [a, b]: Plage, c: V3): void {
  for (let i = a; i < b; i++) pos.set(c, i * 3);
}

/** Corps complet d'un ennemi à couvercle : chair (def.body), base fixe et yeux. */
export function construireCorps(s: Shape, def: EnemyDef): void {
  const lid = def.lid!;
  const turn = def.hull?.turn ?? 0;
  def.body(s);
  const chair = sommets(s);
  const ajout = (build?: (s: Shape) => void): number => {
    if (build) {
      const part = new Shape();
      build(part);
      part.turn(turn);
      s.append(part);
    }
    return sommets(s);
  };
  const base = ajout(lid.base);
  const fin = ajout(lid.eyes);
  metas.set(`${def.id}:body`, { pos: new Float32Array(0), nor: new Float32Array(0), chair, yeux: [base, fin], fissures: [], eclats: [] });
}

const ECLATS = 16;

/** Petit éclat à quatre faces, de rayon 1. */
function eclat(s: Shape, couleur: string, plat: number): void {
  const p: V3[] = [[1, 0, 0], [-0.5, plat, 0.8], [-0.5, plat, -0.8], [-0.3, -plat, 0]];
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const nor: number[] = [];
  const n = (h: number) => parseInt(couleur.slice(1 + h * 2, 3 + h * 2), 16) / 255;
  for (const [i, f] of [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]].entries()) {
    for (const v of f) {
      pos.push(...p[v]);
      col.push(n(0), n(1), n(2), 0.35);
      nor.push(...[[0, 1, 0], [0.4, -0.4, 0.8], [0.4, -0.4, -0.8], [-1, 0, 0]][i]);
      idx.push(idx.length);
    }
  }
  s.brut(pos, idx, col, nor);
}

/** Valve mobile, ses fissures et ses éclats. */
export function construireCouvercle(s: Shape, def: EnemyDef): void {
  const lid = def.lid!;
  lid.build(s);
  const fissures: Plage[] = [];
  for (const f of lid.cracks ?? []) {
    const a = sommets(s);
    f(s);
    fissures.push([a, sommets(s)]);
  }
  const eclats: Plage[] = [];
  if (lid.chips) {
    for (let i = 0; i < ECLATS; i++) {
      const a = sommets(s);
      // Morceaux de coque, paillettes de nacre, gouttes de jus.
      eclat(s, lid.chips[i < 6 ? 0 : i < 11 ? 1 : 2], i < 6 ? 0.25 : 0.7);
      eclats.push([a, sommets(s)]);
    }
  }
  metas.set(`${def.id}:lid`, { pos: new Float32Array(0), nor: new Float32Array(0), chair: 0, yeux: [0, 0], fissures, eclats });
}

/** Une fois le gabarit créé : mémorise sa forme complète, puis replie ce qui est caché. */
export function finir(tpl: Mesh, def: EnemyDef, piece: 'body' | 'lid'): void {
  const m = metas.get(`${def.id}:${piece}`)!;
  m.pos = new Float32Array(tpl.getVerticesData(VertexBuffer.PositionKind)!);
  m.nor = new Float32Array(tpl.getVerticesData(VertexBuffer.NormalKind)!);
  const cache = m.pos.slice();
  if (piece === 'body') replier(cache, m.yeux, [0, 0.1, 0]);
  else for (const p of [...m.fissures, ...m.eclats]) replier(cache, p, [0.6, 0, 0]);
  tpl.setVerticesData(VertexBuffer.PositionKind, cache, false);
}

interface Eclat {
  p: V3;
  v: V3;
  r: number;
  vie: number;
  duree: number;
  phase: number;
}

/** Ce que le couvercle impose au reste du squelette. */
export interface PoseCouvercle {
  /** 0 posture normale, 1 fermé : fige le dandinement. */
  still: number;
  /** 0 debout, 1 posé au sol. */
  sink: number;
  /** 0 bras sortis, 1 rentrés. */
  arms: number;
  lean: number;
  yaw: number;
  roll: number;
  dx: number;
}

const lisse = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a || 1)));
  return t * t * (3 - 2 * t);
};

export class LidRig {
  /** 0 ouvert, 1 fermé. */
  value = 0;
  private target = 0;
  private dur = 0.7;
  private cracks = 0;
  private shake = 0;
  private stun = 0;
  private stunDur = 0;
  /** Temps depuis la fin d'une réouverture normale (petit air satisfait). */
  private ravie = 9;
  private t = 0;
  private angle: number;
  private eclats: Eclat[] = [];
  private unique = false;
  private corpsFait = -1;
  private bodyPos: Float32Array | null = null;
  private bodyNor: Float32Array | null = null;
  private lidPos: Float32Array | null = null;
  private lidDirty = false;
  private actif = false;

  constructor(
    private def: EnemyDef,
    private bodyMesh: Mesh,
    private lidMesh: Mesh,
    pivot: TransformNode,
  ) {
    const d = this.data;
    const turn = def.hull?.turn ?? 0;
    pivot.position.set(...turned(turn, d.hinge));
    pivot.rotation.y = turn;
    this.angle = d.open;
    lidMesh.rotation.z = d.open;
    lidMesh.alwaysSelectAsActiveMesh = true;
    for (let i = 0; i < ECLATS; i++) this.eclats.push({ p: [0, 0, 0], v: [0, 0, 0], r: 0, vie: 0, duree: 0, phase: i });
  }

  private get data(): LidDef {
    return this.def.lid!;
  }

  set(target: number, duration = target > this.value ? 0.7 : 1.4): void {
    const t = Math.min(1, Math.max(0, target));
    // Une nouvelle fermeture repart d'une coquille intacte.
    if (t > this.value && this.value < 0.05) this.montrerFissures(0);
    this.target = t;
    this.dur = Math.max(0.05, duration);
    this.stun = 0;
  }

  hit(): void {
    this.shake = 1;
    this.montrerFissures(this.cracks + 1);
    const [x, y] = this.data.spark;
    const z = (Math.random() - 0.5) * this.data.width;
    this.jaillir(6, 16, [x, y, z], 1.6, 0.035);
    this.jaillir(0, 2, [x, y, z], 1.1, 0.07);
  }

  rupture(stun = 3): void {
    this.target = 0;
    this.dur = 0.18;
    this.stun = this.stunDur = stun;
    this.shake = 1.6;
    this.montrerFissures(this.data.cracks?.length ?? 0);
    const [x, y] = this.data.spark;
    this.jaillir(0, 6, [x * 0.6, y + 0.1, 0], 3, 0.14);
    this.jaillir(6, 16, [x, y, 0], 2.6, 0.055);
  }

  private jaillir(de: number, a: number, p: V3, force: number, r: number): void {
    if (!this.data.chips) return;
    for (let i = de; i < a; i++) {
      const e = this.eclats[i];
      const ang = Math.random() * Math.PI * 2;
      e.p = [p[0] + (Math.random() - 0.5) * 0.15, p[1] + Math.random() * 0.08, p[2] + (Math.random() - 0.5) * 0.3];
      e.v = [Math.cos(ang) * force * 0.7 + force * 0.25, force * (0.5 + Math.random() * 0.8), Math.sin(ang) * force * 0.7];
      e.r = r * (0.7 + Math.random() * 0.6) * this.data.size;
      e.vie = e.duree = 0.55 + Math.random() * 0.35;
    }
  }

  private rendreUnique(): void {
    if (this.unique) return;
    this.unique = true;
    const body = metas.get(`${this.def.id}:body`)!;
    const lid = metas.get(`${this.def.id}:lid`)!;
    for (const [mesh, meta] of [[this.bodyMesh, body], [this.lidMesh, lid]] as const) {
      const pos = new Float32Array(mesh.getVerticesData(VertexBuffer.PositionKind)!);
      mesh.makeGeometryUnique();
      mesh.setVerticesData(VertexBuffer.PositionKind, pos, true);
      mesh.setVerticesData(VertexBuffer.NormalKind, meta.nor.slice(), true);
      if (mesh === this.bodyMesh) {
        this.bodyPos = pos.slice();
        this.bodyNor = meta.nor.slice();
      } else this.lidPos = pos.slice();
    }
  }

  private montrerFissures(n: number): void {
    const max = this.data.cracks?.length ?? 0;
    n = Math.min(max, Math.max(0, n));
    if (n === this.cracks) return;
    this.rendreUnique();
    const lid = metas.get(`${this.def.id}:lid`)!;
    lid.fissures.forEach(([a, b], k) => {
      if (k < n) this.lidPos!.set(lid.pos.subarray(a * 3, b * 3), a * 3);
      else replier(this.lidPos!, [a, b], [0.6, 0, 0]);
    });
    this.cracks = n;
    this.lidDirty = true;
  }

  /** Aplatit la chair et fait paraître les yeux dans la fente. */
  private deformer(m: number, yeux: number): void {
    const code = Math.round(m * 200) * 1000 + Math.round(yeux * 100);
    if (code === this.corpsFait) return;
    this.rendreUnique();
    this.corpsFait = code;
    const body = metas.get(`${this.def.id}:body`)!;
    const q = this.data.squash;
    const turn = this.def.hull?.turn ?? 0;
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    const pos = this.bodyPos!;
    const nor = this.bodyNor!;
    const sx = 1 + (q.sx - 1) * m;
    const sy = 1 + (q.sy - 1) * m;
    const sz = 1 + (q.sz - 1) * m;
    for (let i = 0; i < body.chair * 3; i += 3) {
      // Retour dans le repère d'avant le pivot, écrasement, puis pivot.
      const x = (body.pos[i] * c - body.pos[i + 2] * s) * sx;
      const z = (body.pos[i] * s + body.pos[i + 2] * c) * sz;
      pos[i] = x * c + z * s;
      pos[i + 1] = q.floor + (body.pos[i + 1] - q.floor) * sy;
      pos[i + 2] = -x * s + z * c;
      const nx = (body.nor[i] * c - body.nor[i + 2] * s) / sx;
      const nz = (body.nor[i] * s + body.nor[i + 2] * c) / sz;
      const ny = body.nor[i + 1] / sy;
      const l = Math.hypot(nx, ny, nz) || 1;
      nor[i] = (nx * c + nz * s) / l;
      nor[i + 1] = ny / l;
      nor[i + 2] = (-nx * s + nz * c) / l;
    }
    // Les yeux s'ouvrent comme deux fentes, à partir d'une ligne.
    const [a, b] = body.yeux;
    if (yeux <= 0) replier(pos, body.yeux, [0, 0.1, 0]);
    else {
      let cy = 0;
      for (let i = a; i < b; i++) cy += body.pos[i * 3 + 1] / (b - a);
      for (let i = a; i < b; i++) pos.set([body.pos[i * 3], cy + (body.pos[i * 3 + 1] - cy) * yeux, body.pos[i * 3 + 2]], i * 3);
    }
    this.bodyMesh.updateVerticesData(VertexBuffer.PositionKind, pos);
    this.bodyMesh.updateVerticesData(VertexBuffer.NormalKind, nor);
  }

  /** Place les éclats (repère du corps avant pivot) dans le repère de la valve. */
  private animerEclats(dt: number): void {
    if (!this.data.chips) return;
    let actif = false;
    const etoiles = this.stun > 0 && this.stunDur - this.stun > 0.5;
    for (let i = 0; i < ECLATS; i++) {
      const e = this.eclats[i];
      // Les paillettes 6 à 10 tournent en ronde au-dessus de la tête étourdie.
      const etoile = etoiles && i >= 6 && i < 11;
      if (e.vie > 0 || etoile) actif = true;
    }
    // Une dernière passe après le dernier éclat, pour tout replier.
    if (!actif && !this.lidDirty && !this.actif) return;
    this.actif = actif;
    if (actif) this.rendreUnique();
    if (!this.lidPos) return;
    const lid = metas.get(`${this.def.id}:lid`)!;
    const h = this.data.hinge;
    const ca = Math.cos(-this.angle);
    const sa = Math.sin(-this.angle);
    for (let i = 0; i < ECLATS; i++) {
      const e = this.eclats[i];
      let p = e.p;
      let r = 0;
      let spin = 0;
      if (etoiles && i >= 6 && i < 11) {
        const u = this.t * 4 + ((i - 6) * Math.PI * 2) / 5;
        p = [Math.cos(u) * this.data.width * 0.34, this.data.head + Math.sin(u * 2) * 0.07, Math.sin(u) * this.data.width * 0.42];
        r = 0.13 * this.data.size * Math.min(1, this.stun * 2);
        spin = this.t * 9 + i;
      } else if (e.vie > 0) {
        e.vie = Math.max(0, e.vie - dt);
        e.v[1] -= 9 * dt;
        for (let k = 0; k < 3; k++) e.p[k] += e.v[k] * dt;
        if (e.p[1] < this.data.ground) {
          e.p[1] = this.data.ground;
          e.v = [e.v[0] * 0.5, -e.v[1] * 0.3, e.v[2] * 0.5];
        }
        p = e.p;
        r = e.r * Math.min(1, (e.vie / e.duree) * 2.5);
        spin = (e.duree - e.vie) * 11 + e.phase;
      }
      const [a, b] = lid.eclats[i];
      const cs = Math.cos(spin);
      const sn = Math.sin(spin);
      for (let v = a; v < b; v++) {
        const ox = lid.pos[v * 3] * r;
        const oy = lid.pos[v * 3 + 1] * r;
        const oz = lid.pos[v * 3 + 2] * r;
        const x = p[0] - h[0] + ox * cs - oz * sn;
        const y = p[1] - h[1] + oy * cs + ox * sn * 0.5;
        this.lidPos.set([x * ca - y * sa, x * sa + y * ca, p[2] - h[2] + ox * sn + oz * cs], v * 3);
      }
    }
    this.lidMesh.updateVerticesData(VertexBuffer.PositionKind, this.lidPos);
    this.lidDirty = false;
  }

  update(dt: number): PoseCouvercle {
    const d = this.data;
    this.t += dt;
    const avant = this.value;
    const step = dt / this.dur;
    if (this.value !== this.target) this.value = this.target > this.value ? Math.min(this.target, this.value + step) : Math.max(this.target, this.value - step);
    const v = this.value;
    const ferme = this.target > avant || (this.target === v && this.target > 0.5);
    if (ferme && avant < 0.86 && v >= 0.86) {
      // Claquement : secousse, giclée de jus et poussière de nacre.
      this.shake = 1;
      const [x, y] = d.spark;
      this.jaillir(6, 11, [x, y, 0], 2, 0.06);
      this.jaillir(11, 16, [x + 0.1, y - 0.05, 0], 2.6, 0.09);
    }
    if (!ferme && avant > 0 && v === 0 && this.stun <= 0 && this.dur > 0.5) this.ravie = 0;
    this.ravie += dt;
    this.shake = Math.max(0, this.shake - dt * 3.2);
    this.stun = Math.max(0, this.stun - dt);

    // Angle de la valve.
    let angle: number;
    if (this.stun > 0) {
      // Éjectée en grand, elle rebondit puis pend, avant de revenir.
      const x = this.stunDur - this.stun;
      const jet = 0.55 * Math.exp(-x * 2.2) * Math.cos(x * 9) + 0.22 * lisse(0, 0.3, x) * (1 - lisse(this.stunDur - 0.6, this.stunDur, x));
      angle = d.open + jet;
    } else if (ferme) {
      if (v < 0.3) angle = d.open;
      else if (v < 0.7) angle = d.open + 0.22 * Math.sin(((v - 0.3) / 0.4) * (Math.PI / 2));
      else if (v < 0.86) angle = d.open + 0.22 + (d.closed - d.open - 0.22) * ((v - 0.7) / 0.16) ** 2.4;
      else angle = d.closed + 0.14 * Math.sin((Math.PI * (v - 0.86)) / 0.14);
    } else angle = d.closed + (d.open - d.closed) * lisse(0, 0.5, 1 - v);
    // Tremblement de temps en temps quand elle est close.
    const tic = v > 0.99 ? Math.max(0, Math.sin(this.t * 2.3)) ** 24 : 0;
    const vib = Math.sin(this.t * 60) * (this.shake * 0.07 + tic * 0.035);
    this.angle = angle + Math.abs(vib);
    this.lidMesh.rotation.z = this.angle;

    // La chair se tasse avant le claquement, et regonfle pendant que la valve se lève.
    const m = ferme ? lisse(0.3, 0.76, v) : lisse(0.35, 0.95, v);
    const yeux = lisse(0.9, 1, v);
    if (v > 0 || this.corpsFait >= 0) this.deformer(m, yeux);
    this.animerEclats(dt);

    // Regard méprisant avant de se fermer ; air satisfait en rouvrant.
    const mepris = ferme && this.target !== v ? Math.sin(Math.PI * Math.min(1, v / 0.34)) : 0;
    const content = this.ravie < 1.2 ? Math.sin((this.ravie / 1.2) * Math.PI) : 0;
    const sonne = this.stun > 0 ? Math.min(1, this.stun * 2) * Math.min(1, (this.stunDur - this.stun) * 4) : 0;
    return {
      still: m,
      sink: ferme ? lisse(0.32, 0.78, v) : lisse(0.2, 0.85, v),
      arms: ferme ? lisse(0.26, 0.68, v) : lisse(0.3, 0.8, v),
      lean: -0.22 * mepris - 0.12 * content + 0.16 * sonne * Math.sin(this.t * 3.1),
      yaw: -0.35 * mepris + 0.16 * content * Math.sin(this.ravie * 9),
      roll: 0.24 * sonne * Math.sin(this.t * 4.6),
      dx: vib * 0.6 + 0.09 * sonne * Math.sin(this.t * 4.6 + 1.6),
    };
  }
}
