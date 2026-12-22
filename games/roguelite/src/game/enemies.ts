import * as THREE from 'three';
import type { BossDef, BossPattern } from '../data/bosses';
import { buildEnemyModel, disposeEnemyModel, type EnemyModel } from './enemyModels';
import { CELL, Cell, cellAt, worldToCell, type EnemyKind, type Level } from '../world/levelgen';
import { collideCircle, lineOfSight } from '../world/physics';
import { audio } from '../core/audio';
import { SIGNAL_FX } from './signal';

const ELITE_GLOW = new THREE.Color(0xffd400);
const SIGNAL_GLOW = new THREE.Color('#ff7ab8');
const WHITE = new THREE.Color(1, 1, 1);
/** Intensité des néons ennemis hors attaque (1 = plein éclat, qui « bave » avec le bloom). */
const GLOW_IDLE = 0.4;
import type { ZoneDef } from '../data/zones';
import { tr } from '../core/i18n';

interface KindDef {
  hp: number;
  speed: number;
  dmg: number;
  range: number;
  cd: number;
  radius: number;
  bodyY: number;
  bodyR: number;
  headY: number;
  headR: number;
  headF: number;
  hover: number;
  prefer: number; // distance préférée
  cores: number;
}

const KINDS: Record<EnemyKind, KindDef> = {
  rusher: { hp: 40, speed: 5.4, dmg: 11, range: 1.9, cd: 0.9, radius: 0.45, bodyY: 0.6, bodyR: 0.6, headY: 0.7, headR: 0.24, headF: 0.6, hover: 0, prefer: 0, cores: 1 },
  gunner: { hp: 60, speed: 3.3, dmg: 7, range: 24, cd: 2.0, radius: 0.45, bodyY: 1.15, bodyR: 0.5, headY: 1.78, headR: 0.24, headF: 0, hover: 0, prefer: 11, cores: 2 },
  flyer: { hp: 34, speed: 4.2, dmg: 9, range: 20, cd: 2.1, radius: 0.5, bodyY: 0, bodyR: 0.6, headY: 0, headR: 0.22, headF: 0.35, hover: 2.6, prefer: 8, cores: 2 },
  heavy: { hp: 230, speed: 2.3, dmg: 6, range: 15, cd: 2.5, radius: 0.8, bodyY: 1.6, bodyR: 1.0, headY: 2.45, headR: 0.32, headF: 0.05, hover: 0, prefer: 7, cores: 5 },
  kamikaze: { hp: 30, speed: 7.6, dmg: 24, range: 2.6, cd: 1, radius: 0.42, bodyY: 0.65, bodyR: 0.55, headY: 0.75, headR: 0.26, headF: 0.35, hover: 0, prefer: 0, cores: 1 },
  sniper: { hp: 55, speed: 2.8, dmg: 26, range: 48, cd: 3.6, radius: 0.45, bodyY: 1.2, bodyR: 0.5, headY: 1.85, headR: 0.24, headF: 0, hover: 0, prefer: 22, cores: 3 },
  shielder: { hp: 130, speed: 2.7, dmg: 15, range: 2.3, cd: 1.2, radius: 0.6, bodyY: 1.15, bodyR: 0.6, headY: 1.8, headR: 0.25, headF: 0, hover: 0, prefer: 0, cores: 3 },
  summoner: { hp: 95, speed: 2.2, dmg: 6, range: 30, cd: 6, radius: 0.7, bodyY: 1.1, bodyR: 0.8, headY: 1.5, headR: 0.3, headF: 0.6, hover: 0, prefer: 17, cores: 4 },
  // chargeur : s'arrête, puis fonce en ligne droite
  charger: { hp: 150, speed: 3.2, dmg: 15, range: 2.2, cd: 3.4, radius: 0.7, bodyY: 1.1, bodyR: 0.75, headY: 1.75, headR: 0.28, headF: 0.25, hover: 0, prefer: 0, cores: 4 },
  // sauteur : bondit sur sa cible depuis plusieurs mètres
  leaper: { hp: 50, speed: 5, dmg: 14, range: 1.9, cd: 2.6, radius: 0.45, bodyY: 0.9, bodyR: 0.5, headY: 1.35, headR: 0.22, headF: 0.35, hover: 0, prefer: 0, cores: 2 },
  // mortier : bombarde la position du joueur (impacts annoncés au sol)
  mortar: { hp: 80, speed: 2.4, dmg: 13, range: 32, cd: 4.2, radius: 0.55, bodyY: 1.15, bodyR: 0.55, headY: 1.8, headR: 0.24, headF: 0, hover: 0, prefer: 18, cores: 3 },
  // soigneur : répare ses alliés à distance
  healer: { hp: 70, speed: 3.0, dmg: 5, range: 16, cd: 3.2, radius: 0.5, bodyY: 1.1, bodyR: 0.5, headY: 1.75, headR: 0.24, headF: 0, hover: 0, prefer: 14, cores: 3 },
  // essaim : petit, rapide, fragile, en groupe
  swarm: { hp: 14, speed: 6.4, dmg: 5, range: 1.4, cd: 0.7, radius: 0.3, bodyY: 0.3, bodyR: 0.38, headY: 0.35, headR: 0.16, headF: 0.3, hover: 0, prefer: 0, cores: 1 },
  // rôdeur : presque invisible tant qu'il est loin et intact
  cloaker: { hp: 65, speed: 4.8, dmg: 20, range: 2.0, cd: 1.3, radius: 0.45, bodyY: 1.15, bodyR: 0.5, headY: 1.78, headR: 0.24, headF: 0, hover: 0, prefer: 0, cores: 3 },
  // scissipare : se divise en essaim à sa mort
  splitter: { hp: 160, speed: 2.0, dmg: 9, range: 18, cd: 2.6, radius: 0.8, bodyY: 0.9, bodyR: 0.9, headY: 1.45, headR: 0.35, headF: 0.4, hover: 0, prefer: 9, cores: 4 },
  boss: { hp: 1800, speed: 2.4, dmg: 12, range: 40, cd: 2.2, radius: 1.6, bodyY: 3, bodyR: 2.0, headY: 3, headR: 0.75, headF: 1.0, hover: 0, prefer: 12, cores: 60 },
};

/** Ajustements de hitbox par zone, pour les modèles dont la silhouette diffère. */
const HITBOX_FIT: Record<string, Partial<KindDef>> = {
  'colonie:heavy': { bodyY: 1.1, bodyR: 1.0, headY: 1.5, headR: 0.4, headF: -0.25 },
  'colonie:charger': { bodyY: 0.8, bodyR: 0.75, headY: 1.2, headR: 0.32, headF: -0.3 },
  'station:mortar': { bodyY: 0.75, bodyR: 0.6, headY: 1.25, headR: 0.22, headF: 0.2 },
  'station:kamikaze': { bodyY: 0.55, bodyR: 0.6, headY: 0.95, headR: 0.18, headF: 0.35 },
  'ruche:shielder': { bodyY: 0.9, bodyR: 0.95, headY: 0.9, headR: 0.22, headF: 0.9 },
  'ruche:sniper': { bodyY: 0.9, bodyR: 0.4, headY: 1.6, headR: 0.3, headF: 0.25 },
  'station:splitter': { bodyY: 1.0, bodyR: 0.9, headY: 1.0, headR: 0.3, headF: 0 },
  'colonie:splitter': { bodyY: 1.25, bodyR: 0.8, headY: 2.0, headR: 0.32, headF: 0.1 },
  'station:healer': { bodyY: 1.0, bodyR: 0.45, headY: 1.7, headR: 0.22, headF: 0 },
  'cite:gunner': { headY: 2.0 },
  'cite:flyer': { headR: 0.3 },
  'cite:heavy': { bodyY: 1.7, headY: 2.7, headR: 0.38, headF: 0.1 },
  'cite:kamikaze': { bodyY: 0.75, headF: 0.45 },
  'cite:sniper': { headY: 2.3, headF: 0.2 },
  'cite:shielder': { headY: 1.75, headF: 0.1 },
  'cite:summoner': { bodyY: 1.2, headY: 1.7, headF: 0.3 },
  'cite:mortar': { headY: 2.0, headR: 0.3, headF: 0 },
  'cite:healer': { headY: 1.95 },
  'cite:splitter': { headY: 1.8, headF: 0.3 },
};

/** Zones de touche des boss dont la silhouette s'écarte du gabarit (point faible = tête). */
const BOSS_FIT: Record<string, Partial<KindDef>> = {
  breach: { headY: 3.6, headF: 0.9, radius: 2.0 },
  veilleuse: { bodyY: 2.8, bodyR: 1.1, headY: 5.1, headF: 0.4, headR: 0.6, radius: 1.5 },
  archiviste: { radius: 2.6 },
  macon: { headY: 4.2, headF: 1.0 },
  ecoute: { bodyY: 3.2, bodyR: 2.4, headY: 3.4, headF: 0.2, headR: 1.0, radius: 2.6 },
  loader: { headY: 3.41, headR: 0.42, headF: 1.3 },
  // hôtes redessinés (v3.2.3, hosts.ts) : tête = la tête de l'humain qu'on voit enfin
  surgeon: { bodyY: 2.5, bodyR: 1.3, headY: 3.33, headR: 0.4, headF: 0.05, radius: 1.8 },
  choir: { bodyY: 3.0, bodyR: 1.4, headY: 3.0, headR: 0.45, headF: 0.7, radius: 1.9 },
  governor: { bodyY: 2.6, bodyR: 1.8, headY: 5.9, headR: 0.45, headF: 0.2, radius: 2.0 },
  twins: { bodyY: 3.2, bodyR: 1.3, headY: 4.8, headR: 0.55, headF: 0.1, radius: 1.8 },
  matrone: { bodyY: 2.8, bodyR: 1.8, headY: 4.75, headR: 0.5, headF: 0.75, radius: 2.4 },
  firsthost: { bodyY: 2.0, bodyR: 1.6, headY: 3.75, headR: 0.4, headF: 0.15, radius: 2.2 },
  // Puits (v3.0)
  premiere: { bodyY: 2.44, bodyR: 0.93, headY: 4.07, headR: 0.5, headF: 0.12, radius: 1.16 },
  ilunga: { bodyY: 2.8, bodyR: 1.2, headY: 4.41, headR: 0.42, headF: 0.05, radius: 1.8 },
  chantre: { bodyY: 3.6, bodyR: 1.1, headY: 6.35, headR: 0.55, headF: 0.3, radius: 1.8 },
  auditeur: { bodyY: 3.2, bodyR: 2.4, headY: 3.9, headR: 0.75, headF: 0.9, radius: 2.6 },
  sand: { bodyY: 3.8, bodyR: 2.2, headY: 6.72, headR: 0.55, headF: 0.3, radius: 2.8 },
};

export type Affix = 'blinde' | 'rapide' | 'volatile' | 'regen' | 'miroir';

export const AFFIXES: Record<Affix, { name: string; color: number; desc: string }> = {
  blinde: { name: 'Blindé', color: 0x8d99ae, desc: '-40 % de dégâts reçus, sauf à la tête' },
  rapide: { name: 'Rapide', color: 0x7df9ff, desc: '+40 % de vitesse et de cadence' },
  volatile: { name: 'Volatile', color: 0xff5a1f, desc: 'Explose à sa mort : éloignez-vous' },
  regen: { name: 'Régénérant', color: 0x3dff8b, desc: 'Se soigne s\'il n\'est pas touché pendant 2 s' },
  miroir: { name: 'Miroir', color: 0xc77dff, desc: 'Bouclier d\'invulnérabilité périodique' },
};


/** R-0001, la Première : les quatre classes qu'elle rejoue tour à tour, et leurs schémas. */
export const ARSENAL: { name: string; color: string; patterns: BossPattern[] }[] = [
  { name: 'Sentinelle', color: '#7df9ff', patterns: ['burst', 'fan', 'burst', 'wall'] },
  { name: 'Spectre', color: '#ff2e88', patterns: ['snipe', 'dash', 'snipe', 'fan'] },
  { name: 'Ingénieur', color: '#ffae35', patterns: ['drones', 'homing', 'strike', 'homing'] },
  { name: 'Juggernaut', color: '#9dff3a', patterns: ['charge', 'quake', 'blades', 'charge'] },
];

/**
 * Le Dr Sand (finale du Puits) : schémas par phase. 1 — les câbles (fouets, empalements, saisies, et
 * des attaques d'hôtes lues dans la Dérive) ; 2 — le contre-piratage ; 3 — la part de l'Auditeur que Sand retenait tire sur ses liens.
 */
const SAND_PATTERNS: BossPattern[][] = [
  ['whip', 'impale', 'grab', 'roots', 'whip', 'burst', 'impale'],
  ['hack', 'impale', 'chorus', 'whip', 'grab', 'spiral', 'hack', 'impale'],
  ['thrash', 'impale', 'whip', 'grab', 'chorus', 'quake', 'impale'],
];

/** PV des boss : +400 % (×5) par rapport au gabarit d'origine. */
export const BOSS_HP_BONUS = 5;

/** Affinité de chaque schéma avec la distance (proche, moyenne, lointaine) ; `area` : pas besoin de ligne de vue. */
const PAT_FIT: Record<BossPattern, { near: number; mid: number; far: number; area?: boolean; summon?: boolean }> = {
  ring: { near: 2, mid: 1.4, far: 0.6 },
  burst: { near: 1, mid: 2, far: 1 },
  charge: { near: 0.6, mid: 1.4, far: 2.2 },
  homing: { near: 0.6, mid: 1.4, far: 2, area: true },
  fan: { near: 1.2, mid: 2, far: 1 },
  laser: { near: 1.4, mid: 1.6, far: 1 },
  drones: { near: 0.8, mid: 1, far: 1.4, area: true, summon: true },
  mortar: { near: 0.6, mid: 1.4, far: 2.2, area: true },
  blades: { near: 2.6, mid: 0.4, far: 0.1 },
  acid: { near: 1, mid: 1.6, far: 1.4, area: true },
  larvae: { near: 1, mid: 1, far: 1.2, area: true, summon: true },
  burrow: { near: 0.4, mid: 1.2, far: 2.2, area: true },
  nova: { near: 2.4, mid: 1.4, far: 0.4, area: true },
  rain: { near: 0.8, mid: 1.4, far: 2, area: true },
  clones: { near: 0.8, mid: 1.2, far: 1.2, area: true, summon: true },
  spiral: { near: 1.2, mid: 2, far: 1.2 },
  wall: { near: 0.8, mid: 2, far: 1.6 },
  roots: { near: 1, mid: 1.8, far: 1.6, area: true },
  chorus: { near: 1.4, mid: 1.4, far: 1.4, area: true },
  thrash: { near: 1.6, mid: 1.6, far: 1.2, area: true },
  whip: { near: 2.2, mid: 1.6, far: 0.4, area: true },
  impale: { near: 1.2, mid: 1.6, far: 1.6, area: true },
  grab: { near: 0.4, mid: 1.6, far: 2.2 },
  hack: { near: 1, mid: 1, far: 1, area: true },
  snipe: { near: 0.3, mid: 1.4, far: 2.6 },
  quake: { near: 2.2, mid: 1.6, far: 0.8, area: true },
  strike: { near: 1, mid: 1.6, far: 2, area: true },
  dash: { near: 0.8, mid: 1.6, far: 2.4 },
};

const BOSS_PATTERNS: Record<'station' | 'colonie' | 'ruche' | 'cite' | 'puits', BossPattern[]> = {
  station: ['ring', 'laser', 'burst', 'drones', 'homing', 'laser', 'fan'],
  colonie: ['charge', 'mortar', 'fan', 'blades', 'charge', 'mortar', 'burst'],
  ruche: ['acid', 'larvae', 'burrow', 'ring', 'acid', 'burst', 'burrow'],
  cite: ['rain', 'fan', 'ring', 'clones', 'laser', 'burst', 'rain'],
  puits: ['nova', 'homing', 'spiral', 'clones', 'ring', 'laser', 'quake'],
};

export interface EnemyCtx {
  level: Level;
  zone: ZoneDef;
  player: THREE.Vector3; // position des yeux
  playerFeet: number;
  flow: Int16Array | null;
  dt: number;
  time: number;
  shoot(from: THREE.Vector3, dir: THREE.Vector3, speed: number, dmg: number, color: THREE.ColorRepresentation, size?: number, homing?: number): void;
  melee(e: Enemy, dmg: number): void;
  summon(kind: EnemyKind, x: number, z: number): void;
  blast(x: number, z: number, radius: number, delay: number, dmg: number, color: THREE.ColorRepresentation, source: string, hurtsEnemies?: boolean): void;
  pool(x: number, z: number, radius: number, duration: number, dps: number, color: THREE.ColorRepresentation, source: string): void;
  /** Onde de choc au sol (boss) : se saute. */
  wave(x: number, z: number, maxR: number, speed: number, dmg: number, color: THREE.ColorRepresentation, source: string): void;
  vanish(e: Enemy): void;
  beam(a: THREE.Vector3, b: THREE.Vector3, color: THREE.ColorRepresentation, width: number, life: number): void;
  wallDist(x: number, y: number, z: number, dx: number, dz: number, max: number): number;
  slam(e: Enemy, radius: number, dmg: number): void;
  onBossPhase(e: Enemy, phase: number): void;
  /** Projette le joueur visé loin de l'ennemi (charge). */
  knock(e: Enemy, force: number): void;
  /** Puits : enveloppe de l'impulsion du signal (0–1), et onde dirigée depuis un point (le Chantre). */
  signalBeat?(): number;
  signalWave?(x: number, z: number): void;
  /** Finale : contre-piratage de Sand (brouillage, drones retournés), pendant `dur` s. */
  hack?(e: Enemy, dur: number): void;
  /** Message court à l'écran (changement de classe de R-0001…). */
  announce?(text: string, color: string): void;
  /** Soigne les alliés dans un rayon (soigneur), d'une fraction de leurs PV max ; renvoie le nombre d'alliés soignés. */
  healAllies(e: Enemy, radius: number, amount: number): number;
}

const tmpV = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();
let nextId = 1;

export class Enemy {
  static flashStrength = 0.55;
  marked = false;
  burnT = 0;
  burnDps = 0;
  burnAcc = 0;
  summoned = 0;
  hidden = false;
  shieldHp = 0;
  /** Puits : effets de l'onde du signal (s restantes) ; `signalBuff` : renfort appliqué. */
  signalT = 0;
  private signalBuff = false;
  /** Grenade de contre-signal : étourdi et soustrait à la prochaine onde (s). */
  counterT = 0;
  sweepT = 0;
  sweepA = 0;
  sweepDir = 1;
  sweepTick = 0;
  burrowT = 0;
  burrowTo: { x: number; z: number } | null = null;
  affix: Affix | null = null;
  mirrorT = 0;
  mirrorCd = 4;
  sinceHit = 99;
  private bubble: THREE.Mesh | null = null;
  id = nextId++;
  def: KindDef;
  model: EnemyModel;
  pos = new THREE.Vector3();
  vel = new THREE.Vector3();
  yaw = 0;
  hp: number;
  maxHp: number;
  dmg: number;
  speed: number;
  scale: number;
  active = false;
  dead = false;
  deadT = 0;
  attackT: number;
  windup = 0;
  /** Charge en cours (chargeur) ou saut (sauteur). */
  dashT = 0;
  jumpT = 0;
  dashDir = new THREE.Vector3();
  dashHit = false;
  jumpFrom = new THREE.Vector3();
  jumpTo = new THREE.Vector3();
  /** Distance au joueur visé (camouflage du rôdeur). */
  lastDist = 99;
  cloak = 1;
  burst = 0;
  burstT = 0;
  flashT = 0;
  spawnT = 0;
  twitch = 0;
  stagger = 0;
  strafe = 1;
  strafeT = 0;
  losT = 0;
  hasLos = false;
  animT = Math.random() * 10;
  name: string;
  /** Gardien de palier (renommé : le réseau transmet ce drapeau, pas le texte traduit). */
  guardian = false;
  // boss
  phase = 0;
  pattern = 0;
  patternT = 3;
  chargeT = 0;
  chargeDir = new THREE.Vector3();
  shotColor: THREE.Color;
  // IA de boss : télégraphie, flux de tirs, lecture du joueur
  private windT = 0;
  private windPat: BossPattern | null = null;
  private shotsLeft = 0;
  private dashes = 0;
  private chainDash = false;
  private streamT = 0;
  private streamKind: 'spiral' | 'wall' = 'spiral';
  private streamA = 0;
  private streamTick = 0;
  private streamN = 0;
  private recent: BossPattern[] = [];
  /** R-0001 : classe rejouée (0 Sentinelle, 1 Spectre, 2 Ingénieur, 3 Juggernaut) et minuterie. */
  private armK = 0;
  private armT = 9;
  /** Le Chantre : attente de l'impulsion suivante avant de frapper. */
  private beatWait = 0;
  /** Multiplicateur des dégâts reçus (finale : Sand protégé par les câbles de l'Auditeur). */
  dmgTaken = 1;
  /** Finale : câble de l'Auditeur (cible fixe ; la bête frappe autour de lui). */
  anchor = false;
  private anchorT = 2 + Math.random() * 3;
  private summonCd = 0;
  private noLosT = 0;
  private strafeFlip = 2;
  private recentDmg = 0;
  private evadeT = 0;
  private evadeCd = 0;
  private evadeDir = new THREE.Vector3();
  /** Vitesse estimée du joueur (anticipation des tirs). */
  private pVel = new THREE.Vector3();
  private pLast = new THREE.Vector3();
  private pSeen = false;
  /** Charognard : cadavre fouillé (null une fois dérangé). */
  feed: { x: number; z: number } | null = null;
  private feedT = 0;
  private rummage = 0;
  private feedK = 0;
  private lookYaw = 0;
  private lean = 0;

  constructor(
    public kind: EnemyKind,
    public elite: boolean,
    zone: ZoneDef,
    x: number,
    z: number,
    hpMult: number,
    dmgMult: number,
    public room: number,
    public bossDef?: BossDef,
  ) {
    this.def = KINDS[kind];
    // colons de la colonie (contaminé, piégé) : humanoïdes voûtés, pas des rampants au ras du sol
    if (zone.style === 'colonie' && (kind === 'rusher' || kind === 'kamikaze'))
      this.def = { ...this.def, bodyY: 1.2, bodyR: 0.52, headY: kind === 'rusher' ? 1.7 : 1.74, headR: 0.24, headF: kind === 'rusher' ? 0.34 : 0.19 };
    // zones de touche des modèles propres à une zone (engins, créatures basses…)
    const fit = HITBOX_FIT[`${zone.style}:${kind}`];
    if (fit) this.def = { ...this.def, ...fit };
    const bfit = bossDef ? BOSS_FIT[bossDef.model] : undefined;
    if (bfit) this.def = { ...this.def, ...bfit };
    this.scale = elite && kind !== 'boss' ? 1.2 : 1;
    this.maxHp = this.hp = this.def.hp * hpMult * (elite && kind !== 'boss' ? 2.6 : 1);
    this.dmg = this.def.dmg * dmgMult * (elite && kind !== 'boss' ? 1.3 : 1);
    this.speed = this.def.speed * (elite ? 1.08 : 1) * (0.92 + Math.random() * 0.16);
    if (bossDef) {
      this.maxHp = this.hp = this.maxHp * bossDef.hp * BOSS_HP_BONUS;
      this.speed *= bossDef.speed;
    }
    this.model = buildEnemyModel(kind, zone, elite, bossDef?.model);
    if (kind === 'shielder') this.shieldHp = this.maxHp * 0.9;
    if (kind === 'cloaker') {
      for (const mat of this.model.materials) mat.transparent = true;
      this.model.glowMat.transparent = true;
    }
    this.model.root.scale.setScalar(this.scale);
    this.pos.set(x, this.def.hover, z);
    this.model.root.position.copy(this.pos);
    this.yaw = Math.random() * Math.PI * 2;
    this.attackT = kind === 'boss' ? 9 : 0.5 + Math.random() * this.def.cd;
    this.name = kind === 'boss' ? bossDef?.name ?? zone.boss : zone.enemies[kind] ?? kind;
    if (elite && kind !== 'boss') this.name += tr(' (élite)');
    this.shotColor = new THREE.Color(kind === 'boss' ? bossDef?.color ?? zone.neon2 : zone.style === 'ruche' ? '#9dff3a' : zone.style === 'colonie' ? '#ff7b2e' : zone.style === 'cite' ? '#9fd4ff' : '#ff2e6a');
    if (bossDef?.id === 'premiere') this.shotColor.set(ARSENAL[0].color);
  }

  get radius() {
    return this.def.radius * this.scale;
  }

  bodyCenter(out: THREE.Vector3) {
    return out.set(this.pos.x, this.pos.y + this.def.bodyY * this.scale, this.pos.z);
  }

  headCenter(out: THREE.Vector3) {
    let f = this.def.headF * this.scale;
    let y = this.def.headY * this.scale;
    if (this.lean) {
      // charognard penché sur sa proie : la tête plonge vers l'avant
      const c = Math.cos(this.lean);
      const s = Math.sin(this.lean);
      [f, y] = [f * c + y * s, y * c - f * s];
    }
    return out.set(this.pos.x + Math.sin(this.yaw) * f, this.pos.y + y, this.pos.z + Math.cos(this.yaw) * f);
  }

  get bodyR() {
    return this.def.bodyR * this.scale;
  }

  get headR() {
    return this.def.headR * this.scale;
  }

  get cores() {
    return Math.round(this.def.cores * (this.elite ? 4 : 1));
  }

  alert() {
    this.active = true;
    if (this.feed) {
      this.feed = null;
      this.lean = 0;
      this.model.root.position.y = this.pos.y;
    }
  }

  /** Charognard de couloir : penché sur un cadavre, tourné vers lui. */
  setFeed(x: number, z: number) {
    this.feed = { x, z };
    this.yaw = Math.atan2(x - this.pos.x, z - this.pos.z);
    this.rummage = 1;
    this.feedT = Math.random() * 2;
  }

  update(ctx: EnemyCtx) {
    const dt = ctx.dt;
    const m = this.model;
    this.animT += dt;
    if (this.dead) {
      this.deadT += dt;
      // chute et dissolution
      m.root.rotation.z = Math.min(Math.PI / 2, this.deadT * 5) * (this.id % 2 ? 1 : -1);
      m.root.scale.setScalar(this.scale * Math.max(0.001, 1 - this.deadT * 3));
      m.root.position.y = this.pos.y - this.deadT * (this.def.hover > 0 ? 6 : 0.8);
      if (this.def.hover > 0) m.root.position.y = Math.max(0.2, m.root.position.y);
      return;
    }
    if (this.spawnT > 0) {
      this.spawnT = Math.max(0, this.spawnT - dt);
      const k = 1 - this.spawnT / 0.5;
      m.root.scale.setScalar(this.scale * (k < 1 ? 0.2 + 0.8 * (1 - Math.pow(1 - k, 3)) * 1.08 : 1));
    }
    if (this.twitch > 0) this.twitch = Math.max(0, this.twitch - dt);
    this.sinceHit += dt;
    if (this.affix === 'regen' && this.sinceHit > 2 && this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.04 * dt);
    if (this.affix === 'rapide') this.attackT -= dt * 0.4;
    if (this.affix === 'miroir' && this.active) {
      if (this.mirrorT > 0) this.mirrorT -= dt;
      else {
        this.mirrorCd -= dt;
        if (this.mirrorCd <= 0) {
          this.mirrorT = 1.8;
          this.mirrorCd = 5;
        }
      }
      if (this.bubble) {
        this.bubble.visible = this.mirrorT > 0;
        (this.bubble.material as THREE.MeshBasicMaterial).opacity = 0.2 + 0.1 * Math.sin(this.animT * 20);
      }
    }
    if (this.flashT > 0) {
      this.flashT -= dt;
      const on = this.flashT > 0;
      const f = on ? Enemy.flashStrength : 0;
      for (const mat of m.materials) {
        if (f === 0 && mat.userData.emi) mat.emissive.copy(mat.userData.emi as THREE.Color);
        else if (m.emissiveBase && f === 0) mat.emissive.copy(m.emissiveBase);
        else mat.emissive.setRGB(f, f, f);
      }
    }
    this.stagger = Math.max(0, this.stagger - dt);
    if (this.counterT > 0) this.counterT = Math.max(0, this.counterT - dt);
    if (this.signalT > 0) {
      this.signalT = Math.max(0, this.signalT - dt);
      if (this.signalT === 0) this.signalEnd();
    }

    if (this.anchor) {
      this.updateAnchor(ctx);
      return;
    }
    const toP = tmpV.set(ctx.player.x - this.pos.x, 0, ctx.player.z - this.pos.z);
    const dist = toP.length();
    this.lastDist = dist;
    // ligne de vue (cadencée)
    this.losT -= dt;
    if (this.losT <= 0) {
      this.losT = 0.2 + Math.random() * 0.1;
      const eyeY = this.pos.y + this.def.headY * this.scale;
      this.hasLos = dist < (this.kind === 'boss' ? 100 : 45) && lineOfSight(ctx.level, this.pos.x, eyeY, this.pos.z, ctx.player.x, ctx.player.y - 0.1, ctx.player.z);
      // le charognard, absorbé par sa proie, ne remarque le joueur que de plus près
      // et seulement devant lui ; on peut le surprendre par-derrière
      let sight = this.kind === 'boss' ? 52 : 20;
      if (this.feed) {
        let da = Math.atan2(toP.x, toP.z) - this.yaw;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        sight = Math.abs(da) > 1.9 ? 0 : this.rummage ? 8 : 14;
      }
      if (!this.active && this.hasLos && dist < sight) this.alert();
      else if (this.feed && dist < 4.5) this.alert(); // entendu de tout près
    }
    if (!this.active) {
      if (this.feed) this.feedAnim(dt);
      else this.idleAnim(dt);
      return;
    }

    if (this.kind === 'boss') {
      this.updateBoss(ctx, dist);
    } else {
      this.updateMove(ctx, dist);
      this.updateAttack(ctx, dist);
    }

    // orientation vers le joueur (ou la direction de marche)
    const targetYaw = this.hasLos || dist < 4 ? Math.atan2(toP.x, toP.z) : Math.atan2(this.vel.x, this.vel.z) || this.yaw;
    let dy = targetYaw - this.yaw;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    this.yaw += dy * Math.min(1, dt * (this.kind === 'boss' ? 2.5 : 8));
    this.animateModel(dt);
  }

  /** Coopération (invité) : l'hôte simule l'ennemi, on interpole et on anime. */
  remote = false;
  netPos = new THREE.Vector3();
  netYaw = 0;
  netCharge = 0;
  /** Joueur visé (coopération, côté hôte) : 0 = hôte. */
  netTarget = 0;

  netUpdate(dt: number) {
    const m = this.model;
    this.animT += dt;
    if (this.dead) {
      this.deadT += dt;
      m.root.rotation.z = Math.min(Math.PI / 2, this.deadT * 5) * (this.id % 2 ? 1 : -1);
      m.root.scale.setScalar(this.scale * Math.max(0.001, 1 - this.deadT * 3));
      m.root.position.y = this.pos.y - this.deadT * (this.def.hover > 0 ? 6 : 0.8);
      if (this.def.hover > 0) m.root.position.y = Math.max(0.2, m.root.position.y);
      return;
    }
    if (this.spawnT > 0) {
      this.spawnT = Math.max(0, this.spawnT - dt);
      const k = 1 - this.spawnT / 0.5;
      m.root.scale.setScalar(this.scale * (k < 1 ? 0.2 + 0.8 * (1 - Math.pow(1 - k, 3)) * 1.08 : 1));
    }
    if (this.twitch > 0) this.twitch = Math.max(0, this.twitch - dt);
    if (this.flashT > 0) {
      this.flashT -= dt;
      const f = this.flashT > 0 ? Enemy.flashStrength : 0;
      for (const mat of m.materials) {
        if (f === 0 && mat.userData.emi) mat.emissive.copy(mat.userData.emi as THREE.Color);
        else if (m.emissiveBase && f === 0) mat.emissive.copy(m.emissiveBase);
        else mat.emissive.setRGB(f, f, f);
      }
    }
    const k = Math.min(1, dt * 12);
    const ox = this.pos.x;
    const oz = this.pos.z;
    // grand écart (téléportation, premier état) : on saute directement
    if (this.pos.distanceToSquared(this.netPos) > 64) this.pos.copy(this.netPos);
    else this.pos.lerp(this.netPos, k);
    if (dt > 0) this.vel.set((this.pos.x - ox) / dt, 0, (this.pos.z - oz) / dt);
    let dy = this.netYaw - this.yaw;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    this.yaw += dy * k;
    // télégraphie transmise par l'hôte
    this.attackT = this.netCharge > 0 ? 0.45 * (1 - this.netCharge) : 9;
    this.hasLos = this.netCharge > 0 || this.hasLos;
    this.animateModel(dt);
  }

  private animateModel(dt: number) {
    const m = this.model;
    // couleurs par phase (Sand) : déduites des PV, donc justes aussi chez les invités de la coopération
    if (m.setPhase) {
      const ratio = this.hp / this.maxHp;
      this.lookPhase = Math.max(this.lookPhase, ratio < 0.33 ? 2 : ratio < 0.66 ? 1 : 0);
      m.setPhase(this.lookPhase, dt, this.flashT > 0);
    }
    // animation
    const speed = Math.hypot(this.vel.x, this.vel.z);
    // Puits : les Lus rejouent leurs gestes par à-coups (temps d'animation quantifié)
    const T = m.stutter ? Math.floor(this.animT * 8) / 8 : this.animT;
    const walk = T * (4 + speed * 2);
    m.drive?.(dt, speed, this.windup > 0 || (this.attackT < 0.6 && this.hasLos) ? 1 : 0.3);
    m.legs.forEach((l, k) => {
      if (this.kind === 'flyer') l.rotation.x = Math.PI + Math.sin(this.animT * 4 + k) * 0.3;
      else l.rotation.x = Math.sin(walk + (k % 2) * Math.PI) * Math.min(0.7, speed * 0.15);
    });
    for (const s of m.spinners) s.rotation.z += dt * (this.kind === 'boss' ? 1.5 : 4);
    const wind = this.windup > 0 ? 1 : 0;
    m.arms.forEach(a => {
      a.rotation.x = -wind * 0.8 + Math.sin(this.animT * 2) * 0.05;
    });
    // camouflage du rôdeur : visible de près, touché, ou en frappant
    if (this.kind === 'cloaker') {
      const want = this.remote ? 0.45 : this.lastDist < 6 || this.sinceHit < 1.5 || this.windup > 0 || this.signalT > 0 ? 1 : 0.1;
      this.cloak += (want - this.cloak) * Math.min(1, dt * 4);
      for (const mat of m.materials) mat.opacity = this.cloak;
      m.glowMat.opacity = this.cloak;
    }
    // télégraphie : l'œil s'illumine avant de tirer
    const charge = this.attackT < 0.45 && this.hasLos ? Math.min(1, Math.max(0, 1 - this.attackT / 0.45)) : 0;
    // néons tamisés au repos (sous le seuil du bloom) : seule la télégraphie brille
    m.glowMat.color.copy(this.elite && this.kind !== 'boss' ? ELITE_GLOW : this.shotColor)
      .multiplyScalar(GLOW_IDLE + (1 - GLOW_IDLE) * charge)
      .lerp(WHITE, charge * 0.6);
    // Puits : renforcé par l'onde, l'ennemi luit rose vif ; étourdi par le contre-signal, il s'éteint
    if (this.signalBuff) m.glowMat.color.lerp(SIGNAL_GLOW, 0.8);
    else if (this.counterT > 0) m.glowMat.color.multiplyScalar(0.2);

    const bob = this.def.hover > 0 ? Math.sin(this.animT * 2.2) * 0.25 : Math.abs(Math.sin(walk)) * 0.05 * Math.min(1, speed);
    m.root.position.set(this.pos.x, this.pos.y + bob, this.pos.z);
    m.root.rotation.y = m.stutter ? Math.round(this.yaw * 6) / 6 : this.yaw;
    // Lus : à-coups de « mauvaise copie » (décalage bref du corps)
    if (m.stutter) m.body.position.x = Math.sin(T * 37 + this.id) > 0.93 ? 0.12 * Math.sin(this.id + T) : 0;
    // sursaut à l'impact
    m.body.rotation.z = this.twitch > 0 ? Math.sin(this.twitch * 80) * this.twitch * 1.6 : 0;
    m.body.rotation.x = this.twitch * 1.2;
  }

  /** Charognard : fouille le cadavre par à-coups, se redresse et regarde autour entre deux. */
  private feedAnim(dt: number) {
    const m = this.model;
    const fd = this.feed!;
    this.feedT -= dt;
    if (this.feedT <= 0) {
      this.rummage = this.rummage ? 0 : 1;
      this.feedT = this.rummage ? 1.6 + Math.random() * 1.8 : 2.2 + Math.random() * 3.5;
      this.lookYaw = this.rummage ? 0 : (Math.random() - 0.5) * 2.2;
      if (this.rummage && this.lastDist < 26) audio.play('gnaw', 0.9, this.model.root.position);
    }
    this.feedK += (this.rummage - this.feedK) * Math.min(1, dt * 5);
    const k = this.feedK;
    const t = this.animT;
    // buste plongé vers le corps, bras qui fouillent ; redressé quand il guette
    this.lean = 0.22 + 0.5 * k;
    m.body.rotation.x = this.lean + Math.sin(t * 12) * 0.07 * k;
    m.body.rotation.z = Math.sin(t * 7.3) * 0.06 * k;
    m.arms.forEach((a, i) => {
      a.rotation.x = -0.5 - 0.6 * k + Math.sin(t * 14 + i * 2.1) * 0.5 * k;
    });
    for (const l of m.legs) l.rotation.x = 0;
    for (const s of m.spinners) s.rotation.z += dt;
    let dy = Math.atan2(fd.x - this.pos.x, fd.z - this.pos.z) + this.lookYaw * (1 - k) - this.yaw;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    this.yaw += dy * Math.min(1, dt * 3);
    m.root.position.set(this.pos.x, this.pos.y - 0.1 * k + Math.abs(Math.sin(t * 12)) * 0.03 * k, this.pos.z);
    m.root.rotation.y = this.yaw;
  }

  private idleAnim(dt: number) {
    const m = this.model;
    for (const s of m.spinners) s.rotation.z += dt;
    const bob = this.def.hover > 0 ? Math.sin(this.animT * 2.2) * 0.25 : 0;
    m.root.position.set(this.pos.x, this.pos.y + bob, this.pos.z);
    m.root.rotation.y = this.yaw;
  }

  private flowDir(ctx: EnemyCtx, out: THREE.Vector3): boolean {
    const flow = ctx.flow;
    if (!flow) return false;
    const { i, j } = worldToCell(this.pos.x, this.pos.z);
    const w = ctx.level.w;
    const here = flow[j * w + i];
    let best = here < 0 ? 9999 : here;
    let bi = -1;
    let bj = -1;
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = i + di;
        const nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= w || nj >= ctx.level.h) continue;
        const d = flow[nj * w + ni];
        if (d < 0) continue;
        if (di && dj && (cellAt(ctx.level, ni, j) !== Cell.Floor || cellAt(ctx.level, i, nj) !== Cell.Floor)) continue;
        if (d < best) {
          best = d;
          bi = ni;
          bj = nj;
        }
      }
    if (bi < 0) return false;
    out.set((bi + 0.5) * CELL - this.pos.x, 0, (bj + 0.5) * CELL - this.pos.z).normalize();
    return true;
  }

  private updateMove(ctx: EnemyCtx, dist: number) {
    const dt = ctx.dt;
    // charge : ligne droite à grande vitesse, arrêtée par les murs
    if (this.dashT > 0) {
      this.dashT -= dt;
      const p = { x: this.pos.x + this.dashDir.x * this.speed * 3.4 * dt, z: this.pos.z + this.dashDir.z * this.speed * 3.4 * dt };
      collideCircle(ctx.level, p, this.radius, 0);
      const moved = Math.hypot(p.x - this.pos.x, p.z - this.pos.z);
      this.vel.set((p.x - this.pos.x) / dt, 0, (p.z - this.pos.z) / dt);
      this.pos.x = p.x;
      this.pos.z = p.z;
      if (!this.dashHit && dist < this.radius + 1.1) {
        this.dashHit = true;
        // percuté : dégâts de charge divisés par deux (≈ 0,78 × base, contre 1,3 × 18 avant)
        // et projection en arrière
        ctx.melee(this, this.dmg * 0.78);
        ctx.knock(this, 15);
      }
      if (moved < this.speed * dt * 0.5) this.dashT = 0; // a percuté un mur : sonné
      if (this.dashT <= 0) this.stagger = 0.9;
      return;
    }
    // saut : arc parabolique vers la position visée
    if (this.jumpT > 0) {
      this.jumpT -= dt;
      const k = 1 - Math.max(0, this.jumpT) / 0.7;
      const x = this.jumpFrom.x + (this.jumpTo.x - this.jumpFrom.x) * k;
      const z = this.jumpFrom.z + (this.jumpTo.z - this.jumpFrom.z) * k;
      const p = { x, z };
      collideCircle(ctx.level, p, this.radius, 0);
      this.vel.set((p.x - this.pos.x) / dt, 0, (p.z - this.pos.z) / dt);
      this.pos.set(p.x, Math.sin(k * Math.PI) * 2.4, p.z);
      if (this.jumpT <= 0) {
        this.pos.y = 0;
        this.stagger = 0.35;
        if (dist < 2.2) ctx.melee(this, this.dmg);
      }
      return;
    }
    const desired = tmpV2.set(0, 0, 0);
    const toP = new THREE.Vector3(ctx.player.x - this.pos.x, 0, ctx.player.z - this.pos.z).normalize();
    const prefer = this.def.prefer;
    if (this.hasLos && (dist < 7 || this.kind === 'flyer' || prefer > 0)) {
      if (prefer > 0 && dist < prefer * 0.7) desired.copy(toP).multiplyScalar(-0.7);
      else if (prefer > 0 && dist < prefer * 1.3) desired.set(0, 0, 0);
      else desired.copy(toP);
      // déplacement latéral pour les tireurs
      if (prefer > 0) {
        this.strafeT -= dt;
        if (this.strafeT <= 0) {
          this.strafeT = 1 + Math.random() * 2;
          this.strafe = Math.random() < 0.5 ? -1 : 1;
        }
        desired.x += -toP.z * this.strafe * 0.6;
        desired.z += toP.x * this.strafe * 0.6;
      }
    } else if (!this.flowDir(ctx, desired)) {
      if (this.hasLos) desired.copy(toP);
    }
    if ((this.kind === 'rusher' || this.kind === 'shielder' || this.kind === 'swarm' || this.kind === 'cloaker' || this.kind === 'leaper' || this.kind === 'charger') && dist < this.def.range * 0.8) desired.set(0, 0, 0);
    if ((this.kind === 'charger' || this.kind === 'leaper') && this.windup > 0) desired.set(0, 0, 0);
    if (this.kind === 'kamikaze' && this.windup > 0) desired.set(0, 0, 0);
    const spd = this.speed * (this.stagger > 0 ? 0.25 : 1) * (this.windup > 0 ? 0.2 : 1);
    if (desired.lengthSq() > 1) desired.normalize();
    const accel = 10;
    this.vel.x += (desired.x * spd - this.vel.x) * Math.min(1, accel * dt);
    this.vel.z += (desired.z * spd - this.vel.z) * Math.min(1, accel * dt);
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    const p = { x: this.pos.x, z: this.pos.z };
    collideCircle(ctx.level, p, this.radius, this.def.hover > 0 ? this.def.hover : 0);
    this.pos.x = p.x;
    this.pos.z = p.z;
    if (this.def.hover > 0) {
      const targetY = Math.min(ctx.zone.ceiling ? ctx.zone.wallHeight - 0.8 : 4, Math.max(1.6, ctx.player.y + 1));
      this.pos.y += (targetY - this.pos.y) * Math.min(1, dt * 1.5);
    }
  }

  private updateAttack(ctx: EnemyCtx, dist: number) {
    const dt = ctx.dt;
    this.attackT -= dt;
    if (this.burst > 0) {
      this.burstT -= dt;
      if (this.burstT <= 0) {
        this.burst--;
        this.burstT = 0.13;
        this.fireAt(ctx, 0.05, 20);
      }
      return;
    }
    if (this.kind === 'kamikaze') {
      // s'arrête, clignote puis explose (le cercle au sol l'annonce)
      if (this.windup > 0) {
        this.windup -= dt;
        if (this.windup <= 0) ctx.vanish(this);
        return;
      }
      if (dist < this.def.range) {
        this.windup = 0.75;
        ctx.blast(this.pos.x, this.pos.z, 3.6, 0.75, this.dmg, this.shotColor, this.name, true);
      }
      return;
    }
    if (this.kind === 'shielder') {
      if (this.windup > 0) {
        this.windup -= dt;
        if (this.windup <= 0 && dist < this.def.range + 0.6) ctx.melee(this, this.dmg);
        return;
      }
      if (dist < this.def.range && this.attackT <= 0) {
        this.windup = 0.4;
        this.attackT = this.def.cd;
      }
      return;
    }
    if (this.kind === 'summoner') {
      if (this.attackT <= 0 && this.hasLos && dist < this.def.range && this.summoned < 6) {
        this.attackT = this.def.cd * (0.8 + Math.random() * 0.4);
        for (let k = 0; k < 2; k++) {
          const a = Math.random() * Math.PI * 2;
          ctx.summon('rusher', this.pos.x + Math.cos(a) * 1.6, this.pos.z + Math.sin(a) * 1.6);
          this.summoned++;
        }
      }
      return;
    }
    if (this.kind === 'charger') {
      if (this.windup > 0) {
        this.windup -= dt;
        if (this.windup <= 0) {
          this.dashT = 0.9;
          this.dashHit = false;
          this.dashDir.set(ctx.player.x - this.pos.x, 0, ctx.player.z - this.pos.z).normalize();
        }
        return;
      }
      if (this.dashT > 0) return;
      if (this.hasLos && this.attackT <= 0 && dist > 3 && dist < 15) {
        this.windup = 0.75;
        this.attackT = this.def.cd;
      } else if (dist < this.def.range && this.attackT <= 0) {
        this.attackT = this.def.cd * 0.5;
        ctx.melee(this, this.dmg * 0.6);
      }
      return;
    }
    if (this.kind === 'leaper') {
      if (this.windup > 0) {
        this.windup -= dt;
        if (this.windup <= 0) {
          this.jumpT = 0.7;
          this.jumpFrom.copy(this.pos);
          this.jumpTo.set(ctx.player.x, 0, ctx.player.z);
        }
        return;
      }
      if (this.jumpT > 0) return;
      if (this.hasLos && this.attackT <= 0 && dist > 2.5 && dist < 10) {
        this.windup = 0.4;
        this.attackT = this.def.cd;
      } else if (dist < this.def.range && this.attackT <= 0) {
        this.attackT = this.def.cd * 0.4;
        ctx.melee(this, this.dmg * 0.7);
      }
      return;
    }
    if (this.kind === 'healer') {
      if (this.attackT <= 0) {
        this.attackT = this.def.cd;
        const n = ctx.healAllies(this, this.def.range, 0.15);
        // personne à soigner : petit tir de harcèlement
        if (!n && this.hasLos && dist < 20) this.fireAt(ctx, 0.04, 12, 0.4);
      }
      return;
    }
    if (this.kind === 'swarm' || this.kind === 'cloaker') {
      if (this.windup > 0) {
        this.windup -= dt;
        if (this.windup <= 0 && dist < this.def.range + 0.6) ctx.melee(this, this.dmg);
        return;
      }
      if (dist < this.def.range && this.attackT <= 0) {
        this.windup = this.kind === 'swarm' ? 0.15 : 0.3;
        this.attackT = this.def.cd;
      }
      return;
    }
    if (this.kind === 'rusher') {
      if (this.windup > 0) {
        this.windup -= dt;
        if (this.windup <= 0 && dist < this.def.range + 0.6) ctx.melee(this, this.dmg);
        return;
      }
      if (dist < this.def.range && this.attackT <= 0) {
        this.windup = 0.28;
        this.attackT = this.def.cd;
      }
      return;
    }
    // pas de tir sans visée préalable : la ligne de vue réarme le télégraphe
    if (!this.hasLos) this.attackT = Math.max(this.attackT, this.aimWindow);
    if (!this.hasLos || dist > this.def.range || this.attackT > 0) return;
    this.attackT = this.def.cd * (0.8 + Math.random() * 0.4);
    if (this.kind === 'gunner') {
      if (ctx.zone.style === 'ruche') this.fireAt(ctx, 0.03, 15, 0.7);
      else {
        this.burst = 3;
        this.burstT = 0;
      }
    } else if (this.kind === 'flyer') {
      this.fireAt(ctx, 0.02, 11, 0.8, 0.8);
    } else if (this.kind === 'heavy') {
      for (let k = -2; k <= 2; k++) this.fireAt(ctx, 0.02, 17, 0.55, 0, k * 0.11);
    } else if (this.kind === 'sniper') {
      // tir unique très rapide, précédé d'une longue visée (voir Threats)
      this.fireAt(ctx, 0.004, 70, 0.4);
    } else if (this.kind === 'mortar') {
      // salve de deux obus autour du joueur, impacts annoncés au sol
      for (let k = 0; k < 2; k++) {
        const a = Math.random() * Math.PI * 2;
        const r = k === 0 ? 0 : 1.5 + Math.random() * 2;
        ctx.blast(ctx.player.x + Math.cos(a) * r, ctx.player.z + Math.sin(a) * r, 2.4, 1.5 + k * 0.3, this.dmg, this.shotColor, this.name);
      }
    } else if (this.kind === 'splitter') {
      this.fireAt(ctx, 0.05, 9, 0.9, 0.3);
    }
  }

  /** Balayage laser d'IRIS : avertissement puis rayon tournant. */
  private updateSweep(ctx: EnemyCtx) {
    const dt = ctx.dt;
    const total = 3.4 + this.phase * 0.6;
    const warm = total - this.sweepT < 0.9;
    this.sweepT -= dt;
    if (!warm) this.sweepA += this.sweepDir * dt * (0.9 + this.phase * 0.2);
    const from = new THREE.Vector3(this.pos.x, 1.0, this.pos.z);
    const dx = Math.sin(this.sweepA);
    const dz = Math.cos(this.sweepA);
    const len = ctx.wallDist(from.x, 1.0, from.z, dx, dz, 80);
    const to = new THREE.Vector3(from.x + dx * len, 1.0, from.z + dz * len);
    ctx.beam(from, to, warm ? 0xff8899 : this.shotColor, warm ? 0.02 : 0.14, 0.05);
    if (warm) return;
    // dégâts si le joueur coupe le rayon (sauter au-dessus l'évite)
    const px = ctx.player.x - from.x;
    const pz = ctx.player.z - from.z;
    const along = px * dx + pz * dz;
    const perp = Math.abs(px * dz - pz * dx);
    const feet = ctx.playerFeet;
    this.sweepTick -= dt;
    if (along > 0 && along < len && perp < 0.7 && feet < 0.6 && this.sweepTick <= 0) {
      this.sweepTick = 0.25;
      ctx.melee(this, this.dmg * 0.7);
    }
  }

  /** Durée de visée annoncée par le laser (secondes avant le tir). */
  get aimWindow() {
    return this.kind === 'sniper' ? 1.4 : 0.6;
  }

  private fireAt(ctx: EnemyCtx, spread: number, speed: number, size = 0.45, homing = 0, yawOff = 0, dmgMult = 1, lead = 0) {
    const from = tmpV.copy(this.model.muzzle.position).multiplyScalar(1);
    this.model.muzzle.getWorldPosition(from);
    // vise le torse du joueur ; `lead` : part de l'anticipation de sa trajectoire (boss)
    const target = new THREE.Vector3(ctx.player.x, ctx.player.y - 0.4, ctx.player.z);
    if (lead > 0) {
      const t = Math.min(1.2, target.distanceTo(from) / speed) * lead;
      target.x += this.pVel.x * t;
      target.z += this.pVel.z * t;
    }
    const dir = target.sub(from).normalize();
    if (yawOff) dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), yawOff);
    dir.x += (Math.random() - 0.5) * spread * 2;
    dir.y += (Math.random() - 0.5) * spread * 2;
    dir.z += (Math.random() - 0.5) * spread * 2;
    ctx.shoot(from.clone(), dir.normalize(), speed, this.dmg * dmgMult, this.shotColor, size, homing);
  }

  // --- Boss : IA en 3 phases. Le schéma suivant est choisi selon la distance, la ligne de vue et
  // les schémas récents ; les attaques lourdes sont télégraphiées ; dès la phase 2, enchaînements.
  private lookPhase = 0;
  private updateBoss(ctx: EnemyCtx, dist: number) {
    const dt = ctx.dt;
    const ratio = this.hp / this.maxHp;
    const newPhase = ratio < 0.33 ? 2 : ratio < 0.66 ? 1 : 0;
    if (newPhase > this.phase) {
      this.phase = newPhase;
      ctx.onBossPhase(this, newPhase);
      // invoque des sbires
      const n = 2 + newPhase;
      const minion = this.bossDef?.minions[newPhase - 1] ?? (newPhase === 2 ? 'gunner' : 'rusher');
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        ctx.summon(minion, this.pos.x + Math.cos(a) * 4, this.pos.z + Math.sin(a) * 4);
      }
      // changement de phase : onde de choc (à sauter) et reprise de l'initiative
      ctx.wave(this.pos.x, this.pos.z, 36, 12, this.dmg * 1.1, this.shotColor, this.name);
      this.windT = 0;
      this.windPat = null;
      this.streamT = 0;
      this.dashes = 0;
      this.patternT = 1.1;
    }
    // lecture du joueur : vitesse lissée, pour anticiper tirs et charges
    if (this.pSeen && dt > 0) {
      const vx = (ctx.player.x - this.pLast.x) / dt;
      const vz = (ctx.player.z - this.pLast.z) / dt;
      if (vx * vx + vz * vz < 900) this.pVel.lerp(tmpV2.set(vx, 0, vz), Math.min(1, dt * 4));
    }
    this.pLast.copy(ctx.player);
    this.pSeen = true;
    this.noLosT = this.hasLos ? 0 : this.noLosT + dt;
    this.summonCd -= dt;
    this.evadeCd -= dt;
    this.recentDmg *= Math.exp(-dt * 1.2);

    const toP = new THREE.Vector3(ctx.player.x - this.pos.x, 0, ctx.player.z - this.pos.z);
    const dirP = toP.clone().normalize();
    const style = ctx.zone.style;
    const mobile = this.speed > 1;

    // déplacement
    if (this.chargeT > 0) {
      this.chargeT -= dt;
      this.vel.copy(this.chargeDir).multiplyScalar(16 + this.phase * 2);
      if (this.chargeT <= 0) this.endCharge(ctx);
    } else if (this.evadeT > 0) {
      this.evadeT -= dt;
      this.vel.copy(this.evadeDir).multiplyScalar(13);
    } else if (this.windT > 0 && (this.windPat === 'charge' || this.windPat === 'dash')) {
      // se campe avant de charger (télégraphie)
      this.vel.multiplyScalar(Math.max(0, 1 - dt * 8));
    } else {
      // esquive latérale quand il encaisse beaucoup d'un coup
      if (mobile && this.recentDmg > this.maxHp * 0.025 && this.evadeCd <= 0 && this.streamT <= 0 && this.sweepT <= 0) {
        this.evadeDir.set(-dirP.z, 0, dirP.x).multiplyScalar(Math.random() < 0.5 ? 1 : -1);
        if (ctx.wallDist(this.pos.x, 1, this.pos.z, this.evadeDir.x, this.evadeDir.z, 6) < 5) this.evadeDir.negate();
        this.evadeT = 0.32;
        this.evadeCd = 3.5 - this.phase * 0.7;
        this.recentDmg = 0;
      }
      // tourne autour du joueur en changeant de sens, sans se coincer contre un mur
      this.strafeFlip -= dt;
      if (this.strafeFlip <= 0) {
        this.strafe = -this.strafe;
        this.strafeFlip = 1.4 + Math.random() * 2.2;
      }
      const side = new THREE.Vector3(-dirP.z * this.strafe, 0, dirP.x * this.strafe);
      if (ctx.wallDist(this.pos.x, 1, this.pos.z, side.x, side.z, 5) < 3.5) {
        this.strafe = -this.strafe;
        side.negate();
      }
      const want = new THREE.Vector3();
      if (this.noLosT > 1.2) {
        // le joueur se cache : contourne les piliers par le champ de flux
        if (!this.flowDir(ctx, want)) want.copy(dirP);
      } else {
        const pref = this.phase === 2 ? 11 : 15;
        const band = 5;
        if (dist > pref + band) want.copy(dirP).addScaledVector(side, 0.35);
        else if (dist < pref - band) want.copy(dirP).multiplyScalar(-0.8).addScaledVector(side, 0.5);
        else want.copy(side).multiplyScalar(0.85).addScaledVector(dirP, ((dist - pref) / band) * 0.3);
      }
      if (want.lengthSq() > 1e-6) want.normalize();
      this.vel.lerp(want.multiplyScalar(this.speed * (1 + this.phase * 0.25)), Math.min(1, dt * 2.5));
    }
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    const p = { x: this.pos.x, z: this.pos.z };
    collideCircle(ctx.level, p, this.radius, style === 'station' ? 2 : 0);
    if (this.chargeT > 0 && (Math.abs(p.x - this.pos.x) > 0.01 || Math.abs(p.z - this.pos.z) > 0.01)) {
      this.chargeT = 0;
      this.endCharge(ctx);
    }
    this.pos.x = p.x;
    this.pos.z = p.z;

    // attaques
    this.patternT -= dt;
    if (this.burst > 0) {
      this.burstT -= dt;
      if (this.burstT <= 0) {
        this.burst--;
        this.burstT = 0.12;
        this.fireAt(ctx, 0.05, 24, 0.6, 0, 0, 0.45, 0.5 + this.phase * 0.2);
      }
    }
    // balayage laser en cours (IRIS)
    if (this.sweepT > 0) {
      this.updateSweep(ctx);
      return;
    }
    // enfouissement (Matrone)
    if (this.burrowT > 0) {
      this.burrowT -= dt;
      this.model.root.visible = this.burrowT > 1.3 || this.burrowT < 0.3;
      this.hidden = this.burrowT <= 1.3 && this.burrowT >= 0.3;
      if (this.burrowT < 0.3 && this.burrowTo) {
        this.pos.x = this.burrowTo.x;
        this.pos.z = this.burrowTo.z;
        this.burrowTo = null;
      }
      if (this.burrowT <= 0) this.hidden = false;
      return;
    }
    if (this.streamT > 0) {
      this.updateStream(ctx);
      return;
    }
    if (this.windT > 0) {
      this.windT -= dt;
      this.attackT = Math.max(0, this.windT); // halo de charge (et côté invités)
      if (this.windPat === 'grab') {
        // un câble se tend vers le joueur (télégraphie de la saisie)
        const from = new THREE.Vector3();
        this.model.muzzle.getWorldPosition(from);
        ctx.beam(from, new THREE.Vector3(ctx.player.x, ctx.player.y - 0.6, ctx.player.z), this.shotColor, this.windT < 0.25 ? 0.12 : 0.04, 0.05);
      }
      if (this.windPat === 'snipe') {
        // ligne de visée vers la position anticipée
        const from = new THREE.Vector3();
        this.model.muzzle.getWorldPosition(from);
        const aim = new THREE.Vector3(ctx.player.x + this.pVel.x * 0.4, ctx.player.y - 0.4, ctx.player.z + this.pVel.z * 0.4).sub(from);
        const len = Math.min(aim.length(), ctx.wallDist(from.x, from.y, from.z, aim.x / aim.length(), aim.z / aim.length(), 90));
        ctx.beam(from, from.clone().addScaledVector(aim.normalize(), len), 0xff3355, this.windT < 0.25 ? 0.05 : 0.018, 0.05);
      }
      if (this.windT <= 0) {
        this.attackT = 9;
        this.release(ctx, dist);
      }
      return;
    }
    // R-0001 : elle change de classe (et d'arme) toutes les 9 s, plus vite en fin de combat
    if (this.bossDef?.id === 'premiere') {
      this.armT -= dt;
      if (this.armT <= 0) {
        this.armK = (this.armK + 1) % 4;
        this.armT = 9 - this.phase * 2;
        this.model.variant?.(this.armK);
        this.shotColor.set(ARSENAL[this.armK].color);
        ctx.announce?.(tr('R-0001 rejoue : {name}', { name: ARSENAL[this.armK].name }), ARSENAL[this.armK].color);
      }
    }
    if (this.patternT > 0 || this.chargeT > 0) return;
    // le Chantre frappe sur le temps : il attend l'impulsion du signal (0,7 s au plus)
    if (this.bossDef?.id === 'chantre' && ctx.signalBeat) {
      this.beatWait += dt;
      if (ctx.signalBeat() < 0.85 && this.beatWait < 0.7) return;
      this.beatWait = 0;
    }
    const speedUp = 1 - this.phase * 0.18;
    const seq = this.bossDef?.id === 'premiere' ? ARSENAL[this.armK].patterns
      : this.bossDef?.id === 'sand' ? SAND_PATTERNS[this.phase]
        : this.bossDef?.patterns ?? BOSS_PATTERNS[style];
    let pat = this.choosePattern(seq, dist);
    if (pat === 'burst' && this.bossDef?.model === 'matrone' && this.phase > 0) pat = 'charge';
    this.recent.unshift(pat);
    this.recent.length = Math.min(this.recent.length, 2);
    if (PAT_FIT[pat].summon) this.summonCd = 10;
    this.cast(ctx, pat, dirP, dist, speedUp);
    // enchaînements : dès la phase 2, le schéma suivant arrive presque aussitôt
    if (this.phase > 0 && pat !== 'laser' && pat !== 'burrow' && Math.random() < (this.phase === 1 ? 0.3 : 0.55)) this.patternT *= 0.45;
  }

  /** Tirage pondéré : portée adaptée, préférences du boss (répétitions de sa liste), pas de redite. */
  private choosePattern(seq: BossPattern[], dist: number): BossPattern {
    const uniq = [...new Set(seq)];
    const band = dist < 10 ? 'near' : dist < 24 ? 'mid' : 'far';
    const weights = uniq.map(p => {
      const f = PAT_FIT[p];
      let k = f[band] * seq.filter(x => x === p).length;
      if (this.noLosT > 0.6 && !f.area && p !== 'charge' && p !== 'dash') k *= 0.15;
      if (f.summon && this.summonCd > 0) k *= 0.05;
      const r = this.recent.indexOf(p);
      if (r === 0) k *= 0.08;
      else if (r === 1) k *= 0.35;
      return k;
    });
    let x = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < uniq.length; i++) {
      x -= weights[i];
      if (x <= 0) return uniq[i];
    }
    return uniq[0];
  }

  /** Fin d'une charge : impact, puis ruée suivante s'il en reste. */
  private endCharge(ctx: EnemyCtx) {
    // une ruée frappe moins fort qu'une charge isolée, mais s'enchaîne
    if (this.windPat === 'dash' || this.dashes > 0 || this.chainDash) ctx.slam(this, 4, this.dmg * 1.1);
    else ctx.slam(this, 5, this.dmg * 1.6);
    this.chainDash = this.dashes > 0;
    if (this.dashes > 0) {
      this.dashes--;
      this.windT = 0.28;
      this.windPat = 'dash';
    }
  }

  /** Déclenchement après la télégraphie (charge, ruée, tir précis). */
  private release(ctx: EnemyCtx, dist: number) {
    const pat = this.windPat;
    if (pat === 'grab') {
      // la saisie : le câble tire le joueur vers Sand, puis un coup au point d'arrivée
      this.windPat = null;
      if (this.hasLos) {
        ctx.knock(this, -Math.min(22, 6 + dist * 0.6));
        ctx.blast(this.pos.x + (ctx.player.x - this.pos.x) * 0.45, this.pos.z + (ctx.player.z - this.pos.z) * 0.45, 3, 0.55, this.dmg * 1.2, this.shotColor, this.name);
      }
      return;
    }
    if (pat === 'charge' || pat === 'dash') {
      // vise là où sera le joueur
      const lead = pat === 'dash' ? 0.45 : 0.3;
      this.chargeDir.set(ctx.player.x + this.pVel.x * lead - this.pos.x, 0, ctx.player.z + this.pVel.z * lead - this.pos.z).normalize();
      this.chargeT = Math.min(1.3, dist / (16 + this.phase * 2) + 0.3);
      this.windPat = null;
    } else if (pat === 'snipe') {
      this.fireAt(ctx, 0, 46, 0.55, 0, 0, 1.7, 1);
      this.shotsLeft--;
      if (this.shotsLeft > 0) this.windT = 0.4;
      else this.windPat = null;
    }
  }

  /** Flux de tirs sur la durée : spirale ou murs à trouée. */
  private updateStream(ctx: EnemyCtx) {
    const dt = ctx.dt;
    this.streamT -= dt;
    this.streamTick -= dt;
    if (this.streamTick > 0) return;
    if (this.streamKind === 'spiral') {
      this.streamTick = 0.11 - this.phase * 0.01;
      const from = new THREE.Vector3();
      this.model.muzzle.getWorldPosition(from);
      from.y = Math.min(1.6, Math.max(1.1, from.y));
      const arms = 2 + this.phase;
      this.streamA += 0.27 * this.strafe;
      for (let k = 0; k < arms; k++) {
        const a = this.streamA + (k * Math.PI * 2) / arms;
        ctx.shoot(from.clone(), new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), 10 + this.phase * 1.5, this.dmg * 0.55, this.shotColor, 0.55);
      }
    } else {
      if (this.streamN <= 0) return;
      this.streamTick = 0.6 - this.phase * 0.06;
      this.streamN--;
      // mur de projectiles perpendiculaire au joueur, avec une trouée qui se déplace d'un mur à l'autre
      const fwd = new THREE.Vector3(ctx.player.x - this.pos.x, 0, ctx.player.z - this.pos.z).normalize();
      const side = new THREE.Vector3(-fwd.z, 0, fwd.x);
      const gap = Math.sin(this.streamA + this.streamN * 1.9) * 7;
      for (let o = -13; o <= 13; o += 1.3) {
        if (Math.abs(o - gap) < 1.7) continue;
        const from = new THREE.Vector3(this.pos.x + side.x * o, 1.0, this.pos.z + side.z * o);
        ctx.shoot(from, fwd.clone(), 9 + this.phase, this.dmg * 0.6, this.shotColor, 0.6);
      }
    }
  }

  private cast(ctx: EnemyCtx, pat: BossPattern, dirP: THREE.Vector3, dist: number, speedUp: number) {
    const from = new THREE.Vector3();
    this.model.muzzle.getWorldPosition(from);
    const UPV = new THREE.Vector3(0, 1, 0);
    switch (pat) {
      case 'ring': {
        const n = 16 + this.phase * 6;
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2 + ctx.time;
          ctx.shoot(from.clone().setY(1.4), new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 10 + this.phase * 2, this.dmg * 0.8, this.shotColor, 0.7);
        }
        // deuxième anneau décalé en phase 3
        if (this.phase === 2)
          for (let k = 0; k < n; k++) {
            const a = ((k + 0.5) / n) * Math.PI * 2 + ctx.time;
            ctx.shoot(from.clone().setY(1.4), new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 7, this.dmg * 0.8, this.shotColor, 0.7);
          }
        this.patternT = 2.4 * speedUp;
        break;
      }
      case 'burst':
        this.burst = 6 + this.phase * 3;
        this.burstT = 0;
        this.patternT = 2.6 * speedUp;
        break;
      case 'charge':
        this.windT = 0.6 - this.phase * 0.1;
        this.windPat = 'charge';
        this.dashes = 0;
        this.chainDash = false;
        this.patternT = 2.2 * speedUp;
        break;
      case 'dash':
        // ruées successives, chacune réajustée sur le joueur
        this.windT = 0.5;
        this.windPat = 'dash';
        this.dashes = 1 + this.phase;
        this.chainDash = true;
        this.patternT = (3 + this.dashes * 0.6) * speedUp;
        break;
      case 'snipe':
        this.windT = this.phase === 2 ? 0.7 : 0.9;
        this.windPat = 'snipe';
        this.shotsLeft = 1 + this.phase;
        this.patternT = (1.6 + this.shotsLeft * 0.45) * speedUp + 0.9;
        break;
      case 'spiral':
        this.streamKind = 'spiral';
        this.streamT = 2.4 + this.phase * 0.4;
        this.streamA = Math.random() * Math.PI * 2;
        this.streamTick = 0;
        this.patternT = this.streamT + 1.0 * speedUp;
        break;
      case 'wall':
        this.streamKind = 'wall';
        this.streamN = 3 + this.phase;
        this.streamT = this.streamN * 0.6 + 0.1;
        this.streamA = Math.random() * 6.28;
        this.streamTick = 0;
        this.patternT = this.streamT + 1.2 * speedUp;
        break;
      case 'quake': {
        // ondes de choc concentriques à sauter, plus un coup au corps à corps
        ctx.slam(this, 4, this.dmg * 0.8);
        const speeds = this.phase === 2 ? [13, 9.5, 6.5] : this.phase === 1 ? [12, 7.5] : [10];
        for (const v of speeds) ctx.wave(this.pos.x, this.pos.z, 34, v, this.dmg * 1.1, this.shotColor, this.name);
        this.patternT = 2.6 * speedUp;
        break;
      }
      case 'strike': {
        // frappe orbitale : grille d'impacts autour du joueur, une ou deux cases épargnées
        const cx = ctx.player.x + this.pVel.x * 0.5;
        const cz = ctx.player.z + this.pVel.z * 0.5;
        const S = 4.2;
        const R = 13;
        const cells: [number, number][] = [];
        for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (Math.hypot(i, j) * S <= R) cells.push([i, j]);
        const safe = new Set<string>();
        const far = cells.filter(([i, j]) => Math.hypot(i, j) >= 1 && Math.hypot(i, j) <= 2.3);
        for (let k = 0; k < (this.phase === 0 ? 2 : 1) && far.length; k++) {
          const c = far.splice(Math.floor(Math.random() * far.length), 1)[0];
          safe.add(c.join(','));
        }
        for (const [i, j] of cells) {
          if (safe.has(`${i},${j}`)) continue;
          ctx.blast(cx + i * S, cz + j * S, 2.3, 1.35 + Math.hypot(i, j) * 0.04, this.dmg * 1.2, this.shotColor, this.name);
        }
        this.patternT = 3 * speedUp;
        break;
      }
      case 'homing':
        for (let k = 0; k < 3 + this.phase; k++) {
          const a = (k - 1) * 0.5;
          ctx.shoot(from.clone(), dirP.clone().applyAxisAngle(UPV, a).setY(0.3), 7, this.dmg, this.shotColor, 1.0, 1.4);
        }
        this.patternT = 3 * speedUp;
        break;
      case 'fan': {
        // éventail centré sur la position anticipée ; deux salves en phase 3
        const lead = new THREE.Vector3(ctx.player.x + this.pVel.x * (dist / 16) * 0.7 - this.pos.x, 0, ctx.player.z + this.pVel.z * (dist / 16) * 0.7 - this.pos.z).normalize();
        const n = 4 + this.phase;
        for (let k = -n; k <= n; k++) {
          const d = lead.clone().applyAxisAngle(UPV, k * 0.11);
          d.y = (ctx.player.y - 0.5 - from.y) / Math.max(1, dist);
          ctx.shoot(from.clone(), d, 16, this.dmg * 0.8, this.shotColor, 0.6);
        }
        if (this.phase === 2) {
          this.burst = 4;
          this.burstT = 0.3;
        }
        this.patternT = 2.2 * speedUp;
        break;
      }
      case 'laser':
        // balayage : 0,9 s d'avertissement puis rayon tournant à hauteur de hanche (on peut sauter par-dessus)
        this.sweepT = 3.4 + this.phase * 0.6;
        this.sweepA = Math.atan2(dirP.x, dirP.z) - 1.3;
        this.sweepDir = Math.random() < 0.5 ? 1 : -1;
        if (this.sweepDir < 0) this.sweepA += 2.6;
        this.sweepTick = 0;
        this.patternT = 1.2;
        break;
      case 'drones':
        for (let k = 0; k < 2 + this.phase; k++) ctx.summon('flyer', this.pos.x + Math.cos(k * 2) * 3, this.pos.z + Math.sin(k * 2) * 3);
        this.patternT = 2.5 * speedUp;
        break;
      case 'mortar': {
        // pilonnage : cercles d'impact autour de la position anticipée du joueur
        const n = 5 + this.phase * 2;
        for (let k = 0; k < n; k++) {
          const r = k === 0 ? 0 : 2 + Math.random() * 5;
          const a = Math.random() * Math.PI * 2;
          const t = 1.1 + k * 0.12;
          ctx.blast(ctx.player.x + this.pVel.x * t * 0.6 + Math.cos(a) * r, ctx.player.z + this.pVel.z * t * 0.6 + Math.sin(a) * r, 2.4, t, this.dmg, this.shotColor, this.name);
        }
        this.patternT = 2.8 * speedUp;
        break;
      }
      case 'blades':
        // lames tournoyantes : grande zone autour de la machine, puis une onde en phase 2+
        ctx.blast(this.pos.x, this.pos.z, 6.5, 0.9, this.dmg * 1.4, this.shotColor, this.name);
        if (this.phase > 0) ctx.wave(this.pos.x, this.pos.z, 24, 9, this.dmg, this.shotColor, this.name);
        this.patternT = 2 * speedUp;
        break;
      case 'acid':
        for (let k = 0; k < 3 + this.phase; k++) {
          const a = Math.random() * Math.PI * 2;
          const r = k === 0 ? 0.5 : 2.5 + Math.random() * 4;
          ctx.pool(ctx.player.x + Math.cos(a) * r, ctx.player.z + Math.sin(a) * r, 2.2, 6, this.dmg * 0.9, this.shotColor, this.name);
        }
        this.patternT = 2.6 * speedUp;
        break;
      case 'larvae':
        for (let k = 0; k < 3 + this.phase; k++) ctx.summon('rusher', this.pos.x + Math.cos(k * 1.7) * 3, this.pos.z + Math.sin(k * 1.7) * 3);
        this.patternT = 2.4 * speedUp;
        break;
      case 'nova': {
        // ondes concentriques : anneaux d'impacts qui se referment autour du boss
        const rings = this.phase >= 1 ? [4, 7.5, 11] : [4.5, 9];
        rings.forEach((r, ri) => {
          const n = Math.round(r * 1.7);
          const off = ri * 0.5;
          for (let k = 0; k < n; k++) {
            const a = (k / n) * Math.PI * 2 + off;
            ctx.blast(this.pos.x + Math.cos(a) * r, this.pos.z + Math.sin(a) * r, 1.6, 0.9 + ri * 0.55, this.dmg * 0.9, this.shotColor, this.name);
          }
        });
        this.patternT = 2.8 * speedUp;
        break;
      }
      case 'rain': {
        // pluie de frappes : la moitié autour du joueur, le reste dans l'arène
        const n = 10 + this.phase * 4;
        for (let k = 0; k < n; k++) {
          const a = Math.random() * Math.PI * 2;
          const near = k % 2 === 0;
          const r = near ? (k === 0 ? 0 : 2 + Math.random() * 6) : Math.random() * 16;
          const ox = near ? ctx.player.x : this.pos.x;
          const oz = near ? ctx.player.z : this.pos.z;
          ctx.blast(ox + Math.cos(a) * r, oz + Math.sin(a) * r, 2.1, 1.1 + Math.random() * 0.9, this.dmg, this.shotColor, this.name);
        }
        this.patternT = 2.8 * speedUp;
        break;
      }
      case 'clones': {
        const kind = this.bossDef?.minions[0] ?? 'gunner';
        for (let k = 0; k < 2 + this.phase; k++) ctx.summon(kind, this.pos.x + Math.cos(k * 2.3) * 3.5, this.pos.z + Math.sin(k * 2.3) * 3.5);
        this.patternT = 2.6 * speedUp;
        break;
      }
      case 'roots': {
        // Mara : des racines jaillissent en ligne de l'hôte vers le joueur (une ligne de plus par phase)
        const lines = 1 + this.phase;
        const base = Math.atan2(ctx.player.x + this.pVel.x * 0.4 - this.pos.x, ctx.player.z + this.pVel.z * 0.4 - this.pos.z);
        for (let l = 0; l < lines; l++) {
          const a = base + (l - (lines - 1) / 2) * 0.32;
          for (let d = 2.5; d < 30; d += 1.9) {
            const x = this.pos.x + Math.sin(a) * d;
            const z = this.pos.z + Math.cos(a) * d;
            if (ctx.wallDist(this.pos.x, 1, this.pos.z, Math.sin(a), Math.cos(a), d + 0.5) < d) break;
            ctx.blast(x, z, 1.5, 0.55 + d * 0.04, this.dmg, this.shotColor, this.name);
          }
        }
        this.patternT = 2.4 * speedUp;
        break;
      }
      case 'chorus': {
        // le Chantre « dirige » le signal : une onde part de lui (boucliers coupés, Lus renforcés),
        // accompagnée d'un anneau de projectiles sur le temps
        ctx.signalWave?.(this.pos.x, this.pos.z);
        const n = 24 + this.phase * 8;
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2;
          ctx.shoot(from.clone().setY(1.3), new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 8 + this.phase, this.dmg * 0.55, this.shotColor, 0.6);
        }
        this.patternT = 3.6 * speedUp;
        break;
      }
      case 'thrash': {
        // l'Auditeur se débat : impacts au hasard tout autour de lui, Lus compris ; puis un silence
        const n = 14 + this.phase * 6;
        for (let k = 0; k < n; k++) {
          const a = Math.random() * Math.PI * 2;
          const r = 6.5 + Math.random() * 17;
          ctx.blast(this.pos.x + Math.cos(a) * r, this.pos.z + Math.sin(a) * r, 2.2, 0.9 + Math.random() * 1.4, this.dmg * 1.1, this.shotColor, this.name, true);
        }
        // une frappe sur le joueur à chaque salve, pour qu'on ne puisse pas rester immobile
        ctx.blast(ctx.player.x, ctx.player.z, 2.4, 1.3, this.dmg * 1.1, this.shotColor, this.name, true);
        this.patternT = (4.6 - this.phase * 0.6) * speedUp;
        break;
      }
      case 'whip': {
        // fouet de câbles : un arc d'impacts devant Sand, du plus proche au plus loin
        const base = Math.atan2(ctx.player.x - this.pos.x, ctx.player.z - this.pos.z);
        const span = 1.0 + this.phase * 0.35;
        for (let r = 4; r <= 15; r += 2.2)
          for (let a = -span; a <= span; a += 0.22 * (8 / r)) {
            ctx.blast(this.pos.x + Math.sin(base + a) * r, this.pos.z + Math.cos(base + a) * r, 1.5, 0.6 + r * 0.035, this.dmg, this.shotColor, this.name);
          }
        this.patternT = 2.4 * speedUp;
        break;
      }
      case 'impale': {
        // empalements : des câbles jaillissent sous le joueur, trois fois de suite, en le suivant
        for (let k = 0; k < 3 + this.phase; k++) {
          const t = 0.8 + k * 0.45;
          ctx.blast(ctx.player.x + this.pVel.x * t * 0.7, ctx.player.z + this.pVel.z * t * 0.7, 1.9, t, this.dmg * 1.25, this.shotColor, this.name);
        }
        this.patternT = 2.6 * speedUp;
        break;
      }
      case 'grab':
        this.windT = 0.9 - this.phase * 0.12;
        this.windPat = 'grab';
        this.patternT = 2.4 * speedUp;
        break;
      case 'hack':
        ctx.hack?.(this, 5 + this.phase);
        this.patternT = 2.2 * speedUp;
        break;
      case 'burrow':
        this.burrowT = 2.0;
        {
          // ressort là où le joueur va, sans traverser un mur
          const len = Math.hypot(this.pVel.x, this.pVel.z) * 0.8;
          const d = len > 0.1 ? Math.max(0, Math.min(len, ctx.wallDist(ctx.player.x, 1, ctx.player.z, (this.pVel.x * 0.8) / len, (this.pVel.z * 0.8) / len, len + 2) - 1.5)) : 0;
          const k = len > 0.1 ? d / len : 0;
          this.burrowTo = { x: ctx.player.x + this.pVel.x * 0.8 * k, z: ctx.player.z + this.pVel.z * 0.8 * k };
        }
        ctx.blast(this.burrowTo.x, this.burrowTo.z, 3.6, 1.6, this.dmg * 1.6, this.shotColor, this.name);
        this.patternT = 2.6 * speedUp;
        break;
    }
  }

  /** Donne une variante d'élite (affixe) : stats, nom et halo coloré. */
  setAffix(a: Affix) {
    this.affix = a;
    const def = AFFIXES[a];
    this.name = this.name.replace(tr(' (élite)'), '') + tr(' (élite · {affix})', { affix: def.name });
    if (a === 'rapide') this.speed *= 1.4;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.04, 4, 24), new THREE.MeshBasicMaterial({ color: def.color }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.15;
    this.model.root.add(ring);
    this.model.spinners.push(ring);
    if (a === 'miroir') {
      this.bubble = new THREE.Mesh(new THREE.SphereGeometry(this.bodyR * 1.6 / this.scale, 16, 12), new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }));
      this.bubble.position.y = this.def.bodyY + this.def.hover * 0;
      this.bubble.visible = false;
      this.model.root.add(this.bubble);
    }
  }

  /**
   * Puits : l'onde du signal traverse l'ennemi. Bouclier et camouflage tombent, et il s'emballe
   * (+25 % de dégâts, +20 % de vitesse) quelques secondes. Un Lu étourdi par une grenade de
   * contre-signal n'est pas renforcé.
   */
  signalHit() {
    this.signalT = SIGNAL_FX;
    const sh = this.model.body.getObjectByName('shield');
    if (sh) sh.visible = false;
    if (this.counterT > 0 || this.signalBuff || this.kind === 'boss') return;
    this.signalBuff = true;
    this.dmg *= 1.25;
    this.speed *= 1.2;
  }

  private signalEnd() {
    const sh = this.model.body.getObjectByName('shield');
    if (sh && this.shieldHp > 0) sh.visible = true;
    if (!this.signalBuff) return;
    this.signalBuff = false;
    this.dmg /= 1.25;
    this.speed /= 1.2;
  }

  /** Câble de l'Auditeur : immobile, il se tord ; la bête frappe au hasard autour de lui. */
  private updateAnchor(ctx: EnemyCtx) {
    const dt = ctx.dt;
    const m = this.model;
    for (const l of m.legs) l.rotation.x = Math.sin(this.animT * 2 + this.id) * 0.15;
    m.body.rotation.z = Math.sin(this.animT * 1.3 + this.id) * 0.06 + (this.twitch > 0 ? Math.sin(this.twitch * 80) * this.twitch : 0);
    if (this.twitch > 0) this.twitch = Math.max(0, this.twitch - dt);
    m.root.position.set(this.pos.x, this.pos.y, this.pos.z);
    m.glowMat.color.copy(this.shotColor).multiplyScalar(0.6 + 0.4 * Math.sin(this.animT * 5));
    this.anchorT -= dt;
    if (this.anchorT <= 0) {
      this.anchorT = 5 + Math.random() * 3;
      for (let k = 0; k < 6; k++) {
        const a = Math.random() * Math.PI * 2;
        const r = 3 + Math.random() * 9;
        ctx.blast(this.pos.x + Math.cos(a) * r, this.pos.z + Math.sin(a) * r, 2.0, 1.0 + Math.random() * 0.8, this.dmg, this.shotColor, this.name, true);
      }
    }
  }

  /** Le bouclier absorbe un tir ; il se brise quand sa résistance tombe à zéro. */
  hitShield(dmg: number): boolean {
    this.shieldHp -= dmg;
    this.flashT = 0.04;
    if (this.shieldHp <= 0) {
      const sh = this.model.body.getObjectByName('shield');
      if (sh) sh.visible = false;
      this.stagger = 0.8;
      return true;
    }
    return false;
  }

  /** Le bouclier frontal (porteur de bouclier) bloque-t-il un tir venant de ce point ? */
  blocks(from: THREE.Vector3): boolean {
    if (this.kind !== 'shielder' || this.dead) return false;
    const a = Math.atan2(from.x - this.pos.x, from.z - this.pos.z);
    let d = a - this.yaw;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return Math.abs(d) < 1.0 && this.shieldHp > 0 && this.signalT <= 0;
  }

  takeHit(amount: number, knock?: THREE.Vector3) {
    amount *= this.dmgTaken;
    this.sinceHit = 0;
    if (this.kind === 'boss') this.recentDmg += amount;
    this.hp -= amount;
    this.flashT = 0.07;
    this.twitch = 0.12;
    this.active = true;
    if (knock && this.kind !== 'boss' && this.kind !== 'heavy') {
      this.vel.addScaledVector(knock, 1.5);
      this.stagger = Math.max(this.stagger, 0.12);
    }
    if (this.hp <= 0 && !this.dead) {
      this.dead = true;
      this.hp = 0;
      for (const mat of this.model.materials) mat.emissive.setRGB(0.3, 0.3, 0.3);
      return true;
    }
    return false;
  }

  dispose(scene: THREE.Scene) {
    scene.remove(this.model.root);
    disposeEnemyModel(this.model);
  }
}
