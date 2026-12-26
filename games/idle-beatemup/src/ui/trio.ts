// COMBAT À TROIS (disposition B) : un héros à la fois. Trois barres de vie avec portraits ;
// toucher une barre montre les capacités de ce héros, chaque barre dit combien sont prêtes et
// lesquelles. N'existe que lorsque Noé est dans l'équipe : à un ou deux héros, rien ne change.

import { HealthBar, type BarHero } from './healthbar';
import './trio.css';

export type TrioId = 'gaspard' | 'iris' | 'noe';

export interface TrioCap {
  id: string;
  name: string;
  /** Contenu d'un `<svg>` complet. */
  icon: string;
  /** Touche du clavier. */
  key: string;
  locked: boolean;
  lockLabel: string;
  /** Recharge restante et totale (s). */
  cd: number;
  cdMax: number;
  /** Part de la durée d'effet restante (0 à 1). */
  on: number;
  ult: boolean;
}

export interface TrioHero {
  id: TrioId;
  bar: BarHero;
  skin: string;
  hp: number;
  maxHp: number;
  appuis?: { n: number; max: number };
  caps: TrioCap[];
}

export interface TrioHooks {
  heroes(): TrioHero[];
  use(hero: TrioId, cap: string): void;
  auto(): boolean;
  toggleAuto(): void;
  blip(): void;
}

const IDS: TrioId[] = ['gaspard', 'iris', 'noe'];

interface Card {
  el: HTMLButtonElement;
  bar: HealthBar;
  skin: string;
  appuis: HTMLElement;
  icons: HTMLElement;
  ready: HTMLElement;
  row: HTMLElement;
  caps: Map<string, { el: HTMLButtonElement; time: HTMLElement; shown: string }>;
  shown: string;
}

const AUTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M20 12a8 8 0 1 1-3-6M17 2v5h-5"/></svg>';

export class Trio {
  readonly root = document.createElement('div');
  private cards = new Map<TrioId, Card>();
  private autoBtn = document.createElement('button');
  private capsBox = document.createElement('div');
  private choisi: TrioId = 'gaspard';
  private heroes: TrioHero[] = [];

  constructor(private host: HTMLElement, private hooks: TrioHooks) {
    this.root.className = 'trio';
    this.root.id = 'trio';
    this.root.hidden = true;
    this.root.setAttribute('role', 'group');
    this.root.setAttribute('aria-label', 'La brigade : barres de vie et capacités');
    const top = document.createElement('div');
    top.className = 'tr-top';
    this.capsBox.className = 'tr-caps';
    for (const id of IDS) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `tr-hero tr-${id}`;
      el.dataset.hero = id;
      el.innerHTML = '<span class="tr-bar"></span><span class="tr-icons"></span><span class="tr-ready"></span><span class="tr-appuis"></span>';
      el.addEventListener('click', () => {
        if (this.choisi !== id) this.hooks.blip();
        this.choisir(id);
      });
      // Manette et clavier : passer sur une barre montre ses capacités.
      el.addEventListener('focus', () => this.choisir(id));
      top.appendChild(el);
      const bar = new HealthBar(el.querySelector<HTMLElement>('.tr-bar')!);
      const row = document.createElement('div');
      row.className = `tr-row tr-${id}`;
      row.hidden = true;
      this.capsBox.appendChild(row);
      this.cards.set(id, {
        el, bar, skin: '', row, caps: new Map(), shown: '',
        appuis: el.querySelector<HTMLElement>('.tr-appuis')!,
        icons: el.querySelector<HTMLElement>('.tr-icons')!,
        ready: el.querySelector<HTMLElement>('.tr-ready')!,
      });
    }
    this.autoBtn.type = 'button';
    this.autoBtn.className = 'tr-auto';
    this.autoBtn.innerHTML = `${AUTO}<span>Auto</span><kbd>K</kbd>`;
    this.autoBtn.title = 'Lancer les capacités des trois héros automatiquement (touche K)';
    this.autoBtn.addEventListener('click', () => this.hooks.toggleAuto());
    top.appendChild(this.autoBtn);
    this.root.append(top, this.capsBox);
    this.host.appendChild(this.root);
  }

  get actif(): boolean {
    return !this.root.hidden;
  }

  /** Montre ou retire tout l'écran à trois ; `caps` : les capacités ont été présentées. */
  activer(on: boolean, caps: boolean): void {
    if (this.root.hidden === on) {
      this.root.hidden = !on;
      this.host.classList.toggle('a-trois', on);
      document.body.classList.toggle('a-trois', on);
    }
    this.root.classList.toggle('sans-capacites', !caps);
  }

  choisir(id: TrioId): void {
    if (this.choisi === id) return;
    this.choisi = id;
    this.peindre();
  }

  /** Touche « héros suivant ». */
  suivant(): void {
    const ids = this.presents();
    this.choisir(ids[(ids.indexOf(this.choisi) + 1) % ids.length]);
    this.hooks.blip();
  }

  /** Va au héros dont l'ultime est prêt (le suivant de la liste s'il y en a plusieurs). */
  allerUltime(): void {
    for (let i = 1; i <= IDS.length; i++) {
      const id = IDS[(IDS.indexOf(this.choisi) + i) % IDS.length];
      if (this.heroes.find((h) => h.id === id)?.caps.some((c) => c.ult && pret(c))) {
        this.choisir(id);
        this.hooks.blip();
        return;
      }
    }
  }

  /** Manette, sur le héros montré : LT, X, RT (0 à 2), R3 son ultime (3), stick droit la 4e (4). */
  manette(i: number): void {
    const h = this.heroes.find((x) => x.id === this.choisi);
    const c = i === 3 ? h?.caps.find((x) => x.ult) : h?.caps.filter((x) => !x.ult)[i === 4 ? 3 : i];
    if (h && c) this.hooks.use(h.id, c.id);
  }

  update(dt: number): void {
    if (!this.actif) return;
    this.heroes = this.hooks.heroes();
    // Un héros absent (Gaspard et Noé sans Iris) n'a ni barre ni capacités.
    const ici = this.presents();
    for (const [id, c] of this.cards) {
      const absent = !ici.includes(id);
      if (c.el.hidden === absent) continue;
      c.el.hidden = absent;
      c.shown = '';
      if (absent) c.row.hidden = true;
    }
    if (!ici.includes(this.choisi)) this.choisi = ici[0] ?? 'gaspard';
    for (const h of this.heroes) {
      const c = this.cards.get(h.id)!;
      if (c.skin !== h.skin) {
        if (!c.skin) c.bar.setHero(h.bar);
        c.bar.setSkin((c.skin = h.skin));
      }
      c.bar.update(h.hp, h.maxHp, dt);
    }
    this.peindre();
  }

  private presents(): TrioId[] {
    return this.heroes.length ? this.heroes.map((h) => h.id) : [...IDS];
  }

  private bouton(h: TrioHero, cap: TrioCap): { el: HTMLButtonElement; time: HTMLElement; shown: string } {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = `tr-cap${cap.ult ? ' tr-ult' : ''}`;
    el.dataset.cap = cap.id;
    el.innerHTML = `<span class="tr-face">${cap.icon}<span class="tr-name">${cap.name}</span></span><kbd>${cap.key}</kbd><span class="tr-time"></span>`;
    el.addEventListener('click', () => this.hooks.use(h.id, cap.id));
    return { el, time: el.querySelector<HTMLElement>('.tr-time')!, shown: '' };
  }

  /** Ne touche au DOM que ce qui a changé. */
  private peindre(): void {
    for (const h of this.heroes) {
      const c = this.cards.get(h.id)!;
      const on = h.id === this.choisi;
      const prets = h.caps.filter(pret);
      const sig = `${on}|${prets.map((p) => p.id).join()}|${h.appuis ? `${h.appuis.n}/${h.appuis.max}` : ''}|${h.hp <= 0}`;
      if (sig !== c.shown) {
        c.shown = sig;
        c.el.setAttribute('aria-pressed', String(on));
        c.row.hidden = !on;
        c.icons.innerHTML = prets.map((p) => `<i${p.ult ? ' class="tr-ult"' : ''} title="${p.name}">${p.icon}</i>`).join('');
        c.ready.textContent = h.hp <= 0 ? 'à terre' : `${prets.length} prête${prets.length > 1 ? 's' : ''}`;
        c.el.classList.toggle('ult-pret', prets.some((p) => p.ult));
        c.appuis.innerHTML = h.appuis ? Array.from({ length: h.appuis.max }, (_, i) => `<i${i < h.appuis!.n ? ' class="on"' : ''}></i>`).join('') : '';
        c.el.setAttribute(
          'aria-label',
          `${h.bar.name} : ${prets.length ? `prêtes : ${prets.map((p) => p.name).join(', ')}` : 'aucune capacité prête'}${h.appuis ? `, ${h.appuis.n} appuis sur ${h.appuis.max}` : ''}`,
        );
      }
      for (const cap of h.caps) {
        let b = c.caps.get(cap.id);
        if (!b) {
          b = this.bouton(h, cap);
          c.caps.set(cap.id, b);
          c.row.appendChild(b.el);
          c.row.style.setProperty('--n', String(h.caps.length));
        }
        const cd = cap.locked ? 0 : Math.max(0, cap.cd);
        const label = cap.locked ? cap.lockLabel : cd > 0 ? String(Math.ceil(cd)) : '';
        const pct = cap.cdMax ? Math.round((cd / cap.cdMax) * 100) : 0;
        const active = Math.round(cap.on * 100);
        const state = `${cap.locked}|${label}|${pct}|${active}`;
        if (state === b.shown) continue;
        b.shown = state;
        b.el.style.setProperty('--cd', `${pct}%`);
        b.el.style.setProperty('--on', `${active}%`);
        b.el.classList.toggle('locked', cap.locked);
        b.el.classList.toggle('ready', pret(cap));
        b.el.classList.toggle('attente', cd > 0);
        b.el.setAttribute('aria-disabled', String(!pret(cap)));
        b.el.setAttribute('aria-label', cap.locked ? `${cap.name} : verrouillée (${label})` : cd > 0 ? `${cap.name} : recharge ${label} s` : cap.name);
        b.time.textContent = label;
      }
    }
    const auto = String(this.hooks.auto());
    if (this.autoBtn.getAttribute('aria-pressed') !== auto) this.autoBtn.setAttribute('aria-pressed', auto);
  }
}

const pret = (c: TrioCap): boolean => !c.locked && c.cd <= 0;
