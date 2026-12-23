// Quand les blagues de la Cambuse sortent : une à la fois, espacées, et jamais deux fois
// la même avant d'avoir fait le tour. Elles passent par la bulle habituelle.

import {
  ARRIVEE_CAMBUSE, CUISINIERS, DIALOGUES_CAMBUSE, GASPARD_CAMBUSE, IRIS_CAMBUSE, IRIS_PERROQUET,
} from '../content/lines-cambuse';
import type { Talk } from '../content/lines-iris';

export type BlagueCle = 'arrivee' | 'butin' | 'mutinerie' | 'perroquet' | 'canon' | 'echec';

/** Silence minimal entre deux blagues (s). */
const PAUSE = 35;

export interface Scene3 {
  /** Index du stage dans la région (0 à 12). */
  step: number;
  /** Iris est debout : elle peut parler. */
  iris: boolean;
  speak(text: string): void;
  converse(talk: Talk): void;
  /** Voix venue du passe-plat. */
  cook(text: string): void;
}

export class Blagues {
  private last = -PAUSE;
  private used = new Set<string>();
  private premiere = true;
  private stages = new Set<number>();

  /** `now` : secondes réelles. */
  say(cle: BlagueCle, s: Scene3, now: number): void {
    const free = now - this.last >= PAUSE;
    // L'échec et la première arrivée passent toujours.
    if (!free && cle !== 'echec' && !(cle === 'arrivee' && this.premiere)) return;
    if (cle === 'arrivee') {
      const first = this.premiere;
      this.premiere = false;
      if (first && s.iris) return this.done(now, () => s.converse(ARRIVEE_CAMBUSE));
      // Au début d'un stage jamais vu cette fois-ci, ou de temps en temps en farmant.
      if (this.stages.has(s.step) && Math.random() > 0.15) return;
      const seen = this.stages.size > 0;
      this.stages.add(s.step);
      const r = Math.random();
      if (r < 0.08) return this.done(now, () => s.cook(this.pick(CUISINIERS)));
      if (s.iris && r < 0.3) {
        const talk = this.choose(DIALOGUES_CAMBUSE.filter((d) => d.famille === undefined || d.famille === s.step), (d) => d.talk[0].text);
        if (talk) return this.done(now, () => s.converse(talk.talk));
      }
      if (s.iris && r < 0.55) {
        const l = this.choose(IRIS_CAMBUSE.filter((d) => d.famille === undefined || d.famille === s.step), (d) => d.text);
        if (l) return this.done(now, () => s.converse([{ who: 'iris', text: l.text }]));
      }
      const list = seen && r > 0.9 ? GASPARD_CAMBUSE.avance : GASPARD_CAMBUSE.stage;
      return this.done(now, () => s.speak(this.pick(list)));
    }
    // En plein combat : la première fois à coup sûr, ensuite rarement.
    const first = !this.used.has(`cle:${cle}`);
    if (!first && cle !== 'echec' && Math.random() > (cle === 'mutinerie' ? 0.35 : 0.06)) return;
    this.used.add(`cle:${cle}`);
    if (cle === 'perroquet' && s.iris && !first) return this.done(now, () => s.converse([{ who: 'iris', text: IRIS_PERROQUET }]));
    this.done(now, () => s.speak(this.pick(GASPARD_CAMBUSE[cle])));
  }

  private done(now: number, fn: () => void): void {
    this.last = now;
    fn();
  }

  private pick(list: string[]): string {
    return this.choose(list, (x) => x)!;
  }

  private choose<T>(list: T[], key: (x: T) => string): T | null {
    if (!list.length) return null;
    let open = list.filter((x) => !this.used.has(key(x)));
    if (!open.length) {
      for (const x of list) this.used.delete(key(x));
      open = list;
    }
    const x = open[Math.floor(Math.random() * open.length)];
    this.used.add(key(x));
    return x;
  }
}
