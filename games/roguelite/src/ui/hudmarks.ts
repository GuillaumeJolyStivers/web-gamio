// Boussole d'objectifs et marqueurs dans le monde (v3.1, étape 9). Lecture seule sur le jeu :
//  - boussole en haut : sortie, hôte, boutique / défi / autel / terminal / téléporteur, cible marquée,
//    câbles de Sand, coéquipiers ;
//  - marqueurs projetés : élites et hôtes (hors écran : flèche sur un ovale autour du réticule),
//    butin proche, coéquipiers (nom, PV, « à terre »).
// La sélection des cibles se fait ~4 fois par seconde ; chaque image ne fait que des `transform`.
import * as THREE from 'three';
import { tr } from '../core/i18n';
import type { Game } from '../game/game';
import { CELL } from '../world/levelgen';
import { contaminationStage } from '../game/contamination';
import { GLITCH_BY_STAGE } from './hudfx';

const TAU = Math.PI * 2;
const wrap = (a: number) => {
  a %= TAU;
  return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a;
};
const FOV_DEG = 180;
const PERIOD_DEG = 15;
const MAX_COMPASS = 8;
const MAX_MARKS = 10;

interface Tgt {
  x: number;
  z: number;
  y: number;
  glyph: string;
  color: string;
  label: string;
  pri: number;
  dist: number;
  /** Marqueur monde : 'elite' | 'loot' | 'mate' ; vide = boussole seulement. */
  world: '' | 'elite' | 'loot' | 'mate';
  hp?: number;
  down?: boolean;
  /** Peut rester accroché au bord de la boussole même hors champ. */
  sticky: boolean;
}

export interface FakeMate { name: string; color: string; x: number; y: number; z: number; hp: number; downed: boolean }

const KIND_GLYPH: Record<string, [string, string]> = {
  shop: ['B', '#ffd166'], challenge: ['D', '#ff3355'], altar: ['A', '#b44dff'], terminal: ['T', '#25d8ff'],
  teleport: ['P', '#7df9ff'], wreck: ['É', '#ff6b3d'],
};
const LOOT: Record<string, [string, string, string]> = {
  weapon: ['◆', '#ffd166', tr('Arme')], artifact: ['✦', '#c77dff', tr('Artefact')], data: ['▣', '#25d8ff', tr('Données')],
  core: ['●', '#ffb703', tr('Noyau')], health: ['✚', '#3dff8b', tr('Soin')],
};

export class HudMarks {
  /** Coéquipiers factices (atelier de test). */
  fake: FakeMate[] = [];
  private compass = document.getElementById('compass')!;
  private strip = document.getElementById('cmpstrip')!;
  private head = document.getElementById('cmphead')!;
  private team = document.getElementById('team');
  private marksBox = document.getElementById('marks')!;
  private cards: { el: HTMLElement; x: number }[] = [];
  private cmpEls: { el: HTMLElement; span: HTMLElement; sig: string }[] = [];
  private mkEls: { el: HTMLElement; arrow: HTMLElement; label: HTMLElement; bar: HTMLElement; sig: string; txt: string }[] = [];
  private tg: Tgt[] = [];
  private pool: Tgt[] = [];
  private poolN = 0;
  private t = 0;
  private stageT = 0;
  private W = innerWidth;
  private H = innerHeight;
  private cw = 0;
  private v = new THREE.Vector3();
  private lastHead = -1;
  private cx: number[] = [];
  private fakeSig = '';

  constructor(private g: Game) {
    const mk = (cls: string, html: string) => {
      const e = document.createElement('div');
      e.className = cls;
      e.innerHTML = html;
      return e;
    };
    for (const [c, a] of [['N', 0], ['E', 90], ['S', 180], ['O', -90]] as const) {
      const el = mk('cc', c);
      if (c === 'N') el.classList.add('n');
      this.compass.appendChild(el);
      this.cards.push({ el, x: a });
    }
    for (let k = 0; k < MAX_COMPASS; k++) {
      const el = mk('cm', '<b></b><span></span>');
      el.style.display = 'none';
      this.compass.appendChild(el);
      this.cmpEls.push({ el, span: el.lastElementChild as HTMLElement, sig: '' });
    }
    for (let k = 0; k < MAX_MARKS; k++) {
      const el = mk('mk', '<i></i><b></b><u><s></s></u>');
      el.style.display = 'none';
      this.marksBox.appendChild(el);
      this.mkEls.push({ el, arrow: el.children[0] as HTMLElement, label: el.children[1] as HTMLElement, bar: el.querySelector('s') as HTMLElement, sig: '', txt: '' });
    }
    const size = () => {
      this.W = innerWidth;
      this.H = innerHeight;
      this.cw = this.compass.clientWidth;
    };
    addEventListener('resize', size);
    size();
  }

  private slot(): Tgt {
    if (this.poolN >= this.pool.length) this.pool.push({ x: 0, z: 0, y: 0, glyph: '', color: '', label: '', pri: 0, dist: 0, world: '', sticky: false });
    const t = this.pool[this.poolN++];
    t.hp = undefined;
    t.down = false;
    t.world = '';
    t.sticky = false;
    return t;
  }

  private add(x: number, z: number, y: number, glyph: string, color: string, label: string, pri: number, world: Tgt['world'] = '', sticky = false) {
    const t = this.slot();
    t.x = x; t.z = z; t.y = y; t.glyph = glyph; t.color = color; t.label = label; t.pri = pri; t.world = world; t.sticky = sticky;
    t.dist = Math.hypot(x - this.g.p.pos.x, z - this.g.p.pos.z);
    this.tg.push(t);
    return t;
  }

  /** Reconstruit la liste des cibles (4 fois par seconde). */
  private refresh() {
    const g = this.g;
    const lvl = g.level;
    this.tg.length = 0;
    this.poolN = 0;
    if (!lvl || !g.run) return;
    const seenAt = (x: number, z: number) => !!g.seen[Math.floor(z / CELL) * lvl.w + Math.floor(x / CELL)];
    const hub = !!g.run.hub;
    // sortie : repérée, ou balise active
    if (!hub && (g.exitSeen || g.ev.beacon)) {
      this.add(lvl.exit.x, lvl.exit.z, 1.5, '◆', g.bossAlive ? '#7d8ca6' : '#3dff8b', g.exitNoun(), 5, '', true);
    }
    const b = g.boss;
    if (b && !b.dead && g.bossAlive) this.add(b.pos.x, b.pos.z, 2.4, '✖', '#ff2e88', b.name, 9, 'elite', true);
    const marked = g.ev.marked;
    if (marked && !marked.dead) this.add(marked.pos.x, marked.pos.z, 2.2, '◎', '#ffd400', tr('Cible marquée'), 7, 'elite', true);
    for (const it of g.ev.items) {
      if (it.used || !seenAt(it.x, it.z)) continue;
      const k = KIND_GLYPH[it.kind];
      if (k) this.add(it.x, it.z, 1.5, k[0], k[1], it.kind, 4);
    }
    let nElite = 0;
    for (const e of g.enemies) {
      if (e.dead || !e.active) continue;
      if (e.anchor) {
        this.add(e.pos.x, e.pos.z, 2, '◈', '#25d8ff', tr('Câble'), 8, 'elite', true);
        continue;
      }
      if (!e.elite || e === b || e === marked || nElite >= 3) continue;
      const d = Math.hypot(e.pos.x - g.p.pos.x, e.pos.z - g.p.pos.z);
      if (d < 38 && (e.hasLos || d < 14)) {
        nElite++;
        this.add(e.pos.x, e.pos.z, 2.3, '▲', '#ff8a3d', tr('Élite'), 6, 'elite');
      }
    }
    // butin proche (rayon 13 m), les 4 plus proches
    let nLoot = 0;
    const hpLow = g.stats ? g.p.hp / g.stats.maxHp < 0.6 : false;
    for (const pk of g.pickups) {
      const l = LOOT[pk.kind];
      if (!l || (pk.kind === 'health' && !hpLow) || (pk.kind === 'core' && pk.value <= 0)) continue;
      if (!pk.mesh.visible) continue;
      const d = Math.hypot(pk.x - g.p.pos.x, pk.z - g.p.pos.z);
      if (d > 13 || nLoot >= 4) continue;
      nLoot++;
      this.add(pk.x, pk.z, pk.y + 0.7, l[0], l[1], l[2], 3, 'loot');
    }
    // coéquipiers
    if (g.coop.active) {
      for (const o of g.coop.players.values()) {
        if (o.out || o.floor !== g.run.floor) continue;
        const t = this.add(o.pos.x, o.pos.z, o.pos.y + 2.1, '●', o.downed ? '#ff3355' : o.color, o.name, 8, 'mate', true);
        t.hp = o.hp;
        t.down = o.downed;
      }
    } else {
      for (const f of this.fake) {
        const t = this.add(f.x, f.z, f.y + 2.1, '●', f.downed ? '#ff3355' : f.color, f.name, 8, 'mate', true);
        t.hp = f.hp;
        t.down = f.downed;
      }
    }
    this.tg.sort((a, b2) => b2.pri - a.pri || a.dist - b2.dist);
    this.renderFakeTeam();
  }

  private renderFakeTeam() {
    if (!this.team || this.g.coop.active) return;
    const sig = this.fake.map(f => `${f.name}${f.hp}${f.downed}`).join('|');
    if (sig === this.fakeSig) return;
    this.fakeSig = sig;
    this.team.classList.toggle('hidden', this.fake.length === 0);
    this.team.innerHTML = this.fake.map(o => `<div class="mate${o.downed ? ' down' : ''}" style="--c:${o.color}"><b>${o.name}</b><i style="width:${Math.round(Math.max(0, Math.min(1, o.hp)) * 100)}%"></i>${o.downed ? `<small>${tr('à terre')}</small>` : ''}</div>`).join('');
  }

  update(dt: number) {
    const g = this.g;
    if (!g.level || !g.run) return;
    // contamination : niveau d'effets de l'interface (lent, la valeur change rarement)
    if ((this.stageT -= dt) <= 0) {
      this.stageT = 2;
      g.hud.settings = g.meta.settings;
      const st = contaminationStage(g.meta);
      g.hud.setContamination(GLITCH_BY_STAGE[st]);
    }
    if ((this.t -= dt) <= 0) {
      this.t = 0.25;
      this.refresh();
      this.updateText();
    }
    this.placeCompass();
    this.placeMarks();
  }

  // ------------------------------------------------------------------ boussole
  private placeCompass() {
    const g = this.g;
    if (!this.cw) this.cw = this.compass.clientWidth;
    const W = this.cw;
    const ppd = W / FOV_DEG;
    const theta = (-g.p.yaw * 180) / Math.PI; // cap : N = -z, sens horaire
    const P = PERIOD_DEG * ppd;
    const T = (((W / 2 - theta * ppd) % P) + P) % P - 2 * P;
    this.strip.style.transform = `translateX(${T.toFixed(1)}px)`;
    const hd = ((Math.round(theta) % 360) + 360) % 360;
    if (hd !== this.lastHead) {
      this.lastHead = hd;
      this.head.textContent = String(hd).padStart(3, '0');
    }
    for (const c of this.cards) {
      const rel = wrap(((c.x - theta) * Math.PI) / 180) * (180 / Math.PI);
      const vis = Math.abs(rel) < FOV_DEG / 2 - 6 && Math.abs(rel) > 13;
      c.el.style.opacity = vis ? String(1 - Math.abs(rel) / 120) : '0';
      c.el.style.transform = `translateX(${(W / 2 + rel * ppd).toFixed(1)}px) translateX(-50%)`;
    }
    const n = Math.min(MAX_COMPASS, this.tg.length);
    for (let k = 0; k < MAX_COMPASS; k++) {
      const ce = this.cmpEls[k];
      if (k >= n) {
        if (ce.sig !== 'x') {
          ce.sig = 'x';
          ce.el.style.display = 'none';
        }
        continue;
      }
      const t = this.tg[k];
      const px = g.p.pos.x;
      const pz = g.p.pos.z;
      const bearing = (Math.atan2(t.x - px, -(t.z - pz)) * 180) / Math.PI;
      let rel = wrap(((bearing - theta) * Math.PI) / 180) * (180 / Math.PI);
      const lim = FOV_DEG / 2;
      let off = false;
      if (Math.abs(rel) > lim - 8) {
        off = true;
        rel = Math.sign(rel) * (lim - 8);
      }
      const sig = `${t.glyph}${t.color}${off ? 1 : 0}${t.pri}`;
      if (ce.sig !== sig) {
        ce.sig = sig;
        ce.el.style.display = '';
        ce.el.style.setProperty('--c', t.color);
        ce.el.classList.toggle('edge', off);
        (ce.el.firstElementChild as HTMLElement).textContent = t.glyph;
      }
      // deux repères au même cap : le second décale son glyphe et masque sa distance
      const cx = W / 2 + rel * ppd;
      let shift = 0;
      for (let q = 0; q < k; q++) if (Math.abs(this.cx[q] - cx) < 16) shift = 12;
      this.cx[k] = cx;
      ce.span.style.visibility = shift ? 'hidden' : '';
      ce.el.style.transform = `translateX(${(cx + shift).toFixed(1)}px) translateX(-50%)`;
    }
  }

  private updateText() {
    const n = Math.min(MAX_COMPASS, this.tg.length);
    for (let k = 0; k < n; k++) {
      const ce = this.cmpEls[k];
      const t = this.tg[k];
      const txt = `${Math.round(t.dist)}`;
      if (ce.span.textContent !== txt) ce.span.textContent = txt;
    }
  }

  // ------------------------------------------------------------------ marqueurs monde
  private placeMarks() {
    const g = this.g;
    const cam = g.camera;
    const W = this.W;
    const H = this.H;
    let n = 0;
    for (let k = 0; k < this.tg.length && n < MAX_MARKS; k++) {
      const t = this.tg[k];
      if (!t.world) continue;
      const me = this.mkEls[n];
      this.v.set(t.x, t.y, t.z).project(cam);
      let x = this.v.x;
      let y = this.v.y;
      const behind = this.v.z > 1;
      let off = behind || Math.abs(x) > 0.9 || Math.abs(y) > 0.86;
      // butin : seulement à l'écran ; élites : à l'écran au-delà de 12 m
      if (t.world === 'loot' && off) continue;
      if (t.world === 'elite' && !off && t.dist < 12 && t.pri < 8) continue;
      if (t.world === 'mate' && !off && t.dist < 4) continue;
      let ang = 0;
      if (off) {
        if (behind) {
          x = -x;
          y = -y;
        }
        if (Math.abs(x) < 0.001 && Math.abs(y) < 0.001) y = -1;
        // ovale autour du réticule : loin des coins (boutons tactiles, mini-carte)
        const e = Math.sqrt((x / 0.78) ** 2 + (y / 0.66) ** 2) || 1;
        ang = Math.atan2(x, y);
        x /= e;
        y /= e;
      }
      const sig = `${t.glyph}|${t.color}|${t.world}|${off ? 1 : 0}|${t.down ? 1 : 0}|${t.label}`;
      if (me.sig !== sig) {
        me.sig = sig;
        me.el.style.display = '';
        me.el.style.setProperty('--c', t.color);
        me.el.className = `mk ${t.world}${off ? ' edge' : ''}${t.down ? ' down' : ''}`;
      }
      const dm = Math.round(t.dist);
      const txt = t.world === 'mate' ? (t.down ? tr('{nom} · À TERRE · {d} m', { nom: t.label, d: dm }) : `${t.label} · ${dm} m`) : t.world === 'loot' ? `${t.label} ${dm} m` : `${t.label} ${dm} m`;
      if (me.txt !== txt) {
        me.txt = txt;
        me.label.textContent = txt;
      }
      me.arrow.style.transform = off ? `rotate(${ang.toFixed(3)}rad)` : 'rotate(180deg)';
      if (t.world === 'mate' && t.hp !== undefined) me.bar.style.transform = `scaleX(${Math.max(0, Math.min(1, t.hp)).toFixed(2)})`;
      let sx = (x * 0.5 + 0.5) * W;
      if (off) sx = Math.max(64, Math.min(W - 64, sx));
      // à l'écran : la flèche pointe la cible depuis le dessus (n'empiète pas sur le réticule)
      me.el.style.transform = off ? `translate(${sx.toFixed(1)}px, ${((-y * 0.5 + 0.5) * H).toFixed(1)}px) translate(-50%, -50%)` : `translate(${sx.toFixed(1)}px, ${((-y * 0.5 + 0.5) * H - 14).toFixed(1)}px) translate(-50%, -100%)`;
      n++;
    }
    for (let k = n; k < MAX_MARKS; k++) {
      const me = this.mkEls[k];
      if (me.sig !== 'x') {
        me.sig = 'x';
        me.el.style.display = 'none';
      }
    }
  }

  clear() {
    this.tg.length = 0;
    this.poolN = 0;
    for (const me of this.mkEls) {
      me.sig = 'x';
      me.el.style.display = 'none';
    }
    for (const ce of this.cmpEls) {
      ce.sig = 'x';
      ce.el.style.display = 'none';
    }
  }
}
