// Post-traitement : halo lumineux (bloom) sur les néons, phares et feux, léger
// vignettage, puis tone mapping et sRGB (OutputPass, toujours en dernier).

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

const VignetteShader = {
  name: 'Vignette',
  uniforms: { tDiffuse: { value: null }, uStrength: { value: 0.55 } },
  vertexShader: /* glsl */ `varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `uniform sampler2D tDiffuse; uniform float uStrength; varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = vUv - 0.5;
      c.rgb *= mix(1.0, smoothstep(0.85, 0.25, length(d * vec2(1.0, 0.8))), uStrength);
      gl_FragColor = c;
    }`,
};

const SpeedBlurShader = {
  name: 'SpeedBlur',
  uniforms: { tDiffuse: { value: null }, uStrength: { value: 0 } },
  vertexShader: /* glsl */ `varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `uniform sampler2D tDiffuse; uniform float uStrength; varying vec2 vUv;
    void main() {
      vec2 dir = vUv - vec2(0.5, 0.55);
      // Le centre reste net, les bords filent vers l'extérieur.
      float edge = smoothstep(0.12, 0.6, length(dir));
      vec2 stepv = dir * 0.022 * uStrength * edge;
      vec4 c = texture2D(tDiffuse, vUv);
      for (int i = 1; i < 6; i++) c += texture2D(tDiffuse, vUv - stepv * float(i));
      gl_FragColor = c / 6.0;
    }`,
};

export class PostFX {
  readonly composer: EffectComposer;
  readonly bloom: UnrealBloomPass;
  private readonly blurPass: ShaderPass;
  /** Intensité du flou de vitesse (0..1). */
  speedBlur = 0;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    private readonly maxPixelRatio: number,
    bloomScale: number,
  ) {
    this.composer = new EffectComposer(renderer);
    this.composer.addPass(new RenderPass(scene, camera));
    const size = new THREE.Vector2(innerWidth * bloomScale, innerHeight * bloomScale);
    // (résolution, force, rayon, seuil) : seuls les pixels très lumineux brillent.
    this.bloom = new UnrealBloomPass(size, 0.6, 0.5, 0.9);
    this.composer.addPass(this.bloom);
    this.blurPass = new ShaderPass(SpeedBlurShader);
    this.blurPass.enabled = false;
    this.composer.addPass(this.blurPass);
    this.composer.addPass(new ShaderPass(VignetteShader));
    this.composer.addPass(new OutputPass());
    this.resize();
  }

  resize(): void {
    this.composer.setPixelRatio(Math.min(devicePixelRatio || 1, this.maxPixelRatio));
    this.composer.setSize(innerWidth, innerHeight);
  }

  render(): void {
    this.blurPass.enabled = this.speedBlur > 0.02;
    this.blurPass.uniforms.uStrength.value = this.speedBlur;
    this.composer.render();
  }

}
