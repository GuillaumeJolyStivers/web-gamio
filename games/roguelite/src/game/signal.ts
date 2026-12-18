import * as THREE from 'three';
import { audio } from '../core/audio';
import { hasResearch } from '../data/labo';
import { CELL, Cell } from '../world/levelgen';
import type { Game } from './game';
import { tr } from '../core/i18n';

// Puits (v3.0) : le signal. Soixante-quatre impulsions (une toutes les 0,625 s : « soixante-quatre
// impulsions toutes les quarante secondes »), puis une onde part du vide central et parcourt
// l'étage. À son passage : boucliers et camouflages coupés pour tout le monde (joueur compris),
// ennemis brièvement renforcés, membranes des niches dissoutes. Puis un silence, et ça recommence.
// Laboratoire, branche Contre-signal : Métronome (compte affiché), Écran de phase (le bouclier
// tient), Grenade de contre-signal (étourdit les Lus et les soustrait à l'onde).

export const BEAT = 0.625;
export const SALVE = 64;
const WAVE_T = 3.2; // durée de la traversée de l'onde
const SILENCE = 3;
const CYCLE = SALVE * BEAT + WAVE_T + SILENCE;
/** Durée des effets de l'onde sur un ennemi (s). */
export const SIGNAL_FX = 4.5;
const VIOLET = new THREE.Color('#b8a0ff');
/** Portée de l'onde dirigée du Chantre (m). */
const EXTRA_R = 42;

export class PuitsSignal {
  active = false;
  /** Temps dans le cycle (s). */
  t = 0;
  /** Enveloppe de l'impulsion courante (0–1). */
  beat = 0;
  /** Intensité de l'onde en cours (0–1). */
  wave = 0;
  /** Cadence (finale : Sand accélère les ondes en phase 2). */
  speed = 1;
  /** Impulsions comptées dans la salve en cours (0–64). */
  count = 0;
  private lastK = -1;
  private radius = -1;
  private maxR = 0;
  private hit = { player: false };
  /** Onde dirigée (le Chantre) : part d'un point, plus courte, en plus du cycle. */
  private extra: { x: number; z: number; r: number; hit: { player: boolean } } | null = null;
  private el: HTMLDivElement | null = null;
  private seen = false;
  /** Origine de l'onde : le vide central, ou le centre de l'arène aux étages d'hôte. */
  private ox = 0;
  private oz = 0;

  constructor(private g: Game) {}

  /** Nouvel étage : actif seulement au Puits. La première onde laisse ~25 s. */
  reset() {
    const lvl = this.g.level;
    this.active = !!lvl && !this.g.run?.hub && this.g.zone?.style === 'puits';
    this.t = SALVE * BEAT - 25;
    this.lastK = -1;
    this.radius = -1;
    this.extra = null;
    this.speed = 1;
    this.beat = 0;
    this.wave = 0;
    this.count = 0;
    if (lvl && this.active) {
      const arena = lvl.rooms.find(r => r.type === 'boss');
      const cx = lvl.void ? lvl.void.ci * CELL : arena ? (arena.x + arena.w / 2) * CELL : (lvl.w / 2) * CELL;
      const cz = lvl.void ? lvl.void.cj * CELL : arena ? (arena.y + arena.h / 2) * CELL : (lvl.h / 2) * CELL;
      this.ox = cx;
      this.oz = cz;
      const W = lvl.w * CELL;
      const H = lvl.h * CELL;
      this.maxR = Math.max(Math.hypot(cx, cz), Math.hypot(W - cx, cz), Math.hypot(cx, H - cz), Math.hypot(W - cx, H - cz));
    }
    this.meter(false);
  }

  /** Secondes avant la prochaine onde. */
  get untilWave() {
    return Math.max(0, SALVE * BEAT - this.t);
  }

  update(dt: number) {
    if (!this.active) return;
    const g = this.g;
    this.t += dt * this.speed;
    if (this.t >= CYCLE) {
      this.t -= CYCLE;
      this.lastK = -1;
    }
    const salve = SALVE * BEAT;
    if (this.t >= 0 && this.t < salve) {
      const k = Math.floor(this.t / BEAT);
      if (k !== this.lastK) {
        this.lastK = k;
        this.count = k + 1;
        // l'impulsion : grave, de plus en plus appuyée vers la fin de la salve
        audio.play('pulse', 0.35 + (k / SALVE) * 0.5);
      }
      this.beat = Math.exp(-(this.t - k * BEAT) * 7);
      this.radius = -1;
    } else {
      this.beat *= Math.exp(-dt * 6);
      if (this.t >= salve && this.t < salve + WAVE_T) {
        if (this.radius < 0) this.startWave();
        const prev = Math.max(0, this.radius);
        this.radius = ((this.t - salve) / WAVE_T) * this.maxR;
        this.wave = 1 - (this.t - salve) / WAVE_T * 0.6;
        this.sweep(prev, this.radius);
      } else {
        this.wave *= Math.exp(-dt * 3);
        this.count = 0;
      }
    }
    if (this.extra) {
      const e = this.extra;
      const prev = e.r;
      e.r += (EXTRA_R / 1.6) * dt;
      this.sweep(prev, e.r, e.x, e.z, e.hit);
      this.wave = Math.max(this.wave, 0.8 * (1 - e.r / EXTRA_R));
      if (e.r >= EXTRA_R) this.extra = null;
    }
    g.visuals?.setSignal(this.beat, this.wave);
    this.meter(hasResearch(g.meta, 'metronome'));
  }

  private startWave() {
    const g = this.g;
    this.hit = { player: false };
    audio.play('signalWave', 1);
    if (!this.seen && !g.meta.story.flags['puits:onde']) {
      this.seen = true;
      g.meta.story.flags['puits:onde'] = Date.now();
      g.hud.notify(tr('<b>L\'onde du signal</b> : boucliers et camouflages tombent, les Lus s\'emballent. À couvert !'), '#b8a0ff', 6);
    }
  }

  /** Onde dirigée depuis (x, z) : le Chantre « dirige » le signal au lieu de le subir. */
  waveFrom(x: number, z: number) {
    if (!this.active) return;
    this.extra = { x, z, r: 0, hit: { player: false } };
    audio.play('signalWave', 0.8);
  }

  /** L'onde avance de `r0` à `r1` (m depuis son origine) : effets sur ce qu'elle traverse. */
  private sweep(r0: number, r1: number, cx = this.ox, cz = this.oz, hit = this.hit) {
    const g = this.g;
    const lvl = g.level!;
    const inBand = (x: number, z: number) => {
      const d = Math.hypot(x - cx, z - cz);
      return d >= r0 && d < r1;
    };
    // le joueur
    const p = g.p;
    if (!hit.player && Math.hypot(p.pos.x - cx, p.pos.z - cz) < r1) {
      hit.player = true;
      const keep = hasResearch(g.meta, 'phase');
      if (!keep && p.shield > 0) {
        p.shield = 0;
        audio.play('shieldBreak', 0.7);
      }
      if (!keep) p.shieldDelay = Math.max(p.shieldDelay, 2.5);
      g.trauma = Math.min(1, g.trauma + 0.3);
      g.flashes.flash(new THREE.Vector3(p.pos.x, 1.2, p.pos.z), VIOLET, 18, 10, 0.35);
      g.hud.notify(keep ? tr('Onde du signal — écran de phase tenu') : tr('Onde du signal — bouclier coupé'), '#b8a0ff', 2);
    }
    // les ennemis (l'hôte de la partie applique, l'invité reçoit l'état)
    if (!g.coop.isGuest)
      for (const e of g.enemies) {
        if (e.dead || !inBand(e.pos.x, e.pos.z)) continue;
        e.signalHit();
      }
    // les niches : la membrane se dissout
    (lvl.secrets ?? []).forEach((s, k) => {
      if (s.open) return;
      const x = (s.i + 0.5) * CELL;
      const z = (s.j + 0.5) * CELL;
      if (!inBand(x, z)) return;
      s.open = true;
      lvl.cells[s.j * lvl.w + s.i] = Cell.Floor;
      g.visuals?.openSecret(k);
      g.particles.emit(x, 2, z, 40, VIOLET, 6, 0.8, 0.3, 2);
      if (Math.hypot(p.pos.x - x, p.pos.z - z) < 30) {
        audio.play('doorOpen', 0.6, { x, y: 1.5, z });
        g.hud.notify(tr('Une membrane s\'ouvre dans la paroi…'), '#ffa8d0', 3);
      }
    });
  }

  /** Compteur du Métronome (recherche du laboratoire). */
  private meter(on: boolean) {
    if (!on || !this.active) {
      if (this.el) this.el.style.display = 'none';
      return;
    }
    if (!this.el) {
      this.el = document.createElement('div');
      this.el.className = 'signal-meter';
      this.el.innerHTML = `<span class="sm-label">${tr('SIGNAL')}</span><span class="sm-bar"><i></i></span><b></b>`;
      document.getElementById('hud')?.appendChild(this.el);
    }
    this.el.style.display = '';
    const salve = SALVE * BEAT;
    const k = this.t < salve ? Math.max(0, this.count) : SALVE;
    (this.el.querySelector('i') as HTMLElement).style.width = `${(k / SALVE) * 100}%`;
    (this.el.querySelector('b') as HTMLElement).textContent = this.t < salve ? `${k}/64` : tr('ONDE');
    this.el.classList.toggle('warn', this.t < salve && k >= SALVE - 8);
    this.el.classList.toggle('wave', this.t >= salve && this.t < salve + WAVE_T);
    this.el.classList.toggle('beat', this.beat > 0.5);
  }

  dispose() {
    this.el?.remove();
    this.el = null;
  }
}
