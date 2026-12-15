import { CELL, Cell, type Level } from '../world/levelgen';
import { formatTime } from '../core/progression';
import { implantById, RARITY_COLORS } from '../data/implants';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export class Hud {
  root = $('hud');
  private hpFill = $('hpfill');
  private hpGhost = $('hpghost');
  private hpText = $('hptext');
  private shieldFill = $('shieldfill');
  private shieldText = $('shieldtext');
  private shieldBar = this.shieldFill.parentElement!;
  private ammoCount = $('ammocount');
  private ammoMax = $('ammomax');
  private weaponName = $('weaponname');
  private otherWeapon = $('otherweapon');
  private grenadeEl = $('grenades');
  private abilityRing = $('abilityring') as unknown as SVGCircleElement;
  private abilityName = $('abilityname');
  private ability = $('ability');
  private tAbility = $('t-ability');
  private zoneLabel = $('zonelabel');
  private objective = $('objective');
  private coreCount = $('corecount');
  private time = $('hudtime');
  private vignette = $('vignette');
  private hurtdir = $('hurtdir');
  private hitmarker = $('hitmarker');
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
  private hurtA = 0;
  private hitT = 0;
  private bannerT = 0;
  private lastText: Record<string, string> = {};

  show(v: boolean) {
    this.root.classList.toggle('hidden', !v);
  }

  private text(el: HTMLElement, key: string, v: string) {
    if (this.lastText[key] !== v) {
      this.lastText[key] = v;
      el.textContent = v;
    }
  }

  setStatic(zone: string, weapon: string, ability: string, abilityKey: string) {
    this.text(this.zoneLabel, 'zone', zone);
    this.text(this.weaponName, 'weapon', weapon);
    this.text(this.abilityName, 'ability', ability);
    $('abilitykey').textContent = abilityKey;
  }

  setGrenades(n: number, max = 3) {
    this.text(this.grenadeEl, 'gren', '●'.repeat(n) + '○'.repeat(Math.max(0, max - n)));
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
      el.title = `${d.name} ×${n} — ${d.desc}`;
      el.textContent = d.name + (n > 1 ? ` ×${n}` : '');
      this.implantBar.appendChild(el);
    }
  }

  update(dt: number, s: {
    hp: number; maxHp: number; shield: number; shieldMax: number;
    ammo: number; mag: number; reloading: number; ammoLabel?: string;
    weapon: string; reserve: number | null; other: string | null; grenades: number; grenadeMax: number;
    abilityReady: number; abilityActive: boolean;
    cores: number; time: number; lowHp: boolean;
  }) {
    const hpR = Math.max(0, s.hp / s.maxHp);
    this.hpFill.style.width = `${hpR * 100}%`;
    this.ghostHp = Math.max(hpR, this.ghostHp - dt * 0.4);
    this.hpGhost.style.width = `${this.ghostHp * 100}%`;
    this.text(this.hpText, 'hp', `${Math.ceil(s.hp)} / ${s.maxHp}`);
    this.shieldBar.style.display = s.shieldMax > 0 ? '' : 'none';
    if (s.shieldMax > 0) {
      this.shieldFill.style.width = `${(s.shield / s.shieldMax) * 100}%`;
      this.text(this.shieldText, 'sh', `${Math.ceil(s.shield)}`);
    }
    // mêlée : pas de munitions ; rotor : secondes restantes
    this.text(this.ammoCount, 'ammo', s.ammoLabel ?? (s.reloading > 0 ? '…' : String(s.ammo)));
    this.text(this.ammoMax, 'mag', s.ammoLabel ? '' : s.reserve === null ? `/${s.mag}` : `/${s.reserve}`);
    this.text(this.weaponName, 'weapon', s.weapon);
    this.text(this.otherWeapon, 'other', s.other ? `⇄ ${s.other}` : '');
    this.setGrenades(s.grenades, s.grenadeMax);
    this.ammoCount.classList.toggle('low', !s.ammoLabel && s.ammo <= Math.ceil(s.mag * 0.25));
    const C = 2 * Math.PI * 17;
    this.abilityRing.style.strokeDasharray = `${C}`;
    this.abilityRing.style.strokeDashoffset = `${C * (1 - s.abilityReady)}`;
    this.ability.classList.toggle('ready', s.abilityReady >= 1);
    this.ability.classList.toggle('active', s.abilityActive);
    this.tAbility.style.setProperty('--cd', String(s.abilityReady));
    this.tAbility.classList.toggle('ready', s.abilityReady >= 1);
    this.text(this.coreCount, 'cores', String(s.cores));
    this.text(this.time, 'time', formatTime(s.time));
    // vignette de dégâts
    this.hurtA = Math.max(0, this.hurtA - dt * 1.8);
    const low = s.lowHp ? 0.35 + Math.sin(performance.now() / 200) * 0.1 : 0;
    this.vignette.style.opacity = String(Math.min(1, this.hurtA + low));
    this.hurtdir.style.opacity = String(Math.min(1, this.hurtA * 1.5));
    if (this.hitT > 0) {
      this.hitT -= dt;
      if (this.hitT <= 0) this.hitmarker.className = '';
    }
    if (this.bannerT > 0) {
      this.bannerT -= dt;
      if (this.bannerT <= 0) this.bannerEl.classList.remove('show');
    }
  }

  hurt(amount: number, angle: number | null) {
    this.hurtA = Math.min(1, this.hurtA + 0.25 + amount * 0.02);
    if (angle !== null) this.hurtdir.style.transform = `translate(-50%, -50%) rotate(${angle}rad)`;
  }

  hit(kind: 'hit' | 'crit' | 'kill') {
    this.hitmarker.className = '';
    void this.hitmarker.offsetWidth;
    this.hitmarker.className = kind;
    this.hitT = kind === 'kill' ? 0.25 : 0.12;
  }

  spread(v: number) {
    this.crosshair.style.setProperty('--spread', `${6 + v}px`);
  }

  boss(name: string | null, ratio = 1) {
    this.bossbar.classList.toggle('hidden', name === null);
    if (name !== null) {
      this.text(this.bossname, 'boss', name);
      this.bossfill.style.width = `${Math.max(0, ratio) * 100}%`;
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
