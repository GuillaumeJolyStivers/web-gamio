// Fabrique de modèles low-poly : on empile des primitives (boîtes, prismes, boules
// arrondies, extrusions), chacune avec sa couleur et un léger dégradé vertical,
// puis tout est fusionné en UN maillage à couleurs par sommet. Chaque pièce a son
// ombrage : LISSE (normales partagées) pour les formes rondes, PLAT pour les
// arêtes franches (lames, boîtes, planches). Pas d'asset externe.

import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { CreateBoxVertexData } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCylinderVertexData } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreateIcoSphereVertexData } from '@babylonjs/core/Meshes/Builders/icoSphereBuilder';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';

export type V3 = [number, number, number];

export interface PartOpts {
  color: string;
  /** Couleur du haut de la pièce (dégradé vertical), sinon `color` partout. */
  top?: string;
  pos?: V3;
  rot?: V3;
  scale?: V3;
  /** Assombrissement du bas de la pièce (0 = aucun), faux ombrage d'occlusion. */
  shade?: number;
  /** Force l'ombrage lisse (true) ou à facettes (false). */
  smooth?: boolean;
}

interface Part {
  positions: number[];
  indices: number[];
  colors: number[];
  /** Normales propres à la pièce (ombrage lisse) ; absentes = facettes plates. */
  normals: number[] | null;
}

function rgb(hex: string): [number, number, number] {
  const c = Color3.FromHexString(hex);
  return [c.r, c.g, c.b];
}

export class Shape {
  private parts: Part[] = [];

  /**
   * `fine` : tessellation augmentée (personnages). `false` pour les morceaux,
   * particules et décors, qui se contentent du lissage.
   */
  constructor(private fine = true) {}

  add(vd: VertexData, o: PartOpts, smooth = false): this {
    const pos = Array.from(vd.positions ?? []);
    const idx = Array.from(vd.indices ?? []);
    // Dégradé calculé dans l'espace local de la pièce (avant transformation).
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 1; i < pos.length; i += 3) {
      minY = Math.min(minY, pos[i]);
      maxY = Math.max(maxY, pos[i]);
    }
    const span = maxY - minY || 1;
    const a = rgb(o.color);
    const b = rgb(o.top ?? o.color);
    const shade = o.shade ?? 0.22;
    const colors: number[] = [];
    for (let i = 0; i < pos.length; i += 3) {
      const t = (pos[i + 1] - minY) / span;
      const k = 1 - shade * (1 - t);
      colors.push((a[0] + (b[0] - a[0]) * t) * k, (a[1] + (b[1] - a[1]) * t) * k, (a[2] + (b[2] - a[2]) * t) * k, 1);
    }
    const [sx, sy, sz] = o.scale ?? [1, 1, 1];
    const [rx, ry, rz] = o.rot ?? [0, 0, 0];
    const [px, py, pz] = o.pos ?? [0, 0, 0];
    const m = Matrix.Compose(new Vector3(sx, sy, sz), Quaternion.FromEulerAngles(rx, ry, rz), new Vector3(px, py, pz));
    const v = Vector3.Zero();
    for (let i = 0; i < pos.length; i += 3) {
      Vector3.TransformCoordinatesFromFloatsToRef(pos[i], pos[i + 1], pos[i + 2], m, v);
      pos[i] = v.x;
      pos[i + 1] = v.y;
      pos[i + 2] = v.z;
    }
    // Une échelle négative retournerait les faces : on inverse alors l'ordre.
    if (sx * sy * sz < 0) {
      for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    }
    let normals: number[] | null = null;
    if ((o.smooth ?? smooth) && vd.normals) {
      // Les normales suivent l'inverse transposée (échelles non uniformes).
      const nm = Matrix.Transpose(Matrix.Invert(m));
      normals = Array.from(vd.normals);
      for (let i = 0; i < normals.length; i += 3) {
        Vector3.TransformNormalFromFloatsToRef(normals[i], normals[i + 1], normals[i + 2], nm, v);
        v.normalize();
        normals[i] = v.x;
        normals[i + 1] = v.y;
        normals[i + 2] = v.z;
      }
    }
    this.parts.push({ positions: pos, indices: idx, colors, normals });
    return this;
  }

  /** Pivote tout ce qui est déjà empilé autour de l'axe vertical (+X vers +Z si angle < 0). */
  turn(angle: number): this {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    for (const p of this.parts) {
      for (const a of [p.positions, p.normals]) {
        if (!a) continue;
        for (let i = 0; i < a.length; i += 3) {
          const x = a[i];
          const z = a[i + 2];
          a[i] = x * c + z * s;
          a[i + 2] = -x * s + z * c;
        }
      }
    }
    return this;
  }

  box(w: number, h: number, d: number, o: PartOpts): this {
    return this.add(CreateBoxVertexData({ width: w, height: h, depth: d }), o);
  }

  /** Prisme / tronc de cône. À partir de 6 côtés il est traité comme un rond (lissé). */
  cyl(h: number, dTop: number, dBottom: number, tess: number, o: PartOpts): this {
    const round = tess >= 6;
    let t = tess;
    if (round && this.fine) {
      const d = Math.max(dTop, dBottom) * Math.max(Math.abs(o.scale?.[0] ?? 1), Math.abs(o.scale?.[2] ?? 1));
      t = Math.max(tess, d < 0.1 ? 8 : d < 0.3 ? 12 : d < 0.7 ? 16 : 20);
    }
    return this.add(CreateCylinderVertexData({ height: h, diameterTop: dTop, diameterBottom: dBottom, tessellation: t }), o, round);
  }

  /** Boule lisse (icosphère : 20 n² faces, n choisi selon la taille). */
  ball(d: number, o: PartOpts): this {
    const size = d * Math.max(...(o.scale ?? [1, 1, 1]).map(Math.abs));
    const n = !this.fine ? 2 : size < 0.11 ? 2 : size < 0.45 ? 3 : size < 1.2 ? 4 : 5;
    return this.add(CreateIcoSphereVertexData({ radius: d / 2, subdivisions: n, flat: false }), o, true);
  }

  /** Boîte aux arêtes arrondies (rayon `r`), lissée : gants, mains, chaussures, têtes. */
  rbox(w: number, h: number, d: number, r: number, o: PartOpts): this {
    const half = [w / 2, h / 2, d / 2];
    const rad = Math.min(r, ...half);
    const big = this.fine && Math.max(w, h, d) > 0.24;
    const samples = half.map((k) => {
      const c = k - rad;
      return big ? [-k, -k + rad * 0.45, -c, c, k - rad * 0.45, k] : [-k, -c, c, k];
    });
    const positions: number[] = [];
    const normals: number[] = [];
    const indices: number[] = [];
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis + 1) % 3;
      const v = (axis + 2) % 3;
      for (const sign of [-1, 1]) {
        const first = positions.length / 3;
        const nu = samples[u].length;
        for (const b of samples[v]) {
          for (const a of samples[u]) {
            const p = [0, 0, 0];
            p[axis] = sign * half[axis];
            p[u] = a;
            p[v] = b;
            const q = p.map((x, i) => Math.max(-(half[i] - rad), Math.min(half[i] - rad, x)));
            const n = p.map((x, i) => x - q[i]);
            const len = Math.hypot(n[0], n[1], n[2]) || 1;
            positions.push(...q.map((x, i) => x + (n[i] / len) * rad));
            normals.push(...n.map((x) => x / len));
          }
        }
        for (let j = 0; j < samples[v].length - 1; j++) {
          for (let i = 0; i < nu - 1; i++) {
            const a = first + j * nu + i;
            // Sens de Babylon : produit vectoriel des arêtes vers l'intérieur.
            if (sign > 0) indices.push(a, a + nu + 1, a + 1, a, a + nu, a + nu + 1);
            else indices.push(a, a + 1, a + nu + 1, a, a + nu + 1, a + nu);
          }
        }
      }
    }
    const vd = new VertexData();
    vd.positions = positions;
    vd.normals = normals;
    vd.indices = indices;
    return this.add(vd, o, true);
  }

  /**
   * Extrusion d'un contour convexe (x, y) sur l'épaisseur `depth` (axe Z).
   * Sert aux lames, feuilles, panneaux découpés.
   */
  extrude(points: [number, number][], depth: number, o: PartOpts): this {
    const n = points.length;
    const pos: number[] = [];
    const idx: number[] = [];
    const hz = depth / 2;
    for (const [x, y] of points) pos.push(x, y, -hz);
    for (const [x, y] of points) pos.push(x, y, hz);
    for (let i = 1; i < n - 1; i++) {
      idx.push(0, i + 1, i); // face avant (z-)
      idx.push(n, n + i, n + i + 1); // face arrière (z+)
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      idx.push(i, j, n + j, i, n + j, n + i);
    }
    // Contour donné dans le sens direct : on retourne les triangles (faces vers l'extérieur).
    let area = 0;
    for (let i = 0; i < n; i++) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[(i + 1) % n];
      area += x0 * y1 - x1 * y0;
    }
    if (area > 0) {
      for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    }
    const vd = new VertexData();
    vd.positions = pos;
    vd.indices = idx;
    return this.add(vd, o);
  }

  /**
   * Cuit un éclairage fixe dans les couleurs : `light` donne la lumière reçue selon
   * la normale. Réservé au décor mat et immobile, dessiné ensuite sans éclairage.
   */
  bake(light: (nx: number, ny: number, nz: number) => [number, number, number]): this {
    for (const p of this.parts) {
      let normals = p.normals;
      if (!normals) {
        normals = [];
        VertexData.ComputeNormals(p.positions, p.indices, normals);
      }
      for (let i = 0; i < p.positions.length / 3; i++) {
        const k = light(normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]);
        for (let c = 0; c < 3; c++) p.colors[i * 4 + c] *= k[c];
      }
    }
    return this;
  }

  /**
   * Repasse sur chaque sommet : position, normale et couleur [r, g, b, a] modifiable
   * (éclairage peint du décor, voir decor-lumiere.ts).
   */
  peindre(f: (x: number, y: number, z: number, nx: number, ny: number, nz: number, c: number[]) => void): this {
    const c = [0, 0, 0, 0];
    for (const p of this.parts) {
      let n = p.normals;
      if (!n) {
        n = [];
        VertexData.ComputeNormals(p.positions, p.indices, n);
      }
      for (let i = 0; i < p.positions.length / 3; i++) {
        for (let k = 0; k < 4; k++) c[k] = p.colors[i * 4 + k];
        f(p.positions[i * 3], p.positions[i * 3 + 1], p.positions[i * 3 + 2], n[i * 3], n[i * 3 + 1], n[i * 3 + 2], c);
        for (let k = 0; k < 4; k++) p.colors[i * 4 + k] = c[k];
      }
    }
    return this;
  }

  /** Ajoute les pièces d'une autre forme (ex. parties lumineuses, après `bake`). */
  append(other: Shape): this {
    for (const p of other.parts) this.parts.push(p);
    return this;
  }

  /**
   * Pièce déjà sculptée : positions, couleurs RVBA et normales par sommet, posées
   * telles quelles (sert au héros, voir hero-forme.ts).
   */
  brut(positions: number[], indices: number[], colors: number[], normals: number[]): this {
    this.parts.push({ positions, indices, colors, normals });
    return this;
  }

  /** Nombre de pièces empilées : repère pour `lustrer`. */
  get taille(): number {
    return this.parts.length;
  }

  /**
   * Note le lustre (0 = mat, 1 = très brillant) des pièces empilées depuis `depuis`
   * dans l'alpha des couleurs, que lit le matériau du héros. Les pièces à facettes
   * sont d'abord dépliées pour que `mesh` ne perde pas cette valeur.
   */
  lustrer(v: number, depuis = 0): this {
    for (const p of this.parts.slice(depuis)) {
      if (!p.normals) {
        const pos: number[] = [];
        const col: number[] = [];
        const idx: number[] = [];
        for (const i of p.indices) {
          pos.push(p.positions[i * 3], p.positions[i * 3 + 1], p.positions[i * 3 + 2]);
          col.push(p.colors[i * 4], p.colors[i * 4 + 1], p.colors[i * 4 + 2], 1);
          idx.push(idx.length);
        }
        const nor: number[] = [];
        VertexData.ComputeNormals(pos, idx, nor);
        p.positions = pos;
        p.colors = col;
        p.indices = idx;
        p.normals = nor;
      }
      for (let i = 3; i < p.colors.length; i += 4) p.colors[i] = 1 - v;
    }
    return this;
  }

  /** Donne un lustre à la pièce `i` seulement si elle est encore mate. */
  adoucir(v: number, i: number): this {
    const p = this.parts[i];
    if (p && p.colors[3] === 1) {
      const rest = this.parts.splice(i + 1);
      this.lustrer(v, i);
      this.parts.push(...rest);
    }
    return this;
  }

  /** Ajoute une forme mise à l'échelle `k` puis placée en `pos` (un seul maillage). */
  greffer(other: Shape, pos: V3, k = 1): this {
    for (const p of other.parts) {
      const positions = p.positions.map((v, i) => v * k + pos[i % 3]);
      this.parts.push({ ...p, positions });
    }
    return this;
  }

  get empty(): boolean {
    return this.parts.length === 0;
  }

  /** Fusionne en un maillage (sommets partagés seulement dans les pièces lissées). */
  mesh(name: string, scene: Scene, material: StandardMaterial): Mesh {
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    const normals: number[] = [];
    for (const p of this.parts) {
      const first = positions.length / 3;
      if (p.normals) {
        for (const x of p.positions) positions.push(x);
        for (const x of p.colors) colors.push(x);
        for (const x of p.normals) normals.push(x);
        for (const i of p.indices) indices.push(first + i);
        continue;
      }
      // Facettes plates : un sommet par coin de triangle.
      const pos: number[] = [];
      const idx: number[] = [];
      for (const i of p.indices) {
        pos.push(p.positions[i * 3], p.positions[i * 3 + 1], p.positions[i * 3 + 2]);
        colors.push(p.colors[i * 4], p.colors[i * 4 + 1], p.colors[i * 4 + 2], 1);
        indices.push(first + idx.length);
        idx.push(idx.length);
      }
      const nor: number[] = [];
      VertexData.ComputeNormals(pos, idx, nor);
      for (const x of pos) positions.push(x);
      for (const x of nor) normals.push(x);
    }
    const vd = new VertexData();
    vd.positions = positions;
    vd.indices = indices;
    vd.normals = normals;
    vd.colors = colors;
    const mesh = new Mesh(name, scene);
    vd.applyToMesh(mesh, false);
    mesh.material = material;
    return mesh;
  }
}

/** Matériau blanc mat qui laisse parler les couleurs par sommet. */
export function vertexColorMaterial(scene: Scene, name = 'vc'): StandardMaterial {
  const m = new StandardMaterial(name, scene);
  m.diffuseColor = Color3.White();
  m.specularColor = Color3.Black();
  return m;
}
