// Ciel (dégradé, soleil, lune, étoiles, nuages) et carte d'environnement pour
// les reflets (peinture, vitres), tous deux pilotés par l'heure (dayCycle.ts).

import * as THREE from 'three';
import type { Ambience } from './dayCycle';

export interface Sky {
  mesh: THREE.Mesh;
  apply(a: Ambience): void;
}

export function buildSky(): Sky {
  const u = {
    top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, horizon: { value: new THREE.Color() },
    sunDir: { value: new THREE.Vector3(0, 1, 0) }, moonDir: { value: new THREE.Vector3(0, 1, 0) },
    sunColor: { value: new THREE.Color() }, stars: { value: 1 }, day: { value: 0 }, drift: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: u,
    vertexShader: /* glsl */ `varying vec3 vDir;
      void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 moonDir;
      uniform vec3 sunColor; uniform float stars; uniform float day; uniform float drift;
      varying vec3 vDir;
      float hash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 c = mix(horizon, mid, smoothstep(0.0, 0.2, h));
        c = mix(c, top, smoothstep(0.18, 0.75, h));
        // Soleil : disque et halo, plus large près de l'horizon.
        float s = max(dot(d, sunDir), 0.0);
        float up = smoothstep(-0.08, 0.04, sunDir.y);
        c += sunColor * up * (pow(s, 6.0) * 0.16 + pow(s, 90.0) * 0.55 + smoothstep(0.9994, 0.9997, s) * 7.0);
        // Lune et étoiles.
        float m = dot(d, moonDir);
        c += vec3(0.75, 0.82, 1.0) * stars * (smoothstep(0.99955, 0.9997, m) * 1.3 + pow(max(m, 0.0), 220.0) * 0.12);
        vec3 q = floor(d * 190.0);
        float st = step(0.9965, hash(q)) * smoothstep(0.55, 0.1, length(fract(d * 190.0) - 0.5));
        c += vec3(0.8, 0.88, 1.0) * st * stars * smoothstep(0.08, 0.4, d.y) * 0.8;
        // Nuages étirés, éclairés par le soleil.
        if (d.y > 0.02) {
          vec2 p = d.xz / (d.y + 0.12) * 1.4 + vec2(drift, 0.0);
          float n = noise(p) * 0.5 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.3 + 3.0) * 0.2;
          float cl = smoothstep(0.5, 0.8, n) * smoothstep(0.02, 0.2, d.y);
          vec3 cc = mix(mid * 1.25 + horizon * 0.25, vec3(1.0), day * 0.75) + sunColor * pow(s, 8.0) * 0.4 * up;
          c = mix(c, cc, cl * mix(0.35, 0.7, day));
        }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), mat);
  mesh.renderOrder = 5; // après le décor opaque : seuls les pixels de ciel visibles sont calculés
  mesh.frustumCulled = false;
  // Le ciel suit la caméra (celle du reflet aussi).
  mesh.onBeforeRender = (_r, _s, camera) => {
    const e = camera.matrixWorld.elements;
    mesh.matrixWorld.setPosition(e[12], e[13], e[14]);
  };
  return {
    mesh,
    apply(a) {
      u.top.value.copy(a.color.top);
      u.mid.value.copy(a.color.mid);
      u.horizon.value.copy(a.color.low);
      u.sunDir.value.copy(a.sun);
      u.moonDir.value.copy(a.moon);
      u.sunColor.value.copy(a.color.light);
      u.stars.value = a.num.stars;
      u.day.value = 1 - Math.max(a.num.lamps, a.num.stars);
      u.drift.value = a.hour * 0.6;
    },
  };
}

/** Carte d'environnement recalculée par paliers quand l'heure change. */
export class EnvironmentMap {
  private readonly pmrem: THREE.PMREMGenerator;
  private readonly scene = new THREE.Scene();
  private readonly sky: THREE.MeshBasicMaterial;
  private readonly ground: THREE.MeshBasicMaterial;
  private readonly sun: THREE.MeshBasicMaterial;
  private readonly walls: THREE.MeshBasicMaterial;
  private readonly neons: { mat: THREE.MeshBasicMaterial; color: THREE.Color }[] = [];
  private target: THREE.WebGLRenderTarget | null = null;

  constructor(renderer: THREE.WebGLRenderer) {
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.scene.background = new THREE.Color();
    const panel = (x: number, y: number, z: number, w: number, h: number) => {
      const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.position.set(x, y, z);
      mesh.lookAt(0, 0, 0);
      this.scene.add(mesh);
      return mat;
    };
    this.sky = panel(0, 30, 0.01, 80, 80);
    this.ground = panel(0, -6, 0.01, 40, 40);
    this.sun = panel(14, 18, -8, 5, 5);
    // Silhouette d'immeubles : sans elle, la peinture ne refléterait que du ciel le jour.
    this.walls = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    this.scene.add(new THREE.Mesh(new THREE.CylinderGeometry(25, 25, 9, 24, 1, true), this.walls));
    const neon = (color: string, k: number, x: number, y: number, z: number, w: number, h: number) =>
      this.neons.push({ mat: panel(x, y, z, w, h), color: new THREE.Color(color).multiplyScalar(k) });
    // Bandes lumineuses en hauteur : reflets allongés sur la peinture.
    neon('#dfe8ff', 3.2, 0, 10, 3, 18, 0.5);
    neon('#dfe8ff', 2.4, 0, 10, -5, 18, 0.4);
    // Néons et lampadaires à l'horizon.
    neon('#ff3d7f', 2.6, 12, 2.5, 5, 6, 1.6);
    neon('#38e8ff', 2.4, -11, 3, -6, 7, 1.6);
    neon('#9d6bff', 1.8, 5, 2, -12, 6, 2.5);
    neon('#ffb15c', 2.2, -6, 4, 10, 4, 2);
    neon('#ffb15c', 2.2, 9, 4, -9, 4, 2);
  }

  /** Construit la carte pour l'ambiance donnée ; libère la précédente si elle n'est pas gardée. */
  build(a: Ambience, keep = false): THREE.Texture {
    const night = a.num.lamps, day = 1 - night;
    const bg = this.scene.background as THREE.Color;
    bg.copy(a.color.low).multiplyScalar(day).lerp(new THREE.Color('#05060c'), night);
    this.sky.color.copy(a.color.mid).multiplyScalar(day * 1.3).lerp(new THREE.Color('#1c2440'), night);
    this.ground.color.set('#5a5852').multiplyScalar(day).lerp(new THREE.Color('#2a3352').multiplyScalar(0.9), night);
    this.walls.color.set('#4a4a50').multiplyScalar(day).lerp(new THREE.Color('#05060c'), night);
    this.sun.color.copy(a.color.light).multiplyScalar(day * a.num.lightI * 2);
    for (const n of this.neons) n.mat.color.copy(n.color).multiplyScalar(Math.max(night, 0.12));
    const next = this.pmrem.fromScene(this.scene, 0.04);
    if (!keep) {
      this.target?.dispose();
      this.target = next;
    }
    return next.texture;
  }
}
