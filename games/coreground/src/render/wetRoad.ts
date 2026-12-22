// Chaussée mouillée : un miroir plan (Reflector) rendu à demi-résolution, posé
// juste au-dessus du bitume et ajouté en lumière additive. Le reflet est flouté
// et déformé par le grain du bitume, plus net dans les flaques. C'est l'effet
// emblématique des jeux de rue nocturnes de l'époque, refait proprement.

import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

const WetShader = {
  name: 'WetRoadShader',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    tRough: { value: null as THREE.Texture | null },
    strength: { value: 1.0 },
    fogDensity: { value: 0.0035 },
    texel: { value: new THREE.Vector2(1 / 512, 1 / 512) },
    groundSize: { value: 700 },
    groundRepeat: { value: 24 },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    uniform float groundSize;
    uniform float groundRepeat;
    attribute float fade;
    varying float vFade;
    varying vec4 vUv;
    varying vec2 vGroundUv;
    varying float vDepth;
    void main() {
      vFade = fade;
      vUv = textureMatrix * vec4(position, 1.0);
      vGroundUv = (position.xy / groundSize + 0.5) * groundRepeat;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vDepth = -mv.z;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform sampler2D tRough;
    uniform float strength;
    uniform float fogDensity;
    uniform vec2 texel;
    varying float vFade;
    varying vec4 vUv;
    varying vec2 vGroundUv;
    varying float vDepth;
    void main() {
      float rough = texture2D(tRough, vGroundUv).g;
      // Flaques : rugosité faible -> reflet fort et net.
      float wet = smoothstep(0.55, 0.18, rough);
      vec2 uv = vUv.xy / vUv.w;
      // Déformation par le grain, et flou plus large hors des flaques.
      vec2 grain = (texture2D(tRough, vGroundUv * 3.7).rg - 0.5) * 0.012;
      uv += grain;
      float blur = mix(9.0, 2.5, wet);
      vec3 refl = texture2D(tDiffuse, uv).rgb * 0.36;
      refl += texture2D(tDiffuse, uv + vec2(texel.x, texel.y * 2.0) * blur).rgb * 0.16;
      refl += texture2D(tDiffuse, uv + vec2(-texel.x, -texel.y * 2.0) * blur).rgb * 0.16;
      refl += texture2D(tDiffuse, uv + vec2(0.0, texel.y * 4.0) * blur).rgb * 0.16;
      refl += texture2D(tDiffuse, uv + vec2(0.0, -texel.y * 4.0) * blur).rgb * 0.16;
      float fog = exp(-fogDensity * fogDensity * vDepth * vDepth);
      gl_FragColor = vec4(refl * strength * mix(0.045, 0.45, wet) * fog * vFade, 1.0);
    }`,
};

export class WetRoad {
  readonly mesh: Reflector;
  private readonly scale: number;

  constructor(roughness: THREE.Texture, size: number, repeat: number, geometry?: THREE.BufferGeometry, scale = 0.5) {
    this.scale = scale;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(256, Math.floor(innerWidth * dpr * scale));
    const h = Math.max(256, Math.floor(innerHeight * dpr * scale));
    this.mesh = new Reflector(geometry ?? new THREE.PlaneGeometry(size, size), {
      textureWidth: w,
      textureHeight: h,
      clipBias: 0.003,
      multisample: 0,
      shader: WetShader,
    });
    const mat = this.mesh.material as THREE.ShaderMaterial;
    mat.uniforms.tRough.value = roughness;
    mat.uniforms.groundSize.value = size;
    mat.uniforms.groundRepeat.value = repeat;
    mat.uniforms.texel.value.set(1 / w, 1 / h);
    mat.transparent = true;
    mat.blending = THREE.AdditiveBlending;
    mat.depthWrite = false;
    mat.side = THREE.DoubleSide;
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.y = 0.006;
    this.mesh.renderOrder = 0;
  }

  /** Force des reflets et densité de brume selon l'heure. */
  setAmbience(strength: number, fogDensity: number): void {
    const u = (this.mesh.material as THREE.ShaderMaterial).uniforms;
    u.strength.value = strength;
    u.fogDensity.value = fogDensity;
  }

  resize(): void {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(256, Math.floor(innerWidth * dpr * this.scale));
    const h = Math.max(256, Math.floor(innerHeight * dpr * this.scale));
    this.mesh.getRenderTarget().setSize(w, h);
    (this.mesh.material as THREE.ShaderMaterial).uniforms.texel.value.set(1 / w, 1 / h);
  }
}
