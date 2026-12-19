// Rendu Three.js. Lit l'état de la simulation sans jamais le modifier et
// interpole entre les deux derniers ticks pour rester fluide à toute fréquence
// d'affichage.

import * as THREE from 'three';
import type { Simulation } from '../sim/simulation';
import type { CarState } from '../sim/types';
import { buildArena, buildNightEnvironment } from './arena';
import { PostFX } from './post';
import { WetRoad } from './wetRoad';
import { ChaseCamera } from './chaseCamera';
import { createCarVisual, type CarVisual } from './carMesh';

export interface QualitySettings {
  maxPixelRatio: number;
  shadowMapSize: number;
  antialias: boolean;
  /** Halo lumineux (bloom) et vignettage. */
  bloom: boolean;
  /** Reflets de la chaussée mouillée (second rendu de la scène). */
  reflections: boolean;
}

export function defaultQuality(): QualitySettings {
  const coarse = matchMedia('(pointer: coarse)').matches;
  return coarse
    ? { maxPixelRatio: 1.5, shadowMapSize: 1024, antialias: false, bloom: true, reflections: false }
    : { maxPixelRatio: 2, shadowMapSize: 2048, antialias: true, bloom: true, reflections: true };
}

function lerpAngle(a: number, b: number, t: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

export class GameView {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(62, 1, 0.1, 900);
  readonly chase: ChaseCamera;
  private readonly moon: THREE.DirectionalLight;
  private readonly cars: CarVisual[] = [];
  private readonly prev: CarState[] = [];
  private readonly brakeLevel: number[] = [];
  private readonly post: PostFX | null;
  private readonly wet: WetRoad | null;
  /** Vrai sur l'écran titre : la caméra tourne autour de la voiture. */
  showcase = true;
  private showcaseAngle = 0.6;
  /** Réglage de l'orbite de l'écran titre (tests et captures). */
  orbit = { radius: 9.5, height: 2.6, speed: 0.18 };

  /** Place la caméra de l'écran titre à un angle donné (tests, vignette). */
  setShowcaseAngle(angle: number): void {
    this.showcaseAngle = angle;
  }

  constructor(canvas: HTMLCanvasElement, private readonly sim: Simulation, quality: QualitySettings) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: quality.antialias, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality.maxPixelRatio));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const fogColor = new THREE.Color('#191630');
    this.scene.background = fogColor;
    this.scene.fog = new THREE.FogExp2(fogColor, 0.0058);
    this.scene.environment = buildNightEnvironment(this.renderer);
    this.scene.environmentIntensity = 0.55;

    this.scene.add(new THREE.HemisphereLight('#4a5a9a', '#1a1220', 0.9));
    this.moon = new THREE.DirectionalLight('#9fb4ff', 1.3);
    this.moon.castShadow = true;
    this.moon.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
    const sc = this.moon.shadow.camera;
    sc.left = sc.bottom = -40;
    sc.right = sc.top = 40;
    sc.near = 1;
    sc.far = 160;
    this.moon.shadow.bias = -0.0005;
    this.moon.shadow.normalBias = 0.03;
    this.scene.add(this.moon, this.moon.target);

    const arena = buildArena(sim.arena);
    this.scene.add(arena.group);
    this.wet = quality.reflections ? new WetRoad(arena.asphaltRoughness) : null;
    if (this.wet) this.scene.add(this.wet.mesh);
    this.post = quality.bloom ? new PostFX(this.renderer, this.scene, this.camera, quality.maxPixelRatio, 0.5) : null;

    for (const car of sim.cars) {
      const vis = createCarVisual('#19c7d8');
      this.scene.add(vis.root);
      this.cars.push(vis);
      this.prev.push({ ...car.state });
      this.brakeLevel.push(0);
    }

    this.chase = new ChaseCamera(this.camera);
    this.resize();
  }

  /** À appeler juste avant chaque tick de simulation. */
  capturePrevious(): void {
    this.sim.cars.forEach((c, i) => Object.assign(this.prev[i], c.state));
  }

  resize(): void {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Écran vertical (mobile) : on élargit le champ pour voir la route.
    this.chase.portrait = h > w;
    this.camera.updateProjectionMatrix();
    this.post?.resize();
    this.wet?.resize();
  }

  /**
   * alpha : avancement entre le tick précédent et le tick courant (0..1).
   * braking : niveau de freinage du joueur (feux stop), dt : durée de l'image.
   */
  render(alpha: number, dt: number, braking: number): void {
    const t = Math.max(0, Math.min(1, alpha));
    this.sim.cars.forEach((car, i) => {
      const a = this.prev[i], b = car.state, vis = this.cars[i];
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      const heading = lerpAngle(a.heading, b.heading, t);
      vis.root.position.set(x, 0, z);
      vis.root.rotation.y = heading;

      const vf = b.vx * Math.sin(b.heading) + b.vz * Math.cos(b.heading);
      // Roulis dans les virages, tangage à l'accélération / au freinage.
      const lateral = b.yawRate * vf;
      const accel = ((b.vx - a.vx) * Math.sin(b.heading) + (b.vz - a.vz) * Math.cos(b.heading)) * 60;
      vis.body.rotation.z += (THREE.MathUtils.clamp(lateral * 0.0045, -0.07, 0.07) - vis.body.rotation.z) * Math.min(1, dt * 8);
      vis.body.rotation.x += (THREE.MathUtils.clamp(-accel * 0.004, -0.05, 0.05) - vis.body.rotation.x) * Math.min(1, dt * 6);

      const steer = a.steer + (b.steer - a.steer) * t;
      for (const w of vis.frontWheels) w.rotation.y = -steer * 0.55;
      const spin = a.wheelSpin + (b.wheelSpin - a.wheelSpin) * t;
      for (const w of vis.wheelSpins) w.rotation.x = spin;

      const target = i === 0 ? braking : 0;
      this.brakeLevel[i] += (target - this.brakeLevel[i]) * Math.min(1, dt * 14);
      vis.brakeLights.emissiveIntensity = 1.4 + this.brakeLevel[i] * 5;
    });

    const player = this.cars[0].root;
    const ps = this.sim.cars[0].state;
    if (this.showcase) {
      this.showcaseAngle += dt * this.orbit.speed;
      const r = this.orbit.radius;
      this.camera.position.set(
        player.position.x + Math.sin(this.showcaseAngle) * r,
        this.orbit.height,
        player.position.z + Math.cos(this.showcaseAngle) * r,
      );
      this.camera.fov = this.chase.portrait ? 72 : 50;
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(player.position.x, 0.9, player.position.z);
    } else {
      this.chase.update(player.position, player.rotation.y, ps, dt);
    }

    // L'ombre de la lune suit la voiture.
    this.moon.position.set(player.position.x + 30, 60, player.position.z - 20);
    this.moon.target.position.copy(player.position);

    if (this.post) this.post.render();
    else this.renderer.render(this.scene, this.camera);
  }
}
