// Moteur d'états : les sauces posées sur chaque ennemi, leurs effets, les huit réactions,
// la propagation, et ce que les coups de Gaspard en tirent. Aucun rendu : le moteur parle
// au combat par `ReactionHost` et raconte ce qui se passe par `SauceEvent`.
//
// Comment brancher (combat.ts)
// ----------------------------
// 1. `const sauces = new SauceEngine(host)` : `host` implémente `ReactionHost`.
//    `targets()` renvoie les ennemis vivants (un `Enemy` enrichi de `role` et `ing`,
//    soit `typesOf(def.id)[0]` ; `hidden` = enterré). `damage(id, n, source)` retire les PV,
//    affiche le nombre, applique SEULEMENT le bouclier du soutien :
//    `n * (blindé ? 1 - 0.3 * sauces.mods(id).guardKeep : 1)`, puis tue si besoin.
//    `breakShell(id, n)` = `this.breakShell(e, n)` ; `stun(id, s)` = `e.stun = max(e.stun, s)`.
// 2. `kill(e)` : appeler `sauces.kill(e.id)` AVANT de retirer l'ennemi (talents de saut).
//    `clearField` : `sauces.clear()`.
// 3. Chaque image jouée : `sauces.update(dt)`.
// 4. `updateEnemy` : `const m = sauces.mods(e.id)` : vitesse × `m.move` (0 : ne marche
//    pas), `e.cd -= dt * m.attack` (0 : n'attaque pas), `m.lifted` soulève le modèle de
//    quelques cm, `m.caramel` le fige ; soins du soutien × `mods(soutien).heal` puis
//    × `mods(soigné).heal`. Quand l'ennemi avance réellement : `sauces.step(e.id)`.
// 5. `strike` (Gaspard), pour chaque cible :
//    - garde des gros : `guard = 1 - (1 - guard) * m.guardKeep` ;
//    - chance de critique : `+ m.critBonus` ;
//    - après le tirage : `dmg *= sauces.gaspardHit(e.id, { tags: move.tags, crit })`.
//    `damageZone` et `updateBurns` (capacités de Gaspard) : `dmg *= m.taken`.
// 6. Marée (`updateTide`), quand le front touche un ennemi : `sauces.rinse(e.id)`.
// 7. Les événements (`host.emit`) pilotent effets, sons et répliques.

import type { IngType } from './ingredients';
import type { Role } from '../content/types';
import { S, SAUCES, reactionFor, sensitivity, type ReactionId, type SauceId } from './sauces';
import { IT, type IrisTalentId } from './talents-iris';
import type { Cond, TalentRuntime } from './talent-effects';
import { RF, type ZoneGenre } from './formes';

/** Ce que le moteur doit savoir d'un ennemi. */
export interface ReactionTarget {
  id: number;
  role: Role;
  ing: IngType;
  x: number;
  z: number;
  radius: number;
  hp: number;
  maxHp: number;
  /** Crans de carapace restants (région 2). */
  shell?: number;
  /** Intouchable (enterré). */
  hidden?: boolean;
}

export type DamageSource = 'tir' | 'brulure' | 'reaction' | 'eclats';

export type SauceEvent =
  | { type: 'pose'; id: number; sauce: SauceId }
  | { type: 'reaction'; id: number; reaction: ReactionId; full: boolean; spread: number[] }
  | { type: 'spread'; from: number; to: number; what: 'feu' | 'corrosion' | 'glisse' }
  | { type: 'fall'; id: number }
  | { type: 'shatter'; id: number; neighbours: number[] }
  | { type: 'flambage'; ids: number[] }
  | { type: 'rinse'; id: number }
  // Secondes formes (game/formes.ts).
  | { type: 'zone'; genre: ZoneGenre; x: number; z: number; r: number; dur: number }
  | { type: 'zoneFin'; genre: ZoneGenre }
  | { type: 'bombe'; id: number; delai: number }
  | { type: 'eclate'; id: number; ids: number[] };

export interface ReactionHost {
  targets(): readonly ReactionTarget[];
  damage(id: number, amount: number, source: DamageSource): void;
  breakShell(id: number, notches: number): void;
  stun(id: number, seconds: number): void;
  /** Durée des sauces posées sur lui (équipe). */
  sauceDur?(id: number): number;
  /** Ce qu'un critique prend en plus sur lui (équipe). */
  critVuln?(id: number): number;
  emit(ev: SauceEvent): void;
}

/** Réglages chiffrés des réactions (« plein » ; l'ordre inverse en donne la moitié). */
export const R = {
  half: 0.5,
  /** Sauces posées à la fois sur un ennemi. */
  layers: 2,
  /** Une même réaction ne reprend pas tout de suite sur la même cible. */
  cooldown: 3,
  cooldownBoss: 5,
  /** Huile pimentée. */
  hotDps: 1,
  hotS: 6,
  hotSpreadAt: 1.2,
  hotSpreadN: 2,
  hotSpreadR: 1.9,
  hotSpreadShare: 0.55,
  /** Caramélisation. */
  caramelS: 5,
  freezeS: 2.5,
  freezeBossS: 0.8,
  freezeImmune: 3,
  freezeImmuneBoss: 8,
  breakMul: 2.6,
  breakMulHalf: 1.6,
  breakBoss: 1.45,
  breakBossHalf: 1.25,
  shards: 1.8,
  shardsR: 1.7,
  /** Effervescence. */
  fizzDmg: 3,
  fizzR: 1.8,
  fizzMax: 5,
  fizzNotches: 2,
  /** Émulsion. */
  emuN: 3,
  emuR: 2.3,
  emuS: 6,
  emuDmg: 0.8,
  /** Marinade. */
  marS: 5,
  marTaken: 1.12,
  marTakenBoss: 1.08,
  marCrit: 0.08,
  /** Lame de sabre dans une garde corrodée. */
  sabreCorroded: 1.1,
  /** Carapace : part des tirs et des brûlures qui passe (l'acide passe en entier). */
  shellMul: 0.5,
  shellCd: 1.5,
  /** Plafonds sur les caïds (part de leurs PV max). */
  bossHitCap: 0.06,
  bossDpsCap: 0.02,
  takenCap: 1.5,
  takenCapBoss: 1.2,
  /** Sur un caïd, tout ce que fait Iris passe à cette part (cible unique : elle pèserait trop). */
  bossDmg: 0.6,
  /** Un caïd garde mieux sa garde sous l'acide. */
  corrosionKeepBoss: 0.75,
  /** Et ses critiques en plus sous marinade. */
  marCritBoss: 0.06,
  /** Choc thermique : multiple de l'attaque, sur la cible et ses voisins. */
  chocDmg: 2,
  chocN: 2,
  chocR: 2,
  /** Boucanage. */
  boucS: 5,
  boucTaken: 1.1,
  boucTakenBoss: 1.06,
  /** Bonne morsure : voisins gagnés par le Mordant. */
  biteN: 3,
  biteR: 2.4,
  /** Ultime : éclaboussure de chaque ennemi. */
  detonateSpray: 1.2,
};

interface Posed {
  sauce: SauceId;
  t: number;
  atk: number;
  potency: number;
  /** Grasse : la chute a déjà eu lieu. Piquante : attisements (braise). */
  n: number;
  /** Brûlure renforcée (Fontaine à Regrets). */
  boost?: number;
  /** Posée par nappage (voisin d'une seconde forme) : sa réaction n'a que demi-effet. */
  light?: boolean;
}

/** Force d'un tir au moment où sa sauce se pose. */
export interface Dose {
  atk: number;
  dmg?: number;
  duration?: number;
  potency?: number;
  critMul?: number;
}

/** La zone au sol en cours (une seule à la fois) : elle nappe chaque ennemi une fois. */
interface Zone {
  /** Rideau : projectiles qu'il peut encore arrêter. */
  tirs?: number;
  genre: ZoneGenre;
  x: number;
  z: number;
  r: number;
  t: number;
  seen: Set<number>;
  dose: Dose;
}

interface State {
  posed: Posed[];
  /** Huile pimentée (ou feu propagé). */
  hot?: { dps: number; t: number; spreadIn: number };
  burnTick: number;
  caramel?: { t: number; full: boolean; atk: number };
  freeze: number;
  freezeImmune: number;
  float: number;
  floatImmune: number;
  corr: number;
  slip: { t: number } | null;
  vuln?: { t: number; taken: number; crit: number };
  fallCd: number;
  shellCd: number;
  cd: Partial<Record<ReactionId, number>>;
  /** Mordant : coups de Gaspard encore renforcés, et temps restant. */
  bite?: { n: number; t: number };
  /** Le coup de Gaspard en cours profite du Mordant (impacts suivants). */
  biting: boolean;
  /** Boucanage : plus aucun soin reçu. */
  sealed: number;
  /** Rondelle Ricochet : ses coups portent moins fort (part retirée, temps restant). */
  weak?: { k: number; t: number };
}

export interface Mods {
  /** Vitesse de marche (0 : sur place). */
  move: number;
  /** Vitesse de recharge des attaques (0 : n'attaque pas). */
  attack: number;
  /** Part de la garde et du bouclier qui tient encore (1 : intacte). */
  guardKeep: number;
  /** Multiplicateur des dégâts reçus. */
  taken: number;
  critBonus: number;
  /** Soins reçus et donnés. */
  heal: number;
  lifted: boolean;
  caramel: boolean;
  burning: boolean;
  slippery: boolean;
  sauces: SauceId[];
  /** Coco givrée : mèche et brûlure de l'ennemi éteintes. */
  quench: boolean;
  /** Boucanée : ne voit ni la bourse ni les soins. */
  smoked: boolean;
  /** Part de ses coups qui tombent à côté. */
  miss: number;
  bitten: boolean;
  /** Part retirée aux dégâts de ses coups. */
  weak: number;
}

export interface GaspardHit {
  tags: readonly string[];
  crit?: boolean;
  /** Impact suivant du même coup (le Mordant compte des coups, pas des impacts). */
  suite?: boolean;
}

const NONE: Mods = { move: 1, attack: 1, guardKeep: 1, taken: 1, critBonus: 0, heal: 1, lifted: false, caramel: false, burning: false, slippery: false, sauces: [], quench: false, smoked: false, miss: 0, bitten: false, weak: 0 };

const fresh = (): State => ({ posed: [], burnTick: S.burnTick, freeze: 0, freezeImmune: 0, float: 0, floatImmune: 0, corr: 0, slip: null, fallCd: 0, shellCd: 0, cd: {}, biting: false, sealed: 0 });

export class SauceEngine {
  talents: { has(id: IrisTalentId): boolean } = new Set<IrisTalentId>();
  /** Bonus de talents décrits en données, et ce que le moteur ne voit pas lui-même. */
  tk: TalentRuntime | null = null;
  readonly env = { farm: false, hurtHero: false };
  private states = new Map<number, State>();
  private later: { t: number; fn: () => void }[] = [];
  private fires = 0;
  private links = 0;
  /** Attaque d'Iris au dernier tir (éclats et flambages). */
  private atk = 0;

  constructor(private host: ReactionHost) {}

  private get(id: number): State {
    let s = this.states.get(id);
    if (!s) this.states.set(id, (s = fresh()));
    return s;
  }

  private target(id: number): ReactionTarget | undefined {
    const t = this.host.targets().find((x) => x.id === id);
    return t && t.hp > 0 && !t.hidden ? t : undefined;
  }

  private near(id: number, x: number, z: number, r: number, max: number): ReactionTarget[] {
    return this.host
      .targets()
      .filter((t) => t.id !== id && t.hp > 0 && !t.hidden && Math.hypot(t.x - x, t.z - z) < r + t.radius * 0.5)
      .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))
      .slice(0, max);
  }

  posed(id: number): SauceId[] {
    return this.states.get(id)?.posed.map((p) => p.sauce) ?? [];
  }

  burning(id: number): boolean {
    const s = this.states.get(id);
    return !!s && (!!s.hot || s.posed.some((p) => p.sauce === 'piquante'));
  }

  /** La sauce `sauce` tirée sur `id` déclencherait-elle une réaction ? */
  wouldReact(id: number, sauce: SauceId): { id: ReactionId; full: boolean } | null {
    const s = this.states.get(id);
    if (!s) return null;
    const p = this.partner(s, sauce);
    return p ? p.r : null;
  }

  /** La sauce du dessus réagit : la dernière posée parmi les compatibles. L'ordre se lit ainsi. */
  private partner(s: State, sauce: SauceId): { p: Posed; r: { id: ReactionId; full: boolean } } | null {
    for (let i = s.posed.length - 1; i >= 0; i--) {
      const p = s.posed[i];
      const r = reactionFor(p.sauce, sauce);
      if (r && (s.cd[r.id] ?? 0) <= 0) return { p, r };
    }
    return null;
  }

  /** Dégâts des réactions d'Iris (ses améliorations et son équipement). */
  reactionMul = 1;

  /** Bonus de talents sur les dégâts faits à `t` ; `kind` : ce qui frappe. */
  private bonus(s: State, t: ReactionTarget, kind: Cond): number {
    if (!this.tk) return 1;
    return this.tk.buffDmg * this.tk.mul((c) => {
      switch (c) {
        case 'boss': return t.role === 'caid';
        case 'big': return t.role === 'caid' || t.role === 'costaud';
        case 'low': return t.hp < t.maxHp * 0.3;
        case 'healthy': return t.hp > t.maxHp * 0.8;
        case 'crowd': return this.host.targets().filter((x) => x.hp > 0).length >= 3;
        case 'two': return s.posed.length >= 2;
        case 'sauced': return s.posed.length > 0;
        case 'farm': return this.env.farm;
        case 'hurtHero': return this.env.hurtHero;
        default: return c === kind;
      }
    });
  }

  /** Dégâts d'un effet de talent sur un ennemi. */
  strike(id: number, amount: number): void {
    this.hurt(id, amount, 'eclats');
  }

  /** Met le feu à un ennemi (effet de talent). */
  kindle(id: number, dps: number, seconds: number): void {
    if (this.target(id)) this.ignite(this.get(id), dps, seconds, 0);
  }

  // --- Tir d'Iris -----------------------------------------------------------------

  /** Impact d'un tir : dégâts directs puis sauce posée (ou réaction). */
  shoot(id: number, sauce: SauceId, o: Dose): void {
    if (!this.target(id)) return;
    this.direct(id, sauce, o);
    this.apply(id, sauce, o);
  }

  /** Les dégâts directs d'un jet. `principale` : elle seule entame la carapace et reçoit les
   * talents d'acide (Décapant, Zeste). */
  direct(id: number, sauce: SauceId, o: Dose, principale = true): void {
    const t = this.target(id);
    if (!t) return;
    this.atk = o.atk;
    const s = this.get(id);
    let d = o.atk * (o.dmg ?? SAUCES[sauce].dmg) * sensitivity(sauce, t.ing) * this.taken(s, t) * (o.critMul ?? 1);
    if ((o.critMul ?? 1) > 1) d *= this.host.critVuln?.(t.id) ?? 1;
    // La garde des gros gabarits tient contre un jet, sauf si l'acide l'a entamée.
    if (t.role === 'costaud' || t.role === 'caid') {
      const guard = t.role === 'caid' ? 0.75 : 0.6;
      d *= 1 - (1 - guard) * this.guardKeep(s, t);
    }
    d *= this.bonus(s, t, sauce as Cond);
    if (t.role === 'caid') d *= R.bossDmg;
    if (t.shell) {
      if (sauce !== 'acide') d *= R.shellMul;
      else if (principale && s.shellCd <= 0) {
        s.shellCd = R.shellCd;
        this.host.breakShell(id, this.talents.has('decapant') ? IT.decapantNotches : 1);
      }
    }
    if (principale && sauce === 'acide' && this.talents.has('decapant')) d *= IT.acideDmg;
    this.host.damage(id, Math.max(1, Math.round(d)), 'tir');
    if (principale && sauce === 'acide' && this.talents.has('zeste')) {
      for (const n of this.near(id, t.x, t.z, IT.zesteR, 1)) this.hurt(n.id, d * IT.zesteSplash, 'eclats');
    }
  }

  /**
   * Nappage des secondes formes : la sauce se pose sans jamais réagir. Sur un ennemi qui
   * porte déjà un partenaire de réaction, rien n'est posé : la préparation reste intacte.
   */
  coat(id: number, sauce: SauceId, o: Dose): boolean {
    const t = this.target(id);
    if (!t) return false;
    const s = this.get(id);
    if (s.posed.some((p) => reactionFor(p.sauce, sauce))) return false;
    this.atk = o.atk;
    this.pose(s, t, sauce, o, true);
    return true;
  }

  /** Fontaine à Regrets : la cible arrosée jusqu'au bout encaisse davantage, de tous. */
  tenderize(id: number): void {
    const t = this.target(id);
    if (!t) return;
    const s = this.get(id);
    const taken = 1 + (t.role === 'caid' ? RF.attendriCaid : RF.attendri);
    s.vuln = { t: Math.max(RF.attendriS, s.vuln?.t ?? 0), taken: Math.max(s.vuln?.taken ?? 1, taken), crit: s.vuln?.crit ?? 0 };
  }

  /** Rondelle Ricochet : pendant un moment, il frappe moins fort (le caïd un peu moins). */
  soften(id: number): void {
    const t = this.target(id);
    if (t) this.get(id).weak = { k: t.role === 'caid' ? RF.mouCaid : RF.mou, t: RF.mouS };
  }

  /** Boule Polaire : gelé sur place (une fois toutes les quelques secondes). */
  chill(id: number): void {
    const t = this.target(id);
    if (!t) return;
    const s = this.get(id);
    if (s.freezeImmune > 0) return;
    s.freeze = t.role === 'caid' ? RF.gelCaidS : RF.gelS;
    s.freezeImmune = s.freeze + RF.gelRepos;
  }

  /** Confetti : le Mordant vaut en entier sur chacun, voisins compris. */
  fullBite(id: number): void {
    if (!this.target(id)) return;
    this.get(id).bite = { n: S.biteHits + (this.talents.has('goutez') ? 1 : 0), t: S.biteS };
  }

  /** Où tombe le rideau de fumée (les projectiles ne le traversent pas), ou null. */
  curtain(): number | null {
    return this.zone?.genre === 'rideau' && this.zone.tirs! > 0 ? this.zone.x : null;
  }

  /** Le rideau vient d'arrêter un projectile. */
  blocked(): void {
    if (this.zone?.tirs && --this.zone.tirs <= 0) this.endZone();
  }

  /** Fontaine à Regrets : les cinq jets au but, sa brûlure monte. */
  boostBurn(id: number, mul: number): void {
    const p = this.states.get(id)?.posed.find((x) => x.sauce === 'piquante');
    if (p) p.boost = mul;
  }

  /**
   * Praline à Retardement : collée, elle éclate après `delai`. La cible principale encaisse
   * et réagit à l'éclatement ; `n` voisins à `r` m sont touchés (`voisins`) et nappés.
   */
  bomb(id: number, sauce: SauceId, o: Dose, voisins: number, delai: number, r: number, n: number): void {
    const t = this.target(id);
    if (!t) return;
    const at = { x: t.x, z: t.z };
    this.host.emit({ type: 'bombe', id, delai });
    this.later.push({
      t: delai,
      fn: () => {
        const main = this.target(id);
        const around = this.near(id, main?.x ?? at.x, main?.z ?? at.z, r, n);
        this.host.emit({ type: 'eclate', id, ids: around.map((x) => x.id) });
        this.shoot(id, sauce, o);
        for (const x of around) {
          this.direct(x.id, sauce, { ...o, dmg: voisins }, false);
          this.coat(x.id, sauce, o);
        }
      },
    });
  }

  private zone: Zone | null = null;

  /** Pose une zone au sol ; elle remplace la précédente. `deja` : les ennemis déjà servis. */
  layZone(genre: ZoneGenre, x: number, z: number, r: number, dur: number, dose: Dose, deja: readonly number[]): void {
    this.endZone();
    this.zone = { genre, x, z, r, t: dur, seen: new Set(genre === 'flaque' ? [] : deja), dose, ...(genre === 'rideau' ? { tirs: RF.rideauTirs } : {}) };
    this.host.emit({ type: 'zone', genre, x, z, r, dur });
  }

  private endZone(): void {
    if (!this.zone) return;
    this.host.emit({ type: 'zoneFin', genre: this.zone.genre });
    this.zone = null;
  }

  /** Qui entre dans la zone est nappé, une fois ; le rideau lui pique aussi la peau. */
  private tickZone(dt: number): void {
    const z = this.zone;
    if (!z) return;
    for (const t of this.near(-1, z.x, z.z, z.r, 99)) {
      if (z.seen.has(t.id)) continue;
      z.seen.add(t.id);
      const sauce: SauceId = z.genre === 'flaque' ? 'grasse' : 'boucanee';
      if (z.genre === 'rideau') this.direct(t.id, sauce, z.dose, false);
      this.coat(t.id, sauce, z.dose);
      // Le parquet ciré : qui y entre tombe.
      if (z.genre === 'flaque') {
        this.host.stun(t.id, t.role === 'caid' ? RF.chuteCaid : RF.chute);
        this.host.emit({ type: 'fall', id: t.id });
      }
    }
    if ((z.t -= dt) <= 0) this.endZone();
  }

  /** Pose une sauce sans dégâts directs (nappage, filet de secours, et `shoot`). */
  apply(id: number, sauce: SauceId, o: { atk: number; duration?: number; potency?: number }): ReactionId | null {
    const t = this.target(id);
    if (!t) return null;
    this.atk = o.atk;
    const s = this.get(id);
    const found = this.partner(s, sauce);
    if (found) {
      s.posed.splice(s.posed.indexOf(found.p), 1);
      // Une préparation nappée n'est qu'à moitié faite : réaction à demi, même dans l'ordre.
      let full = found.r.full && !found.p.light;
      if (found.r.id === 'marinade' && this.talents.has('marinadeExpress')) full = true;
      // Liaison parfaite : la seconde sauce reste et pourra réagir à son tour.
      if (this.talents.has('liaison') && ++this.links % 2 === 1) this.pose(s, t, sauce, o);
      this.react(t, found.r.id, full, o.atk, o.potency ?? 1);
      return found.r.id;
    }
    this.pose(s, t, sauce, o);
    return null;
  }

  private pose(s: State, t: ReactionTarget, sauce: SauceId, o: { atk: number; duration?: number; potency?: number }, nappe = false): void {
    // « Émulsion onctueuse » : le lait de coco prend aussi, le givre tient plus longtemps.
    const frost = sauce === 'cocoGivree' && this.talents.has('onctueuse') ? IT.onctueuseDur : 1;
    const dur = (o.duration ?? SAUCES[sauce].duration) * frost * (1 + (this.tk?.stat('dur') ?? 0)) * (this.host.sauceDur?.(t.id) ?? 1);
    const old = s.posed.find((p) => p.sauce === sauce);
    if (old) {
      // Resservie, elle repasse au-dessus.
      s.posed.splice(s.posed.indexOf(old), 1);
      s.posed.push(old);
      old.t = Math.max(old.t, dur);
      old.atk = o.atk;
      old.potency = o.potency ?? 1;
      if (!nappe) old.light = false;
      if (!nappe && sauce === 'piquante' && this.talents.has('braise')) old.n = Math.min(IT.braiseMax, old.n + 1);
    } else {
      s.posed.push({ sauce, t: dur, atk: o.atk, potency: o.potency ?? 1, n: 0, ...(nappe ? { light: true } : {}) });
      // Deux couches au plus : la plus ancienne coule.
      if (s.posed.length > R.layers) s.posed.shift();
      if (sauce === 'mousse') this.puff(s, t, S.puffFloatS);
    }
    // « Goûte-moi ça » : le Mordant tient un coup de plus.
    // Nappé (voisin d'une seconde forme) : un seul coup, sans entamer un Mordant plus long.
    if (sauce === 'chien') s.bite = { n: nappe ? Math.max(1, s.bite?.n ?? 0) : S.biteHits + (this.talents.has('goutez') ? 1 : 0), t: S.biteS };
    if (sauce === 'cocoGivree') {
      // Le froid éteint ce qui brûle sur lui.
      s.hot = undefined;
      s.posed = s.posed.filter((p) => p.sauce !== 'piquante');
    }
    this.host.emit({ type: 'pose', id: t.id, sauce });
  }

  private puff(s: State, t: ReactionTarget, seconds: number): void {
    if (t.role === 'caid' || s.floatImmune > 0) return;
    s.float = seconds;
    s.floatImmune = seconds + S.puffImmune;
  }

  // --- Réactions -------------------------------------------------------------------

  private hurt(id: number, amount: number, source: DamageSource): void {
    const t = this.target(id);
    if (!t) return;
    const st = this.get(id);
    let d = amount * this.taken(st, t);
    if (source === 'brulure' || source === 'reaction') d *= this.bonus(st, t, source);
    if (t.role === 'caid') d = Math.min(d * R.bossDmg, t.maxHp * R.bossHitCap);
    this.host.damage(id, Math.max(1, Math.round(d)), source);
  }

  private react(t: ReactionTarget, id: ReactionId, full: boolean, atk: number, potency: number, opts: { fizzed?: Set<number> } = {}): void {
    const s = this.get(t.id);
    const k = full ? 1 : R.half;
    const boss = t.role === 'caid';
    atk *= this.reactionMul;
    s.cd[id] = boss ? R.cooldownBoss : R.cooldown;
    const power = k * potency * sensitivity(MAIN[id], t.ing);
    const spread: number[] = [];
    const { x, z } = t;

    switch (id) {
      case 'huilePimentee':
        this.ignite(s, atk * R.hotDps * power * this.heat(), R.hotS, R.hotSpreadAt);
        this.later.push({ t: R.hotSpreadAt, fn: () => this.spreadFire(t.id, full) });
        break;
      case 'caramelisation': {
        s.caramel = { t: R.caramelS, full, atk };
        if (s.freezeImmune <= 0) {
          s.freeze = (boss ? R.freezeBossS : R.freezeS) * k;
          s.freezeImmune = s.freeze + (boss ? R.freezeImmuneBoss : R.freezeImmune);
        }
        break;
      }
      case 'effervescence': {
        const hit = [t, ...this.near(t.id, x, z, R.fizzR, R.fizzMax - 1)].slice(0, full ? R.fizzMax : 3);
        for (const o of hit) {
          if (opts.fizzed?.has(o.id)) continue;
          opts.fizzed?.add(o.id);
          if (o.id !== t.id) spread.push(o.id);
          if (o.shell) this.host.breakShell(o.id, Math.max(1, Math.round(R.fizzNotches * k)));
          if (this.talents.has('bulles')) this.puff(this.get(o.id), o, IT.bullesS);
          this.hurt(o.id, atk * R.fizzDmg * this.bubbly() * k * potency * sensitivity('acide', o.ing), 'reaction');
        }
        if (this.talents.has('geyser')) {
          this.later.push({
            t: IT.geyserDelay,
            fn: () => {
              for (const o of this.near(-1, x, z, R.fizzR, R.fizzMax)) this.hurt(o.id, atk * R.fizzDmg * this.bubbly() * k * potency * IT.geyserMul * sensitivity('acide', o.ing), 'reaction');
            },
          });
        }
        const live = this.target(t.id);
        if (this.talents.has('levain') && live) this.pose(s, live, 'mousse', { atk, potency });
        break;
      }
      case 'emulsion': {
        const more = this.talents.has('onctueuse') ? IT.onctueuseMore : 0;
        const dur = R.emuS * k * (this.talents.has('onctueuse') ? IT.onctueuseDur : 1);
        const all = [t, ...this.near(t.id, x, z, R.emuR, (full ? R.emuN : 1) + more)];
        for (const o of all) {
          const so = this.get(o.id);
          so.corr = Math.max(so.corr, dur);
          so.slip = { t: dur };
          if (o.id !== t.id) {
            spread.push(o.id);
            this.host.emit({ type: 'spread', from: t.id, to: o.id, what: 'corrosion' });
          }
          this.hurt(o.id, atk * R.emuDmg * k * potency * (this.talents.has('onctueuse') ? IT.onctueuseDmg : 1), 'reaction');
        }
        break;
      }
      case 'marinade': {
        const bonus = ((boss ? R.marTakenBoss : R.marTaken) - 1 + (this.talents.has('marinadeExpress') ? IT.expressTaken : 0)) * power;
        const prev = s.vuln;
        s.vuln = { t: R.marS, taken: Math.max(prev?.taken ?? 1, 1 + bonus), crit: Math.max(prev?.crit ?? 0, (boss ? R.marCritBoss : R.marCrit) * k) };
        if (t.shell) this.host.breakShell(t.id, 1);
        break;
      }
      case 'chocThermique': {
        const all = [t, ...this.near(t.id, x, z, R.chocR, full ? R.chocN : 1)];
        for (const o of all) {
          if (o.id !== t.id) spread.push(o.id);
          if (o.shell) this.host.breakShell(o.id, 1);
          this.hurt(o.id, atk * R.chocDmg * k * potency * sensitivity('cocoGivree', o.ing), 'reaction');
        }
        break;
      }
      case 'boucanage': {
        const prev = s.vuln;
        const bonus = ((boss ? R.boucTakenBoss : R.boucTaken) - 1) * power;
        s.vuln = { t: R.boucS, taken: Math.max(prev?.taken ?? 1, 1 + bonus), crit: prev?.crit ?? 0 };
        s.sealed = R.boucS * k;
        break;
      }
      case 'bonneMorsure': {
        const n = Math.max(1, Math.round(S.biteHits * k * potency));
        for (const o of [t, ...this.near(t.id, x, z, R.biteR, full ? R.biteN : 1)]) {
          const so = this.get(o.id);
          so.bite = { n: Math.max(so.bite?.n ?? 0, n), t: S.biteS };
          if (o.id !== t.id) spread.push(o.id);
        }
        break;
      }
    }
    this.host.emit({ type: 'reaction', id: t.id, reaction: id, full, spread });
    if (id === 'huilePimentee' || id === 'caramelisation') this.onFire();
  }

  private heat(): number {
    return this.talents.has('braise') ? IT.braiseBurn : 1;
  }

  private bubbly(): number {
    return this.talents.has('bulles') ? IT.bullesDmg : 1;
  }

  private ignite(s: State, dps: number, t: number, spreadIn: number): void {
    if (s.hot && s.hot.dps > dps) s.hot.t = Math.max(s.hot.t, t);
    else s.hot = { dps, t, spreadIn };
  }

  /** Huile pimentée : le feu gagne les voisins, une seule fois (un feu propagé ne se propage pas). */
  private spreadFire(from: number, full: boolean): void {
    const src = this.target(from);
    const hot = this.states.get(from)?.hot;
    if (!src || !hot) return;
    for (const o of this.near(from, src.x, src.z, R.hotSpreadR, (full ? R.hotSpreadN : 1) + (this.talents.has('meche') ? IT.mecheSpread : 0))) {
      this.ignite(this.get(o.id), hot.dps * R.hotSpreadShare, R.hotS * 0.7, 0);
      this.host.emit({ type: 'spread', from, to: o.id, what: 'feu' });
    }
  }

  private onFire(): void {
    if (!this.talents.has('grandFlambage') || ++this.fires % IT.flambageEvery !== 0) return;
    this.later.push({
      t: 0.3,
      fn: () => {
        const ids = this.host.targets().filter((t) => !t.hidden && this.burning(t.id)).map((t) => t.id);
        if (!ids.length) return;
        this.host.emit({ type: 'flambage', ids });
        for (const i of ids) this.hurt(i, this.atk * IT.flambageDmg, 'reaction');
      },
    });
  }

  /** « Réaction en chaîne ! » : tout ce qui est posé réagit d'un coup. */
  detonate(atk: number): number {
    this.atk = atk;
    const fizzed = new Set<number>();
    let n = 0;
    for (const t of [...this.host.targets()]) {
      if (!this.target(t.id)) continue;
      const s = this.get(t.id);
      s.cd = {};
      const posed = [...s.posed];
      s.posed = [];
      // D'abord les paires (effet plein), puis les sauces seules, qu'elle complète à demi.
      const done = new Set<SauceId>();
      for (const a of posed) {
        for (const b of posed) {
          const r = reactionFor(a.sauce, b.sauce);
          if (!r?.full || done.has(a.sauce) || done.has(b.sauce)) continue;
          done.add(a.sauce).add(b.sauce);
          n++;
          this.react(t, r.id, true, atk, 1, { fizzed });
        }
      }
      for (const a of posed) {
        if (done.has(a.sauce)) continue;
        n++;
        this.react(t, LONE[a.sauce], false, atk, 1, { fizzed });
      }
      this.hurt(t.id, atk * R.detonateSpray, 'reaction');
    }
    return n;
  }

  // --- Gaspard ---------------------------------------------------------------------

  /** Coup de Gaspard sur `id` : multiplicateur des dégâts, et les effets qu'il déclenche. */
  gaspardHit(id: number, hit: GaspardHit): number {
    const t = this.target(id);
    const s = this.states.get(id);
    if (!t || !s) return 1;
    let mul = this.taken(s, t);
    if (s.posed.length && this.talents.has('goutez')) mul *= IT.goutezDmg;
    // Mordant : un coup de la chaîne en consomme un, quel que soit son nombre d'impacts.
    if (!hit.suite) {
      s.biting = !!s.bite && s.bite.n > 0;
      if (s.biting) s.bite!.n--;
    }
    if (s.biting) mul *= t.role === 'caid' ? 1 + (S.biteMul - 1) * R.bossDmg : S.biteMul;
    if (s.posed.length && this.tk) mul *= this.tk.mul((c) => c === 'gsauced');
    const heavy = hit.tags.includes('lourd');
    if (hit.tags.includes('sabre') && this.corroded(s)) mul *= R.sabreCorroded;
    const c = s.caramel;
    if (c && (heavy || (hit.crit && this.talents.has('caramelCroquant')))) {
      const boss = t.role === 'caid';
      mul *= boss ? (c.full ? R.breakBoss : R.breakBossHalf) : c.full ? R.breakMul : R.breakMulHalf;
      if (this.talents.has('caramelCroquant')) mul *= IT.croquantMul;
      s.caramel = undefined;
      s.freeze = 0;
      const neighbours = this.near(id, t.x, t.z, R.shardsR, 3);
      this.host.emit({ type: 'shatter', id, neighbours: neighbours.map((o) => o.id) });
      for (const o of neighbours) {
        this.hurt(o.id, c.atk * R.shards * (c.full ? 1 : R.half), 'eclats');
        if (this.talents.has('sucreFlambe')) this.ignite(this.get(o.id), c.atk * IT.flambeDps, 3, 0);
      }
    }
    // Un coup de feu sur un ennemi gras : huile pimentée.
    const grease = s.posed.find((p) => p.sauce === 'grasse');
    if (grease && hit.tags.includes('feu') && (s.cd.huilePimentee ?? 0) <= 0) {
      s.posed.splice(s.posed.indexOf(grease), 1);
      this.react(t, 'huilePimentee', true, grease.atk, grease.potency);
    }
    this.fall(id);
    return mul;
  }

  /** L'ennemi fait un pas : s'il est glissant, il tombe. */
  step(id: number): void {
    this.fall(id);
  }

  private fall(id: number): void {
    const s = this.states.get(id);
    const t = this.target(id);
    if (!s || !t || s.fallCd > 0) return;
    const grease = s.posed.find((p) => p.sauce === 'grasse' && p.n === 0);
    if (!grease && !s.slip) return;
    if (grease) grease.n = 1;
    s.slip = null;
    const boss = t.role === 'caid';
    s.fallCd = boss ? S.fallCdBoss : S.fallCd;
    this.host.stun(id, boss ? S.fallStunBoss : S.fallStun);
    this.host.emit({ type: 'fall', id });
    if (this.talents.has('nappe')) {
      this.hurt(id, this.atk * IT.nappeDmg, 'eclats');
      for (const o of this.near(id, t.x, t.z, IT.nappeR, 4)) {
        this.get(o.id).slip = { t: 4 };
        this.host.emit({ type: 'spread', from: id, to: o.id, what: 'glisse' });
      }
    }
  }

  // --- Lecture ---------------------------------------------------------------------

  private corroded(s: State): boolean {
    return s.corr > 0 || s.posed.some((p) => p.sauce === 'acide');
  }

  private guardKeep(s: State, t: ReactionTarget): number {
    if (!this.corroded(s)) return 1;
    const keep = this.talents.has('decapant') ? IT.decapantKeep : S.corrosionKeep;
    return t.role === 'caid' ? Math.max(keep, this.talents.has('decapant') ? IT.decapantKeep + 0.3 : R.corrosionKeepBoss) : keep;
  }

  private taken(s: State, t: ReactionTarget): number {
    const dry = s.posed.some((p) => p.sauce === 'salee') ? S.dryTaken : 1;
    return Math.min(t.role === 'caid' ? R.takenCapBoss : R.takenCap, dry * (s.vuln?.taken ?? 1));
  }

  mods(id: number): Mods {
    const s = this.states.get(id);
    const t = this.target(id);
    if (!s || !t) return NONE;
    const boss = t.role === 'caid';
    const has = (x: SauceId) => s.posed.some((p) => p.sauce === x);
    let move = 1;
    let attack = 1;
    if (has('sucree')) {
      move = boss ? S.slowMoveBoss : S.slowMove;
      attack = boss ? S.slowAttackBoss : S.slowAttack;
    }
    if (has('mousse')) attack = Math.min(attack, boss ? S.puffAttackBoss : S.puffAttack);
    if (has('cocoGivree')) attack = Math.min(attack, boss ? S.chillAttackBoss : S.chillAttack);
    const smoked = has('boucanee');
    if (s.float > 0) move = 0;
    if (s.freeze > 0) move = attack = 0;
    return {
      move, attack,
      guardKeep: this.guardKeep(s, t),
      taken: this.taken(s, t),
      critBonus: s.vuln?.crit ?? 0,
      heal: smoked || s.sealed > 0 ? 0 : has('salee') ? S.dryHeal : 1,
      lifted: s.float > 0,
      caramel: !!s.caramel,
      burning: this.burning(id),
      slippery: !!s.slip || s.posed.some((p) => p.sauce === 'grasse' && p.n === 0),
      sauces: s.posed.map((p) => p.sauce),
      quench: has('cocoGivree'),
      smoked,
      // « Braise tenace » : la fumée est plus épaisse.
      miss: smoked ? (boss ? S.smokeMissBoss : S.smokeMiss) * (this.talents.has('braise') ? IT.braiseSmoke : 1) : 0,
      bitten: !!s.bite && s.bite.n > 0,
      weak: s.weak?.k ?? 0,
    };
  }

  // --- Temps ------------------------------------------------------------------------

  update(dt: number): void {
    const alive = new Map(this.host.targets().map((t) => [t.id, t]));
    for (const [id, s] of [...this.states]) {
      const t = alive.get(id);
      if (!t || t.hp <= 0) {
        this.states.delete(id);
        continue;
      }
      // Brûlures : la plus forte l'emporte, elles ne s'additionnent pas.
      let dps = s.hot?.dps ?? 0;
      for (const p of s.posed) {
        if (p.sauce === 'piquante') dps = Math.max(dps, p.atk * S.burnDps * this.heat() * p.potency * (p.boost ?? 1) * (1 + IT.braiseStack * p.n) * sensitivity('piquante', t.ing));
      }
      if (dps > 0 && !t.hidden) {
        s.burnTick -= dt;
        if (s.burnTick <= 0) {
          s.burnTick += S.burnTick;
          if (t.role === 'caid') dps = Math.min(dps, t.maxHp * R.bossDpsCap);
          if (t.shell) dps *= R.shellMul;
          this.hurt(id, dps * S.burnTick, 'brulure');
        }
      } else s.burnTick = S.burnTick;

      for (const p of s.posed) p.t -= dt;
      s.posed = s.posed.filter((p) => p.t > 0);
      if (s.hot && (s.hot.t -= dt) <= 0) s.hot = undefined;
      if (s.caramel && (s.caramel.t -= dt) <= 0) s.caramel = undefined;
      if (s.vuln && (s.vuln.t -= dt) <= 0) s.vuln = undefined;
      if (s.slip && (s.slip.t -= dt) <= 0) s.slip = null;
      if (s.weak && (s.weak.t -= dt) <= 0) s.weak = undefined;
      s.freeze = Math.max(0, s.freeze - dt);
      s.freezeImmune = Math.max(0, s.freezeImmune - dt);
      s.float = Math.max(0, s.float - dt);
      s.floatImmune = Math.max(0, s.floatImmune - dt);
      s.corr = Math.max(0, s.corr - dt);
      s.fallCd = Math.max(0, s.fallCd - dt);
      s.shellCd = Math.max(0, s.shellCd - dt);
      s.sealed = Math.max(0, s.sealed - dt);
      if (s.bite && ((s.bite.t -= dt) <= 0 || s.bite.n <= 0)) s.bite = undefined;
      for (const k of Object.keys(s.cd) as ReactionId[]) s.cd[k] = Math.max(0, s.cd[k]! - dt);
    }
    this.tickZone(dt);
    const due: (() => void)[] = [];
    this.later = this.later.filter((x) => {
      x.t -= dt;
      if (x.t > 0) return true;
      due.push(x.fn);
      return false;
    });
    for (const fn of due) fn();
  }

  /** Marée : le bouillon rince les sauces, le feu et le caramel. La marinade a déjà pénétré. */
  rinse(id: number): void {
    const s = this.states.get(id);
    if (!s || (!s.posed.length && !s.hot && !s.caramel && !s.corr && !s.slip)) return;
    s.posed = [];
    s.hot = s.caramel = s.bite = undefined;
    s.slip = null;
    s.corr = s.freeze = s.float = 0;
    this.host.emit({ type: 'rinse', id });
  }

  /** À appeler à la mort d'un ennemi, avant de le retirer. */
  kill(id: number): void {
    const s = this.states.get(id);
    if (!s) return;
    this.states.delete(id);
    const t = this.host.targets().find((x) => x.id === id);
    if (!t) return;
    if (this.talents.has('meche')) {
      const posed = s.posed.find((p) => p.sauce === 'piquante');
      const dps = Math.max(s.hot?.dps ?? 0, posed ? posed.atk * S.burnDps : 0);
      const o = dps > 0 ? this.near(id, t.x, t.z, 3, 1)[0] : undefined;
      if (o) {
        this.ignite(this.get(o.id), dps, 4, 0);
        this.host.emit({ type: 'spread', from: id, to: o.id, what: 'feu' });
      }
    }
    if (this.talents.has('zeste') && this.corroded(s)) {
      for (const o of this.near(id, t.x, t.z, 3, 2)) {
        this.get(o.id).corr = 5;
        this.host.emit({ type: 'spread', from: id, to: o.id, what: 'corrosion' });
      }
    }
  }

  clear(): void {
    this.endZone();
    this.states.clear();
    this.later = [];
    this.fires = this.links = 0;
  }
}

/** La sauce dont la sensibilité compte pour chaque réaction. */
const MAIN: Record<ReactionId, SauceId> = {
  huilePimentee: 'piquante', caramelisation: 'sucree', effervescence: 'acide', emulsion: 'acide', marinade: 'salee',
  chocThermique: 'cocoGivree', boucanage: 'boucanee', bonneMorsure: 'chien',
};

/** Ultime : la réaction qu'Iris complète sur une sauce restée seule. */
const LONE: Record<SauceId, ReactionId> = {
  piquante: 'huilePimentee', grasse: 'huilePimentee', sucree: 'caramelisation',
  acide: 'effervescence', mousse: 'effervescence', salee: 'marinade',
  chien: 'bonneMorsure', cocoGivree: 'chocThermique', boucanee: 'boucanage',
};
