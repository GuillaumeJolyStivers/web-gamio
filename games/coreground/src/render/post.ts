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

export class PostFX {
  readonly composer: EffectComposer;
  readonly bloom: UnrealBloomPass;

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
    this.composer.addPass(new ShaderPass(VignetteShader));
    this.composer.addPass(new OutputPass());
    this.resize();
  }

  resize(): void {
    this.composer.setPixelRatio(Math.min(devicePixelRatio || 1, this.maxPixelRatio));
    this.composer.setSize(innerWidth, innerHeight);
  }

  render(): void {
    this.composer.render();
  }

}
