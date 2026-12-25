// Combat automatique : Gaspard joue sa chaîne de combo en boucle, les ennemis
// suivent leur rôle, vagues de stage (10, caïd à la 10e), échec → repli d'un stage
// et mode farm. Rien n'est piloté par le joueur pendant le combat : il construit.

import type { Scene } from '@babylonjs/core/scene';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Hero, type HeroAction } from '../render/hero';
import { cutOf, moveAnim } from './moveAnim';
import { SabreFx, type SabreTarget } from '../render/sabre-fx';
import { SABRE_DASH } from '../render/moveAnims-sabre';
import { SABRE_SFX, type SabreMove } from './moves-sabre';
import { LeleFx } from '../render/lele-fx';
import { LELE_DASH } from '../render/moveAnims-lele';
import { LELE_SFX, isLele, type LeleCue } from './moves-lele';
import { tuned } from './mastery';
import { EnemyView } from '../render/enemy';
import { Pieces } from '../render/pieces';
import { Shape, vertexColorMaterial } from '../render/lowpoly';
import type { Stage } from '../render/stage';
import { FLOOR_Z_MAX, FLOOR_Z_MIN } from '../render/stage';
import type { EnemyDef } from '../content/types';
import type { Fx } from '../ui/fx';
import type { Audio } from '../core/audio';
import { DEFAULT_CHAIN, MOVES, SYNERGIES, ULT_GAP, synergyFor, varietyMul, type AttackMove, type MoveDef } from './moves';
import { Afflictions, INK, LINKS, SHELL, TIDE, TideClock, type Met } from './mecaniques';
import { CARAPACES, ENCREURS, FICELEURS } from '../content/izakaya';
import { Tide } from '../render/tide';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder';
import { HP_UNIT, REGIONS, REGION_LENGTH, ROLE_DMG, WAVES_PER_STAGE, enemyDmgMul, enemyFor, enemyHpMul, familyOf, waveRoles, type Family, type Phase2 } from './waves';
import { levelOf, placeOf } from './versions';
import { LINES, pick, type Tone } from './lines';
import { armorReduction } from './gear';
import { T, activeTalents, ranksOf, type TalentId } from './talents';
import { TalentRuntime, type Cond, type Stat, type WorldAct } from './talent-effects';
import { withTalentStats } from './talent-stats';
import { fmt } from './economy';
import { RULE_COOLDOWN, check, type Rule, type RuleContext } from './rules';
import { Duo, type DuoSetup, type DuoWorld } from './duo';
import { FxLisible } from '../render/degats';
import { Team, type Ally, type AllyWorld } from './team';
import type { ReactionId, SauceId } from './sauces';
import type { Abilities } from './abilities';
import { Cambuse, type CambuseEnemy, type CambuseHost } from './mecaniques-cambuse';
import type { BlagueCle } from './blagues-cambuse';

export { fmt };

export interface HeroStats {
  maxHp: number;
  atk: number;
  /** Vitesse des coups. */
  rate: number;
  crit: number;
  critMul: number;
  /** Récupération : PV rendus par seconde. Tous les soins du jeu en dérivent. */
  regen: number;
  /** Part des PV max rendue par seconde : seul l'équipement en donne. */
  regenPct?: number;
  /** Part des dégâts reçus encaissée (équipement). */
  reduc?: number;
  /** Équipement : armure (dépend du stage) et affinités de la lame. */
  armor?: number;
  heavy?: number;
  quick?: number;
  vsBig?: number;
}

export const BASE_STATS: HeroStats = { maxHp: 120, atk: 10, rate: 1, crit: 0.08, critMul: 2, regen: 1, regenPct: 0, reduc: 0 };

/** `air` : à la corde, hors d'atteinte (la Cambuse). */
type Burrow = 'none' | 'down' | 'under' | 'up' | 'air';

export interface Enemy {
  /** La Cambuse : butin, mutinerie, abordage, canon (game/mecaniques-cambuse.ts). */
  cb?: CambuseEnemy;
  id: number;
  view: EnemyView;
  def: EnemyDef;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  dmg: number;
  cd: number;
  /** Élan de repli propre à l'ennemi (sortie de terre, fin de charge). Les coups de Gaspard ne repoussent pas. */
  kb: number;
  phase: number;
  /** Comportement spécial en cours (caïd), son temps de recharge, ses modificateurs. */
  special: Phase2 | null;
  specialCd: number;
  spdMul: number;
  dash: number;
  burrow: Burrow;
  burrowT: number;
  sink: number;
  stun: number;
  /** Talents : garde brisée (s restantes) et entailles. */
  broken?: number;
  cuts?: number;
  /** Héros en plus (Noé) : frappe moins fort, prochain coup manqué, plus de soins. */
  weak?: { k: number; until: number };
  blindUntil?: number;
  noHealUntil?: number;
  /** Brûlure en cours (chalumeau) : durée restante, dégâts par seconde, prochain affichage. */
  burn?: { t: number; dps: number; tick: number };
  /** Région 2 : crans de carapace restants (posés à la création, voir `breakShell`). */
  shell?: number;
  /** « Mille entailles » : dégâts reçus en plus, jusqu'à l'instant `until` (temps de combat). */
  nicked?: { bonus: number; until: number };
  /** Carapace : crans au départ, usure au contact ; fragilité après la rupture. */
  shellMax?: number;
  wear?: number;
  vuln?: number;
  vulnMul?: number;
  /** Distance restant à parcourir, emporté par la marée. */
  carry?: number;
  /** Il s'est retourné contre un allié (`AllyWorld.claim`). */
  prey?: { ally: Ally; share: number; slap?: number; turned?: boolean };
}

interface Shot {
  mesh: Mesh;
  pos: Vector3;
  vel: Vector3;
  life: number;
  dmg: number;
  /** L'allié visé (sinon Gaspard), et le coup est-il lourd et annoncé. */
  ally?: Ally | null;
  heavy?: boolean;
  foe?: number;
  /** Projectile qui aveugle (encre) ou qui attache (nouilles). */
  kind?: 'ink' | 'link';
}

export interface CombatEvents {
  onWave?: (stage: number, wave: number, family: Family, boss: EnemyDef | null) => void;
  onStageClear?: (stage: number) => void;
  onFailure?: (stage: number, back: number) => void;
  onKill?: (def: EnemyDef, stage: number) => void;
  onAutoAdvance?: (on: boolean) => void;
  /** Un impact d'un coup a touché : expérience de maîtrise (`xp` : 1 par coup entier). */
  onImpact?: (move: AttackMove, xp: number) => void;
  /** Iris : un tir a touché (maîtrise), une réaction s'est produite (carnet). */
  onSauceHit?: (sauce: SauceId) => void;
  onReaction?: (reaction: ReactionId) => void;
  /** La Cambuse : un moment à blague ; un mutin s'est rendu (butin doublé). */
  onBlague?: (cle: BlagueCle) => void;
  onButinDouble?: (def: EnemyDef, stage: number) => void;
  /** Pourboire d'un talent : les pièces de `mobs` sbires. */
  onTalentLoot?: (mobs: number) => void;
}

/** Au repos (aucun ennemi), la récupération est multipliée. */
export const REST_MUL = 10;

/** PV rendus par seconde : Récupération, plus la part en % venue de l'équipement. */
export const healPerSecond = (st: HeroStats): number => st.regen + st.maxHp * (st.regenPct ?? 0);

/** Noix de coco des canonniers. */
const NOIX = (s: Shape) => {
  s.ball(0.34, { color: '#5a3a1c', top: '#8a5e30', shade: 0.35 });
  for (const z of [-0.06, 0.06]) s.ball(0.07, { color: '#2a1a0c', pos: [-0.15, 0.03, z], shade: 0 });
  s.ball(0.06, { color: '#2a1a0c', pos: [-0.15, -0.07, 0], shade: 0 });
};

/** Attitudes et ton choisis au Vestiaire. */
export interface CombatStyle {
  /** Jouée après un caïd (null : aucune). */
  victory: HeroAction | null;
  /** Jouée avant un caïd. */
  taunt: HeroAction;
  /** Temps mort entre deux vagues (en plus du haussement d'épaules). */
  idle: HeroAction;
  tone: Tone;
}

/** Durée d'affichage d'une pose de victoire, qui reste sinon figée (s). */
const VICTORY_HOLD = 2.4;

const HERO_Z = -0.4;
/** Seuils de PV des phases d'un caïd, selon qu'il en a une, deux ou trois. */
const PHASE_MARKS = [[0.5], [0.6, 0.3], [0.7, 0.45, 0.2]];
const MELEE_TOKENS = 3;
/** Une vague qui traîne (soutien qui soigne plus vite qu'on ne tape) compte comme un échec. */
const WAVE_LIMIT = 90;
const BOSS_LIMIT = 150;

export class Combat {
  heroX = 0;
  heroZ = HERO_Z;
  stage = 1;
  /** Stage qui suit un caïd vaincu (le jeu y branche `nextStage` de game/versions.ts). */
  nextStage: (done: number) => number = (done) => done + 1;
  wave = 1;
  autoAdvance = true;
  /** Tours de farm restants avant la revanche automatique (0 : farm choisi par le joueur, ou avance). */
  private retryIn = 0;
  /** Échecs d'affilée depuis le dernier caïd battu : on farme un peu plus longtemps à chaque fois. */
  private failures = 0;
  stats: HeroStats = { ...BASE_STATS };
  heroHp = BASE_STATS.maxHp;
  chain: AttackMove[] = [...DEFAULT_CHAIN];
  events: CombatEvents = {};
  /** Niveau de maîtrise d'un coup (fourni par la sauvegarde). */
  masteryLevel: (move: AttackMove) => number = () => 1;
  /** Bruitages du combat (null : silencieux). */
  sfx: Audio | null = null;
  /** Capacités activables (null : aucune). */
  abilities: Abilities | null = null;
  /** « Coup de feu » : multiplicateurs de dégâts et de vitesse. */
  private rageDmg = 1;
  private rageRate = 1;
  /** Ralenti restant (s réelles) après le coup fatal d'un caïd. */
  private slowMo = 0;
  /** Règles de cuisine actives (« si… alors… »). */
  rules: Rule[] = [];
  private ruleCd: number[] = [];
  /** Talents actifs (game/talents.ts : identifiant → rang) et leurs compteurs. */
  talents = new Map<TalentId, number>();
  /** Effets des talents décrits en données (game/talent-effects.ts). */
  readonly tk = new TalentRuntime();
  /** Statistiques avant les talents : `stats` les comprend. */
  private base: HeroStats = BASE_STATS;
  private notches = 0;
  private heavyCount = 0;
  private billotNow = false;
  private series = 0;
  private synCount = 0;
  private leather = 0;
  /** Coups joués depuis le dernier ultime (il en faut `ULT_GAP`). */
  private sinceUlt = ULT_GAP;
  /** Talent « Tête dure » : compteur, et coup en cours qui étourdit. */
  private headCount = 0;
  private headNow = false;
  private bounced = false;
  style: CombatStyle = { victory: null, taunt: 'bandana', idle: 'wipe', tone: 'las' };
  /** Pose de victoire en cours (à relâcher au stage suivant). */
  private posing: HeroAction | null = null;
  /** Effets subis par Gaspard : sol glissant (lent), caramel (ne frappe plus), larmes (oignon). */
  private heroSlow = 0;
  private heroRoot = 0;
  private heroTears = 0;

  private enemies: Enemy[] = [];
  private shots: Shot[] = [];
  private pieces: Pieces;
  private shotTpl = new Map<string, Mesh>();
  private shotMat;
  private nextId = 1;
  private hitStop = 0;
  private time = 0;
  private chainI = 0;
  private prevMove: AttackMove | null = null;
  private prevT = -10;
  private spawnIn = 1.2;
  /** Temporisations en temps de jeu (elles suivent la pause, le gel d'impact et la vitesse ×2). */
  private timers: { t: number; fn: () => void }[] = [];
  /** Durée de la vague en cours (s) : voir `WAVE_LIMIT`. */
  private waveT = 0;
  private ko = 0;
  private bossIntro = false;
  private family: Family;

  constructor(
    private scene: Scene,
    private hero: Hero,
    private stageView: Stage,
    private fx: Fx,
  ) {
    this.pieces = new Pieces(scene, vertexColorMaterial(scene, 'pieces'));
    this.sabre = new SabreFx(scene, hero.root);
    this.lele = new LeleFx(scene, hero.root);
    this.shotMat = vertexColorMaterial(scene, 'shots');
    this.family = familyOf(1);
    this.buildRegionFx();
    this.cambuse = new Cambuse(this.cambuseHost());
    this.duo = new Duo(this.duoWorld());
    this.team.add(this.duo);
    this.tk.host = { act: (a, rank, name) => this.after(0.08, () => this.talentAct(a, rank, name)), show: (name) => this.fx.combo(`${name} !`) };
  }

  // --- L'équipe (game/team.ts) et Iris (game/duo.ts) ---------------------------

  /** Les héros qui accompagnent Gaspard, Iris la première. */
  readonly team = new Team();

  /** Fait entrer un héros de plus (statistiques de Gaspard comprises). */
  addAlly(ally: Ally): void {
    this.team.add(ally);
    ally.setStats(this.stats);
    this.stageView.duo = this.team.size > 0;
  }

  /** Iris : sans effet tant que `setDuo` ne l'a pas fait entrer. */
  readonly duo: Duo;
  /** Dernière cible de Gaspard (Iris s'en sert). */
  private heroTarget: number | null = null;

  /** Les têtes des héros (les bulles passent au-dessus). */
  faces(): Vector3[] {
    return [this.hero.anchor('head'), ...this.team.heads];
  }

  setDuo(setup: DuoSetup | null): void {
    this.duo.configure(setup, this.stats);
    this.stageView.duo = this.team.size > 0;
  }

  /** Ce que le combat prête à un héros de plus. */
  allyWorld(): AllyWorld {
    return this.duoWorld();
  }

  private duoWorld(): DuoWorld {
    const foe = (id: number) => this.enemies.find((e) => e.id === id);
    return {
      claim: (id, ally, o) => {
        const e = foe(id);
        if (e) this.claim(e, ally, o?.share ?? 1, o?.slap);
      },
      release: (id) => {
        const e = foe(id);
        if (e) this.unclaim(e);
      },
      intel: (id) => {
        const e = foe(id);
        return e ? this.cambuse.intel(e) : { fuse: false, parrot: false, parts: 0, boarding: false };
      },
      snuff: (id) => {
        const e = foe(id);
        if (e) this.cambuse.snuff(e);
      },
      scareParrot: (id) => {
        const e = foe(id);
        if (e) this.cambuse.scareParrot(e);
      },
      unpocket: (id) => {
        const e = foe(id);
        if (e) this.cambuse.unpocket(e);
      },
      sauces: (id) => this.duo.mods(id)?.sauces ?? [],
      guard: (id) => {
        const e = foe(id);
        if (!e || (e.def.role !== 'costaud' && e.def.role !== 'caid')) return 1;
        const g = 1 - (1 - (e.def.role === 'caid' ? 0.75 : 0.6)) * (this.duo.mods(id)?.guardKeep ?? 1) * this.team.guardKeep(id);
        return e.broken ? 1 - (1 - g) * T.brokenGuard : g;
      },
      otherTaken: (id) => {
        const e = foe(id);
        return e ? this.otherTaken(e) : 1;
      },
      weaken: (id, k, s) => {
        const e = foe(id);
        if (e) e.weak = { k, until: this.time + s };
      },
      blind: (id, s) => {
        const e = foe(id);
        if (e) e.blindUntil = this.time + s;
      },
      noHeal: (id, s) => {
        const e = foe(id);
        if (e) e.noHealUntil = this.time + s;
      },
      reactionTaken: (id) => this.team.reactionTaken(id),
      sauceDur: (id: number) => this.team.sauceDur(id),
      critVuln: (id: number) => this.team.critVuln(id),
      scene: this.scene,
      fx: this.fx,
      sfx: () => this.sfx,
      shake: (n) => this.stageView.shake(n),
      slowMo: (t) => (this.slowMo = Math.max(this.slowMo, t)),
      after: (t, fn) => this.after(t, fn),
      foes: () => (this.cambuse.mutiny > 0 ? this.enemies.filter((e) => !e.cb?.mutin) : this.enemies),
      shielded: (f) => this.shielded(f as Enemy),
      hurtFoe: (id, amount, color, big, flinch, silent) => {
        const e = foe(id);
        if (!e) return 0;
        const d = Math.max(1, Math.round(amount * this.nickMul(e)));
        e.hp -= d;
        if (!silent) this.fx.number(new Vector3(e.x + e.def.radius * 0.3, e.view.centerY() + 0.6 * (e.def.scale ?? 1), e.z), fmt(d), big ? 'crit' : 'dmg', color);
        const dealt = d;
        if (e.hp <= 0) this.kill(e, 'des');
        else {
          if (flinch) e.view.hurt(false);
          if (e.def.role === 'caid') this.checkPhase(e);
        }
        return dealt;
      },
      smallNumber: (f, amount, color) => {
        const s = f.def.scale ?? 1;
        const at = new Vector3(f.x + f.def.radius * 0.6, f.view.centerY() + 0.85 * s, f.z);
        if (this.fx instanceof FxLisible) this.fx.number(at, fmt(amount), 'dmg', color, true);
        else this.fx.number(at, fmt(amount), 'dmg', color);
      },
      breakShell: (id, n) => {
        const e = foe(id);
        if (e) this.breakShell(e, n);
      },
      stun: (id, t) => {
        const e = foe(id);
        if (e) e.stun = Math.max(e.stun, t);
      },
      hero: () => ({
        x: this.heroX, z: this.heroZ, hpRatio: this.hpRatio, regen: this.stats.regen, target: this.heroTarget,
        inked: this.blinded, links: this.aff.links,
        nextHeavy: MOVES[this.chain[this.chainI % this.chain.length]].tags.includes('lourd'),
      }),
      talentLoot: (mobs) => this.events.onTalentLoot?.(mobs),
      healGaspard: (hp) => {
        if (this.ko > 0 || hp <= 0 || this.heroHp >= this.stats.maxHp) return;
        const before = this.heroHp;
        this.heroHp = Math.min(this.stats.maxHp, this.heroHp + hp);
        this.fx.number(new Vector3(this.heroX, 2.3, this.heroZ), `+${fmt(Math.max(1, Math.round(this.heroHp - before)))}`, 'heal');
      },
      cleanInk: () => this.clearInk(),
      cutLinks: (n) => this.cutLinks(n),
      hastenGaspard: (t) => {
        this.abilities?.hasten(t);
        // « Les capacités des cuistots » : les héros de plus en profitent aussi.
        for (const a of this.team.allies) a.hasten?.(t);
      },
      reached: () => this.irisReached(),
      say: (text, at, dur) => this.fx.say(text, at, dur),
      onSauceHit: (x) => this.events.onSauceHit?.(x),
      onReaction: (x) => this.events.onReaction?.(x),
    };
  }

  /** Record connu (fourni par main.ts) : débloque les capacités d'Iris. */
  best = 0;

  /** Le « stage atteint » vu par Iris : le seul usage d'un numéro de stage dans ses capacités. */
  private irisReached(): number {
    return Math.max(this.best + 1, levelOf(this.stage));
  }

  get timeScale(): number {
    return this.hitStop > 0 ? 0.05 : this.slowMo > 0 ? 0.35 : 1;
  }

  get boss(): Enemy | null {
    return this.enemies.find((e) => e.def.role === 'caid') ?? null;
  }

  get bossRatio(): number {
    const b = this.boss;
    return b ? b.hp / b.maxHp : 0;
  }

  get isKo(): boolean {
    return this.ko > 0;
  }

  /** Démarre (ou redémarre) un stage à la vague 1. */
  startStage(stage: number): void {
    this.clearField();
    this.abilities?.clear();
    this.sabre.clear();
    this.lele.clear();
    this.slide = null;
    this.stage = Math.max(1, stage);
    this.family = familyOf(this.stage);
    this.resetRegion();
    this.wave = 1;
    this.heroHp = this.stats.maxHp;
    this.spawnIn = 1.2;
    this.chainI = 0;
    this.prevMove = null;
    this.hero.rate = this.stats.rate;
    this.endPose();
    this.notches = this.heavyCount = this.series = this.synCount = 0;
    this.leather = 0;
    this.sinceUlt = ULT_GAP;
    this.headCount = 0;
    this.headNow = false;
    this.billotNow = false;
    this.bounced = false;
    this.tk.clear();
  }

  /** Relâche une pose de victoire encore figée. */
  private endPose(): void {
    if (this.posing && this.hero.currentAction === this.posing) this.hero.stop();
    this.posing = null;
  }

  setTalents(ids: readonly TalentId[]): void {
    this.talents = ranksOf(ids);
    this.tk.set(activeTalents(ids));
    // Même part de PV : redistribuer ne soigne pas.
    const ratio = this.heroHp / this.stats.maxHp;
    this.applyStats();
    this.heroHp = ratio * this.stats.maxHp;
  }

  /** Applique de nouvelles stats (achat) ; les PV gagnés sont ajoutés tout de suite. */
  setStats(st: HeroStats): void {
    this.base = st;
    const before = this.stats.maxHp;
    this.applyStats();
    const gained = this.stats.maxHp - before;
    if (gained > 0) this.heroHp += gained;
    this.heroHp = Math.min(this.heroHp, this.stats.maxHp);
    // Iris part des statistiques sans les talents de Gaspard (elle a les siens).
    this.team.setStats(st);
  }

  private applyStats(): void {
    this.stats = withTalentStats(this.base, this.tk);
    this.heroHp = Math.min(this.heroHp, this.stats.maxHp);
    this.hero.rate = this.stats.rate;
  }

  /** Bonus de talents hors combat (pièces, ingrédients, chance d'objet) : les deux héros. */
  talentMul(s: Stat): number {
    return 1 + this.tk.stat(s) + this.team.talentStat(s);
  }

  /** Une capacité vient d'être lancée (game/abilities.ts). */
  talentEvent(ev: 'ability'): void {
    this.tk.fire(ev);
  }

  /** Point d'apparition des pièces (centre de l'ennemi). */
  lastKillPos = new Vector3();

  /** Nouvelle chaîne de combo (éditeur) : prise en compte au coup suivant. */
  setChain(chain: AttackMove[]): void {
    // Un seul exemplaire de chaque coup.
    if (chain.length) this.chain = [...new Set(chain)];
  }

  /** Farm imposé par un échec : l'avance reprendra d'elle-même. */
  get retrying(): boolean {
    return !this.autoAdvance && this.retryIn > 0;
  }

  setAutoAdvance(on: boolean, retryIn = 0): void {
    this.autoAdvance = on;
    this.retryIn = retryIn;
    this.events.onAutoAdvance?.(on);
  }

  private clearField(): void {
    for (const e of this.enemies) e.view.dispose();
    this.enemies = [];
    for (const s of this.shots) s.mesh.dispose();
    this.shots = [];
    this.timers = [];
    this.team.reset();
    this.bossIntro = false;
    this.hitStop = 0;
    this.slowMo = 0;
  }

  /** Galerie : bestiaire de la famille du stage, aligné et immobile (captures). */
  gallery(stage = 1): Family {
    this.startStage(stage);
    const r = this.family.roster;
    let x = this.heroX + 1.6;
    for (const def of [r.sbire, r.rapide, r.tireur, r.costaud, r.soutien, r.caid]) {
      const e = this.makeEnemy(def, 0, 0);
      x += def.radius + 0.35;
      e.x = x;
      e.z = 0.2;
      x += def.radius + 0.35;
      e.view.root.rotation.y = Math.PI - 0.7;
      e.cd = 1e9;
      this.enemies.push(e);
    }
    return this.family;
  }

  private makeEnemy(def: EnemyDef, x: number, z: number): Enemy {
    const view = new EnemyView(this.scene, def);
    // Le caïd n'a pas le bonus de vague : sa difficulté vient du niveau seul.
    const level = levelOf(this.stage);
    const region = this.family.region;
    const maxHp = Math.round(def.hp * HP_UNIT * enemyHpMul(level, def.role === 'caid' ? 1 : this.wave, region) * this.team.foeHpMul);
    return {
      id: this.nextId++, view, def, x, z, hp: maxHp, maxHp,
      dmg: ROLE_DMG[def.role] * enemyDmgMul(level, region),
      cd: 1 + Math.random(), kb: 0, phase: 1, special: null, specialCd: 0, spdMul: 1, dash: 0,
      burrow: 'none', burrowT: 0, sink: 0, stun: 0,
      shell: CARAPACES[def.id], shellMax: CARAPACES[def.id],
    };
  }

  private spawnWave(): void {
    this.waveT = 0;
    const roles = this.team.waveRoles(this.wave, waveRoles(this.wave));
    const boss = roles.includes('caid') ? this.family.roster.caid : null;
    this.events.onWave?.(this.stage, this.wave, this.family, boss);
    const born: Enemy[] = [];
    roles.forEach((role, i) => {
      const def = enemyFor(this.family, role);
      const z = Math.max(FLOOR_Z_MIN + 0.3, Math.min(FLOOR_Z_MAX - 0.3, HERO_Z + (Math.random() - 0.5) * 3));
      const e = this.makeEnemy(def, this.heroX + 10.5 + i * 1.2 + (role === 'caid' ? 1.6 : 0), z);
      this.enemies.push(e);
      born.push(e);
    });
    this.cambuse.onSpawn(born, this.wave);
    if (this.wave === 1 && this.family.region === 2) this.blague('arrivee');
    this.tk.fire('wave');
    this.team.talentEvent('wave');
    if (boss) {
      this.bossIntro = true;
      this.sfx?.bossIntro();
    }
  }

  // ---------------------------------------------------------------------------

  /** `dt` est ralenti par le gel d'impact ; `realDt` décompte ce gel. */
  update(dt: number, playing: boolean, realDt: number): void {
    // Le ralenti ne commence qu'une fois le gel d'impact terminé.
    if (this.hitStop > 0) this.hitStop -= realDt;
    else if (this.slowMo > 0) this.slowMo -= realDt;
    this.time += dt;
    this.pieces.update(dt);
    this.tideView.update(dt);
    this.placeRings();
    if (!playing) {
      for (const e of this.enemies) {
        e.view.moving = 0;
        this.place(e);
        e.view.update(dt);
      }
      this.cambuse.draw(0);
      this.team.update(dt, false, false);
      this.fx.endBars();
      return;
    }
    this.updateShots(dt);
    this.updateTimers(dt);

    if (this.ko > 0) {
      this.ko -= dt;
      for (const e of this.enemies) {
        e.view.moving = 0;
        this.place(e);
        e.view.update(dt);
      }
      if (this.ko <= 0) this.recover();
      this.team.update(dt, true, true);
      this.fx.endBars();
      return;
    }

    this.waveT = this.enemies.length ? this.waveT + dt : 0;
    if (this.waveT > (this.boss ? BOSS_LIMIT : WAVE_LIMIT)) {
      this.waveT = 0;
      this.say(pick(LINES[this.style.tone].failure), 2.6);
      this.recover();
      return;
    }

    this.aff.update(dt);
    this.cambuse.update(dt);
    this.tk.update(dt);
    this.abilities?.update(dt);
    if (this.tk.stat('cd')) this.abilities?.hasten(dt * this.tk.stat('cd'));
    this.updateTide(dt);
    this.updateHero(dt);
    this.updateBurns(dt);
    for (const e of [...this.enemies]) this.updateEnemy(e, dt);
    this.separate(dt);
    this.team.update(dt, true, false);
    this.cambuse.draw(dt);
    for (const e of this.enemies) {
      if (e.shell) this.met.carapace = true;
      const s = e.def.scale ?? 1;
      const head = new Vector3(e.x, (e.def.legLen + 1.15) * s + (e.def.role === 'caid' ? 1.2 : e.def.role === 'costaud' ? 0.6 : 0), e.z);
      this.fx.bar(e, head, e.burrow === 'none' || e.burrow === 'air' ? e.hp / e.maxHp : 1, this.shielded(e) ? 'shield' : 'enemy', e.shell, e.shellMax);
    }
    this.fx.endBars();
  }

  /** Exécute `fn` après `s` secondes de jeu (abandonné au changement de stage). */
  after(s: number, fn: () => void): void {
    this.timers.push({ t: s, fn });
  }

  private updateTimers(dt: number): void {
    const due: (() => void)[] = [];
    this.timers = this.timers.filter((x) => {
      x.t -= dt;
      if (x.t > 0) return true;
      due.push(x.fn);
      return false;
    });
    for (const fn of due) fn();
  }

  private updateHero(dt: number): void {
    this.team.setFarm(!this.autoAdvance);
    const hero = this.hero;
    const st = this.stats;
    const targets = this.enemies.filter((e) => e.burrow === 'none' && !e.cb?.mutin);

    // Récupération : en continu, et bien plus vite au repos, entre deux vagues.
    const perSec = healPerSecond(st) * (this.enemies.length === 0 ? REST_MUL : 1);
    this.heroHp = Math.min(st.maxHp, this.heroHp + perSec * dt);

    // Règles de cuisine : contexte, priorité de cible, coup imposé.
    const ctx = this.ruleContext(targets);
    for (let i = 0; i < this.ruleCd.length; i++) this.ruleCd[i] = Math.max(0, this.ruleCd[i] - dt);
    let priority: string | null = null;
    let ruleMove: { move: AttackMove; i: number } | null = null;
    // « La marée arrive → un coup à charge » : Gaspard retient son geste pour le lancer au passage.
    let surfMove: { move: AttackMove; i: number } | null = null;
    let holding = false;
    this.rules.forEach((r, i) => {
      if (!check(r.cond, ctx)) return;
      if (r.cond === 'maree' && r.act.kind === 'move' && MOVES[r.act.move].tags.includes('charge')) {
        if ((this.ruleCd[i] ?? 0) > 0 || surfMove) return;
        const eta = this.tide.eta(this.heroX);
        if (eta <= 0.6) surfMove = { move: r.act.move, i };
        else if (eta < 1.6) holding = true;
        return;
      }
      if (r.act.kind === 'target' && !priority) priority = r.act.role;
      // Une règle ne contourne pas l'attente de l'ultime.
      const waiting = r.act.kind === 'move' && this.sinceUlt < ULT_GAP && MOVES[r.act.move].ultimate;
      if (r.act.kind === 'move' && !waiting && !ruleMove && (this.ruleCd[i] ?? 0) <= 0) ruleMove = { move: r.act.move, i };
    });

    let target: Enemy | null = null;
    let best = Infinity;
    const pool = priority && targets.some((e) => e.def.role === priority) ? targets.filter((e) => e.def.role === priority) : targets;
    for (const e of pool) {
      const dx = e.x - this.heroX;
      if (dx < -1.2) continue;
      const d = Math.abs(dx) + Math.abs(e.z - this.heroZ) * 0.6;
      if (d < best) {
        best = d;
        target = e;
      }
    }
    const surf = surfMove as { move: AttackMove; i: number } | null;
    this.heroTarget = target ? (target as Enemy).id : null;
    const rm = surf ?? (ruleMove as { move: AttackMove; i: number } | null);
    // L'ultime n'est prêt qu'après `ULT_GAP` autres coups : en attendant, on passe au suivant.
    let at = this.chainI;
    if (this.sinceUlt < ULT_GAP && this.chain.some((m) => !MOVES[m].ultimate)) {
      while (MOVES[this.chain[at % this.chain.length]].ultimate) at++;
    }
    const moveId = rm ? rm.move : this.chain[at % this.chain.length];
    const move = tuned(moveId, this.masteryLevel(moveId));
    const gap = target ? target.x - target.def.radius - this.heroX : Infinity;
    const engaged = target !== null && gap < move.reach - 0.25 && Math.abs(target.z - this.heroZ) < move.width + target.def.radius * 0.5;
    const near = this.enemies.length > 0 && (target ? gap < 8 : true);

    if (this.bossIntro && target && gap < 7 && !hero.busy) {
      // Avant le caïd : il resserre son bandana. Le seul moment sérieux.
      this.bossIntro = false;
      // Talents « quand un caïd arrive » : il est à portée de voix.
      this.tk.fire('boss');
      this.team.talentEvent('boss');
      hero.play(this.style.taunt);
      const l = LINES[this.style.tone];
      const caid = this.boss;
      if (this.family.region === 2 && caid) {
        // À la Cambuse, le caïd annonce la couleur et Gaspard répond.
        const [lui, moi] = this.family.bossLines;
        const s = caid.def.scale ?? 1;
        this.team.hush();
        // La bulle reste à portée d'écran quand le caïd est encore loin.
        this.fx.say(lui, () => new Vector3(Math.min(caid.x - 0.3, this.heroX + 3.6), (caid.def.legLen + 2) * s, caid.z), 2.6);
        this.after(2.8, () => this.say(moi, 3));
      } else if (!this.team.bossTalk(this.family.id)) this.say(pick(l.family ? [...this.family.bossLines, ...l.bossStart] : l.bossStart));
    }
    const intro = hero.currentAction === this.style.taunt;

    hero.combat += ((near ? 1 : 0) - hero.combat) * Math.min(1, dt * 5);
    let walking = false;
    // L'attitude de repos ne retarde jamais le combat : elle cède dès qu'il faut bouger.
    if (hero.currentAction === this.style.idle && this.style.idle !== 'shrug' && this.style.idle !== this.style.taunt && this.enemies.length) hero.stop();
    // Ficelé à trois liens : il frappe toujours, mais n'avance plus.
    if (!intro && !engaged && !(hero.busy && hero.currentAction !== 'shrug') && this.aff.links < LINKS.max) {
      if (target) {
        // Va au contact : avance et s'aligne en profondeur.
        if (gap > move.reach - 0.5) {
          this.heroX += 2.2 * dt;
          walking = true;
        }
        const dz = target.z - this.heroZ;
        this.heroZ += Math.sign(dz) * Math.min(Math.abs(dz), 1.6 * dt);
        if (Math.abs(dz) > 0.1) walking = true;
      } else if (this.enemies.length === 0) {
        this.heroX += 2.4 * dt;
        this.heroZ += (HERO_Z - this.heroZ) * Math.min(1, dt);
        walking = true;
      }
    }
    hero.walk += ((walking ? 1 : 0) - hero.walk) * Math.min(1, dt * 8);

    this.heroSlow = Math.max(0, this.heroSlow - dt);
    this.heroRoot = Math.max(0, this.heroRoot - dt);
    this.heroTears = Math.max(0, this.heroTears - dt);
    this.leather = Math.max(0, this.leather - dt);
    const free = !hero.busy && this.heroRoot <= 0 && this.washT <= 0;
    if (((engaged && target && !holding) || (surf && !intro)) && free) {
      if (rm) {
        // Le coup imposé par une règle remplace le coup suivant, sans faire avancer la chaîne.
        this.ruleCd[rm.i] = RULE_COOLDOWN;
        this.fx.number(new Vector3(this.heroX, 2.6, this.heroZ), `Règle : ${move.name}`, 'loot');
      } else {
        this.chainI = at + 1;
      }
      this.sinceUlt = move.ultimate ? 0 : this.sinceUlt + 1;
      const quick = this.talents.has('poignet') && move.tags.includes('rapide') ? T.quickRate : 1;
      hero.rate = st.rate * (this.heroSlow > 0 ? 0.6 : 1) * this.rageRate * quick * (1 - LINKS.slow * this.aff.links) * this.tk.buffRate;
      this.launchedAt = this.time;
      this.launch(move);
    }
    this.updateSlide(dt);

    // Vague nettoyée : la suivante arrive.
    if (this.enemies.length === 0) {
      this.spawnIn -= dt;
      if (this.spawnIn <= 0) {
        this.spawnIn = 1.4;
        this.spawnWave();
      }
    }
  }

  private ruleContext(targets: Enemy[]): RuleContext {
    return {
      hasCaid: targets.some((e) => e.def.role === 'caid'),
      melee: targets.filter((e) => e.x - e.def.radius - this.heroX < 2.2 && Math.abs(e.z - this.heroZ) < 1.4).length,
      hasSoutien: targets.some((e) => e.def.role === 'soutien'),
      hasTireur: targets.some((e) => e.def.role === 'tireur'),
      hpRatio: this.heroHp / this.stats.maxHp,
      hasStunned: targets.some((e) => e.stun > 0),
      tide: this.tideIncoming,
      butin: this.cambuse.hasPurse,
    };
  }

  setRules(rules: Rule[]): void {
    this.rules = rules.map((r) => ({ ...r }));
    this.ruleCd = rules.map(() => 0);
  }

  /** Le soutien protège les alliés proches (dégâts réduits). */
  private shielded(e: Enemy): boolean {
    return this.enemies.some((o) => o !== e && o.def.role === 'soutien' && o.burrow === 'none' && !o.cb?.mutin && Math.hypot(o.x - e.x, o.z - e.z) < 2.4);
  }

  // --- Région 2 : points d'accroche de `strike` et du lancement des coups --------
  // (mécaniques : ENNEMIS.md ; réglages et états : game/mecaniques.ts)

  /** Effets des coups de l'école du sabre (render/sabre-fx.ts). */
  readonly sabre: SabreFx;
  /** Le bois lélé et ses effets (render/lele-fx.ts). */
  readonly lele: LeleFx;
  /** Dernier coup lancé et son instant : `surfing` les lit. */
  private current: MoveDef | null = null;
  private launchedAt = -10;

  /** Gaspard surfe-t-il la marée ? Coup en cours à charge ou `surfsTide`, ou « Coup de feu ». */
  get surfing(): boolean {
    return this.rageDmg > 1 || this.charging;
  }

  /** Un coup à charge est en cours (ou vient d'être lancé). */
  private get charging(): boolean {
    const m = this.current;
    if (!m || !(m.surfsTide || m.tags.includes('charge'))) return false;
    return this.hero.currentAction === moveAnim(m.id).action || this.time - this.launchedAt < 0.9;
  }

  /** Retire `n` crans de carapace ; au dernier, elle éclate : étourdi, puis plus fragile. */
  private breakShell(e: Enemy, n: number): void {
    if (!e.shell || n <= 0) return;
    e.shell = Math.max(0, e.shell - n);
    if (e.shell > 0) {
      e.view.lidHit();
      return;
    }
    const boss = e.def.role === 'caid';
    const k = boss ? SHELL.boss : SHELL;
    e.stun = Math.max(e.stun, k.stun);
    e.vuln = k.vulnS;
    e.vulnMul = k.vuln;
    e.view.lidBreak(k.stun);
    // La Mère Huître se referme `reclose` s après la rupture (le compte s'arrête pendant l'étourdissement).
    if (e.special === 'shell') e.specialCd = SHELL.boss.reclose - SHELL.boss.stun;
    this.fx.combo('Carapace brisée !');
    this.sfx?.guard();
    this.sfx?.shockwave();
    this.stageView.shake(boss ? 0.45 : 0.25);
    this.pieces.splash(e.def.skin, new Vector3(e.x - e.def.radius * 0.5, e.view.centerY() + 0.2, e.z), -1, boss ? 2.6 : 1.8, boss ? 22 : 12);
  }

  /** Carapace debout : multiplicateur d'un impact (et crans des coups lourds). */
  private shellMul(e: Enemy, move: MoveDef, crit: boolean): number {
    const at = new Vector3(e.x - e.def.radius * 0.4, e.view.centerY() + 0.9 * (e.def.scale ?? 1), e.z);
    if (!move.tags.includes('lourd')) {
      this.fx.number(at, 'Clac !', 'guard');
      return SHELL.light;
    }
    // « Plat de la lame » et les critiques en retirent deux.
    this.breakShell(e, crit || move.id === 'battoir' ? 2 : 1);
    return SHELL.heavy;
  }

  /** Encre : Gaspard est aveuglé (aucun critique). */
  get blinded(): boolean {
    return this.aff.ink > 0;
  }

  /** Encre : cet impact rate-t-il ? (`sure` : synergie, balayage ou capacité, ne rate jamais.) */
  private inkMiss(sure: boolean): boolean {
    return !sure && this.blinded && Math.random() < INK.miss;
  }

  /** Efface l'encre (« Mille entailles », « Claquement de torchon », « Pause café », marée). */
  clearInk(): void {
    if (!this.blinded) return;
    this.aff.clearInk();
    this.fx.inkClear();
  }

  /** Tranche `n` liens de nouilles (1 pour un coup rapide, tous pour le ruban). */
  private cutLinks(n: number): void {
    if (this.aff.cut(n)) this.fx.number(new Vector3(this.heroX + 0.4, 0.9, this.heroZ), 'Tranché !', 'loot', '#ffe27a');
  }

  /** Au début d'un coup : ressac (synergie offerte à un coup lourd après la marée). */
  private undertow(move: MoveDef): ReturnType<typeof synergyFor> {
    if (this.ressacT <= 0 || !move.tags.includes('lourd')) return null;
    this.ressacT = 0;
    return SYNERGIES.find((x) => x.name === 'Écrasé au sol') ?? null;
  }

  /** Au début d'un coup : bonus ponctuel (×1,5 après « Il surfe ! »). */
  private surfMul(): number {
    // Le coup qui surfe ne consomme pas son propre bonus : il faut un coup lancé après.
    if (this.launchedAt <= this.surfedAt) return 1;
    this.surfedAt = Infinity;
    return TIDE.surfBoost;
  }

  /** « Le grand plateau » : marée qui ne touche que les ennemis. */
  private smallTide(): void {
    if (this.tide.run) return;
    const run = this.tide.start(0, 0);
    run.small = true;
  }

  /** Dégâts reçus en plus : cible entaillée (« Mille entailles ») ou carapace brisée. */
  private nickMul(e: Enemy): number {
    return this.team.foeTaken(e.id) * this.cambuse.taken(e) * (e.nicked && e.nicked.until > this.time ? 1 + e.nicked.bonus : 1) * ((e.vuln ?? 0) > 0 ? e.vulnMul ?? 1 : 1);
  }

  /** « Dégâts subis » hors équipe (sans rappeler `team.foeTaken`, qui s'en sert pour son plafond). */
  private otherTaken(e: Enemy): number {
    return this.cambuse.taken(e) * (e.nicked && e.nicked.until > this.time ? 1 + e.nicked.bonus : 1) * ((e.vuln ?? 0) > 0 ? e.vulnMul ?? 1 : 1) * (this.duo.mods(e.id)?.taken ?? 1);
  }

  // --- Région 2 : marée, encre, nouilles ----------------------------------------

  private tide = new TideClock();
  private aff = new Afflictions();
  private tideView!: Tide;
  private rings: Mesh[] = [];
  private ressacT = 0;
  private washT = 0;
  private surfedAt = Infinity;
  /** Mécaniques déjà rencontrées (cartes du guide). */
  readonly met: Met = { maree: false, carapace: false, encre: false, nouilles: false };

  private buildRegionFx(): void {
    this.tideView = new Tide(this.scene);
    const mat = new StandardMaterial('liens', this.scene);
    mat.disableLighting = true;
    mat.emissiveColor = Color3.FromHexString('#ffd84a');
    for (let i = 0; i < LINKS.max; i++) {
      const ring = CreateTorus(`lien${i}`, { diameter: 0.8 - i * 0.04, thickness: 0.085, tessellation: 20 }, this.scene);
      ring.material = mat;
      ring.isPickable = false;
      ring.setEnabled(false);
      this.rings.push(ring);
    }
  }

  setLowDetail(low: boolean): void {
    this.team.setLowDetail(low);
    this.tideView.setLowDetail(low);
    this.sabre.setLowDetail(low);
    this.lele.setLowDetail(low);
  }

  private resetRegion(): void {
    this.cambuse?.reset(this.family.region === 2);
    this.tide.reset();
    this.aff.reset();
    this.tideView.setFront(null);
    this.fx.inkClear();
    this.ressacT = this.washT = 0;
    this.surfedAt = Infinity;
  }

  /** La marée est annoncée ou en route vers Gaspard. */
  get tideIncoming(): boolean {
    const r = this.tide.run;
    return !!r && !r.small && !r.heroDone;
  }

  get linked(): number {
    return this.aff.links;
  }

  private blind(): void {
    if (!this.aff.blind()) return;
    this.met.encre = true;
    this.fx.ink(INK.duration);
    this.sfx?.splash();
    this.fx.number(new Vector3(this.heroX, 2.5, this.heroZ), 'Aveuglé !', 'miss', '#b9a8ff');
    this.pieces.splash('#161022', new Vector3(this.heroX, 1.8, this.heroZ), -1, 1.6, 14);
  }

  private tie(n: number): void {
    if (!this.aff.tie(n)) return;
    this.met.nouilles = true;
    this.fx.number(new Vector3(this.heroX, 1.5, this.heroZ), this.aff.links >= LINKS.max ? 'Ficelé !' : 'Attaché !', 'miss', '#ffd84a');
  }

  /** « Flambé » : un cran de carapace par seconde dans la zone, et les liens brûlent. */
  flambe(x0: number, x1: number, z: number, halfW: number): void {
    this.cutLinks(LINKS.max);
    for (const e of this.inZone(x0, x1, z, halfW)) this.breakShell(e, 1);
  }

  private announceTide(announce: number, caster: number): void {
    const portrait = this.scene.getEngine().getRenderWidth() < this.scene.getEngine().getRenderHeight();
    this.tide.start(announce, caster);
    this.tideView.announce(this.heroX + (portrait ? 4.5 : 8), announce);
    this.met.maree = true;
    this.fx.ultimate('Marée !');
    this.sfx?.tideWarning(); // bruitage de la marée (core/audio.ts)
  }

  /** Compte à rebours, annonce et passage de la marée. */
  private updateTide(dt: number): void {
    this.ressacT = Math.max(0, this.ressacT - dt);
    this.washT = Math.max(0, this.washT - dt);
    const region = this.family.region;
    let run = this.tide.run;
    if (!run) {
      // Le compte n'avance que face à des ennemis ; la Passe garde le sien pendant celles du Bol.
      if (region !== 1 || !this.enemies.length || this.boss?.special === 'tide') return;
      this.tide.next -= dt;
      if (this.tide.next <= 0) this.announceTide(TIDE.announce, 0);
      return;
    }
    run.t += dt;
    if (run.phase === 'annonce') {
      if (run.caster) {
        const c = this.enemies.find((e) => e.id === run!.caster);
        if (!c || c.stun > 0) {
          this.tide.run = null;
          this.tideView.setFront(null);
          if (c) this.fx.combo('Marée annulée !');
          return;
        }
      }
      if (run.t < run.announce) return;
      run.phase = 'passage';
      run.start = run.front = this.heroX + (run.small ? 7 : TIDE.from);
      run.end = this.heroX - TIDE.to;
      this.sfx?.tide();
      this.stageView.shake(0.35);
    }
    run.front -= TIDE.speed * dt;
    this.tideView.setFront(run.front);
    for (const e of [...this.enemies]) {
      if (run.touched.has(e.id) || e.id === run.caster || e.burrow !== 'none' || e.x > run.start || run.front > e.x) continue;
      run.touched.add(e.id);
      this.washEnemy(e);
    }
    if (!run.small && !run.heroDone && run.front <= this.heroX) {
      run.heroDone = true;
      this.washHero();
    }
    if (run.front > run.end) return;
    this.tideView.setFront(null);
    this.tide.run = null;
    if (run.small) return;
    this.ressacT = TIDE.ressac;
    // La chaîne ne perd pas sa place : la fenêtre de synergie repart d'ici.
    this.prevT = this.time;
    if (!run.caster) this.tide.next = TIDE.every[this.family.poste] + (Math.random() * 2 - 1) * TIDE.jitter;
  }

  private washEnemy(e: Enemy): void {
    const boss = e.def.role === 'caid';
    const d = Math.min(e.hp - 1, Math.max(1, Math.round(e.maxHp * (boss ? TIDE.bossDmg : TIDE.foeDmg))));
    if (d > 0) {
      e.hp -= d;
      this.fx.number(new Vector3(e.x, e.view.centerY() + 0.5 * (e.def.scale ?? 1), e.z), fmt(d), 'dmg', '#ffc456');
    }
    e.stun = Math.max(e.stun, TIDE.stun);
    e.burn = undefined;
    this.team.rinse(e.id);
    const to = Math.max(e.x - TIDE.carry, this.heroX + e.def.radius + 0.3);
    e.carry = Math.max(0, e.x - to);
    e.view.hurt(false);
    if (boss) this.checkPhase(e);
  }

  private washHero(): void {
    this.clearInk();
    this.aff.cut();
    this.team.wash();
    if (this.surfing) {
      this.fx.combo('Il surfe !');
      this.sfx?.combo();
      if (this.charging) this.surfedAt = this.time;
      return;
    }
    const d = Math.max(1, Math.round(this.stats.maxHp * TIDE.heroDmg));
    this.heroHp = Math.max(1, this.heroHp - d);
    this.heroX -= TIDE.push;
    this.washT = TIDE.stagger;
    this.sfx?.hurt();
    this.fx.number(new Vector3(this.heroX, 2.1, this.heroZ), `-${fmt(d)}`, 'hurt');
    this.hero.hurtFlash();
    if (!this.hero.busy) this.hero.play('hit');
  }

  /** Anneaux jaunes autour des jambes, un par lien. */
  private placeRings(): void {
    this.rings.forEach((r, i) => {
      const on = i < this.aff.links && this.ko <= 0;
      r.setEnabled(on);
      if (on) r.position.set(this.heroX, 0.22 + i * 0.2, this.heroZ);
    });
  }

  // --- Lancement d'un coup ------------------------------------------------------

  /** Avance répartie d'un coup du sabre (`SABRE_DASH`) : jamais de téléportation. */
  private slide: { action: HeroAction; t: number; dur: number; from: number; to: number; dist: number; done: number } | null = null;
  /** Position de Gaspard au lancement du coup en cours. */
  private dashFrom = 0;
  /** Multiplicateur du coup en cours et critique conditionnel, figés au premier impact. */
  private moveMul = 1;
  private sureCrit = false;

  /** Joue l'animation d'un coup ; `strike` est appelé à chaque impact. */
  private launch(move: MoveDef, train = true): void {
    const anim = moveAnim(move.id);
    const hero = this.hero;
    this.current = move;
    this.slide = null;
    this.dashFrom = this.heroX;
    hero.play(anim.action, (i) => this.strike(move, i, anim.hits, train));
    if (isLele(move.id)) {
      const dur = Hero.duration(anim.action) / Math.max(0.1, hero.rate);
      this.lele.start(move.id, dur, anim.action);
      const win = LELE_DASH[move.id];
      if (win && move.dash) this.slide = { action: anim.action, t: 0, dur, from: win[0], to: win[1], dist: move.dash, done: 0 };
      this.cues(LELE_SFX[move.id], anim.action, dur);
      return;
    }
    if (!move.tags.includes('sabre')) return;
    const id = move.id as SabreMove;
    const action = anim.action;
    const dur = Hero.duration(action) / Math.max(0.1, hero.rate);
    this.sabre.start(id, dur);
    const win = SABRE_DASH[id];
    if (win && move.dash) this.slide = { action, t: 0, dur, from: win[0], to: win[1], dist: move.dash, done: 0 };
    this.cues(SABRE_SFX[id], action, dur);
  }

  /** Bruitages d'un coup d'école, calés sur son geste. */
  private cues(list: readonly LeleCue[], action: HeroAction, dur: number): void {
    const hero = this.hero;
    for (const cue of list) {
      this.after(cue.t * dur, () => {
        const s = this.sfx;
        if (!s || hero.currentAction !== action) return;
        if (cue.son === 'slash') s.slash(cue.arg);
        else if (cue.son === 'ui') s.ui(cue.arg);
        else s[cue.son]();
      });
    }
  }

  private updateSlide(dt: number): void {
    const s = this.slide;
    if (!s) return;
    if (this.hero.currentAction !== s.action) {
      this.slide = null;
      return;
    }
    s.t += dt;
    const u = s.t / s.dur;
    const k = Math.max(0, Math.min(1, (u - s.from) / (s.to - s.from)));
    const step = s.dist * k - s.done;
    s.done += step;
    if (step > 0 && this.aff.links < LINKS.max) this.heroX = Math.max(this.heroX, Math.min(this.heroX + step, this.slideLimit()));
    if (k >= 1) this.slide = null;
  }

  /**
   * Jusqu'où Gaspard peut glisser : il traverse ceux que le coup va découper, mais
   * s'arrête devant ceux qui resteront debout (les gros, les coriaces).
   */
  private slideLimit(): number {
    const m = this.current!;
    const syn = synergyFor(this.prevMove, m.id)?.mult ?? 1;
    const est = this.stats.atk * this.rageDmg * varietyMul(this.chain.length) * m.dmg * syn * 0.9;
    let limit = Infinity;
    for (const e of this.enemies) {
      if (e.burrow !== 'none' || e.dash > 0 || e.x < this.heroX || e.cb?.mutin) continue;
      const big = e.def.role === 'costaud' || e.def.role === 'caid';
      // Un rapide peut esquiver un coup qui ne l'est pas : il compte parmi les restants.
      const dodges = e.def.role === 'rapide' && !m.tags.includes('rapide') && !m.ultimate;
      if (!big && !dodges && !e.shell && !this.shielded(e) && e.hp <= est) continue;
      limit = Math.min(limit, e.x - e.def.radius - 0.75);
    }
    return limit;
  }

  private curSyn: ReturnType<typeof synergyFor> = null;

  /** Ce que les talents changent au début d'un coup de la chaîne (compteurs). */
  private startMove(move: MoveDef): void {
    const t = this.talents;
    this.billotNow = false;
    if (t.has('coupBillot') && move.tags.includes('lourd')) {
      this.billotNow = ++this.heavyCount % T.billotEvery === 0;
    }
    if (t.has('cuir') && move.tags.includes('corps')) this.leather = T.leatherS;
    this.headNow = false;
    if (t.has('teteDure')) {
      this.headCount += move.tags.includes('corps') ? 2 : 1;
      if (this.headCount >= T.headEvery) {
        this.headCount -= T.headEvery;
        this.headNow = true;
      }
    }
  }

  /** Bonus de série et volée de lames, au premier impact d'un coup qui porte. */
  private onSynergy(): void {
    const t = this.talents;
    if (!this.curSyn) return;
    if (t.has('tourDeMain')) this.abilities?.hasten(T.hasten);
    if (t.has('milleTranches') && ++this.synCount % T.slicesEvery === 0) {
      this.after(0.1, () => {
        this.fx.combo('Mille tranches !');
        this.stageView.shake(0.25);
        for (let i = 0; i < 6; i++) this.pieces.splash('#e8f4f0', new Vector3(this.heroX + 0.6 * i, 1, this.heroZ + (Math.random() - 0.5) * 2), 1, 1.6, 3);
        this.damageZone(this.heroX - 0.7, this.heroX + 4, this.heroZ, 2.4, this.stats.atk * T.slicesDmg);
      });
    }
  }

  /** Impact n° `hit` d'un coup (les coups multiples en ont plusieurs). */
  private strike(move: MoveDef, hit = 0, anims = move.hits, train = true): void {
    // Si l'animation de repli n'a pas le même nombre d'impacts, on répartit les dégâts.
    const share = move.hits / anims;
    const t = this.talents;
    const heavy = move.tags.includes('lourd');
    const quick = move.tags.includes('rapide');
    const ram = t.has('belier') && move.tags.includes('charge');
    const sabre = move.tags.includes('sabre');
    // Une capacité (`train` faux) ne passe pas par `launch` : pas de geste du lélé.
    const lele = isLele(move.id) ? move.id : null;
    // Avance répartie pendant le geste (`launch`) : les cibles se comptent du départ.
    const slides = (sabre && !!SABRE_DASH[move.id as SabreMove]) || (!!lele && !!LELE_DASH[lele]);
    if (hit === 0) {
      // Le sabre a ses propres bruitages (`SABRE_SFX`, programmés par `launch`).
      if (!sabre && !lele) this.sfx?.slash(move.id);
      const open = this.time - this.prevT < (t.has('serie') ? T.window : 2.5);
      this.curSyn = this.undertow(move) ?? (open ? synergyFor(this.prevMove, move.id) : null);
      this.series = this.curSyn ? Math.min(T.seriesMax, this.series + 1) : 0;
      // « Lame au repos » : le coup précédent ne doit pas porter l'étiquette.
      this.sureCrit = !!move.condCrit && !(this.prevMove && MOVES[this.prevMove].tags.includes(move.condCrit.prevNot));
      this.moveMul = this.surfMul();
      this.prevMove = move.id;
      if (move.dash && !slides && this.aff.links < LINKS.max) this.heroX += move.dash;
      if (move.cleansInk || move.id === 'torchon') this.clearInk();
      if (move.ultimate) {
        this.say(move.name, 1.6);
        this.stageView.shake(0.25);
      }
      if (train) this.startMove(move);
      else this.billotNow = this.headNow = false;
    }
    this.prevT = this.time;
    const syn = this.curSyn;
    const last = move.ultimate && hit === anims - 1;
    const hx = slides ? Math.min(this.heroX, this.dashFrom) : this.heroX;
    const hz = this.heroZ;
    const fan = t.has('eventail') && quick;
    const reach = move.reach * (fan ? T.fanReach : 1);
    const hits = this.enemies
      .filter((e) => {
        if (e.burrow !== 'none' || e.cb?.mutin) return false;
        // La Cambuse : un coup « corps » ou « projection » cueille l'abordeur dans le dos.
        if (this.cambuse.catches(e, move) && Math.abs(e.x - hx) < 4) return true;
        // Un gros gabarit collé à Gaspard reste touchable : seul son centre compte derrière.
        return e.x - hx > -0.7 && e.x - e.def.radius - hx < reach && Math.abs(e.z - hz) < move.width + e.def.radius * 0.5;
      })
      .sort((a, b) => a.x - b.x)
      .slice(0, ram ? 99 : move.targets + (fan ? 1 : 0));
    if (last) {
      // Le couteau planté : onde de choc, gros ralenti.
      this.stageView.shake(0.7);
      this.hitStop = 0.35;
      this.fx.ultimate(move.name);
      if (!sabre && !lele) this.sfx?.shockwave();
      this.pieces.splash('#d8d2c4', new Vector3(this.heroX + 0.8, 0.1, this.heroZ), 1, 2, 14);
    }
    // La petite marée attend que le plateau ait été servi (elle le masquerait).
    if (hit === 0) this.cambuse.onMove(move, this.dashFromOr(hx), reach, hz);
    if (move.smallTide && hit === anims - 1) this.after(1.3, () => this.smallTide());
    // La Grogne d'un coup du lélé se remplit à son dernier impact, même à vide.
    if (move.grogne && hit === anims - 1) this.cambuse.fill(move.grogne);
    if (lele) {
      const word = this.lele.impact(hit, hits.map((e) => ({ x: e.x, y: e.view.centerY(), z: e.z, radius: e.def.radius })));
      if (word) this.fx.number(word.at, word.text, 'miss', word.color);
    }
    if (!hits.length) {
      // L'éclair de la lame au repos traverse tout, même à vide.
      if (sabre) this.sabre.impact(hit, []);
      return;
    }
    if (move.cutsLinks) this.cutLinks(99);
    else if (quick && hit === 0) this.cutLinks(1);
    // Sabre : les vaincus ne tombent qu'après la découpe de toutes les cibles.
    const targets: SabreTarget[] = [];
    const fallen: { e: Enemy; dmg: number; target: SabreTarget }[] = [];
    if (syn && hit === 0) {
      this.fx.combo(`${syn.name} ×${syn.mult}`);
      this.sfx?.combo();
      if (train) this.onSynergy();
    }
    // Coup de fusil : la lame aiguisée par les autres coups se décharge sur un coup lourd.
    let sharp = 1;
    if (t.has('aiguise') && train) {
      if (heavy) {
        sharp = 1 + T.notchBonus * this.notches;
        if (hit === anims - 1) this.notches = 0;
      } else if (hit === 0) this.notches = Math.min(T.notchMax, this.notches + 1);
    }
    const billot = this.billotNow;
    if (billot && hit === 0) this.fx.combo('Le grand billot !');
    const series = t.has('serie') && this.series > 1 ? 1 + T.seriesBonus * (this.series - 1) : 1;

    if (train) this.events.onImpact?.(move.id, share / move.hits);
    let killed = false;
    let critical = false;
    let stunned = false;
    for (const [rank, e] of hits.entries()) {
      if (!this.enemies.includes(e)) continue; // emporté avec son caïd
      const s = e.def.scale ?? 1;
      const at = new Vector3(e.x - e.def.radius * 0.4, e.view.centerY() + 0.5 * s, e.z);
      // Le rapide esquive ce qui n'est pas rapide.
      // … sauf un ultime : on n'esquive pas « Le grand plateau ».
      if (e.def.role === 'rapide' && !quick && !move.ultimate && Math.random() < 0.3) {
        this.fx.number(at, 'Esquive', 'miss');
        this.sfx?.miss();
        continue;
      }
      if (this.inkMiss(!!syn || !train || move.tags.includes('balayage'))) {
        this.fx.number(at, 'Raté !', 'miss');
        this.sfx?.miss();
        continue;
      }
      // La pointe ouvre la carapace avant de frapper.
      if (move.shellNotches && hit === 0) this.breakShell(e, move.shellNotches);
      this.cambuse.onHit(e, move);
      const shelled = (e.shell ?? 0) > 0;
      const big = e.def.role === 'costaud' || e.def.role === 'caid';
      // « Grand plateau » : le dernier impact a son propre multiplicateur.
      const power = move.finalDmg !== undefined && hit === anims - 1 ? move.finalDmg : move.dmg;
      let dmg = this.stats.atk * this.rageDmg * (train ? varietyMul(this.chain.length) : 1) * power * share * (syn?.mult ?? 1) * series * sharp * (this.heroTears > 0 ? 0.8 : 1);
      dmg *= this.moveMul * this.nickMul(e) * this.tk.buffDmg;
      if (big && move.vsBig) dmg *= 1 + move.vsBig;
      if (move.vsStunned && e.stun > 0) dmg *= 1 + move.vsStunned;
      dmg *= 1 + (heavy ? this.stats.heavy ?? 0 : 0) + (quick ? this.stats.quick ?? 0 : 0) + (big ? this.stats.vsBig ?? 0 : 0);
      if (billot) dmg *= T.billotMult;
      if (ram) dmg *= T.ramDmg;
      if (rank >= move.targets) dmg *= T.extraTarget; // cible gagnée par un talent
      if (t.has('billot') && heavy && (e.stun > 0 || (e.broken ?? 0) > 0)) dmg *= T.billotBonus;
      if (t.has('sonne') && e.stun > 0) dmg *= T.dazed;
      if (t.has('entaille') && quick) {
        dmg *= 1 + T.cutBonus * (e.cuts ?? 0);
        e.cuts = Math.min(T.cutMax, (e.cuts ?? 0) + 1);
      }
      const sauced = this.duo.mods(e.id);
      const crit = !this.blinded && ((move.lastCrit && hit === anims - 1) || syn?.crit || (this.heroTears <= 0 && (this.sureCrit || Math.random() < this.stats.crit + (move.crit ?? 0) + (sauced?.critBonus ?? 0))));
      if (crit) dmg *= this.stats.critMul + (heavy && t.has('trancheNette') ? T.heavyCritMul : 0);
      let kind: 'dmg' | 'crit' | 'guard' = crit ? 'crit' : 'dmg';
      // Les gros gabarits encaissent : seuls les coups lourds brisent leur garde.
      // Une carapace debout remplace la garde par sa propre réduction.
      if (shelled) {
        const mul = this.shellMul(e, move, !!crit);
        dmg *= mul;
        if (mul < 1 && !crit) kind = 'guard';
      } else if (big && !heavy) {
        const guard = 1 - (1 - (e.def.role === 'caid' ? 0.75 : 0.6)) * (sauced?.guardKeep ?? 1) * this.team.guardKeep(e.id);
        dmg *= e.broken ? 1 - (1 - guard) * T.brokenGuard : guard;
        if (!crit) kind = 'guard';
      }
      if (big && heavy && t.has('desossage')) {
        if (!e.broken) this.fx.number(at.add(new Vector3(0, 0.5, 0)), 'Garde brisée', 'miss');
        e.broken = T.brokenS;
      }
      if (this.shielded(e) && !billot) dmg *= 0.7;
      dmg *= this.tk.mul((c) => this.talentCond(c, e, move, !!syn, !!crit));
      // Peut briser un caramel (éclats sur les voisins) ou enflammer le gras.
      dmg *= this.team.gaspardHit(e.id, move.tags, !!crit, hit > 0);
      if (!this.enemies.includes(e)) continue;
      dmg = Math.max(1, Math.round(dmg));
      e.hp -= dmg;
      // « Le grand plateau » : personne ne tombe avant la dernière découpe, pour que
      // tout le monde finisse dressé sur le plateau.
      if (move.finalDmg !== undefined && hit < anims - 1) e.hp = Math.max(1, e.hp);
      this.fx.number(at, fmt(dmg), kind);
      if (kind === 'guard') this.sfx?.guard();
      else this.sfx?.hit(e.def.matter, !!crit || heavy);
      critical ||= !!crit;
      const boss = e.def.role === 'caid';
      // Étourdissement : du coup lui-même, du grand billot ou de la tête dure.
      let stun = move.stun ?? 0;
      if (billot) stun = Math.max(stun, T.billotStun);
      if (this.headNow) stun = Math.max(stun, T.headStunS);
      if (stun && e.hp > 0) {
        if (e.stun <= 0) {
          this.fx.number(at.add(new Vector3(0, 0.4, 0)), 'Étourdi', 'miss');
          stunned = true;
        }
        e.stun = Math.max(e.stun, boss ? stun * 0.4 : stun);
      }
      if (move.burn && e.hp > 0) {
        if (!e.burn) this.fx.number(at.add(new Vector3(0, 0.3, 0)), 'Ça brûle !', 'miss');
        e.burn = { t: move.burnS ?? 3, dps: this.stats.atk * this.rageDmg * move.burn * share, tick: 0.5 };
      }
      if (move.nick && e.hp > 0) {
        const had = e.nicked && e.nicked.until > this.time ? e.nicked.bonus : 0;
        e.nicked = { bonus: Math.min(move.nick.max, had + move.nick.perHit * share), until: this.time + move.nick.duration };
      }
      let target: SabreTarget | null = null;
      if (sabre) {
        target = {
          root: e.view.root, center: new Vector3(e.x, e.view.centerY(), e.z), radius: e.def.radius,
          flesh: e.def.flesh, skin: e.def.skin, dead: e.hp <= 0,
        };
        targets.push(target);
      }
      if (e.hp <= 0) {
        killed = true;
        if (target) fallen.push({ e, dmg, target });
        else {
          this.kill(e, cutOf(move.id));
          if (heavy && t.has('decoupe')) this.cleave(e.x, e.z, dmg * T.cleave);
        }
      } else {
        e.view.hurt(!!crit);
        this.pieces.splash(e.def.juice, new Vector3(e.x - e.def.radius * 0.6, e.view.centerY(), e.z), 1, boss ? 2 : 1);
        if (boss) this.checkPhase(e);
      }
    }
    if (sabre) {
      // Avant de retirer les vues : les effets photographient les cibles.
      for (const e of hits) this.team.release(e.id);
      const sliced = this.sabre.impact(hit, targets);
      // Le caïd en dernier : sa chute emporte tous ceux qui restent.
      fallen.sort((a, b) => Number(a.e.def.role === 'caid') - Number(b.e.def.role === 'caid'));
      for (const f of fallen) {
        if (!this.enemies.includes(f.e)) continue;
        this.kill(f.e, cutOf(move.id), sliced.has(f.target));
        if (heavy && t.has('decoupe')) this.cleave(f.e.x, f.e.z, f.dmg * T.cleave);
      }
    }
    if (stunned && t.has('souffle')) this.healHero(T.breathS);
    if (train && hit === 0) {
      this.tk.fire('move');
      for (const tag of ['lourd', 'rapide', 'corps'] as const) if (move.tags.includes(tag)) this.tk.fire(tag);
      if (syn) this.tk.fire('synergy');
    }
    if (critical) this.tk.fire('crit');
    if (stunned) this.tk.fire('stun');
    if (!last) {
      this.hitStop = Math.max(this.hitStop, killed ? 0.09 : heavy ? 0.06 : 0.04);
      this.stageView.shake((killed ? 0.16 : 0.07) + (critical ? 0.14 : 0));
    }
  }

  private dashFromOr(x: number): number {
    return Math.min(x, this.heroX);
  }

  /** Une condition de bonus de talent est-elle vraie pour ce coup sur cette cible ? */
  private talentCond(c: Cond, e: Enemy, move: MoveDef, syn: boolean, crit: boolean): boolean {
    switch (c) {
      case 'lourd': case 'rapide': case 'corps': return move.tags.includes(c);
      case 'boss': return e.def.role === 'caid';
      case 'big': return e.def.role === 'caid' || e.def.role === 'costaud';
      case 'stunned': return e.stun > 0;
      case 'low': return e.hp < e.maxHp * 0.3;
      case 'healthy': return e.hp > e.maxHp * 0.8;
      case 'synergy': return syn;
      case 'crit': return crit;
      case 'hurtHero': return this.hpRatio < 0.5;
      case 'farm': return !this.autoAdvance;
      case 'crowd': return this.enemies.length >= 3;
      case 'sauced': return !!this.duo.mods(e.id)?.sauces.length;
      case 'duo': return this.duo.active;
      default: return false;
    }
  }

  /** La cible d'un effet de talent : celle de Gaspard, sinon la plus proche. */
  private talentTarget(): Enemy | null {
    const list = this.enemies.filter((e) => e.burrow === 'none' && !e.cb?.mutin && e.x - this.heroX < 8);
    return list.find((e) => e.id === this.heroTarget) ?? list.sort((a, b) => a.x - b.x)[0] ?? null;
  }

  /** Effet d'un talent sur le terrain (`tk` le déclenche, un instant après sa cause). */
  private talentAct(a: WorldAct, rank: number, name: string): void {
    if (this.ko > 0) return;
    const atk = this.stats.atk * this.tk.buffDmg;
    const t = this.talentTarget();
    const tag = (at: Vector3) => this.fx.number(at, name, 'loot', '#ffd46a');
    const head = () => new Vector3(this.heroX + 0.3, 2.7, this.heroZ);
    switch (a.a) {
      case 'zone': {
        if (!t) return;
        this.stageView.shake(0.2);
        tag(head());
        for (let i = 0; i < 6; i++) this.pieces.splash('#e8f4f0', new Vector3(this.heroX + 0.6 * i, 1, this.heroZ + (Math.random() - 0.5) * 2), 1, 1.6, 3);
        // Ce que l'effet fauche ne relance pas d'effet (volée → vaincu → volée…).
        this.tk.quiet(() => this.damageZone(this.heroX - 0.7, this.heroX + 4, this.heroZ, 2.4, atk * a.x * rank));
        break;
      }
      case 'splash': {
        if (!t) return;
        const { x, z } = t;
        tag(new Vector3(x, 2.3, z));
        this.pieces.splash('#ffd46a', new Vector3(x, 1, z), -1, 1.8, 10);
        this.tk.quiet(() => this.damageZone(x - 1.6, x + 1.6, z, 1.4, atk * a.x * rank));
        break;
      }
      case 'stun': {
        const list = a.all ? this.enemies.filter((e) => e.burrow === 'none' && !e.cb?.mutin) : t ? [t] : [];
        if (!list.length) return;
        tag(head());
        for (const e of list) {
          e.stun = Math.max(e.stun, a.s * rank * (e.def.role === 'caid' ? 0.4 : 1));
          this.fx.number(new Vector3(e.x, e.view.centerY() + 0.9, e.z), 'Étourdi', 'miss');
        }
        break;
      }
      case 'heal':
      case 'ally':
        if (this.heroHp >= this.stats.maxHp) return;
        tag(head());
        this.healHero(a.s * rank);
        break;
      case 'hasten':
        tag(head());
        this.abilities?.hasten(a.s * rank);
        break;
      case 'block':
        tag(head());
        this.duo.block(a.s * rank);
        break;
      case 'burn': {
        const list = this.inZone(this.heroX - 0.7, this.heroX + 5, this.heroZ, 2.6);
        if (!list.length) return;
        tag(head());
        for (const e of list) e.burn = { t: a.s, dps: atk * a.x * rank, tick: 0.5 };
        break;
      }
      case 'break':
        if (!t) return;
        tag(new Vector3(t.x, t.view.centerY() + 1.1, t.z));
        this.breakShell(t, a.n * rank);
        if (t.def.role === 'caid' || t.def.role === 'costaud') t.broken = T.brokenS;
        this.sfx?.guard();
        break;
      case 'loot':
        tag(head());
        this.events.onTalentLoot?.(a.x * rank);
        break;
    }
  }

  /** Découpe en chaîne : les éclats d'un KO lourd frappent le plus proche voisin. */
  private cleave(x: number, z: number, dmg: number): void {
    const near = this.enemies
      .filter((e) => e.burrow === 'none' && !e.cb?.mutin && Math.hypot(e.x - x, e.z - z) < 2.6)
      .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    if (!near) return;
    const d = Math.max(1, Math.round(dmg * this.nickMul(near)));
    near.hp -= d;
    this.fx.number(new Vector3(near.x, near.view.centerY() + 0.5 * (near.def.scale ?? 1), near.z), fmt(d), 'dmg', '#ff8a6a');
    if (near.hp <= 0) this.kill(near, 'des');
    else if (near.def.role === 'caid') this.checkPhase(near);
  }

  /** Brûlures (chalumeau) : dégâts toutes les demi-secondes, sans garde ni esquive. */
  private updateBurns(dt: number): void {
    for (const e of [...this.enemies]) {
      const b = e.burn;
      if (!b || e.burrow !== 'none' || !this.enemies.includes(e)) continue;
      b.t -= dt;
      b.tick -= dt;
      if (Math.random() < dt * 7) this.pieces.splash(Math.random() < 0.5 ? '#ff7a2a' : '#ffd34d', new Vector3(e.x, e.view.centerY() + 0.2, e.z), Math.random() < 0.5 ? 1 : -1, 0.8, 1);
      if (b.tick <= 0) {
        b.tick += 0.5;
        const dmg = Math.max(1, Math.round(b.dps * 0.5 * this.nickMul(e) * (e.shell ? SHELL.burn : 1) * (this.duo.mods(e.id)?.taken ?? 1)));
        e.hp -= dmg;
        this.fx.number(new Vector3(e.x, e.view.centerY() + 0.5 * (e.def.scale ?? 1), e.z), fmt(dmg), 'dmg', '#ff9a3c');
        if (e.hp <= 0) {
          this.kill(e, 'des');
          continue;
        }
        if (e.def.role === 'caid') this.checkPhase(e);
      }
      if (b.t <= 0) e.burn = undefined;
    }
  }

  private kill(e: Enemy, cut: 'tranches' | 'julienne' | 'des', sliced = false): void {
    if (!this.enemies.includes(e)) return;
    // Ce qu'un héros avait posé sur lui peut l'achever au passage (réactions).
    for (const a of this.team.allies) {
      a.foeDies?.(e.id);
      if (!this.enemies.includes(e)) return;
    }
    const boss = e.def.role === 'caid';
    this.sfx?.cut(e.def.matter);
    // Déjà séparé en tranches par le sabre : pas de morceaux en double, le jus seul.
    if (sliced) this.pieces.splash(e.def.juice, new Vector3(e.x, e.view.centerY(), e.z), 1, boss ? 2.2 : 1.2, 10);
    else this.pieces.burst(e.def, cut, new Vector3(e.x, e.view.centerY(), e.z), 1, boss ? 2.2 : e.def.role === 'costaud' ? 1.4 : 1);
    e.view.dispose();
    this.enemies.splice(this.enemies.indexOf(e), 1);
    this.lastKillPos.set(e.x, e.view.centerY() + 0.4, e.z);
    this.events.onKill?.(e.def, this.stage);
    this.cambuse.onKill(e);
    this.tk.fire('kill');
    this.team.talentEvent('kill');
    if (boss) {
      this.stageView.shake(0.5);
      this.hitStop = Math.max(this.hitStop, 0.25);
      this.slowMo = 0.7;
      // Les sbires restants n'y survivent pas : découpés dans la foulée.
      for (const o of [...this.enemies]) {
        this.team.release(o.id);
        this.sfx?.cut(o.def.matter);
        this.pieces.burst(o.def, 'des', new Vector3(o.x, o.view.centerY(), o.z), 1, 1);
        o.view.dispose();
        this.lastKillPos.set(o.x, o.view.centerY() + 0.4, o.z);
        this.events.onKill?.(o.def, this.stage);
      }
      this.enemies = [];
    }
    // Il ne reste qu'un mutin : il se rend (et la vague est finie).
    const last = this.enemies.length === 1 && this.enemies[0].cb?.mutin ? this.enemies[0] : null;
    if (last) return this.kill(last, cut);
    if (this.enemies.length === 0) this.waveCleared(boss);
    else if (!boss && Math.random() < 0.05 * LINES[this.style.tone].chatter) this.say(pick(LINES[this.style.tone].kill), 1.8);
  }

  private waveCleared(boss: boolean): void {
    this.cambuse.waveCleared(boss);
    if (boss) {
      const done = this.stage;
      this.failures = 0;
      this.events.onStageClear?.(done);
      if (!this.team.victory()) this.say(pick(LINES[this.style.tone].stageClear));
      const pose = this.style.victory;
      if (pose) {
        this.after(0.5, () => {
          if (this.ko > 0) return;
          this.posing = pose;
          this.hero.play(pose);
          this.after(VICTORY_HOLD, () => this.endPose());
        });
      }
      this.notches = this.heavyCount = this.series = this.synCount = 0;
      this.bounced = false;
      this.stage = this.nextStage(done);
      this.family = familyOf(this.stage);
      this.wave = 1;
      this.heroHp = this.stats.maxHp;
      this.spawnIn = 3;
      this.resetRegion();
      this.team.reset();
      // Les dernières tranches ont le temps d'être admirées, puis on range le sabre.
      this.after(2.8, () => this.sabre.clear());
      return;
    }
    this.after(0.45, () => {
      // Le plus souvent un haussement d'épaules ; parfois l'attitude de repos choisie.
      if (!this.hero.busy && this.enemies.length === 0 && this.ko <= 0) this.hero.play(Math.random() < 0.3 ? this.style.idle : 'shrug');
    });
    if (this.wave >= WAVES_PER_STAGE - 1 && !this.autoAdvance) {
      this.wave = 1; // farm : on boucle sur le stage sans affronter le caïd
      if (this.retryIn > 0 && --this.retryIn === 0) this.setAutoAdvance(true); // assez farmé : revanche
    } else {
      this.wave++;
    }
    this.spawnIn = 1.4;
  }

  // --- Points d'accroche des capacités (game/abilities.ts) ---------------------

  get hpRatio(): number {
    return this.heroHp / this.stats.maxHp;
  }

  /** Ce que les barres de vie affichent en plus des PV (ui/healthbar.ts). */
  get hudState() {
    return { slow: this.heroSlow > 0, root: this.heroRoot > 0, tears: this.heroTears > 0, bossMarks: PHASE_MARKS[this.family.phases.length - 1] ?? [] };
  }

  setRage(dmg: number, rate: number): void {
    this.hero.rate = (this.hero.rate / this.rageRate) * rate;
    this.rageDmg = dmg;
    this.rageRate = rate;
  }

  /** Soin immédiat, en secondes de Récupération, avec les PV rendus affichés. */
  healHero(seconds: number): void {
    const before = this.heroHp;
    this.regenHero(seconds);
    this.fx.number(new Vector3(this.heroX, 2.3, this.heroZ), `+${fmt(Math.max(1, Math.round(this.heroHp - before)))}`, 'heal');
  }

  regenHero(seconds: number): void {
    this.heroHp = Math.min(this.stats.maxHp, this.heroHp + this.stats.regen * seconds);
  }

  quip(text: string, dur?: number): void {
    this.say(text, dur);
  }

  private inZone(x0: number, x1: number, z: number, halfW: number): Enemy[] {
    return this.enemies.filter(
      (e) => e.burrow === 'none' && !e.cb?.mutin && e.x + e.def.radius > x0 && e.x - e.def.radius < x1 && Math.abs(e.z - z) < halfW + e.def.radius * 0.5,
    );
  }

  countIn(x0: number, x1: number, z: number, halfW: number): { n: number; caid: boolean } {
    const list = this.inZone(x0, x1, z, halfW);
    return { n: list.length, caid: list.some((e) => e.def.role === 'caid') };
  }

  /** Dégâts de zone (flammes) : ni esquive, ni garde, ni critique. */
  damageZone(x0: number, x1: number, z: number, halfW: number, dmg: number): boolean {
    const hits = this.inZone(x0, x1, z, halfW);
    for (const e of hits) {
      if (!this.enemies.includes(e)) continue;
      const d = Math.max(1, Math.round(dmg * this.rageDmg * this.nickMul(e) * (this.shielded(e) ? 0.7 : 1) * (e.shell ? SHELL.burn : 1) * (this.duo.mods(e.id)?.taken ?? 1)));
      e.hp -= d;
      this.fx.number(new Vector3(e.x, e.view.centerY() + 0.5 * (e.def.scale ?? 1), e.z), fmt(d), 'dmg');
      if (e.hp <= 0) this.kill(e, 'des');
      else {
        e.view.hurt(false);
        if (e.def.role === 'caid') this.checkPhase(e);
      }
    }
    return hits.length > 0;
  }

  /** « Service ! » : l'animation et les impacts du coup ultime, sur tout ce qui est à portée. */
  ultimate(dmg: number[]): boolean {
    if (this.ko > 0 || this.heroRoot > 0 || this.hero.currentAction === 'service') return false;
    const base = MOVES.service;
    this.bossIntro = false;
    this.hero.rate = this.stats.rate * this.rageRate;
    this.hero.play('service', (i) => {
      // « Service ! » fait sauter tous les crans à portée.
      if (i === 0) for (const e of this.inZone(this.heroX - 0.7, this.heroX + 5, this.heroZ, 2.6)) this.breakShell(e, 99);
      // La capacité ne fait pas monter la maîtrise.
      this.strike({ ...base, name: 'Service !', dmg: dmg[i] ?? dmg[0], reach: 5, width: 2.6, targets: 99 }, i, base.hits, false);
    });
    return true;
  }

  // --- Échec : KO, repli d'un stage, mode farm --------------------------------

  private heroDamage(dmg: number, shake = 0.06, push = 0): void {
    if (this.ko > 0) return;
    const leather = !this.talents.has('cuir') ? 1 : 1 - (this.leather > 0 ? T.leatherReduc : T.leatherBase);
    const reduc = Math.min(0.5, (this.stats.reduc ?? 0) + armorReduction(this.stats.armor ?? 0, levelOf(this.stage)));
    const d = Math.max(1, Math.round(dmg * (1 - reduc) * leather * this.tk.buffTaken));
    this.heroHp -= d;
    this.sfx?.hurt();
    this.fx.number(new Vector3(this.heroX, 2.1, this.heroZ), `-${fmt(d)}`, 'hurt');
    this.hero.hurtFlash();
    this.stageView.shake(shake);
    if (push) this.heroX -= push;
    if (this.heroHp > 0) {
      this.tk.fire('hurt');
      if (this.hpRatio < 0.35) this.tk.fire('lowhp');
    }
    if (this.heroHp <= 0 && this.talents.has('videur') && !this.bounced) {
      // Videur : il reste debout et tout le monde est sonné.
      this.bounced = true;
      this.heroHp = Math.min(this.stats.maxHp, Math.max(1, this.stats.regen * T.bouncerS));
      for (const e of this.enemies) {
        e.stun = Math.max(e.stun, T.bouncerStun);
      }
      this.stageView.shake(0.6);
      this.fx.combo('Videur !');
      return;
    }
    if (this.heroHp <= 0) {
      this.heroHp = 0;
      this.ko = 2.8;
      this.abilities?.clear();
      this.sabre.clear();
      this.resetRegion();
      this.hero.play('ko');
      this.stageView.shake(0.4);
      const sec = this.family.region === 2;
      if (sec) this.blague('echec');
      if (!this.team.defeat() && !sec) this.say(pick(LINES[this.style.tone].failure), 2.6);
    } else if (!this.hero.busy) {
      this.hero.play('hit');
    }
  }

  private recover(): void {
    const from = this.stage;
    // Le repli reste dans le restaurant et la version : à la première étape, on farme sur place.
    const back = placeOf(this.stage).step > 1 ? this.stage - 1 : this.stage;
    this.events.onFailure?.(from, back);
    this.failures++;
    // Un farm choisi par le joueur reste un farm.
    const chosen = !this.autoAdvance && !this.retrying;
    this.setAutoAdvance(false, chosen ? 0 : Math.min(4, this.failures));
    this.hero.stop();
    this.startStage(back);
    this.hero.play('shrug');
    if (back !== from) this.after(1.2, () => this.say(pick(LINES[this.style.tone].farm), 2.4));
  }

  // --- Ennemis ----------------------------------------------------------------

  private place(e: Enemy): void {
    const s = e.def.scale ?? 1;
    // « Gonflé » : il décolle de quelques centimètres, sans bouger de place.
    const lift = this.duo.mods(e.id)?.lifted ? 0.12 + Math.sin(this.time * 6 + e.id) * 0.03 : 0;
    e.view.root.position.set(e.x, lift + (this.cambuse.lift(e)) - e.sink * (e.def.legLen + 2.6) * s, e.z);
  }

  private updateEnemy(e: Enemy, dt: number): void {
    const d = e.def;
    const v = e.view;
    const sauced = this.duo.mods(e.id);
    e.cd -= dt * (sauced?.attack ?? 1);
    if (e.broken) e.broken = Math.max(0, e.broken - dt);

    if (e.vuln) e.vuln = Math.max(0, e.vuln - dt);
    // Emporté par la marée.
    if (e.carry) {
      const k = Math.min(e.carry, dt * 8);
      e.x -= k;
      e.carry -= k;
    }
    // Anti-blocage : la carapace s'use au contact.
    if (e.shell && e.x - d.radius - this.heroX < 2.5) {
      e.wear = (e.wear ?? 0) + dt;
      if (e.wear >= SHELL.wear) {
        e.wear = 0;
        this.breakShell(e, 1);
      }
    }
    if (e.burrow === 'air') {
      this.cambuse.flight(e, dt);
      this.place(e);
      v.update(dt);
      return;
    }
    if (e.burrow !== 'none') {
      this.updateBurrow(e, dt);
      this.place(e);
      v.update(dt);
      return;
    }
    if (e.stun > 0) {
      // Étourdi : ne bouge plus, ne frappe plus, titube.
      e.stun -= dt;
      v.moving = 0;
      if (e.kb > 0) {
        const k = Math.min(e.kb, dt * 7);
        e.x += k;
        e.kb -= k;
      }
      e.view.root.rotation.z = Math.sin(this.time * 14) * 0.08;
      this.place(e);
      v.update(dt);
      if (e.stun <= 0) e.view.root.rotation.z = 0;
      return;
    }
    // Figé dans le caramel : ni geste ni déplacement.
    if (sauced && sauced.move === 0 && sauced.attack === 0) {
      v.moving = 0;
      this.place(e);
      v.update(0);
      return;
    }
    if (this.cambuse.override(e, dt)) {
      this.place(e);
      v.update(dt);
      return;
    }
    if (e.special) {
      if (this.updateSpecial(e, dt)) {
        this.place(e);
        v.update(dt);
        return;
      }
    }

    // Jetons de mêlée : seuls les plus proches engagent, les autres tournent autour.
    const melee = d.role === 'sbire' || d.role === 'rapide' || d.role === 'costaud' || d.role === 'caid';
    let wantX = this.heroX + d.reach + d.radius;
    let wantZ = this.heroZ;
    if (melee) {
      const order = this.enemies
        .filter((o) => o.burrow === 'none' && !this.cambuse.busy(o) && !this.preyOf(o) && ['sbire', 'rapide', 'costaud', 'caid'].includes(o.def.role))
        .sort((a, b) => a.x - b.x);
      const rank = order.indexOf(e);
      if (rank >= MELEE_TOKENS) wantX += 1.8 + (rank - MELEE_TOKENS) * 0.6;
      wantZ = this.heroZ + (rank % 2 === 0 ? 1 : -1) * Math.ceil(rank / 2) * 0.6;
      if (d.role === 'rapide' && e.cd > d.cooldown * 0.5) wantX += 1.4; // entre, frappe, ressort
    } else if (d.role === 'tireur') {
      wantZ = e.z;
    } else if (d.role === 'soutien') {
      const front = this.enemies.filter((o) => o !== e && o.def.role !== 'soutien').sort((a, b) => a.x - b.x)[0];
      if (front) {
        wantX = front.x + front.def.radius + 1.0;
        wantZ = front.z;
      }
    }
    // Retourné contre un allié : il va vers lui, de son côté.
    const prey = this.preyOf(e)?.position;
    if (prey) {
      const side = e.x >= prey.x ? 1 : -1;
      wantX = prey.x + side * (d.role === 'tireur' ? Math.max(0.6, Math.abs(e.x - prey.x)) : d.reach * 0.7 + d.radius);
      wantZ = d.role === 'tireur' ? e.z : prey.z;
      if (e.prey) {
        e.view.root.rotation.y = side > 0 ? Math.PI - 0.85 : -0.85;
        e.prey.turned = true;
      }
    }
    wantZ = Math.max(FLOOR_Z_MIN + d.radius * 0.5, Math.min(FLOOR_Z_MAX - d.radius * 0.5, wantZ));

    if (e.kb > 0) {
      const k = Math.min(e.kb, dt * 7);
      e.x += k;
      e.kb -= k;
    }
    let dx = wantX - e.x;
    const dz = wantZ - e.z;
    // Au contact, la mêlée ne recule pas devant Gaspard (sauf le rapide, qui harcèle).
    const engagedMelee = !prey && melee && d.role !== 'rapide' && e.x - d.radius - this.heroX < d.reach + 0.7;
    // … sauf s'il le chevauche ou s'est retrouvé derrière : il reprend sa place devant.
    if (engagedMelee && dx > 0 && e.x - d.radius - this.heroX > 0.1) dx = 0;
    // Tireurs et soutiens cessent de fuir quand Gaspard est sur eux : sinon il frappe
    // toujours dans le vide et la vague ne finit jamais.
    const gapNow = e.x - d.radius - this.heroX;
    if (!melee && dx > 0 && gapNow > 0.1 && gapNow < 3) dx = 0;
    const dist = Math.hypot(dx, dz);
    const pace = sauced?.move ?? 1;
    if (!v.attacking && e.kb <= 0 && dist > 0.12 && pace > 0) {
      if (sauced?.slippery) this.duo.step(e.id); // gras au sol : il tombe
      // Anti-blocage : distancé par les charges de Gaspard, un ennemi resté derrière lui
      // (donc hors d'atteinte) revient en courant au lieu de traîner jusqu'à `WAVE_LIMIT`.
      const behind = !prey && e.x - d.radius < this.heroX - 0.3;
      const sp = Math.max(d.speed * e.spdMul * pace * Math.min(1, dist + 0.3), behind ? 7 : 0);
      e.x += (dx / dist) * sp * dt;
      e.z += (dz / dist) * sp * dt;
      v.moving = Math.min(1, sp / Math.max(0.5, d.speed));
    } else {
      v.moving = 0;
    }

    const inPlace = Math.abs(e.x - wantX) < 0.6 && e.x - this.heroX < 14;
    const tokenOk = !!prey || !melee || e.x - d.radius - this.heroX < d.reach + 0.7;
    if (e.cd <= 0 && inPlace && tokenOk && !v.busy) {
      e.cd = d.cooldown * (0.8 + Math.random() * 0.4);
      v.attack(() => this.enemyStrike(e));
    }
    this.place(e);
    v.update(dt);
    // Pas lourds : un peu de poussière sous les costauds et les caïds.
    if (v.footfall) this.pieces.dust(new Vector3(e.x + 0.1, 0.08, e.z), d.radius);
  }

  private enemyStrike(e: Enemy, soft = true): void {
    const d = e.def;
    // Ramolli par la Rondelle Ricochet : ce coup porte moins fort.
    const weak = soft ? this.duo.mods(e.id)?.weak ?? 0 : 0;
    if (weak && d.role !== 'soutien') {
      const dmg = e.dmg;
      e.dmg = dmg * (1 - weak);
      this.enemyStrike(e, false);
      e.dmg = dmg;
      return;
    }
    if (d.role !== 'soutien' && (e.blindUntil ?? 0) > this.time) {
      e.blindUntil = 0;
      this.fx.number(new Vector3(e.x - d.radius, e.view.centerY() + 0.5, e.z), 'À côté !', 'miss');
      return;
    }
    if (e.weak && e.weak.until > this.time) {
      // Affaibli : ce coup-ci seulement, ses dégâts sont rabaissés.
      const { k, until } = e.weak;
      const dmg = e.dmg;
      e.weak = undefined;
      e.dmg = dmg * (1 - k);
      this.enemyStrike(e, false);
      e.dmg *= dmg / (dmg * (1 - k));
      e.weak = { k, until };
      return;
    }
    // « Enfumé » : il frappe à côté une fois sur quatre.
    const miss = this.duo.mods(e.id)?.miss ?? 0;
    if (miss && d.role !== 'soutien' && Math.random() < miss) {
      this.fx.number(new Vector3(e.x - d.radius, e.view.centerY() + 0.5, e.z), 'À côté !', 'miss');
      return;
    }
    if (this.strikeAlly(e)) return;
    if (this.cambuse.strike(e)) return;
    this.cambuse.echo(e);
    if (d.role === 'tireur') {
      this.fire(e);
      return;
    }
    if (d.role === 'soutien' && this.family.gas) {
      // Gaz lacrymal : Gaspard pleure, frappe moins fort et ne fait plus de critique.
      if (Math.abs(e.x - this.heroX) < 5) {
        if (this.heroTears <= 0) this.fx.number(new Vector3(this.heroX, 2.4, this.heroZ), 'Larmes !', 'miss');
        this.heroTears = 4;
        this.pieces.splash('#d8e8b0', new Vector3(this.heroX, 1.9, this.heroZ), -1, 1.4, 8);
      }
      return;
    }
    if (d.role === 'soutien') {
      // Soigne les alliés proches.
      // Anti-blocage : passé 30 s de vague, le soutien s'essouffle (plus rien à 60 s).
      // Sinon ses soins peuvent tenir jusqu'à `WAVE_LIMIT`, compté comme un échec.
      const tired = Math.max(0, 1 - Math.max(0, this.waveT - 30) / 30);
      for (const o of this.enemies) {
        if (tired <= 0 || o.hp >= o.maxHp || (o.noHealUntil ?? 0) > this.time || Math.hypot(o.x - e.x, o.z - e.z) > 3) continue;
        const heal = Math.round(o.maxHp * 0.15 * tired * (this.duo.mods(e.id)?.heal ?? 1) * (this.duo.mods(o.id)?.heal ?? 1));
        o.hp = Math.min(o.maxHp, o.hp + heal);
        const s = o.def.scale ?? 1;
        this.fx.number(new Vector3(o.x, o.view.centerY() + 0.6 * s, o.z), `+${fmt(heal)}`, 'heal');
      }
      return;
    }
    const gap = e.x - d.radius - this.heroX;
    if (gap < d.reach + 0.6 && Math.abs(e.z - this.heroZ) < 1 + d.radius * 0.5) {
      const heavy = d.role === 'caid' || d.role === 'costaud';
      this.heroDamage(e.dmg, d.role === 'caid' ? 0.35 : heavy ? 0.2 : 0.06, heavy ? 0.5 : 0);
    }
  }

  // --- Mêlée contre un allié (game/team.ts, « Cibles et dégâts ») --------------

  private claim(e: Enemy, ally: Ally, share: number, slap?: number): void {
    e.prey = { ally, share, slap };
  }

  private unclaim(e: Enemy): void {
    if (e.prey?.turned) e.view.root.rotation.y = Math.PI - 0.85;
    e.prey = undefined;
  }

  /** L'allié vers qui il s'est tourné tout entier (réclamé à 100 %, et debout). */
  private preyOf(e: Enemy): Ally | null {
    const p = e.prey;
    if (!p) return null;
    // Anti-blocage : resté derrière Gaspard (hors de sa portée), il lâche l'allié et revient,
    // sinon la vague ne finirait jamais.
    const stuck = e.x - e.def.radius < this.heroX - 0.3;
    if (!stuck && p.share >= 1 && p.slap === undefined && p.ally.standing) return p.ally;
    if (p.turned && (stuck || !p.ally.standing)) {
      e.view.root.rotation.y = Math.PI - 0.85;
      p.turned = false;
    }
    return null;
  }

  /** Vrai : ce coup était pour un allié (le porter, ou le manquer). */
  private strikeAlly(e: Enemy): boolean {
    const p = e.prey;
    const d = e.def;
    if (!p || !p.ally.standing || d.role === 'soutien' || e.x - d.radius < this.heroX - 0.3) return false;
    const at = p.ally.position;
    const gap = Math.abs(e.x - at.x) - d.radius;
    if (p.slap !== undefined) {
      // Tireur collé : il ne peut plus tirer, il gifle.
      if (gap >= 1.2) return false;
      p.ally.hurt(e.dmg * p.slap, undefined, { from: 'gifle', foe: e.id });
      return true;
    }
    if (p.share < 1) {
      if (Math.random() >= p.share) return false;
      this.fx.number(new Vector3(e.x, e.view.centerY() + 1.2, e.z), '!', 'miss', '#ffd34d');
    } else if (d.role === 'tireur') return false;
    else if (gap > d.reach + 0.6) return true;
    p.ally.hurt(e.dmg, undefined, { from: 'contact', heavy: d.role === 'caid' || d.role === 'costaud', foe: e.id });
    return true;
  }

  // --- Caïds : phases spéciales ------------------------------------------------

  /** Passe à la phase suivante quand les PV franchissent un seuil (50 %, ou 66 % et 33 %). */
  private checkPhase(e: Enemy): void {
    const phases = this.family.phases;
    const th = PHASE_MARKS[phases.length - 1] ?? [];
    const k = e.phase - 1;
    if (k >= phases.length || e.hp >= e.maxHp * th[k]) return;
    e.phase++;
    e.view.setStage(e.phase - 1);
    e.special = phases[k];
    this.sfx?.bossPhase();
    e.specialCd = 0.8;
    this.fx.combo(`${e.def.name} s'énerve !`);
    this.stageView.shake(0.3);
    if (e.special === 'shrink') {
      // Une couche de moins : plus petit, plus rapide.
      e.view.root.scaling.scaleInPlace(0.8);
      e.spdMul = 1.7;
      e.def = { ...e.def, cooldown: e.def.cooldown * 0.6, scale: (e.def.scale ?? 1) * 0.8 };
      this.pieces.splash(this.family.region ? e.def.juice : '#c9842e', new Vector3(e.x, 1.5, e.z), 1, 2.5, 16);
    }
    if (e.special === 'tide') e.specialCd = 2;
  }

  /** Cri d'une phase : texte et couleur propres au caïd, sinon ceux de la phase. */
  private cry(at: Vector3, text: string): void {
    const c = this.family.cry;
    this.fx.number(at, c?.text ?? text, 'miss', c?.color);
  }

  /** Comportement spécial du caïd. Renvoie true s'il remplace le comportement normal. */
  private updateSpecial(e: Enemy, dt: number): boolean {
    e.specialCd -= dt;
    const dx = e.x - this.heroX;
    const near = (r: number) => Math.abs(dx) < r && Math.abs(e.z - this.heroZ) < 1.6;
    const at = new Vector3(this.heroX, 2.4, this.heroZ);
    switch (e.special) {
      case 'burrow':
        if (e.specialCd <= 0 && !e.view.busy) {
          e.burrow = 'down';
          e.burrowT = 0;
          e.specialCd = 7;
        }
        return false;
      case 'summon':
        if (e.specialCd <= 0 && this.enemies.length < 6) {
          e.specialCd = 7;
          this.cry(new Vector3(e.x, 3, e.z), 'Renforts !');
          for (let i = 0; i < 2; i++) {
            // La Passe appelle dans les familles de SA région.
            const add = this.makeEnemy(enemyFor(this.family, i ? 'rapide' : 'sbire'), e.x + 1.5 + i, e.z + (i ? 0.8 : -0.8));
            this.enemies.push(add);
          }
        }
        return false;
      case 'puddle':
        if (e.specialCd <= 0) {
          e.specialCd = 8;
          this.heroSlow = 5;
          this.sfx?.splash();
          this.cry(at, 'Sol glissant !');
          this.pieces.splash(e.def.juice, new Vector3(this.heroX + 0.5, 0.3, this.heroZ), -1, 3, 22);
          this.stageView.shake(0.3);
        }
        return false;
      case 'burn':
        // Aura de feu : brûle Gaspard s'il reste collé.
        if (Math.random() < dt * 8) this.pieces.splash(Math.random() < 0.5 ? '#ff7a2a' : '#ffd34d', new Vector3(e.x + (Math.random() - 0.5) * 2, 0.5 + Math.random() * 2, e.z), Math.random() < 0.5 ? 1 : -1, 1, 1);
        if (e.specialCd <= 0) {
          e.specialCd = 1;
          if (near(3)) {
            this.sfx?.burn();
            this.heroDamage(e.dmg * 0.25, 0.03);
          }
        }
        return false;
      case 'spin':
        // La couronne tourne comme une scie et traverse Gaspard.
        if (e.dash > 0) {
          e.dash -= dt;
          e.x -= 7 * dt;
          e.view.root.rotation.y += dt * 25;
          if (e.specialCd > 4 && near(1.2)) {
            e.specialCd = 4;
            this.heroDamage(e.dmg * 1.2, 0.4, 1.2);
          }
          if (e.dash <= 0) {
            e.view.root.rotation.y = Math.PI - 0.85;
            e.kb += 3;
          }
          return true;
        }
        if (e.specialCd <= 0) {
          e.specialCd = 6.5;
          e.dash = 0.7;
          this.cry(new Vector3(e.x, 3, e.z), 'Scie !');
        }
        return false;
      case 'volley':
        if (e.specialCd <= 0) {
          e.specialCd = 5;
          for (let i = 0; i < 5; i++) this.after(i * 0.14, () => this.enemies.includes(e) && this.fire(e, (i - 2) * 0.45, this.family.region ? ROLE_DMG.tireur / ROLE_DMG.caid : 1));
        }
        return false;
      case 'whip':
        if (e.specialCd <= 0 && near(5.5)) {
          e.specialCd = 5;
          this.cry(at, 'Fouetté !');
          this.heroDamage(e.dmg * 0.8, 0.25);
          this.heroX += Math.min(1, Math.max(0, dx - 2));
        }
        return false;
      case 'root':
        if (e.specialCd <= 0 && near(6)) {
          e.specialCd = 7;
          this.heroRoot = 1.6;
          this.sfx?.splash();
          this.cry(at, 'Pris dans le caramel !');
          this.pieces.splash(this.family.cry?.color ?? '#c07a2a', new Vector3(this.heroX, 0.3, this.heroZ), 1, 2, 14);
        }
        return false;
      case 'shockwave':
        if (e.specialCd <= 0) {
          e.specialCd = 6;
          this.sfx?.shockwave();
          this.stageView.shake(0.5);
          this.cry(new Vector3(e.x, 3.2, e.z), '♪ AAAAH ♪');
          for (let i = 0; i < 12; i++) this.pieces.splash(this.family.cry?.color ?? '#e2b33c', new Vector3(e.x - i * 0.35, 0.3, e.z), -1, 1, 1);
          if (near(4.5)) this.heroDamage(e.dmg * 0.9, 0.3, 1.8);
        }
        return false;
      case 'shell':
        if (e.shell) {
          // Refermée : elle n'attaque plus et reprend des forces (jusqu'à la moitié de ses PV).
          const cap = e.maxHp * SHELL.boss.regenCap;
          if (e.hp < cap) e.hp = Math.min(cap, e.hp + e.maxHp * SHELL.boss.regen * dt);
          e.view.moving = 0;
          return true;
        }
        if (e.specialCd <= 0 && !e.view.busy) {
          e.shell = e.shellMax = SHELL.boss.notches;
          e.wear = 0;
          e.view.setLid(1);
          this.sfx?.guard();
          this.fx.number(new Vector3(e.x, 3.2, e.z), 'Elle se referme !', 'miss', '#ffe8f2');
        }
        return false;
      case 'ink':
        if (e.specialCd <= 0) {
          e.specialCd = 7;
          this.fx.number(new Vector3(e.x, 3.2, e.z), 'Encre !', 'miss', '#b9a8ff');
          this.pieces.splash('#161022', new Vector3(e.x - 1, 2.2, e.z), -1, 1.5, 10);
          this.after(0.8, () => {
            if (!this.enemies.includes(e) || e.stun > 0 || this.ko > 0) return;
            for (let i = 0; i < 8; i++) this.pieces.splash('#161022', new Vector3(e.x + (this.heroX - e.x) * (i / 8), 1.8, e.z + (this.heroZ - e.z) * (i / 8)), -1, 1.4, 3);
            // Parfois, le jet part vers Iris.
            const who = this.team.pick(0.3);
            if (who) who.hurt(e.dmg * 0.5, 'ink', { from: 'phase', foe: e.id });
            else {
              this.blind();
              this.heroDamage(e.dmg * 0.5, 0.1);
            }
          });
        }
        return false;
      case 'tangle':
        if (e.specialCd <= 0 && Math.abs(dx) < 6) {
          e.specialCd = 6;
          this.fx.number(new Vector3(e.x, 3.2, e.z), 'Fil à la patte !', 'miss', '#ffd84a');
          const who = this.team.pick(0.3);
          if (who) who.hurt(e.dmg * 0.3, 'link', { from: 'phase', foe: e.id });
          else this.tie(2);
        }
        return false;
      case 'tide':
        if (e.specialCd <= 0 && !this.tide.run) {
          e.specialCd = TIDE.bossEvery;
          this.announceTide(TIDE.bossAnnounce, e.id);
        }
        return false;
      case 'butin':
      case 'abordage':
      case 'canon':
      case 'perroquet':
        this.cambuse.special(e);
        return false;
      default:
        return false;
    }
  }

  private updateBurrow(e: Enemy, dt: number): void {
    e.burrowT += dt;
    e.view.moving = 0;
    const dirt = '#6b4a2b';
    if (e.burrow === 'down') {
      e.sink = Math.min(1, e.burrowT / 0.7);
      if (Math.random() < 0.4) this.pieces.splash(dirt, new Vector3(e.x, 0.2, e.z), Math.random() < 0.5 ? 1 : -1, 1.5, 2);
      if (e.sink >= 1) {
        e.burrow = 'under';
        e.burrowT = 0;
      }
    } else if (e.burrow === 'under') {
      // Une bosse de terre file sous le carrelage vers Gaspard.
      const tx = this.heroX + 0.8;
      e.x += Math.sign(tx - e.x) * Math.min(Math.abs(tx - e.x), 5 * dt);
      e.z += (this.heroZ - e.z) * Math.min(1, dt * 3);
      if (Math.random() < 0.5) this.pieces.splash(dirt, new Vector3(e.x, 0.05, e.z), 1, 1, 1);
      if (e.burrowT > 1.3) {
        e.burrow = 'up';
        e.burrowT = 0;
        this.stageView.shake(0.45);
        this.sfx?.shockwave();
        this.pieces.splash(dirt, new Vector3(e.x, 0.3, e.z), -1, 2.5, 14);
        if (Math.abs(e.x - this.heroX) < 1.8 && Math.abs(e.z - this.heroZ) < 1.4) this.heroDamage(e.dmg * 1.5, 0.5, 1.2);
      }
    } else if (e.burrow === 'up') {
      e.sink = Math.max(0, 1 - e.burrowT / 0.35);
      if (e.sink <= 0) {
        e.burrow = 'none';
        e.kb += 1.5; // il reprend ses distances
      }
    }
  }

  // --- Projectiles --------------------------------------------------------------

  private fire(e: Enemy, zOff = 0, mul = 1, coco = false): void {
    const d = e.def;
    // Le caïd emprunte le projectile du tireur de sa famille.
    const proj = coco ? NOIX : d.projectile ?? this.family.roster.tireur.projectile;
    if (!proj) return;
    const key = coco ? 'noix-de-coco' : d.id;
    let tpl = this.shotTpl.get(key);
    if (!tpl) {
      const s = new Shape();
      proj(s);
      tpl = s.mesh(`shot-${key}`, this.scene, this.shotMat);
      tpl.setEnabled(false);
      this.shotTpl.set(key, tpl);
    }
    const mesh = tpl.clone('shot', null, true) as Mesh;
    mesh.setEnabled(true);
    const from = new Vector3(e.x - 0.3, d.legLen + d.shoulder[1] + 0.2, e.z);
    // Une part des projectiles vise un allié (Iris au fond, par exemple).
    const ally = this.team.aim();
    const at = ally ? ally.position : new Vector3(this.heroX + 0.1, 0, this.heroZ);
    const to = new Vector3(at.x, 1.3, at.z + zOff);
    const T = 0.7;
    const vel = new Vector3((to.x - from.x) / T, (to.y - from.y) / T + 0.5 * 9 * T, (to.z - from.z) / T);
    mesh.position.copyFrom(from);
    const kind = ENCREURS.includes(d.id) ? 'ink' : FICELEURS.includes(d.id) ? 'link' : undefined;
    this.shots.push({ mesh, pos: from, vel, life: T, dmg: e.dmg * mul, kind, ally, heavy: coco || e.def.role === 'caid', foe: e.id });
  }

  private updateShots(dt: number): void {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.life -= dt;
      s.vel.y -= 9 * dt;
      const avant = s.pos.x;
      s.pos.addInPlace(s.vel.scale(dt));
      // « Rideau Qui Pique » : un projectile ne traverse pas la fumée.
      const rideau = this.duo.curtain();
      if (rideau !== null && avant > rideau && s.pos.x <= rideau) {
        this.pieces.splash('#b9b4ae', s.pos, -1, 1.2, 5);
        this.duo.curtainBlocked();
        s.mesh.dispose();
        this.shots.splice(i, 1);
        continue;
      }
      s.mesh.position.copyFrom(s.pos);
      s.mesh.rotation.z += dt * 18;
      s.mesh.rotation.x += dt * 7;
      // « Paravent de mousse » : arrêté en vol.
      if (this.team.blocking > 0 && s.life < 0.3) {
        this.pieces.splash('#f4f1ea', s.pos, -1, 1.2, 5);
        s.mesh.dispose();
        this.shots.splice(i, 1);
        continue;
      }
      if (s.life <= 0) {
        s.mesh.dispose();
        this.shots.splice(i, 1);
        if (s.ally) s.ally.hurt(s.dmg, s.kind, { from: 'tir', heavy: s.heavy, foe: s.foe });
        else if (Math.abs(s.pos.x - this.heroX) < 1.2) {
          this.heroDamage(s.dmg, 0.04);
          if (this.ko <= 0 && s.kind === 'ink') this.blind();
          if (this.ko <= 0 && s.kind === 'link') this.tie(1);
        }
      }
    }
  }

  /** Empêche les ennemis de s'empiler, et de recouvrir Gaspard. */
  private separate(dt: number): void {
    const es = this.enemies;
    for (let i = 0; i < es.length; i++) {
      for (let j = i + 1; j < es.length; j++) {
        const a = es[i];
        const b = es[j];
        if (a.burrow !== 'none' || b.burrow !== 'none') continue;
        const min = (a.def.radius + b.def.radius) * 0.9;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dz);
        if (d < min && d > 1e-4) {
          const push = (min - d) / 2;
          a.x -= (dx / d) * push;
          a.z -= (dz / d) * push;
          b.x += (dx / d) * push;
          b.z += (dz / d) * push;
        } else if (d <= 1e-4) {
          b.z += 0.05;
        }
      }
    }
    // Sans recul, une charge ou la poussée des autres ferait entrer Gaspard dans les gros
    // gabarits : ils glissent juste ce qu'il faut pour rester devant lui, au contact.
    // (Pas ceux qui le traversent exprès.)
    for (const e of es) {
      if (e.burrow !== 'none' || e.dash > 0 || this.cambuse.busy(e) || this.preyOf(e)) continue;
      const r = e.def.radius;
      const over = this.heroX + 0.75 + r - e.x;
      if (over > 0 && over < 1.25 + 2 * r && Math.abs(e.z - this.heroZ) < 0.7 + r) e.x += Math.min(over, 5 * dt);
    }
  }

  // --- La Cambuse (game/mecaniques-cambuse.ts) ----------------------------------

  private cambuse!: Cambuse;

  private cambuseHost(): CambuseHost {
    return {
      combat: this,
      scene: this.scene,
      enemies: () => this.enemies,
      heroDamage: (dmg, shake) => this.heroDamage(dmg, shake),
      spawn: (role, x, z) => {
        const e = this.makeEnemy(enemyFor(this.family, role), x, z);
        this.enemies.push(e);
        return e;
      },
      fire: (e, mul, coco) => this.fire(e, 0, mul, coco),
      kill: (e) => this.kill(e, 'des'),
      familyStep: (e) => {
        const fams = REGIONS[2].families;
        const own = fams.findIndex((f, i) => i < REGION_LENGTH - 1 && f.roster[e.def.role] === e.def);
        return own >= 0 && this.family.mixed ? own : placeOf(this.stage).step - 1;
      },
      portrait: () => this.scene.getEngine().getRenderWidth() < this.scene.getEngine().getRenderHeight(),
      compact: () => {
        const c = this.scene.getEngine().getRenderingCanvas();
        return this.scene.getEngine().getRenderWidth() < this.scene.getEngine().getRenderHeight() || (!!c && c.clientHeight <= 520);
      },
    };
  }

  /** Cartes de présentation : ce qui a déjà été rencontré. */
  get metCambuse(): Cambuse['met'] {
    return this.cambuse.met;
  }

  /** État lu par les captures et les tests. */
  get butin(): { purses: number; grogne: number; mutiny: number; cases: number } {
    const c = this.cambuse;
    return { purses: c.purses.length, grogne: c.grogne, mutiny: c.mutiny, cases: c.cases };
  }

  floating(pos: Vector3, text: string, color?: string): void {
    this.fx.number(pos, text, 'miss', color);
  }

  banner(title: string, sub: string): void {
    this.fx.ultimate(title);
    this.fx.combo(sub);
    this.stageView.shake(0.4);
  }

  blague(cle: BlagueCle): void {
    this.events.onBlague?.(cle);
  }

  /** Une réplique de Gaspard (si personne ne parle déjà). */
  speak(text: string, dur = 3.4): void {
    this.say(text, dur);
  }

  sauced(e: Enemy, sauce: string): boolean {
    return !!(this.duo.mods(e.id)?.sauces as string[] | undefined)?.includes(sauce);
  }

  dust(e: Enemy): void {
    this.pieces.dust(new Vector3(e.x, 0.08, e.z), e.def.radius * 1.6);
    this.stageView.shake(0.15);
  }

  /** Coup porté par un mutin à l'un des siens. */
  allyHit(e: Enemy, dmg: number): void {
    if (!this.enemies.includes(e)) return;
    const d = Math.max(1, Math.round(dmg));
    e.hp -= d;
    this.fx.number(new Vector3(e.x, e.view.centerY() + 0.5 * (e.def.scale ?? 1), e.z), fmt(d), 'dmg', '#8fd0ff');
    this.sfx?.hit(e.def.matter, false);
    if (e.hp <= 0) this.kill(e, 'des');
    else {
      e.view.hurt(false);
      if (e.def.role === 'caid') this.checkPhase(e);
    }
  }

  doubleButin(e: Enemy): void {
    this.events.onButinDouble?.(e.def, this.stage);
  }

  private say(text: string, dur = 3.2): void {
    if (this.team.talking) return; // une seule bulle à la fois
    this.fx.say(text, () => new Vector3(this.heroX + 0.1, 2.45, this.heroZ), dur);
  }
}
