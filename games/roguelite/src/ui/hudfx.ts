// Effets de contamination sur l'interface : la visière de la réplique se brouille quand la Dérive
// gagne le Berceau. Discret à faible niveau (un tremblement rare), fort à haut niveau (bandes de
// parasites, décalage chromatique, texte altéré). Entièrement coupé par l'option « Effets de parasites
// de l'interface », « Réduire les flashs » ou prefers-reduced-motion.
import type { HudSettings } from './hud';

/** Niveau de glitch selon le palier de contamination (0 à 3) du Berceau. */
export const GLITCH_BY_STAGE = [0, 0.22, 0.5, 0.85];

const SHAKE_IDS = ['bottomleft', 'bottomright', 'topleft', 'compass', 'topright'];

export class HudFx {
  /** Niveau imposé par l'atelier de test (null = celui de la partie). */
  forced: number | null = null;
  private auto = 0;
  private nextT = 6;
  private bands: HTMLElement[];
  private shakeEls: HTMLElement[];
  private reduceMq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  private on = true;

  constructor(private root: HTMLElement, private settings: () => HudSettings) {
    const g = document.getElementById('hudglitch')!;
    this.bands = [...g.querySelectorAll<HTMLElement>('i')];
    this.shakeEls = SHAKE_IDS.map(id => document.getElementById(id)).filter(Boolean) as HTMLElement[];
  }

  /** Niveau 0..1 fourni par la partie (ignoré tant qu'un niveau est imposé). */
  setLevel(v: number) {
    this.auto = v;
    this.apply();
  }

  force(v: number | null) {
    this.forced = v;
    this.apply();
    if (v !== null && v > 0) this.nextT = 0.2;
  }

  get current() {
    return this.forced ?? this.auto;
  }

  enabled() {
    const s = this.settings();
    return s.hudGlitch !== false && !s.reduceFlashes && !this.reduceMq?.matches;
  }

  /** Applique niveau + état des options : variables CSS lues par la feuille de style. */
  apply() {
    const lv = this.current;
    this.on = this.enabled();
    this.root.style.setProperty('--gl', String(this.on ? lv : 0));
    this.root.classList.toggle('nofx', !this.on);
    this.root.classList.toggle('contam', this.on && lv > 0);
  }

  update(dt: number) {
    // l'option peut changer en cours de partie : on la relit lentement
    if ((this.nextT -= dt) > 0) return;
    const lv = this.current;
    const wasOn = this.on;
    this.apply();
    if (!this.on || lv <= 0) {
      this.nextT = 2;
      return;
    }
    if (!wasOn) this.nextT = 1;
    // plus le niveau est haut, plus les salves sont fréquentes (≈ 14 s à 1,6 s)
    this.nextT = (14 - 12.4 * lv) * (0.6 + Math.random() * 0.8);
    this.burst(lv);
  }

  /** Une salve de parasites : décalage de blocs, bandes horizontales, texte altéré, aberration chromatique. */
  burst(lv: number) {
    if (!this.on) return;
    const dur = 110 + lv * 260 + Math.random() * 90;
    this.root.classList.add('glitching');
    setTimeout(() => this.root.classList.remove('glitching'), dur);
    // blocs qui sautent (propriété `translate` : n'écrase pas les transform d'échelle du HUD tactile)
    const n = 1 + Math.round(lv * 3 * Math.random());
    for (let k = 0; k < n; k++) {
      const el = this.shakeEls[Math.floor(Math.random() * this.shakeEls.length)];
      const dx = (Math.random() - 0.5) * (6 + lv * 26);
      const dy = (Math.random() - 0.5) * (2 + lv * 8);
      el.animate(
        [{ translate: '0 0' }, { translate: `${dx}px ${dy}px`, offset: 0.2 }, { translate: `${-dx * 0.5}px 0`, offset: 0.5 }, { translate: `${dx * 0.3}px ${-dy}px`, offset: 0.75 }, { translate: '0 0' }],
        { duration: dur, easing: 'steps(5, end)' },
      );
    }
    // bandes horizontales de parasites (à partir d'un niveau moyen)
    if (lv > 0.3) {
      const nb = lv > 0.7 ? 3 : lv > 0.45 ? 2 : 1;
      for (let k = 0; k < nb; k++) {
        const b = this.bands[k];
        b.style.top = `${Math.round(Math.random() * 92)}%`;
        b.style.height = `${Math.round(2 + Math.random() * (6 + lv * 10))}%`;
        b.animate(
          [{ opacity: 0, translate: '0 0' }, { opacity: 0.55 + lv * 0.3, translate: `${(Math.random() - 0.5) * 60}px 0`, offset: 0.25 }, { opacity: 0.3, translate: `${(Math.random() - 0.5) * 40}px 0`, offset: 0.6 }, { opacity: 0 }],
          { duration: dur, easing: 'steps(4, end)' },
        );
      }
    }
    // texte altéré un instant (l'heure de partie ; plus rare à bas niveau)
    if (lv > 0.4 && Math.random() < lv) this.corrupt(document.getElementById('hudtime'), dur);
    if (lv > 0.7 && Math.random() < 0.6) this.corrupt(document.getElementById('weaponname'), dur);
  }

  private corrupt(el: HTMLElement | null, dur: number) {
    if (!el || el.dataset.glitching) return;
    const orig = el.textContent ?? '';
    if (!orig) return;
    el.dataset.glitching = '1';
    const bad = [...orig].map(c => (c !== ' ' && Math.random() < 0.35 ? '▒░▓#%'[Math.floor(Math.random() * 5)] : c)).join('');
    el.textContent = bad;
    setTimeout(() => {
      // ne restaure que si le HUD n'a pas réécrit le texte entre-temps
      if (el.textContent === bad) el.textContent = orig;
      delete el.dataset.glitching;
    }, dur);
  }
}
