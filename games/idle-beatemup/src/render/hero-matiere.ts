// Matériau réservé à Gaspard. Il part du matériau à couleurs par sommet commun et
// ajoute, par un greffon de shader :
// - un reflet dont la force vient de l'alpha du sommet (0 = tissu mat, peau un peu
//   satinée, cuir, puis métal et œil très brillants) ;
// - un liseré froid sur les bords, qui détache la silhouette du décor ;
// - une compression des hautes lumières, pour que la veste blanche garde son modelé.
// Les ennemis et le décor ne sont pas concernés.

import type { Scene } from '@babylonjs/core/scene';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { MaterialPluginBase } from '@babylonjs/core/Materials/materialPluginBase';
import { vertexColorMaterial } from './lowpoly';

class GreffonHeros extends MaterialPluginBase {
  constructor(material: StandardMaterial) {
    super(material, 'MatiereHeros', 200);
    this._enable(true);
  }

  override getClassName(): string {
    return 'GreffonHeros';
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
  color.rgb += bord * (0.05 + 0.1 * lustre) * vec3(0.55, 0.7, 1.0);
  // Métal (lustre fort) : il reflète un ciel froid et un sol sombre, et un trait de
  // lumière glisse sur la lame quand elle bouge.
  float metal = smoothstep(0.8, 0.84, lustre) * (1.0 - smoothstep(0.87, 0.9, lustre));
  float ciel = smoothstep(-0.35, 0.55, reflect(-vue, normalW).y);
  color.rgb *= mix(vec3(1.0), mix(vec3(0.72, 0.74, 0.82), vec3(1.06, 1.12, 1.22), ciel), metal);
  float trait = pow(max(0.0, sin((vPositionW.x + vPositionW.y * 0.8) * 4.5)), 14.0);
  color.rgb += metal * trait * vec3(0.22, 0.25, 0.3);
  color.rgb -= max(color.rgb - 0.7, 0.0) * 0.55;
  color.a = 1.0;
}
#endif
`,
    };
  }
}

export function materiauHeros(scene: Scene, name: string): StandardMaterial {
  const m = vertexColorMaterial(scene, name);
  // L'alpha des sommets porte le lustre : le matériau reste opaque.
  m.transparencyMode = StandardMaterial.MATERIAL_OPAQUE;
  new GreffonHeros(m);
  return m;
}

/** À appeler sur chaque maillage du héros pour que le shader reçoive l'alpha. */
export function preparer(mesh: Mesh): Mesh {
  mesh.hasVertexAlpha = true;
  return mesh;
}
