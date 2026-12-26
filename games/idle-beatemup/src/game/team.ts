// L'ÉQUIPE : Gaspard et les héros qui l'accompagnent (jusqu'à trois héros en tout).
//
// Gaspard MÈNE : c'est lui que les ennemis viennent chercher, lui qui avance le stage, et
// seul son K.O. perd le combat. Les autres sont des `Ally`, rangés dans `Team` (Iris
// d'abord : `game/duo.ts`). `combat.ts` ne s'adresse plus à « Iris » pour ce qui vaut pour
// tout héros : il parle à l'équipe. Ce qui reste propre aux sauces (états posés, marques,
// carnet) passe toujours par `combat.duo`.
//
// ÉCRIRE UN HÉROS (lot 3 pour Noé)
//   1. implémenter `Ally` (les membres marqués `?` sont facultatifs) ;
//   2. recevoir un `AllyWorld` (`combat.allyWorld()`), qui donne les ennemis, les dégâts,
//      les soins, les bulles et les prises sur les mécaniques (mèche, perroquet, butin) ;
//   3. l’ajouter avec `combat.addAlly(héros)`. Exemple complet : `noe.ts`.
//
// RÈGLES QUI TIENNENT (identité à un ou deux héros)
// - L'ordre des tirages au hasard ne change pas tant qu'aucun héros de plus n'est là :
//   `aim`, `pick` et `any` ne tirent que s'il y a quelqu'un à viser, et une seule fois.
// - Les multiplicateurs d'équipe valent exactement 1 sans crochet.
// - Un allié absent (`active` faux) n'est jamais visé, ne parle pas et ne compte pas.
//
// CIBLES ET DÉGÂTS
// - Tirs : une part `aimShare` des projectiles vise chaque allié debout (le reste va à
//   Gaspard). La somme des parts doit rester sous 1.
// - Mêlée : un ennemi ne se retourne contre un allié que si celui-ci le RÉCLAME
//   (`world.claim`). `share` 1 : il se tourne vers lui et ne frappe que lui (« tireur
//   collé », file d'attente) ; `share` < 1 : il continue vers Gaspard et lui réserve cette
//   part de ses attaques (le caïd : 0,25). `slap` : à moins de 1,2 m, un tireur gifle avec
//   cette part de ses dégâts au lieu de tirer. Anti-blocage : un ennemi passé derrière
//   Gaspard ignore la réclamation et revient (il serait hors d'atteinte).
// - Tout coup qui vise un allié passe par `hurt(dégâts, effet, info)` : c'est LÀ que
//   vivent l'esquive (appuis, `noe-contrat.ts`), l'armure et le K.O. `info.heavy` marque
//   un coup lourd et annoncé (costaud, caïd, canon).
// - Les zones (marée) passent par `wash` : les appuis ne les esquivent pas (seul « Trop tard »).
//
// CE QUE L'INTERFACE DEVRA PRÉVOIR À TROIS (lot 5, rien n'est refait ici)
// - une barre de vie par allié (aujourd'hui : Gaspard et Iris en dur dans `main.ts`) ;
// - les capacités de chacun (`Ally.abilities`), « Auto » valant pour tous (`setAuto`) ;
// - téléphone debout : la ligne arrière sort du cadre du duo (`render/stage.ts`, `duo`) ;
//   il faudra cadrer d'Iris à Noé, et 14 capacités ne tiennent pas en deux rangées.

import type { Scene } from '@babylonjs/core/scene';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Fx } from '../ui/fx';
import type { Audio } from '../core/audio';
import type { EnemyDef, Role } from '../content/types';
import type { EnemyView } from '../render/enemy';
import type { HeroStats } from './combat';
import type { Stat } from './talent-effects';

/** D'où vient un coup qui vise un héros. */
export interface HitInfo {
  from: 'contact' | 'tir' | 'gifle' | 'abordage' | 'phase';
  /** Lourd et annoncé : une esquive réussie peut y riposter. */
  heavy?: boolean;
  /** L'ennemi qui frappe, s'il est connu. */
  foe?: number;
  /** Zone (éclats d'un voisin qui tombe) : « Trop tard » l'esquive sans appui. */
  zone?: boolean;
}

/** Ennemi vu par un héros. */
export interface TeamFoe {
  id: number;
  def: EnemyDef;
  view: EnemyView;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  shell?: number;
  burrow: string;
  /** Étourdi (s restantes). */
  stun: number;
}

/** Les capacités d'un héros, telles que l'interface les pilotera. */
export interface AllyAbilities {
  auto: boolean;
  use(id: never): boolean;
  clear(): void;
}

export interface Ally {
  readonly id: string;
  /** En scène (débloqué et présent). */
  readonly active: boolean;
  /** Debout : visable, soignable, il frappe. */
  readonly standing: boolean;
  readonly position: Vector3;
  /** Sa tête, pour que les bulles passent au-dessus. */
  readonly head: Vector3 | null;
  readonly talking: boolean;
  /** Part des projectiles qui le visent quand il est debout. */
  readonly aimShare: number;
  /** Secondes pendant lesquelles il arrête les projectiles de tous. */
  readonly blocking: number;
  readonly abilities?: AllyAbilities;
  /** Gaspard est en farm (talents). */
  farm: boolean;

  hurt(dmg: number, kind?: 'ink' | 'link', info?: HitInfo): void;
  /** Soin en PV fixes. */
  heal?(hp: number): void;
  /** Bousculé : sa chaîne attend. */
  interrupt(seconds: number): void;
  /** La marée l'atteint. */
  wash(): void;
  setStats(stats: HeroStats): void;
  setLowDetail(low: boolean): void;
  /** Changement de stage ou K.O. de Gaspard. */
  reset(): void;
  update(dt: number, playing: boolean, ko: boolean): void;

  // --- Ce qui se passe autour de lui ------------------------------------------
  talentStat?(s: Stat): number;
  talentEvent?(ev: 'kill' | 'wave' | 'boss'): void;
  /** Un ennemi va être retiré. */
  foeDies?(id: number): void;
  /** Avant une découpe : retirer ce qu'il a posé sur l'ennemi. */
  release?(id: number): void;
  /** La marée rince l'ennemi. */
  rinse?(id: number): void;
  /** Avance partagée des capacités (une réaction d'Iris, par exemple). */
  hasten?(seconds: number): void;

  // --- Ce qu'il change pour toute l'équipe (Paré) ------------------------------
  /** Dégâts subis par cet ennemi, de la part des trois héros (1 : rien). */
  foeTaken?(id: number): number;
  /** Brûlures et réactions d'Iris sur cet ennemi (1 : rien). */
  reactionTaken?(id: number): number;
  /** Durée des sauces posées sur cet ennemi (1 : rien). */
  sauceDur?(id: number): number;
  /** Ce que les critiques de l'équipe prennent en plus sur cet ennemi (« Mise à nu collective »). */
  critVuln?(id: number): number;
  /** Part de la garde (costauds, caïds) qui reste (1 : entière). */
  guardKeep?(id: number): number;
  /** Un coup de Gaspard va porter : multiplicateur (« Mise à nu ») et effets. */
  gaspardHit?(id: number, tags: readonly string[], crit: boolean, suite: boolean): number;
  /** PV des ennemis à la création quand il est là (1 : rien). */
  readonly foeHpMul?: number;
  /** Composition d'une vague quand il est là (un tireur de plus, par exemple). */
  waveRoles?(wave: number, roles: Role[]): Role[];

  // --- Paroles ----------------------------------------------------------------
  /** Avant un caïd. Vrai s'il prend la parole à la place de Gaspard. */
  bossTalk?(family: string): boolean;
  victory?(): boolean;
  defeat?(): boolean;
  hush?(): void;
}

/** Ce que le combat prête à un héros (`combat.allyWorld()`). Iris en reçoit un sur-ensemble. */
export interface AllyWorld {
  scene: Scene;
  fx: Fx;
  sfx(): Audio | null;
  shake(n: number): void;
  slowMo(s: number): void;
  after(s: number, fn: () => void): void;
  /** Ennemis visables (le mutin n'en est pas). Filtrer `burrow !== 'none'` (enfoui, en l'air). */
  foes(): readonly TeamFoe[];
  shielded(f: TeamFoe): boolean;
  /** Renvoie les dégâts faits ; `silent` : pas de chiffre (il sera regroupé). */
  hurtFoe(id: number, amount: number, color: string | undefined, big: boolean, flinch: boolean, silent?: boolean): number;
  /** Chiffre discret, pour les dégâts regroupés. */
  smallNumber(f: TeamFoe, amount: number, color: string): void;
  breakShell(id: number, notches: number): void;
  /** Part d'un coup léger que la garde laisse passer (1 : pas de garde). */
  guard(id: number): number;
  /** « Dégâts subis » venus d'ailleurs que de l'équipe (nouilles, sauces, butin) : pour le plafond. */
  otherTaken(id: number): number;
  /** Il frappe moins fort (part retirée) pendant `s` secondes. */
  weaken(id: number, k: number, s: number): void;
  /** Son prochain coup rate, s'il vient dans les `s` secondes. */
  blind(id: number, s: number): void;
  /** Il ne reçoit plus de soins pendant `s` secondes. */
  noHeal(id: number, s: number): void;
  /** Coupe les liens de nouilles de Gaspard. */
  cutLinks(n: number): void;
  /** Ce que l'équipe ajoute aux brûlures et réactions d'Iris (1 : rien). */
  reactionTaken(id: number): number;
  /** Durée des sauces d'Iris sur cet ennemi (1 : rien). */
  critVuln?(id: number): number;
  sauceDur?(id: number): number;
  stun(id: number, seconds: number): void;
  hero(): { x: number; z: number; hpRatio: number; regen: number; target: number | null; inked: boolean; links: number; nextHeavy: boolean };
  healGaspard(hp: number): void;
  hastenGaspard(s: number): void;
  say(text: string, at: () => Vector3, dur: number): void;

  // --- Mêlée contre lui -------------------------------------------------------
  /** Cet ennemi se retourne contre lui (voir en tête de fichier). */
  claim(foe: number, who: Ally, o?: { share?: number; slap?: number }): void;
  release(foe: number): void;

  // --- Prises sur les mécaniques (Noé) -----------------------------------------
  /** Ce que la région dit de lui : mèche allumée, porteur du perroquet, parts de butin, à la corde. */
  intel(foe: number): { fuse: boolean; parrot: boolean; parts: number; boarding: boolean };
  /** Éteint sa mèche. */
  snuff(foe: number): void;
  /** Fait fuir le perroquet qu'il porte. */
  scareParrot(foe: number): void;
  /** « Poche décousue » : une part retombe, son bonus part. */
  unpocket(foe: number): void;
  /** Sauces d'Iris posées sur lui (vide sans elle). */
  sauces(foe: number): readonly string[];
}

export class Team {
  private readonly list: Ally[] = [];

  get allies(): readonly Ally[] {
    return this.list;
  }

  add(a: Ally): void {
    if (!this.list.includes(a)) this.list.push(a);
  }

  remove(a: Ally): void {
    const i = this.list.indexOf(a);
    if (i >= 0) this.list.splice(i, 1);
  }

  /** Héros en scène, sans Gaspard. */
  get size(): number {
    let n = 0;
    for (const a of this.list) if (a.active) n++;
    return n;
  }

  private up(): Ally[] {
    return this.list.filter((a) => a.standing);
  }

  /** Qui un projectile vise : un allié selon sa part, sinon Gaspard (`null`). */
  aim(): Ally | null {
    const up = this.up();
    if (!up.length) return null;
    const r = Math.random();
    let sum = 0;
    for (const a of up) {
      sum += a.aimShare;
      if (r < sum) return a;
    }
    return null;
  }

  /** Avec la probabilité `share`, un allié debout (à parts égales entre eux). */
  pick(share: number): Ally | null {
    const up = this.up();
    if (!up.length) return null;
    const r = Math.random();
    return r < share ? up[Math.min(up.length - 1, Math.floor((r / share) * up.length))] : null;
  }

  /** Un allié debout au hasard ; aucun tirage s'il n'y en a qu'un. */
  any(): Ally | null {
    const up = this.up();
    return up.length > 1 ? up[Math.floor(Math.random() * up.length)] : up[0] ?? null;
  }

  get talking(): boolean {
    return this.list.some((a) => a.talking);
  }

  get blocking(): number {
    let t = 0;
    for (const a of this.list) t = Math.max(t, a.blocking);
    return t;
  }

  get heads(): Vector3[] {
    const out: Vector3[] = [];
    for (const a of this.list) {
      const h = a.head;
      if (h) out.push(h);
    }
    return out;
  }

  setStats(st: HeroStats): void {
    for (const a of this.list) a.setStats(st);
  }

  setLowDetail(low: boolean): void {
    for (const a of this.list) a.setLowDetail(low);
  }

  reset(): void {
    for (const a of this.list) a.reset();
  }

  update(dt: number, playing: boolean, ko: boolean): void {
    for (const a of this.list) a.update(dt, playing, ko);
  }

  wash(): void {
    for (const a of this.list) a.wash();
  }

  setFarm(farm: boolean): void {
    for (const a of this.list) a.farm = farm;
  }

  setAuto(on: boolean): void {
    for (const a of this.list) if (a.abilities) a.abilities.auto = on;
  }

  talentStat(s: Stat): number {
    let v = 0;
    for (const a of this.list) v += a.talentStat?.(s) ?? 0;
    return v;
  }

  talentEvent(ev: 'kill' | 'wave' | 'boss'): void {
    for (const a of this.list) a.talentEvent?.(ev);
  }

  release(id: number): void {
    for (const a of this.list) a.release?.(id);
  }

  rinse(id: number): void {
    for (const a of this.list) a.rinse?.(id);
  }

  foeTaken(id: number): number {
    let m = 1;
    for (const a of this.list) if (a.active) m *= a.foeTaken?.(id) ?? 1;
    return m;
  }

  reactionTaken(id: number): number {
    let m = 1;
    for (const a of this.list) if (a.active) m *= a.reactionTaken?.(id) ?? 1;
    return m;
  }

  critVuln(id: number): number {
    let m = 1;
    for (const a of this.list) if (a.active) m *= a.critVuln?.(id) ?? 1;
    return m;
  }

  sauceDur(id: number): number {
    let m = 1;
    for (const a of this.list) if (a.active) m *= a.sauceDur?.(id) ?? 1;
    return m;
  }

  guardKeep(id: number): number {
    let m = 1;
    for (const a of this.list) if (a.active) m *= a.guardKeep?.(id) ?? 1;
    return m;
  }

  gaspardHit(id: number, tags: readonly string[], crit: boolean, suite: boolean): number {
    let m = 1;
    for (const a of this.list) if (a.active) m *= a.gaspardHit?.(id, tags, crit, suite) ?? 1;
    return m;
  }

  get foeHpMul(): number {
    let m = 1;
    for (const a of this.list) if (a.active) m *= a.foeHpMul ?? 1;
    return m;
  }

  waveRoles(wave: number, roles: Role[]): Role[] {
    let out = roles;
    for (const a of this.list) if (a.active && a.waveRoles) out = a.waveRoles(wave, out);
    return out;
  }

  /** Le premier qui prend la parole ; les autres se contentent du geste. */
  bossTalk(family: string): boolean {
    let said = false;
    for (const a of this.list) {
      if (said) break;
      said = a.bossTalk?.(family) ?? false;
    }
    return said;
  }

  victory(): boolean {
    let said = false;
    for (const a of this.list) said = (a.victory?.() ?? false) || said;
    return said;
  }

  defeat(): boolean {
    let said = false;
    for (const a of this.list) said = (a.defeat?.() ?? false) || said;
    return said;
  }

  hush(): void {
    for (const a of this.list) a.hush?.();
  }
}
