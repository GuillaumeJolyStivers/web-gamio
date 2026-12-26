// Bruitages de Noé, synthétisés dans le style de audio.ts. REGROUPÉS : un geste de
// douze coups ne fait jamais douze sons (quatre au plus : l'attaque, deux relances en
// rafale, la coupe finale). Sourdine, volume, pause et plafond de voix : ceux de
// `Audio`, dont on emprunte les générateurs (comme sauce-sfx.ts).
//
//   const sfx = new DecoupeSfx(audio);
//   noe.impacts.push((a, i, n) => sfx.impact(a, i, n));
//   sfx.saut();  sfx.esquive(parfaite);  sfx.degaine();  sfx.chute();  sfx.ultime();

import type { Audio } from './audio';
import { NOE_ACTIONS } from '../render/noe';

interface Ton {
  type?: OscillatorType;
  f: number;
  f2?: number;
  at?: number;
  dur: number;
  vol: number;
  attack?: number;
  lp?: number;
}

interface Bruit {
  filter?: BiquadFilterType;
  f: number;
  f2?: number;
  q?: number;
  at?: number;
  dur: number;
  vol: number;
  attack?: number;
}

interface Voix {
  play(key: string, length: number, make: () => void, priority?: boolean): void;
  tone(o: Ton): void;
  noise(o: Bruit): void;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** Couleur sonore de la lame : hauteur du tranchant et du choc. */
const TIMBRE: Record<string, [number, number]> = {
  sifflets: [5200, 320], chiffonnade: [6800, 420], mirepoix: [2600, 150], paysanne: [3000, 180], batonnets: [4600, 240],
  jardiniere: [5600, 300], tourner: [6000, 380], canneler: [7200, 460], habiller: [4000, 260], peler: [3600, 340],
  saut: [4400, 200], riposte: [5800, 280], ultime: [5000, 260], maniAiguise: [6500, 900],
};

export class DecoupeSfx {
  private a: Voix;

  constructor(audio: Audio) {
    this.a = audio as unknown as Voix;
  }

  private jouer(key: string, length: number, make: (v: number) => void, priority = false): void {
    this.a.play(key, length, () => make(rnd(0.92, 1.08)), priority);
  }

  /** Une coupe : le sifflement du fil et le petit choc. */
  private coupe(f: number, choc: number, at: number, vol: number): void {
    this.a.noise({ filter: 'bandpass', f: f * rnd(0.85, 1.2), f2: f * 0.45, q: 2.5, at, dur: 0.05, vol: vol * 0.3 });
    this.a.tone({ type: 'triangle', f: choc * rnd(0.85, 1.15), f2: choc * 0.5, at: at + 0.012, dur: 0.045, vol: vol * 0.16 });
  }

  /** Impact n° `i` sur `n` : ne sonne qu'aux quatre moments utiles. */
  impact(action: string, i: number, n: number): void {
    // Le timbre vient du geste (`fx.timbre`), sinon de la table.
    const timbre = NOE_ACTIONS[action]?.fx?.timbre ?? TIMBRE[action];
    if (!timbre) return;
    const [f, choc] = timbre;
    if (action === 'maniAiguise') {
      this.jouer('noe:fusil', 0.25, (v) => {
        this.a.noise({ filter: 'bandpass', f: 5200 * v, f2: 8800, q: 6, dur: 0.14, vol: 0.14 });
        this.a.tone({ f: 3100 * v, dur: 0.22, vol: 0.03 });
      });
      return;
    }
    const pas = Math.max(2, Math.ceil((n - 1) / 3));
    if (i === n - 1) {
      // La dernière coupe, franche.
      this.jouer('noe:fin', 0.35, (v) => {
        this.coupe(f * v, choc, 0, 1.3);
        this.a.tone({ type: 'sine', f: choc * 0.6, f2: 60, dur: 0.14, vol: 0.2 });
        this.a.noise({ filter: 'highpass', f: 6500, at: 0.03, dur: 0.12, vol: 0.05 });
      });
    } else if (i % pas === 0) {
      // Une rafale de trois coups serrés tient lieu de tout un groupe.
      this.jouer(`noe:rafale${(i / pas) % 3}`, 0.22, (v) => {
        for (let k = 0; k < Math.min(3, n - 1 - i); k++) this.coupe(f * v * (1 + k * 0.08), choc * (1 + k * 0.05), k * 0.055, 1 - k * 0.2);
      });
    }
  }

  saut(): void {
    this.jouer('noe:saut', 0.6, (v) => {
      this.a.noise({ filter: 'bandpass', f: 500 * v, f2: 2600, q: 1.2, dur: 0.34, attack: 0.08, vol: 0.14 });
    }, true);
  }

  esquive(parfaite = false): void {
    this.jouer('noe:esquive', 0.3, (v) => {
      this.a.noise({ filter: 'bandpass', f: 2400 * v, f2: 600, q: 1.4, dur: 0.18, attack: 0.02, vol: 0.13 });
      if (parfaite) this.a.tone({ f: 1760 * v, f2: 2350, at: 0.08, dur: 0.16, vol: 0.06 });
    });
  }

  /** La lame quitte son étui. */
  degaine(): void {
    this.jouer('noe:degaine', 0.25, (v) => {
      this.a.noise({ filter: 'highpass', f: 4200 * v, f2: 7800, dur: 0.11, attack: 0.02, vol: 0.07 });
      this.a.tone({ f: 4300 * v, at: 0.09, dur: 0.12, vol: 0.02 });
    });
  }

  chute(): void {
    this.jouer('noe:chute', 0.5, (v) => {
      this.a.tone({ type: 'sine', f: 150 * v, f2: 50, at: 0.45, dur: 0.18, vol: 0.28 });
      this.a.noise({ filter: 'lowpass', f: 700, at: 0.45, dur: 0.16, vol: 0.18 });
    }, true);
  }

  ultime(): void {
    this.jouer('noe:ultime', 1.2, (v) => {
      for (let k = 0; k < 9; k++) this.a.tone({ type: 'triangle', f: 660 * v * Math.pow(2, k / 12), at: k * 0.05, dur: 0.09, vol: 0.07 });
      this.a.noise({ filter: 'highpass', f: 5000, at: 0.42, dur: 0.3, vol: 0.08 });
    }, true);
  }
}
