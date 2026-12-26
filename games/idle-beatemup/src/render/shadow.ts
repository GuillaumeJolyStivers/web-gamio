// Ombres douces au sol : un disque dégradé transparent sous chaque personnage.
// Bien moins coûteux qu'une carte d'ombres, et plus propre sur mobile.

import type { Scene } from '@babylonjs/core/scene';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { InstancedMesh } from '@babylonjs/core/Meshes/instancedMesh';
import '@babylonjs/core/Meshes/instancedMesh';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3 } from '@babylonjs/core/Maths/math.color';

/** Juste au-dessus du sol et des taches de jus. */
const HEIGHT = 0.022;

/** Scène du jeu quand ses disques sont coupés ou remplacés (render/graphics.ts) ;
 * l'aperçu du Vestiaire garde toujours les siens. */
export const OMBRES: { masquees: Scene | null } = { masquees: null };

const materials = new WeakMap<Scene, StandardMaterial>();
/** Un seul disque et ses exemplaires : toutes les ombres partent en un appel de dessin. */
const templates = new WeakMap<Scene, Mesh>();

function disc(scene: Scene): Mesh {
  let t = templates.get(scene);
  if (!t) {
    t = CreateGround('ombre-modele', { width: 1, height: 1 }, scene) as unknown as Mesh;
    t.material = material(scene);
    t.isPickable = false;
    // Caché mais actif : un modèle désactivé ne dessinerait aucun exemplaire.
    t.isVisible = false;
    templates.set(scene, t);
  }
  return t;
}

function material(scene: Scene): StandardMaterial {
  let m = materials.get(scene);
  if (m) return m;
  const n = 64;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const r = Math.min(1, Math.hypot((x + 0.5) / n - 0.5, (y + 0.5) / n - 0.5) * 2);
      const t = Math.min(1, Math.max(0, (1 - r) / 0.65));
      data[(y * n + x) * 4 + 3] = Math.round(t * t * (3 - 2 * t) * 165);
    }
  }
  const tex = RawTexture.CreateRGBATexture(data, n, n, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  tex.hasAlpha = true;
  m = new StandardMaterial('ombre', scene);
  m.disableLighting = true;
  m.diffuseColor = Color3.Black();
  m.specularColor = Color3.Black();
  m.opacityTexture = tex;
  materials.set(scene, m);
  return m;
}

export class Shadow {
  private mesh: InstancedMesh;

  constructor(
    scene: Scene,
    private size: number,
  ) {
    this.mesh = disc(scene).createInstance('ombre');
    this.mesh.isPickable = false;
  }

  /** `lift` : hauteur du personnage (l'ombre rétrécit en l'air, disparaît sous terre). */
  place(x: number, z: number, lift = 0, stretch = 1): void {
    this.mesh.isVisible = this.mesh.getScene() !== OMBRES.masquees;
    const k = lift < 0 ? Math.max(0, 1 + lift / 0.8) : 1 / (1 + lift * 0.8);
    this.mesh.position.set(x, HEIGHT, z);
    this.mesh.scaling.set(this.size * stretch * k, 1, this.size * 0.72 * k);
  }

  dispose(): void {
    this.mesh.dispose();
  }
}
