import { CELL, Cell, type Level } from '../world/levelgen';
import { formatTime } from '../core/progression';
import { implantById, RARITY_COLORS } from '../data/implants';
import { HudFx } from './hudfx';
import { tr } from '../core/i18n';
import { voice } from '../core/voice';

/** Couleurs de locuteur (cinematic.ts) → profil de voix. */
const VOICE_BY_COLOR: Record<string, string> = { '#ffc27a': 'pell', '#7dffc4': 'intendance', '#b8a0ff': 'sand', '#9fb4d8': 'varn', '#7dffd0': 'conseil' };
/** Personnage qui dit une transmission (même règle que Hud.transmit) : pour préparer sa voix à l'avance. */
export const transmitVoice = (title: string, color: string) => VOICE_BY_COLOR[color.toLowerCase()] ?? title;
import { decimal } from '../core/fmt';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

/** Réglages lus par le HUD (sous-ensemble de Settings, tous optionnels). */
export interface HudSettings { reduceFlashes?: boolean; hudGlitch?: boolean }

const GREN_PIPS = 6;
const HURT_POOL = 6;

export class Hud {
  root = $('hud');
  private hpFill = $('hpfill');
  private hpGhost = $('hpghost');
  private hpText = $('hptext');
  private shieldFill = $('shieldfill');
  private shieldGhost = $('shieldghost');
  private shieldText = $('shieldtext');
  private shieldBar = this.shieldFill.parentElement!;
  private bottomLeft = $('bottomleft');
  private ammoCount = $('ammocount');
  private ammoMax = $('ammomax');
  private ammoBox = $('ammo');
  private ammoHint = $('ammohint');
  private reloadBar = $('reloadbar');
  private reloadFill = this.reloadBar.firstElementChild as HTMLElement;
  private akBox = $('akimbo');
  private akFill = [...this.akBox.querySelectorAll<HTMLElement>('.ak > div > i')];
  private akNum = [...this.akBox.querySelectorAll<HTMLElement>('.ak > b')];
  private weaponName = $('weaponname');
  private otherWeapon = $('otherweapon');
  private grenadeEl = $('grenades');
  private grenPips: HTMLElement[] = [];
  private abilityRing = $('abilityring') as unknown as SVGCircleElement;
  private abilityName = $('abilityname');
  private abilityCd = $('abilitycd');
  private ability = $('ability');
  private tAbility = $('t-ability');
  private zoneLabel = $('zonelabel');
  private objective = $('objective');
  private coreCount = $('corecount');
  private time = $('hudtime');
  private vignette = $('vignette');
  private lowVig = $('lowvig');
  private hurtRing = $('hurtring');
  private hurtEls: HTMLElement[] = [];
  private hurtAng: number[] = [];
  private hurtEnd: number[] = [];
  private hitmarker = $('hitmarker');
  private hitRing = this.hitmarker.firstElementChild as HTMLElement;
  private crosshair = $('crosshair');
  private bossbar = $('bossbar');
  private bossname = $('bossname');
  private bossfill = $('bossfill');
  private notifyEl = $('notify');
  private bannerEl = $('banner');
  private implantBar = $('implantbar');
  private minimap = $('minimap') as HTMLCanvasElement;
  private mm = this.minimap.getContext('2d')!;
  bigmap = $('bigmap') as HTMLCanvasElement;
  bigmapWrap = $('bigmapwrap');
  private bm = this.bigmap.getContext('2d')!;
  private ghostHp = 1;
  private ghostHold = 0;
  private ghostSh = 1;
  private shHold = 0;
  private lastShield = 0;
  private lastHpR = 1;
  private hurtA = 0;
  private lastVig = -1;
  private bannerT = 0;
  private rlMax = 0;
  private lastText: Record<string, string> = {};
  private lastNum: Record<string, number> = {};
  private lowState = 0;
  private abilityWasReady = true;
  /** Réglages du joueur (branchés par le jeu) : coupe les effets de glitch / limite les flashs. */
  settings: HudSettings = {};
  fx: HudFx;

  constructor() {
    for (let k = 0; k < GREN_PIPS; k++) {
      const p = document.createElement('i');
      p.className = 'gp';
      this.grenadeEl.appendChild(p);
      this.grenPips.push(p);
    }
    for (let k = 0; k < HURT_POOL; k++) {
      const h = document.createElement('div');
      h.className = 'hd';
      h.appendChild(document.createElement('i'));
      this.hurtRing.appendChild(h);
      this.hurtEls.push(h);
      this.hurtAng.push(0);
      this.hurtEnd.push(0);
    }
    const sizeRing = () => this.hurtRing.style.setProperty('--hr', `${Math.round(Math.max(90, Math.min(190, Math.min(innerWidth, innerHeight) * 0.24)))}px`);
    sizeRing();
    addEventListener('resize', sizeRing);
    this.fx = new HudFx(this.root, () => this.settings);
    this.translateStatic();
  }

  /** Textes fixes de index.html (écrits en français dans la page) : traduits au démarrage. */
  private translateStatic() {
    const put = (sel: string, text: string, keepTail = '') => {
      const el = document.querySelector<HTMLElement>(sel);
      if (!el) return;
      const n = [...el.childNodes].find(c => c.nodeType === 3 && (c.textContent ?? '').trim() !== '');
      if (n) n.textContent = text + keepTail;
      else if (!el.children.length) el.textContent = text;
    };
    put('#bottomleft .shield .lbl', tr('BCL'));
    put('#bottomleft .hp .lbl', tr('PV'));
    put('#akimbo .ak.l em', tr('G'));
    put('#akimbo .ak.r em', tr('D'));
    put('#b-map', tr('▦ Carte'), ' ');
    put('#bigmaphead b', tr('CARTE'));
    const legend = [tr('Vous'), tr('Ascenseur'), tr('Boutique'), tr('Défi'), tr('Autel'), tr('Terminal'), tr('Téléporteur'), tr('Tyrolienne'), tr('Ennemi')];
    document.querySelectorAll<HTMLElement>('#maplegend > span').forEach((sp, k) => {
      const n = [...sp.childNodes].find(c => c.nodeType === 3);
      if (n && legend[k]) n.textContent = legend[k];
    });
    put('#t-fire', tr('TIR'));
    put('#t-ability', tr('CAP'));
    put('#t-map', tr('▦ Carte'));
    put('#t-use', tr('UTILISER'));
    put('#t-grenade', tr('GRN'));
    $('minimap').title = tr('Agrandir la carte');
    $('t-light')?.setAttribute('aria-label', tr('Lampe'));
    $('mute')?.setAttribute('title', tr('Son (M)'));
  }

  show(v: boolean) {
    this.root.classList.toggle('hidden', !v);
    if (v) {
      // animation d'apparition de la visière (coins, barres)
      this.root.classList.remove('boot');
      void this.root.offsetWidth;
      this.root.classList.add('boot');
      this.ghostHp = this.ghostSh = 1;
    }
  }

  private text(el: HTMLElement, key: string, v: string) {
    if (this.lastText[key] !== v) {
      this.lastText[key] = v;
      el.textContent = v;
    }
  }

  /** Écrit un style seulement si la valeur (arrondie) a changé : pas de réécriture de style inutile par image. */
  private scale(el: HTMLElement, key: string, r: number) {
    const q = Math.round(Math.max(0, Math.min(1, r)) * 1000) / 1000;
    if (this.lastNum[key] !== q) {
      this.lastNum[key] = q;
      el.style.transform = `scaleX(${q})`;
    }
  }

  private flag(el: HTMLElement, key: string, cls: string, on: boolean) {
    const k = `${key}:${cls}`;
    const v = on ? 1 : 0;
    if (this.lastNum[k] !== v) {
      this.lastNum[k] = v;
      el.classList.toggle(cls, on);
    }
  }

  setStatic(zone: string, weapon: string, ability: string, abilityKey: string) {
    this.text(this.zoneLabel, 'zone', zone);
    this.text(this.weaponName, 'weapon', weapon);
    this.text(this.abilityName, 'ability', ability);
    $('abilitykey').textContent = abilityKey;
  }

  setGrenades(n: number, max = 3) {
    const m = Math.min(GREN_PIPS, max);
    const key = `${n}/${m}`;
    if (this.lastText.gren === key) return;
    this.lastText.gren = key;
    this.grenadeEl.title = tr('Grenades : {n}/{max}', { n, max });
    for (let k = 0; k < GREN_PIPS; k++) {
      const p = this.grenPips[k];
      p.style.display = k < m ? '' : 'none';
      p.classList.toggle('on', k < n);
    }
  }

  setObjective(t: string) {
    this.text(this.objective, 'obj', t);
  }

  setImplants(implants: Record<string, number>) {
    this.implantBar.innerHTML = '';
    for (const [id, n] of Object.entries(implants)) {
      const d = implantById(id);
      if (!d || n <= 0) continue;
      const el = document.createElement('span');
      el.className = 'imp';
      el.style.borderColor = RARITY_COLORS[d.rarity];
      el.title = tr('{nom} ×{n} — {desc}', { nom: d.name, n, desc: d.desc });
      el.textContent = d.name + (n > 1 ? ` ×${n}` : '');
      this.implantBar.appendChild(el);
    }
  }

  /** Niveau de contamination 0..1 (glitchs de l'interface) ; null = valeur de la partie. */
  setContamination(v: number) {
    this.fx.setLevel(v);
  }

  update(dt: number, s: {
    hp: number; maxHp: number; shield: number; shieldMax: number;
    ammo: number; mag: number; reloading: number; ammoLabel?: string;
    weapon: string; reserve: number | null; other: string | null; grenades: number; grenadeMax: number;
    abilityReady: number; abilityActive: boolean;
    cores: number; time: number; lowHp: boolean;
    /** Arme akimbo (Commando) : `mag` = total des deux chargeurs, deux jauges gauche / droite. */
    akimbo?: boolean;
    /** Secondes avant que la capacité soit prête. */
    abilityLeft?: number;
  }) {
    const reduce = !!this.settings.reduceFlashes;
    // --- PV : barre + traînée de perte récente (maintenue 0,45 s puis résorbée)
    const hpR = Math.max(0, Math.min(1, s.hp / s.maxHp));
    if (hpR < this.lastHpR - 0.0005) this.ghostHold = 0.45;
    this.lastHpR = hpR;
    if (this.ghostHold > 0) this.ghostHold -= dt;
    else this.ghostHp = Math.max(hpR, this.ghostHp - dt * 0.35);
    if (hpR > this.ghostHp) this.ghostHp = hpR;
    this.scale(this.hpFill, 'hp', hpR);
    this.scale(this.hpGhost, 'hpg', this.ghostHp);
    this.text(this.hpText, 'hp', `${Math.ceil(s.hp)} / ${s.maxHp}`);
    // --- bouclier
    const hasShield = s.shieldMax > 0;
    this.flag(this.shieldBar, 'sh', 'off', !hasShield);
    if (hasShield) {
      const shR = Math.max(0, Math.min(1, s.shield / s.shieldMax));
      if (shR < this.lastNum.shR - 0.0005) this.shHold = 0.4;
      this.lastNum.shR = shR;
      if (this.shHold > 0) this.shHold -= dt;
      else this.ghostSh = Math.max(shR, this.ghostSh - dt * 0.5);
      if (shR > this.ghostSh) this.ghostSh = shR;
      this.scale(this.shieldFill, 'shf', shR);
      this.scale(this.shieldGhost, 'shg', this.ghostSh);
      this.text(this.shieldText, 'sh', `${Math.ceil(s.shield)}`);
      if (this.lastShield > 0 && s.shield <= 0 && !reduce) this.shieldBar.animate([{ background: 'rgba(255,255,255,0.7)' }, { background: 'rgba(0,0,0,0.55)' }], { duration: 380 });
      this.flag(this.shieldBar, 'shz', 'zero', s.shield <= 0);
      this.lastShield = s.shield;
    }
    // PV bas : barre et visière clignotent (CSS), plus vite en dessous de 15 %
    const lowState = hpR <= 0 ? 0 : hpR < 0.15 ? 2 : s.lowHp ? 1 : 0;
    if (lowState !== this.lowState) {
      this.lowState = lowState;
      this.bottomLeft.classList.toggle('lowhp', lowState > 0);
      this.bottomLeft.classList.toggle('crit', lowState > 1);
      this.lowVig.classList.toggle('on', lowState > 0);
      this.lowVig.classList.toggle('crit', lowState > 1);
    }
    // --- munitions
    const melee = s.ammoLabel !== undefined;
    const rel = s.reloading > 0;
    if (rel && s.reloading > this.rlMax) this.rlMax = s.reloading;
    if (!rel) this.rlMax = 0;
    this.text(this.ammoCount, 'ammo', s.ammoLabel ?? (rel ? '…' : String(s.ammo)));
    this.text(this.ammoMax, 'mag', melee ? '' : s.reserve === null ? `/${s.mag}` : `/${s.reserve}`);
    this.text(this.weaponName, 'weapon', s.weapon);
    this.text(this.otherWeapon, 'other', s.other ? `⇄ ${s.other}` : '');
    this.setGrenades(s.grenades, s.grenadeMax);
    const low = !melee && s.ammo <= Math.ceil(s.mag * 0.25);
    const empty = !melee && s.ammo <= 0;
    this.flag(this.ammoCount, 'am', 'low', low);
    this.flag(this.ammoCount, 'am', 'empty', empty);
    this.flag(this.ammoBox, 'am', 'reloading', rel);
    const noReserve = s.reserve !== null && s.reserve <= 0;
    this.text(this.ammoHint, 'hint', rel ? tr('RECHARGEMENT') : melee ? '' : low && noReserve ? (empty ? tr('PLUS DE MUNITIONS') : tr('RÉSERVE VIDE')) : low ? (empty ? tr('RECHARGER !') : tr('CHARGEUR BAS')) : '');
    if (rel) this.scale(this.reloadFill, 'rl', 1 - s.reloading / Math.max(0.05, this.rlMax));
    else this.scale(this.reloadFill, 'rl', 0);
    // akimbo : deux jauges, `ammo` / `mag` sont les totaux des deux armes
    const ak = !!s.akimbo && !melee;
    this.flag(this.akBox, 'ak', 'hidden', !ak);
    if (ak) {
      const half = Math.max(1, s.mag / 2);
      const l = Math.floor(s.ammo / 2);
      const r = s.ammo - l;
      this.scale(this.akFill[0], 'akl', l / half);
      this.scale(this.akFill[1], 'akr', r / half);
      this.text(this.akNum[0], 'akln', String(l));
      this.text(this.akNum[1], 'akrn', String(r));
    }
    // --- capacité : anneau de recharge, secondes restantes, éclat quand elle redevient prête
    const C = 2 * Math.PI * 17;
    if (this.lastNum.C !== C) {
      this.lastNum.C = C;
      this.abilityRing.style.strokeDasharray = `${C}`;
    }
    const ar = Math.round(Math.max(0, Math.min(1, s.abilityReady)) * 200) / 200;
    if (this.lastNum.ab !== ar) {
      this.lastNum.ab = ar;
      this.abilityRing.style.strokeDashoffset = `${C * (1 - ar)}`;
      this.tAbility.style.setProperty('--cd', String(ar));
    }
    const ready = s.abilityReady >= 1;
    this.flag(this.ability, 'ab', 'ready', ready);
    this.flag(this.ability, 'ab', 'active', s.abilityActive);
    this.flag(this.tAbility, 'tab', 'ready', ready);
    this.text(this.abilityCd, 'abcd', !ready && s.abilityLeft !== undefined && s.abilityLeft > 0 ? (s.abilityLeft >= 10 ? String(Math.ceil(s.abilityLeft)) : decimal(s.abilityLeft.toFixed(1))) : '');
    if (ready && !this.abilityWasReady && !reduce) this.ability.animate([{ transform: 'scale(1.25)', filter: 'brightness(2)' }, { transform: 'scale(1)', filter: 'none' }], { duration: 420, easing: 'ease-out' });
    this.abilityWasReady = ready;
    this.text(this.coreCount, 'cores', String(s.cores));
    this.text(this.time, 'time', formatTime(s.time));
    // --- vignette de dégâts (le clignotement PV bas est en CSS : #lowvig)
    this.hurtA = Math.max(0, this.hurtA - dt * 1.8);
    const vq = Math.round(Math.min(1, this.hurtA) * (reduce ? 0.5 : 1) * 50) / 50;
    if (vq !== this.lastVig) {
      this.lastVig = vq;
      this.vignette.style.opacity = String(vq);
    }
    if (this.bannerT > 0) {
      this.bannerT -= dt;
      if (this.bannerT <= 0) this.bannerEl.classList.remove('show');
    }
    this.fx.update(dt);
  }

  /** Dégâts reçus : vignette + arc directionnel autour du réticule (angle relatif, 0 = devant, > 0 = à droite). */
  hurt(amount: number, angle: number | null) {
    this.hurtA = Math.min(1, this.hurtA + 0.25 + amount * 0.02);
    if (angle === null) return;
    const now = performance.now();
    // un arc déjà actif dans la même direction est relancé plutôt que dupliqué
    let k = -1;
    for (let i = 0; i < HURT_POOL; i++) {
      if (this.hurtEnd[i] > now) {
        const d = Math.abs(Math.atan2(Math.sin(angle - this.hurtAng[i]), Math.cos(angle - this.hurtAng[i])));
        if (d < 0.35) { k = i; break; }
      }
    }
    if (k < 0) {
      k = 0;
      let best = Infinity;
      for (let i = 0; i < HURT_POOL; i++) {
        if (this.hurtEnd[i] < best) { best = this.hurtEnd[i]; k = i; }
      }
    }
    const el = this.hurtEls[k];
    const big = Math.min(1, amount / 25);
    el.style.transform = `rotate(${angle}rad) translateY(calc(var(--hr) * -1))`;
    (el.firstElementChild as HTMLElement).style.setProperty('--w', `${Math.round(70 + big * 70)}px`);
    const dur = 700 + big * 700;
    this.hurtAng[k] = angle;
    this.hurtEnd[k] = now + dur;
    el.animate([{ opacity: 1 }, { opacity: 0.85, offset: 0.35 }, { opacity: 0 }], { duration: dur, easing: 'ease-out' });
  }

  hit(kind: 'hit' | 'crit' | 'kill') {
    const reduce = !!this.settings.reduceFlashes;
    this.hitmarker.className = kind;
    const d = kind === 'kill' ? 320 : kind === 'crit' ? 220 : 140;
    this.hitmarker.getAnimations().forEach(a => a.cancel());
    this.hitmarker.animate(
      kind === 'kill' && !reduce
        ? [{ opacity: 1, transform: 'scale(1.5) rotate(0deg)' }, { opacity: 1, transform: 'scale(1.1) rotate(8deg)', offset: 0.4 }, { opacity: 0, transform: 'scale(0.9) rotate(15deg)' }]
        : [{ opacity: 1, transform: `scale(${reduce ? 1 : 0.7})` }, { opacity: 0, transform: `scale(${reduce ? 1 : 1.15})` }],
      { duration: d, easing: 'ease-out' },
    );
    if (kind !== 'hit' && !reduce) {
      this.hitRing.getAnimations().forEach(a => a.cancel());
      this.hitRing.animate([{ opacity: 0.9, transform: 'scale(0.4)' }, { opacity: 0, transform: `scale(${kind === 'kill' ? 2.4 : 1.7})` }], { duration: d + 80, easing: 'ease-out' });
    }
  }

  spread(v: number) {
    const q = Math.round(6 + v);
    if (this.lastNum.spread !== q) {
      this.lastNum.spread = q;
      this.crosshair.style.setProperty('--spread', `${q}px`);
    }
  }

  boss(name: string | null, ratio = 1) {
    this.bossbar.classList.toggle('hidden', name === null);
    if (name !== null) {
      this.text(this.bossname, 'boss', name);
      const q = Math.round(Math.max(0, ratio) * 1000) / 1000;
      if (this.lastNum.boss !== q) {
        this.lastNum.boss = q;
        this.bossfill.style.transform = `scaleX(${q})`;
      }
    }
  }

  notify(html: string, color = '#4fd1ff', dur = 3.5) {
    const el = document.createElement('div');
    el.className = 'note';
    el.style.borderColor = color;
    el.innerHTML = html;
    this.notifyEl.appendChild(el);
    setTimeout(() => el.classList.add('out'), dur * 1000);
    setTimeout(() => el.remove(), dur * 1000 + 600);
  }

  /** Transmission de lore : encart discret sous l'objectif, ne masque pas le combat. */
  transmit(title: string, text: string, color: string, dur = 7) {
    const el = document.getElementById('transmission');
    if (!el) return;
    const t = document.createElement('div');
    t.className = 'tx';
    t.style.setProperty('--c', color);
    t.innerHTML = `<b>${title}</b><span>${text}</span>`;
    el.appendChild(t);
    // voix : le personnage se reconnaît à sa couleur (le titre est traduit), sinon à son nom
    voice.say(transmitVoice(title, color), text, 'radio');
    while (el.children.length > 2) el.firstElementChild?.remove();
    setTimeout(() => t.classList.add('out'), dur * 1000);
    setTimeout(() => t.remove(), dur * 1000 + 600);
  }

  banner(title: string, sub: string, dur = 3) {
    this.bannerEl.innerHTML = `<h2>${title}</h2><p>${sub}</p>`;
    this.bannerEl.classList.remove('show');
    void this.bannerEl.offsetWidth;
    this.bannerEl.classList.add('show');
    this.bannerT = dur;
  }

  drawMap(level: Level, seen: Uint8Array, px: number, pz: number, yaw: number, exitSeen: boolean, enemies: { x: number; z: number; boss: boolean }[], neon: string, big: boolean, marks: { x: number; z: number; color: string }[] = []) {
    const cv = big ? this.bigmap : this.minimap;
    const g = big ? this.bm : this.mm;
    const W = cv.width;
    g.clearRect(0, 0, W, W);
    // grande carte : cadrée sur la partie explorée (plus lisible qu'un étage entier vide)
    let bi0 = 0, bj0 = 0, bi1 = level.w, bj1 = level.h;
    if (big) {
      bi0 = level.w; bj0 = level.h; bi1 = 0; bj1 = 0;
      for (let j = 0; j < level.h; j++)
        for (let i = 0; i < level.w; i++)
          if (seen[j * level.w + i]) {
            bi0 = Math.min(bi0, i); bi1 = Math.max(bi1, i + 1);
            bj0 = Math.min(bj0, j); bj1 = Math.max(bj1, j + 1);
          }
      const pi = px / CELL, pj = pz / CELL;
      bi0 = Math.max(0, Math.min(bi0, pi - 6) - 2); bi1 = Math.min(level.w, Math.max(bi1, pi + 6) + 2);
      bj0 = Math.max(0, Math.min(bj0, pj - 6) - 2); bj1 = Math.min(level.h, Math.max(bj1, pj + 6) + 2);
      // carré minimal pour ne pas trop zoomer en début d'étage
      const span = Math.max(bi1 - bi0, bj1 - bj0, 24);
      const ci = (bi0 + bi1) / 2, cj = (bj0 + bj1) / 2;
      bi0 = ci - span / 2; bi1 = ci + span / 2; bj0 = cj - span / 2; bj1 = cj + span / 2;
    }
    const scale = big ? W / (bi1 - bi0) : 6;
    const ox = big ? -bi0 * scale : W / 2 - (px / CELL) * scale;
    const oz = big ? -bj0 * scale : W / 2 - (pz / CELL) * scale;
    g.fillStyle = big ? 'rgba(5,8,14,0.96)' : 'rgba(5,8,14,0.6)';
    g.fillRect(0, 0, W, W);
    const i0 = big ? Math.max(0, Math.floor(bi0)) : Math.max(0, Math.floor(px / CELL - W / scale / 2) - 1);
    const i1 = big ? Math.min(level.w, Math.ceil(bi1)) : Math.min(level.w, Math.ceil(px / CELL + W / scale / 2) + 1);
    const j0 = big ? Math.max(0, Math.floor(bj0)) : Math.max(0, Math.floor(pz / CELL - W / scale / 2) - 1);
    const j1 = big ? Math.min(level.h, Math.ceil(bj1)) : Math.min(level.h, Math.ceil(pz / CELL + W / scale / 2) + 1);
    for (let j = j0; j < j1; j++)
      for (let i = i0; i < i1; i++) {
        const k = j * level.w + i;
        if (!seen[k]) continue;
        const c = level.cells[k];
        if (c === Cell.Wall) continue;
        g.fillStyle = c === Cell.Floor ? (level.roomOf[k] >= 0 ? '#2a3a52' : '#1e2a3c') : c === Cell.Door ? '#ff3355' : c === Cell.Void ? '#120a1e' : '#4a5a70';
        g.fillRect(ox + i * scale, oz + j * scale, scale + 0.5, scale + 0.5);
      }
    // tyroliennes : liaison en pointillés entre les deux pads
    g.save();
    g.strokeStyle = '#ffb400';
    g.lineWidth = big ? 2 : 1;
    g.setLineDash([4, 4]);
    for (const z of level.ziplines ?? []) {
      const sa = seen[Math.floor(z.a.z / CELL) * level.w + Math.floor(z.a.x / CELL)];
      const sb = seen[Math.floor(z.b.z / CELL) * level.w + Math.floor(z.b.x / CELL)];
      if (!sa && !sb) continue;
      g.beginPath();
      g.moveTo(ox + (z.a.x / CELL) * scale, oz + (z.a.z / CELL) * scale);
      g.lineTo(ox + (z.b.x / CELL) * scale, oz + (z.b.z / CELL) * scale);
      g.stroke();
    }
    g.restore();
    if (exitSeen) {
      g.fillStyle = '#3dff8b';
      g.beginPath();
      g.arc(ox + (level.exit.x / CELL) * scale, oz + (level.exit.z / CELL) * scale, Math.max(3, scale * 0.6), 0, Math.PI * 2);
      g.fill();
    }
    for (const m of marks) {
      const k = Math.floor(m.z / CELL) * level.w + Math.floor(m.x / CELL);
      if (!seen[k]) continue;
      g.fillStyle = m.color;
      g.save();
      g.translate(ox + (m.x / CELL) * scale, oz + (m.z / CELL) * scale);
      g.rotate(Math.PI / 4);
      const ms = big ? 5 : 3;
      g.fillRect(-ms, -ms, ms * 2, ms * 2);
      g.restore();
    }
    for (const e of enemies) {
      g.fillStyle = e.boss ? '#ff2e88' : '#ff4d4d';
      g.fillRect(ox + (e.x / CELL) * scale - 2, oz + (e.z / CELL) * scale - 2, e.boss ? 6 : 3, e.boss ? 6 : 3);
    }
    // joueur
    const ppx = ox + (px / CELL) * scale;
    const ppz = oz + (pz / CELL) * scale;
    g.save();
    g.translate(ppx, ppz);
    g.rotate(-yaw);
    if (big) g.scale(1.8, 1.8);
    g.fillStyle = neon;
    g.beginPath();
    g.moveTo(0, -6);
    g.lineTo(4, 4);
    g.lineTo(0, 2);
    g.lineTo(-4, 4);
    g.closePath();
    g.fill();
    if (big) {
      g.strokeStyle = '#ffffff';
      g.lineWidth = 0.8;
      g.stroke();
    }
    g.restore();
  }
}
