// Barres de vie : celle du héros (habillages interchangeables, une instance par héros,
// elles s'empilent) et celle du caïd. On n'écrit dans le DOM que si l'affichage change.

import './healthbar.css';
import type { Condition } from '../content/cosmetics';
import { WORLD_SKINS } from './healthbar-mondes';
import { fmt } from '../game/economy';

/** Un habillage : des couleurs (variables CSS) et les formes SVG qui encadrent la jauge. */
export interface BarSkin {
  id: string;
  name: string;
  /** Dans la voix lasse de Gaspard. */
  description: string;
  /** Variables CSS posées sur la barre ; `--clip` découpe la jauge. Voir healthbar.css. */
  vars: Record<string, string>;
  /** SVG à gauche et à droite de la jauge (hauteur imposée par la mise en page). */
  start: string;
  end: string;
  /** Contenu fixe de la jauge, découvert à proportion de la vie (la rangée de sushis). */
  row?: string;
  /** Ornement accroché au cadre (la lanterne). */
  deco?: string;
  /** Région dont c'est la barre (absent : hors région). */
  world?: 'bistrot' | 'izakaya' | 'cambuse';
  /** Jauge en tranches qui tombent (les planches de la Cambuse) : leur nombre. */
  planks?: number;
  /** Comment l'obtenir (le Vestiaire l'applique ; ici, rien n'est verrouillé). */
  unlock: Condition;
}

const svg = (box: string, body: string): string => `<svg viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;

export const BAR_SKINS: BarSkin[] = [
  {
    id: 'couteau',
    name: 'La lame du chef',
    unlock: { type: 'base' },
    description: '« Mon couteau. Tant que le métal brille, je tiens. Après, on verra. »',
    vars: {
      '--plate': '#241d1a', '--edge': '#f4ecdc', '--text': '#f4ecdc', '--sub': '#c9bfb2',
      '--rim': '#dfe5e9', '--well': '#4a5056', '--ok': '#46b04a', '--mi': '#eda621', '--bas': '#e8391f',
      '--clip': 'polygon(0 0, calc(100% - 30px) 0, calc(100% - 13px) 14%, 100% 40%, calc(100% - 9px) 70%, calc(100% - 24px) 93%, calc(100% - 44px) 100%, 0 100%)',
    },
    start: svg('0 0 46 30',
      '<path d="M5 3h31v24H5C1 27 1 22 3 19c1-3 1-5 0-8C1 7 1 3 5 3z" fill="#7a3f22" stroke="#f4ecdc" stroke-width="1.6"/>' +
      '<path d="M7 9q14-3 27 0M7 22q14 3 27 0" stroke="#5a2c16" stroke-width="1.6" fill="none"/>' +
      '<g fill="#dfe5e9" stroke="#59636b"><circle cx="11" cy="15" r="3"/><circle cx="21" cy="15" r="3"/><circle cx="31" cy="15" r="3"/></g>' +
      '<path d="M36 0h10v30H36z" fill="#c3cad0" stroke="#f4ecdc" stroke-width="1.4"/><path d="M39 3v24" stroke="#fff" stroke-width="2"/>'),
    end: '',
  },
  {
    id: 'ticket',
    name: 'Le ticket de commande',
    unlock: { type: 'ko', n: 1000 },
    description: '« Une table de douze, sans gluten, sans lactose. Ma vie tient sur ce papier. »',
    vars: {
      '--plate': '#f4ecdc', '--edge': '#1d1410', '--text': '#1d1410', '--sub': '#5c4a3e',
      '--rim': '#1d1410', '--well': '#d8ccb4', '--ok': '#2f7d36', '--mi': '#c97a00', '--bas': '#c4260f',
      '--clip': 'polygon(0 0, 100% 0, 100% 84%, 95% 100%, 90% 84%, 85% 100%, 80% 84%, 75% 100%, 70% 84%, 65% 100%, 60% 84%, 55% 100%, 50% 84%, 45% 100%, 40% 84%, 35% 100%, 30% 84%, 25% 100%, 20% 84%, 15% 100%, 10% 84%, 5% 100%, 0 84%)',
    },
    start: svg('0 0 26 30',
      '<ellipse cx="13" cy="26" rx="11" ry="3.5" fill="#8c949b" stroke="#1d1410" stroke-width="1.5"/>' +
      '<path d="M13 26V3" stroke="#1d1410" stroke-width="4" stroke-linecap="round"/><path d="M13 25V4" stroke="#cfd6db" stroke-width="1.6"/>' +
      '<path d="M4 10l18-3 1 12-18 3z" fill="#fff" stroke="#1d1410" stroke-width="1.4"/><path d="M8 13l10-1.6M8.6 17l8-1.3" stroke="#d23a22" stroke-width="1.6"/>'),
    end: svg('0 0 30 30',
      '<g transform="rotate(-14 15 15)" fill="none" stroke="#c4260f"><circle cx="15" cy="15" r="13" stroke-width="2.4"/><circle cx="15" cy="15" r="9.5" stroke-width="1"/>' +
      '<path d="M9 16l4 4 8-9" stroke-width="3" stroke-linecap="round"/></g>'),
  },
  {
    id: 'cuivre',
    name: 'La casserole en cuivre',
    unlock: { type: 'fermetures', n: 1 },
    description: '« Héritée de ma grand-mère. Elle a connu pire que moi. Pas beaucoup pire. »',
    vars: {
      '--plate': '#14353a', '--edge': '#e29a5c', '--text': '#fdf3e1', '--sub': '#a9cfc9',
      '--rim': '#e29a5c', '--well': '#3c2418', '--ok': '#8fbf2c', '--mi': '#f0961a', '--bas': '#ee4526',
      '--clip': 'inset(0 round 3px 3px 13px 13px)',
    },
    start: svg('0 0 46 30',
      '<path d="M46 6L12 10C7 10 2 9 2 15s5 5 10 5l34 4z" fill="#c9793f" stroke="#ffd2a3" stroke-width="1.5"/>' +
      '<circle cx="9" cy="15" r="3" fill="#14353a" stroke="#ffd2a3"/><path d="M16 13l26-3" stroke="#ffd9b0" stroke-width="2" stroke-linecap="round"/>' +
      '<g fill="#8a4a22" stroke="#ffd2a3"><circle cx="41" cy="11" r="2.2"/><circle cx="41" cy="20" r="2.2"/></g>'),
    end: svg('0 0 22 30',
      '<path d="M0 0h6q3 0 3 3v2q-3 1-4 4v16q-1 4-5 5z" fill="#c9793f" stroke="#ffd2a3" stroke-width="1.4"/>' +
      '<path d="M13 24q-4-5 0-9t0-10M19 22q-3-4 0-8t0-8" fill="none" stroke="#fdf3e1" stroke-width="2" stroke-linecap="round" opacity=".75"/>'),
  },
  ...WORLD_SKINS,
];

/**
 * Portrait : dessin SVG 64×64. Les groupes `p-ok`, `p-mi`, `p-bas`, `p-ko` sont les
 * expressions (une seule visible selon l'état).
 */
export const GASPARD_PORTRAIT = svg('0 0 64 64',
  '<circle cx="32" cy="32" r="32" fill="#e9dcc0"/>' +
  // Col de veste.
  '<path d="M7 64q2-10 15-12l10 5 10-5q13 2 15 12z" fill="#fbf7ee" stroke="#1d1410" stroke-width="2" stroke-linejoin="round"/>' +
  // Oreilles, puis mâchoire large et carrée.
  '<g fill="#cf9263" stroke="#1d1410" stroke-width="1.6"><ellipse cx="13.500" cy="33" rx="3.500" ry="5"/><ellipse cx="50.500" cy="33" rx="3.500" ry="5"/></g>' +
  '<path d="M15 22q0-9 17-9t17 9v21l-4 9-8 4H27l-8-4-4-9z" fill="#dca374" stroke="#1d1410" stroke-width="2" stroke-linejoin="round"/>' +
  // Barbe de trois jours : une ombre sur la mâchoire, pas une barbe.
  '<path d="M16 37q3 6 9 4 3-2 7-2t7 2q6 2 9-4v6l-4 8.500-7.500 3.500H27.500L20 51.500 16 43z" fill="#4a3428" opacity=".42"/>' +
  // Tempes grises.
  '<path d="M15.500 22h5l-1 8-2-2-1 6-1-3zM48.500 22h-5l1 8 2-2 1 6 1-3z" fill="#8f8680" stroke="#3a2c24" stroke-width=".8"/>' +
  // Nez.
  '<path d="M30.500 30l-2.500 9q4 3 8 0l-2-3" fill="#cd8a5c" stroke="#7a4526" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"/>' +
  // Bandana rouge à losanges, nœud derrière.
  '<path d="M48 19l12 3-6 3 5 7-13-8z" fill="#a92a18" stroke="#1d1410" stroke-width="1.5" stroke-linejoin="round"/>' +
  '<path d="M13 23q-1-19 19-19t19 19q-8-4-19-4t-19 4z" fill="#d23a22" stroke="#1d1410" stroke-width="2" stroke-linejoin="round"/>' +
  '<path d="M14 21q18-7 36 0" fill="none" stroke="#8f2414" stroke-width="1.4"/>' +
  '<path d="M21 9l2.500 3-2.500 3-2.500-3zM33 6l2.500 3-2.500 3-2.500-3zM44 10l2.500 3-2.500 3-2.500-3z" fill="#f4ecdc"/>' +
  // Au repos : paupières lourdes, yeux verts, un sourcil haussé, rictus en coin.
  '<g class="p-ok"><g fill="#f6efe2"><path d="M19 31q5-3 10 0-5 4-10 0zM35 31q5-3 10 0-5 4-10 0z"/></g>' +
  '<g fill="#3f7d52"><circle cx="24.500" cy="31.200" r="2.100"/><circle cx="40.500" cy="31.200" r="2.100"/></g>' +
  '<g fill="#1d1410"><circle cx="24.500" cy="31.400" r=".9"/><circle cx="40.500" cy="31.400" r=".9"/></g>' +
  '<path d="M19 31q.5-2.500 5-2.500t5 2q-5-1-10 .5zM35 31q.5-2.500 5-2.500t5 2q-5-1-10 .5z" fill="#b87a52"/>' +
  '<path d="M18.500 30.500q5.500-2 11 0M34.500 30.500q5.500-2 11 0" fill="none" stroke="#2a1a12" stroke-width="2.2" stroke-linecap="round"/>' +
  '<path d="M18 26.500l12 1M34 25.500q6-5 12-2" fill="none" stroke="#2a1a12" stroke-width="3" stroke-linejoin="round"/>' +
  '<path d="M25 46q8 2.500 14-3M39.500 41q2 1.500 1 4" fill="none" stroke="#6e241a" stroke-width="2" stroke-linecap="round"/></g>' +
  // Blessé : sourcils froncés, dents serrées.
  '<g class="p-mi"><g fill="#f6efe2" stroke="#1d1410" stroke-width="1"><ellipse cx="24" cy="31.500" rx="4.500" ry="2.800"/><ellipse cx="40" cy="31.500" rx="4.500" ry="2.800"/></g>' +
  '<g fill="#3f7d52" stroke="#1d1410" stroke-width="1"><circle cx="24.500" cy="31.500" r="2"/><circle cx="39.500" cy="31.500" r="2"/></g>' +
  '<path d="M18 24l12 5M46 24l-12 5" stroke="#2a1a12" stroke-width="3.2"/>' +
  '<path d="M25 46q7-3 14 0" fill="none" stroke="#6e241a" stroke-width="2.4" stroke-linecap="round"/></g>' +
  // Critique : yeux plissés, grimace, sueur.
  '<g class="p-bas" stroke="#1d1410" stroke-linecap="round" stroke-linejoin="round"><path d="M18 27l12-3M46 27l-12-3" stroke-width="3" fill="none"/>' +
  '<path d="M20 29l8 3-8 3M44 29l-8 3 8 3" fill="none" stroke-width="2.4"/>' +
  '<path d="M23 43q9-3 18 0l-2 6q-7 2-14 0z" fill="#fbf7ee" stroke-width="1.8"/><path d="M24 46h16M28.500 42v7M32 42v8M35.500 42v7" stroke-width="1"/>' +
  '<path d="M54 27q-5 7 0 9t0-9z" fill="#8fd3f4" stroke-width="1.4"/></g>' +
  // K.O.
  '<g class="p-ko" stroke="#1d1410" stroke-linecap="round"><path d="M20 27l8 8M28 27l-8 8M36 27l8 8M44 27l-8 8" stroke-width="2.6"/>' +
  '<ellipse cx="32" cy="46" rx="6" ry="4" fill="#3a140e" stroke-width="1.6"/><path d="M31 47q1 9 6 6t0-7z" fill="#e86a6a" stroke-width="1.4"/></g>' +
  // Cicatrice fine, à travers le sourcil.
  '<path d="M24.500 20.500l-1.500 7M22.500 29l-2 10" fill="none" stroke="#f4cbb8" stroke-width="1" stroke-linecap="round"/>');

export interface BarHero {
  name: string;
  /** SVG du portrait (voir `GASPARD_PORTRAIT`). */
  portrait: string;
}

export interface BarEffects {
  slow?: boolean;
  root?: boolean;
  tears?: boolean;
}

const EFFECTS: [keyof BarEffects, string, string][] = [
  ['slow', 'Ralenti', svg('0 0 16 16', '<path d="M2 12h12M3 12a4 4 0 0 1 8 0M11 12V6l3-2M11 6L9 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>')],
  ['root', 'Piégé', svg('0 0 16 16', '<path d="M2 11h12M2 11l2-6 2 6 2-6 2 6 2-6 2 6M2 14h12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>')],
  ['tears', 'Larmes', svg('0 0 16 16', '<path d="M8 1.500Q3 8 3 10.500a5 5 0 0 0 10 0Q13 8 8 1.500z" fill="currentColor"/>')],
];

type State = 'ok' | 'mi' | 'bas' | 'ko';
const WORDS: Record<State, string> = { ok: '', mi: 'Blessé', bas: 'Critique', ko: 'K.O.' };
/** Attente avant que le segment clair rattrape (s), puis vitesse (fraction de barre par s). */
const GHOST_HOLD = 0.45;
const GHOST_SPEED = 0.7;

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

function animate(el: Element, frames: Keyframe[], ms: number): void {
  if (!reduced.matches) el.animate(frames, { duration: ms, easing: 'ease-out' });
}

/** Position d'un remplissage pleine largeur : translaté, pour ne rien déformer. */
const shift = (ratio: number): string => `translateX(${(Math.round(ratio * 1000) - 1000) / 10}%)`;

export class HealthBar {
  private root = document.createElement('div');
  private skin = BAR_SKINS[0];
  private q = <T extends Element = HTMLElement>(s: string): T => this.root.querySelector(s) as unknown as T;
  private ratio = -1;
  private max = 0;
  private hp = -1;
  private ghost = 1;
  private hold = 0;
  private shakeWait = 0;
  private shown = { fill: '', ghost: '', cur: '', max: '', state: '' };
  private planksDirty = true;
  private effects: Record<keyof BarEffects, boolean> = { slow: false, root: false, tears: false };

  /** Ajoute sa barre à `el` sans toucher aux autres : deux héros s'empilent. */
  constructor(el: HTMLElement) {
    this.root.className = 'hpbar';
    this.root.setAttribute('role', 'meter');
    this.root.setAttribute('aria-valuemin', '0');
    this.root.innerHTML =
      '<div class="hp-box"><span class="hp-face"><span class="hp-portrait"></span></span>' +
      '<span class="hp-head"><span class="hp-name"></span><span class="hp-fx">' +
      EFFECTS.map(([id, label, icon]) => `<span data-fx="${id}" title="${label}" hidden>${icon}<span>${label}</span></span>`).join('') +
      '</span></span>' +
      '<span class="hp-gauge"><span class="hp-cap hp-start"></span><span class="hp-track"><span class="hp-in">' +
      '<i class="hp-ghost"></i><i class="hp-fill"><span class="hp-row"></span></i><i class="hp-edge"></i><i class="hp-heal"></i><i class="hp-ticks"></i></span><span class="hp-planks"></span></span><span class="hp-cap hp-end"></span></span>' +
      '<span class="hp-foot"><b class="hp-num"><span class="hp-cur"></span><small class="hp-max"></small></b><em class="hp-word"></em></span>' +
      '<span class="hp-deco"></span><span class="hp-alarm"></span><span class="hp-hit"></span><span class="hp-cure"></span></div>';
    el.appendChild(this.root);
    this.setHero({ name: 'Gaspard', portrait: GASPARD_PORTRAIT });
    // Test : ?barre=<id> (le choix se fera plus tard au Vestiaire).
    this.setSkin(new URLSearchParams(location.search).get('barre') ?? BAR_SKINS[0].id);
  }

  /** Identifiant inconnu : l'habillage par défaut. */
  setSkin(id: string): void {
    const skin = BAR_SKINS.find((s) => s.id === id) ?? BAR_SKINS[0];
    for (const k of Object.keys(this.skin.vars)) this.root.style.removeProperty(k);
    for (const [k, v] of Object.entries(skin.vars)) this.root.style.setProperty(k, v);
    this.skin = skin;
    this.root.dataset.skin = skin.id;
    this.q('.hp-start').innerHTML = skin.start;
    this.q('.hp-end').innerHTML = skin.end;
    this.q('.hp-row').innerHTML = skin.row ?? '';
    this.q('.hp-deco').innerHTML = skin.deco ?? '';
    const n = skin.planks ?? 0;
    this.q('.hp-planks').innerHTML = n ? `${'<i></i>'.repeat(n)}<b class="hp-fin"></b>` : '';
    this.planksDirty = true;
  }

  setHero(hero: BarHero): void {
    this.q('.hp-name').textContent = hero.name;
    this.q('.hp-portrait').innerHTML = hero.portrait;
    this.root.setAttribute('aria-label', `Points de vie de ${hero.name}`);
  }

  setEffects(fx: BarEffects): void {
    for (const [id] of EFFECTS) {
      // KO : les effets n'ont plus d'importance.
      const on = !!fx[id] && this.hp > 0;
      if (on === this.effects[id]) continue;
      this.effects[id] = on;
      this.q<HTMLElement>(`[data-fx="${id}"]`).hidden = !on;
    }
  }

  update(hp: number, max: number, dt: number): void {
    const ratio = Math.min(1, Math.max(0, hp / max));
    const first = this.ratio < 0 || max !== this.max;
    const delta = first ? 0 : ratio - this.ratio;
    this.ratio = ratio;
    this.max = max;
    this.hp = hp;
    this.shakeWait -= dt;

    if (first) this.ghost = ratio;
    if (delta < -0.004) {
      this.hold = GHOST_HOLD;
      if (this.shakeWait <= 0) {
        this.shakeWait = 0.35;
        const k = delta < -0.08 ? 2 : 1;
        animate(this.q('.hp-box'), [0, -5, 4, -3, 2, 0].map((x) => ({ transform: `translateX(${x * k}px)` })), 260);
        animate(this.q('.hp-hit'), [{ opacity: 0.45 }, { opacity: 0 }], 300);
      }
    } else if (delta > 0.025) {
      // Soin franc (la régénération, continue, ne clignote pas).
      animate(this.q('.hp-heal'), [{ opacity: 1 }, { opacity: 0 }], 900);
      animate(this.q('.hp-cure'), [{ opacity: 1 }, { opacity: 0 }], 1100);
    }
    if (this.ghost > ratio) {
      if (this.hold > 0) this.hold -= dt;
      else this.ghost = Math.max(ratio, this.ghost - GHOST_SPEED * dt);
    } else this.ghost = ratio;

    this.write('fill', shift(ratio), (v) => {
      this.q<HTMLElement>('.hp-fill').style.transform = v;
      this.q<HTMLElement>('.hp-edge').style.transform = v;
      // La rangée ne bouge pas : contre-translation, seul le bord la découvre.
      this.q<HTMLElement>('.hp-row').style.transform = v.replace('-', '');
      this.root.classList.toggle('full', ratio > 0.999);
    });
    if (this.skin.planks) this.drop(ratio, first || this.planksDirty);
    this.write('ghost', shift(this.ghost), (v) => (this.q<HTMLElement>('.hp-ghost').style.transform = v));
    const cur = fmt(Math.ceil(Math.max(0, hp)));
    const total = fmt(max);
    const changed = cur !== this.shown.cur || total !== this.shown.max;
    this.write('cur', cur, (v) => (this.q('.hp-cur').textContent = v));
    this.write('max', total, (v) => (this.q('.hp-max').textContent = `/ ${v}`));
    if (changed) {
      this.root.setAttribute('aria-valuemax', String(Math.round(max)));
      this.root.setAttribute('aria-valuenow', String(Math.ceil(hp)));
      this.root.setAttribute('aria-valuetext', `${cur} sur ${total}`);
      // « 1,24K / 2,24K » : la mise en page compacte réduit les chiffres longs.
      this.root.classList.toggle('long', cur.length + total.length > 7);
    }
    const state: State = hp <= 0 ? 'ko' : ratio < 0.25 ? 'bas' : ratio < 0.5 ? 'mi' : 'ok';
    this.write('state', state, (v) => {
      this.root.dataset.state = v;
      this.q('.hp-word').textContent = WORDS[state];
    });
  }

  /** Les planches : chacune vaut une tranche de vie ; vide, elle tombe à l'eau. */
  private drop(ratio: number, sec: boolean): void {
    const n = this.skin.planks!;
    const planks = this.q('.hp-planks').children;
    let left = 0;
    for (let i = 0; i < n; i++) {
      const part = Math.min(1, Math.max(0, ratio * n - i));
      const el = planks[i] as HTMLElement;
      if (part > 0) {
        left++;
        el.className = '';
        el.style.setProperty('--f', part.toFixed(2));
      } else if (!el.className) el.className = sec ? 'sunk' : 'falls';
    }
    this.root.classList.toggle('few', left > 0 && left <= 3);
    this.planksDirty = false;
  }

  dispose(): void {
    this.root.remove();
  }

  private write(key: keyof HealthBar['shown'], value: string, apply: (v: string) => void): void {
    if (this.shown[key] === value) return;
    this.shown[key] = value;
    apply(value);
  }
}

// --- Caïd ---------------------------------------------------------------------

const CLEAVER = svg('0 0 46 30',
  '<path d="M1 3h29v22q-6 4-12 0t-17 0z" fill="#c3cad0" stroke="#f4ecdc" stroke-width="1.6" stroke-linejoin="round"/>' +
  '<circle cx="7" cy="9" r="2.600" fill="#241d1a"/><path d="M3 22q8-3 14 0t11 0" stroke="#fff" stroke-width="1.6" fill="none"/>' +
  '<path d="M30 8h15v9H30z" fill="#7a3f22" stroke="#f4ecdc" stroke-width="1.4"/><circle cx="40" cy="12.500" r="1.600" fill="#dfe5e9"/>');

/** Barre du caïd, dans l'élément qui contient déjà son nom (`<span>`). */
export class BossBar {
  private fill: HTMLElement;
  private ghost: HTMLElement;
  private marks: HTMLElement;
  private num: HTMLElement;
  private ratio = 1;
  private shownGhost = 1;
  private hold = 0;
  private key = '';
  private shellEl: HTMLElement | null = null;
  private shellKey = '';

  constructor(private root: HTMLElement) {
    root.insertAdjacentHTML('beforeend',
      `<div class="bb-gauge"><span class="bb-cap">${CLEAVER}</span><span class="bb-track">` +
      '<i class="bb-ghost"></i><i class="bb-fill"></i><span class="bb-marks"></span><b class="bb-num"></b></span></div>');
    this.fill = root.querySelector('.bb-fill')!;
    this.ghost = root.querySelector('.bb-ghost')!;
    this.marks = root.querySelector('.bb-marks')!;
    this.num = root.querySelector('.bb-num')!;
  }

  /** `ratio` null : pas de caïd. `marks` : seuils de phase (fractions de PV). */
  update(ratio: number | null, marks: number[], dt: number, shell = 0, shellMax = 0): void {
    const hidden = ratio === null;
    if (this.root.hidden !== hidden) {
      this.root.hidden = hidden;
      if (hidden) this.key = '';
    }
    if (ratio === null) return;
    // Carapace (Mère Huître) : ses crans en segments sous la barre.
    const shellKey = shell > 0 ? `${shell}/${shellMax}` : '';
    if (shellKey !== this.shellKey) {
      this.shellKey = shellKey;
      if (!this.shellEl) {
        this.shellEl = document.createElement('div');
        this.shellEl.className = 'bb-shell';
        this.root.appendChild(this.shellEl);
      }
      this.shellEl.innerHTML = shell > 0 ? Array.from({ length: shellMax }, (_, i) => `<i${i < shell ? '' : ' class="gone"'}></i>`).join('') : '';
      this.shellEl.hidden = shell <= 0;
      this.shellEl.setAttribute('aria-label', `Carapace : ${shell} crans sur ${shellMax}`);
    }
    ratio = Math.min(1, Math.max(0, ratio));
    if (!this.key) this.ratio = this.shownGhost = ratio;
    if (ratio < this.ratio - 0.004) this.hold = GHOST_HOLD;
    this.ratio = ratio;
    if (this.hold > 0) this.hold -= dt;
    else if (this.shownGhost > ratio) this.shownGhost -= GHOST_SPEED * dt;
    this.shownGhost = Math.max(ratio, this.shownGhost);
    const passed = marks.filter((m) => ratio! < m).length;
    const pct = Math.ceil(ratio * 100);
    const key = `${shift(ratio)}|${shift(this.shownGhost)}|${marks.join()}|${passed}|${pct}`;
    if (key === this.key) return;
    const old = this.key.split('|');
    this.key = key;
    this.fill.style.transform = shift(ratio);
    this.ghost.style.transform = shift(this.shownGhost);
    if (old[2] !== marks.join()) {
      this.marks.innerHTML = marks.map((m) => `<i style="left:${m * 100}%"></i>`).join('');
    }
    if (old[2] !== marks.join() || old[3] !== String(passed)) {
      marks.forEach((m, i) => this.marks.children[i].classList.toggle('done', ratio! < m));
    }
    if (old[4] !== String(pct)) this.num.textContent = `${pct} %`;
  }
}
