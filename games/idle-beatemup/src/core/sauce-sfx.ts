// Bruitages d'Iris, synthétisés dans le style de audio.ts : un son par sauce (tir et
// éclaboussure), un par réaction, le rechargement et l'ultime. Hauteur et rythme
// varient à chaque fois.
//
// MODE D'EMPLOI (branchement)
//   const sfx = new SauceSfx(audio);      // le même `Audio` que le reste du jeu
//   sfx.shot('piquante');  sfx.splat('piquante');
//   sfx.reaction('effervescence', !full); // `true` : ordre inversé, plus petit
//   sfx.shatter();  sfx.fall();  sfx.reload();  sfx.ultimate(n);   // n = cibles
// Sourdine, volume des bruitages, pause et plafond de voix : ceux de `Audio`, dont on
// emprunte les générateurs (`play`, `tone`, `noise`, privés seulement pour TypeScript).
// En les rendant publics dans audio.ts, l'interface `Voix` ci-dessous devient inutile.

import type { Audio } from './audio';
import { gesteDe, type ReactionId, type SauceId } from '../game/sauces';

interface Ton {
  type?: OscillatorType;
  f: number;
  f2?: number;
  at?: number;
  dur: number;
  vol: number;
  attack?: number;
  lp?: number;
  lp2?: number;
  q?: number;
  vib?: [number, number];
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

export class SauceSfx {
  private a: Voix;

  constructor(audio: Audio) {
    this.a = audio as unknown as Voix;
  }

  private jouer(key: string, length: number, make: (v: number) => void, priority = false): void {
    this.a.play(key, length, () => make(rnd(0.92, 1.08)), priority);
  }

  /** Petites bulles qui éclatent. */
  private bulles(n: number, at: number, span: number, f: number, vol: number): void {
    for (let i = 0; i < n; i++) {
      const h = f * rnd(0.6, 1.7);
      this.a.tone({ f: h, f2: h * rnd(1.8, 2.6), at: at + rnd(0, span), dur: rnd(0.02, 0.05), vol: vol * rnd(0.5, 1) });
    }
  }

  private crepite(n: number, at: number, span: number, vol: number, f = 3200): void {
    for (let i = 0; i < n; i++) this.a.noise({ filter: 'bandpass', f: f * rnd(0.6, 1.5), q: 7, at: at + rnd(0, span), dur: rnd(0.012, 0.025), vol: vol * rnd(0.5, 1) });
  }

  /** « Pschuit » du flacon souple qu'on presse. */
  shot(sauce: SauceId): void {
    this.jouer(`tir:${sauce}`, 0.3, (v) => {
      const { a } = this;
      // Le piston du pistolet, commun à tous.
      a.tone({ type: 'triangle', f: 300 * v, f2: 130, dur: 0.05, vol: 0.16 });
      // Les sauces de la Cambuse empruntent le son du geste, avec leur grain à elles.
      if (sauce === 'cocoGivree') this.crepite(7, 0.02, 0.2, 0.18, 7000);
      else if (sauce === 'boucanee') a.noise({ filter: 'lowpass', f: 500, f2: 200, dur: 0.3, attack: 0.08, vol: 0.4 });
      else if (sauce === 'chien') this.crepite(6, 0.03, 0.14, 0.3, 2000);
      switch (gesteDe(sauce)) {
        case 'piquante':
          a.noise({ filter: 'bandpass', f: 900 * v, f2: 3200, q: 2.5, dur: 0.16, attack: 0.02, vol: 0.5 });
          this.crepite(5, 0.04, 0.16, 0.3);
          break;
        case 'acide':
          a.noise({ filter: 'highpass', f: 3600 * v, dur: 0.15, attack: 0.02, vol: 0.22 });
          a.noise({ filter: 'bandpass', f: 2200 * v, f2: 4800, q: 4, dur: 0.1, vol: 0.35 });
          this.bulles(6, 0.03, 0.16, 1500, 0.08);
          break;
        case 'grasse':
          a.noise({ filter: 'lowpass', f: 1400 * v, f2: 350, q: 5, dur: 0.2, attack: 0.03, vol: 0.55 });
          a.tone({ f: 190 * v, f2: 95, at: 0.02, dur: 0.16, vol: 0.3, vib: [22, 24] });
          break;
        case 'sucree':
          a.tone({ type: 'sine', f: 420 * v, f2: 860, dur: 0.22, attack: 0.05, vol: 0.18, vib: [16, 30] });
          a.noise({ filter: 'bandpass', f: 600 * v, f2: 1500, q: 7, dur: 0.22, attack: 0.06, vol: 0.4 });
          break;
        case 'salee':
          a.noise({ filter: 'bandpass', f: 1800 * v, f2: 5200, q: 1.8, dur: 0.09, attack: 0.008, vol: 0.55 });
          this.crepite(3, 0.06, 0.08, 0.2, 6000);
          break;
        case 'mousse':
          a.noise({ filter: 'lowpass', f: 3000 * v, f2: 700, dur: 0.24, attack: 0.05, vol: 0.4 });
          this.bulles(8, 0.02, 0.22, 700, 0.11);
          break;
      }
    });
  }

  /** Éclaboussure à l'impact. */
  splat(sauce: SauceId): void {
    this.jouer(`splash:${sauce}`, 0.35, (v) => {
      const { a } = this;
      const forme = gesteDe(sauce);
      const epais = forme === 'grasse' || forme === 'sucree' || forme === 'mousse';
      a.noise({ filter: 'lowpass', f: (epais ? 900 : 2200) * v, f2: epais ? 180 : 500, q: epais ? 4 : 1, dur: epais ? 0.14 : 0.09, vol: 0.5 });
      a.tone({ f: (epais ? 160 : 260) * v, f2: epais ? 60 : 110, dur: 0.09, vol: 0.28 });
      if (sauce === 'cocoGivree') [2100, 2800, 3500].forEach((h, i) => a.tone({ type: 'triangle', f: h * v, at: 0.03 + i * 0.04, dur: 0.12, vol: 0.07 }));
      else if (sauce === 'boucanee') a.noise({ filter: 'lowpass', f: 700, f2: 250, at: 0.05, dur: 0.25, attack: 0.05, vol: 0.3 });
      else if (sauce === 'chien') this.crepite(8, 0.02, 0.18, 0.25, 2600);
      else if (sauce === 'piquante') a.noise({ filter: 'highpass', f: 4500, at: 0.04, dur: 0.22, attack: 0.03, vol: 0.14 });
      else if (sauce === 'acide') this.bulles(9, 0.04, 0.24, 1700, 0.07);
      else if (sauce === 'grasse') a.noise({ filter: 'bandpass', f: 500 * v, f2: 1100, q: 6, at: 0.08, dur: 0.1, vol: 0.25 });
      else if (sauce === 'sucree') a.tone({ type: 'triangle', f: 700 * v, f2: 260, at: 0.07, dur: 0.18, vol: 0.12, vib: [30, 40] });
      else if (sauce === 'salee') this.crepite(6, 0.03, 0.15, 0.22, 5500);
      else this.bulles(10, 0.03, 0.25, 650, 0.1);
    });
  }

  // --- Secondes formes ------------------------------------------------------------

  /** Le départ d'une seconde forme : chacune a son timbre. */
  forme(sauce: SauceId): void {
    this.jouer(`forme:${sauce}`, 0.9, (v) => {
      const { a } = this;
      switch (sauce) {
        case 'piquante': // Le jet continu : un souffle tenu qui monte, et le piston qui bat.
          a.noise({ filter: 'bandpass', f: 800 * v, f2: 2600, q: 3, dur: 0.75, attack: 0.12, vol: 0.42 });
          for (let i = 0; i < 5; i++) a.tone({ type: 'triangle', f: (240 + i * 40) * v, f2: 150, at: 0.14 + i * 0.13, dur: 0.06, vol: 0.14 });
          break;
        case 'acide': // Un palet lancé : sifflement qui file.
          a.tone({ f: 500 * v, f2: 1500, dur: 0.14, attack: 0.02, vol: 0.2 });
          a.noise({ filter: 'bandpass', f: 2600, f2: 4200, q: 6, dur: 0.14, vol: 0.3 });
          break;
        case 'grasse': // Le beurre qui file sur le parquet.
          a.noise({ filter: 'lowpass', f: 600 * v, f2: 1800, q: 6, dur: 0.34, attack: 0.08, vol: 0.55 });
          a.tone({ f: 120 * v, f2: 260, dur: 0.3, attack: 0.06, vol: 0.2, vib: [18, 14] });
          break;
        case 'sucree': // Lancer en cloche.
          a.tone({ type: 'sine', f: 330 * v, f2: 920, dur: 0.34, attack: 0.05, vol: 0.2 });
          a.noise({ filter: 'bandpass', f: 900, f2: 2200, q: 4, dur: 0.2, attack: 0.08, vol: 0.25 });
          break;
        case 'salee': // La gerbe monte.
          a.noise({ filter: 'highpass', f: 3500 * v, f2: 7500, dur: 0.34, attack: 0.04, vol: 0.34 });
          this.crepite(8, 0.02, 0.3, 0.16, 6500);
          break;
        case 'mousse': // Elle souffle, le nuage gonfle.
          a.noise({ filter: 'lowpass', f: 700 * v, f2: 1500, dur: 0.55, attack: 0.2, vol: 0.34 });
          this.bulles(12, 0.1, 0.7, 520, 0.07);
          break;
        case 'chien': // Trois giclées et un bruissement de cive.
          for (let i = 0; i < 3; i++) a.noise({ filter: 'bandpass', f: (1200 + i * 450) * v, f2: 2800, q: 3, at: i * 0.12, dur: 0.09, attack: 0.01, vol: 0.45 });
          this.crepite(14, 0.05, 0.4, 0.22, 2800);
          break;
        case 'cocoGivree': // La boule roule en grondant.
          a.noise({ filter: 'lowpass', f: 260 * v, f2: 500, dur: 0.6, attack: 0.1, vol: 0.6 });
          for (let i = 0; i < 6; i++) a.tone({ f: (90 + (i % 2) * 25) * v, f2: 60, at: 0.1 + i * 0.075, dur: 0.06, vol: 0.2 });
          break;
        case 'boucanee': // Un long « fouf » et la veste qui claque.
          a.noise({ filter: 'lowpass', f: 420 * v, f2: 180, dur: 0.6, attack: 0.15, vol: 0.5 });
          for (let i = 0; i < 4; i++) a.noise({ filter: 'bandpass', f: 1100 * v, q: 1.5, at: 0.25 + i * 0.13, dur: 0.05, vol: 0.4 });
          break;
      }
    });
  }

  /** Le `k`-ième impact d'une seconde forme : il monte d'un cran à chaque fois. */
  formeImpact(sauce: SauceId, k = 0): void {
    this.jouer(`impact:${sauce}:${k}`, 0.2, (v) => {
      const { a } = this;
      const monte = v * Math.pow(2, k / 7);
      if (sauce === 'acide') {
        a.tone({ type: 'triangle', f: 700 * monte, f2: 1050 * monte, dur: 0.09, vol: 0.24 });
        this.bulles(3, 0.02, 0.08, 1600, 0.06);
      } else if (sauce === 'salee') this.crepite(7, 0, 0.12, 0.24, 5200 * monte);
      else if (sauce === 'mousse') {
        a.tone({ f: 260 * monte, f2: 520 * monte, dur: 0.1, vol: 0.18 });
        this.bulles(5, 0.02, 0.12, 700, 0.09);
      } else if (sauce === 'cocoGivree') [1900, 2500].forEach((h, i) => a.tone({ type: 'triangle', f: h * monte, at: i * 0.03, dur: 0.12, vol: 0.09 }));
      else if (sauce === 'boucanee') a.noise({ filter: 'lowpass', f: 800, f2: 250, dur: 0.2, attack: 0.04, vol: 0.3 });
      else {
        a.noise({ filter: 'lowpass', f: (sauce === 'grasse' ? 900 : 2200) * monte, f2: 400, q: 2, dur: 0.08, vol: 0.36 });
        a.tone({ f: (sauce === 'grasse' ? 150 : 240) * monte, f2: 100, dur: 0.07, vol: 0.2 });
      }
    });
  }

  /** La praline éclate : un « tic », puis la croûte qui vole. */
  eclate(): void {
    this.jouer('praline', 0.7, (v) => {
      const { a } = this;
      a.tone({ type: 'square', f: 1600 * v, dur: 0.03, vol: 0.12, lp: 3000 });
      a.noise({ filter: 'lowpass', f: 3000 * v, f2: 200, at: 0.03, dur: 0.3, vol: 0.75 });
      a.tone({ f: 140 * v, f2: 45, at: 0.03, dur: 0.25, vol: 0.5 });
      this.crepite(12, 0.08, 0.35, 0.35, 3800);
    }, true);
  }

  reaction(id: ReactionId, inverse = false): void {
    const k = inverse ? 0.7 : 1;
    this.jouer(`reaction:${id}`, 1.1, (v) => {
      const { a } = this;
      switch (id) {
        case 'huilePimentee':
          // « Vvouf » : l'huile prend d'un coup, puis ça crépite.
          a.noise({ filter: 'lowpass', f: 200, f2: 3200 * v, q: 1.5, dur: 0.5, attack: 0.1, vol: 0.85 * k });
          a.tone({ f: 80 * v, f2: 45, dur: 0.45, attack: 0.05, vol: 0.5 * k });
          this.crepite(16, 0.15, 0.8, 0.45 * k);
          break;
        case 'caramelisation':
          // Le sucre qui monte, puis qui fige : tintements de verre.
          a.noise({ filter: 'bandpass', f: 1200, f2: 4200 * v, q: 3, dur: 0.3, attack: 0.15, vol: 0.3 * k });
          [1320, 1760, 2349].forEach((f, i) => a.tone({ f: f * v, at: 0.22 + i * 0.07, dur: 0.35, vol: 0.12 * k }));
          this.crepite(5, 0.4, 0.45, 0.35 * k, 4200);
          break;
        case 'effervescence':
          a.tone({ f: 160 * v, f2: 420, dur: 0.14, attack: 0.08, vol: 0.3 * k });
          a.noise({ filter: 'lowpass', f: 3500 * v, f2: 400, at: 0.12, dur: 0.7, attack: 0.03, vol: 0.7 * k });
          a.tone({ f: 110, f2: 40, at: 0.12, dur: 0.3, vol: 0.55 * k });
          this.bulles(inverse ? 14 : 26, 0.14, 0.8, 800, 0.12 * k);
          break;
        case 'emulsion':
          // Le fouet : des allers-retours, puis la sauce qui « prend ».
          for (let i = 0; i < 5; i++) a.noise({ filter: 'bandpass', f: (i % 2 ? 1900 : 900) * v, f2: i % 2 ? 900 : 1900, q: 3, at: i * 0.075, dur: 0.07, attack: 0.02, vol: 0.5 * k });
          a.tone({ type: 'triangle', f: 330 * v, f2: 990, at: 0.36, dur: 0.25, attack: 0.05, vol: 0.22 * k, vib: [14, 22] });
          break;
        case 'marinade':
          // Plongeon dans la saumure, couvercle du bocal.
          a.noise({ filter: 'bandpass', f: 1500 * v, f2: 300, q: 1.2, dur: 0.35, attack: 0.03, vol: 0.55 * k });
          this.bulles(9, 0.15, 0.55, 280, 0.16 * k);
          a.tone({ type: 'triangle', f: 210 * v, f2: 150, at: 0.62, dur: 0.14, vol: 0.3 * k });
          a.tone({ f: 1250 * v, at: 0.63, dur: 0.18, vol: 0.06 * k });
          break;
        case 'chocThermique':
          // « Krrac » : la glace qui cède.
          a.noise({ filter: 'highpass', f: 3000 * v, dur: 0.06, vol: 0.8 * k });
          a.tone({ f: 180 * v, f2: 50, dur: 0.18, vol: 0.5 * k });
          this.crepite(14, 0.03, 0.35, 0.4 * k, 5000);
          [2400, 1900, 3100].forEach((h, i) => a.tone({ type: 'triangle', f: h * v, at: 0.08 + i * 0.05, dur: 0.15, vol: 0.08 * k }));
          break;
        case 'boucanage':
          a.noise({ filter: 'lowpass', f: 250, f2: 900 * v, dur: 0.7, attack: 0.25, vol: 0.6 * k });
          this.crepite(12, 0.1, 0.8, 0.3 * k, 1800);
          a.tone({ type: 'sawtooth', f: 90 * v, f2: 70, dur: 0.5, attack: 0.1, vol: 0.18 * k, lp: 400 });
          break;
        case 'bonneMorsure':
          // « Chomp », puis un par voisin.
          for (let i = 0; i < 4; i++) {
            a.tone({ type: 'square', f: (170 + i * 45) * v, f2: 70, at: 0.15 + i * 0.12, dur: 0.08, vol: 0.2 * k, lp: 1400 });
            a.noise({ filter: 'bandpass', f: 1500 + i * 300, q: 4, at: 0.15 + i * 0.12, dur: 0.05, vol: 0.45 * k });
          }
          break;
      }
    });
  }

  /** La coque de caramel casse. */
  shatter(): void {
    this.jouer('caramel-casse', 0.5, (v) => {
      this.a.noise({ filter: 'highpass', f: 2600 * v, dur: 0.07, vol: 0.8 });
      this.a.tone({ f: 130, f2: 50, dur: 0.14, vol: 0.4 });
      for (let i = 0; i < 7; i++) this.a.tone({ type: 'triangle', f: rnd(1600, 4200), at: 0.02 + rnd(0, 0.25), dur: rnd(0.04, 0.11), vol: 0.1 });
    });
  }

  /** Glissade : l'ennemi part les quatre fers en l'air. */
  fall(): void {
    this.jouer('glissade', 0.45, (v) => {
      this.a.tone({ f: 700 * v, f2: 190, dur: 0.22, attack: 0.02, vol: 0.2 });
      this.a.tone({ f: 120, f2: 45, at: 0.22, dur: 0.14, vol: 0.5 });
      this.a.noise({ filter: 'lowpass', f: 900, f2: 200, at: 0.22, dur: 0.12, vol: 0.4 });
    });
  }

  /** Rechargement : flacon vissé, deux coups de pompe. */
  reload(): void {
    this.jouer('recharge', 0.55, (v) => {
      for (let i = 0; i < 3; i++) this.a.noise({ filter: 'bandpass', f: (1800 + i * 300) * v, q: 5, at: i * 0.05, dur: 0.025, vol: 0.4 });
      for (const at of [0.2, 0.34]) {
        this.a.noise({ filter: 'bandpass', f: 500 * v, f2: 1600, q: 4, at, dur: 0.09, attack: 0.04, vol: 0.45 });
        this.a.tone({ type: 'square', f: 240 * v, f2: 110, at: at + 0.08, dur: 0.04, vol: 0.12, lp: 1600 });
      }
    });
  }

  /** « Réaction en chaîne ! » : montée, puis une détonation par cible, de plus en plus haute. */
  ultimate(targets = 5): void {
    this.jouer('chaine', 2.6, (v) => {
      const { a } = this;
      a.tone({ type: 'sawtooth', f: 110, f2: 660, dur: 0.35, attack: 0.25, vol: 0.2, lp: 500, lp2: 3500 });
      this.bulles(14, 0, 0.32, 900, 0.09);
      const n = Math.min(8, Math.max(1, targets));
      for (let i = 0; i < n; i++) {
        const at = 0.3 + i * 0.2;
        const f = 220 * Math.pow(2, i / 6) * v;
        a.tone({ f, f2: f * 0.4, at, dur: 0.22, vol: 0.4 });
        a.tone({ type: 'triangle', f: f * 4, at, dur: 0.16, vol: 0.13 });
        a.noise({ filter: 'lowpass', f: 2800, f2: 300, at, dur: 0.18, vol: 0.45 });
      }
      const end = 0.3 + n * 0.2 + 0.05;
      a.tone({ f: 95, f2: 30, at: end, dur: 0.7, vol: 0.7 });
      a.noise({ filter: 'lowpass', f: 4000, f2: 150, at: end, dur: 0.6, vol: 0.55 });
      for (const [i, f] of [659, 831, 988, 1319].entries()) a.tone({ type: 'square', f, at: end + i * 0.05, dur: 0.45, vol: 0.06, lp: 4000 });
    }, true);
  }
}
