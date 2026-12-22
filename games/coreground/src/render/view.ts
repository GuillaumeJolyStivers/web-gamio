// Rendu Three.js. Lit l'état de la simulation sans jamais le modifier et
// interpole entre les deux derniers ticks pour rester fluide à toute fréquence
// d'affichage.

import * as THREE from 'three';
import type { Simulation } from '../sim/simulation';
import type { CarState } from '../sim/types';
import { buildCity, type CityVisual } from './city';
import { Ambience } from './dayCycle';
import { EnvironmentMap } from './environment';
import { PostFX } from './post';
import { WetRoad } from './wetRoad';
import { ChaseCamera } from './chaseCamera';
import { designById } from './car/catalog';
import { createCarVisual, disposeCarVisual, type CarLook, type CarVisual } from './carMesh';
import { GarageRoom } from './garage';
import { ParticleSystem, SkidMarks, createNitroFlames } from './effects';
import { TrafficView } from './trafficView';
import { EventMarkers } from './eventMarkers';
import { TRAFFIC_COUNT } from '../sim/simulation';

/** État des effets d'une voiture d'une image à l'autre. */
interface CarFx {
  lastWheels: { x: number; z: number }[] | null;
  lastImpact: number;
  smokeDebt: number;
  flames: ReturnType<typeof createNitroFlames>;
  flamePower: number;
}

export type QualityLevel = 'bas' | 'moyen' | 'haut';

export interface QualitySettings {
  level: QualityLevel;
  maxPixelRatio: number;
  /** Taille de la carte d'ombres (0 = pas d'ombres portées). */
  shadowMapSize: number;
  antialias: boolean;
  /** Halo lumineux (bloom), vignettage, flou de vitesse. */
  bloom: boolean;
  /** Reflets de la chaussée mouillée (second rendu de la scène). */
  reflections: boolean;
}

export const QUALITY_KEY = 'web-gamio:coreground:quality';

export const QUALITY_PRESETS: Record<QualityLevel, QualitySettings> = {
  bas: { level: 'bas', maxPixelRatio: 1, shadowMapSize: 0, antialias: false, bloom: false, reflections: false },
  moyen: { level: 'moyen', maxPixelRatio: 1.25, shadowMapSize: 1024, antialias: false, bloom: true, reflections: false },
  haut: { level: 'haut', maxPixelRatio: 2, shadowMapSize: 2048, antialias: true, bloom: true, reflections: true },
};

/** Qualité choisie par le joueur, sinon Moyen sur mobile et Haut sur ordinateur. */
export function defaultQuality(): QualitySettings {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(QUALITY_KEY);
  } catch {
    /* stockage indisponible */
  }
  if (saved === 'bas' || saved === 'moyen' || saved === 'haut') return QUALITY_PRESETS[saved];
  return QUALITY_PRESETS[matchMedia('(pointer: coarse)').matches ? 'moyen' : 'haut'];
}

function lerpAngle(a: number, b: number, t: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

/** Demi-côté de la zone d'ombres (m). */
const SHADOW_HALF = 60;

export class GameView {
  private readonly tmp = new THREE.Vector3();
  private readonly tmpA = new THREE.Vector3();
  private readonly tmpB = new THREE.Vector3();
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(62, 1, 0.1, 900);
  readonly chase: ChaseCamera;
  private readonly moon: THREE.DirectionalLight;
  private readonly cars: CarVisual[] = [];
  private readonly prev: CarState[] = [];
  private readonly brakeLevel: number[] = [];
  private readonly post: PostFX | null;
  private readonly fx: CarFx[] = [];
  private readonly smoke = new ParticleSystem(420, new THREE.Color(0.62, 0.64, 0.72), false, 0.15, 1.6, -0.25);
  private readonly sparks = new ParticleSystem(160, new THREE.Color(3.2, 1.6, 0.5), true, 0.0, 1.2, 9);
  private readonly skids = new SkidMarks();
  private time = 0;
  private readonly wet: WetRoad | null;
  private readonly city: CityVisual;
  private readonly trafficView: TrafficView;
  readonly markers: EventMarkers;
  private readonly carIds: string[] = [];
  private readonly looks: (CarLook | undefined)[] = [];
  private readonly hemi: THREE.HemisphereLight;
  private readonly garage = new GarageRoom();
  private garageCar: CarVisual | null = null;
  readonly ambience = new Ambience();
  private readonly fog = new THREE.FogExp2(0x191630, 0.0035);
  private readonly envMap: EnvironmentMap;
  private readonly nightEnv: THREE.Texture;
  private cityEnv: THREE.Texture | null = null;
  private envStep = '';
  /** Atelier affiché à la place de la ville. */
  garageMode = false;
  /** Angle de caméra autour de la voiture dans l'atelier (glisser pour tourner). */
  garageAngle = 0.9;
  /** Place occupée par le panneau du garage (pixels CSS, à droite ou en bas). */
  garageInset = { right: 0, bottom: 0 };
  private courseId: string | null = '';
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
    this.renderer.shadowMap.enabled = quality.shadowMapSize > 0;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.envMap = new EnvironmentMap(this.renderer);
    this.ambience.set(23);
    // Reflets de nuit : gardés pour l'atelier, éclairé au néon à toute heure.
    this.nightEnv = this.envMap.build(this.ambience, true);
    this.scene.background = this.fog.color;
    this.scene.fog = this.fog;

    this.hemi = new THREE.HemisphereLight('#4a5a9a', '#1a1220', 0.9);
    this.scene.add(this.hemi);
    this.moon = new THREE.DirectionalLight('#9fb4ff', 1.3);
    this.moon.castShadow = quality.shadowMapSize > 0;
    this.moon.shadow.mapSize.set(Math.max(256, quality.shadowMapSize), Math.max(256, quality.shadowMapSize));
    const sc = this.moon.shadow.camera;
    sc.left = sc.bottom = -SHADOW_HALF;
    sc.right = sc.top = SHADOW_HALF;
    sc.near = 1;
    sc.far = 340;
    this.moon.shadow.bias = -0.0005;
    this.moon.shadow.normalBias = 0.06;
    this.scene.add(this.moon, this.moon.target);

    this.city = buildCity(sim.city);
    this.scene.add(this.city.group);
    this.wet = quality.reflections ? new WetRoad(this.city.asphaltRoughness, this.city.groundSize, this.city.groundRepeat, this.city.wetGeometry) : null;
    if (this.wet) this.scene.add(this.wet.mesh);
    this.post = quality.bloom ? new PostFX(this.renderer, this.scene, this.camera, quality.maxPixelRatio, 0.5) : null;

    this.syncCars();
    this.trafficView = new TrafficView(TRAFFIC_COUNT, sim.city.terrain);
    this.scene.add(this.trafficView.group);
    this.markers = new EventMarkers(sim);
    this.scene.add(this.markers.group);

    this.scene.add(this.smoke.points, this.sparks.points, this.skids.mesh);
    this.scene.add(this.garage.group);
    this.chase = new ChaseCamera(this.camera);
    this.applyAmbience();
    this.resize();
  }

  /** Crée (ou remplace) le modèle 3D de la voiture d'indice i. */
  setCarLook(i: number, carId: string, look?: CarLook): void {
    const old = this.cars[i];
    if (old) disposeCarVisual(old);
    this.looks[i] = look;
    this.attachCarVisual(i, carId);
  }

  /** Heure du jour (0..24) : ciel, lumières, brume et reflets. */
  setHour(hour: number): void {
    this.ambience.set(hour);
    if (!this.garageMode) this.applyAmbience();
  }

  private applyAmbience(): void {
    const { color: c, num: n } = this.ambience;
    this.fog.color.copy(c.fog);
    this.fog.density = n.fogD;
    this.hemi.color.copy(c.hemi);
    this.hemi.groundColor.copy(c.ground);
    this.hemi.intensity = n.hemiI;
    this.moon.color.copy(c.light);
    this.moon.intensity = n.lightI;
    this.renderer.toneMappingExposure = n.exposure;
    this.scene.environmentIntensity = n.env;
    // Reflets : recalculés tous les quarts d'heure de jeu, seulement s'ils changent.
    const step = `${Math.round(n.lamps * 12)}/${Math.round(this.ambience.color.mid.g * 30)}/${Math.round(n.lightI * 3)}`;
    if (step !== this.envStep) {
      this.envStep = step;
      this.cityEnv = this.envMap.build(this.ambience);
    }
    this.scene.environment = this.cityEnv;
    this.city.setAmbience(this.ambience);
    this.trafficView.setLights(n.lamps);
    this.markers.setDay(1 - n.lamps);
    this.wet?.setAmbience(n.wet, n.fogD);
    if (this.post) {
      this.post.bloom.strength = n.bloom;
      this.post.bloom.threshold = n.threshold;
    }
  }

  /** Bascule entre la ville et l'atelier (lumières et décor). */
  setGarage(on: boolean): void {
    if (on === this.garageMode) return;
    this.garageMode = on;
    this.garage.group.visible = on;
    this.city.group.visible = !on;
    if (this.wet) this.wet.mesh.visible = !on;
    this.trafficView.group.visible = !on;
    this.markers.group.visible = !on;
    this.smoke.points.visible = this.sparks.points.visible = this.skids.mesh.visible = !on;
    for (const c of this.cars) c.root.visible = !on;
    if (on) {
      // Éclairage d'atelier : la « lune » devient la rampe du plafond.
      this.hemi.color.set('#9aa2c8');
      this.hemi.groundColor.set('#3a3030');
      this.hemi.intensity = 1.5;
      this.moon.color.set('#fff1e0');
      this.moon.intensity = 2.4;
      this.scene.fog = null;
      this.scene.environment = this.nightEnv;
      this.scene.environmentIntensity = 0.55;
      this.renderer.toneMappingExposure = 1.15;
      if (this.post) { this.post.bloom.strength = 0.6; this.post.bloom.threshold = 0.9; }
    } else {
      this.scene.fog = this.fog;
      this.applyAmbience();
    }
  }

  /** Voiture présentée sur le plateau de l'atelier. */
  showGarageCar(carId: string, look: CarLook): void {
    if (this.garageCar) disposeCarVisual(this.garageCar);
    const vis = createCarVisual(designById(carId), look);
    vis.root.position.y = 0.14;
    // Pas de lumière réelle : le nombre de lumières de la scène ne change pas (pas de recompilation).
    vis.headlight.parent?.remove(vis.headlight, vis.headlight.target);
    this.garage.turntable.add(vis.root);
    this.garageCar = vis;
  }

  /** Ajoute ou retire des modèles quand la simulation change de nombre de voitures. */
  private syncCars(): void {
    const cars = this.sim.cars;
    for (let i = 0; i < cars.length; i++) {
      if (!this.cars[i]) {
        this.prev[i] = { ...cars[i].state };
        this.brakeLevel[i] = 0;
        this.attachCarVisual(i, cars[i].carId);
        if (this.garageMode) this.cars[i].root.visible = false;
      } else if (this.carIds[i] !== cars[i].carId) {
        this.setCarLook(i, cars[i].carId, i === 0 ? this.looks[0] : undefined);
      }
    }
    while (this.cars.length > cars.length) {
      const vis = this.cars.pop()!;
      this.scene.remove(vis.root);
      disposeCarVisual(vis);
      this.prev.pop();
      this.brakeLevel.pop();
      this.looks.pop();
      this.fx.pop();
      this.carIds.pop();
    }
    // Portique et bornes de l'épreuve en cours.
    const id = this.sim.event?.id ?? null;
    if (id !== this.courseId && this.markers) {
      this.courseId = id;
      this.markers.setCourse(this.sim.eventDef, this.sim.eventRoute);
      this.markers.setRoam(id === null);
    }
  }

  private attachCarVisual(i: number, carId: string): void {
    const vis = createCarVisual(designById(carId), this.looks[i]);
    this.carIds[i] = carId;
    // Seule la voiture du joueur porte une vraie lumière (coût des ombrages).
    if (i > 0) vis.headlight.parent?.remove(vis.headlight, vis.headlight.target);
    this.scene.add(vis.root);
    this.cars[i] = vis;
    const flames = createNitroFlames(vis.exhausts);
    vis.body.add(flames.group);
    this.fx[i] = { lastWheels: null, lastImpact: 0, smokeDebt: 0, flames, flamePower: 0 };
  }

  /** À appeler juste avant chaque tick de simulation. */
  capturePrevious(): void {
    this.syncCars();
    this.sim.cars.forEach((c, i) => Object.assign(this.prev[i], c.state));
    this.trafficView.capture(this.sim.traffic);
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
    this.smoke.setViewportHeight(h * Math.min(devicePixelRatio || 1, 2));
    this.sparks.setViewportHeight(h * Math.min(devicePixelRatio || 1, 2));
  }

  /**
   * alpha : avancement entre le tick précédent et le tick courant (0..1).
   * braking : niveau de freinage du joueur (feux stop), dt : durée de l'image.
   */
  render(alpha: number, dt: number, braking: number): void {
    const t = Math.max(0, Math.min(1, alpha));
    this.syncCars();
    this.sim.cars.forEach((car, i) => {
      const a = this.prev[i], b = car.state, vis = this.cars[i];
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      const heading = lerpAngle(a.heading, b.heading, t);
      const y = a.y + (b.y - a.y) * t;
      vis.root.position.set(x, y, z);
      vis.root.rotation.order = 'YXZ';
      vis.root.rotation.y = heading;
      // Tangage : suit la pente au sol, la trajectoire en l'air (nez relevé = angle négatif).
      const spd = Math.max(1, Math.hypot(b.vx, b.vz));
      const pitchTarget = b.air ? -Math.atan2(b.vy, spd) * 0.6 : -Math.atan(b.grade);
      vis.root.rotation.x += (pitchTarget - vis.root.rotation.x) * Math.min(1, dt * (b.air ? 3 : 12));

      // Dévers : la voiture s'incline avec la chaussée quand elle roule sur le terrain.
      const T = this.sim.city.terrain;
      const cx = Math.cos(heading) * 0.8, cz = -Math.sin(heading) * 0.8;
      const bank = !b.air && Math.abs(b.y - T(b.x, b.z)) < 0.05 ? Math.atan((T(x + cx, z + cz) - T(x - cx, z - cz)) / 1.6) : 0;
      vis.root.rotation.z += (bank - vis.root.rotation.z) * Math.min(1, dt * 12);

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
      const lamps = this.ambience.num.lamps;
      vis.brakeLights.emissiveIntensity = 0.5 + 0.9 * lamps + this.brakeLevel[i] * 5;
      vis.lamps.emissiveIntensity = 0.3 + 5.7 * lamps;
      if (i === 0) vis.headlight.intensity = 100 * lamps;
    });

    this.time += dt;
    this.updateEffects(dt);
    this.city.update(this.time);
    this.markers.update(this.time);
    this.trafficView.update(this.sim.traffic, t, dt, this.camera.position.x, this.camera.position.z);

    const player = this.cars[0].root;
    const ps = this.sim.cars[0].state;
    if (this.garageMode) {
      this.garage.update(this.time);
      this.garage.turntable.rotation.y += dt * 0.22;
      const f = this.garage.focus(new THREE.Vector3());
      const portrait = this.chase.portrait;
      const r = portrait ? 8.4 : 6.8;
      this.camera.position.set(f.x + Math.sin(this.garageAngle) * r, f.y + (portrait ? 1.7 : 1.3), f.z + Math.cos(this.garageAngle) * r);
      this.camera.fov = portrait ? 62 : 46;
      // Le panneau du garage cache une partie de l'écran : on recentre l'image
      // sur la zone libre en décalant la projection.
      const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
      this.camera.setViewOffset(w, h, this.garageInset.right / 2, this.garageInset.bottom / 2, w, h);
      this.camera.lookAt(f.x, f.y, f.z);
      this.moon.position.set(f.x + 4, f.y + 11, f.z + 3);
      this.moon.target.position.copy(f);
    } else if (this.showcase) {
      if (this.camera.view?.enabled) this.camera.clearViewOffset();
      this.showcaseAngle += dt * this.orbit.speed;
      const r = this.orbit.radius;
      this.camera.position.set(
        player.position.x + Math.sin(this.showcaseAngle) * r,
        player.position.y + this.orbit.height,
        player.position.z + Math.cos(this.showcaseAngle) * r,
      );
      this.camera.fov = this.chase.portrait ? 72 : 50;
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(player.position.x, player.position.y + 0.9, player.position.z);
    } else {
      if (this.camera.view?.enabled) this.camera.clearViewOffset();
      this.chase.update(player.position, player.rotation.y, ps, dt);
    }

    // Les ombres suivent la voiture, décalées vers ce que voit la caméra, par pas
    // d'un pixel d'ombre pour qu'elles ne tremblent pas.
    if (!this.garageMode) {
      const f = this.camera.getWorldDirection(this.tmp).setY(0).normalize().multiplyScalar(this.showcase ? 0 : SHADOW_HALF * 0.55);
      const d = this.ambience.lightDir;
      const side = this.tmpA.set(d.z, 0, -d.x).normalize();
      const up = this.tmpB.crossVectors(d, side);
      const texel = (2 * SHADOW_HALF) / this.moon.shadow.mapSize.x;
      const p = f.add(player.position);
      const a = Math.round(p.dot(side) / texel) * texel, b = Math.round(p.dot(up) / texel) * texel, c = p.dot(d);
      const t0 = this.moon.target.position;
      t0.set(0, 0, 0).addScaledVector(side, a).addScaledVector(up, b).addScaledVector(d, c);
      this.moon.position.copy(t0).addScaledVector(d, 170);
    }

    if (this.post) {
      // Flou radial de vitesse : au-delà de 130 km/h et sous nitro.
      const kmh = Math.hypot(ps.vx, ps.vz) * 3.6;
      const target = this.showcase || this.garageMode ? 0 : Math.min(1, Math.max(0, (kmh - 130) / 120)) * 0.55 + ps.boost * 0.45 * Math.min(1, kmh / 80);
      this.post.speedBlur += (target - this.post.speedBlur) * Math.min(1, dt * 4);
      this.post.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  /** Fumée, traces de gomme, étincelles et flammes, d'après l'état de chaque voiture. */
  private updateEffects(dt: number): void {
    this.sim.cars.forEach((car, i) => {
      const s = car.state, vis = this.cars[i], fx = this.fx[i];
      const h = vis.root.rotation.y, cx = vis.root.position.x, cz = vis.root.position.z;
      const ch = Math.cos(h), sh = Math.sin(h);
      const pitch = Math.tan(vis.root.rotation.x), roll = Math.tan(vis.root.rotation.z);
      const wheels = vis.rearWheels.map((w) => ({
        x: cx + w.x * ch + w.z * sh, z: cz - w.x * sh + w.z * ch, y: vis.root.position.y + w.x * roll - w.z * pitch,
      }));
      const speed = Math.hypot(s.vx, s.vz);
      const sliding = s.slip > 0.32 && speed > 2.5 && !s.air;
      const gy = vis.root.position.y;
      if (fx.lastWheels && (fx.lastWheels[0].x - wheels[0].x) ** 2 + (fx.lastWheels[0].z - wheels[0].z) ** 2 > 25) fx.lastWheels = null;
      if (sliding && fx.lastWheels) {
        wheels.forEach((w, k) => this.skids.add(fx.lastWheels![k].x, fx.lastWheels![k].z, w.x, w.z, 0.24, w.y));
        fx.smokeDebt += dt * 40 * s.slip;
        while (fx.smokeDebt >= 1) {
          fx.smokeDebt -= 1;
          const w = wheels[(Math.random() * 2) | 0];
          this.smoke.emit(
            w.x + (Math.random() - 0.5) * 0.4, gy + 0.25, w.z + (Math.random() - 0.5) * 0.4,
            s.vx * 0.12 + (Math.random() - 0.5) * 1.5, 0.6 + Math.random() * 0.8, s.vz * 0.12 + (Math.random() - 0.5) * 1.5,
            0.6 + Math.random() * 0.4, 1.7, 1.1 + Math.random() * 0.7,
          );
        }
      }
      fx.lastWheels = wheels;

      // Choc : gerbe d'étincelles à l'avant de la voiture.
      if (s.impact > fx.lastImpact + 0.12) {
        const n = Math.round(10 + s.impact * 30);
        for (let k = 0; k < n; k++) {
          const side = Math.random() < 0.5 ? -1 : 1;
          const px = cx + side * 0.8 * ch + 2.1 * sh, pz = cz - side * 0.8 * sh + 2.1 * ch;
          const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 7;
          this.sparks.emit(px, gy + 0.4, pz, Math.cos(a) * v, 1 + Math.random() * 4, Math.sin(a) * v, 0.09, -0.08, 0.35 + Math.random() * 0.4, gy);
        }
      }
      fx.lastImpact = s.impact;

      fx.flamePower += ((s.boost ? 1 : 0) - fx.flamePower) * Math.min(1, dt * 10);
      fx.flames.set(fx.flamePower, this.time);
    });
    this.smoke.update(dt, 0.2);
    this.sparks.update(dt, 1);
  }
}
