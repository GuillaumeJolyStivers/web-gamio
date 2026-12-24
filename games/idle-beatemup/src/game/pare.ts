// « PARÉ » (HEROS3 §5) : les crans que les coups de Noé posent sur chaque ennemi. Ce fichier
// ne tient que le compte ; ce que les crans font (dégâts subis, garde) est appliqué par
// `game/noe.ts` à travers les crochets d'équipe (team.ts).

import { PARE, type Pare } from './noe-contrat';

interface Entry {
  hits: number;
  n: number;
  idle: number;
  /** Les crans ne repoussent pas (s restantes). */
  hold: number;
  /** Le 10e cran a déjà ôté son cran de carapace. */
  peeled: boolean;
}

export class ParePool implements Pare {
  private map = new Map<number, Entry>();
  /** « Chaud devant ! » : crans posés deux fois plus vite. */
  rate = 1;
  /** Coups par cran et crans au plus (talents, équipement : noe-mods.ts). */
  every: number = PARE.every;
  max: number = PARE.max;

  /** `full` : appelé la première fois qu'un ennemi atteint le maximum. */
  constructor(private full: (foe: number) => void = () => {}) {}

  private entry(foe: number): Entry {
    let e = this.map.get(foe);
    if (!e) this.map.set(foe, (e = { hits: 0, n: 0, idle: 0, hold: 0, peeled: false }));
    return e;
  }

  hit(foe: number, bonus = 0): void {
    const e = this.entry(foe);
    e.hits++;
    this.add(foe, bonus + (e.hits % this.every === 0 ? 1 : 0));
  }

  /** Des crans sans coup (riposte, finisseur, héritage). */
  add(foe: number, n: number): void {
    const e = this.entry(foe);
    e.idle = 0;
    if (n <= 0) return;
    e.n = Math.min(this.max, e.n + n * this.rate);
    if (e.n >= PARE.max && !e.peeled) {
      e.peeled = true;
      this.full(foe);
    }
  }

  crans(foe: number): number {
    return Math.floor(this.map.get(foe)?.n ?? 0);
  }

  set(foe: number, n: number): void {
    this.entry(foe).n = Math.min(this.max, Math.max(0, n));
  }

  hold(foe: number, s: number): void {
    const e = this.entry(foe);
    e.hold = Math.max(e.hold, s);
  }

  /** `held` : vrai si les crans de cet ennemi ne doivent pas repousser (acide). */
  update(dt: number, held: (foe: number) => boolean = () => false): void {
    for (const [id, e] of this.map) {
      e.idle += dt;
      if (e.hold > 0) e.hold -= dt;
      else if (e.n > 0 && e.idle > PARE.idle && !held(id)) e.n = Math.max(0, e.n - PARE.decay * dt);
    }
  }

  forget(foe: number): void {
    this.map.delete(foe);
  }

  clear(): void {
    this.map.clear();
  }
}
