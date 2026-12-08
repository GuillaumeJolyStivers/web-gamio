import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { Input } from '../core/input';
import { audio } from '../core/audio';
import { hashSeed, clamp } from '../core/rng';
import type { Stats } from '../core/stats';
import { computeStats, computeRunXp, grantXp, runScore } from '../core/progression';
import { clearRun, emptyRunStats, markLooted, saveMeta, saveRun, type MetaSave, type RunSave } from '../core/save';
import { classById, type ClassDef, type ClassId } from '../data/classes';
import { zoneById, ZONES, FLOORS_PER_RUN, BOSS_FLOORS, type ZoneDef, type ZoneId } from '../data/zones';
import { ARTIFACTS, ARTIFACT_MAX_LEVEL, artifactById } from '../data/artifacts';
import { IMPLANTS, type ImplantDef } from '../data/implants';
import { CELL, flowField, generateLevel, worldToCell, type EnemyKind, type Level } from '../world/levelgen';
import { buildLevel, type LevelVisuals } from '../world/levelbuild';
import { collideCircle, groundHeight, raycastWorld, raySphere, lineOfSight } from '../world/physics';
import { Enemy, type EnemyCtx } from './enemies';
import { Projectiles } from './projectiles';
import { Beams, DamageNumbers, FlashLights, Particles } from './fx';
import { ViewModel } from './viewmodel';
import { Hud } from '../ui/hud';
import { Rng } from '../core/rng';

export type GameState = 'menu' | 'playing' | 'paused' | 'choice' | 'transition' | 'dead';

export interface EndReport {
  outcome: 'mort' | 'abandon' | 'victoire';
  classId: ClassId;
  zone: ZoneId;
  floor: number;
  xp: ReturnType<typeof computeRunXp>;
  levelsGained: number;
  newLevel: number;
  cores: number;
  artifacts: string[];
  score: number;
  stats: RunSave['stats'];
  unlocked: ZoneId | null;
  best: boolean;
}

export interface GameEvents {
  onPause(): void;
  onChoice(options: ImplantDef[], floor: number): void;
  onEnd(report: EndReport): void;
}

interface Pickup {
  mesh: THREE.Object3D;
  kind: 'health' | 'cores' | 'artifact' | 'core';
  x: number;
  z: number;
  y: number;
  value: number;
  t: number;
  vel?: THREE.Vector3;
}

interface Turret {
  group: THREE.Group;
  head: THREE.Object3D;
  pos: THREE.Vector3;
  life: number;
  fireT: number;
}

const PLAYER_R = 0.38;
const EYE = 1.62;
const GRAVITY = 22;

export class Game {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  composer: EffectComposer | null = null;
  vmScene = new THREE.Scene();
  vmCamera = new THREE.PerspectiveCamera(62, 1, 0.01, 10);
  private vmMuzzleLight = new THREE.PointLight(0xffaa55, 0, 3, 1.5);
  bloom: UnrealBloomPass | null = null;
  input: Input;
  hud = new Hud();
  state: GameState = 'menu';
  events: GameEvents;

  meta: MetaSave;
  run: RunSave | null = null;
  stats!: Stats;
  cls!: ClassDef;
  zone!: ZoneDef;
  level: Level | null = null;
  visuals: LevelVisuals | null = null;
  enemies: Enemy[] = [];
  pickups: Pickup[] = [];
  turrets: Turret[] = [];
  projectiles: Projectiles;
  particles: Particles;
  beams: Beams;
  flashes: FlashLights;
  dmgNums: DamageNumbers;
  viewModel: ViewModel | null = null;
  seen: Uint8Array = new Uint8Array(0);
  exitSeen = false;

  private lampLights: THREE.PointLight[] = [];
  private hemi: THREE.HemisphereLight;
  private flashlight: THREE.SpotLight;
  private muzzleLight: THREE.PointLight;
  private clock = new THREE.Timer();
  private time = 0;
  private lightT = 0;
  private flowT = 0;
  private flow: Int16Array | null = null;
  private flowCell = -1;
  private mapT = 0;
  private bigMap = false;
  private hitstop = 0;
  private trauma = 0;
  private fadeEl = document.getElementById('fade')!;
  private transitionT = 0;
  private deadT = 0;
  private bossAlive = false;
  private boss: Enemy | null = null;
  private floorCores = 0;
  private pendingEnd: EndReport | null = null;

  // état du joueur
  p = {
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    vy: 0,
    yaw: 0,
    pitch: 0,
    hp: 100,
    shield: 0,
    shieldDelay: 0,
    onGround: true,
    groundY: 0,
    ammo: 0,
    mag: 0,
    reloadT: 0,
    fireT: 0,
    abilityT: 0,
    abilityMax: 1,
    abilityActiveT: 0,
    bonusShotT: 0,
    dashT: 0,
    dashDir: new THREE.Vector3(),
    dashHit: new Set<number>(),
    invulnT: 0,
    spreadBloom: 0,
    landDip: 0,
    stepT: 0,
    triggerHeld: false,
    kick: 0,
    regenAcc: 0,
  };

  constructor(canvas: HTMLCanvasElement, meta: MetaSave, events: GameEvents) {
    this.meta = meta;
    this.events = events;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.autoClear = false;
    this.vmScene.add(this.vmCamera);
    this.vmScene.add(new THREE.HemisphereLight(0x9fb4d8, 0x101018, 1.4));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(-1, 2, 1);
    this.vmScene.add(key);
    this.vmMuzzleLight.position.set(0.2, -0.1, -0.8);
    this.vmCamera.add(this.vmMuzzleLight);
    this.camera = new THREE.PerspectiveCamera(meta.settings.fov, 1, 0.05, 320);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    this.hemi = new THREE.HemisphereLight(0x334466, 0x0a0a10, 0.9);
    this.scene.add(this.hemi);
    for (let k = 0; k < 8; k++) {
      const l = new THREE.PointLight(0xffffff, 0, 20, 1.3);
      this.scene.add(l);
      this.lampLights.push(l);
    }
    this.flashlight = new THREE.SpotLight(0xdde8ff, 70, 30, 0.55, 0.6, 1.3);
    this.flashlight.position.set(0.15, -0.1, 0);
    this.flashlight.target.position.set(0, 0, -5);
    this.camera.add(this.flashlight, this.flashlight.target);
    this.muzzleLight = new THREE.PointLight(0xffaa55, 0, 10, 1.5);
    this.muzzleLight.position.set(0.25, -0.15, -0.9);
    this.camera.add(this.muzzleLight);

    this.projectiles = new Projectiles(this.scene);
    this.particles = new Particles(this.scene);
    this.beams = new Beams(this.scene);
    this.flashes = new FlashLights(this.scene, 3);
    this.dmgNums = new DamageNumbers(document.getElementById('dmgnums')!);

    this.input = new Input(canvas, document.getElementById('touch')!);
    this.input.onPointerLockLost = () => {
      if (this.state === 'playing') this.pause();
    };
    canvas.addEventListener('click', () => {
      if (this.state === 'playing' && !this.input.locked) this.input.requestLock();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'playing') this.pause();
    });
    this.bindTouchButtons();

    this.applyQuality();
    window.addEventListener('resize', () => this.resize());
    this.resize();
    this.renderer.setAnimationLoop(() => this.frame());
  }

  // ---------- Réglages
  applyQuality() {
    const s = this.meta.settings;
    let q = s.quality;
    if (q === 'auto') q = this.input.touchMode ? 'bas' : 'moyen';
    const dpr = window.devicePixelRatio || 1;
    const ratio = q === 'bas' ? Math.min(dpr, 1) * 0.8 : q === 'moyen' ? Math.min(dpr, 1.25) : Math.min(dpr, 2);
    this.renderer.setPixelRatio(ratio);
    if (q === 'bas') {
      this.composer = null;
      this.bloom = null;
    } else {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), q === 'haut' ? 0.85 : 0.7, 0.5, 0.62);
      this.composer.addPass(this.bloom);
      // l'arme est rendue après le bloom pour rester nette
      const vmPass = new RenderPass(this.vmScene, this.vmCamera);
      vmPass.clear = false;
      vmPass.clearDepth = true;
      this.composer.addPass(vmPass);
      this.composer.addPass(new OutputPass());
    }
    this.camera.fov = s.fov;
    audio.volume = s.volume;
    audio.setMuted(s.muted);
    this.resize();
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer?.setSize(w, h);
    this.camera.aspect = w / h;
    // en portrait, on conserve un champ horizontal confortable
    const fov = this.meta.settings.fov;
    this.camera.fov = w < h ? Math.min(110, (2 * Math.atan(Math.tan((fov * 0.85 * Math.PI) / 360) * (h / w)) * 180) / Math.PI) : fov;
    this.camera.updateProjectionMatrix();
    this.vmCamera.aspect = w / h;
    this.vmCamera.updateProjectionMatrix();
    this.particles.setScale(h * this.renderer.getPixelRatio());
  }

  private bindTouchButtons() {
    const $ = (id: string) => document.getElementById(id)!;
    this.input.bindButton($('t-fire'), () => (this.input.touchFire = true), () => (this.input.touchFire = false));
    this.input.bindButton($('t-ability'), () => this.input.press('KeyE'));
    this.input.bindButton($('t-reload'), () => this.input.press('KeyR'));
    this.input.bindButton($('t-jump'), () => this.input.press('Space'));
    this.input.bindButton($('t-pause'), () => this.input.press('KeyP'));
    this.input.bindButton($('t-map'), () => this.input.press('Tab'));
  }

  // ---------- Cycle de run
  startRun(classId: ClassId, zone: ZoneId) {
    this.run = {
      v: 1,
      classId,
      zone,
      floor: 1,
      seed: (Math.random() * 2 ** 31) | 0,
      hp: 1,
      implants: {},
      stats: emptyRunStats(),
    };
    this.meta.runs++;
    saveMeta(this.meta);
    this.loadFloor();
  }

  continueRun(run: RunSave) {
    this.run = run;
    this.loadFloor();
  }

  private clearFloor() {
    for (const e of this.enemies) e.dispose(this.scene);
    this.enemies = [];
    for (const p of this.pickups) this.scene.remove(p.mesh);
    this.pickups = [];
    for (const t of this.turrets) this.scene.remove(t.group);
    this.turrets = [];
    if (this.visuals) {
      this.scene.remove(this.visuals.group);
      this.visuals.dispose();
      this.visuals = null;
    }
    if (this.viewModel) {
      this.vmCamera.remove(this.viewModel.root);
      this.viewModel.dispose();
      this.viewModel = null;
    }
    this.projectiles.clear();
    this.particles.clear();
    this.beams.clear();
    this.flashes.clear();
    this.dmgNums.clear();
    this.boss = null;
    this.bossAlive = false;
    this.hud.boss(null);
  }

  loadFloor() {
    const run = this.run!;
    this.clearFloor();
    this.cls = classById(run.classId);
    this.zone = zoneById(run.zone);
    this.stats = computeStats(this.meta, run.classId, run.implants);
    const isBoss = BOSS_FLOORS.includes(run.floor);
    const seed = hashSeed(run.seed, run.floor, run.zone);
    const lvl = generateLevel({ seed, floor: run.floor, boss: isBoss, vaultChance: 0.3 + run.floor * 0.02 });
    this.level = lvl;
    this.visuals = buildLevel(lvl, this.zone, seed);
    this.scene.add(this.visuals.group);
    this.seen = new Uint8Array(lvl.w * lvl.h);
    this.exitSeen = false;
    this.flow = null;
    this.flowCell = -1;

    // ambiance
    const z = this.zone;
    this.scene.background = new THREE.Color(z.sky);
    this.scene.fog = new THREE.FogExp2(z.fog, z.fogDensity);
    this.hemi.color.set(z.ambient);
    this.hemi.groundColor.set('#050508');
    this.hemi.intensity = z.ceiling ? 2.2 : 2.8;
    for (const l of this.lampLights) {
      l.color.set(z.lamp);
      l.intensity = 0;
    }

    // ennemis
    const f = run.floor;
    const hpMult = z.difficulty * (1 + 0.15 * (f - 1));
    const dmgMult = Math.pow(z.difficulty, 0.75) * (1 + 0.09 * (f - 1));
    for (const s of lvl.spawns) {
      const bossMult = s.kind === 'boss' ? (f >= 10 ? 1.4 : 1) : 1;
      const e = new Enemy(s.kind, s.elite, z, s.x, s.z, hpMult * bossMult, dmgMult, s.room);
      this.enemies.push(e);
      this.scene.add(e.model.root);
      if (s.kind === 'boss') {
        this.boss = e;
        this.bossAlive = true;
      }
    }
    // objets
    const looted = run.looted?.includes(f) ?? false;
    for (const pk of lvl.pickups) {
      if (pk.kind === 'artifact' && looted) continue;
      this.spawnPickup(pk.kind, pk.x, pk.z, pk.kind === 'cores' ? 6 + f * 2 : 0);
    }

    // joueur
    const p = this.p;
    p.pos.set(lvl.start.x, 0, lvl.start.z);
    p.vel.set(0, 0, 0);
    p.vy = 0;
    p.yaw = lvl.start.yaw;
    p.pitch = 0;
    p.hp = Math.max(1, run.hp * this.stats.maxHp);
    p.shield = this.stats.shieldMax;
    p.mag = Math.max(1, Math.round(this.cls.weapon.mag * this.stats.magSize));
    p.ammo = p.mag;
    p.reloadT = 0;
    p.fireT = 0;
    p.abilityMax = this.cls.ability.cooldown * this.stats.abilityCd;
    p.abilityT = 0;
    p.abilityActiveT = 0;
    p.bonusShotT = 0;
    p.dashT = 0;
    p.invulnT = 1;
    p.groundY = 0;
    this.trauma = 0;
    this.floorCores = 0;

    this.viewModel = new ViewModel(this.cls.weapon.kind, this.cls.color);
    this.vmCamera.add(this.viewModel.root);
    this.muzzleLight.color.set(this.cls.color);
    this.vmMuzzleLight.color.set(this.cls.color);

    this.hud.setStatic(`${z.name} — étage ${f}/${FLOORS_PER_RUN}`, this.cls.weapon.name, this.cls.ability.name, this.input.touchMode ? '' : 'E');
    this.hud.setImplants(run.implants);
    this.hud.setObjective(isBoss ? `Éliminer ${z.boss}` : 'Trouver l\'ascenseur');
    this.hud.show(true);
    document.getElementById('touch')!.classList.toggle('hidden', !this.input.touchMode);
    this.hud.banner(isBoss ? z.boss.toUpperCase() : `ÉTAGE ${f}`, isBoss ? 'Signature hostile majeure détectée' : z.subtitle, 3.2);

    // sauvegarde de début d'étage
    run.hp = p.hp / this.stats.maxHp;
    saveRun(run);

    audio.startAmbient(z.style);
    if (isBoss) audio.play('boss');
    this.fadeEl.classList.remove('on');
    this.state = 'playing';
    this.input.requestLock();
    this.clock.update();
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.input.releaseLock();
    this.input.resetTouch();
    this.events.onPause();
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.input.requestLock();
    this.clock.update();
  }

  abandon() {
    this.endRun('abandon');
  }

  quitToTitle() {
    // la run reste sauvegardée au début de l'étage courant
    this.clearFloor();
    this.state = 'menu';
    this.hud.show(false);
    document.getElementById('touch')!.classList.add('hidden');
    audio.stopAmbient();
    this.input.releaseLock();
  }

  chooseImplant(id: string | null) {
    const run = this.run!;
    if (id) run.implants[id] = (run.implants[id] ?? 0) + 1;
    run.floor++;
    this.loadFloor();
  }

  private implantOptions(): ImplantDef[] {
    const run = this.run!;
    const rng = new Rng(hashSeed(run.seed, run.floor, 'imp'));
    const pool = IMPLANTS.filter(i => (run.implants[i.id] ?? 0) < i.max);
    const out: ImplantDef[] = [];
    while (out.length < 3 && pool.length) {
      const pick = rng.weighted(pool, i => [10, 4, 1.4][i.rarity]);
      out.push(pick);
      pool.splice(pool.indexOf(pick), 1);
    }
    return out;
  }

  private floorComplete() {
    const run = this.run!;
    run.stats.floorsCleared++;
    run.hp = this.p.hp / this.stats.maxHp;
    const z = this.zone;
    this.meta.best[z.id] = Math.max(this.meta.best[z.id] ?? 0, run.floor);
    saveMeta(this.meta);
    if (run.floor >= FLOORS_PER_RUN) {
      this.endRun('victoire');
      return;
    }
    this.state = 'choice';
    this.input.releaseLock();
    this.events.onChoice(this.implantOptions(), run.floor);
  }

  private endRun(outcome: EndReport['outcome']) {
    const run = this.run!;
    const meta = this.meta;
    const xp = computeRunXp(run.stats, run.zone, this.stats?.xpGain ?? 1, outcome);
    const levels = grantXp(meta, run.classId, xp.total);
    const cores = run.stats.cores;
    meta.cores += cores;
    const score = runScore(run.stats, run.zone);
    const best = score > meta.bestScore;
    if (best) meta.bestScore = score;
    saveMeta(meta);
    clearRun();
    const report: EndReport = {
      outcome, classId: run.classId, zone: run.zone, floor: run.floor, xp,
      levelsGained: levels, newLevel: meta.classes[run.classId].level, cores,
      artifacts: run.stats.artifactsFound, score, stats: run.stats, unlocked: null, best,
    };
    this.pendingEnd = report;
    this.run = null;
    this.quitToTitle();
    this.events.onEnd(report);
  }

  // ---------- Objets
  private spawnPickup(kind: Pickup['kind'], x: number, z: number, value: number) {
    let mesh: THREE.Object3D;
    if (kind === 'health') {
      const g = new THREE.Group();
      const m = new THREE.MeshBasicMaterial({ color: 0x3dff8b });
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.16), m));
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.16), m));
      mesh = g;
    } else if (kind === 'artifact') {
      const g = new THREE.Group();
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 0.9, 6), new THREE.MeshStandardMaterial({ color: 0x222833, metalness: 0.7, roughness: 0.3 }));
      ped.position.y = -0.8;
      const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: 0xff4fd8 }));
      gem.name = 'gem';
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 6, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xff4fd8, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }));
      beam.position.y = 2;
      g.add(ped, gem, beam);
      mesh = g;
    } else {
      const big = kind === 'cores';
      const m = new THREE.MeshBasicMaterial({ color: 0xffb703 });
      const g = new THREE.Group();
      const n = big ? 3 : 1;
      for (let k = 0; k < n; k++) {
        const o = new THREE.Mesh(new THREE.OctahedronGeometry(big ? 0.18 : 0.11, 0), m);
        o.position.set((k - 1) * 0.2, k === 1 ? 0.1 : 0, 0);
        g.add(o);
      }
      mesh = g;
    }
    const y = kind === 'artifact' ? 1.3 : kind === 'core' ? 0.6 : 0.7;
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.pickups.push({ mesh, kind, x, z, y, value, t: Math.random() * 6 });
    return this.pickups[this.pickups.length - 1];
  }

  private dropCores(x: number, z: number, n: number) {
    const count = Math.min(6, Math.max(1, Math.round(n / 2)));
    const per = n / count;
    for (let k = 0; k < count; k++) {
      const pk = this.spawnPickup('core', x, z, per);
      pk.vel = new THREE.Vector3((Math.random() - 0.5) * 5, 4 + Math.random() * 3, (Math.random() - 0.5) * 5);
      pk.y = 1;
    }
  }

  private collectArtifact() {
    const run = this.run!;
    const owned = ARTIFACTS.filter(a => (this.meta.artifacts[a.id] ?? 0) > 0);
    const missing = ARTIFACTS.filter(a => !(this.meta.artifacts[a.id] > 0));
    const upgradable = owned.filter(a => this.meta.artifacts[a.id] < ARTIFACT_MAX_LEVEL);
    const rng = new Rng(hashSeed(run.seed, run.floor, 'art', run.stats.artifactsFound.length));
    let msg: string;
    let color = '#ff4fd8';
    if (missing.length) {
      const a = rng.pick(missing);
      this.meta.artifacts[a.id] = 1;
      run.stats.artifactsFound.push(a.id);
      msg = `<b>Artefact découvert : ${a.name}</b><br>${a.desc.replace('{v}', a.value(1))}`;
      color = a.color;
    } else if (upgradable.length) {
      const a = rng.pick(upgradable);
      this.meta.artifacts[a.id]++;
      run.stats.artifactsFound.push(a.id);
      msg = `<b>${a.name} renforcé → niv. ${this.meta.artifacts[a.id]}</b>`;
      color = a.color;
    } else {
      run.stats.cores += 150;
      msg = '<b>Artefact recyclé : +150 noyaux</b>';
    }
    saveMeta(this.meta);
    run.looted = [...(run.looted ?? []), run.floor];
    markLooted(run.floor);
    // applique immédiatement le bonus
    const oldMax = this.stats.maxHp;
    this.stats = computeStats(this.meta, run.classId, run.implants);
    this.p.hp *= this.stats.maxHp / oldMax;
    this.hud.notify(msg, color, 5);
    audio.play('artifact');
  }

  // ---------- Boucle
  private frame() {
    this.clock.update();
    let dt = Math.min(0.05, this.clock.getDelta());
    if (this.state === 'playing' || this.state === 'transition' || this.state === 'dead') {
      if (this.hitstop > 0) {
        this.hitstop -= dt;
        dt *= 0.08;
      }
      this.update(dt);
    } else if (this.state === 'menu') {
      this.updateMenuCamera(dt);
    }
    this.input.endFrame();
    if (this.composer && this.state !== 'menu') this.composer.render();
    else {
      this.renderer.clear();
      this.renderer.render(this.scene, this.camera);
      if (this.state !== 'menu' && this.viewModel) {
        this.renderer.clearDepth();
        this.renderer.render(this.vmScene, this.vmCamera);
      }
    }
  }

  private menuT = 0;
  private menuScene: THREE.Group | null = null;
  private updateMenuCamera(dt: number) {
    this.menuT += dt;
    if (!this.menuScene) this.buildMenuScene();
    this.camera.position.set(Math.sin(this.menuT * 0.1) * 9, 2.4, Math.cos(this.menuT * 0.1) * 9);
    this.camera.rotation.set(-0.05, Math.atan2(this.camera.position.x, this.camera.position.z), 0);
    if (this.menuScene) this.menuScene.rotation.y += dt * 0.15;
  }

  private buildMenuScene() {
    const g = new THREE.Group();
    this.scene.background = new THREE.Color('#05070d');
    this.scene.fog = new THREE.FogExp2('#05070d', 0.05);
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), new THREE.MeshStandardMaterial({ color: 0x223044, flatShading: true, metalness: 0.7, roughness: 0.3 }));
    core.position.y = 2.2;
    g.add(core);
    for (let k = 0; k < 3; k++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(2.2 + k * 0.5, 0.05, 4, 48), new THREE.MeshBasicMaterial({ color: [0x25d8ff, 0xff2e88, 0x39ff9f][k] }));
      r.position.y = 2.2;
      r.rotation.set(k * 0.9 + 0.4, k * 0.6, 0);
      g.add(r);
    }
    const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 6), new THREE.MeshStandardMaterial({ color: 0x0c1018, metalness: 0.6, roughness: 0.4 }));
    floor.rotation.x = -Math.PI / 2;
    g.add(floor);
    const l = new THREE.PointLight(0x25d8ff, 30, 20, 1.5);
    l.position.set(0, 5, 0);
    g.add(l);
    this.scene.add(g);
    this.menuScene = g;
  }

  showMenuScene(v: boolean) {
    if (v && !this.menuScene) this.buildMenuScene();
    if (this.menuScene) this.menuScene.visible = v;
    if (v) {
      this.scene.background = new THREE.Color('#05070d');
      this.scene.fog = new THREE.FogExp2('#05070d', 0.05);
      for (const l of this.lampLights) l.intensity = 0;
      this.flashlight.intensity = 0;
    } else this.flashlight.intensity = 70;
  }

  private update(dt: number) {
    const run = this.run;
    const level = this.level;
    if (!run || !level || !this.visuals) return;
    this.time += dt;
    const p = this.p;
    const s = this.stats;

    if (this.state === 'playing') {
      run.stats.time += dt;
      if (this.input.wasPressed('Escape', 'KeyP')) {
        this.pause();
        return;
      }
      if (this.input.wasPressed('Tab')) this.bigMap = !this.bigMap;
      if (this.input.wasPressed('KeyM')) {
        this.meta.settings.muted = !this.meta.settings.muted;
        audio.setMuted(this.meta.settings.muted);
        saveMeta(this.meta);
        document.dispatchEvent(new Event('mutechange'));
      }
      this.updatePlayer(dt);
    }

    // ennemis
    this.updateFlow();
    const ctx = this.enemyCtx(dt);
    for (const e of this.enemies) e.update(ctx);
    // séparation
    for (let a = 0; a < this.enemies.length; a++) {
      const ea = this.enemies[a];
      if (ea.dead) continue;
      for (let b = a + 1; b < this.enemies.length; b++) {
        const eb = this.enemies[b];
        if (eb.dead) continue;
        const dx = eb.pos.x - ea.pos.x;
        const dz = eb.pos.z - ea.pos.z;
        const r = ea.radius + eb.radius;
        const d2 = dx * dx + dz * dz;
        if (d2 < r * r && d2 > 1e-6) {
          const d = Math.sqrt(d2);
          const push = (r - d) * 0.5;
          ea.pos.x -= (dx / d) * push;
          ea.pos.z -= (dz / d) * push;
          eb.pos.x += (dx / d) * push;
          eb.pos.z += (dz / d) * push;
        }
      }
      // pas dans le joueur
      if (ea.def.hover === 0) {
        const dx = ea.pos.x - p.pos.x;
        const dz = ea.pos.z - p.pos.z;
        const r = ea.radius + PLAYER_R;
        const d2 = dx * dx + dz * dz;
        if (d2 < r * r && d2 > 1e-6) {
          const d = Math.sqrt(d2);
          ea.pos.x += (dx / d) * (r - d);
          ea.pos.z += (dz / d) * (r - d);
        }
      }
    }
    // retire les cadavres
    for (let k = this.enemies.length - 1; k >= 0; k--) {
      const e = this.enemies[k];
      if (e.dead && e.deadT > 1.4) {
        e.dispose(this.scene);
        this.enemies.splice(k, 1);
      }
    }

    // projectiles
    const eye = this.camera.position;
    this.projectiles.update(dt, level, eye, PLAYER_R + 0.1,
      pr => this.damagePlayer(pr.dmg, pr.pos),
      pr => this.particles.emit(pr.pos.x, pr.pos.y, pr.pos.z, 6, pr.color, 3, 0.3, 0.15, 4));

    this.updateTurrets(dt);
    this.updatePickups(dt);
    this.updateLights(dt);
    this.particles.update(dt);
    this.beams.update(dt);
    this.flashes.update(dt);
    this.dmgNums.update(dt, this.camera, window.innerWidth, window.innerHeight);
    this.muzzleLight.intensity = Math.max(0, this.muzzleLight.intensity - dt * 120);
    this.vmMuzzleLight.intensity = this.muzzleLight.intensity * 0.15;

    // décor animé
    const v = this.visuals;
    v.exitRing.rotation.z += dt * 1.5;
    const locked = this.bossAlive;
    const exitCol = locked ? 0xff3355 : 0x3dff8b;
    (v.exitRing.material as THREE.MeshBasicMaterial).color.set(exitCol);
    (v.exitBeam.material as THREE.MeshBasicMaterial).color.set(exitCol);
    (v.exitBeam.material as THREE.MeshBasicMaterial).opacity = 0.1 + Math.sin(this.time * 3) * 0.04;
    if (v.dust) v.dust.position.y = Math.sin(this.time * 0.3) * 0.3;

    // boss
    if (this.boss) {
      if (this.boss.dead) {
        this.hud.boss(null);
      } else if (this.boss.active) this.hud.boss(this.boss.name, this.boss.hp / this.boss.maxHp);
    }

    // sortie
    if (this.state === 'playing') {
      const dx = p.pos.x - level.exit.x;
      const dz = p.pos.z - level.exit.z;
      if (dx * dx + dz * dz < 1.6 * 1.6 && p.pos.y < 0.5) {
        if (this.bossAlive) {
          if (this.time % 2 < dt) this.hud.notify('Ascenseur verrouillé : éliminez le boss', '#ff3355', 1.5);
        } else {
          this.state = 'transition';
          this.transitionT = 1.2;
          audio.play('exit');
          this.fadeEl.classList.add('on');
          this.input.releaseLock();
        }
      }
    } else if (this.state === 'transition') {
      this.transitionT -= dt;
      this.camera.position.y += dt * 2;
      if (this.transitionT <= 0) this.floorComplete();
    } else if (this.state === 'dead') {
      this.deadT -= dt;
      this.camera.position.y = Math.max(0.3, this.camera.position.y - dt * 2);
      this.camera.rotation.z = Math.min(0.6, this.camera.rotation.z + dt);
      if (this.deadT <= 0) this.endRun('mort');
      return;
    }

    // HUD
    this.hud.update(dt, {
      hp: p.hp, maxHp: s.maxHp, shield: p.shield, shieldMax: s.shieldMax,
      ammo: p.ammo, mag: p.mag, reloading: p.reloadT,
      abilityReady: 1 - p.abilityT / p.abilityMax, abilityActive: p.abilityActiveT > 0,
      cores: run.stats.cores, time: run.stats.time, lowHp: p.hp / s.maxHp < 0.3,
    });
    this.hud.spread(p.spreadBloom * 200 + (Math.hypot(p.vel.x, p.vel.z) > 1 ? 4 : 0));
    this.mapT -= dt;
    if (this.mapT <= 0) {
      this.mapT = 0.1;
      this.revealMap();
      const visibleEnemies = this.enemies.filter(e => !e.dead && e.active && this.seen[worldToCell(e.pos.x, e.pos.z).j * level.w + worldToCell(e.pos.x, e.pos.z).i]).map(e => ({ x: e.pos.x, z: e.pos.z, boss: e.kind === 'boss' }));
      this.hud.drawMap(level, this.seen, p.pos.x, p.pos.z, p.yaw, this.exitSeen, visibleEnemies, this.cls.color, false);
      this.hud.bigmap.classList.toggle('hidden', !this.bigMap);
      if (this.bigMap) this.hud.drawMap(level, this.seen, p.pos.x, p.pos.z, p.yaw, this.exitSeen, visibleEnemies, this.cls.color, true);
    }
  }

  private revealMap() {
    const level = this.level!;
    const { i: pi, j: pj } = worldToCell(this.p.pos.x, this.p.pos.z);
    const R = 4;
    for (let j = pj - R; j <= pj + R; j++)
      for (let i = pi - R; i <= pi + R; i++) {
        if (i < 0 || j < 0 || i >= level.w || j >= level.h) continue;
        const k = j * level.w + i;
        if (this.seen[k]) continue;
        if ((i - pi) ** 2 + (j - pj) ** 2 > R * R) continue;
        const cx = (i + 0.5) * CELL;
        const cz = (j + 0.5) * CELL;
        if (lineOfSight(level, this.p.pos.x, 1.6, this.p.pos.z, cx, 1.6, cz) || Math.abs(i - pi) + Math.abs(j - pj) <= 1) this.seen[k] = 1;
        // révèle aussi la salle entière quand on y entre
      }
    const room = level.roomOf[pj * level.w + pi];
    if (room >= 0) {
      const r = level.rooms[room];
      for (let j = r.y - 1; j <= r.y + r.h; j++) for (let i = r.x - 1; i <= r.x + r.w; i++) if (i >= 0 && j >= 0 && i < level.w && j < level.h) this.seen[j * level.w + i] = 1;
    }
    const ex = worldToCell(level.exit.x, level.exit.z);
    if (this.seen[ex.j * level.w + ex.i]) this.exitSeen = true;
  }

  private updateFlow() {
    const level = this.level!;
    this.flowT -= 1 / 60;
    const { i, j } = worldToCell(this.p.pos.x, this.p.pos.z);
    const cell = j * level.w + i;
    if (cell !== this.flowCell || this.flowT <= 0) {
      this.flowCell = cell;
      this.flowT = 0.5;
      this.flow = flowField(level, i, j, 40);
    }
  }

  private enemyCtx(dt: number): EnemyCtx {
    const game = this;
    return {
      level: this.level!,
      zone: this.zone,
      player: this.camera.position,
      playerFeet: this.p.pos.y,
      flow: this.flow,
      dt,
      time: this.time,
      shoot(from, dir, speed, dmg, color, size, homing) {
        game.projectiles.spawn(from, dir, speed, dmg, color, size, homing);
        audio.play('enemyShot', 0.6);
      },
      melee(e, dmg) {
        game.damagePlayer(dmg, e.pos);
        const c = new THREE.Color(game.zone.neon2);
        game.particles.emit(game.camera.position.x, game.camera.position.y - 0.4, game.camera.position.z, 6, c, 3, 0.3, 0.12);
      },
      summon(kind: EnemyKind, x, z) {
        const p = { x, z };
        collideCircle(game.level!, p, 0.5);
        const run = game.run!;
        const f = run.floor;
        const e = new Enemy(kind, false, game.zone, p.x, p.z, game.zone.difficulty * (1 + 0.15 * (f - 1)), Math.pow(game.zone.difficulty, 0.75) * (1 + 0.09 * (f - 1)), -1);
        e.alert();
        game.enemies.push(e);
        game.scene.add(e.model.root);
        game.particles.emit(p.x, 1, p.z, 30, new THREE.Color(game.zone.neon2), 6, 0.6, 0.3, 2);
      },
      slam(e, radius, dmg) {
        game.explosion(e.pos.clone().setY(0.5), radius, 0, new THREE.Color(game.zone.neon2), false);
        const d = Math.hypot(game.p.pos.x - e.pos.x, game.p.pos.z - e.pos.z);
        if (d < radius + e.radius) game.damagePlayer(dmg, e.pos);
      },
      onBossPhase(e, phase) {
        game.hud.banner(`${e.name.toUpperCase()}`, phase === 1 ? 'Phase 2 — renforts en approche' : 'Phase finale — surcharge critique', 2.2);
        game.trauma = Math.min(1, game.trauma + 0.6);
        audio.play('boss', 0.7);
      },
    };
  }

  // ---------- Joueur
  private updatePlayer(dt: number) {
    const p = this.p;
    const s = this.stats;
    const level = this.level!;
    const input = this.input;
    const set = this.meta.settings;

    // visée
    const look = input.consumeLook();
    const sens = 0.0022 * set.sensitivity;
    p.yaw -= look.x * sens;
    p.pitch -= look.y * sens * (set.invertY ? -1 : 1);
    p.pitch = clamp(p.pitch, -1.45, 1.45);

    // déplacement
    let mx = 0;
    let mz = 0;
    if (input.down('KeyW', 'ArrowUp')) mz += 1;
    if (input.down('KeyS', 'ArrowDown')) mz -= 1;
    if (input.down('KeyA', 'ArrowLeft')) mx -= 1;
    if (input.down('KeyD', 'ArrowRight')) mx += 1;
    mx += input.moveX;
    mz += input.moveY;
    const ml = Math.hypot(mx, mz);
    if (ml > 1) {
      mx /= ml;
      mz /= ml;
    }
    const fx = -Math.sin(p.yaw);
    const fz = -Math.cos(p.yaw);
    const rx = Math.cos(p.yaw);
    const rz = -Math.sin(p.yaw);
    const firing = input.mouseDown || input.touchFire;
    const sprint = (input.down('ShiftLeft', 'ShiftRight') || (input.touchMode && ml > 0.95)) && mz > 0.3 && !firing;
    const speed = s.moveSpeed * (sprint ? 1.45 : 1);
    const wantX = (fx * mz + rx * mx) * speed;
    const wantZ = (fz * mz + rz * mx) * speed;
    const accel = p.onGround ? 14 : 4;
    p.vel.x += (wantX - p.vel.x) * Math.min(1, accel * dt);
    p.vel.z += (wantZ - p.vel.z) * Math.min(1, accel * dt);

    if (p.dashT > 0) {
      p.dashT -= dt;
      p.vel.copy(p.dashDir).multiplyScalar(50);
      // dégâts de traversée
      if (s.dashDamage > 0)
        for (const e of this.enemies) {
          if (e.dead || p.dashHit.has(e.id)) continue;
          if (Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < e.radius + 1.4) {
            p.dashHit.add(e.id);
            this.applyDamage(e, s.dashDamage * s.damage, false, false, e.bodyCenter(new THREE.Vector3()), null);
          }
        }
      if (p.dashT <= 0) p.vel.multiplyScalar(0.25);
    }

    p.pos.x += p.vel.x * dt;
    p.pos.z += p.vel.z * dt;
    const c = { x: p.pos.x, z: p.pos.z };
    collideCircle(level, c, PLAYER_R, p.pos.y);
    p.pos.x = c.x;
    p.pos.z = c.z;

    // saut et gravité (les caisses servent de plateformes)
    const gh = groundHeight(level, p.pos.x, p.pos.z, PLAYER_R);
    if (input.wasPressed('Space') && p.onGround) {
      p.vy = 7;
      p.onGround = false;
    }
    p.vy -= GRAVITY * dt;
    p.pos.y += p.vy * dt;
    if (p.pos.y <= gh) {
      if (!p.onGround && p.vy < -6) p.landDip = Math.min(0.25, -p.vy * 0.02);
      p.pos.y = gh;
      p.vy = 0;
      p.onGround = true;
    } else if (p.pos.y > gh + 0.05) p.onGround = false;

    // pas
    const hs = Math.hypot(p.vel.x, p.vel.z);
    if (p.onGround && hs > 1) {
      p.stepT += dt * hs * 0.32;
      if (p.stepT > 1) p.stepT -= 1;
    }
    p.landDip = Math.max(0, p.landDip - dt * 1.2);

    // caméra
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
    const shake = this.trauma * this.trauma;
    const tt = this.time * 30;
    const bob = p.onGround ? Math.sin(p.stepT * Math.PI * 2) * 0.045 * Math.min(1, hs / 6) : 0;
    this.camera.position.set(
      p.pos.x + Math.sin(tt * 1.1) * shake * 0.08,
      p.pos.y + EYE + bob - p.landDip + Math.sin(tt * 1.7 + 3) * shake * 0.08,
      p.pos.z,
    );
    p.kick = Math.max(0, p.kick - dt * (2 + p.kick * 12));
    this.camera.rotation.set(clamp(p.pitch + p.kick, -1.5, 1.5) + Math.sin(tt * 1.3 + 1) * shake * 0.04, p.yaw + Math.sin(tt * 0.9 + 2) * shake * 0.04, Math.sin(tt * 0.7) * shake * 0.05);

    // timers
    p.invulnT = Math.max(0, p.invulnT - dt);
    p.bonusShotT = Math.max(0, p.bonusShotT - dt);
    if (p.abilityT > 0) p.abilityT = Math.max(0, p.abilityT - dt);
    if (p.abilityActiveT > 0) p.abilityActiveT = Math.max(0, p.abilityActiveT - dt);
    p.spreadBloom = Math.max(0, p.spreadBloom - dt * 0.12);

    // régénération
    if (s.regen > 0 && p.hp < s.maxHp) this.heal(s.regen * dt, false);
    if (p.shieldDelay > 0) p.shieldDelay -= dt;
    else if (p.shield < s.shieldMax) p.shield = Math.min(s.shieldMax, p.shield + s.shieldRegen * dt);

    // arme
    const w = this.cls.weapon;
    p.fireT = Math.max(0, p.fireT - dt);
    if (p.reloadT > 0) {
      p.reloadT -= dt;
      if (p.reloadT <= 0) p.ammo = p.mag;
    }
    if (input.wasPressed('KeyR') && p.ammo < p.mag && p.reloadT <= 0) this.reload();
    if (firing && p.reloadT <= 0 && p.fireT <= 0) {
      if (p.ammo > 0) {
        if (w.auto || !p.triggerHeld) this.fire();
      } else {
        if (!p.triggerHeld) audio.play('empty');
        this.reload();
      }
    }
    p.triggerHeld = firing;

    // capacité
    if (input.wasPressed('KeyE', 'Mouse2', 'KeyQ', 'KeyF') && p.abilityT <= 0) this.useAbility(mx, mz);

    const ready = 1 - p.fireT / (60 / (w.rpm * s.fireRate));
    this.viewModel?.update(dt, hs, look, ready);
  }

  private reload() {
    const p = this.p;
    if (p.reloadT > 0) return;
    const t = this.cls.weapon.reload * this.stats.reloadTime;
    p.reloadT = t;
    this.viewModel?.startReload(t);
    audio.play('reload');
  }

  private aimDir(spread: number): THREE.Vector3 {
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    // visée assistée tactile
    if (this.input.touchMode) {
      let best: Enemy | null = null;
      let bestDot = Math.cos(0.12);
      const tmp = new THREE.Vector3();
      for (const e of this.enemies) {
        if (e.dead) continue;
        e.bodyCenter(tmp).sub(this.camera.position);
        const d = tmp.length();
        if (d > 40) continue;
        const dot = tmp.normalize().dot(dir);
        if (dot > bestDot) {
          bestDot = dot;
          best = e;
        }
      }
      if (best) {
        const t = best.bodyCenter(new THREE.Vector3()).sub(this.camera.position).normalize();
        dir.lerp(t, 0.65).normalize();
      }
    }
    if (spread > 0) {
      dir.x += (Math.random() - 0.5) * spread * 2;
      dir.y += (Math.random() - 0.5) * spread * 2;
      dir.z += (Math.random() - 0.5) * spread * 2;
      dir.normalize();
    }
    return dir;
  }

  private fire() {
    const p = this.p;
    const s = this.stats;
    const w = this.cls.weapon;
    const run = this.run!;
    p.fireT = 60 / (w.rpm * s.fireRate);
    p.ammo--;
    run.stats.shots++;
    const moving = Math.hypot(p.vel.x, p.vel.z) > 1 ? 1.6 : 1;
    const spread = w.spread * moving + p.spreadBloom;
    p.spreadBloom = Math.min(0.05, p.spreadBloom + w.spread * 0.35);
    const dir = this.aimDir(spread);
    const origin = this.camera.position.clone();
    const muzzle = new THREE.Vector3();
    this.viewModel!.muzzle.getWorldPosition(muzzle);
    this.camera.updateMatrixWorld();
    this.camera.localToWorld(muzzle);
    this.viewModel!.fire(w.kind === 'rail' ? 1.2 : 0.35);
    this.muzzleLight.intensity = w.kind === 'rail' ? 60 : 25;
    p.kick += w.recoil * (0.6 + Math.random() * 0.4);
    p.pitch += w.recoil * 0.15;
    p.yaw += (Math.random() - 0.5) * w.recoil * 0.5;
    this.trauma = Math.min(1, this.trauma + (w.kind === 'rail' ? 0.25 : 0.06));
    audio.play(w.kind);
    this.alertNearby(origin, 18);

    const bonus = p.bonusShotT > 0 ? 2 : 1;
    p.bonusShotT = 0;
    const range = w.range;
    const wall = raycastWorld(this.level!, origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, range, this.zone.ceiling ? this.zone.wallHeight : 0);
    // ennemis touchés le long du rayon
    const hits: { e: Enemy; t: number; head: boolean }[] = [];
    const tmp = new THREE.Vector3();
    for (const e of this.enemies) {
      if (e.dead) continue;
      e.headCenter(tmp);
      let t = raySphere(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, tmp.x, tmp.y, tmp.z, e.headR * 1.15);
      let head = t >= 0;
      if (!head) {
        e.bodyCenter(tmp);
        t = raySphere(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, tmp.x, tmp.y, tmp.z, e.bodyR);
        // le corps couvre aussi le bas : deuxième sphère
        if (t < 0 && e.def.hover === 0) {
          t = raySphere(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, tmp.x, tmp.y * 0.45, tmp.z, e.bodyR * 0.8);
        }
      }
      if (t >= 0 && t < wall.dist) hits.push({ e, t, head });
    }
    hits.sort((a, b) => a.t - b.t);
    const maxHits = 1 + s.pierce;
    let endT = wall.dist;
    let n = 0;
    for (const h of hits) {
      if (n >= maxHits) {
        endT = h.t;
        break;
      }
      n++;
      const point = origin.clone().addScaledVector(dir, h.t);
      this.hitEnemy(h.e, w.damage * s.damage * bonus, h.head, point, dir);
      if (n === maxHits && w.kind !== 'rail') endT = h.t;
    }
    if (n > 0) run.stats.hits++;
    const end = origin.clone().addScaledVector(dir, endT);
    // visuels
    const col = new THREE.Color(this.cls.color);
    if (w.kind === 'rail') {
      this.beams.line(muzzle, end, this.cls.color, 0.05, 0.35);
      this.beams.line(muzzle, end, 0xffffff, 0.015, 0.2);
    } else if (w.kind === 'arc') {
      this.beams.bolt(muzzle, end, this.cls.color, 6);
    } else {
      if (Math.random() < 0.7) this.beams.line(muzzle, end, 0xffd9a0, 0.012, 0.06);
    }
    if (n === 0 || endT === wall.dist) {
      if (wall.dist < range) {
        this.particles.emit(end.x, end.y, end.z, w.kind === 'rail' ? 14 : 5, col, 4, 0.3, 0.1, 8, 0.6, new THREE.Vector3(wall.nx, wall.ny, wall.nz));
      }
    }
    // l'arc électrique rebondit vers les ennemis proches
    if (w.kind === 'arc' && n > 0) {
      this.chainFrom(hits[0].e, w.damage * s.damage * 0.7, w.chain + (Math.random() < s.chainChance ? 1 : 0));
    } else if (n > 0 && s.chainChance > 0 && Math.random() < s.chainChance) {
      this.chainFrom(hits[0].e, w.damage * s.damage * 0.6, 1);
    }
  }

  private chainFrom(from: Enemy, dmg: number, count: number) {
    const done = new Set<number>([from.id]);
    let cur = from;
    for (let c = 0; c < count; c++) {
      let best: Enemy | null = null;
      let bd = 8;
      for (const e of this.enemies) {
        if (e.dead || done.has(e.id)) continue;
        const d = e.pos.distanceTo(cur.pos);
        if (d < bd) {
          bd = d;
          best = e;
        }
      }
      if (!best) return;
      done.add(best.id);
      const a = cur.bodyCenter(new THREE.Vector3());
      const b = best.bodyCenter(new THREE.Vector3());
      this.beams.bolt(a, b, '#7df9ff', 5);
      this.hitEnemy(best, dmg, false, b, null, true);
      cur = best;
    }
  }

  private hitEnemy(e: Enemy, base: number, head: boolean, point: THREE.Vector3, dir: THREE.Vector3 | null, secondary = false) {
    const s = this.stats;
    let dmg = base;
    const crit = Math.random() < s.critChance;
    if (crit) dmg *= s.critMult;
    if (head) dmg *= s.headshotMult;
    if (!secondary && this.p.shield > 0 && s.shieldDamage > 0) dmg *= 1 + s.shieldDamage;
    if (head) this.run!.stats.headshots++;
    this.applyDamage(e, dmg, crit, head, point, dir);
    // explosion
    if (!secondary && s.explosiveChance > 0 && Math.random() < s.explosiveChance) {
      this.explosion(point, 3, dmg * s.explosiveDamage, new THREE.Color('#ff8a3d'), true);
    }
  }

  applyDamage(e: Enemy, dmg: number, crit: boolean, head: boolean, point: THREE.Vector3, dir: THREE.Vector3 | null) {
    if (e.dead) return;
    const s = this.stats;
    if (e.elite || e.kind === 'boss') dmg *= s.eliteDamage;
    const run = this.run!;
    const dealt = Math.min(dmg, e.hp);
    run.stats.damageDealt += dealt;
    if (s.lifesteal > 0) this.heal(dealt * s.lifesteal, false);
    const killed = e.takeHit(dmg, dir ? dir.clone().setY(0).normalize() : undefined);
    this.dmgNums.spawn(point, dmg, head ? 'head' : crit ? 'crit' : 'normal');
    const col = new THREE.Color(this.zone.style === 'ruche' ? '#9dff3a' : this.zone.style === 'colonie' ? '#ff9a3a' : '#ffd27a');
    this.particles.emit(point.x, point.y, point.z, head || crit ? 10 : 5, col, 4, 0.35, 0.12, 8, 0.8, dir ? dir.clone().negate() : undefined);
    if (killed) this.onKill(e);
    else {
      audio.play(head || crit ? 'crit' : 'hit');
      this.hud.hit(head || crit ? 'crit' : 'hit');
    }
  }

  private onKill(e: Enemy) {
    const s = this.stats;
    const run = this.run!;
    const p = this.p;
    run.stats.kills++;
    if (e.elite && e.kind !== 'boss') run.stats.elites++;
    this.hud.hit('kill');
    audio.play('kill');
    const c = e.bodyCenter(new THREE.Vector3());
    this.particles.emit(c.x, c.y, c.z, e.kind === 'boss' ? 120 : 26, new THREE.Color(this.zone.neon2), e.kind === 'boss' ? 12 : 6, 0.8, 0.25, 6);
    this.particles.emit(c.x, c.y, c.z, 12, new THREE.Color('#ffffff'), 3, 0.4, 0.15, 2);
    // butin
    const cores = Math.round(e.cores * s.coreGain * (1 + run.floor * 0.08) * (0.8 + Math.random() * 0.4));
    this.dropCores(e.pos.x, e.pos.z, cores);
    if (Math.random() < (e.elite ? 0.5 : 0.07)) this.spawnPickup('health', e.pos.x, e.pos.z, 0);
    if (s.killHeal > 0) this.heal(s.killHeal, true);
    if (s.killResetCd > 0) p.abilityT = Math.max(0, p.abilityT - p.abilityMax * s.killResetCd);
    if (s.killExplode > 0 && e.kind !== 'boss') this.explosion(c, 3.5, e.maxHp * s.killExplode, new THREE.Color('#ff8a3d'), true);
    if (e.elite) this.hitstop = 0.08;
    if (e.kind === 'boss') this.onBossKilled(e);
  }

  private onBossKilled(e: Enemy) {
    const run = this.run!;
    run.stats.bosses++;
    this.bossAlive = false;
    this.hitstop = 0.35;
    this.trauma = 1;
    audio.play('explode');
    this.explosion(e.bodyCenter(new THREE.Vector3()), 6, 0, new THREE.Color(this.zone.neon2), false);
    // tous les sbires restants meurent
    for (const o of this.enemies) if (!o.dead && o !== e) o.takeHit(o.hp + 1);
    // artefact garanti (une seule fois par étage)
    if (!run.looted?.includes(run.floor)) this.spawnPickup('artifact', e.pos.x, e.pos.z, 0);
    this.hud.setObjective('Rejoindre l\'ascenseur');
    this.hud.banner('MENACE NEUTRALISÉE', `${e.name} est tombé`, 3);
    // déblocage de zone
    if (run.floor === 5) {
      const idx = ZONES.findIndex(z => z.id === run.zone);
      const next = ZONES[idx + 1];
      if (next && !this.meta.unlocked.includes(next.id)) {
        this.meta.unlocked.push(next.id);
        saveMeta(this.meta);
        setTimeout(() => this.hud.notify(`<b>Nouvelle zone débloquée :</b><br>${next.name}`, next.neon, 6), 1500);
      }
    }
  }

  explosion(at: THREE.Vector3, radius: number, dmg: number, color: THREE.Color, hurtsEnemies: boolean) {
    this.particles.emit(at.x, at.y, at.z, 40, color, 9, 0.6, 0.35, 3);
    this.particles.emit(at.x, at.y, at.z, 15, new THREE.Color('#ffffff'), 5, 0.3, 0.3, 0);
    this.flashes.flash(at, color, 40, radius * 4, 0.35);
    audio.play('explode', 0.6);
    const d = at.distanceTo(this.camera.position);
    this.trauma = Math.min(1, this.trauma + Math.max(0, 0.5 - d * 0.03));
    if (!hurtsEnemies || dmg <= 0) return;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const c = e.bodyCenter(new THREE.Vector3());
      if (c.distanceTo(at) < radius + e.bodyR) this.applyDamage(e, dmg, false, false, c, c.clone().sub(at).normalize());
    }
  }

  private alertNearby(pos: THREE.Vector3, r: number) {
    for (const e of this.enemies) if (!e.active && e.pos.distanceTo(pos) < r) e.alert();
  }

  heal(amount: number, show: boolean) {
    const p = this.p;
    const s = this.stats;
    const before = p.hp;
    p.hp = Math.min(s.maxHp, p.hp + amount * s.healGain);
    if (show && p.hp - before >= 1) {
      const pos = this.camera.position.clone().add(new THREE.Vector3(0, -0.3, 0).add(new THREE.Vector3(0, 0, -1.5).applyQuaternion(this.camera.quaternion)));
      this.dmgNums.spawn(pos, p.hp - before, 'heal');
    }
  }

  damagePlayer(amount: number, from: THREE.Vector3 | null) {
    if (this.state !== 'playing') return;
    const p = this.p;
    const s = this.stats;
    if (p.invulnT > 0 || p.dashT > 0) return;
    if (Math.random() < s.dodge) {
      this.dmgNums.spawn(this.camera.position.clone().add(new THREE.Vector3(0, 0, -1.5).applyQuaternion(this.camera.quaternion)), 0, 'player');
      return;
    }
    let dmg = amount * (1 - s.armor);
    if (p.abilityActiveT > 0 && this.cls.ability.id === 'shield') dmg *= 0.4;
    p.shieldDelay = 3;
    if (p.shield > 0) {
      const absorbed = Math.min(p.shield, dmg);
      p.shield -= absorbed;
      dmg -= absorbed;
      if (p.shield <= 0) audio.play('shieldBreak');
    }
    p.hp -= dmg;
    this.run!.stats.damageTaken += dmg;
    let angle: number | null = null;
    if (from) {
      const a = Math.atan2(from.x - p.pos.x, from.z - p.pos.z);
      // angle relatif à la direction regardée (0 = devant)
      angle = -(a - Math.atan2(-Math.sin(p.yaw), -Math.cos(p.yaw)));
    }
    this.hud.hurt(dmg + amount * 0.3, angle);
    this.trauma = Math.min(1, this.trauma + 0.18 + amount * 0.01);
    audio.play('hurt');
    if (p.hp <= 0) {
      p.hp = 0;
      this.state = 'dead';
      this.deadT = 1.8;
      this.hud.banner('SIGNAL PERDU', 'Réimpression de l\'opérateur…', 2);
      this.input.releaseLock();
      this.fadeEl.classList.add('on');
    }
  }

  private useAbility(mx: number, mz: number) {
    const p = this.p;
    const s = this.stats;
    const ab = this.cls.ability;
    p.abilityT = p.abilityMax;
    if (ab.id === 'shield') {
      p.abilityActiveT = 6;
      p.shield = s.shieldMax;
      audio.play('ability');
      const c = this.p.pos.clone().setY(1);
      this.particles.emit(c.x, c.y, c.z, 60, new THREE.Color(this.cls.color), 10, 0.5, 0.3, 0);
      this.flashes.flash(c, this.cls.color, 30, 14, 0.4);
      for (const e of this.enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.pos.x - c.x, e.pos.z - c.z);
        if (d < 6) {
          const dir = new THREE.Vector3(e.pos.x - c.x, 0, e.pos.z - c.z).normalize();
          this.applyDamage(e, 40 * s.abilityPower * s.damage, false, false, e.bodyCenter(new THREE.Vector3()), dir.multiplyScalar(3));
        }
      }
      this.trauma = Math.min(1, this.trauma + 0.4);
    } else if (ab.id === 'dash') {
      const fx = -Math.sin(p.yaw);
      const fz = -Math.cos(p.yaw);
      const rx = Math.cos(p.yaw);
      const rz = -Math.sin(p.yaw);
      let dx = fx * mz + rx * mx;
      let dz = fz * mz + rz * mx;
      if (Math.hypot(dx, dz) < 0.1) {
        dx = fx;
        dz = fz;
      }
      p.dashDir.set(dx, 0, dz).normalize();
      p.dashT = 0.18 * Math.sqrt(s.abilityPower);
      p.invulnT = Math.max(p.invulnT, 0.35);
      p.bonusShotT = 2;
      p.dashHit.clear();
      audio.play('dash');
      this.particles.emit(p.pos.x, 1, p.pos.z, 30, new THREE.Color(this.cls.color), 4, 0.5, 0.2, 0);
    } else {
      audio.play('ability');
      for (let k = 0; k < s.turretCount; k++) {
        const a = p.yaw + (k - (s.turretCount - 1) / 2) * 0.8;
        const pos = { x: p.pos.x - Math.sin(a) * 1.5, z: p.pos.z - Math.cos(a) * 1.5 };
        collideCircle(this.level!, pos, 0.5);
        this.spawnTurret(pos.x, pos.z);
      }
    }
  }

  private spawnTurret(x: number, z: number) {
    const g = new THREE.Group();
    const dark = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, metalness: 0.8, roughness: 0.4, flatShading: true });
    const glow = new THREE.MeshBasicMaterial({ color: this.cls.color });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.4, 0.8, 6), dark);
    base.position.y = 0.4;
    const head = new THREE.Group();
    head.position.y = 0.95;
    head.add(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, 0.5), dark));
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), glow);
    eye.position.set(0, 0, -0.28);
    head.add(eye);
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.4), glow);
    barrel.position.set(0, -0.05, -0.4);
    head.add(barrel);
    g.add(base, head);
    g.position.set(x, 0, z);
    this.scene.add(g);
    this.particles.emit(x, 0.5, z, 20, new THREE.Color(this.cls.color), 4, 0.4, 0.2, 2);
    this.turrets.push({ group: g, head, pos: new THREE.Vector3(x, 0.95, z), life: 12 * Math.sqrt(this.stats.abilityPower), fireT: 0.3 });
  }

  private updateTurrets(dt: number) {
    const s = this.stats;
    for (let k = this.turrets.length - 1; k >= 0; k--) {
      const t = this.turrets[k];
      t.life -= dt;
      if (t.life <= 0) {
        this.particles.emit(t.pos.x, t.pos.y, t.pos.z, 20, new THREE.Color(this.cls.color), 3, 0.4, 0.2, 4);
        this.scene.remove(t.group);
        this.turrets.splice(k, 1);
        continue;
      }
      t.fireT -= dt;
      let best: Enemy | null = null;
      let bd = 24;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const d = e.pos.distanceTo(t.pos);
        if (d < bd) {
          const c = e.bodyCenter(new THREE.Vector3());
          if (!lineOfSight(this.level!, t.pos.x, t.pos.y, t.pos.z, c.x, c.y, c.z)) continue;
          bd = d;
          best = e;
        }
      }
      if (!best) {
        t.head.rotation.y += dt;
        continue;
      }
      const c = best.bodyCenter(new THREE.Vector3());
      t.head.rotation.y = Math.atan2(-(c.x - t.pos.x), -(c.z - t.pos.z));
      if (t.fireT <= 0) {
        t.fireT = 0.22;
        best.alert();
        this.beams.bolt(t.pos.clone().add(new THREE.Vector3(0, -0.05, 0)), c, this.cls.color, 4);
        audio.play('arc', 0.4);
        this.applyDamage(best, this.cls.weapon.damage * 1.1 * s.abilityPower * s.damage, false, false, c, null);
        if (s.chainChance > 0 && Math.random() < s.chainChance * 0.5 && !best.dead) this.chainFrom(best, this.cls.weapon.damage * s.damage * 0.6, 1);
      }
    }
  }

  private updatePickups(dt: number) {
    const p = this.p;
    const run = this.run!;
    for (let k = this.pickups.length - 1; k >= 0; k--) {
      const pk = this.pickups[k];
      pk.t += dt;
      if (pk.vel) {
        pk.vel.y -= 14 * dt;
        pk.x += pk.vel.x * dt;
        pk.z += pk.vel.z * dt;
        pk.y += pk.vel.y * dt;
        if (pk.y < 0.3) {
          pk.y = 0.3;
          pk.vel.multiplyScalar(0.4);
          pk.vel.y = Math.abs(pk.vel.y) * 0.3;
          if (pk.vel.lengthSq() < 0.05) pk.vel = undefined;
        }
        const c = { x: pk.x, z: pk.z };
        collideCircle(this.level!, c, 0.2);
        pk.x = c.x;
        pk.z = c.z;
      }
      const dx = p.pos.x - pk.x;
      const dz = p.pos.z - pk.z;
      const d = Math.hypot(dx, dz);
      // aimant à noyaux
      if ((pk.kind === 'core' || pk.kind === 'cores') && d < 5 && pk.t > 0.4) {
        const pull = (1 - d / 5) * 18 * dt + 4 * dt;
        pk.x += (dx / (d || 1)) * Math.min(d, pull);
        pk.z += (dz / (d || 1)) * Math.min(d, pull);
        pk.y += (1 - pk.y) * dt * 4;
      }
      pk.mesh.position.set(pk.x, pk.y + Math.sin(pk.t * 2.5) * 0.1, pk.z);
      pk.mesh.rotation.y += dt * 2;
      if (pk.kind === 'artifact') {
        const gem = pk.mesh.getObjectByName('gem');
        if (gem) gem.rotation.x += dt;
      }
      const reach = pk.kind === 'artifact' ? 1.4 : 1.1;
      if (d < reach && Math.abs(p.pos.y + 0.8 - pk.y) < 2) {
        if (pk.kind === 'health') {
          if (p.hp >= this.stats.maxHp) continue;
          this.heal(this.stats.maxHp * 0.3, true);
          audio.play('pickup');
        } else if (pk.kind === 'artifact') {
          this.collectArtifact();
        } else {
          const v = Math.max(1, Math.round(pk.value * (pk.kind === 'cores' ? this.stats.coreGain : 1)));
          run.stats.cores += v;
          this.floorCores += v;
          audio.play('core');
        }
        this.scene.remove(pk.mesh);
        this.pickups.splice(k, 1);
      }
    }
  }

  private updateLights(dt: number) {
    this.lightT -= dt;
    const anchors = this.visuals!.lampAnchors;
    if (this.lightT <= 0) {
      this.lightT = 0.25;
      const px = this.p.pos.x;
      const pz = this.p.pos.z;
      const sorted = anchors
        .map(a => ({ a, d: (a.x - px) ** 2 + (a.z - pz) ** 2 }))
        .sort((x, y) => x.d - y.d)
        .slice(0, this.lampLights.length);
      sorted.forEach((s, k) => this.lampLights[k].position.copy(s.a));
      for (let k = sorted.length; k < this.lampLights.length; k++) this.lampLights[k].position.set(0, -50, 0);
    }
    const base = this.zone.ceiling ? 55 : 70;
    this.lampLights.forEach((l, k) => {
      let i = base;
      // scintillement d'ambiance
      if (this.zone.style === 'station' && k === 3) i *= Math.sin(this.time * 23) > 0.6 ? 0.2 : 1;
      if (this.zone.style === 'ruche') i *= 0.8 + Math.sin(this.time * 1.5 + k) * 0.2;
      l.intensity += (i - l.intensity) * Math.min(1, dt * 4);
    });
  }

  consumeEnd(): EndReport | null {
    const r = this.pendingEnd;
    this.pendingEnd = null;
    return r;
  }

  get artifactsOwned() {
    return Object.keys(this.meta.artifacts).filter(id => artifactById(id));
  }
}
