// Matière des ennemis et des morceaux : même principe que celle de Gaspard
// (hero-matiere.ts) : l'alpha du sommet porte le lustre (alpha = 1 - lustre, donc
// une pièce sans lustre est mate), liseré froid, hautes lumières compressées.
// L'éclair d'impact (emissiveColor du matériau) blanchit franchement la cible.
//
// Repères de lustre : 0 farine, tissu · 0,15-0,3 peau sèche, pâte · 0,35-0,5 peau
// de légume, viande · 0,6-0,75 tomate, sauce, caramel, œil · 0,82-0,88 métal.

import type { Scene } from '@babylonjs/core/scene';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { MaterialPluginBase } from '@babylonjs/core/Materials/materialPluginBase';
import { vertexColorMaterial } from './lowpoly';

class GreffonEnnemi extends MaterialPluginBase {
  constructor(material: StandardMaterial) {
    super(material, 'MatiereEnnemi', 200);
    this._enable(true);
  }

  override getClassName(): string {
    return 'GreffonEnnemi';
  }

  override getCustomCode(shaderType: string): { [point: string]: string } | null {
    if (shaderType !== 'fragment') return null;
    return {
      CUSTOM_FRAGMENT_BEFORE_FOG: `
#ifdef VERTEXCOLOR
{
  float lustre = clamp(1.0 - vColor.a, 0.0, 1.0);
  vec3 vue = normalize(vEyePosition.xyz - vPositionW);
  vec3 demi = normalize(vue + normalize(vec3(-0.4, 0.85, -0.45)));
  float eclat = pow(max(dot(normalW, demi), 0.0), mix(6.0, 70.0, lustre));
  color.rgb += eclat * lustre * lustre * mix(vec3(1.0), vColor.rgb * 1.8, 0.35);
  float bord = pow(1.0 - clamp(dot(normalW, vue), 0.0, 1.0), 3.0);
  color.rgb += bord * (0.06 + 0.12 * lustre) * vec3(0.55, 0.7, 1.0);
  float metal = smoothstep(0.8, 0.84, lustre) * (1.0 - smoothstep(0.89, 0.92, lustre));
  float ciel = smoothstep(-0.35, 0.55, reflect(-vue, normalW).y);
  color.rgb *= mix(vec3(1.0), mix(vec3(0.72, 0.74, 0.82), vec3(1.08, 1.12, 1.2), ciel), metal);
  color.rgb -= max(color.rgb - 0.72, 0.0) * 0.5;
  color.rgb = mix(color.rgb, vec3(1.0, 0.97, 0.9), clamp(vEmissiveColor.r, 0.0, 1.0) * 0.62);
  color.a = 1.0;
}
#endif
`,
    };
  }
}

export function materiauEnnemi(scene: Scene, name: string): StandardMaterial {
  const m = vertexColorMaterial(scene, name);
  m.transparencyMode = StandardMaterial.MATERIAL_OPAQUE;
  new GreffonEnnemi(m);
  return m;
}

/** À appeler sur chaque maillage pour que le shader reçoive l'alpha (lustre). */
export function preparer(mesh: Mesh): Mesh {
  mesh.hasVertexAlpha = true;
  return mesh;
}

/** Niveau de détail courant des modèles (réglé avant chaque construction). */
export const DETAIL = { k: 1 };

/** Nombre de segments adapté au niveau de détail. */
export const seg = (n: number, min = 4): number => Math.max(min, Math.round(n * DETAIL.k));

/** Mode « bas » (lu dans le réglage de render/quality.ts). */
export function niveauBas(): boolean {
  try {
    const d = JSON.parse(localStorage.getItem('web-gamio:idle-beatemup:gfx') ?? '{}') as { mode?: string; step?: number };
    return d.mode === 'basse' || ((d.mode ?? 'auto') === 'auto' && d.step === 3);
  } catch {
    return false;
  }
}
