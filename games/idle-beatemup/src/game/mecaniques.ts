// Mécaniques de la région 2 (ENNEMIS.md, « Mécaniques ») : marée de bouillon, carapaces
// à crans, encre qui aveugle, nouilles qui attachent. Ici : les réglages et les états ;
// leur application aux personnages est dans `combat.ts`. Tout est en secondes de jeu.
// Règle commune : chaque effet est annoncé, ne tue jamais à lui seul et ne peut pas
// bloquer la partie (durées bornées, immunité, usure de la carapace).

export const TIDE = {
  /** Intervalle par poste (comptoir cru, bouillons, friture et braise, Passe), ± `jitter`. */
  every: [30, 22, 26, 18],
  jitter: 3,
  first: 15,
  announce: 2,
  /** Le front va de Gaspard + `from` à Gaspard − `to`, à `speed` m/s. */
  from: 12,
  to: 4,
  speed: 10,
  heroDmg: 0.08,
  push: 1.4,
  stagger: 0.8,
  foeDmg: 0.1,
  bossDmg: 0.03,
  stun: 0.6,
  carry: 2.5,
  /** Ressac : le premier coup lourd compte comme après une projection. */
  ressac: 3,
  surfBoost: 1.5,
  /** Marée du Bol Sans Fond (phase `tide`). */
  bossEvery: 10,
  bossAnnounce: 1.5,
};

export const SHELL = {
  /** Multiplicateurs des dégâts carapace debout. */
  light: 0.25,
  heavy: 0.6,
  burn: 0.5,
  stun: 2,
  vulnS: 4,
  vuln: 1.3,
  /** Anti-blocage : un cran s'use tous les `wear` s au contact. */
  wear: 4,
  /** La Mère Huître (phase `shell`). */
  boss: { notches: 5, regen: 0.01, regenCap: 0.5, stun: 3, vulnS: 5, vuln: 1.5, reclose: 9 },
};

export const INK = { duration: 3, immune: 4, miss: 0.3 };

export const LINKS = { duration: 5, max: 3, slow: 0.15, immune: 1.5 };

export interface Shell {
  n: number;
  max: number;
  wear: number;
}

/** Cartes du guide à la première rencontre (reste vrai une fois rencontré). */
export interface Met {
  maree: boolean;
  carapace: boolean;
  encre: boolean;
  nouilles: boolean;
}

export interface TideRun {
  phase: 'annonce' | 'passage';
  /** Temps écoulé dans la phase, durée de l'annonce. */
  t: number;
  announce: number;
  /** Position du front et point de départ (monde). */
  front: number;
  start: number;
  end: number;
  /** Caïd qui l'a déclenchée (son id) ; 0 : marée du stage. */
  caster: number;
  touched: Set<number>;
  heroDone: boolean;
  /** « Le grand plateau » : ne touche que les ennemis. */
  small?: boolean;
}

export class TideClock {
  run: TideRun | null = null;
  /** Temps avant la prochaine marée du stage. */
  next = TIDE.first;

  reset(): void {
    this.run = null;
    this.next = TIDE.first;
  }

  start(announce: number, caster = 0): TideRun {
    this.run = { phase: 'annonce', t: 0, announce, front: 0, start: 0, end: 0, caster, touched: new Set(), heroDone: false };
    return this.run;
  }

  /** Temps avant que le front n'atteigne Gaspard (s), ou Infinity. */
  eta(heroX: number): number {
    const r = this.run;
    if (!r || r.heroDone || r.small) return Infinity;
    if (r.phase === 'annonce') return r.announce - r.t + TIDE.from / TIDE.speed;
    return Math.max(0, (r.front - heroX) / TIDE.speed);
  }
}

/** Encre et nouilles : ce que Gaspard subit. */
export class Afflictions {
  ink = 0;
  private inkImmune = 0;
  links = 0;
  private linkT = 0;
  private linkImmune = 0;

  update(dt: number): void {
    this.inkImmune = Math.max(0, this.inkImmune - dt);
    this.linkImmune = Math.max(0, this.linkImmune - dt);
    if (this.ink > 0) {
      this.ink -= dt;
      if (this.ink <= 0) this.clearInk();
    }
    if (this.links > 0) {
      this.linkT -= dt;
      if (this.linkT <= 0) {
        this.links = 0;
        // Un répit garanti : Gaspard peut toujours repartir.
        this.linkImmune = LINKS.immune;
      }
    }
  }

  /** Renvoie vrai si l'encre a pris (pas d'enchaînement : immunité après coup). */
  blind(): boolean {
    if (this.ink > 0 || this.inkImmune > 0) return false;
    this.ink = INK.duration;
    return true;
  }

  clearInk(): void {
    if (this.ink > 0 || this.inkImmune <= 0) this.inkImmune = INK.immune;
    this.ink = 0;
  }

  /** Ajoute des liens ; à trois, ils ne se rafraîchissent plus (anti-blocage). */
  tie(n = 1): boolean {
    if (this.links >= LINKS.max || this.linkImmune > 0) return false;
    this.links = Math.min(LINKS.max, this.links + n);
    this.linkT = LINKS.duration;
    return true;
  }

  cut(n: number = LINKS.max): number {
    const cut = Math.min(n, this.links);
    this.links -= cut;
    return cut;
  }

  reset(): void {
    this.ink = this.inkImmune = this.links = this.linkT = this.linkImmune = 0;
  }
}
