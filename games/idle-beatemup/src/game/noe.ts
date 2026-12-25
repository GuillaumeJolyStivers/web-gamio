// NOÉ « SIFFLET », le troisième héros : son cerveau (HEROS3 §3 à §7, COUPS §2 et §3).
// Il implémente `Ally` (team.ts). Le modèle et ses gestes sont dans render/noe*.ts : les
// durées et les instants d'impact viennent de l'animation, jamais d'ici.
//
// En bref : il saute sur la ligne arrière et revient ; il enchaîne ses gestes comme des
// dominos (le couteau tenu) pour monter la Cadence ; chaque petit coup pose du « Paré »
// (pare.ts) ; il évite les coups avec ses appuis et riposte aux gros ; à terre il se relève.
//
// AU LOT 5 (interface) : `abilities` (cinq capacités, `manual` à vrai pour que « Auto »
// commande), `appuis`, `cadence`, `pare.crans(id)`, et les hooks de `NoeHost`.

import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { NOE_ACTIONS, NOE_VITESSE, Noe } from '../render/noe';
import { DecoupeFx } from '../render/decoupe-fx';
import { DecoupeSfx } from '../core/decoupe-sfx';
import { FLOOR_Z_MAX, FLOOR_Z_MIN } from '../render/stage';
import type { Role } from '../content/types';
import type { Ally, AllyWorld, HitInfo, TeamFoe } from './team';
import type { HeroStats } from './combat';
import type { NoeProfile } from './profile';
import { APPUIS, NOE, PARE, noeVarietyMul, type Appuis, type Consigne } from './noe-contrat';
import { ParePool } from './pare';
import { noeMods, type NoeMods } from './noe-mods';
import { TalentRuntime, type Cond, type Stat, type WorldAct } from './talent-effects';
import { noeTalentAct } from './talents-noe-acts';
import type { NoeLook } from '../render/noe-matiere';
import { GESTE_NOE, GESTES_DEPART, type GesteDef } from './gestes';
import { masteryOf } from './mastery';
import {
  NOE_ARRIVAL, NOE_BOSS_TALKS, NOE_RETOUR, NOE_LINES, NOE_VICTORY_TALKS, noeTone, type NoeRegion, type NoeSay, type NoeTalk, type NoeToneLines,
} from '../content/lines-noe';
import { SHELL } from './mecaniques';
import { fmt } from './economy';

/** Ses autres réglages (les tranchés sont dans noe-contrat.ts). */
export const NOE_REGLAGES = {
  aimShare: 0.35,
  /** Part des coups du caïd, et de ceux d'un ennemi qu'il découpe dans la mêlée, qui lui reviennent. */
  bossShare: 0.25,
  meleeShare: 0.7,
  /**
   * « Au diapason » : son attaque suit ce que Gaspard et Iris font vraiment (leurs talents,
   * maîtrises et réactions les multiplient bien au-delà de l'attaque affichée). C'est la
   * part de leurs dégâts par seconde qui fait sa frappe ; jamais sous NOE.atkMul.
   */
  diapason: 0.1,
  /** Durée (s de combat) sur laquelle cette mesure est lissée. */
  diapasonS: 30,
  /** Bonus sur la ligne arrière : c'est là qu'il fait mal. */
  backMul: 1.4,
  /** Vitesse du saut : il doit arriver avant que la vague tombe. */
  jumpRate: 1.5,
  /** Au-delà de cette distance de Gaspard, un ennemi est sur la ligne arrière. */
  backFrom: 3,
  /** À partir de cette distance de Gaspard, sa cible est « dans la file » et se retourne tout entière. */
  fileFrom: 2,
  /** Dégâts des coups hors gestes (multiples de son attaque). */
  saut: 0.1,
  riposte: 0.25,
  ultime: 0.09,
  coupeFile: 0.4,
  /** Le saut : au-delà de cette distance vers l'avant, et au plus souvent toutes les `jumpCd` s. */
  jumpFrom: 3,
  jumpCd: 3,
  /** Retour près de Gaspard sous cette part de PV sans appui ; il souffle `rest` s. */
  fleeAt: 0.35,
  fleeCd: 8,
  /** Coup non esquivé : part minimale de ses PV nus (léger, lourd annoncé). */
  hitLight: 0.42,
  hitHeavy: 0.7,
  /** Plafond de ses bonus acquis sur son attaque calée (équipement, améliorations, talents). */
  bonusCap: 1.15,
  /** Distance à laquelle un ennemi qui tombe l'éclabousse. */
  splashR: 2.2,
  /** Appuis dépensés pour éviter un coup lourd. */
  heavyCost: 2,
  /** Part de ses PV que lui prend la marée. */
  tide: 0.15,
  rest: 3,
  /** PV des ennemis quand il est là : au premier stage, puis ensuite, et par Grande Tournée. */
  foeHpFirst: 1.25,
  foeHp: 1.4,
  foeHpTour: 1.1,
  /** Vagues où un tireur remplace un sbire. */
  tireurWaves: [6, 9],
};

export type NoeCap = 'derriere' | 'coupeFile' | 'chaud' | 'plats' | 'ultime';
/** Recharges (s) et gestes connus qu'il faut pour les avoir. */
export const NOE_CAPS: Record<NoeCap, { name: string; cd: number; gestes: number }> = {
  derriere: { name: 'Derrière !', cd: 30, gestes: 0 },
  coupeFile: { name: 'Coupe-file', cd: 38, gestes: 0 },
  chaud: { name: 'Chaud devant !', cd: 35, gestes: 6 },
  plats: { name: 'Entre deux plats', cd: 45, gestes: 8 },
  ultime: { name: 'Tout le harnais !', cd: 60, gestes: 10 },
};

export type { Consigne };

export interface NoeHost {
  /** Sa fiche dans la sauvegarde (relue à chaque geste). */
  profile(): NoeProfile;
  /** Multiplicateur des PV ennemis pour le stage en cours. */
  foeHp(): number;
  /** Un geste monte en maîtrise. */
  mastered?(id: string, level: number): void;
  /** La scène d'arrivée est jouée. */
  arrived?(): void;
  /** Quelqu'un d'autre tient une conversation : on ne la coupe pas. */
  busyTalk?(): boolean;
  /** Iris est là, debout : les échanges à trois sont possibles. */
  withIris?(): boolean;
  /** Le restaurant et le numéro de stage en cours (ambiances). */
  place?(): { region: NoeRegion; stage: number };
  /** Talents et équipement (noe-mods.ts), relus à chaque `setStats`. Sans lui : neutre. */
  mods?(): NoeMods;
  /** Ce que montrent les pièces portées, relu à chaque `setStats`. */
  look?(): NoeLook;
}

/** Secondes entre deux répliques spontanées, et chances par occasion (rares : une seule bulle). */
const TALK_CD = 20;
const CHANCE: Record<Spontane, number> = {
  // Comme Iris sur un KO ; il frappe beaucoup et esquive souvent, ces chances-là sont basses.
  kill: 0.025, crit: 0.006, survive: 0.02, target: 0.02, draw: 0.03, dodge: 0.06, perfect: 0.12, hurt: 0.08, jump: 0.08, shooters: 0.2, idle: 1,
};
/** Sans personne en face depuis ce temps : il s'ennuie, à voix haute. */
const IDLE_S = 9;
/** Durée d'une bulle dans un échange. */
const LINE_S = 1.9;

type Spontane = 'kill' | 'crit' | 'survive' | 'target' | 'draw' | 'dodge' | 'perfect' | 'hurt' | 'jump' | 'shooters' | 'idle';

/** La chaîne jouable : la sienne, filtrée sur ce qu'il sait, sinon les gestes connus. */
export function noeChain(p: NoeProfile): string[] {
  const known = (id: string) => p.gestes.includes(id) && !!GESTE_NOE[id];
  const out = p.chain.filter(known).slice(0, p.slots);
  if (out.length) return out;
  const base = GESTES_DEPART.filter(known);
  return (base.length ? base : GESTES_DEPART).slice(0, p.slots);
}

export class NoeAppuis implements Appuis {
  n: number = APPUIS.max;
  max: number = APPUIS.max;
  recharge: number = APPUIS.recharge;
  private acc = 0;

  /** Faux s'il n'en a pas assez : le coup porte (les appuis restants sont perdus). */
  spend(cost = 1): boolean {
    const ok = this.n >= cost;
    this.n = Math.max(0, this.n - cost);
    return ok;
  }

  gain(n: number): void {
    this.n = Math.min(this.max, this.n + n);
  }

  /** La recharge en cours avance de `s` secondes. */
  hasten(s: number): void {
    this.acc += s;
  }

  update(dt: number, links: number): void {
    if (this.n >= this.max) {
      this.acc = 0;
      return;
    }
    this.acc += dt * Math.max(0, 1 - APPUIS.linkSlow * links);
    if (this.acc >= Math.max(APPUIS.floor, this.recharge)) {
      this.acc = 0;
      this.n++;
    }
  }

  reset(): void {
    this.n = this.max;
    this.acc = 0;
  }
}

export class NoeAbilities {
  auto = true;
  /** Vrai quand une barre existe (lot 5) : « Auto » coupé laisse alors la main au joueur. */
  manual = false;
  private cds: Record<NoeCap, number> = { derriere: 0, coupeFile: 0, chaud: 0, plats: 0, ultime: 0 };

  constructor(private owner: NoeAlly) {}

  unlocked(c: NoeCap): boolean {
    return this.owner.knownCount >= NOE_CAPS[c].gestes;
  }

  left(c: NoeCap): number {
    return this.cds[c];
  }

  ready(c: NoeCap): boolean {
    return this.unlocked(c) && this.cds[c] <= 0;
  }

  tick(dt: number): void {
    for (const k of Object.keys(this.cds) as NoeCap[]) if (this.cds[k] > 0) this.cds[k] -= dt;
  }

  use(c: NoeCap): boolean {
    if (!this.ready(c) || !this.owner.cast(c)) return false;
    this.cds[c] = NOE_CAPS[c].cd * this.owner.mods.capCd;
    return true;
  }

  clear(): void {
    for (const k of Object.keys(this.cds) as NoeCap[]) this.cds[k] = 0;
  }
}

/** Un geste (ou une rafale) en cours : à qui vont les coups et ce qu'on a compté. */
interface Run {
  g: GesteDef | null;
  ids: number[];
  sums: Map<number, { f: TeamFoe; n: number }>;
  touched: Set<number>;
  cad: number;
  level: number;
  crit: boolean;
  /** Multiplicateur de ce geste (« Coup de rein »). */
  boost?: number;
  /** Part des PV du caïd encore permise (ripostes et ultime). */
  budget?: number;
}

export class NoeAlly implements Ally {
  readonly id = 'noe';
  readonly blocking = 0;
  farm = false;
  /** Écran étroit : il ne va pas plus loin que Gaspard + `porteeMax` (réglé par main.ts). */
  porteeMax = Infinity;
  hp = 1;
  maxHp = 1;
  readonly pare: ParePool;
  readonly appuis = new NoeAppuis();
  readonly abilities = new NoeAbilities(this);
  /** La consigne du joueur, relue à chaque choix de cible. */
  get consigne(): Consigne {
    return this.host.profile().consigne;
  }
  cadence = 0;
  /** Compteurs lus par les essais. */
  readonly stats = {
    gestes: {} as Record<string, { n: number; hits: number; dmg: number }>,
    dmg: 0, jumps: 0, returns: 0, dodged: 0, perfect: 0, taken: 0, downs: 0, broken: 0, chained: 0,
    caps: {} as Partial<Record<NoeCap, number>>,
  };

  private view: Noe | null = null;
  private fx: DecoupeFx | null = null;
  private snd: DecoupeSfx | null = null;
  private low = false;
  private atk = 1;
  private atkFloor = 1;
  /** Ce que l'équipement et les talents multiplient son attaque calée. */
  private gain = 1;
  private readonly depths = new Map<string, number>();
  /** Moyenne glissante de ce que ses acquis multiplient. */
  private invest = 1;
  /** Ses PV sans équipement ni talent. */
  private bareHp = 1;
  /** Mesure des dégâts des autres : total et durée lissés, PV vus, part à déduire. */
  private others = 0;
  private othersS = 0;
  private readonly seen = new Map<number, number>();
  private own = 0;
  private gone = 0;
  /** Ennemis forts dont la « Mise à nu » a déjà été annoncée. */
  private readonly told = new Set<number>();
  mods: NoeMods = noeMods();
  /** Talents décrits en données (talents-noe.ts). */
  readonly tk = new TalentRuntime();
  private zoneT = 0;
  private hitN = 0;
  private jokerUsed = false;
  private clean = 0;
  private crit = 0;
  private critMul = 2;
  private down = 0;
  private x = 0;
  private z = 0;
  private placed = false;
  private idx = 0;
  private target = 0;
  private claimed = 0;
  private wait = 0;
  private rest = 0;
  private jumpCd = 0;
  private fleeCd = 0;
  private riposteCd = 0;
  private perfect = 0;
  private chaud = 0;
  private untouchable = false;
  private nextPare = 0;
  private sureCrit = false;
  private time = 0;
  /** La scène d'arrivée parle jusque-là : les autres se taisent. */
  /** L'échange en cours, et s'il s'agit de sa scène d'arrivée (jamais perdue). */
  private talk: NoeSay[] = [];
  private talkT = 0;
  private said: NoeSay | null = null;
  private scene = false;
  private chatterAt = 0;
  private idleT = 0;
  private regions = new Set<string>();
  private lastStage = -1;
  private arriving: 'attente' | 'saut' | null = null;
  private marks = new Map<number, number>();
  private vulns = new Map<number, { mul: number; until: number }>();
  private cuts = new Map<number, { keep: number; until: number }>();
  private iris = new Map<number, { mul: number; until: number }>();
  private inherit = new Set<number>();
  /** Coups reçus par ennemi (perroquet, poche). */
  private counts = new Map<number, number>();
  private move: { from: Vector3; to: Vector3; vol: [number, number] } | null = null;
  private run: Run | null = null;

  constructor(private world: AllyWorld, private host: NoeHost) {
    this.pare = new ParePool((id) => this.world.breakShell(id, 1));
    this.tk.host = {
      act: (a: WorldAct, rank, name) => this.world.after(0.08, () => this.tk.quiet(() => noeTalentAct(this, this.world, this.atk, a, rank, name))),
      show: (name) => this.world.fx.combo(`${name} !`),
    };
  }

  // --- Présence --------------------------------------------------------------

  get talking(): boolean {
    return this.talk.length > 0 || this.talkT > 0;
  }

  get active(): boolean {
    return this.host.profile().met || this.arriving !== null;
  }

  get airborne(): boolean {
    const v = this.view;
    if (!v || !this.move) return false;
    const p = v.progres;
    return p > this.move.vol[0] && p < this.move.vol[1];
  }

  get standing(): boolean {
    return this.active && this.down <= 0 && this.arriving === null && !this.airborne && !this.untouchable;
  }

  get position(): Vector3 {
    return new Vector3(this.x, 0, this.z);
  }

  get head(): Vector3 | null {
    return this.active && this.view ? this.view.anchor('head') : null;
  }

  get aimShare(): number {
    return NOE_REGLAGES.aimShare;
  }

  get foeHpMul(): number {
    return this.host.foeHp();
  }

  get knownCount(): number {
    return this.host.profile().gestes.length;
  }

  waveRoles(wave: number, roles: Role[]): Role[] {
    if (!NOE_REGLAGES.tireurWaves.includes(wave)) return roles;
    const i = roles.indexOf('sbire');
    if (i < 0) return roles;
    const out = [...roles];
    out[i] = 'tireur';
    return out;
  }

  private say(text: string, dur = 2.6): void {
    if (this.scene) return;
    this.world.say(text, () => this.view?.anchor('head') ?? this.position, dur);
  }

  /**
   * L'arrivée (HEROS3 §7) : il passe par-dessus tout le monde sur le premier tireur venu.
   * À appeler quand la vague est en place.
   */
  arrive(): void {
    if (this.host.profile().met || this.arriving) return;
    this.arriving = 'attente';
    this.ensure();
    const h = this.world.hero();
    this.x = h.x - 3.4;
    this.z = h.z - 0.8;
    this.placed = true;
  }

  private dialogue(): void {
    this.converse(this.host.profile().parti ? NOE_RETOUR : NOE_ARRIVAL, 1.3);
    this.scene = true;
  }

  // --- Répliques --------------------------------------------------------------

  private lines(): NoeToneLines {
    return NOE_LINES[noeTone(this.host.profile().tone)];
  }

  private any<T>(list: T[]): T {
    return list[Math.floor(Math.random() * list.length)];
  }

  /** Personne d'autre n'a la parole. */
  private free(): boolean {
    return !this.talking && !this.host.busyTalk?.();
  }

  /** Une réplique en passant : parfois, et jamais à la suite. Vrai si elle est dite. */
  private chatter(key: Spontane): boolean {
    if (this.time < this.chatterAt || !this.standing || !this.free() || Math.random() > CHANCE[key]) return false;
    this.chatterAt = this.time + TALK_CD;
    this.say(this.any(this.lines()[key]), 1.8);
    return true;
  }

  private converse(talk: NoeTalk, delay = 0): void {
    this.talk = [...talk];
    this.talkT = delay;
    this.said = null;
  }

  private place(who: NoeSay['who']): () => Vector3 {
    if (who === 'noe') return () => this.view?.anchor('head') ?? this.position;
    return () => {
      const h = this.world.hero();
      if (who === 'gaspard') return new Vector3(h.x + 0.1, 2.45, h.z);
      if (who === 'iris') return new Vector3(h.x - 1, 2.3, h.z);
      // Le caïd, sans sortir du cadre quand il est encore loin.
      const caid = this.world.foes().find((f) => f.def.role === 'caid');
      return new Vector3(Math.min((caid?.x ?? h.x + 4) - 0.3, h.x + 3.6), 3.4, caid?.z ?? h.z);
    };
  }

  /** Une bulle à la fois ; Gaspard à terre : la scène attend son relevé, sans rien perdre. */
  private speak(dt: number, ko: boolean): void {
    if (ko) {
      if (this.scene && this.said) {
        this.talk.unshift(this.said);
        this.said = null;
        this.talkT = 0.8;
      }
      return;
    }
    this.talkT = Math.max(0, this.talkT - dt);
    if (this.talkT > 0) return;
    if (!this.talk.length) {
      this.said = null;
      this.scene = false;
      return;
    }
    if (this.scene && this.host.busyTalk?.()) return;
    const l = (this.said = this.talk.shift()!);
    this.talkT = LINE_S;
    this.world.say(l.text, this.place(l.who), LINE_S - 0.1);
  }

  /** Arrivée sur un restaurant (la première fois), puis de loin en loin à un nouveau stage. */
  private ambiance(): void {
    const at = this.host.place?.();
    if (!at || at.stage === this.lastStage || !this.standing || !this.free()) return;
    this.lastStage = at.stage;
    const first = !this.regions.has(at.region);
    this.regions.add(at.region);
    if (this.time < this.chatterAt || (!first && Math.random() > 0.12)) return;
    this.chatterAt = this.time + TALK_CD;
    this.say(this.any(this.lines().region[at.region]), 2.2);
  }

  // --- Cycle -----------------------------------------------------------------

  private ensure(): Noe {
    if (this.view) return this.view;
    const v = (this.view = new Noe(this.world.scene, { bas: this.low }));
    if (this.host.look) v.setLook(this.host.look());
    this.fx = new DecoupeFx(this.world.scene, v, { bas: this.low });
    v.impacts.push((a, i, n) => this.sound()?.impact(a, i, n));
    return v;
  }

  private sound(): DecoupeSfx | null {
    const a = this.world.sfx();
    if (a && !this.snd) this.snd = new DecoupeSfx(a);
    return this.snd;
  }

  talentStat(s: Stat): number {
    return this.active ? this.tk.stat(s) : 0;
  }

  talentEvent(ev: 'kill' | 'wave' | 'boss'): void {
    if (this.active) this.tk.fire(ev);
  }

  /** « Assaisonnement ». */
  sauceDur(id: number): number {
    return this.pare.crans(id) > 0 ? this.mods.sauceDur : 1;
  }

  setStats(st: HeroStats): void {
    const m = (this.mods = this.host.mods?.() ?? noeMods());
    this.tk.set(m.talents);
    this.pare.every = m.pareEvery;
    this.pare.max = m.pareMax;
    this.appuis.max = Math.min(APPUIS.ceil, m.appuis);
    this.appuis.n = Math.min(this.appuis.n, this.appuis.max);
    this.appuis.recharge = Math.max(APPUIS.floor, m.recharge * m.appui);
    if (this.host.look) this.view?.setLook(this.host.look());
    const ratio = this.hp / this.maxHp;
    this.maxHp = Math.max(1, Math.round((st.maxHp * NOE.hpMul + m.hpAdd) * m.hpMul));
    this.bareHp = st.maxHp * NOE.hpMul;
    this.hp = Math.round(this.maxHp * ratio);
    this.atkFloor = st.atk * NOE.atkMul;
    this.crit = Math.min(0.75, st.crit + m.crit);
    this.critMul = st.critMul + m.critMul;
    this.retune();
  }

  /** Ce que valent, par seconde de combat, les dégâts de Gaspard et d'Iris. */
  get teamPower(): number {
    return this.othersS > 0 ? this.others / this.othersS : 0;
  }

  /** Son attaque : au diapason de la brigade, puis son équipement. */
  private retune(): void {
    const critF = 1 + Math.min(0.75, this.crit) * Math.max(0, this.critMul - 1);
    const base = Math.max(this.atkFloor, (NOE_REGLAGES.diapason * this.teamPower) / critF);
    this.atk = (base + this.mods.atkAdd) * this.mods.atkMul;
    this.gain = this.atk / base;
  }

  /** Écoute le combat : les PV perdus en face, moins les siens, font la mesure. */
  private listen(dt: number): void {
    const h = this.world.hero();
    let lost = this.gone;
    let fighting = false;
    for (const f of this.world.foes()) {
      const last = this.seen.get(f.id);
      if (last !== undefined && f.hp < last) lost += last - Math.max(0, f.hp);
      this.seen.set(f.id, f.hp);
      if (f.x - h.x < 8) fighting = true;
    }
    const d = Math.max(0, lost - this.own);
    this.own = this.gone = 0;
    if (!fighting && !d) return;
    const keep = Math.exp(-dt / NOE_REGLAGES.diapasonS);
    this.others = this.others * keep + d;
    this.othersS = this.othersS * keep + dt;
    if (this.othersS > 3) this.retune();
  }

  setLowDetail(low: boolean): void {
    this.low = low;
    this.view?.setDetail(low);
  }

  /** Les zones ne s'esquivent pas : la marée lui prend une part de ses PV. */
  wash(): void {
    if (!this.standing || this.zoneDodge()) return;
    this.wound(this.maxHp * NOE_REGLAGES.tide);
  }

  /** « Trop tard » : vrai si la zone qui arrive est esquivée. */
  private zoneDodge(): boolean {
    if (!(this.mods.zoneEvery > 0) || this.zoneT > 0) return false;
    this.zoneT = this.mods.zoneEvery;
    this.world.fx.number(new Vector3(this.x, 1.95, this.z), 'Trop tard !', 'miss', '#8fc0ff');
    return true;
  }

  critVuln(id: number): number {
    return this.pare.crans(id) >= this.pare.max ? this.mods.maxCritAll : 1;
  }

  /** « Poches cousues » : où va ce qu'il empoche ; null s'il ne peut pas. */
  rafle(): Vector3 | null {
    if (!this.mods.rafle || !this.standing) return null;
    return new Vector3(this.x, 1.1, this.z);
  }

  interrupt(seconds: number): void {
    this.wait = Math.max(this.wait, seconds);
  }

  hasten(seconds: number): void {
    this.abilities.tick(seconds);
  }

  heal(hp: number): void {
    if (this.down > 0 || hp <= 0 || !this.active) return;
    this.hp = Math.min(this.maxHp, this.hp + hp);
  }

  reset(): void {
    this.stop();
    this.hp = this.maxHp;
    this.down = 0;
    this.appuis.reset();
    this.pare.clear();
    this.cadence = this.idx = this.nextPare = this.zoneT = this.hitN = this.clean = 0;
    this.jokerUsed = false;
    this.rest = this.wait = this.perfect = this.chaud = 0;
    this.sureCrit = false;
    this.tk.clear();
    this.placed = false;
    this.arriving = null;
    // La scène d'arrivée survit au K.O. de Gaspard et au changement de stage.
    this.hush();
    for (const m of [this.marks, this.vulns, this.cuts, this.iris]) m.clear();
    this.inherit.clear();
    this.seen.clear();
    this.told.clear();
    this.own = this.gone = 0;
  }

  private stop(): void {
    this.flush();
    this.letGo();
    this.view?.stop();
    this.move = null;
    this.run = null;
    this.untouchable = false;
    this.target = 0;
  }

  private letGo(): void {
    if (this.claimed) this.world.release(this.claimed);
    this.claimed = 0;
  }

  update(dt: number, playing: boolean, ko: boolean): void {
    if (!this.active) {
      this.dispose();
      return;
    }
    const v = this.ensure();
    const h = this.world.hero();
    if (playing && !ko) this.listen(dt);
    if (!this.placed || Math.abs(this.x - h.x) > 14) {
      this.x = h.x - 0.4;
      this.z = h.z - 1.15;
      this.placed = true;
    }
    v.walk = 0;
    v.run = 0;
    if (playing) this.time += dt;
    if (playing) this.speak(dt, ko);
    if (playing && this.arriving) this.arrival();
    else if (playing && this.down > 0) this.recover(dt);
    else if (playing && !ko) this.live(dt);
    else v.combat = 0;
    if (this.move) this.fly();
    this.x = Math.min(this.x, h.x + this.porteeMax);
    v.root.position.set(this.x, 0, this.z);
    v.update(dt);
    if (this.fx) this.fx.update(dt);
    if (this.down <= 0 && !this.airborne) this.world.fx.pips(this.appuis, new Vector3(this.x, 0, this.z - 0.35), this.appuis.n);
    if (playing && this.hp < this.maxHp && this.down <= 0) this.world.fx.bar(this, new Vector3(this.x, 1.85, this.z), this.hp / this.maxHp);
  }

  /** Parti (nouvelle partie) : tout est rendu. */
  private dispose(): void {
    if (!this.view) return;
    this.fx?.dispose();
    this.view.dispose();
    this.view = this.fx = null;
  }

  private recover(dt: number): void {
    this.down -= dt;
    if (this.down > 0) return;
    this.hp = Math.round(this.maxHp * this.mods.revive);
    this.appuis.n = APPUIS.reviveAppuis;
    this.view!.play('releve');
    this.say(this.any(this.lines().revive), 1.8);
  }

  private live(dt: number): void {
    const v = this.view!;
    const h = this.world.hero();
    this.hp = Math.min(this.maxHp, this.hp + (h.regen * NOE.hpMul * (1 + this.tk.stat('regen')) + this.mods.regen + this.maxHp * this.mods.regenPct) * dt);
    this.tk.update(dt);
    if (this.hp < this.maxHp * 0.35) this.tk.fire('lowhp');
    if (this.zoneT > 0) this.zoneT -= dt;
    this.appuis.update(dt, h.links);
    this.abilities.tick(dt);
    for (const k of ['jumpCd', 'fleeCd', 'riposteCd', 'perfect', 'rest', 'wait'] as const) if (this[k] > 0) this[k] -= dt;
    if (this.chaud > 0 && (this.chaud -= dt) <= 0) this.pare.rate = 1;
    this.pare.update(dt, (id) => this.world.sauces(id).includes('acide'));
    for (const [id, until] of this.marks) if (until <= this.time) this.marks.delete(id);
    for (const m of [this.vulns, this.cuts, this.iris]) for (const [id, x] of m) if (x.until <= this.time) m.delete(id);

    const all = this.world.foes();
    const foes = all.filter((f) => f.burrow === 'none' && f.x - h.x < 13 && f.x - h.x > -1.6);
    v.combat = foes.length ? 1 : 0;
    // En l'air ou au sol sous un saut : l'animation mène.
    if (this.move || v.currentAction === 'releve') return;
    if (this.abilities.auto || !this.abilities.manual) this.autoCast(foes);
    if (v.busy) {
      this.drift(dt);
      return;
    }
    if (this.wait > 0) return;
    const home = new Vector3(h.x - 0.35, 0, h.z - 1.15);
    const far = this.x - h.x > 1.8;
    const flee = far && this.fleeCd <= 0 && this.appuis.n <= 0 && this.hp < this.maxHp * NOE_REGLAGES.fleeAt;
    if (flee) {
      this.fleeCd = NOE_REGLAGES.fleeCd;
      this.rest = NOE_REGLAGES.rest;
      this.say('Au passe.', 1.4);
      this.goBack(home);
      return;
    }
    this.ambiance();
    if (!foes.length) {
      if ((this.idleT += dt) > IDLE_S && this.chatter('idle')) this.idleT = -30;
      this.letGo();
      this.cadence = 0;
      // La prochaine vague : il lui saute dessus dès qu'elle paraît.
      this.jumpCd = 0;
      if (this.x - h.x > 3) this.goBack(home);
      else this.walkTo(home, dt);
      return;
    }
    this.idleT = 0;
    if (foes.every((f) => f.def.role === 'tireur')) this.chatter('shooters');
    // Au bord du cadre, il attend que les suivants s'approchent.
    const near = this.porteeMax === Infinity ? foes : foes.filter((f) => f.x - h.x <= this.porteeMax + 1);
    if (!near.length) return this.walkTo(new Vector3(h.x + this.porteeMax, 0, home.z), dt);
    let t: TeamFoe | undefined;
    if (this.rest > 0) {
      // Il souffle près de Gaspard, mais ne laisse rien l'approcher.
      t = foes.find((f) => Math.hypot(f.x - this.x, f.z - this.z) < f.def.radius + 1.3);
      if (!t) return this.walkTo(home, dt);
    } else {
      t = near.find((f) => f.id === this.target) ?? this.choose(near);
    }
    if (t.id !== this.target) this.aim(t);
    const to = this.spot(t);
    const d = Math.hypot(to.x - this.x, to.z - this.z);
    if (d > NOE_REGLAGES.jumpFrom && to.x > this.x && this.jumpCd <= 0 && this.rest <= 0) return this.jump(to);
    if (d > 0.45 && Math.hypot(t.x - this.x, t.z - this.z) > t.def.radius + 1.2) return this.walkTo(to, dt);
    this.face(t.x >= this.x ? 1 : -1);
    this.play(t, foes);
  }

  /** Les tireurs d'abord (mèche allumée, puis le plus entamé), les soutiens, les porteurs de butin ou du perroquet, le caïd, la file, puis la cible de Gaspard. */
  private choose(foes: readonly TeamFoe[]): TeamFoe {
    const h = this.world.hero();
    const rank = (f: TeamFoe): number => {
      const i = this.world.intel(f.id);
      if (i.fuse) return 0;
      if (this.consigne === 'gaspard' && f.id === h.target) return 1;
      if (this.consigne === 'soutiens' && f.def.role === 'soutien') return 1;
      if (this.consigne === 'caid' && f.def.role === 'caid') return 1;
      if (f.def.role === 'tireur') return 2 + f.hp / f.maxHp / 2;
      if (f.def.role === 'soutien') return 3;
      if (i.parrot || i.parts > 0) return 4;
      if (f.def.role === 'caid') return 5;
      // La file d'attente, hors de portée de Gaspard.
      if (f.x - h.x > 2.4 && f.id !== h.target) return 6;
      return f.id === h.target ? 7 : 8;
    };
    return [...foes].sort((a, b) => rank(a) - rank(b) || Math.abs(a.x - this.x) - Math.abs(b.x - this.x))[0];
  }

  /** Change de cible : qui se retourne contre lui. */
  private aim(t: TeamFoe): void {
    this.letGo();
    this.target = t.id;
    const role = t.def.role;
    // Un tireur collé gifle au lieu de tirer ; le caïd lui réserve une attaque sur quatre ;
    // un seul ennemi de la file d'attente se retourne tout entier ; dans la mêlée, celui
    // qu'il découpe lui rend une partie de ses coups.
    if (role === 'tireur') this.world.claim(t.id, this, { slap: NOE.slap });
    else if (role === 'caid') this.world.claim(t.id, this, { share: NOE_REGLAGES.bossShare });
    else if (role === 'soutien') return;
    else if (t.x - this.world.hero().x > NOE_REGLAGES.fileFrom) this.world.claim(t.id, this);
    else this.world.claim(t.id, this, { share: NOE_REGLAGES.meleeShare });
    this.claimed = t.id;
  }

  /** Derrière la cible (le caïd : décalé vers la salle). */
  private spot(t: TeamFoe): Vector3 {
    const r = t.def.radius * (t.def.scale ?? 1);
    const z = t.z - (t.def.role === 'caid' ? 0.9 : 0.3);
    return new Vector3(Math.min(t.x + r + 0.45, this.world.hero().x + this.porteeMax), 0, Math.max(FLOOR_Z_MIN + 0.3, Math.min(FLOOR_Z_MAX - 0.3, z)));
  }

  /** Le modèle regarde `dir` (±1), quel que soit le sens où les sauts l'ont laissé. */
  private face(dir: 1 | -1): void {
    const v = this.view!;
    v.root.rotation.y = v.sens === dir ? 0 : Math.PI;
  }

  private walkTo(to: Vector3, dt: number): void {
    const v = this.view!;
    const dx = to.x - this.x;
    const dz = to.z - this.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.08) {
      this.face(1);
      return;
    }
    const run = d > 1.2;
    const step = Math.min(d, (run ? NOE_VITESSE.course : NOE_VITESSE.marche) * dt);
    this.x += (dx / d) * step;
    this.z += (dz / d) * step;
    v.walk = 1;
    v.run = run ? 1 : 0;
    if (Math.abs(dx) > 0.05) this.face(dx > 0 ? 1 : -1);
  }

  /** Pendant un geste, il suit sa cible qui bouge. */
  private drift(dt: number): void {
    const t = this.run?.g && this.world.foes().find((f) => f.id === this.run!.ids[0]);
    if (!t) return;
    const to = this.spot(t);
    const k = Math.min(1, dt * 3);
    this.x += Math.max(-4 * dt, Math.min(4 * dt, (to.x - this.x) * k));
    this.z += Math.max(-4 * dt, Math.min(4 * dt, (to.z - this.z) * k));
  }

  // --- Saut et retour --------------------------------------------------------

  private jump(to: Vector3, onHit?: (i: number) => void, onDone?: () => void): void {
    const v = this.view!;
    this.face(to.x >= this.x ? 1 : -1);
    this.jumpCd = NOE_REGLAGES.jumpCd;
    this.stats.jumps++;
    this.sound()?.saut();
    this.move = { from: this.position, to, vol: NOE_ACTIONS.saut.vol! };
    if (!onHit) {
      const t = this.world.foes().find((f) => f.id === this.target);
      this.run = this.begin(null, t ? [t.id] : []);
    }
    v.rate = NOE_REGLAGES.jumpRate;
    v.play('saut', onHit ?? (() => this.strike(this.run, NOE_REGLAGES.saut)), () => {
      v.rate = 1;
      this.move = null;
      this.end();
      onDone?.();
    });
  }

  private goBack(home: Vector3): void {
    this.letGo();
    this.target = 0;
    this.cadence = 0;
    this.stats.returns++;
    this.appuis.n = Math.max(this.appuis.n, APPUIS.reviveAppuis);
    this.face(home.x >= this.x ? 1 : -1);
    this.sound()?.saut();
    this.move = { from: this.position, to: home, vol: NOE_ACTIONS.retour.vol! };
    this.view!.play('retour', undefined, () => (this.move = null));
  }

  private fly(): void {
    const m = this.move!;
    const [a, b] = m.vol;
    const u = Math.max(0, Math.min(1, (this.view!.progres - a) / (b - a)));
    if (!this.view!.busy) {
      this.move = null;
      return;
    }
    this.x = m.from.x + (m.to.x - m.from.x) * u;
    this.z = m.from.z + (m.to.z - m.from.z) * u;
  }

  // --- La chaîne ---------------------------------------------------------------

  private begin(g: GesteDef | null, ids: number[]): Run {
    return { g, ids, sums: new Map(), touched: new Set(), cad: this.cadence, level: 1, crit: false };
  }

  /** La cible et ses voisins, selon le geste. */
  private gather(t: TeamFoe, foes: readonly TeamFoe[], n: number, reach2: boolean): number[] {
    const near = foes
      .filter((f) => f.id !== t.id && Math.abs(f.x - t.x) < 1.9 && Math.abs(f.z - t.z) < 1.7)
      .sort((a, b) => Math.hypot(a.x - t.x, a.z - t.z) - Math.hypot(b.x - t.x, b.z - t.z));
    const ids = [t.id, ...near.slice(0, n - 1).map((f) => f.id)];
    if (reach2) {
      const back = foes.find((f) => !ids.includes(f.id) && f.def.role === 'tireur' && f.x > t.x && f.x - t.x < 4);
      if (back) ids.push(back.id);
    }
    return ids;
  }

  private play(t: TeamFoe, foes: readonly TeamFoe[]): void {
    const p = this.host.profile();
    const chain = noeChain(p);
    const g = GESTE_NOE[chain[this.idx % chain.length]];
    const v = this.view!;
    const level = masteryOf(p.mastery[g.id] ?? 0).level;
    const chained = v.enchaine(g.id);
    if (!chained) {
      this.chatter('draw');
      this.stats.broken++;
      this.sound()?.degaine();
    } else {
      this.stats.chained++;
      this.tk.fire('chain');
    }
    const run = this.begin(g, this.gather(t, foes, g.targets + (level >= 3 ? 1 : 0), !!g.fx.reach2));
    run.level = level;
    const m = this.mods;
    if (this.idx % chain.length === 0) this.jokerUsed = false;
    const joker = !chained && m.joker && !this.jokerUsed && g.prend === 'petit' && this.idx > 0;
    if (joker) this.jokerUsed = true;
    run.cad = chained || joker ? Math.min(m.cadenceMax, this.cadence + 1) : Math.floor(this.cadence * m.cadenceKeep);
    // « Coup de rein » : une boucle entière sans casse, et le geste suivant porte double.
    this.clean = chained || joker ? this.clean + 1 : 0;
    if (m.loopBonus && this.clean > chain.length) {
      run.boost = 2;
      this.clean = 0;
    }
    if (this.sureCrit) {
      run.crit = true;
      this.sureCrit = false;
    }
    this.run = run;
    this.untouchable = !!g.fx.untouchable;
    const primary = this.pare.crans(t.id);
    // Le modèle dégaine en `NOE.draw` s : des « Poches » plus vives accélèrent tout le geste.
    const d = NOE_ACTIONS[g.id].dur;
    v.rate = m.vitesse * this.tk.buffRate * (chained ? 1 : (d + NOE.draw) / (d + NOE.draw * m.degainage));
    v.play(g.id, (i) => this.strike(run, g.dmg, i, primary), () => {
      v.rate = 1;
      this.cadence = run.cad;
      this.idx++;
      if (this.nextPare > 0 && g.id !== 'fusil') this.nextPare--;
      if (run.touched.size) this.learn(g.id);
      if (this.world.foes().some((f) => f.id === t.id)) this.chatter('survive');
      else this.chatter('kill');
      this.end();
    });
  }

  private learn(id: string): void {
    const m = this.host.profile().mastery;
    const before = masteryOf(m[id] ?? 0).level;
    m[id] = (m[id] ?? 0) + 1;
    const after = masteryOf(m[id]).level;
    if (after > before) this.host.mastered?.(id, after);
  }

  private end(): void {
    this.flush();
    this.run = null;
    this.untouchable = false;
  }

  /** Un chiffre par cible et par geste. */
  private flush(): void {
    const run = this.run;
    if (!run) return;
    for (const s of run.sums.values()) this.total(s.f, s.n);
    run.sums.clear();
  }

  /** Le chiffre d'un geste sur une cible : bien paré (7 crans et plus), il est gros. */
  private total(f: TeamFoe, n: number): void {
    const crans = this.pare.crans(f.id);
    if (crans < 7) return this.world.smallNumber(f, n, '#8fc0ff');
    const at = new Vector3(f.x + f.def.radius * 0.6, f.view.centerY() + 0.85 * (f.def.scale ?? 1), f.z);
    this.world.fx.number(at, fmt(n), 'crit', '#bfe4ff');
  }

  /**
   * Où ses effets « sur la cible » se posent : à la surface du gabarit, du côté de la salle
   * et de Noé. Au centre, un gros ennemi les avalerait.
   */
  private showOn(f: TeamFoe): void {
    if (!this.fx) return;
    const d = this.depth(f);
    // Avancé vers la salle, le point descend à l'image : on le remonte d'autant.
    this.fx.cible = new Vector3(f.x + Math.sign(this.x - f.x) * f.def.radius * 0.3, f.view.centerY() + (d - f.def.radius * (f.def.scale ?? 1)) * 0.35, f.z - d);
  }

  /**
   * Profondeur d'un modèle vers la salle : les gros (chaudron, coque) débordent largement de
   * leur gabarit. Mesurée une fois par espèce, au premier coup.
   */
  private depth(f: TeamFoe): number {
    let d = this.depths.get(f.def.id);
    if (d === undefined) {
      const r = f.def.radius * (f.def.scale ?? 1);
      const min = f.view.root?.getHierarchyBoundingVectors?.(true, (m) => m.isVisible).min;
      d = Math.max(r, Math.min(3, min ? f.z - min.z : r)) + 0.15;
      this.depths.set(f.def.id, d);
    }
    return d;
  }

  /** Un impact : à qui, combien, et les effets du geste. `i` : son rang (undefined : saut, riposte). */
  private strike(run: Run | null, dmg: number, i?: number, primaryCrans = 0): void {
    if (!run) return;
    const g = run.g;
    const foes = this.world.foes().filter((f) => f.burrow === 'none');
    let ids = run.ids.filter((id) => foes.some((f) => f.id === id));
    if (!ids.length) {
      // Sa cible est tombée : le reste va au plus proche, s'il y en a un à portée.
      const next = foes.filter((f) => Math.hypot(f.x - this.x, f.z - this.z) < 2.4)[0];
      if (!next) return;
      ids = run.ids = [next.id];
    }
    const n = g ? NOE_ACTIONS[g.id].hits!.length : 1;
    const first = i === 0;
    const last = i !== undefined && i === n - 1;
    const spread = !!g?.fx.spread;
    const share = ids.length > 1 && !spread ? Math.min(0.6, 1.4 / (ids.length - 1)) : 0;
    const list = spread ? [ids[(i ?? 0) % ids.length]] : ids;
    const center = foes.find((f) => f.id === list[0]);
    if (center) this.showOn(center);
    list.forEach((id, k) => {
      const f = foes.find((x) => x.id === id);
      if (f) this.hit(run, f, dmg * (k && !spread ? share : 1), k === 0 || spread, first, last, i);
    });
    if (!g) return;
    if (first && g.fx.cutLinks) this.world.cutLinks(99);
    if (last && g.fx.hasteAppui) this.appuis.hasten(g.fx.hasteAppui);
    if (last && g.fx.appuiTargets && run.touched.size >= g.fx.appuiTargets) this.appuis.gain(1);
    if (last && g.fx.appuiCrans && primaryCrans >= g.fx.appuiCrans) this.appuis.gain(1);
    if (last && g.fx.nextPare) this.nextPare = g.fx.nextPare;
  }

  private hit(run: Run, f: TeamFoe, dmg: number, primary: boolean, first: boolean, last: boolean, i: number | undefined): void {
    const g = run.g;
    const x = g?.fx ?? {};
    const role = f.def.role;
    const boss = role === 'caid';
    const big = boss || role === 'costaud';
    const crans = this.pare.crans(f.id);
    let d = this.atk * dmg * (1 + this.mods.cadenceBonus * run.cad) * (run.level >= 10 ? 1.1 : 1);
    const md = this.mods;
    const back = f.x - this.world.hero().x > NOE_REGLAGES.backFrom;
    if (back) d *= NOE_REGLAGES.backMul;
    // Ses bonus acquis (équipement, améliorations, talents), rassemblés pour les plafonner.
    let bonus = md.dmg * (boss ? md.dmgBoss : 1) * (back ? md.dmgBack : md.dmgMelee);
    bonus *= this.tk.buffDmg * this.tk.mul((c: Cond) => {
      switch (c) {
        case 'boss': return boss;
        case 'big': return big;
        case 'low': return f.hp < f.maxHp * 0.3;
        case 'healthy': return f.hp > f.maxHp * 0.8;
        case 'back': return back;
        case 'melee': return !back;
        case 'pare': return crans >= 5;
        case 'chained': return run.cad > 0;
        case 'crowd': return this.world.foes().length >= 3;
        case 'hurtHero': return this.world.hero().hpRatio < 0.5;
        case 'farm': return this.farm;
        default: return false;
      }
    });
    // Les majeurs (Coup de rein, Intouchable, Double fond) : des pointes qui se voient.
    let major = run.boost ?? 1;
    if (md.fullAppuiDmg && this.appuis.n >= APPUIS.ceil) major *= 1 + md.fullAppuiDmg;
    if (md.doubleEvery && ++this.hitN % md.doubleEvery === 0) major *= 2;
    // Le plafond porte sur la MOYENNE de tous ses acquis (attaque et vitesse comprises) :
    // les pointes restent entières, l'ensemble ne dépasse pas `bonusCap`.
    this.invest += (bonus * major * this.gain * md.vitesse - this.invest) * 0.02;
    const trim = this.invest > NOE_REGLAGES.bonusCap ? NOE_REGLAGES.bonusCap / this.invest : 1;
    d *= bonus * major * trim;
    if (x.bonus?.roles.includes(role)) d *= x.bonus.mul;
    if (x.below && crans < x.below.n) d *= x.below.mul;
    if (x.finisher) d *= 1 + x.finisher.per * crans;
    d *= this.edge(f.id, boss, crans) * noeVarietyMul(noeChain(this.host.profile()).length);
    const crit = run.crit || (!!x.critLast && last) || Math.random() < this.crit + (x.critPlus ?? 0);
    if (crit) {
      d *= this.critMul * (this.vulns.get(f.id)?.mul ?? 1);
      // « Mise à nu » sur ses propres critiques : elle compte dans le plafond de ses bonus.
      d *= 1 + (this.critVuln(f.id) - 1) * trim;
      this.tk.fire('crit');
      this.chatter('crit');
    }
    if (f.shell) d *= SHELL.burn;
    else if (big && !x.ignoreGuard) d *= this.world.guard(f.id);
    if (!x.ignoreShield && this.world.shielded(f)) d *= 0.7;
    if (boss && run.budget !== undefined) {
      d = Math.min(d, run.budget / Math.max(1, this.foeTaken(f.id)));
      run.budget = Math.max(0, run.budget - d * Math.max(1, this.foeTaken(f.id)));
      if (d < 1) return;
    }
    // Ses petites lames ne coupent pas l'élan de l'ennemi : qui le frappe le finit.
    const before = f.hp;
    // Compté avant de porter : un coup mortel fait passer par `foeDies`.
    this.own += Math.min(before, d);
    const done = this.world.hurtFoe(f.id, d, '#8fc0ff', false, false, true);
    if (!done) return;
    this.own += Math.max(0, Math.min(before, done) - Math.min(before, d));
    run.touched.add(f.id);
    this.stats.dmg += Math.min(before, done);
    if (g) {
      const s = (this.stats.gestes[g.id] ??= { n: 0, hits: 0, dmg: 0 });
      s.hits++;
      s.dmg += done;
      if (first && primary) s.n++;
    }
    const sum = run.sums.get(f.id);
    if (sum) sum.n += done;
    else run.sums.set(f.id, { f, n: done });
    if (!this.world.foes().includes(f)) {
      // Tombé : son total s'affiche, et les croûtons sautent.
      this.total(f, run.sums.get(f.id)!.n);
      run.sums.delete(f.id);
      if (this.mods.koAppui) this.appuis.gain(1);
      if (x.splash) {
        for (const o of [...this.world.foes()]) {
          if (Math.hypot(o.x - f.x, o.z - f.z) < 1.6 && o.burrow === 'none') this.world.hurtFoe(o.id, this.atk * x.splash, '#8fc0ff', false, true);
        }
      }
      return;
    }
    const was = this.pare.crans(f.id);
    this.pare.hit(f.id);
    // La montée se lit sur les gros gabarits : à mi-course, puis au bout.
    if (big && was < 5 && this.pare.crans(f.id) >= 5) this.world.fx.number(new Vector3(f.x, f.view.centerY() + 1.2, f.z), 'Paré !', 'miss', '#bfe4ff');
    if (this.mods.pare > 0 && Math.random() < this.mods.pare) this.pare.hit(f.id);
    if (crit && x.careCrit) this.pare.add(f.id, 1);
    if (x.pareEvery && i !== undefined && (i + 1) % x.pareEvery === 0) this.pare.add(f.id, 1);
    const id = f.id;
    const caid = boss ? 0.4 : 1;
    if (first || (x.spread && i !== undefined && i < run.ids.length)) {
      const bonus = (x.pare ?? 0) + (run.level >= 6 ? 1 : 0) + (this.nextPare > 0 && g && g.id !== 'fusil' ? 1 : 0)
        + (x.pareGreedy && (role === 'soutien' || this.world.intel(id).parts > 0) ? x.pareGreedy : 0);
      if (g && bonus) this.pare.add(id, bonus);
      if (x.guardCut) this.cuts.set(id, { keep: x.guardCut.keep, until: this.time + x.guardCut.s });
      if (x.weaken) this.world.weaken(id, x.weaken.k, x.weaken.s * caid);
      if (x.noHeal) this.world.noHeal(id, x.noHeal * caid);
      if (x.noRegrow) this.pare.hold(id, x.noRegrow);
      if (this.mods.noRegrow) this.pare.hold(id, 999);
      if (x.mark) this.marks.set(id, this.time + x.mark);
      if (x.critVuln) this.vulns.set(id, { mul: x.critVuln.mul, until: this.time + x.critVuln.s });
      if (x.irisBonus) this.iris.set(id, { mul: x.irisBonus.mul, until: this.time + x.irisBonus.s });
      if (x.inherit) this.inherit.add(id);
      if (x.shell) this.world.breakShell(id, x.shell);
      if (x.snuff) this.world.snuff(id);
    }
    if (last) {
      if (x.stun) this.world.stun(id, x.stun * caid);
      if (x.blind) this.world.blind(id, x.blind);
      if (x.finisher) this.pare.add(id, x.finisher.then);
      // Dépouiller : assez paré, toute la carapace saute ; sinon, des crans.
      if (x.rip && crans >= x.rip.need) this.world.breakShell(id, 99);
      else if (x.rip) this.pare.add(id, x.rip.else);
    }
    // Perroquet : dix coups le font fuir. Cupide : après huit coups, la poche se découd.
    const count = (this.counts.get(id) ?? 0) + 1;
    this.counts.set(id, count);
    const intel = this.world.intel(id);
    if (intel.parrot && count >= 10) this.world.scareParrot(id);
    if (intel.parts > 0 && count % 8 === 0) this.world.unpocket(id);
  }

  // --- Capacités -------------------------------------------------------------

  private autoCast(foes: readonly TeamFoe[]): void {
    if (!foes.length || this.rest > 0) return;
    const boss = foes.some((f) => f.def.role === 'caid');
    const crowd = foes.length >= 4;
    if (this.appuis.n <= 0) this.abilities.use('plats');
    if (this.view!.busy) return;
    if (boss || crowd) {
      this.abilities.use('chaud');
      if (this.abilities.ready('ultime') && this.abilities.use('ultime')) return;
    }
    if (foes.length >= 3 && this.abilities.ready('coupeFile') && this.abilities.use('coupeFile')) return;
    const h = this.world.hero();
    if (foes.some((f) => f.x - h.x > 3 && (f.def.role === 'tireur' || f.def.role === 'soutien' || boss))) this.abilities.use('derriere');
  }

  /** Lance une capacité ; faux si rien à faire. */
  cast(c: NoeCap): boolean {
    const v = this.view;
    if (!v || this.down > 0 || !this.standing || this.move) return false;
    const h = this.world.hero();
    const foes = this.world.foes().filter((f) => f.burrow === 'none' && f.x - h.x < 13 && f.x - h.x > -1.6 && f.x - h.x <= this.porteeMax + 1);
    const done = () => {
      this.tk.fire('ability');
      return (this.stats.caps[c] = (this.stats.caps[c] ?? 0) + 1) > 0;
    };
    if (c === 'plats') {
      this.appuis.gain(APPUIS.max);
      this.perfect = 4 * this.mods.capDur;
      this.say('Entre deux plats.', 1.4);
      return done();
    }
    if (c === 'chaud') {
      this.chaud = 6 * this.mods.capDur;
      this.pare.rate = 2;
      this.say('Chaud devant !', 1.4);
      return done();
    }
    if (!foes.length) return false;
    this.flush();
    if (c === 'derriere') {
      const t = this.choose(foes);
      this.aim(t);
      this.rest = 0;
      this.sureCrit = true;
      this.appuis.gain(1);
      this.say('Derrière !', 1.2);
      this.jump(this.spot(t));
      return done();
    }
    if (c === 'coupeFile') {
      const end = [...foes].sort((a, b) => b.x - a.x)[0];
      this.letGo();
      this.target = end.id;
      const run = (this.run = this.begin(null, foes.map((f) => f.id)));
      // Toute la ligne : un coup et trois crans à chacun, à la réception.
      this.say('Coupe-file !', 1.2);
      this.jump(
        this.spot(end),
        (i) => {
          if (i !== 0) return;
          for (const id of run.ids) {
            const f = this.world.foes().find((x) => x.id === id && x.burrow === 'none');
            if (!f) continue;
            this.hit(run, f, NOE_REGLAGES.coupeFile, false, false, false, undefined);
            this.pare.add(id, 3);
          }
        },
      );
      return done();
    }
    // « Tout le harnais ! » : quarante petits coups répartis, chaque cible monte à dix.
    const near = [...foes].sort((a, b) => Math.abs(a.x - this.x) - Math.abs(b.x - this.x));
    const run = (this.run = this.begin(null, near.slice(0, 5).map((f) => f.id)));
    run.cad = this.cadence;
    const boss = near.find((f) => f.def.role === 'caid');
    if (boss) run.budget = boss.maxHp * PARE.bossHit;
    this.face(near[0].x >= this.x ? 1 : -1);
    this.sound()?.ultime();
    this.say('Tout le harnais !', 1.6);
    v.play(
      'ultime',
      (i) => {
        const alive = run.ids.filter((id) => this.world.foes().some((f) => f.id === id && f.burrow === 'none'));
        if (!alive.length) return;
        const f = this.world.foes().find((x) => x.id === alive[i % alive.length])!;
        this.showOn(f);
        this.hit(run, f, NOE_REGLAGES.ultime, true, i < alive.length, false, undefined);
        if (i >= 40 - alive.length) this.pare.add(f.id, PARE.max);
      },
      () => this.end(),
    );
    return done();
  }

  // --- Coups reçus -------------------------------------------------------------

  hurt(dmg: number, _kind?: 'ink' | 'link', info?: HitInfo): void {
    if (!this.standing) return;
    const v = this.view!;
    const at = new Vector3(this.x, 1.95, this.z);
    // Un coup lourd annoncé lui en coûte davantage.
    if (this.appuis.spend(info?.heavy && this.perfect <= 0 ? NOE_REGLAGES.heavyCost : 1)) {
      this.stats.dodged++;
      this.tk.fire('dodge');
      this.chatter('dodge');
      this.world.fx.number(at, 'Raté !', 'miss', '#8fc0ff');
      const perfect = info?.from !== 'phase' && (!!info?.heavy || this.perfect > 0);
      if (perfect && this.riposteCd <= 0 && info?.foe !== undefined && this.riposte(info.foe)) return;
      this.sound()?.esquive();
      if (!v.busy) v.esquiver(this.z > (FLOOR_Z_MIN + FLOOR_Z_MAX) / 2 ? 'salle' : 'mur');
      return;
    }
    // Encre, fil, éclats : à court d'appuis, « Trop tard » les esquive aussi.
    if ((info?.from === 'phase' || info?.zone) && this.zoneDodge()) return;
    this.stats.taken++;
    // Sans appui, il ne tient pas : un coup lui prend au moins cette part de ses PV nus.
    this.wound(Math.max(dmg, this.bareHp * (info?.heavy ? NOE_REGLAGES.hitHeavy : NOE_REGLAGES.hitLight)));
  }

  private wound(dmg: number): void {
    const v = this.view!;
    const at = new Vector3(this.x, 1.95, this.z);
    dmg *= this.tk.buffTaken;
    this.hp -= dmg;
    if (this.hp > 0) this.tk.fire('hurt');
    v.hurtFlash();
    this.world.fx.number(at, `-${fmt(Math.max(1, Math.round(dmg)))}`, 'hurt');
    if (this.hp > 0) {
      this.chatter('hurt');
      if (!v.busy) v.play('touche');
      return;
    }
    this.hp = 0;
    this.down = this.mods.downS;
    this.stats.downs++;
    this.stop();
    this.cadence = 0;
    this.sound()?.chute();
    v.play('ko');
    this.say(this.any(this.lines().down), 1.8);
  }

  /** Esquive parfaite : quatre coups éclair sur l'attaquant. Le geste coupé reprendra. */
  private riposte(id: number): boolean {
    const f = this.world.foes().find((x) => x.id === id && x.burrow === 'none');
    if (!f || Math.hypot(f.x - this.x, f.z - this.z) > 3 || this.move) return false;
    this.flush();
    this.stats.perfect++;
    this.tk.fire('perfect');
    this.chatter('perfect');
    this.riposteCd = this.mods.riposteCd;
    this.appuis.hasten(1);
    this.sound()?.esquive(true);
    const run = (this.run = this.begin(null, [id]));
    run.cad = this.cadence;
    if (f.def.role === 'caid') run.budget = f.maxHp * PARE.bossHit;
    this.pare.add(id, APPUIS.riposte.pare);
    this.face(f.x >= this.x ? 1 : -1);
    const mark = this.marks.has(id) ? 1.1 : 1;
    // L'animation compte quatre coups : des coups en plus pèsent sur chacun.
    const more = (this.mods.riposteHits / APPUIS.riposte.hits) * this.mods.riposte;
    if (this.mods.riposteStun) this.world.stun(id, this.mods.riposteStun * (f.def.role === 'caid' ? 0.4 : 1));
    this.view!.play('riposte', () => this.strike(run, NOE_REGLAGES.riposte * mark * more), () => this.end());
    return true;
  }

  // --- Ce qu'il change pour l'équipe -----------------------------------------

  /**
   * Ce que le Paré ajoute à SES coups, en plus de ce que l'équipe en tire déjà (`foeTaken`,
   * appliqué à tous les coups) : au total `PARE.own` par cran.
   */
  private edge(id: number, boss: boolean, crans: number): number {
    if (!crans) return 1;
    const cap = 1 + (boss ? PARE.capBoss : PARE.cap);
    const own = 1 + (boss ? PARE.ownBoss : PARE.own) * this.mods.parePer * crans;
    return Math.max(1, Math.min(own, cap) / this.foeTaken(id));
  }

  foeTaken(id: number): number {
    const n = this.pare.crans(id);
    if (!n) return 1;
    const f = this.world.foes().find((x) => x.id === id);
    if (!f) return 1;
    const boss = f.def.role === 'caid';
    const own = 1 + (boss ? PARE.boss : PARE.per) * this.mods.parePer * n;
    // Tous les « dégâts subis » confondus ne passent pas le plafond.
    const cap = 1 + (boss ? PARE.capBoss : PARE.cap);
    return Math.max(1, Math.min(own, cap / this.world.otherTaken(id)));
  }

  guardKeep(id: number): number {
    return (1 - PARE.guard * Math.min(PARE.max, this.pare.crans(id))) * (this.cuts.get(id)?.keep ?? 1);
  }

  reactionTaken(id: number): number {
    return this.iris.get(id)?.mul ?? 1;
  }

  gaspardHit(id: number, tags: readonly string[], crit: boolean, suite: boolean): number {
    let m = this.marks.has(id) ? 1.1 : 1;
    if (this.pare.crans(id) >= this.pare.max) {
      if (crit) m *= this.mods.maxCritAll;
      if (!suite && this.mods.passChef) this.appuis.gain(1);
    }
    if (crit) m *= this.vulns.get(id)?.mul ?? 1;
    if (!suite && tags.includes('lourd') && this.pare.crans(id) >= PARE.max) {
      m *= 1.25;
      this.pare.set(id, 5);
      const f = this.world.foes().find((x) => x.id === id);
      if (f) {
        // Une annonce par ennemi fort ; ensuite, et sur le menu fretin, un simple éclat.
        const strong = (f.def.role === 'caid' || f.def.role === 'costaud') && !this.told.has(id);
        if (strong) this.told.add(id);
        const at = new Vector3(f.x, f.view.centerY() + (strong ? 1.4 : 0.9), f.z);
        this.world.fx.number(at, strong ? 'Mise à nu !' : '✦', strong ? 'crit' : 'miss', '#8fc0ff');
      }
    }
    return m;
  }

  /**
   * Un légume qui tombe à ses pieds éclate : un appui pour s'écarter, sinon il encaisse.
   * En rafale (une vague qui s'effondre autour de lui), ses appuis n'y suffisent plus.
   */
  private splinters(id: number): void {
    const f = this.world.foes().find((x) => x.id === id);
    if (!f || !this.standing || Math.hypot(f.x - this.x, f.z - this.z) > NOE_REGLAGES.splashR) return;
    // Les gros éclatent plus fort : un coup lourd.
    const heavy = f.def.role === 'caid';
    this.world.after(0.12, () => this.hurt(0, undefined, { from: 'contact', heavy, zone: true }));
  }

  foeDies(id: number): void {
    this.splinters(id);
    this.gone += this.seen.get(id) ?? 0;
    this.seen.delete(id);
    this.told.delete(id);
    if (this.inherit.delete(id) || this.mods.pareSpread) {
      const me = this.world.foes().find((f) => f.id === id);
      const n = this.pare.crans(id);
      const next = me && this.world.foes().filter((f) => f.id !== id).sort((a, b) => Math.abs(a.x - me.x) - Math.abs(b.x - me.x))[0];
      if (next && n) this.pare.add(next.id, n);
    }
    this.pare.forget(id);
    for (const m of [this.marks, this.vulns, this.cuts, this.iris, this.counts]) m.delete(id);
    if (id === this.claimed) this.claimed = 0;
    if (id === this.target) this.target = 0;
  }

  // --- Paroles et scènes -------------------------------------------------------

  /** Avant un caïd, si personne n'a pris la parole avant lui. */
  bossTalk(_family: string): boolean {
    if (!this.standing || !this.free() || Math.random() > 0.35) return false;
    const talks = NOE_BOSS_TALKS.filter((t) => this.host.withIris?.() || t.every((l) => l.who !== 'iris'));
    if (talks.length && Math.random() < 0.5) this.converse(this.any(talks), 0.3);
    else this.say(this.any(this.lines().bossStart));
    return true;
  }

  victory(): boolean {
    if (!this.active || this.down > 0 || this.move) return false;
    this.stop();
    this.view?.play('victoire');
    if (!this.standing || !this.free() || Math.random() > 0.3) return false;
    if (this.host.withIris?.() && Math.random() < 0.6) this.converse(this.any(NOE_VICTORY_TALKS), 0.4);
    else this.say(this.any(this.lines().stageClear));
    return true;
  }

  /** Il se tait (un autre a la scène), sauf pendant son arrivée. */
  hush(): void {
    if (this.scene) return;
    this.talk = [];
    this.talkT = 0;
    this.said = null;
  }

  /** La scène d'arrivée : il attend une cible, puis passe par-dessus. */
  private arrival(): void {
    const v = this.view!;
    if (this.arriving === 'saut') return;
    v.combat = 1;
    const h = this.world.hero();
    const foes = this.world.foes().filter((f) => f.burrow === 'none' && f.x - h.x < 9);
    const t = foes.find((f) => f.def.role === 'tireur') ?? foes[0];
    if (!t) return;
    this.arriving = 'saut';
    this.target = t.id;
    this.sound()?.saut();
    this.say('Derrière !', 1.4);
    const run = (this.run = this.begin(null, [t.id]));
    this.jump(
      this.spot(t),
      () => {
        // Sept coups, et la cible tombe.
        this.strike(run, 0);
        const f = this.world.foes().find((x) => x.id === t.id);
        if (f) this.world.hurtFoe(f.id, f.maxHp / 6.5, '#8fc0ff', false, true);
      },
      () => {
        this.arriving = null;
        this.host.arrived?.();
        this.dialogue();
      },
    );
  }
}
