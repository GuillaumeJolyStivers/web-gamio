import * as THREE from 'three';
import { TITAN_LORE, titanKey, type TitanEntry } from '../data/titan';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { GRADES, GradeShader, setRetroResolution, READABLE } from '../core/retro';
import { ENV_INTENSITY, zoneEnvironment } from '../world/envmap';
import { ContactShadows } from './blobs';
import { Cinematics } from './cinematic';
import { Echoes } from './echoes';
import { buildHubLevel, hubZone, type HubSpace } from './hub';
import { antennaLines } from './antenne';
import type { HubStationId } from './berceau';
import { Berceau, cuveEye, type HubArrival } from './berceau';
import { pellOutfitLines } from './npc/pell';
import type { CamPose, Step, Vec3 } from './cinematic';
import { buildVignette, VIGNETTES } from '../world/vignettes';
import { feature, testCheats } from '../core/features';
import { sceneById } from '../data/scenes';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';

import { Input } from '../core/input';
import { audio } from '../core/audio';
import { music } from '../core/music';
import { hashSeed } from '../core/rng';
import type { Stats } from '../core/stats';
import { checkAchievements } from '../data/achievements';
import { computeStats, computeRunXp, extractionBonus, grantXp, runScore } from '../core/progression';
import { clearRun, emptyRunStats, saveMeta, saveRun, type MetaSave, type RunSave } from '../core/save';
import { classWithLoadout, type ClassDef, type ClassId, type WeaponDef } from '../data/classes';
import { COSMETICS } from '../data/achievements';
import { zoneById, isBossFloor, floorScaling, zoneEntry, doorZone, zoneVisible, type ZoneDef, type ZoneId } from '../data/zones';
import { IMPLANTS, type ImplantDef } from '../data/implants';
import { CELL, flowField, generateLevel, worldToCell, type EnemyKind, type Level } from '../world/levelgen';
import { buildLevel, type LevelVisuals } from '../world/levelbuild';
import { collideCircle, lineOfSight, raycastWorld } from '../world/physics';
import { AFFIXES, Enemy, type Affix, type EnemyCtx } from './enemies';

const AFFIX_LIST = Object.keys(AFFIXES) as Affix[];
import { Projectiles } from './projectiles';
import { Beams, DamageNumbers, Debris, Decals, FlashLights, Particles } from './fx';
import { ViewModel, setSleeveColor } from './viewmodel';
import { Hud, transmitVoice } from '../ui/hud';
import { Rng } from '../core/rng';

const ELEVATOR_TIME = 2.2;
/** Qualité adaptative : échelle de résolution, échantillons d'anticrénelage au plus, halo. */
interface AdaptStep { res: number; aa: number; bloom: boolean }
const ADAPT_STEPS: AdaptStep[] = [
  { res: 1, aa: 8, bloom: true },
  { res: 1, aa: 2, bloom: true },
  { res: 0.85, aa: 2, bloom: true },
  { res: 0.85, aa: 2, bloom: false },
  { res: 0.7, aa: 2, bloom: false },
  { res: 0.6, aa: 0, bloom: false },
];
/** Qualité « bas » (sans post-traitement) : jamais sous 0,8, la résolution d'avant la v3.3. */
const ADAPT_LOW: AdaptStep[] = [{ res: 1, aa: 8, bloom: false }, { res: 0.9, aa: 8, bloom: false }, { res: 0.8, aa: 8, bloom: false }];

export type GameState = 'menu' | 'playing' | 'paused' | 'choice' | 'transition' | 'dead' | 'overlay' | 'cinematic';

export interface EndReport {
  outcome: 'mort' | 'abandon' | 'extraction';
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
  achievements: { name: string; xp: number; cosmetic: string | null }[];
}

export interface GameEvents {
  onPause(): void;
  onChoice(options: ImplantDef[], floor: number, extractBonus: number | null): void;
  onEnd(report: EndReport): void;
  onShop(offers: ShopOffer[], cores: () => number, buy: (i: number) => boolean, close: () => void): void;
  onAltar(pacts: PactDef[], pick: (id: string | null) => void): void;
  onTerminal(title: string, text: string, isNew: boolean, close: () => void, header?: string): void;
  onReward(options: ImplantDef[], pick: (id: string | null) => void): void;
  /** Berceau (v2.0) : ouvre le panneau d'un poste ; `close` rend la main au joueur. */
  onHub?(station: HubStationId, close: () => void): void;
  /** Berceau : rapport de la run qui vient de finir, montré au réveil. */
  onHubReport?(report: EndReport, close: () => void): void;
  /** Berceau : retour au menu principal. */
  onHubQuit?(): void;
  /** Berceau : on y entre (ferme l'écran de menu encore ouvert : pause, fin d'étage…). */
  onHubEnter?(): void;
}

export interface Pickup {
  mesh: THREE.Object3D;
  kind: 'health' | 'cores' | 'artifact' | 'core' | 'data' | 'weapon' | 'ammo' | 'grenade';
  wid?: string; // arme au sol
  level?: number;
  x: number;
  z: number;
  y: number;
  value: number;
  t: number;
  vel?: THREE.Vector3;
  /** Lâché par un ennemi : salle d'origine (-1 = couloir), ramassé seul une fois la zone nettoyée. */
  drop?: number;
  /** En vol vers le joueur (ramassage automatique). */
  magnet?: boolean;
}

export interface Turret {
  group: THREE.Group;
  head: THREE.Object3D;
  pos: THREE.Vector3;
  life: number;
  fireT: number;
}

import { PLAYER_R } from './constants';
import { Combat } from './combat';
import { PlayerCtl } from './player';
import { Loot } from './loot';
import { Threats } from './threats';
import { HudMarks } from '../ui/hudmarks';
import { Arsenal } from './arsenal';
import { Grenades } from './grenades';
import { Hazards } from './hazards';
import { Doors } from './doors';
import { SECONDARY_WEAPONS } from '../data/weapons';
import { RunEvents, planFloor } from './runevents';
import { CiteMission } from './citeMission';
import { PuitsSignal } from './signal';
import { Finale, endingFlag } from './finale';
import { Narrative } from './narrative';
import { echoesOf } from '../data/echoes';
import { TIER_PALETTES, type PactDef, type ShopOffer } from '../data/run-events';
import { ROOM_THEMES } from '../data/themes';
import { quartierFor } from '../data/cite';
import { dayLook, skyDir } from '../data/daytime';
import { ZONE_FLOORS, passageFrom, zoneDoneFlag, type Passage } from '../data/passages';
import { BOSSES, bossFor } from '../data/bosses';
import { contaminationStage, corrupt } from './contamination';
import { Ziplines } from './zipline';
import { DEFAULT_OUTFIT, OUTFIT_PIECES } from '../data/outfits';
import { Coop, type NetPlayer } from './coop';
import { finalizeStats } from '../core/stats';
import { Tutorial } from '../ui/tutorial';
import { keyName } from '../ui/keys';
import { padButtonName } from '../core/gamepad';
import { applyTouchLayout } from '../ui/touchLayout';
import { tr, currentLang } from '../core/i18n';
import { voice } from '../core/voice';

export class Game {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  composer: EffectComposer | null = null;
  vmScene = new THREE.Scene();
  vmCamera = new THREE.PerspectiveCamera(62, 1, 0.01, 10);
  baseFov = 78;
  vmMuzzleLight = new THREE.PointLight(0xffaa55, 0, 3, 1.5);
  bloom: UnrealBloomPass | null = null;
  grade: ShaderPass | null = null;
  fxaa: ShaderPass | null = null;
  private bloomBase = 0.5;
  // --- boucle de rendu (synchro verticale, limiteur d'images) et compteur d'images
  private loopTimer = 0;
  private loopChannel: MessageChannel | null = null;
  private nextFrameAt = 0;
  private fpsEl: HTMLElement | null = null;
  private fpsT = 0;
  private fpsN = 0;
  /** Ombres de contact sous les ennemis. */
  blobs: ContactShadows;
  /** Mises en scène (v2.0). */
  cine: Cinematics;
  /** Échos de la Dérive (v2.0). */
  echoes: Echoes;
  /** Berceau (v2.0) : décor, personnages et postes du hub, quand on y est. */
  berceau: Berceau | null = null;
  private hubArrival: HubArrival = 'menu';
  private hubSpawn: { x: number; z: number; yaw: number } | null = null;
  private hubReport: EndReport | null = null;
  /** Lampe frontale dans le Berceau (éteinte à l'arrivée). */
  private hubLamp = false;
  /** Largage en cours (fondu avant le premier étage). */
  private hubLaunching = false;
  /** Ressources des vignettes posées à la main (libérées au changement d'étage). */
  private storyTrash: { dispose(): void }[] = [];
  input: Input;
  hud = new Hud();
  /** Puits (v3.0) : les 64 impulsions et l'onde. */
  signal = new PuitsSignal(this);
  /** Puits, étage 25 (v3.0) : Sand, le choix, les deux fins. */
  finale = new Finale(this);
  tmpFwd = new THREE.Vector3();
  combat = new Combat(this);
  player = new PlayerCtl(this);
  loot = new Loot(this);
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
  debris: Debris;
  decals: Decals;
  dmgNums: DamageNumbers;
  viewModel: ViewModel | null = null;
  threats: Threats;
  /** Boussole et marqueurs du HUD (lecture seule sur le jeu). */
  hudMarks: HudMarks;
  ev = new RunEvents(this);
  mission = new CiteMission(this);
  narrative = new Narrative(this);
  arsenal = new Arsenal(this);
  grenades = new Grenades(this);
  hazards = new Hazards(this);
  doors = new Doors(this);
  gravityMul = 1;
  tutorial: Tutorial;
  zip: Ziplines;
  coop: Coop;
  floorT = 0;
  shooter = '';
  combatT = 0;
  private musicWave = 0;
  secondWindLeft = 0;
  seen: Uint8Array = new Uint8Array(0);
  exitSeen = false;

  lampLights: THREE.PointLight[] = [];
  /** Point d'ancrage des scènes jouées dans un niveau (hôte abattu…) ; null : l'opérateur. */
  sceneAnchor: { x: number; z: number } | null = null;
  /** Scène à jouer dès que l'étage est prêt (arrivée dans la Cité). */
  private pendingScene: string | null = null;
  /** Fin de zone en attente : scène de passage puis extraction automatique. */
  passage: { def: Passage; t: number; at: THREE.Vector3; unlocked: ZoneId | null } | null = null;
  /** Lumière de l'astre (zones à ciel ouvert, selon l'heure du jour). */
  sun = new THREE.DirectionalLight(0xffffff, 0);
  hemi: THREE.HemisphereLight;
  flashlight: THREE.SpotLight;
  /** Panne de courant à l'étage : lampe plus puissante. */
  blackout = false;
  muzzleLight: THREE.PointLight;
  clock = new THREE.Timer();
  time = 0;
  lightT = 0;
  flowT = 0;
  flow: Int16Array | null = null;
  flowCell = -1;
  mapT = 0;
  bigMap = false;
  hitstop = 0;
  trauma = 0;
  fadeEl = document.getElementById('fade')!;
  transitionT = 0;
  cullDist = 60;
  maxRatio = 1;
  autoQuality = false;
  /** Qualité adaptative : palier courant, mesures lentes et fluides de suite, meilleur palier permis. */
  private adapt = { step: 0, bad: 0, good: 0, best: 0, since: 99 };
  perfT = 0;
  perfFrames = 0;
  arriveT = 0;
  deadT = 0;
  bossAlive = false;
  bossIntro = false;
  boss: Enemy | null = null;
  floorCores = 0;
  pendingEnd: EndReport | null = null;

  // état du joueur
  p = {
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    /** Projection (charge ennemie) : vitesse imposée qui décroît pendant knockT secondes. */
    knockT: 0,
    knockV: new THREE.Vector3(),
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
    // qualité « bas » (sans post-traitement) : l'anticrénelage est celui du canvas, fixé à la création
    const touch = window.matchMedia?.('(pointer: coarse)').matches;
    const low = meta.settings.quality === 'bas' || (!!touch && (meta.settings.quality === 'auto' || !meta.settings.mobileDefaults));
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: low && meta.settings.gfx.aa !== 'non', powerPreference: 'high-performance', stencil: true });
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
    this.sun.intensity = 0;
    this.scene.add(this.sun);
    for (let k = 0; k < 8; k++) {
      const l = new THREE.PointLight(0xffffff, 0, 20, 1.3);
      this.scene.add(l);
      this.lampLights.push(l);
    }
    this.blobs = new ContactShadows(this.scene);
    this.cine = new Cinematics(this);
    this.cine.onSpeak = who => this.berceau?.speak(who);
    this.echoes = new Echoes(this);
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
    this.debris = new Debris(this.scene);
    this.decals = new Decals(this.scene);
    this.dmgNums = new DamageNumbers(document.getElementById('dmgnums')!);
    this.threats = new Threats(this.scene, this.hud.root);
    this.hud.settings = meta.settings;
    this.hudMarks = new HudMarks(this);
    this.tutorial = new Tutorial(meta, this.hud.root);
    this.zip = new Ziplines(this);
    this.coop = new Coop(this);

    this.input = new Input(canvas, document.getElementById('touch')!);
    // Mobile : graphismes bas et 30 i/s, appliqués une fois automatiquement (évite les surchauffes) ;
    // le joueur peut ensuite les changer dans les options.
    if (this.input.touchMode && !meta.settings.mobileDefaults) {
      meta.settings.mobileDefaults = true;
      meta.settings.quality = 'bas';
      meta.settings.gfx.fpsCap = 30;
      saveMeta(meta);
    }
    this.input.onModeChange = () => {
      const playing = this.state !== 'menu';
      document.getElementById('touch')!.classList.toggle('hidden', !(this.input.touchMode && playing));
      this.tutorial.touch = this.input.touchMode;
      if (this.cls) this.hud.setStatic(document.getElementById('zonelabel')!.textContent ?? '', this.cls.weapon.name, this.cls.ability.name, this.abilityLabel());
    };
    this.input.pad.onActive = () => {
      // manette : on masque les commandes tactiles et on affiche les boutons de la manette
      const playing = this.state !== 'menu';
      document.getElementById('touch')!.classList.toggle('hidden', !(this.input.touchMode && playing) || this.input.pad.active);
      if (this.cls) this.hud.setStatic(document.getElementById('zonelabel')!.textContent ?? '', this.cls.weapon.name, this.cls.ability.name, this.abilityLabel());
    };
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
    applyTouchLayout(meta.settings.touchLayout ?? {});

    this.applyQuality();
    window.addEventListener('resize', () => this.resize());
    this.resize();
    this.startLoop();
  }

  /** Étalonnage de la zone courante (passe finale). */
  applyGrade() {
    if (!this.grade) return;
    const gr = GRADES[this.zone?.style ?? 'station'];
    const gfx = this.meta.settings.gfx;
    const u = this.grade.uniforms;
    if (gfx.grading) {
      u.lift.value.set(...gr.lift);
      u.gain.value.set(...gr.gain);
      u.contrast.value = gr.contrast;
      u.saturation.value = gr.saturation;
      u.vignette.value = gr.vignette;
    } else {
      u.lift.value.set(0, 0, 0);
      u.gain.value.set(1, 1, 1);
      u.contrast.value = 1;
      u.saturation.value = 1;
      u.vignette.value = 0;
    }
    u.grain.value = gfx.grain ? 0.02 : 0;
  }

  // ---------- Réglages
  applyQuality() {
    const s = this.meta.settings;
    let q = s.quality;
    if (q === 'auto') q = this.input.touchMode ? 'bas' : 'moyen';
    const dpr = window.devicePixelRatio || 1;
    const gfx = s.gfx;
    const ratio = Math.min(3, (q === 'bas' ? Math.min(dpr, 1) : q === 'moyen' ? Math.min(dpr, 1.5) : Math.min(dpr, 2)) * gfx.renderScale);
    this.renderer.setPixelRatio(ratio);
    this.maxRatio = ratio;
    // « bas » s'adapte aussi, sans descendre sous l'ancienne résolution (0,8)
    this.autoQuality = s.quality === 'auto' || q === 'bas';
    this.adapt = { step: 0, bad: 0, good: 0, best: 0, since: 99 };
    this.perfT = this.perfFrames = 0;
    this.composer?.dispose();
    this.bloomBase = q === 'haut' ? 0.6 : 0.5;
    if (q === 'bas') {
      this.composer = null;
      this.bloom = null;
      this.grade = null;
      this.fxaa = null;
    } else {
      // le stencil sert aux baies vitrées de la station (vue sur l'extérieur)
      this.composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, stencilBuffer: true }));
      // multi-échantillonnage : seule la cible où la scène est dessinée en a besoin (la 2, lue par les passes)
      this.composer.renderTarget2.samples = this.msaa();
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      // seuil relevé : seules les vraies sources (néons, tirs, explosions) fleurissent
      this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), this.bloomBase * gfx.bloomStrength, 0.45, 0.82);
      this.bloom.enabled = gfx.bloom && gfx.bloomStrength > 0;
      this.composer.addPass(this.bloom);
      // l'arme est rendue après le bloom pour rester nette
      const vmPass = new RenderPass(this.vmScene, this.vmCamera);
      vmPass.clear = false;
      vmPass.clearDepth = true;
      this.composer.addPass(vmPass);
      this.composer.addPass(new OutputPass());
      // anticrénelage FXAA (au choix à la place du multi-échantillonnage)
      this.fxaa = gfx.aa === 'fxaa' ? new ShaderPass(FXAAShader) : null;
      if (this.fxaa) this.composer.addPass(this.fxaa);
      // passe finale : étalonnage par zone, vignette, grain et tramage PS1 (si activé)
      this.grade = new ShaderPass(GradeShader);
      this.grade.uniforms.dither.value = s.retro ? 1 : 0;
      this.composer.addPass(this.grade);
      this.applyGrade();
    }
    this.camera.fov = s.fov;
    this.input.touchSens = s.touchSens;
    Enemy.flashStrength = s.reduceFlashes ? 0.2 : 0.55;
    this.flashes.scale = s.reduceFlashes ? 0.35 : 1;
    audio.volume = s.volume;
    music.setVolume(s.musicVolume);
    voice.configure(s.voiceOn !== false, s.voiceVolume ?? 0.9, s.voiceMode ?? 'integre', s.voiceHd !== false);
    music.choose(typeof s.musicCalm === 'string' ? s.musicCalm : 'auto', typeof s.musicCombat === 'string' ? s.musicCombat : 'auto');
    audio.setMuted(s.muted);
    this.resize();
    this.applyGfx();
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer?.setSize(w, h);
    if (this.fxaa) {
      const pr = this.renderer.getPixelRatio();
      (this.fxaa.material.uniforms.resolution.value as THREE.Vector2).set(1 / (w * pr), 1 / (h * pr));
    }
    this.camera.aspect = w / h;
    // en portrait, on conserve un champ horizontal confortable
    const fov = this.meta.settings.fov;
    this.camera.fov = w < h ? Math.min(110, (2 * Math.atan(Math.tan((fov * 0.85 * Math.PI) / 360) * (h / w)) * 180) / Math.PI) : fov;
    this.baseFov = this.camera.fov;
    this.camera.updateProjectionMatrix();
    this.vmCamera.aspect = w / h;
    this.vmCamera.updateProjectionMatrix();
    this.particles.setScale(h * this.renderer.getPixelRatio());
    setRetroResolution(w, h, this.meta.settings.gfx.snap);
    if (this.grade) this.grade.uniforms.block.value = Math.max(1, Math.round(this.renderer.getPixelRatio()));
  }

  bindTouchButtons() {
    const $ = (id: string) => document.getElementById(id)!;
    this.input.bindFire($('t-fire'));
    this.input.bindButton($('t-ability'), () => this.input.press('act:ability'));
    this.input.bindButton($('t-reload'), () => this.input.press('act:reload'));
    this.input.bindButton($('t-jump'), () => this.input.press('act:jump'));
    this.input.bindButton($('t-pause'), () => this.input.press('act:pause'));
    this.input.bindButton($('t-map'), () => this.input.press('act:map'));
    this.input.bindButton($('t-light'), () => this.input.press('act:light'));
    // carte en grand : bouton, clic sur la minimap, croix de fermeture
    for (const id of ['b-map', 'minimap', 'b-mapclose']) {
      const el = $(id);
      const toggle = (ev: Event) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (this.state !== 'playing') return;
        this.bigMap = id === 'b-mapclose' ? false : !this.bigMap;
        this.mapT = 0;
      };
      el.addEventListener('click', toggle);
      el.addEventListener('touchstart', toggle, { passive: false });
    }
    this.input.bindButton($('t-use'), () => this.input.press('act:interact'));
    this.input.bindButton($('t-swap'), () => this.input.press('act:swap'));
    this.input.bindButton($('t-grenade'), () => this.input.press('act:grenade'));
    this.input.bindButton($('t-slide'), () => this.input.press('act:crouch'));
    this.input.bindButton($('t-aim'), () => {
      this.input.touchAim = !this.input.touchAim;
      $('t-aim').classList.toggle('on', this.input.touchAim);
    });
  }

  // ---------- Cycle de run
  startRun(classId: ClassId, zone: ZoneId, seed = (Math.random() * 2 ** 31) | 0) {
    this.run = {
      v: 1,
      classId,
      zone,
      floor: 1,
      seed,
      hp: 1,
      implants: {},
      stats: emptyRunStats(),
    };
    this.meta.runs++;
    saveMeta(this.meta);
    this.loadFloor();
    if (classId === 'juggernaut') this.unlockTitan('fiche');
  }

  /** Entrée du codex « Programme Titan » (lore du Juggernaut). Renvoie true si elle est nouvelle. */
  unlockTitan(id: TitanEntry['id']): boolean {
    const meta = this.meta;
    meta.logs = meta.logs ?? [];
    const key = titanKey(id);
    if (meta.logs.includes(key)) return false;
    meta.logs.push(key);
    saveMeta(meta);
    const t = TITAN_LORE.find(x => x.id === id)!;
    this.hud.notify(tr('<b>Codex :</b> {title}', { title: t.title }), '#ff6b3d', 4);
    return true;
  }

  continueRun(run: RunSave) {
    this.run = run;
    this.loadFloor();
  }

  clearFloor() {
    this.passage = null;
    this.zip.clear();
    this.blobs.mesh.count = 0;
    this.echoes.clear();
    this.berceau?.dispose();
    this.berceau = null;
    for (const d of this.storyTrash) d.dispose();
    this.storyTrash = [];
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
    this.debris.clear();
    this.decals.clear();
    this.dmgNums.clear();
    this.threats.clear();
    this.tutorial.clear();
    this.ev.clear();
    this.mission.clear();
    this.finale.clear();
    this.narrative.clear();
    this.grenades.clear();
    this.hazards.clear();
    this.doors.clear();
    const tx = document.getElementById('transmission');
    if (tx) tx.innerHTML = '';
    this.boss = null;
    this.bossAlive = false;
    this.hud.boss(null);
  }

  loadFloor() {
    const run = this.run!;
    this.clearFloor();
    const prog = this.meta.classes[run.classId];
    this.cls = classWithLoadout(run.classId, prog.level, prog.loadout, this.meta.armory);
    // plan de l'étage : événement, objectif, palier ; palette du palier
    const plan = run.hub ? { modifier: null, objective: null, guardian: false, tier: 0, specials: {} } : planFloor(run.seed, run.floor, run.zone);
    this.ev.plan = plan;
    const base = run.hub ? hubZone() : zoneById(run.zone);
    // Cité : la palette et les thèmes suivent le quartier traversé (un par palier de 5 étages)
    const quartier = !run.hub && base.style === 'cite' ? quartierFor(run.floor) : null;
    const pal = run.hub ? {} : quartier ? quartier.palette : TIER_PALETTES[run.zone][plan.tier % TIER_PALETTES[run.zone].length];
    this.zone = { ...base, ...pal };
    // zones à ciel ouvert : chaque étage avance l'heure du jour (matin → nuit)
    const day = !run.hub && doorZone(base.style) ? dayLook(base.style, run.floor) : null;
    if (day) {
      const mix = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
      // la Cité garde la teinte de son quartier, nuancée par la lumière du cristal
      this.zone = quartier
        ? { ...this.zone, day, sky: day.sky, fog: mix(this.zone.fog, day.fog, 0.6), ambient: mix(this.zone.ambient, day.ambient, 0.55) }
        : { ...this.zone, day, sky: day.sky, fog: day.fog, ambient: day.ambient };
    }
    if (plan.modifier?.id === 'toxic') this.zone = { ...this.zone, fog: '#16260a', fogDensity: base.fogDensity * 1.35 };
    this.gravityMul = plan.modifier?.id === 'lowgrav' ? 0.45 : 1;
    this.recomputeStats();
    const isBoss = !run.hub && isBossFloor(run.floor);
    const seed = hashSeed(run.seed, run.floor, run.zone);
    const mod = plan.modifier?.id;
    const lvl = run.hub ? buildHubLevel() : generateLevel({
      seed, floor: run.floor, boss: isBoss, vaultChance: 0.3 + run.floor * 0.02,
      specials: plan.specials,
      dataCount: plan.objective === 'data' ? 3 : 0,
      enemyMult: mod === 'horde' ? 1.5 : 1,
      rusherBias: mod === 'horde' ? 0.35 : 0,
      eliteMult: mod === 'elites' ? 2 : 1,
      extraKinds: base.extra,
      ambushChance: run.floor >= 2 ? Math.min(0.45, 0.2 + run.floor * 0.02) : 0,
      themes: quartier ? ROOM_THEMES.cite.filter(t => quartier.themes.includes(t.id)) : ROOM_THEMES[base.style],
      doors: !run.hub && doorZone(base.style),
      rings: !run.hub && base.style === 'puits',
      ziplines: base.style === 'station' && (this.coop.isGuest ? this.coop.zip : this.meta.settings.ziplines !== false) ? Math.min(3, 1 + Math.floor(run.floor / 4)) : 0,
    });
    this.level = lvl;
    this.visuals = buildLevel(lvl, this.zone, seed);
    this.scene.add(this.visuals.group);
    this.zip.build(lvl, this.zone, seed);
    this.seen = new Uint8Array(lvl.w * lvl.h);
    this.exitSeen = false;
    this.flow = null;
    this.flowCell = -1;

    // ambiance
    const z = this.zone;
    this.scene.background = this.visuals.sky ?? new THREE.Color(z.sky);
    this.cullDist = (z.ceiling ? 55 : 75) * this.meta.settings.gfx.viewDistance;
    this.camera.far = this.cullDist + 15;
    this.camera.updateProjectionMatrix();
    this.scene.fog = new THREE.FogExp2(z.fog, z.fogDensity);
    // reflets : carte d'environnement procédurale aux couleurs de la zone (arme comprise)
    const env = this.meta.settings.gfx.reflections ? zoneEnvironment(this.renderer, z) : null;
    this.scene.environment = env;
    this.scene.environmentIntensity = ENV_INTENSITY[z.style];
    this.vmScene.environment = env;
    this.vmScene.environmentIntensity = 0.7;
    this.applyGrade();
    this.applyGfx();
    this.hemi.color.set(z.ambient);
    this.hemi.groundColor.set('#050508');
    const blackout = plan.modifier?.id === 'blackout';
    // le Berceau est un vaisseau en service : éclairage clinique, plus franc que les sites corrompus
    this.hemi.intensity = run.hub ? 3.6 : (z.ceiling ? 2.2 : 2.8) * (blackout ? 0.45 : 1) * (z.day?.hemiMul ?? 1);
    // astre de l'heure du jour (soleil de Thessa-IV ou cristal de la Cité)
    if (z.day) {
      const [dx, dy, dz] = skyDir(z.day.sunU, z.day.sunElev);
      this.sun.position.set(dx * 100, dy * 100, dz * 100);
      this.sun.color.set(z.day.sunColor);
      this.sun.intensity = z.day.sunInt * (blackout ? 0.4 : 1);
    } else this.sun.intensity = 0;
    this.blackout = blackout;
    this.applyFlashlight();
    for (const l of this.lampLights) {
      l.color.set(z.lamp);
      l.intensity = 0;
    }

    // ennemis
    const f = run.floor;
    const sc = floorScaling(f);
    const entry = zoneEntry(run.zone, f);
    const affixRng = new Rng(hashSeed(run.seed, f, 'affix'));
    const hpMult = z.difficulty * sc.hp * entry.hp;
    const dmgMult = Math.pow(z.difficulty, 0.75) * sc.dmg * entry.dmg;
    // coopération : l'invité reçoit les ennemis de l'hôte
    for (const s of this.coop.isGuest ? [] : lvl.spawns) {
      const bossMult = s.kind === 'boss' ? sc.boss : 1;
      const e = new Enemy(s.kind, s.elite, z, s.x, s.z, hpMult * bossMult, dmgMult, s.room, s.kind === 'boss' ? bossFor(run.zone, f) : undefined);
      if (s.feed) e.setFeed(s.feed.x, s.feed.z);
      if (s.elite && s.kind !== 'boss' && f >= 4) e.setAffix(affixRng.pick(s.kind === 'kamikaze' ? AFFIX_LIST.filter(a => a !== 'volatile') : AFFIX_LIST));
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
      const wid = pk.kind === 'weapon' ? SECONDARY_WEAPONS[Math.floor(new Rng(hashSeed(run.seed, f, pk.x, pk.z)).next() * SECONDARY_WEAPONS.length)].id : undefined;
      this.loot.spawnPickup(pk.kind, pk.x, pk.z, pk.kind === 'cores' ? 6 + f * 2 : 0, { wid, level: f });
    }
    this.ev.setup();
    this.mission.setup();
    this.signal.reset();
    this.finale.setup();
    this.narrative.setup();
    this.doors.setup();
    if (run.hub) {
      this.berceau = new Berceau(this, this.hubArrival);
      this.berceau.build();
      // contamination de stade 3 : un écho apparaît dans la coursive du Berceau
      if (this.berceau.stage >= 3 && this.hubArrival !== 'switch') {
        const all = echoesOf('berceau');
        const fresh = all.filter(e => !this.meta.story.echoes.includes(e.id));
        const def = fresh[0] ?? all[Math.floor(Math.random() * all.length)];
        if (def) this.echoes.spawn(def.id, 34 + Math.random() * 30, 7.5, Math.random() * 6);
      }
    }
    // station : shaders et géométries de l'extérieur préparés pendant le chargement
    // (sinon la première tyrolienne ou la première vitre fige l'image)
    this.zip.prewarm();

    // joueur
    const p = this.p;
    p.pos.set(lvl.start.x, 0, lvl.start.z);
    p.vel.set(0, 0, 0);
    p.vy = 0;
    p.yaw = lvl.start.yaw;
    if (run.hub && this.hubSpawn) {
      p.pos.set(this.hubSpawn.x, 0, this.hubSpawn.z);
      p.yaw = this.hubSpawn.yaw;
      this.hubSpawn = null;
    }
    p.pitch = 0;
    p.hp = Math.max(1, run.hp * this.stats.maxHp);
    p.shield = this.stats.shieldMax;
    this.arsenal.init();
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

    // manche de la vue subjective : couleur de la tenue (blouse claire, armure Titan)
    const of = this.meta.outfits?.[run.classId] ?? DEFAULT_OUTFIT(run.classId);
    const ofShape = (id: string) => OUTFIT_PIECES.find(p => p.id === id)?.shape ?? '';
    setSleeveColor(ofShape(of.pieces.armor).startsWith('power') ? of.colors.armor : ofShape(of.pieces.body) === 'lab' ? '#e4e6ea' : of.colors.body);
    this.viewModel = new ViewModel(this.cls.weapon, this.weaponGlow(this.cls.weapon));
    this.vmCamera.add(this.viewModel.root);
    this.hud.setGrenades(this.arsenal.grenades, this.arsenal.maxGrenades);
    this.secondWindLeft = this.stats.secondWind;
    this.muzzleLight.color.set(this.cls.color);
    this.vmMuzzleLight.color.set(this.cls.color);

    document.getElementById('mapkey')!.textContent = keyName(this.meta.settings.keys.map);
    document.getElementById('bigmapzone')!.textContent = (quartier ? tr('{zone} · {quartier} — étage {f}', { zone: z.name, quartier: quartier.name, f }) : tr('{zone} — étage {f}', { zone: z.name, f }));
    this.hud.setStatic(((this.meta.best[z.id] ?? 0) > 0 && f > this.meta.best[z.id] ? tr('{zone} — étage {f} · record !', { zone: z.name, f }) : tr('{zone} — étage {f}', { zone: z.name, f })), this.cls.weapon.name, this.cls.ability.name, this.abilityLabel());
    this.hud.setImplants(run.implants);
    const bdef = isBoss ? bossFor(run.zone, f) : null;
    this.bossIntro = false;
    // doublage : transmissions de l'hôte préparées dès le chargement (dites sans attente le moment venu)
    if (bdef) {
      voice.prefetch(transmitVoice(bdef.title, z.neon2), bdef.lore, 'radio', false);
      for (const line of bdef.phases) if (line) voice.prefetch(transmitVoice(tr('Transmission — {name}', { name: bdef.name }), z.neon2), line, 'radio', false);
    }
    this.hud.setObjective(bdef ? tr('Éliminer {name}', { name: bdef.name }) : this.exitPick(tr('Trouver la porte'), tr('Trouver l\'ascenseur')));
    this.hud.show(true);
    document.getElementById('touch')!.classList.toggle('hidden', !this.input.touchMode);
    const pm = plan.modifier;
    const newTier = f > 1 && (f - 1) % 10 === 0;
    const dayTag = z.day ? ` · ${z.day.name.toUpperCase()}` : '';
    const title0 = plan.guardian && bdef ? tr('GARDIEN — {name}', { name: bdef.name.toUpperCase() }) : bdef ? tr('ÉTAGE {f} — {name}', { f, name: bdef.name.toUpperCase() }) : newTier ? tr('PALIER {tier} · ÉTAGE {f}', { tier: plan.tier + 1, f }) : tr('ÉTAGE {f}', { f });
    // Cité : chaque nouveau quartier est annoncé à son premier étage
    const newQuartier = quartier && (f - 1) % 5 === 0 && !bdef ? quartier : null;
    const sub = plan.guardian && bdef ? tr('{title} · gardien du palier', { title: bdef.title }) : bdef ? bdef.title : newQuartier ? tr('{name} — {desc}', { name: newQuartier.name, desc: newQuartier.desc }) : pm ? tr('{name} — {desc}', { name: pm.name, desc: pm.desc }) : newTier ? tr('La zone change. Les ennemis aussi.') : quartier ? quartier.name : z.subtitle;
    const title = title0 + (bdef ? '' : dayTag);
    if (!run.hub) this.hud.banner(title, sub, 3.6);
    if (newTier && plan.tier > (run.tierClaimed ?? 0)) {
      run.tierClaimed = plan.tier;
      // bonus de palier : noyaux proportionnels au palier atteint
      const bonusCores = 100 * plan.tier;
      run.stats.cores += bonusCores;
      setTimeout(() => this.hud.notify(tr('<b>Palier {tier} atteint</b><br>+{n} noyaux', { tier: plan.tier + 1, n: bonusCores }), z.neon, 4), 1200);
    }

    // sauvegarde de début d'étage (jamais pour le Berceau)
    run.hp = p.hp / this.stats.maxHp;
    this.arsenal.save();
    if (!run.hub) saveRun(run);
    if (run.hub) {
      this.hud.setStatic(tr('Le Berceau'), this.cls.weapon.name, this.cls.ability.name, this.abilityLabel());
      document.getElementById('bigmapzone')!.textContent = tr('Le Berceau');
      this.hubObjective();
      if (this.hubArrival !== 'switch') this.hud.banner(tr('LE BERCEAU'), tr('Vaisseau de réimpression · orbite haute de Thessa-IV'), 3.2);
    }

    audio.startAmbient(z.style);
    if (run.hub) {
      if (this.hubArrival !== 'switch') music.start('menu');
    } else music.start(z.style, (seed >>> 0) + f, !!bdef);
    if (isBoss) audio.play('boss');
    this.fadeEl.classList.remove('on');
    this.arriveT = run.hub ? 0 : 1;
    this.floorT = 0;
    this.tutorial.touch = this.input.touchMode;
    this.tutorial.hint('move',
      tr('Déplacement <kbd>{move}</kbd>, viser à la souris, <kbd>clic</kbd> pour tirer, <kbd>clic droit</kbd> pour viser à la mire. <kbd>{sprint}</kbd> sprint, <kbd>{jump}</kbd> saut (on peut monter sur les caisses). Touches modifiables dans les options.', { move: ['forward', 'left', 'back', 'right'].map(a => keyName(this.meta.settings.keys[a as 'forward'])).join(' '), sprint: keyName(this.meta.settings.keys.sprint), jump: keyName(this.meta.settings.keys.jump) }),
      tr('Joystick à gauche pour bouger, glisse à droite pour viser, bouton <b>TIR</b> pour tirer, <b>◎</b> pour viser à la mire. La visée est légèrement assistée.'));
    if (isBoss) this.tutorial.hint('boss', this.exitPick(tr('Étage de boss : la porte reste verrouillée tant que le boss est en vie. Il appelle des renforts à 66 % et 33 % de PV.'), tr('Étage de boss : l\'ascenseur reste verrouillé tant que le boss est en vie. Il appelle des renforts à 66 % et 33 % de PV.')));
    // première descente dans la Cité : mise en scène derrière le Rempart
    if (!run.hub && run.zone === 'cite' && feature('story') && !this.coop.active && !this.meta.story.scenes.includes('cite:arrivee')) {
      this.pendingScene = 'cite:arrivee';
      this.meta.story.flags['cite:visite'] = this.meta.story.flags['cite:visite'] ?? Date.now();
      saveMeta(this.meta);
    }
    this.state = 'playing';
    this.input.requestLock();
    this.clock.update();
    this.coop.onFloorLoaded();
    if (run.hub) this.hubArrive();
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
    // la touche qui a fermé le menu (Échap) ne doit pas rouvrir la pause à l'image suivante
    this.input.endFrame();
    this.state = 'playing';
    this.input.requestLock();
    this.clock.update();
  }

  /**
   * Hôte de l'étage 25 abattu : la première fois, la zone est terminée. On débloque la suivante
   * et, en solo, une extraction automatique suit une courte scène de passage.
   */
  onHostDown(e: Enemy) {
    const run = this.run;
    if (!run || run.hub || !feature('monde') || run.floor !== ZONE_FLOORS) return;
    const flags = this.meta.story.flags;
    const key = zoneDoneFlag(run.zone);
    if (flags[key]) return;
    flags[key] = Date.now();
    const p = passageFrom(run.zone);
    const next = p?.to && zoneVisible(p.to) ? p.to : null;
    if (next && !this.meta.unlocked.includes(next)) this.meta.unlocked.push(next);
    saveMeta(this.meta);
    if (next) setTimeout(() => this.hud.notify(tr('<b>Nouvelle zone débloquée :</b><br>{name}', { name: zoneById(next).name }), zoneById(next).neon, 6), 1500);
    if (this.coop.active || !p) return;
    this.passage = { def: p, t: 4.2, at: e.pos.clone(), unlocked: next };
    this.hud.setObjective(tr('Zone terminée — extraction automatique'));
  }

  /** Scène de passage puis extraction automatique (fin de zone). */
  private playPassage() {
    const ps = this.passage!;
    const reg = sceneById(`passage:${ps.def.from}`);
    if (reg) {
      this.sceneAnchor = { x: ps.at.x, z: ps.at.z };
      const unlocked0 = ps.unlocked;
      this.cine.play(reg, () => {
        this.sceneAnchor = null;
        this.passage = null;
        if (this.run) this.endRun('extraction', unlocked0);
      });
      return;
    }
    const at = ps.at;
    const pp = this.p.pos;
    const v = (x: number, y: number, z: number): Vec3 => [x, y, z];
    const look = v(at.x, 2.4, at.z);
    const ang0 = Math.atan2(pp.z - at.z, pp.x - at.x);
    const orbit = (k: number, r = 10, y = 4.5): CamPose => ({ pos: v(at.x + Math.cos(ang0 + k) * r, y, at.z + Math.sin(ang0 + k) * r), look, fov: 52 });
    const steps: Step[] = [
      { t: 'bars', on: true },
      { t: 'cam', to: { pos: v(pp.x, 1.7, pp.z), look, fov: 60 }, dur: 0.01 },
      { t: 'par', steps: [{ t: 'cam', to: orbit(0.4), dur: 3, ease: 'doux' }, { t: 'say', who: 'intendance', text: tr('Zone terminée : {zone}. Extraction automatique engagée.', { zone: this.zone.name }), dur: 3 }] },
    ];
    ps.def.lines.forEach(([who, text], k) => steps.push({ t: 'par', steps: [{ t: 'cam', to: orbit(0.4 + (k + 1) * 0.45, 10 + k, 4.5 + k * 0.8), dur: 4.5, ease: 'lin' }, { t: 'say', who, text }] }));
    steps.push({ t: 'fade', to: 1, dur: 1.2 }, { t: 'bars', on: false });
    const unlocked = ps.unlocked;
    this.cine.play({ id: `passage:${ps.def.from}`, title: ps.def.title, steps: () => steps, replayable: true }, () => {
      this.passage = null;
      if (this.run) this.endRun('extraction', unlocked);
    });
  }

  /** Extraction volontaire après un boss : termine la run avec un bonus d'XP. */
  extract() {
    this.endRun('extraction');
  }

  abandon() {
    this.endRun('abandon');
  }

  quitToTitle() {
    // la run reste sauvegardée au début de l'étage courant
    if (this.coop.role !== 'off') this.coop.leave();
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

  implantOptions(): ImplantDef[] {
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

  floorComplete() {
    const run = this.run!;
    this.mission.onFloorComplete();
    run.stats.floorsCleared++;
    const mod = this.ev.plan.modifier;
    if (mod) run.stats.bonusXp = (run.stats.bonusXp ?? 0) + Math.round(mod.xpBonus * 100 * run.floor);
    run.hp = this.p.hp / this.stats.maxHp;
    this.arsenal.save();
    const z = this.zone;
    this.meta.best[z.id] = Math.max(this.meta.best[z.id] ?? 0, run.floor);
    this.noteClassFloor(run.floor + 1);
    saveMeta(this.meta);
    this.state = 'choice';
    this.input.releaseLock();
    // après un boss, l'extraction est possible : fin de run avec bonus d'XP
    const canExtract = isBossFloor(run.floor) && !this.bossAlive;
    this.events.onChoice(this.implantOptions(), run.floor, canExtract ? extractionBonus(run.stats.bosses) : null);
  }

  /** Meilleur étage atteint avec la classe jouée (déblocage des équipements de classe). */
  noteClassFloor(floor: number) {
    const run = this.run;
    if (!run) return;
    const cf = (this.meta.classFloors = this.meta.classFloors ?? {});
    const before = cf[run.classId] ?? 0;
    if (floor <= before) return;
    cf[run.classId] = floor;
    const fresh = OUTFIT_PIECES.filter(p => p.floor !== undefined && (!p.cls || p.cls === run.classId) && p.floor > before && p.floor <= floor);
    for (const p of fresh) this.hud.notify(tr('<b>Vestiaire :</b> {name} débloqué', { name: p.name }), '#ffd166', 4);
  }

  endRun(outcome: EndReport['outcome'], unlocked: ZoneId | null = null) {
    const run = this.run!;
    this.noteClassFloor(run.floor);
    this.coop.leave();
    const meta = this.meta;
    const xp = computeRunXp(run.stats, run.zone, this.stats?.xpGain ?? 1, outcome);
    const levels = grantXp(meta, run.classId, xp.total);
    const cores = run.stats.cores;
    meta.cores += cores;
    meta.samples = (meta.samples ?? 0) + (run.stats.samples ?? 0);
    const score = runScore(run.stats, run.zone);
    const best = score > meta.bestScore;
    if (best) meta.bestScore = score;
    saveMeta(meta);
    clearRun();
    // cumuls et succès
    meta.lifetime.kills += run.stats.kills;
    meta.lifetime.bosses += run.stats.bosses;
    meta.lifetime.challenges += run.stats.challenges ?? 0;
    if (outcome === 'extraction') meta.lifetime.extractions++;
    const achieved = checkAchievements(meta, { zone: run.zone, floor: run.floor, outcome, stats: run.stats, pacts: run.pacts?.length ?? 0, classId: run.classId });
    const achXp = achieved.reduce((a, b) => a + b.xp, 0);
    const levels2 = achXp ? grantXp(meta, run.classId, achXp) : 0;
    // classement local
    meta.board = [...(meta.board ?? []), { zone: run.zone, classId: run.classId, floor: run.floor, score, time: run.stats.time, kills: run.stats.kills, date: Date.now(), extracted: outcome === 'extraction' }]
      .sort((a, b) => b.floor - a.floor || b.score - a.score)
      .slice(0, 50);
    saveMeta(meta);
    const report: EndReport = {
      outcome, classId: run.classId, zone: run.zone, floor: run.floor, xp,
      levelsGained: levels + levels2, newLevel: meta.classes[run.classId].level, cores, achievements: achieved.map(a => ({ name: a.name, xp: a.xp, cosmetic: a.cosmetic ?? null })),
      artifacts: run.stats.artifactsFound, score, stats: run.stats, unlocked, best,
    };
    this.run = null;
    if (feature('hub')) {
      // v2.0 : la copie suivante se réveille dans la cuve du Berceau (l'extraction ramène la capsule) ;
      // en coopération aussi : après la perte de l'équipe, chacun se réveille dans son Berceau
      this.state = 'paused';
      this.startHub(report.classId, report.zone, outcome, report);
      return;
    }
    this.pendingEnd = report;
    this.quitToTitle();
    this.events.onEnd(report);
  }

  // ---------- Objets



  // ---------- Boucle
  // ---------- Boucle
  /** (Re)lance la boucle selon la synchro verticale et le limiteur d'images. */
  startLoop() {
    this.renderer.setAnimationLoop(null);
    clearTimeout(this.loopTimer);
    this.loopChannel?.port1.close();
    this.loopChannel = null;
    const gfx = this.meta.settings.gfx;
    const interval = gfx.fpsCap > 0 ? 1000 / gfx.fpsCap : 0;
    this.nextFrameAt = performance.now();
    if (gfx.vsync) {
      // calée sur l'écran ; le limiteur saute des images (tolérance d'1 ms)
      this.renderer.setAnimationLoop(now => {
        if (interval) {
          if (now < this.nextFrameAt - 1) return;
          this.nextFrameAt = Math.max(this.nextFrameAt + interval, now - interval);
        }
        this.frame();
      });
      return;
    }
    // sans synchro : boucle découplée de l'écran (le navigateur affiche toujours à sa cadence)
    const ch = new MessageChannel();
    this.loopChannel = ch;
    const tick = () => {
      if (this.loopChannel !== ch) return;
      this.frame();
      const now = performance.now();
      if (interval) {
        this.nextFrameAt = Math.max(this.nextFrameAt + interval, now);
        this.loopTimer = window.setTimeout(tick, Math.max(0, this.nextFrameAt - now));
      } else ch.port2.postMessage(0);
    };
    ch.port1.onmessage = tick;
    ch.port2.postMessage(0);
  }

  // ---------- v2.0 : Berceau (squelette), échos, vignettes
  /** Entre dans le Berceau avec l'opérateur choisi ; `zone` : destination du prochain largage. */
  startHub(classId: ClassId, zone: ZoneId, arrival: HubArrival = 'menu', report: EndReport | null = null) {
    if (!feature('hub')) return false;
    this.hubArrival = arrival;
    this.hubReport = report;
    if (arrival !== 'switch') this.hubLamp = false;
    this.events.onHubEnter?.();
    this.run = { v: 1, classId, zone, floor: 0, seed: (Math.random() * 2 ** 31) | 0, hp: 1, implants: {}, stats: emptyRunStats(), hub: true };
    // retour d'extraction : la capsule ramène l'opérateur dans la salle tactique
    this.hubSpawn = arrival === 'extraction' ? { ...HUB_RETURN } : null;
    this.loadFloor();
    return true;
  }

  /** Objectif affiché dans le Berceau. */
  hubObjective() {
    const run = this.run!;
    // procédure d'accueil (après le prologue) : trois postes à visiter, guidés par l'Intendance
    const f = this.meta.story.flags;
    if (f['tuto:actif'] && !f['tuto:fini']) {
      const k = WELCOME.findIndex(([id]) => !f[`tuto:${id}`]);
      if (k >= 0) {
        this.hud.setObjective(tr('Procédure d\'accueil ({k}/{n}) — {step}', { k: k + 1, n: WELCOME.length, step: WELCOME[k][1] }));
        const el2 = document.getElementById('objective2');
        if (el2) el2.textContent = tr('Approchez du poste et interagissez (F)');
        return;
      }
    }
    this.hud.setObjective(tr('Capsule de largage → {zone}', { zone: zoneById(run.zone).name }));
    const el = document.getElementById('objective2');
    if (el) el.textContent = tr('Table tactique : opérateur, arme et zone');
  }

  /** Mise en scène d'arrivée : réveil dans la cuve, retour d'extraction, première visite. */
  private hubArrive() {
    const a = this.hubArrival;
    const report = this.hubReport;
    this.hubReport = null;
    const showReport = () => {
      if (!report || !this.events.onHubReport) return;
      this.openOverlay();
      this.events.onHubReport(report, () => this.closeOverlay());
    };
    if (a === 'switch') {
      // essai d'un nouvel opérateur au stand : la fiche Titan la première fois
      this.playQueue(this.milestones().filter(id => id === 'titan'), () => {});
      return;
    }
    const after = () => this.playQueue(this.milestones(), showReport);
    // toute première visite : prologue complet, puis procédure d'accueil guidée
    if (a === 'menu' && !this.meta.story.flags['berceau:visite']) {
      this.meta.story.flags['berceau:visite'] = Date.now();
      saveMeta(this.meta);
      const pro = sceneById('prologue');
      if (pro) {
        this.meta.story.flags['tuto:actif'] = Date.now();
        this.hubObjective();
        this.cine.play(pro, after);
        return;
      }
    }
    // v3.1 : Pell change de tenue (armure Titan, retrait progressif) : quelques répliques au réveil
    const tenue = pellOutfitLines(this.meta);
    // v3.1, étape 6 : Pell commente les pièces de l'antenne pirate montées depuis la dernière fois
    const ant = antennaLines(this.meta);
    if (tenue.length || ant.length) saveMeta(this.meta);
    const lines = [...tenue, ...ant, ...hubLines(a, this.meta, report, contaminationStage(this.meta))];
    const say = lines.map(l => ({ t: 'say' as const, who: l[0], text: l[1] }));
    if (a === 'extraction') {
      // la capsule se pose : vue depuis l'arche, vers la table tactique
      const r = HUB_RETURN;
      const ret: Step[] = [
        { t: 'fade', to: 1, dur: 0.01 },
        { t: 'cam', to: { pos: [r.x, 1.62, r.z], look: [r.x - 6, 1.5, r.z + 0.8], fov: 70 }, dur: 0.01 },
        { t: 'sfx', id: 'elevator', vol: 0.5 },
        { t: 'fade', to: 0, dur: 1.2 },
        ...say,
      ];
      this.cine.play({ id: 'berceau:retour', title: tr('Retour d\'extraction'), steps: () => ret }, after);
      return;
    }
    // réveil : vue depuis la cuve, la vitre descend, une voix accueille la copie
    const eye = cuveEye();
    const steps: Step[] = [
      { t: 'fade', to: 1, dur: 0.01 },
      { t: 'cam', to: { pos: eye.pos, look: eye.look, fov: 70 }, dur: 0.01 },
      { t: 'sfx', id: 'servo', vol: 0.5 },
      { t: 'fade', to: 0, dur: 1.4 },
      { t: 'call', fn: g => g.berceau?.openCuve(), keep: true },
      { t: 'wait', dur: 0.6 },
      ...say,
    ];
    this.meta.story.flags['berceau:visite'] = this.meta.story.flags['berceau:visite'] ?? Date.now();
    this.cine.play({ id: 'berceau:reveil', title: tr('Réveil en cuve'), steps: () => steps }, after);
  }

  /** Jalons narratifs en attente au Berceau (fiche Titan, hôtes vaincus, finale), dans l'ordre. */
  private milestones(): string[] {
    if (!feature('story')) return [];
    const st = this.meta.story;
    const seen = (id: string) => st.scenes.includes(id);
    const logs = this.meta.logs ?? [];
    const out: string[] = [];
    if (this.run?.classId === 'juggernaut' && !seen('titan')) out.push('titan');
    const hosts = BOSSES.filter(b => logs.includes(`boss:${b.id}`) && sceneById(`hote:${b.id}`) && !seen(`hote:${b.id}`)).slice(0, 2);
    out.push(...hosts.map(b => `hote:${b.id}`));
    if ((st.flags[zoneDoneFlag('cite')] || logs.includes('boss:ecoute')) && !seen('finale')) out.push('finale');
    // v3.0 : la nouvelle mission (l'« actif ») suit la finale de la Cité
    if (feature('v3') && (seen('finale') || out.includes('finale')) && !seen('v3:mission')) out.push('v3:mission');
    // v3.0 : la fin choisie au fond du puits se termine au Berceau
    for (const e of ['consigne', 'bien', 'secrete'] as const) if (feature('v3') && st.flags[endingFlag(e)] && !seen(`fin:${e}`)) out.push(`fin:${e}`);
    // v3.1 : la puce de Pell, une fois la séance 3 du laboratoire vue (la Réplique sait tout)
    if (feature('v3') && seen('labo:seance3') && !seen('antenne:puce') && !st.flags['antenne:quete']) out.push('antenne:puce');
    return out;
  }

  /** Joue une suite de scènes du registre, puis `done`. */
  private playQueue(ids: string[], done: () => void) {
    const id = ids.shift();
    const def = id ? sceneById(id) : undefined;
    if (!def) return done();
    this.cine.play(def, () => this.playQueue(ids, done));
  }

  /** Rejoue une scène depuis les archives du Berceau. */
  replayScene(id: string) {
    if (!this.run?.hub || this.state !== 'playing') return false;
    return this.playScene(id);
  }

  /** Change d'opérateur (et de destination) sans quitter le Berceau. */
  hubSwitch(classId: ClassId, zone?: ZoneId) {
    const run = this.run;
    if (!run?.hub) return;
    if (zone) run.zone = zone;
    if (classId === run.classId) {
      // l'arme de départ a pu changer : on recharge aussi
      const prog = this.meta.classes[classId];
      if (classWithLoadout(classId, prog.level, prog.loadout, this.meta.armory).weapon === this.cls.weapon) {
        this.hubObjective();
        return;
      }
    }
    this.hubSpawn = { x: this.p.pos.x, z: this.p.pos.z, yaw: this.p.yaw };
    this.hubArrival = 'switch';
    run.classId = classId;
    this.loadFloor();
  }

  /** Ouvre le panneau d'un poste du Berceau. */
  openHub(station: HubStationId) {
    if (!this.events.onHub) return;
    const f = this.meta.story.flags;
    if (f['tuto:actif'] && !f['tuto:fini'] && WELCOME.some(([id]) => id === station) && !f[`tuto:${station}`]) {
      f[`tuto:${station}`] = Date.now();
      const left = WELCOME.filter(([id]) => !f[`tuto:${id}`]);
      if (!left.length) f['tuto:fini'] = Date.now();
      saveMeta(this.meta);
      const line = WELCOME.find(([id]) => id === station)![2];
      setTimeout(() => this.hud.transmit(tr('Intendance'), left.length ? line : tr('{line} Procédure d\'accueil terminée. Bon déploiement, Réplique.', { line }), '#7dffc4', 6), 400);
    }
    this.openOverlay();
    this.events.onHub(station, () => {
      this.closeOverlay();
      this.berceau?.refreshMannequin();
      if (this.run?.hub) this.hubObjective();
    });
  }

  /** Quitte le Berceau pour le menu principal (aucune run n'est en cours). */
  leaveHub() {
    this.run = null;
    this.quitToTitle();
    this.events.onHubQuit?.();
  }

  /** Capsule de largage : fondu, puis l'étage 1 de la zone choisie. */
  launchFromHub() {
    const run = this.run!;
    if (this.hubLaunching) return;
    this.hubLaunching = true;
    this.state = 'overlay';
    this.input.releaseLock();
    this.fadeEl.classList.add('on');
    audio.play('elevator');
    this.hud.banner(tr('LARGAGE'), zoneById(run.zone).name, 1.2);
    window.setTimeout(() => {
      this.hubLaunching = false;
      if (this.run !== run) return;
      run.hub = false;
      run.floor = 1;
      run.seed = (Math.random() * 2 ** 31) | 0;
      run.stats = emptyRunStats();
      run.hp = 1;
      this.meta.runs++;
      saveMeta(this.meta);
      this.loadFloor();
      if (run.classId === 'juggernaut') this.unlockTitan('fiche');
    }, 900);
  }

  /** Pose un écho devant le joueur (développement, ?dev=story). */
  spawnEcho(id: string) {
    if (!feature('story') || !this.level) return false;
    const p = this.p;
    return this.echoes.spawn(id, p.pos.x - Math.sin(p.yaw) * 5, p.pos.z - Math.cos(p.yaw) * 5, p.yaw);
  }

  /** Pose une vignette devant le joueur, dos tourné vers lui (développement, ?dev=story). */
  placeVignette(id: string) {
    const def = VIGNETTES.find(v => v.id === id);
    if (!feature('story') || !def || !this.visuals) return false;
    const p = this.p;
    const g = buildVignette(def, o => {
      this.storyTrash.push(o);
      return o;
    });
    g.position.set(p.pos.x - Math.sin(p.yaw) * 4, 0, p.pos.z - Math.cos(p.yaw) * 4);
    g.rotation.y = p.yaw;
    this.visuals.group.add(g);
    return true;
  }

  /** Joue une scène du registre (v2.0). Renvoie false si elle n'existe pas. */
  playScene(id: string, onDone?: () => void): boolean {
    const def = sceneById(id);
    if (!def || !this.level) return false;
    this.cine.play(def, onDone);
    return true;
  }

  /** Effets activables à chaud (sans reconstruire le post-traitement). */
  applyGfx() {
    const gfx = this.meta.settings.gfx;
    this.blobs.mesh.visible = gfx.contactShadows;
    this.particles.density = gfx.particles;
    READABLE.value = gfx.readable ? 1 : 0;
    this.visuals?.group.traverse(o => {
      if (o.name === 'gfx-ao') o.visible = gfx.ambientOcclusion;
      if (o.name === 'gfx-shafts') o.visible = gfx.lightShafts;
    });
    if (this.zone) {
      const env = gfx.reflections ? zoneEnvironment(this.renderer, this.zone) : null;
      this.scene.environment = env;
      this.vmScene.environment = env;
      this.cullDist = (this.zone.ceiling ? 55 : 75) * gfx.viewDistance;
      if (!this.zip.ride) {
        this.camera.far = this.cullDist + 15;
        this.camera.updateProjectionMatrix();
      }
    }
    if (this.bloom) {
      this.bloom.enabled = gfx.bloom && gfx.bloomStrength > 0 && this.adaptSteps()[this.adapt.step].bloom;
      this.bloom.strength = this.bloomBase * gfx.bloomStrength;
    }
    this.applyGrade();
    if (gfx.showFps && !this.fpsEl) {
      this.fpsEl = document.createElement('div');
      this.fpsEl.id = 'fps';
      document.body.appendChild(this.fpsEl);
    }
    if (this.fpsEl) this.fpsEl.style.display = gfx.showFps ? '' : 'none';
  }

  frame() {
    if (this.fpsEl && this.meta.settings.gfx.showFps) {
      const now = performance.now();
      this.fpsN++;
      if (now - this.fpsT > 500) {
        this.fpsEl.textContent = tr('{n} i/s', { n: Math.round((this.fpsN * 1000) / (now - this.fpsT)) });
        this.fpsT = now;
        this.fpsN = 0;
      }
    }
    this.clock.update();
    const realDt = this.clock.getDelta();
    let dt = Math.min(0.05, realDt);
    const st = this.meta.settings;
    this.input.pad.lookScale = st.padSens / Math.max(0.2, st.sensitivity);
    this.input.pad.poll(dt, this.state !== 'playing', st.padMap, st.keys);
    if (this.state === 'playing') this.adaptQuality(realDt);
    if (this.state === 'playing' || this.state === 'transition' || this.state === 'dead' || (this.state === 'paused' && this.coop.active)) {
      if (this.hitstop > 0) {
        this.hitstop -= dt;
        dt *= 0.08;
      }
      // atelier de test : simulation accélérée par pas entiers (même physique)
      for (let k = 0; k < testCheats.speed; k++) this.update(dt);
    } else if (this.state === 'cinematic') {
      // mise en scène : le monde est figé, seule la caméra (et le décor animé) bouge
      this.time += dt;
      this.cine.update(dt);
      this.visuals?.decor.update(this.time, dt, this.camera.position);
      // les personnages du Berceau continuent de vivre (et parlent) pendant les scènes
      this.berceau?.update(dt);
    } else if (this.state === 'menu') {
      this.updateMenuCamera(dt);
    }
    // lunette (v3.1) : hors du jeu (scène, menu, mort…), on sort de la vue dans l'optique
    if (this.state !== 'playing' && this.state !== 'paused' && document.body.classList.contains('scoped')) {
      document.body.classList.remove('scoped');
      if (this.viewModel) this.viewModel.root.visible = true;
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

  menuT = 0;
  menuScene: THREE.Group | null = null;
  updateMenuCamera(dt: number) {
    this.menuT += dt;
    if (!this.menuScene) this.buildMenuScene();
    this.camera.position.set(Math.sin(this.menuT * 0.1) * 9, 2.4, Math.cos(this.menuT * 0.1) * 9);
    this.camera.rotation.set(-0.05, Math.atan2(this.camera.position.x, this.camera.position.z), 0);
    if (this.menuScene) this.menuScene.rotation.y += dt * 0.15;
  }

  buildMenuScene() {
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

  /** Brûlures du lance-plasma : dégâts par paquets toutes les 0,3 s. */
  updateBurns(dt: number) {
    for (const e of this.enemies) {
      if (e.dead || e.burnT <= 0) continue;
      e.burnT -= dt;
      e.burnAcc += dt;
      if (e.burnAcc >= 0.3) {
        e.burnAcc = 0;
        this.combat.applyDamage(e, e.burnDps * 0.3, false, false, e.bodyCenter(new THREE.Vector3()), null);
        const c = e.bodyCenter(new THREE.Vector3());
        this.particles.emit(c.x, c.y, c.z, 3, new THREE.Color(0x39ff9f), 2, 0.4, 0.2, -3);
      }
      if (e.burnT <= 0) e.burnDps = 0;
    }
  }

  /** Couleur de lueur d'une arme (cosmétique pour l'arme principale). */
  /** Libellé de la touche de capacité selon le périphérique. */
  abilityLabel(): string {
    if (this.input.pad.active) return padButtonName(this.meta.settings.padMap.ability);
    return this.input.touchMode ? '' : keyName(this.meta.settings.keys.ability);
  }

  weaponGlow(w: WeaponDef): string {
    if (w !== this.cls.weapon) return w.color ?? this.cls.color;
    const c = COSMETICS.find(x => x.id === this.meta.settings.cosmetic.weapon);
    if (!c || !c.color) return this.cls.color;
    if (c.color === 'prisme') return `hsl(${Math.round((this.time * 70) % 360)}, 100%, 62%)`;
    return c.color;
  }

  /** Repères de la carte : salles spéciales, téléporteurs, cible marquée. */
  mapMarks() {
    const col: Record<string, string> = { shop: '#ffd166', challenge: '#ff3355', altar: '#b44dff', terminal: '#25d8ff', teleport: '#7df9ff', wreck: '#ff6b3d' };
    const out = this.ev.items.filter(i => !i.used).map(i => ({ x: i.x, z: i.z, color: col[i.kind] }));
    out.push(...this.coop.mapMarks());
    for (const z of this.zip.lines) out.push({ x: z.a.x, z: z.a.z, color: '#ffb400' }, { x: z.b.x, z: z.b.z, color: '#ffb400' });
    const m = this.ev.marked;
    if (m && !m.dead) out.push({ x: m.pos.x, z: m.pos.z, color: '#ffd400' });
    return out;
  }

  /** Fait apparaître un ennemi en cours d'étage (renforts du boss, vagues de défi). */
  spawnEnemy(kind: EnemyKind, x: number, z: number, elite: boolean): Enemy {
    const p = { x, z };
    collideCircle(this.level!, p, 0.5);
    const sc = floorScaling(this.run!.floor);
    const entry = zoneEntry(this.run!.zone, this.run!.floor);
    const e = new Enemy(kind, elite, this.zone, p.x, p.z, this.zone.difficulty * sc.hp * entry.hp, Math.pow(this.zone.difficulty, 0.75) * sc.dmg * entry.dmg, -1);
    if (this.ev.plan.modifier?.id === 'overcharge') e.speed *= 1.25;
    if (elite && this.run!.floor >= 4) e.setAffix(AFFIX_LIST[Math.floor(Math.random() * AFFIX_LIST.length)]);
    e.alert();
    e.spawnT = 0.5;
    this.enemies.push(e);
    this.scene.add(e.model.root);
    this.particles.emit(p.x, 1, p.z, 30, new THREE.Color(this.zone.neon2), 6, 0.6, 0.3, 2);
    this.coop.onSpawn(e);
    return e;
  }

  /** Recalcule les statistiques (méta + implants + pactes + événement d'étage). */
  recomputeStats() {
    const run = this.run!;
    const old = this.stats?.maxHp;
    const s = computeStats(this.meta, run.classId, run.implants);
    this.ev.applyStats(s);
    this.stats = finalizeStats(s);
    if (old && this.p.hp > 0) this.p.hp = Math.min(this.stats.maxHp, this.p.hp * (this.stats.maxHp / old));
    if (this.p.mag) this.arsenal.refreshMag();
    if (this.p.abilityMax) this.p.abilityMax = this.cls.ability.cooldown * this.stats.abilityCd;
  }

  /** Ouvre un écran par-dessus le jeu (boutique, autel, terminal, récompense). */
  openOverlay() {
    this.state = 'overlay';
    this.input.mouseDown = false;
    this.input.resetTouch();
    this.input.releaseLock();
  }

  closeOverlay() {
    if (this.state !== 'overlay') return;
    this.input.endFrame();
    this.state = 'playing';
    this.input.requestLock();
    this.clock.update();
    this.ev.refreshObjective();
  }

  /** Conseils contextuels déclenchés par la situation de jeu. */
  tutorialChecks() {
    if (this.run?.hub) return;
    const t = this.tutorial;
    const run = this.run!;
    if (this.floorT > 8) t.hint('ability', tr('<kbd>{k0}</kbd> : {name}. {desc}', { k0: keyName(this.meta.settings.keys.ability), name: this.cls.ability.name, desc: this.cls.ability.desc }), tr('Bouton <b>CAP</b> : {name}. {desc}', { name: this.cls.ability.name, desc: this.cls.ability.desc }));
    if (this.enemies.some(e => e.active && e.hasLos && !e.dead)) t.hint('enemy', tr('Ennemi repéré ! Un <b>laser</b> annonce un tir imminent et des <b>flèches</b> autour du viseur montrent les menaces hors écran. Tirez à la tête pour des dégâts critiques.'));
    if (run.stats.cores > 0) t.hint('cores', tr('Les <b>noyaux</b> (cristaux orange) sont conservés après la run : ils servent à améliorer les artefacts au hangar.'));
    if (this.exitSeen && this.level?.exitDoor) t.hint('exit', tr('Porte de sortie repérée (point vert sur la carte). Passez-la pour rejoindre l\'étage suivant — le combat n\'est pas obligatoire, mais l\'XP vient des éliminations.'));
    if (this.exitSeen && !this.level?.exitDoor) t.hint('exit', tr('Ascenseur repéré (point vert sur la carte). Montez dessus pour descendre à l\'étage suivant — le combat n\'est pas obligatoire, mais l\'XP vient des éliminations.'));
    if (this.p.hp < this.stats.maxHp * 0.4) t.hint('lowhp', tr('PV bas : cherchez une <b>croix verte</b> (soin). Les élites en lâchent souvent.'));
    if (this.floorT > 30) t.hint('map', tr('<kbd>{k}</kbd> : carte complète de l\'étage. Les salles visitées se dévoilent.', { k: keyName(this.meta.settings.keys.map) }), tr('Bouton <b>▦</b> : carte complète de l\'étage.'));
    if (run.stats.artifactsFound.length) t.hint('artifact', tr('Artefact obtenu : il est <b>permanent</b>, actif pour toutes les classes, et s\'améliore au hangar avec des noyaux.'));
    if (this.ev.items.some(i => i.kind !== 'teleport' && i.kind !== 'wreck' && Math.hypot(i.x - this.p.pos.x, i.z - this.p.pos.z) < 8)) t.hint('special', tr('Salle spéciale ! Boutique (payée en noyaux de run), défi (vagues contre un implant), autel (pacte risqué) ou terminal (carte + journal). Approchez et interagissez.'));
    if (this.zip.lines.some(z => Math.hypot(z.a.x - this.p.pos.x, z.a.z - this.p.pos.z) < 6 || Math.hypot(z.b.x - this.p.pos.x, z.b.z - this.p.pos.z) < 6)) t.hint('zipline', tr('Tyrolienne extérieure : ce passage n\'a pas de couloir. Interagissez avec le pad jaune pour traverser par l\'extérieur de la station.'));
    if (this.ev.items.some(i => i.kind === 'teleport' && Math.hypot(i.x - this.p.pos.x, i.z - this.p.pos.z) < 6)) t.hint('teleport', tr('Téléporteur : il relie deux salles éloignées de l\'étage. Marchez dessus.'));
    if (this.ev.plan.modifier) t.hint('modifier', tr('Événement d\'étage actif (en jaune sous l\'objectif) : il change les règles mais rapporte plus d\'XP.'));
    if (this.ev.plan.objective) t.hint('bonusobj', tr('Objectif bonus (en jaune) : réussissez-le pour gagner de l\'XP et des noyaux supplémentaires.'));
    if (this.arsenal.secondary) t.hint('weapon2', tr('Arme secondaire équipée : <kbd>{k}</kbd>, la molette ou <kbd>1</kbd>/<kbd>2</kbd> pour changer. Ses munitions sont limitées : les ennemis lâchent des chargeurs jaunes.', { k: keyName(this.meta.settings.keys.swap) }), tr('Arme secondaire équipée : bouton <b>⇄</b> pour changer. Munitions limitées : ramassez les chargeurs jaunes.'));
    if (this.floorT > 20) t.hint('grenade', tr('<kbd>{k}</kbd> : lancer une grenade (3 max, orange sur le sol). Elle rebondit et explose au contact d\'un ennemi.', { k: keyName(this.meta.settings.keys.grenade) }), tr('Bouton <b>GRN</b> : lancer une grenade (3 max).'));
    if (this.floorT > 45) t.hint('slide', tr('En sprint, <kbd>{k}</kbd> : glissade rapide. Sautez contre une caisse pour l\'escalader.', { k: keyName(this.meta.settings.keys.crouch) }), tr('En sprint, bouton <b>⤓</b> : glissade. Sautez contre une caisse pour l\'escalader.'));
    if (this.enemies.some(e => e.active && e.affix && e.hasLos)) t.hint('affix', tr('Élite à variante (halo coloré) : Blindé, Rapide, Volatile, Régénérant ou Miroir. Son nom indique sa particularité.'));
    if (run.floor >= 2) t.hint('death', tr('À la mort, l\'XP de la run devient des <b>points de compétence</b> pour la classe jouée. Plus vous descendez, plus chaque élimination rapporte.'));
  }

  /** Nom de la sortie de l'étage, selon la zone (porte murale ou ascenseur). */
  exitNoun() {
    return this.level?.exitDoor ? tr('la porte') : tr('l\'ascenseur');
  }

  /** Choisit entre deux phrases complètes (porte / ascenseur) : pas d'assemblage de texte, pour la traduction. */
  exitPick(door: string, lift: string) {
    return this.level?.exitDoor ? door : lift;
  }

  /** Départ de l'ascenseur, ou passage de la porte (fin d'étage). */
  beginElevator() {
    this.state = 'transition';
    this.transitionT = ELEVATOR_TIME;
    this.input.mouseDown = false;
    audio.play(this.level?.exitDoor ? 'doorOpen' : 'elevator');
    this.input.releaseLock();
    this.zip.ride = null;
  }

  updateElevator(dt: number) {
    const p = this.p;
    const level = this.level!;
    const v = this.visuals!;
    this.transitionT -= dt;
    const t = ELEVATOR_TIME - this.transitionT;
    if (level.exitDoor && v.exitGate) {
      // porte : on se tourne vers elle, les battants s'ouvrent, on avance dans le passage
      const d = level.exitDoor;
      const k = Math.min(1, dt * 4);
      const want = Math.atan2(d.nx, d.nz) + Math.PI;
      let dy = want - p.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      p.yaw += dy * k;
      p.pitch += (0 - p.pitch) * k;
      v.exitGate.setOpen(Math.min(1, Math.max(0, (t - 0.15) / 0.8)));
      const walk = Math.max(0, Math.min(1, (t - 0.7) / 1.3));
      const fx = level.exit.x + (d.x - level.exit.x) * (1 + walk * 0.3) * walk;
      const fz = level.exit.z + (d.z - level.exit.z) * (1 + walk * 0.3) * walk;
      p.pos.x += (fx - p.pos.x) * Math.min(1, dt * 6);
      p.pos.z += (fz - p.pos.z) * Math.min(1, dt * 6);
      const bob = walk > 0 && walk < 1 ? Math.abs(Math.sin(t * 9)) * 0.04 : 0;
      this.camera.position.set(p.pos.x, p.pos.y + 1.62 + bob, p.pos.z);
      this.camera.rotation.set(p.pitch, p.yaw, 0);
      if (t > 0.9 && Math.floor(t * 2.2) !== Math.floor((t - dt) * 2.2)) audio.play('step', 0.5);
      if (t > ELEVATOR_TIME - 0.9) this.fadeEl.classList.add('on');
      return;
    }
    // recentrage sur la plateforme
    const k = Math.min(1, dt * 5);
    p.pos.x += (level.exit.x - p.pos.x) * k;
    p.pos.z += (level.exit.z - p.pos.z) * k;
    p.pitch += (0 - p.pitch) * k;
    const drop = t > 0.5 ? -Math.pow(t - 0.5, 2) * 2.4 : 0;
    v.exitMesh.position.y = drop;
    const shake = t > 0.4 ? 0.015 : 0;
    this.camera.position.set(p.pos.x + (Math.random() - 0.5) * shake, p.pos.y + 1.62 + drop, p.pos.z + (Math.random() - 0.5) * shake);
    this.camera.rotation.set(p.pitch, p.yaw, 0);
    // traînées lumineuses qui remontent
    if (t > 0.4) {
      const col = new THREE.Color(0x3dff8b);
      for (let n = 0; n < 3; n++) {
        const a = Math.random() * Math.PI * 2;
        this.particles.emit(p.pos.x + Math.cos(a) * 1.4, this.camera.position.y - 1.5, p.pos.z + Math.sin(a) * 1.4, 1, col, 1, 0.5, 0.12, -30, 0.05, new THREE.Vector3(0, 1, 0));
      }
    }
    if (t > ELEVATOR_TIME - 0.9) this.fadeEl.classList.add('on');
  }

  /** Échantillons de l'anticrénelage, réduits par la qualité adaptative. */
  private msaa() {
    const n = ({ x2: 2, x4: 4, x8: 8 } as Record<string, number>)[this.meta.settings.gfx.aa] ?? 0;
    return Math.min(n, this.adaptSteps()[this.adapt.step]?.aa ?? 8);
  }

  /** Paliers de la qualité adaptative : d'abord ce qui se voit le moins, la résolution en dernier. */
  private adaptSteps() {
    return this.composer ? ADAPT_STEPS : ADAPT_LOW;
  }

  /**
   * Qualité adaptative (« auto » et « bas »). Avant la v3.3, la résolution montait et descendait toutes les
   * deux secondes, jusqu'à 50 %. Désormais : par paliers, après deux mesures lentes de suite (un accroc ne
   * compte pas) ; on ne remonte qu'après 8 s fluides, et plus jamais à un palier qui vient d'échouer.
   */
  adaptQuality(realDt: number) {
    if (!this.autoQuality || realDt > 0.25) return;
    this.perfT += realDt;
    this.perfFrames++;
    if (this.perfT < 2) return;
    const fps = this.perfFrames / this.perfT;
    this.perfT = 0;
    this.perfFrames = 0;
    // seuils relatifs à la cadence visée : avec un limiteur à 30 i/s, 30 i/s n'est pas un ralentissement
    const cap = this.meta.settings.gfx.fpsCap;
    const target = cap > 0 ? Math.min(cap, 60) : 60;
    const a = this.adapt;
    const steps = this.adaptSteps();
    a.since += 2;
    a.bad = fps < target * 0.75 ? a.bad + (fps < target * 0.5 ? 2 : 1) : 0;
    a.good = fps > target * 0.82 ? a.good + 1 : 0;
    if (a.bad >= 2 && a.step < steps.length - 1) {
      // on venait de remonter : ce palier est trop lourd, on n'y reviendra pas
      if (a.since <= 10) a.best = a.step + 1;
      this.setAdaptStep(a.step + 1);
    } else if (a.good >= 4 && a.step > a.best) {
      this.setAdaptStep(a.step - 1);
      a.since = 0;
    }
  }

  private setAdaptStep(step: number) {
    const a = this.adapt;
    a.step = step;
    a.bad = a.good = 0;
    a.since = 99;
    const st = this.adaptSteps()[step];
    const r = Math.max(Math.min(0.6, this.maxRatio), this.maxRatio * st.res);
    if (this.composer && this.composer.renderTarget2.samples !== this.msaa()) {
      this.composer.renderTarget2.samples = this.msaa();
      this.composer.renderTarget2.dispose(); // recréée à la prochaine image avec le bon nombre d'échantillons
    }
    this.applyGfx();
    if (Math.abs(r - this.renderer.getPixelRatio()) > 0.01) {
      this.renderer.setPixelRatio(r);
      this.composer?.setPixelRatio(r);
      this.resize();
    }
  }

  /** Masque les objets lointains (de toute façon noyés dans le brouillard). */
  cullFar() {
    const eye = this.camera.position;
    const d2 = this.cullDist * this.cullDist;
    for (const e of this.enemies) e.model.root.visible = e.pos.distanceToSquared(eye) < d2;
    for (const pk of this.pickups) pk.mesh.visible = (pk.x - eye.x) ** 2 + (pk.z - eye.z) ** 2 < d2;
  }

  showMenuScene(v: boolean) {
    if (v && !this.menuScene) this.buildMenuScene();
    if (this.menuScene) this.menuScene.visible = v;
    if (v) {
      this.scene.background = new THREE.Color('#05070d');
      this.scene.fog = new THREE.FogExp2('#05070d', 0.05);
      for (const l of this.lampLights) l.intensity = 0;
      this.flashlight.intensity = 0;
    } else this.applyFlashlight();
  }

  /** Lampe frontale : allumée ou éteinte selon le réglage (plus puissante en panne de courant). */
  applyFlashlight() {
    // le Berceau est éclairé : lampe éteinte par défaut, sans toucher au réglage des runs
    const on = this.run?.hub ? this.hubLamp : this.meta.settings.flashlight !== false;
    this.flashlight.intensity = on ? (this.blackout ? 120 : 70) : 0;
    this.flashlight.distance = this.blackout ? 38 : 30;
    document.body.classList.toggle('lamp-off', !on);
  }

  toggleFlashlight() {
    const st = this.meta.settings;
    let on: boolean;
    if (this.run?.hub) on = this.hubLamp = !this.hubLamp;
    else {
      on = st.flashlight = st.flashlight === false;
      saveMeta(this.meta);
    }
    this.applyFlashlight();
    audio.play('torch');
    this.hud.notify(on ? tr('Lampe allumée') : tr('Lampe éteinte'), '#dde8ff', 1.2);
  }

  update(dt: number) {
    const run = this.run;
    const level = this.level;
    if (!run || !level || !this.visuals) return;
    this.time += dt;
    const p = this.p;
    const s = this.stats;

    if (this.state === 'playing') {
      run.stats.time += dt;
      const K = this.meta.settings.keys;
      if (this.input.wasPressed('Escape', K.pause, 'act:pause')) {
        this.pause();
        return;
      }
      if (this.input.wasPressed(K.map, 'act:map')) this.bigMap = !this.bigMap;
      if (this.input.wasPressed(K.light, 'act:light')) this.toggleFlashlight();
      if (this.input.wasPressed('KeyM')) {
        this.meta.settings.muted = !this.meta.settings.muted;
        audio.setMuted(this.meta.settings.muted);
        saveMeta(this.meta);
        document.dispatchEvent(new Event('mutechange'));
      }
      if (this.coop.downed) this.coop.updateDowned(dt);
      else if (this.zip.ride) this.zip.update(dt);
      else this.player.updatePlayer(dt);
      this.floorT += dt;
      this.ev.update(dt, this.floorT);
      this.mission.update(dt);
      this.signal.update(dt);
      this.finale.update(dt);
      this.narrative.update();
      if (this.passage && (this.passage.t -= dt) <= 0 && this.state === 'playing') this.playPassage();
      if (this.pendingScene && this.arriveT <= 0 && this.state === 'playing') {
        const id = this.pendingScene;
        this.pendingScene = null;
        this.playScene(id);
      }
      this.echoes.update(dt);
      this.berceau?.update(dt);
      this.tutorialChecks();
      if (this.arriveT > 0) {
        this.arriveT = Math.max(0, this.arriveT - dt);
        const k = this.arriveT * this.arriveT;
        const entry = this.level?.entryDoor;
        if (entry) {
          // arrivée par une porte : on sort du passage, les battants se referment derrière
          this.camera.position.x += entry.nx * k * 1.5;
          this.camera.position.z += entry.nz * k * 1.5;
          this.visuals?.entryGate?.setOpen(Math.min(1, this.arriveT * 1.6));
          if (this.arriveT === 0) audio.play('doorLock', 0.5);
        } else {
          // arrivée : l'ascenseur termine sa descente
          this.camera.position.y += k * 3.5;
        }
      }
    }

    // ennemis (en coopération, l'invité reçoit leur état de l'hôte)
    this.coop.update(dt);
    this.updateFlow();
    const ctx = this.enemyCtx(dt);
    const ctxs = new Map<number, EnemyCtx>();
    for (const e of this.coop.isGuest ? [] : this.enemies) {
      this.shooter = e.name;
      if (e.remote) {
        e.netUpdate(dt);
        continue;
      }
      const tgt = this.coop.pickTarget(e);
      if (!tgt) e.update(ctx);
      else {
        let c = ctxs.get(tgt.id);
        if (!c) ctxs.set(tgt.id, (c = this.enemyCtx(dt, tgt)));
        e.update(c);
      }
    }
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
    // la séparation ne doit jamais pousser un ennemi dans un mur, un pilier ou une caisse
    for (const e of this.enemies) {
      if (e.dead || e.def.hover > 0) continue;
      const c = { x: e.pos.x, z: e.pos.z };
      collideCircle(level, c, e.radius, 0);
      e.pos.x = c.x;
      e.pos.z = c.z;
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
    this.projectiles.update(dt, level, eye, PLAYER_R,
      pr => this.combat.damagePlayer(pr.dmg, pr.pos, pr.owner),
      pr => this.particles.emit(pr.pos.x, pr.pos.y, pr.pos.z, 6, pr.color, 3, 0.3, 0.15, 4));

    this.threats.enabled = this.meta.settings.threats;
    this.threats.update(this.enemies, this.camera, eye, this.time);
    this.cullFar();
    this.blobs.update(this.enemies, this.level);
    if (this.grade) this.grade.uniforms.time.value = this.time;
    this.player.updateTurrets(dt);
    this.grenades.update(dt);
    this.hazards.update(dt);
    this.doors.update(dt, this.time);
    this.updateBurns(dt);
    this.loot.updatePickups(dt);
    this.updateLights(dt);
    this.particles.update(dt);
    this.beams.update(dt);
    this.flashes.update(dt);
    this.debris.update(dt);
    this.decals.update(dt);
    this.dmgNums.update(dt, this.camera, window.innerWidth, window.innerHeight);
    this.tutorial.update(dt);
    this.muzzleLight.intensity = Math.max(0, this.muzzleLight.intensity - dt * 120);
    this.vmMuzzleLight.intensity = this.muzzleLight.intensity * 0.15;
    if (this.arsenal.active === 0 && this.meta.settings.cosmetic.weapon === 'prisme') this.viewModel?.setGlow(this.weaponGlow(this.cls.weapon));

    // décor animé
    const v = this.visuals;
    if (!v.exitGate) v.exitRing.rotation.z += dt * 1.5;
    const locked = this.bossAlive;
    const exitCol = locked ? 0xff3355 : (this.level?.exitColor ?? 0x3dff8b);
    (v.exitRing.material as THREE.MeshBasicMaterial).color.set(exitCol);
    (v.exitBeam.material as THREE.MeshBasicMaterial).color.set(exitCol);
    (v.exitBeam.material as THREE.MeshBasicMaterial).opacity = (this.run?.hub ? 0.14 : 0.32) + Math.sin(this.time * 3) * (this.run?.hub ? 0.04 : 0.1);
    v.decor.update(this.time, dt, this.camera.position);
    this.zip.animate(this.time);
    if (this.scene.fog instanceof THREE.FogExp2) this.scene.fog.density = this.zone.fogDensity * v.decor.fogMul * this.zip.fogMul;

    // boss
    if (this.boss) {
      if (this.boss.dead) {
        this.hud.boss(null);
      } else if (this.boss.active) {
        this.hud.boss(this.boss.name, this.boss.hp / this.boss.maxHp);
        // présentation de l'hôte : une fois, quand il entre en combat
        const bd = this.boss.bossDef;
        if (!this.bossIntro && bd) {
          this.bossIntro = true;
          this.hud.banner(this.boss.name.toUpperCase(), bd.intro, 3.2);
          this.hud.transmit(bd.title, bd.lore, this.zone.neon2, 8);
        }
      }
    }

    // sortie
    if (this.state === 'playing') {
      const dx = p.pos.x - level.exit.x;
      const dz = p.pos.z - level.exit.z;
      if (dx * dx + dz * dz < 1.6 * 1.6 && p.pos.y < 0.5 && !this.coop.downed) {
        const lock = this.finale.exitLock() ?? this.mission.exitLock();
        if (this.bossAlive) {
          if (this.time % 2 < dt) this.hud.notify(this.level?.exitDoor ? tr('Porte verrouillée : éliminez le boss') : tr('Ascenseur verrouillé : éliminez le boss'), '#ff3355', 1.5);
        } else if (lock) {
          if (this.time % 2 < dt) this.hud.notify(lock, '#f0d9a0', 1.5);
        } else if (run.hub) {
          if (this.berceau?.armed) this.launchFromHub();
        }
        else if (this.coop.active) this.coop.reachExit();
        else this.beginElevator();
      }
    } else if (this.state === 'transition') {
      this.updateElevator(dt);
      if (this.transitionT <= 0) this.floorComplete();
    } else if (this.state === 'dead') {
      this.deadT -= dt;
      music.stinger('death');
      this.camera.position.y = Math.max(0.3, this.camera.position.y - dt * 2);
      this.camera.rotation.z = Math.min(0.6, this.camera.rotation.z + dt);
      if (this.deadT <= 0) this.endRun('mort');
      return;
    }

    // codex : ennemis rencontrés
    for (const e of this.enemies) {
      if (!e.active) continue;
      const ck = e.bossDef ? `boss:${e.bossDef.id}` : `${this.zone.id}:${e.kind}`;
      if (this.meta.codex[ck] === undefined) {
        this.meta.codex[ck] = 0;
        this.hud.notify((e.bossDef ? tr('<b>Codex :</b> {name} ajouté aux hôtes de la Dérive', { name: e.bossDef.name }) : tr('<b>Codex :</b> {name} ajouté au bestiaire', { name: this.zone.enemies[e.kind] })), this.zone.neon, 2.5);
      }
    }

    // intensité musicale : boss > combat récent > exploration
    // la musique reçoit un résumé de la menace (ennemis vus / en alerte / proches, élites, PV, boss + phase)
    // et choisit elle-même son niveau : calme, tension, combat, intense, boss (voir core/music.ts)
    let mSeen = 0, mAlert = 0, mNear = 0, mElite = 0;
    for (const e of this.enemies) {
      if (!e.active && !e.dead && e.pos.distanceToSquared(eye) < 256) mNear++;
      if (!e.active || e.dead) continue;
      const d2 = e.pos.distanceToSquared(eye);
      if (d2 < 2025) mAlert++;
      if (d2 < 676 && e.hasLos) {
        mSeen++;
        if (e.elite || e.kind === 'heavy') mElite++;
      }
    }
    if (mSeen > 0) this.combatT = 4;
    else this.combatT = Math.max(0, this.combatT - dt);
    const mBoss = this.bossAlive && !!this.boss?.active;
    music.feed({ seen: mSeen, alert: mAlert, near: mNear, elites: mElite, hp: Math.max(0, p.hp / s.maxHp), boss: mBoss, bossPhase: mBoss ? this.boss!.phase : 0, dt });
    const mWave = this.ev.challenge && !this.ev.challenge.done ? this.ev.challenge.wave : 0;
    if (mWave > this.musicWave && this.musicWave > 0) music.stinger('wave');
    this.musicWave = mWave;

    // auditeur audio = caméra
    const fwd = this.tmpFwd.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
    audio.setListener(eye.x, eye.y, eye.z, fwd.x, fwd.y, fwd.z);

    // HUD
    this.hud.update(dt, {
      hp: p.hp, maxHp: s.maxHp, shield: p.shield, shieldMax: s.shieldMax,
      ammo: p.ammo, mag: p.mag, reloading: p.reloadT,
      ammoLabel: this.arsenal.rotorT > 0 ? `${this.arsenal.rotorT.toFixed(1)} s` : p.abilityActiveT > 0 && this.cls.ability.id === 'frenzy' ? `∞ ${p.abilityActiveT.toFixed(1)} s` : this.arsenal.weapon.kind === 'melee' ? '∞' : undefined,
      weapon: `${this.arsenal.weapon.name}${this.arsenal.level > 1 ? ` niv. ${this.arsenal.level}` : ''}`,
      reserve: this.arsenal.reserve,
      other: this.arsenal.secondary ? (this.arsenal.active === 0 ? this.arsenal.secondary.def.name : this.cls.weapon.name) : null,
      grenades: this.arsenal.grenades,
      grenadeMax: this.arsenal.maxGrenades,
      abilityReady: 1 - p.abilityT / p.abilityMax, abilityActive: p.abilityActiveT > 0, abilityLeft: p.abilityT,
      akimbo: !!(this.arsenal.weapon as { akimbo?: boolean }).akimbo,
      cores: run.stats.cores, time: run.stats.time, lowHp: p.hp / s.maxHp < 0.3,
    });
    this.hudMarks.update(dt);
    this.hud.spread(p.spreadBloom * 200 + (Math.hypot(p.vel.x, p.vel.z) > 1 ? 4 : 0));
    this.mapT -= dt;
    if (this.mapT <= 0) {
      this.mapT = 0.1;
      this.revealMap();
      const visibleEnemies = this.enemies.filter(e => !e.dead && e.active && this.seen[worldToCell(e.pos.x, e.pos.z).j * level.w + worldToCell(e.pos.x, e.pos.z).i]).map(e => ({ x: e.pos.x, z: e.pos.z, boss: e.kind === 'boss' }));
      this.hud.drawMap(level, this.seen, p.pos.x, p.pos.z, p.yaw, this.exitSeen, visibleEnemies, this.cls.color, false, this.mapMarks());
      this.hud.bigmapWrap.classList.toggle('hidden', !this.bigMap);
      if (this.bigMap) this.hud.drawMap(level, this.seen, p.pos.x, p.pos.z, p.yaw, this.exitSeen, visibleEnemies, this.cls.color, true, this.mapMarks());
    }
  }

  revealMap() {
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

  updateFlow() {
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

  /** Contexte des ennemis ; `target` : invité visé (coopération, côté hôte). */
  enemyCtx(dt: number, target: NetPlayer | null = null): EnemyCtx {
    const game = this;
    const coop = this.coop;
    const tid = target ? target.id : 0;
    const eye = target ? target.eye : this.camera.position;
    const hurtTarget = (dmg: number, from: THREE.Vector3 | null, source: string) => {
      if (target) coop.hurt(target.id, dmg, from, source);
      else game.combat.damagePlayer(dmg, from, source);
    };
    return {
      level: this.level!,
      zone: this.zone,
      player: eye,
      playerFeet: target ? target.pos.y : this.p.pos.y,
      flow: target ? target.flow : this.flow,
      dt,
      time: this.time,
      shoot(from, dir, speed, dmg, color, size, homing) {
        const vis = game.meta.settings.visibleShots;
        const col = new THREE.Color(color).getStyle();
        const sp = speed * (game.gravityMul < 1 ? 0.8 : 1);
        // un tir guidé ne poursuit que le joueur visé (chaque machine rejoue le tir)
        game.projectiles.spawn(from, dir, sp, dmg, vis ? '#ffe600' : color, (size ?? 0.5) * (vis ? 1.35 : 1), target ? 0 : homing, game.shooter);
        coop.onEnemyShot(from, dir, sp, dmg, vis ? '#ffe600' : col, (size ?? 0.5) * (vis ? 1.35 : 1), homing ?? 0, game.shooter, tid);
        game.particles.emit(from.x, from.y, from.z, 3, new THREE.Color(color), 1.5, 0.12, 0.3, 0);
        audio.play('enemyShot', 0.9, from);
      },
      melee(e, dmg) {
        hurtTarget(dmg, e.pos, e.name);
        const c = new THREE.Color(game.zone.neon2);
        game.particles.emit(eye.x, eye.y - 0.4, eye.z, 6, c, 3, 0.3, 0.12);
      },
      summon(kind: EnemyKind, x, z) {
        // plafond de renforts : l'arène d'un boss ne doit pas être submergée
        let alive = 0;
        for (const o of game.enemies) if (!o.dead) alive++;
        if (alive >= (game.bossAlive ? 11 : 16)) return;
        game.spawnEnemy(kind, x, z, false);
      },
      blast(x, z, radius, delay, dmg, color, source, hurtsEnemies) {
        game.hazards.blast(x, z, radius, delay, dmg, color, source, hurtsEnemies);
        coop.onHazard('blast', x, z, radius, delay, dmg, new THREE.Color(color).getStyle(), source);
      },
      wave(x, z, maxR, speed, dmg, color, source) {
        game.hazards.wave(x, z, maxR, speed, dmg, color, source);
        coop.onHazard('wave', x, z, maxR, speed, dmg, new THREE.Color(color).getStyle(), source);
      },
      pool(x, z, radius, duration, dps, color, source) {
        game.hazards.pool(x, z, radius, duration, dps, color, source);
        coop.onHazard('pool', x, z, radius, duration, dps, new THREE.Color(color).getStyle(), source);
      },
      beam(a, b, color, width, life) {
        game.beams.line(a, b, color, width, life);
        coop.onBeam(a, b, new THREE.Color(color).getStyle(), width, life);
      },
      wallDist(x, y, z, dx, dz, max) {
        return raycastWorld(game.level!, x, y, z, dx, 0, dz, max, 0).dist;
      },
      vanish(e) {
        // disparition sans butin (kamikaze qui explose)
        e.dead = true;
        e.hp = 0;
        e.deadT = 2;
        e.model.root.visible = false;
        coop.onVanish(e);
      },
      slam(e, radius, dmg) {
        game.combat.explosion(e.pos.clone().setY(0.5), radius, 0, new THREE.Color(game.zone.neon2), false);
        const d = Math.hypot(game.p.pos.x - e.pos.x, game.p.pos.z - e.pos.z);
        if (d < radius + e.radius) game.combat.damagePlayer(dmg, e.pos, e.name);
        // onde de choc : touche aussi les alliés proches
        for (const o of coop.isHost ? coop.players.values() : [])
          if (!o.downed && Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z) < radius + e.radius) coop.hurt(o.id, dmg, e.pos, e.name);
      },
      knock(e, force) {
        const dir = new THREE.Vector3(eye.x - e.pos.x, 0, eye.z - e.pos.z);
        if (dir.lengthSq() < 1e-6) dir.set(Math.sin(e.yaw), 0, Math.cos(e.yaw));
        dir.normalize();
        if (target) coop.knock(target.id, dir.x * force, dir.z * force);
        else game.player.knock(dir.x * force, dir.z * force);
      },
      healAllies(e, radius, amount) {
        let n = 0;
        const from = e.bodyCenter(new THREE.Vector3());
        for (const o of game.enemies) {
          if (o === e || o.dead || o.kind === 'boss' || o.kind === 'healer' || o.hp >= o.maxHp) continue;
          if (o.pos.distanceTo(e.pos) > radius) continue;
          o.hp = Math.min(o.maxHp, o.hp + o.maxHp * amount);
          const to = o.bodyCenter(new THREE.Vector3());
          game.beams.line(from, to, 0x3dff8b, 0.05, 0.35);
          coop.onBeam(from, to, '#3dff8b', 0.05, 0.35);
          game.particles.emit(to.x, to.y, to.z, 8, new THREE.Color(0x3dff8b), 2, 0.5, 0.12, -2);
          if (++n >= 2) break;
        }
        return n;
      },
      signalBeat: () => game.signal.beat,
      signalWave(x, z) {
        game.signal.waveFrom(x, z);
      },
      hack(e, dur) {
        game.finale.hack(e, dur);
      },
      announce(text, color) {
        game.hud.notify(text, color, 2.5);
      },
      onBossPhase(e, phase) {
        coop.onBossPhase(e.name, phase);
        game.finale.onPhase(e, phase);
        game.hud.banner(e.name.toUpperCase(), phase === 1 ? tr('Phase 2 — renforts en approche') : tr('Phase finale — surcharge critique'), 2.2);
        const line = e.bossDef?.phases[phase - 1];
        if (line) game.hud.transmit(tr('Transmission — {name}', { name: e.bossDef!.name }), line, game.zone.neon2, 8);
        game.trauma = Math.min(1, game.trauma + 0.6);
        audio.play('boss', 0.7);
      },
    };
  }

  // ---------- Joueur

















  updateLights(dt: number) {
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
      const cols = this.visuals!.lampColors;
      sorted.forEach((s, k) => {
        this.lampLights[k].position.copy(s.a);
        this.lampLights[k].color.copy(cols[anchors.indexOf(s.a)] ?? this.lampLights[k].color);
      });
      for (let k = sorted.length; k < this.lampLights.length; k++) this.lampLights[k].position.set(0, -50, 0);
    }
    const base = (this.zone.ceiling ? 55 : 70) * (this.ev.plan.modifier?.id === 'blackout' ? 0.12 : 1) * (this.zone.day?.lamps ?? 1);
    this.lampLights.forEach((l, k) => {
      let i = base;
      // scintillement d'ambiance
      if (this.zone.style === 'station' && k === 3) i *= Math.sin(this.time * 23) > 0.6 ? 0.2 : 1;
      if (this.zone.style === 'ruche') i *= 0.8 + Math.sin(this.time * 1.5 + k) * 0.2;
      // Puits : l'éclairage suit le pouls (et s'embrase au passage de l'onde)
      if (this.signal.active) i *= 0.45 + this.signal.beat * 0.4 + this.signal.wave * 0.6;
      // Berceau contaminé : néons qui grésillent ; alerte de la finale : rouge pulsé
      const b = this.berceau;
      if (b && b.stage >= 1 && k % 3 === 1) i *= Math.sin(this.time * (13 + k) + k * 2) > 0.8 - b.stage * 0.1 ? 0.12 : 1;
      if (b?.alarm) {
        l.color.set('#ff2a3a');
        i *= 0.55 + 0.45 * Math.sin(this.time * 6);
      }
      l.intensity += (i - l.intensity) * Math.min(1, dt * 4);
    });
  }

  consumeEnd(): EndReport | null {
    const r = this.pendingEnd;
    this.pendingEnd = null;
    return r;
  }

}

/** Procédure d'accueil du prologue : poste, intitulé, remarque de l'Intendance. */
export const WELCOME: [HubSpace, string, string][] = [
  ['vestiaire', 'Vestiaire : la tenue de l\'opérateur', 'Tenue enregistrée. Toute dégradation sera facturée à la lignée.'],
  ['hangar', 'Hangar d\'implants : compétences et artefacts', 'Les compétences suivent la lignée, d\'une copie à l\'autre. Les implants, non.'],
  ['tactique', 'Salle tactique : choisir la zone et partir', 'Capsule de largage armée. Destination validée par la Superviseure.'],
];

/** Point d'arrivée de la capsule au retour d'extraction (devant l'arche, face à la salle). */
const HUB_RETURN = { x: 88, z: 30.2, yaw: Math.PI / 2 };

/** Répliques d'accueil au Berceau (quelques variantes ; les retours de mort complets arrivent à l'étape 6). */
function hubLines(a: HubArrival, meta: MetaSave, r: EndReport | null, stage = 0): [string, string][] {
  const n = String(meta.runs + 348).padStart(4, '0'); // numérotation de la lignée : la première copie du joueur est la 0348
  const pick = (xs: [string, string][]) => xs[Math.floor(Math.random() * xs.length)];
  // la contamination ronge les transmissions de la Superviseure (messages altérés)
  // v3.0 : les filtres de grille du laboratoire rendent les transmissions intactes
  const clean = !!meta.story.flags['labo:filtres'];
  const v = (text: string): [string, string] => ['varn', !clean && Math.random() < 0.35 ? corrupt(text, stage) : text];
  const cost = (meta.runs + 1) * 1240;
  // Pell remarque ce qui change à bord, selon l'avancée de la contamination
  const ship: [string, string][] = stage >= 3
    ? [['pell', tr('J\'ai vu une copie dans la coursive, cette nuit. Une des tiennes. Elle n\'était pas imprimée.')], ['pell', tr('Les échos sont montés à bord. Si tu croises une ancienne toi, ne lui réponds pas.')]]
    : stage >= 2
      ? [['pell', tr('J\'ai condamné la cuve 1. Ce qui poussait dedans, c\'était pas une Réplique.')], ['pell', tr('Du givre dans les grilles. Sauf que le givre, ça respire pas.')]]
      : stage >= 1
        ? [['pell', tr('Les néons grésillent depuis ton dernier retour. Coïncidence, sûrement.')], ['pell', tr('La Superviseure a des parasites dans la voix. Ou alors c\'est moi.')]]
        : [];
  if (a === 'menu') {
    return [pick([
      ['pell', tr('Impression terminée. Même tête que la dernière fois, ça fait moins de paperasse.')],
      ['pell', tr('Allez, debout. La cuve, c\'est pas un dortoir.')],
      v(tr('Réplique {n} en service. Rejoignez la salle tactique.', { n })),
      ...ship,
    ])];
  }
  if (a === 'mort') {
    const by = r?.stats.killedBy;
    const floor = r?.floor ?? 1;
    const zone = r ? zoneById(r.zone).name : '';
    // état de la copie : petits défauts d'impression, plus nombreux à mesure que les copies s'enchaînent
    const copy: [string, string][] = [
      ['pell', tr('Petit défaut sur l\'oreille gauche. Rien qui t\'empêche de tirer.')],
      ['pell', tr('Les empreintes digitales ne correspondent plus au dossier. Je corrige le dossier.')],
      ['pell', tr('Copie n° {n}. La matrice commence à fatiguer. Toi, non. Tant mieux.', { n })],
      ['pell', tr('Tu as gardé une cicatrice de la précédente. Je sais pas comment. Je l\'ai pas imprimée. Normalement ça ne doit pas arriver. Ça arrive de plus en plus.')],
    ];
    const cause: [string, string][] = by
      ? [['pell', tr('{by}, hein ? La prochaine fois, tu lui rends la politesse.', { by })], ['pell', tr('D\'après les capteurs, c\'est {by}. Je l\'ai noté sur le mur des pertes, à côté des autres.', { by })]]
      : [['pell', tr('Doucement, les jambes sont encore tièdes.')]];
    const depth: [string, string][] = floor >= 15
      ? [['pell', tr('Étage {floor}. Personne n\'était descendu aussi bas avec ce châssis.', { floor })]]
      : floor <= 2
        ? [['pell', tr('Étage {floor}. On va dire que c\'était un échauffement.', { floor })]]
        : [['pell', tr('Étage {floor}, {zone}. T\'aurais dû prendre l\'escalier.', { floor, zone })]];
    // v3.0 : mort dans le Puits. L'Intendance « corrige une anomalie », Pell commente (indice)
    if (r?.zone === 'puits') {
      const pairs: [string, string][][] = [
        [['pell', tr('Bon retour. Tu as encore vu des choses que je n\'ai pas imprimées, hein ?')]],
        [v(tr('Perte enregistrée. Le quota de la zone n\'est pas atteint.')), ['pell', tr('Le quota. Tu l\'as entendue ? Elle compte. Moi aussi, je compte. Pas la même chose.')]],
        [v(tr('Pell, vos journaux de cuve affichent encore des écritures hors protocole.')), ['pell', tr('C\'est la machine, Superviseure. Elle radote. Comme moi.')]],
      ];
      const [first, ...reply] = pairs[Math.floor(Math.random() * pairs.length)];
      return [first, ...reply, ['intendance', tr('Matrice transférée. Anomalie mineure détectée. Anomalie corrigée.')], ['pell', tr('(chuchoté) Corrigée. Si on veut.')]];
    }
    return [pick([...copy, ...cause, ...depth, ...ship]), pick([
      v(tr('Réplique {n} opérationnelle. La précédente a coûté plus qu\'elle n\'a rapporté.', { n })),
      v(tr('Les données de la copie perdue ont été transférées. Reprenez où elle a échoué.')),
      v(tr('Perte enregistrée. Votre consigne reste inchangée.')),
      v(tr('Coût cumulé de votre lignée : {cost} crédits. Rentabilisez.', { cost: cost.toLocaleString(currentLang() === 'fr' ? 'fr-FR' : currentLang()) })),
      v(tr('{zone} : étage {floor}. Insuffisant.', { zone: zone || tr('Zone'), floor })),
      v(tr('Le siège ne demande pas si vous avez souffert. Il demande ce que vous avez rapporté.')),
    ])];
  }
  if (a === 'abandon') {
    return [pick([
      v(tr('Mission interrompue. Le coût est imputé à votre lignée.')),
      v(tr('Rappel exécuté. Réplique {n}, ne m\'obligez pas à recommencer.', { n })),
      v(tr('Un repli n\'est pas un échec. C\'est une dépense.')),
    ])];
  }
  return [pick([
    v(tr('Extraction validée. Les données partent au tri. Repos : non autorisé.')),
    ['pell', tr('Te voilà en un seul morceau. Ça, c\'est rare.')],
    ['pell', tr('Rentrée par la capsule, et toutes tes pièces d\'origine. Je vais l\'encadrer.')],
    ...ship,
  ])];
}
