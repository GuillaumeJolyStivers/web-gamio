// Fabrique de modèles low-poly : on empile des primitives (boîtes, prismes, boules
// à facettes, extrusions), chacune avec sa couleur et un léger dégradé vertical,
// puis tout est fusionné en UN maillage à facettes plates et couleurs par sommet.
// Pas de texture, pas d'asset : c'est l'esthétique « console début 2000 ».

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
}

interface Part {
  positions: number[];
  indices: number[];
  colors: number[];
}

function rgb(hex: string): [number, number, number] {
  const c = Color3.FromHexString(hex);
  return [c.r, c.g, c.b];
}

export class Shape {
  private parts: Part[] = [];

  add(vd: VertexData, o: PartOpts): this {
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
    this.parts.push({ positions: pos, indices: idx, colors });
    return this;
  }

  /** Pivote tout ce qui est déjà empilé autour de l'axe vertical (+X vers +Z si angle < 0). */
  turn(angle: number): this {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    for (const p of this.parts) {
      for (let i = 0; i < p.positions.length; i += 3) {
        const x = p.positions[i];
        const z = p.positions[i + 2];
        p.positions[i] = x * c + z * s;
        p.positions[i + 2] = -x * s + z * c;
      }
    }
    return this;
  }

  box(w: number, h: number, d: number, o: PartOpts): this {
    return this.add(CreateBoxVertexData({ width: w, height: h, depth: d }), o);
  }

  /** Prisme / tronc de cône à `tess` côtés (tess 3-8 pour rester low-poly). */
  cyl(h: number, dTop: number, dBottom: number, tess: number, o: PartOpts): this {
    return this.add(CreateCylinderVertexData({ height: h, diameterTop: dTop, diameterBottom: dBottom, tessellation: tess }), o);
  }

  /** Boule à facettes (icosphère, 1 subdivision = 80 faces). */
  ball(d: number, o: PartOpts, subdivisions = 1): this {
    return this.add(CreateIcoSphereVertexData({ radius: d / 2, subdivisions, flat: true }), o);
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
    const vd = new VertexData();
    vd.positions = pos;
    vd.indices = idx;
    return this.add(vd, o);
  }

  get empty(): boolean {
    return this.parts.length === 0;
  }

  /** Fusionne en un maillage à facettes plates (sommets non partagés). */
  mesh(name: string, scene: Scene, material: StandardMaterial): Mesh {
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    for (const p of this.parts) {
      for (const i of p.indices) {
        positions.push(p.positions[i * 3], p.positions[i * 3 + 1], p.positions[i * 3 + 2]);
        colors.push(p.colors[i * 4], p.colors[i * 4 + 1], p.colors[i * 4 + 2], 1);
        indices.push(indices.length);
      }
    }
    const normals: number[] = [];
    VertexData.ComputeNormals(positions, indices, normals);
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
