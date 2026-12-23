// Ombres portées : une carte d'ombres limitée aux personnages et aux morceaux. Le sol
// étant plat, la carte est rendue directement dans son repère : chaque sommet est
// projeté au sol le long de la lumière principale. Aucune comparaison de profondeur,
// donc ni rayures ni décollement ; les disques doux sont masqués pendant ce temps.

import type { Scene } from '@babylonjs/core/scene';
import type { Camera } from '@babylonjs/core/Cameras/camera';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { RenderTargetTexture } from '@babylonjs/core/Materials/Textures/renderTargetTexture';
import { Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector4 } from '@babylonjs/core/Maths/math.vector';

/** Matériaux des personnages et des morceaux (voir hero.ts, iris.ts, enemy.ts, combat.ts, sabre-fx.ts). */
const PORTEURS = new Set(['heroMat', 'irisMat', 'ennemi', 'flash', 'morceaux', 'pieces', 'shots', 'sabre-chair', 'sabre-givre']);
/** Fenêtre couverte au sol : assez large pour tous les formats. */
const LARGEUR = 34;
const Z0 = -5.4;
const PROFONDEUR = 9;
const TAILLE = { width: 1024, height: 384 };

export class OmbresPortees {
  private carte: RenderTargetTexture;
  private projection: ShaderMaterial;
  private reception: ShaderMaterial;
  private sol: Mesh;
  private fenetre = new Vector4(0, Z0, 1 / LARGEUR, 1 / PROFONDEUR);
  private vus = new WeakSet<AbstractMesh>();

  constructor(
    private scene: Scene,
    camera: Camera,
  ) {
    this.carte = new RenderTargetTexture('ombres-portees', TAILLE, scene, false);
    this.carte.clearColor = new Color4(0, 0, 0, 0);
    this.carte.wrapU = this.carte.wrapV = 0; // bords bloqués
    this.carte.renderList = [];
    this.projection = new ShaderMaterial(
      'ombres-projection',
      scene,
      {
        // La lumière principale vient de (0.4, -1, 0.55), voir stage.ts.
        vertexSource: `precision highp float;
attribute vec3 position;
uniform mat4 world;
uniform vec4 fenetre;
varying float vY;
void main() {
  vec4 p = world * vec4(position, 1.0);
  vY = p.y;
  vec2 g = p.xz + max(p.y, 0.0) * vec2(0.4, 0.55);
  gl_Position = vec4((g - fenetre.xy) * fenetre.zw * 2.0 - 1.0, 0.0, 1.0);
}`,
        fragmentSource: `precision mediump float;
varying float vY;
void main() {
  if (vY < -0.02) discard;
  gl_FragColor = vec4(1.0);
}`,
      },
      { attributes: ['position'], uniforms: ['world', 'fenetre'] },
    );
    this.projection.backFaceCulling = false;
    this.projection.setVector4('fenetre', this.fenetre);

    this.reception = new ShaderMaterial(
      'ombres-reception',
      scene,
      {
        vertexSource: `precision highp float;
attribute vec3 position;
uniform mat4 world;
uniform mat4 viewProjection;
uniform vec4 fenetre;
varying vec2 vUV;
void main() {
  vec4 p = world * vec4(position, 1.0);
  vUV = (p.xz - fenetre.xy) * fenetre.zw;
  gl_Position = viewProjection * p;
}`,
        // Cinq lectures (le filtrage bilinéaire fait le reste) : bord doux à peu de frais.
        fragmentSource: `precision mediump float;
varying vec2 vUV;
uniform sampler2D carte;
void main() {
  vec2 d = vec2(1.6 / 1024.0, 1.6 / 384.0);
  float a = texture2D(carte, vUV).r * 2.0;
  a += texture2D(carte, vUV + d).r + texture2D(carte, vUV - d).r;
  a += texture2D(carte, vUV + d * vec2(1.0, -1.0)).r + texture2D(carte, vUV - d * vec2(1.0, -1.0)).r;
  a /= 6.0;
  if (a < 0.01) discard;
  gl_FragColor = vec4(0.07, 0.025, 0.02, a * 0.52);
}`,
      },
      { attributes: ['position'], uniforms: ['world', 'viewProjection', 'fenetre'], samplers: ['carte'], needAlphaBlending: true },
    );
    this.reception.setTexture('carte', this.carte);
    this.reception.setVector4('fenetre', this.fenetre);
    this.reception.disableDepthWrite = true;

    this.sol = CreateGround('ombres-sol', { width: LARGEUR, height: PROFONDEUR }, scene) as unknown as Mesh;
    this.sol.material = this.reception;
    this.sol.position.set(0, 0.022, Z0 + PROFONDEUR / 2);
    this.sol.isPickable = false;
    this.sol.alphaIndex = 1;

    this.carte.onBeforeRenderObservable.add(() => this.projection.setVector4('fenetre', this.fenetre));
    // La liste change à chaque vague : relevée avant le rendu de la carte.
    this.observateur = scene.onBeforeRenderObservable.add(() => this.suivre(camera));
    scene.customRenderTargets.push(this.carte);
  }

  private observateur;

  private suivre(camera: Camera): void {
    const texel = LARGEUR / TAILLE.width;
    const x = Math.round(camera.position.x / texel) * texel;
    this.sol.position.x = x;
    this.fenetre.x = x - LARGEUR / 2;
    const liste = this.carte.renderList!;
    liste.length = 0;
    for (const m of this.scene.meshes) {
      if (!m.material || !PORTEURS.has(m.material.name) || !m.isVisible || !m.isEnabled()) continue;
      if (!this.vus.has(m)) {
        this.vus.add(m);
        this.carte.setMaterialForRendering(m, this.projection);
      }
      liste.push(m);
    }
  }

  dispose(): void {
    this.scene.onBeforeRenderObservable.remove(this.observateur);
    const i = this.scene.customRenderTargets.indexOf(this.carte);
    if (i >= 0) this.scene.customRenderTargets.splice(i, 1);
    for (const m of this.scene.meshes) if (this.vus.has(m)) this.carte.setMaterialForRendering(m, undefined);
    this.sol.dispose();
    this.reception.dispose();
    this.projection.dispose();
    this.carte.dispose();
  }
}
