import { type Action, Battle, type BattleEvent, type Combatant, skillCost } from '../battle/engine';
import { audio } from '../core/audio';
import { music } from '../audio/music';
import { State, type Ctx } from '../core/state';
import { ELEMENT_COLORS, ITEMS, SKILLS, STATUSES, type StatusId, type TargetKind } from '../data/skills';
import { party } from '../game/party';
import { backdrop, type BackdropKind } from '../gfx/backdrop';
import { charSheet, type Dir, DIRS, FRAME_H, FRAME_W } from '../gfx/characters';
import { drawCursor, drawWindow, PAL, rectContains } from '../gfx/draw';
import { drawText, fitScale, measure } from '../gfx/font';
import { monsterFrames } from '../gfx/monsters';
import { Menu, type MenuItem } from '../ui/menu';

export type Surprise = 'none' | 'heroes' | 'ambush';
export type BattleResult = 'win' | 'lose' | 'fled';

interface Visual {
  c: Combatant;
  x: number;
  y: number;
  flash: number;
  shake: number;
  lunge: number;
  fade: number; // 0 vivant … 1 dissous (ennemis)
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  life: number;
  max: number;
  color: string;
  size: number;
  kind: 'dot' | 'line' | 'ring' | 'bolt';
  x2?: number;
  y2?: number;
}

interface Popup {
  x: number;
  y: number;
  text: string;
  color: string;
  t: number;
  scale: number;
}

type Phase = 'intro' | 'command' | 'exec' | 'victory' | 'end';
type Mode = 'menu' | 'skills' | 'items' | 'target';

/**
 * Écran de combat : décor, formation (côté en paysage, de dos en portrait),
 * commandes par héros, ciblage au clavier ou au toucher, lecture animée des
 * événements du moteur, puis récompenses.
 */
export class BattleState extends State {
  readonly id = 'battle';
  readonly battle: Battle;
  private vis = new Map<Combatant, Visual>();
  private parts: Particle[] = [];
  private pops: Popup[] = [];
  private phase: Phase = 'intro';
  private t = 0;
  private phaseT = 0;
  private freeze = 0;
  private shake = 0;
  private message = '';
  private messageT = 0;
  private banner = '';
  private bannerT = 0;
  // commande
  private cmdIdx = 0;
  private plan = new Map<Combatant, Action>();
  private mode: Mode = 'menu';
  private menu: Menu | null = null;
  private pending: { kind: 'skill' | 'item'; id: string; target: TargetKind } | null = null;
  private targets: Combatant[] = [];
  private targetIdx = 0;
  private targetAll = false;
  // exécution
  private queue: Combatant[] = [];
  private events: BattleEvent[] = [];
  private evT = 0;
  private side: 'hero' | 'enemy' = 'hero';
  private firstRound = true;
  // fin
  private rewards: string[] = [];
  private rewardIdx = 0;
  private result: BattleResult = 'win';
  private hitRects: Array<{ c: Combatant; r: { x: number; y: number; w: number; h: number } }> = [];
  private backRect: { x: number; y: number; w: number; h: number } | null = null;

  constructor(
    c: Ctx,
    troop: string[],
    private surprise: Surprise,
    private bg: BackdropKind,
    private onEnd: (r: BattleResult) => void,
    private snapshot: HTMLCanvasElement | null = null,
  ) {
    super(c);
    this.battle = new Battle(party, troop);
    for (const cb of this.battle.all) this.vis.set(cb, { c: cb, x: 0, y: 0, flash: 0, shake: 0, lunge: 0, fade: 0 });
    const many = this.battle.enemies.length > 1;
    this.say(
      surprise === 'heroes'
        ? 'Attaque surprise ! Le groupe a l’initiative.'
        : surprise === 'ambush'
          ? 'Embuscade ! Les créatures frappent les premières.'
          : many
            ? 'Des créatures surgissent de la brume !'
            : `${this.battle.enemies[0].name} surgit de la brume !`,
      2,
    );
  }

  enter(): void {
    document.body.classList.add('in-battle');
    audio.sfx('encounter');
    music.play(this.battle.enemies.some((e) => e.enemy?.boss) ? 'boss' : 'combat', 0.25);
  }

  exit(): void {
    document.body.classList.remove('in-battle');
  }

  private say(text: string, dur = 1.2): void {
    this.message = text;
    this.messageT = dur;
  }

  // ------------------------------------------------------------ Mise en page

  private get portrait(): boolean {
    return this.c.display.h > this.c.display.w * 1.1;
  }

  /** Taille d'affichage des sprites (2× = même densité de pixels que le décor). */
  private get S(): number {
    return 2;
  }

  private layout(): void {
    const { w, h, ui } = this.c.display;
    const P = this.portrait;
    const heroes = this.battle.heroes;
    heroes.forEach((c, i) => {
      const v = this.vis.get(c)!;
      if (P) {
        v.x = Math.round(w * (0.14 + i * 0.24));
        v.y = Math.round(h * 0.52);
      } else {
        const slots = [
          [0.72, 0.4],
          [0.84, 0.5],
          [0.7, 0.62],
          [0.85, 0.72],
        ];
        v.x = Math.round(w * slots[i][0]);
        v.y = Math.round(h * slots[i][1] + (ui > 1 ? -h * 0.06 : 0));
      }
    });
    const n = this.battle.enemies.length;
    this.battle.enemies.forEach((c, i) => {
      const v = this.vis.get(c)!;
      if (c.enemy?.boss) {
        v.x = Math.round(P ? w * 0.5 : w * 0.28);
        v.y = Math.round(P ? h * 0.36 : h * 0.66);
        return;
      }
      if (P) {
        const cols = Math.min(n, 2);
        const row = Math.floor(i / 2);
        const col = i % 2;
        v.x = Math.round(w * (cols === 1 ? 0.5 : 0.3 + col * 0.4) + (row ? w * 0.1 : 0));
        v.y = Math.round(h * (0.27 + row * 0.1));
      } else {
        const slots = [
          [0.3, 0.5],
          [0.15, 0.6],
          [0.32, 0.7],
          [0.12, 0.42],
        ];
        v.x = Math.round(w * slots[i][0]);
        v.y = Math.round(h * slots[i][1] + (ui > 1 ? -h * 0.05 : 0));
      }
    });
  }

  // ------------------------------------------------------------ Commandes

  private get commander(): Combatant | null {
    const list = this.commandable();
    return list[this.cmdIdx] ?? null;
  }

  private commandable(): Combatant[] {
    return this.battle.heroes.filter((h) => h.hp > 0 && ![...h.status.keys()].some((s) => STATUSES[s as StatusId].skip));
  }

  private openCommandMenu(): void {
    const hero = this.commander;
    if (!hero) {
      this.startExec();
      return;
    }
    this.mode = 'menu';
    const items: MenuItem[] = [
      { label: 'Attaque', onSelect: () => this.choose('skill', 'attaque', 'enemy') },
      { label: 'Compétences', onSelect: () => this.openSkills(), disabled: hero.hero!.skills.length === 0 },
      { label: 'Objets', onSelect: () => this.openItems(), disabled: party.consumables().length === 0 },
      { label: 'Défense', onSelect: () => this.commit({ kind: 'defend', actor: hero }) },
      { label: 'Fuite', onSelect: () => this.commit({ kind: 'flee', actor: hero }) },
    ];
    this.menu = new Menu(this.c, items);
    this.menu.onCancel = this.cmdIdx > 0 ? () => this.undo() : null;
  }

  private openSkills(): void {
    const hero = this.commander!;
    this.mode = 'skills';
    const items: MenuItem[] = hero.hero!.skills.map((id) => {
      const sk = SKILLS[id];
      return {
        label: `${sk.name}  ${skillCost(hero, sk.cost)}`,
        disabled: hero.mp < skillCost(hero, sk.cost) || this.battle.targetsFor(hero, sk.target).length === 0,
        onSelect: () => this.choose('skill', id, sk.target),
      };
    });
    this.menu = new Menu(this.c, items);
    this.menu.onCancel = () => this.openCommandMenu();
  }

  private openItems(): void {
    const hero = this.commander!;
    this.mode = 'items';
    const items: MenuItem[] = party.consumables().map(([id, n]) => {
      const it = ITEMS[id];
      return {
        label: `${it.name} ×${n}`,
        disabled: this.battle.targetsFor(hero, it.target).length === 0,
        onSelect: () => this.choose('item', id, it.target),
      };
    });
    this.menu = new Menu(this.c, items);
    this.menu.onCancel = () => this.openCommandMenu();
  }

  private choose(kind: 'skill' | 'item', id: string, target: TargetKind): void {
    const hero = this.commander!;
    this.pending = { kind, id, target };
    if (target === 'self') {
      this.commitPending([hero]);
      return;
    }
    this.targets = this.battle.targetsFor(hero, target);
    this.targetAll = target === 'allEnemies' || target === 'allAllies';
    // cible par défaut : le premier ennemi, ou l'allié le plus blessé
    this.targetIdx = 0;
    if (target === 'ally') {
      let worst = 1;
      this.targets.forEach((c, i) => {
        if (c.hp / c.maxHp < worst) {
          worst = c.hp / c.maxHp;
          this.targetIdx = i;
        }
      });
    }
    this.mode = 'target';
    this.menu = null;
  }

  private commitPending(targets: Combatant[]): void {
    const hero = this.commander!;
    const p = this.pending!;
    this.commit(p.kind === 'skill' ? { kind: 'skill', actor: hero, skill: p.id, targets } : { kind: 'item', actor: hero, item: p.id, targets });
  }

  private commit(a: Action): void {
    this.plan.set(a.actor, a);
    this.pending = null;
    if (a.kind === 'flee') {
      this.startExec();
      return;
    }
    this.cmdIdx++;
    if (this.cmdIdx >= this.commandable().length) this.startExec();
    else this.openCommandMenu();
  }

  private undo(): void {
    this.cmdIdx = Math.max(0, this.cmdIdx - 1);
    const h = this.commander;
    if (h) this.plan.delete(h);
    this.openCommandMenu();
  }

  private backFromTarget(): void {
    const p = this.pending;
    if (p?.kind === 'item') this.openItems();
    else if (p && p.id !== 'attaque') this.openSkills();
    else this.openCommandMenu();
  }

  private updateTarget(): void {
    const inp = this.c.input;
    if (this.targets.length === 0) {
      this.backFromTarget();
      return;
    }
    if (!this.targetAll) {
      const n = this.targets.length;
      if (inp.repeat('left') || inp.repeat('up')) {
        this.targetIdx = (this.targetIdx + n - 1) % n;
        audio.sfx('move');
      }
      if (inp.repeat('right') || inp.repeat('down')) {
        this.targetIdx = (this.targetIdx + 1) % n;
        audio.sfx('move');
      }
    }
    if (inp.pressed('confirm')) {
      inp.consume('confirm');
      audio.sfx('confirm');
      this.commitPending(this.targetAll ? this.targets : [this.targets[this.targetIdx]]);
      return;
    }
    if (inp.pressed('cancel')) {
      inp.consume('cancel');
      audio.sfx('cancel');
      this.backFromTarget();
      return;
    }
    const tap = inp.tap;
    if (tap) {
      if (this.backRect && rectContains(this.backRect, tap)) {
        inp.consumeTap();
        audio.sfx('cancel');
        this.backFromTarget();
        return;
      }
      const hit = this.hitRects.find((h) => this.targets.includes(h.c) && rectContains(h.r, tap));
      if (hit) {
        inp.consumeTap();
        const i = this.targets.indexOf(hit.c);
        if (this.targetAll || i === this.targetIdx) {
          audio.sfx('confirm');
          this.commitPending(this.targetAll ? this.targets : [hit.c]);
        } else {
          this.targetIdx = i;
          audio.sfx('move');
        }
      }
    }
  }

  // ------------------------------------------------------------ Exécution

  private startExec(): void {
    this.phase = 'exec';
    this.menu = null;
    this.mode = 'menu';
    this.side = 'hero';
    if (this.firstRound && this.surprise === 'ambush') {
      this.side = 'enemy';
      this.queue = this.battle.order('enemy');
    } else this.queue = this.battle.order('hero');
    this.events = [];
  }

  private beginRound(): void {
    if (this.battle.outcome()) {
      this.finishBattle();
      return;
    }
    this.phase = 'command';
    this.plan.clear();
    this.cmdIdx = 0;
    this.openCommandMenu();
  }

  /** Joue un événement : effets visuels et sonores ; renvoie sa durée. */
  private play(e: BattleEvent): number {
    const { ui } = this.c.display;
    const pos = (c: Combatant) => {
      const v = this.vis.get(c)!;
      return { x: v.x, y: v.y - this.spriteH(c) / 2 };
    };
    switch (e.t) {
      case 'act': {
        const v = this.vis.get(e.actor)!;
        v.lunge = 1;
        if (e.label) this.showBanner(e.label);
        const color = ELEMENT_COLORS[e.fx as keyof typeof ELEMENT_COLORS] ?? '#ffffff';
        if (e.fx !== 'phys') {
          audio.sfx(e.fx === 'soin' ? 'heal' : 'magic');
          for (const t of e.targets) this.burst(pos(t).x, pos(t).y, e.fx, color);
          if (e.fx === 'foudre') for (const t of e.targets) this.bolt(pos(t).x, pos(t).y);
        }
        return 0.42;
      }
      case 'hit': {
        const v = this.vis.get(e.target)!;
        v.flash = 0.14;
        v.shake = 0.3;
        const p = pos(e.target);
        if (e.fx === 'phys') this.slash(p.x, p.y);
        audio.sfx(e.crit ? 'crit' : 'hit');
        this.freeze = e.crit ? 0.12 : 0.05;
        if (e.crit || e.weak) this.shake = 0.25;
        const color = e.weak ? '#ffb347' : e.resist ? '#a0a4c0' : '#ffffff';
        this.pop(p.x, p.y - 10 * ui, String(e.amount), color, 2);
        if (e.crit) this.pop(p.x, p.y - 30 * ui, 'Critique !', '#ffe066', 1);
        else if (e.weak) this.pop(p.x, p.y - 30 * ui, 'Faiblesse !', '#ffb347', 1);
        else if (e.resist) this.pop(p.x, p.y - 30 * ui, 'Résiste', '#a0a4c0', 1);
        return 0.38;
      }
      case 'heal': {
        const p = pos(e.target);
        this.burst(p.x, p.y, 'soin', e.mp ? '#8fb8ff' : ELEMENT_COLORS.soin);
        this.pop(p.x, p.y - 10 * ui, e.mp ? `+${e.amount} Lueur` : `+${e.amount}`, e.mp ? '#8fb8ff' : '#8ef0b0', e.mp ? 1 : 2);
        return 0.35;
      }
      case 'miss': {
        const p = pos(e.target);
        this.pop(p.x, p.y - 10 * ui, 'Raté', '#c8cce0', 1);
        return 0.3;
      }
      case 'status': {
        const p = pos(e.target);
        const d = STATUSES[e.status];
        this.pop(p.x, p.y - 24 * ui, e.on ? `${d.name} !` : `${d.name} dissipé`, e.on ? d.color : '#9aa0c0', 1);
        return e.on ? 0.4 : 0.22;
      }
      case 'ko': {
        audio.sfx('ko');
        const p = pos(e.target);
        if (e.target.side === 'enemy') for (let k = 0; k < 18; k++) this.particle(p.x, p.y, (Math.random() - 0.5) * 60, -20 - Math.random() * 50, 0, 0.9, '#c8d4ff', 2, 'dot');
        this.say(`${e.target.name} ${e.target.side === 'enemy' ? 'se dissout dans la brume.' : 'tombe !'}`, 1);
        return 0.55;
      }
      case 'revive': {
        const p = pos(e.target);
        this.burst(p.x, p.y, 'soin', '#fff2a8');
        this.pop(p.x, p.y - 10 * ui, `+${e.amount}`, '#8ef0b0', 2);
        audio.sfx('heal');
        return 0.45;
      }
      case 'text':
        this.say(e.text, 1);
        return 0.7;
      case 'flee':
        audio.sfx(e.ok ? 'flee' : 'denied');
        this.say(e.ok ? 'Le groupe s’échappe !' : 'Impossible de s’enfuir !', 1);
        return 0.7;
    }
  }

  private finishBattle(): void {
    const out = this.battle.outcome()!;
    this.result = out;
    const rw = this.battle.finish();
    this.menu = null;
    if (out === 'win') {
      this.phase = 'victory';
      music.play('victoire', 0.15);
      this.rewards = [`${rw.xp} XP   ·   ${rw.gold} pièces`];
      party.gold += rw.gold;
      for (const id of rw.drops) {
        party.addItem(id);
        this.rewards.push(`Butin : ${ITEMS[id].name}`);
      }
      for (const h of party.heroes) {
        if (!h.alive) continue;
        const r = h.gainXp(rw.xp);
        if (r.levels) this.rewards.push(`${h.name} passe au niveau ${h.level} ! (+${r.levels} point${r.levels > 1 ? 's' : ''} de compétence)`);
      }
      // les héros tombés se relèvent avec 1 PV après la victoire
      for (const h of party.heroes) if (!h.alive) h.hp = 1;
      this.rewardIdx = 0;
      this.phaseT = 0;
    } else this.end();
  }

  private end(): void {
    if (this.phase === 'end') return;
    this.phase = 'end';
    const { game } = this.c;
    game.fadeTo(() => {
      game.pop();
      this.onEnd(this.result);
    }, 0.6);
  }

  // ------------------------------------------------------------ Effets

  private showBanner(text: string): void {
    this.banner = text;
    this.bannerT = 1;
  }

  private pop(x: number, y: number, text: string, color: string, scale: number): void {
    this.pops.push({ x, y, text, color, t: 0, scale });
  }

  private particle(x: number, y: number, vx: number, vy: number, g: number, life: number, color: string, size: number, kind: Particle['kind']): void {
    this.parts.push({ x, y, vx, vy, g, life, max: life, color, size, kind });
  }

  private burst(x: number, y: number, fx: string, color: string): void {
    const R = Math.random;
    switch (fx) {
      case 'braise':
        for (let k = 0; k < 22; k++) this.particle(x + (R() - 0.5) * 24, y + (R() - 0.5) * 20, (R() - 0.5) * 30, -40 - R() * 60, -20, 0.6 + R() * 0.3, R() < 0.5 ? '#ff8a3c' : '#ffe066', 2 + Math.round(R()), 'dot');
        break;
      case 'givre':
        for (let k = 0; k < 16; k++) {
          const a = R() * Math.PI * 2;
          this.particle(x, y, Math.cos(a) * 90, Math.sin(a) * 90, 80, 0.5, R() < 0.5 ? '#dff4ff' : '#9fd8ff', 2, 'line');
        }
        break;
      case 'brume':
        for (let k = 0; k < 6; k++) this.particle(x + (R() - 0.5) * 30, y + (R() - 0.5) * 20, (R() - 0.5) * 20, -10, 0, 0.8, color, 6 + R() * 8, 'ring');
        break;
      case 'soin':
        for (let k = 0; k < 16; k++) this.particle(x + (R() - 0.5) * 30, y + 20 + (R() - 0.5) * 20, 0, -30 - R() * 40, 0, 0.8, R() < 0.5 ? color : '#ffffff', 2, 'dot');
        break;
      case 'buff':
        for (let k = 0; k < 3; k++) this.particle(x, y + 20 - k * 10, 0, -30, 0, 0.6 + k * 0.1, '#8fb8ff', 10 + k * 3, 'ring');
        break;
      default:
        for (let k = 0; k < 10; k++) this.particle(x, y, (R() - 0.5) * 80, (R() - 0.5) * 80, 0, 0.4, color, 2, 'dot');
    }
  }

  private slash(x: number, y: number): void {
    for (let k = 0; k < 3; k++) {
      const p: Particle = { x: x - 18 + k * 6, y: y - 18, vx: 0, vy: 0, g: 0, life: 0.18, max: 0.18, color: '#ffffff', size: 2, kind: 'line' };
      p.x2 = x + 14 + k * 6;
      p.y2 = y + 16;
      this.parts.push(p);
    }
    for (let k = 0; k < 8; k++) this.particle(x, y, (Math.random() - 0.5) * 120, (Math.random() - 0.5) * 120, 100, 0.3, '#fff2c0', 1, 'dot');
  }

  private bolt(x: number, y: number): void {
    this.parts.push({ x, y: 0, vx: 0, vy: 0, g: 0, life: 0.25, max: 0.25, color: '#fff6a0', size: 2, kind: 'bolt', x2: x, y2: y });
    this.shake = Math.max(this.shake, 0.2);
  }

  // ------------------------------------------------------------ Boucle

  update(dt: number): void {
    this.t += dt;
    this.phaseT += dt;
    this.messageT -= dt;
    this.bannerT -= dt * 1.2;
    this.shake = Math.max(0, this.shake - dt);
    this.layout();
    // effets (même pendant l'arrêt sur image, les particules restent figées)
    if (this.freeze > 0) this.freeze -= dt;
    else {
      for (const p of this.parts) {
        p.life -= dt;
        p.vy += p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      this.parts = this.parts.filter((p) => p.life > 0);
      for (const p of this.pops) p.t += dt;
      this.pops = this.pops.filter((p) => p.t < 1.1);
      for (const v of this.vis.values()) {
        v.flash = Math.max(0, v.flash - dt);
        v.shake = Math.max(0, v.shake - dt);
        v.lunge = Math.max(0, v.lunge - dt * 2.2);
        if (v.c.side === 'enemy' && v.c.hp <= 0) v.fade = Math.min(1, v.fade + dt * 1.6);
        if (v.c.hp > 0) v.fade = 0;
      }
    }

    const inp = this.c.input;
    switch (this.phase) {
      case 'intro':
        if (this.phaseT > 1.1 || (this.phaseT > 0.5 && (inp.pressed('confirm') || inp.tap))) {
          inp.consume('confirm');
          inp.consumeTap();
          if (this.surprise === 'ambush') this.startExec();
          else this.beginRound();
        }
        break;
      case 'command':
        if (this.mode === 'target') this.updateTarget();
        else {
          // bouton « Retour » tactile dans les sous-menus
          const tap = inp.tap;
          if (tap && this.backRect && rectContains(this.backRect, tap) && (this.mode !== 'menu' || this.cmdIdx > 0)) {
            inp.consumeTap();
            audio.sfx('cancel');
            if (this.mode === 'menu') this.undo();
            else this.openCommandMenu();
          } else this.menu?.update(dt);
        }
        break;
      case 'exec': {
        if (this.freeze > 0) break;
        this.evT -= dt;
        if (this.evT > 0) break;
        const e = this.events.shift();
        if (e) this.evT = this.play(e);
        else if (this.roundDone) {
          this.roundDone = false;
          this.beginRound();
        } else this.stepExec();
        break;
      }
      case 'victory':
        if (this.phaseT > 0.8 && (inp.pressed('confirm') || inp.tap)) {
          inp.consume('confirm');
          inp.consumeTap();
          this.rewardIdx++;
          audio.sfx(this.rewards[this.rewardIdx]?.includes('niveau') ? 'levelup' : 'move');
          if (this.rewardIdx >= this.rewards.length) this.end();
        }
        break;
    }
  }

  private roundDone = false;

  /** Passe à l'acteur suivant, ou clôt le round. */
  private stepExec(): void {
    if (this.battle.outcome()) {
      this.finishBattle();
      return;
    }
    let c = this.queue.shift();
    while (c && c.hp <= 0) c = this.queue.shift();
    if (c) {
      const st = this.battle.startTurn(c);
      let evs = st.events;
      if (c.hp > 0 && !st.skip) {
        const act = c.side === 'enemy' ? this.battle.enemyAction(c) : this.plan.get(c);
        if (act) evs = evs.concat(this.battle.resolve(act));
      }
      this.events = evs;
      this.evT = 0.05;
      return;
    }
    if (this.side === 'hero' && !(this.firstRound && this.surprise === 'heroes')) {
      this.side = 'enemy';
      this.queue = this.battle.order('enemy');
      this.evT = 0.15;
      return;
    }
    // fin du round : durées des effets, puis nouveau round
    this.firstRound = false;
    this.events = this.battle.endRound();
    this.side = 'enemy';
    this.roundDone = true;
    this.evT = 0.1;
  }

  // ------------------------------------------------------------ Rendu

  private spriteH(c: Combatant): number {
    if (c.side === 'hero') return FRAME_H * this.S - 8;
    const fr = monsterFrames(c.enemy!.sprite, c.enemy!.tint)[0];
    return fr.ay * this.S;
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { w, h, ui } = this.c.display;
    this.layout();
    const sx = this.shake > 0 ? Math.round(Math.sin(this.t * 60) * this.shake * 10) : 0;
    const sy = this.shake > 0 ? Math.round(Math.cos(this.t * 53) * this.shake * 6) : 0;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.drawImage(backdrop(this.bg, w, h), 0, 0);

    // combattants triés par profondeur
    this.hitRects = [];
    const list = [...this.vis.values()].sort((a, b) => a.y - b.y);
    for (const v of list) this.drawCombatant(ctx, v);

    // particules
    for (const p of this.parts) {
      const a = Math.max(0, p.life / p.max);
      ctx.globalAlpha = Math.min(1, a * 1.5);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      if (p.kind === 'dot') ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      else if (p.kind === 'line') {
        ctx.lineWidth = p.size;
        ctx.beginPath();
        if (p.x2 !== undefined) {
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x2, p.y2!);
        } else {
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05);
        }
        ctx.stroke();
      } else if (p.kind === 'ring') {
        const r = p.size * (1.6 - a * 0.6);
        ctx.globalAlpha = a * 0.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'bolt') {
        ctx.lineWidth = 3;
        ctx.beginPath();
        let x = p.x;
        ctx.moveTo(x, 0);
        for (let y = 0; y < p.y2!; y += 14) {
          x = p.x + (Math.random() - 0.5) * 22;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(p.x2!, p.y2!);
        ctx.stroke();
        ctx.globalAlpha = a * 0.25;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-20, -20, w + 40, h + 40);
      }
    }
    ctx.globalAlpha = 1;
    // chiffres
    for (const p of this.pops) {
      const k = p.t;
      const rise = k < 0.15 ? -k * 80 : -12 - (k - 0.15) * 14;
      const a = k > 0.8 ? (1.1 - k) / 0.3 : 1;
      drawText(ctx, p.text, p.x, p.y + rise * ui, { scale: p.scale * ui, align: 'center', color: p.color, alpha: Math.max(0, a), shadow: '#0a0b1e' });
    }
    ctx.restore();

    this.drawUI(ctx);

    // transition d'entrée : l'image du monde se déchire en bandes
    if (this.snapshot && this.phaseT < 0.7 && this.phase === 'intro') {
      const k = Math.min(1, this.phaseT / 0.6);
      const bands = 12;
      const bh = Math.ceil(h / bands);
      for (let i = 0; i < bands; i++) {
        const dir = i % 2 ? 1 : -1;
        const off = Math.round(dir * k * k * w * 1.1);
        ctx.drawImage(this.snapshot, 0, i * bh, this.snapshot.width, bh * (this.snapshot.height / h), off, i * bh, w, bh);
      }
      if (k < 0.2) {
        ctx.globalAlpha = 1 - k * 5;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;
      }
    }
  }

  private drawCombatant(ctx: CanvasRenderingContext2D, v: Visual): void {
    const c = v.c;
    const S = this.S;
    const { ui } = this.c.display;
    const shakeX = v.shake > 0 ? Math.round(Math.sin(this.t * 70) * v.shake * 8) : 0;
    const lunge = Math.sin(Math.min(1, v.lunge) * Math.PI) * 18;
    if (c.side === 'hero') {
      const sheet = charSheet(c.hero!.spec);
      const dir: Dir = this.portrait ? 'up' : 'left';
      const ko = c.hp <= 0;
      const acting = v.lunge > 0;
      const fr = acting ? Math.floor(this.t * 8) % 4 : 0;
      const x = v.x - (this.portrait ? 0 : lunge) + shakeX;
      const y = v.y - (this.portrait ? lunge : 0) + (ko ? 10 : 0);
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#0a0c28';
      ctx.beginPath();
      ctx.ellipse(x, v.y - 2, 13 * S / 2 + 4, 4 * S / 2 + 1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = ko ? 0.45 : 1;
      const row = DIRS.indexOf(dir);
      ctx.drawImage(sheet, fr * FRAME_W, row * FRAME_H, FRAME_W, FRAME_H, Math.round(x - (FRAME_W * S) / 2), Math.round(y - FRAME_H * S + 4), FRAME_W * S, FRAME_H * S);
      if (v.flash > 0) this.flashRect(ctx, x - (FRAME_W * S) / 2, y - FRAME_H * S + 4, FRAME_W * S, FRAME_H * S, sheet, fr * FRAME_W, row * FRAME_H, FRAME_W, FRAME_H);
      ctx.globalAlpha = 1;
      this.hitRects.push({ c, r: { x: x - 18 * S / 2, y: y - FRAME_H * S + 10, w: 36 * S / 2, h: FRAME_H * S - 8 } });
      // héros actif
      if (this.phase === 'command' && this.commander === c && this.mode !== 'target') {
        const bob = Math.round(Math.sin(this.t * 6) * 2);
        drawText(ctx, '▼', x, y - FRAME_H * S - 2 * ui + bob, { scale: ui, align: 'center', color: PAL.gold });
      }
    } else {
      if (v.fade >= 1) return;
      const frames = monsterFrames(c.enemy!.sprite, c.enemy!.tint);
      const fr = frames[Math.floor(this.t * 2.2 + c.slot) % 2];
      const x = v.x + lunge + shakeX;
      const y = v.y;
      const dw = fr.c.width * S;
      const dh = fr.c.height * S;
      const left = Math.round(x - fr.ax * S);
      const top = Math.round(y - fr.ay * S);
      ctx.globalAlpha = 0.35 * (1 - v.fade);
      ctx.fillStyle = '#0a0c28';
      ctx.beginPath();
      ctx.ellipse(x, y - 2, dw * 0.32, 5 * S / 2 + 1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1 - v.fade;
      // dissolution : le sprite s'enfonce et pâlit
      ctx.drawImage(fr.c, 0, 0, fr.c.width, fr.c.height * (1 - v.fade * 0.5), left, top + Math.round(v.fade * dh * 0.5), dw, dh * (1 - v.fade * 0.5));
      if (v.flash > 0) this.flashRect(ctx, left, top, dw, dh, fr.c, 0, 0, fr.c.width, fr.c.height);
      ctx.globalAlpha = 1;
      this.hitRects.push({ c, r: { x: left, y: top, w: dw, h: dh } });
      if (c.hp > 0) {
        // barre de PV
        const bw = Math.min(dw * 0.7, 60 * ui);
        const bx = Math.round(x - bw / 2);
        const by = Math.round(y + 4);
        ctx.fillStyle = '#0a0b1e';
        ctx.fillRect(bx - 1, by - 1, bw + 2, 3 * ui + 2);
        ctx.fillStyle = '#3a2030';
        ctx.fillRect(bx, by, bw, 3 * ui);
        ctx.fillStyle = c.hp / c.maxHp > 0.3 ? '#ff7a8a' : '#ff3a4a';
        ctx.fillRect(bx, by, Math.round((bw * c.hp) / c.maxHp), 3 * ui);
      }
    }
    // altérations
    let k = 0;
    for (const [id] of c.status) {
      const d = STATUSES[id as StatusId];
      const ix = v.x - 14 * ui + k * 9 * ui;
      const iy = v.y - this.spriteH(c) - 12 * ui;
      ctx.fillStyle = '#0a0b1e';
      ctx.fillRect(ix - 1, iy - 1, 8 * ui + 2, 9 * ui + 2);
      ctx.fillStyle = d.color;
      ctx.fillRect(ix, iy, 8 * ui, 9 * ui);
      drawText(ctx, d.short, ix + 4 * ui, iy + 1 * ui, { scale: ui, align: 'center', color: '#0a0b1e', shadow: null });
      k++;
    }
  }

  /** Silhouette blanche (impact) d'un sous-rectangle de `src`. */
  private flashRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, src: HTMLCanvasElement, sx: number, sy: number, sw: number, sh: number): void {
    if (!this.flashCanvas) this.flashCanvas = document.createElement('canvas');
    const tmp = this.flashCanvas;
    if (tmp.width !== w || tmp.height !== h) {
      tmp.width = w;
      tmp.height = h;
    }
    const g = tmp.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, w, h);
    g.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    ctx.globalAlpha = 0.85;
    ctx.drawImage(tmp, Math.round(x), Math.round(y));
    ctx.globalAlpha = 1;
  }
  private flashCanvas: HTMLCanvasElement | null = null;

  private drawUI(ctx: CanvasRenderingContext2D): void {
    const { w, h, ui } = this.c.display;
    const P = this.portrait;
    this.backRect = null;

    // bandeau d'action (nom de compétence)
    if (this.bannerT > 0 && this.banner) {
      ctx.globalAlpha = Math.min(1, this.bannerT * 3);
      const bw = Math.max(120 * ui, measure(this.banner, ui) + 30 * ui);
      const by = P ? 100 * ui / 2 + 40 : 10 * ui;
      drawWindow(ctx, (w - bw) / 2, by, bw, 20 * ui);
      drawText(ctx, this.banner, w / 2, by + 7 * ui, { scale: ui, align: 'center', color: PAL.gold });
      ctx.globalAlpha = 1;
    } else if (this.messageT > 0 && this.message) {
      const bw = Math.min(w - 16 * ui, Math.max(160 * ui, measure(this.message, ui) + 30 * ui));
      const s = fitScale(this.message, bw - 16 * ui, ui);
      const by = P ? 100 * ui / 2 + 40 : 10 * ui;
      ctx.globalAlpha = Math.min(1, this.messageT * 4);
      drawWindow(ctx, (w - bw) / 2, by, bw, 20 * ui);
      drawText(ctx, this.message, w / 2, by + 7 * ui, { scale: s, align: 'center' });
      ctx.globalAlpha = 1;
    }

    // panneau du groupe
    const rowH = 13 * ui;
    const pw = P ? w - 12 * ui : Math.min(Math.round(w * 0.5), 300 * ui);
    const ph = rowH * 4 + 12 * ui;
    const px = P ? 6 * ui : w - pw - 6 * ui;
    const py = P ? Math.round(h * 0.54) : h - ph - 6 * ui;
    drawWindow(ctx, px, py, pw, ph);
    this.battle.heroes.forEach((c, i) => {
      const y = py + 7 * ui + i * rowH;
      const active = this.phase === 'command' && this.commander === c;
      if (active) {
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = PAL.mist;
        ctx.fillRect(px + 4 * ui, y - 2 * ui, pw - 8 * ui, rowH);
        ctx.globalAlpha = 1;
      }
      const ko = c.hp <= 0;
      drawText(ctx, c.name, px + 8 * ui, y, { scale: ui, color: ko ? PAL.danger : active ? PAL.gold : PAL.text });
      const nameW = 52 * ui;
      const barW = Math.round((pw - nameW - 24 * ui) * 0.6);
      const mpW = pw - nameW - 24 * ui - barW - 8 * ui;
      const bx = px + 8 * ui + nameW;
      this.bar(ctx, bx, y + 1 * ui, barW, c.hp, c.maxHp, c.hp / c.maxHp < 0.25 ? '#ff6b7a' : '#8ef0b0', `${c.hp}`);
      this.bar(ctx, bx + barW + 8 * ui, y + 1 * ui, mpW, c.mp, c.maxMp, '#8fb8ff', `${c.mp}`);
    });

    // menu de commandes
    if (this.phase === 'command' && this.menu) {
      const mx = P ? 6 * ui : 6 * ui;
      const title = this.commander?.name ?? '';
      const est = this.menu.items.length * 16 * ui + 16 * ui;
      const my = P ? py + ph + 22 * ui : h - est - 6 * ui;
      const box = this.menu.render(ctx, { x: mx, y: my, minW: (this.mode === 'menu' ? 110 : 170) * ui });
      drawWindow(ctx, box.x, box.y - 16 * ui, Math.max(60 * ui, measure(title, ui) + 16 * ui), 16 * ui);
      drawText(ctx, title, box.x + 8 * ui, box.y - 11 * ui, { scale: ui, color: PAL.gold });
      // description de la compétence / objet survolé
      const it = this.menu.items[this.menu.index];
      let desc = '';
      if (this.mode === 'skills') desc = SKILLS[this.commander!.hero!.skills[this.menu.index]]?.desc ?? '';
      if (this.mode === 'items') desc = ITEMS[party.consumables()[this.menu.index]?.[0]]?.desc ?? '';
      if (desc && it) {
        // au-dessus du titre (paysage) ou sous le menu (portrait) : jamais sur le panneau du groupe
        const dw = P ? w - 12 * ui : Math.min(w * 0.55, 260 * ui);
        const dx = P ? 6 * ui : box.x;
        const dy = P ? box.y + box.h + 4 * ui : box.y - 40 * ui;
        drawWindow(ctx, dx, dy, dw, 20 * ui);
        drawText(ctx, desc, dx + 8 * ui, dy + 7 * ui, { scale: fitScale(desc, dw - 16 * ui, ui) });
      }
      if (this.mode !== 'menu' || this.cmdIdx > 0) this.drawBack(ctx, box.x + box.w - 50 * ui, box.y - 16 * ui);
    }

    // ciblage
    if (this.phase === 'command' && this.mode === 'target') {
      const sel = this.targetAll ? this.targets : [this.targets[this.targetIdx]].filter(Boolean);
      for (const c of sel) {
        const v = this.vis.get(c)!;
        const top = v.y - this.spriteH(c) - 4 * ui;
        drawCursor(ctx, v.x - 4 * ui, top - 8 * ui, this.t, ui);
        drawText(ctx, c.name, v.x, top - 18 * ui, { scale: ui, align: 'center', color: PAL.gold });
      }
      const hint = this.c.input.device === 'touch' ? 'Touchez la cible' : this.targetAll ? 'Valider : toutes les cibles' : '◀ ▶ choisir · Valider';
      drawText(ctx, hint, P ? w / 2 : 8 * ui, P ? py - 12 * ui : h - 14 * ui, { scale: ui, align: P ? 'center' : 'left', color: PAL.dim });
      this.drawBack(ctx, P ? w - 60 * ui : 8 * ui, P ? py + ph + 6 * ui : h - 40 * ui);
    }

    // victoire et récompenses
    if (this.phase === 'victory') {
      const lines = this.rewards.slice(0, this.rewardIdx + 1);
      const bw = Math.min(w - 16 * ui, 300 * ui);
      const bh = 30 * ui + lines.length * 13 * ui;
      const bx = (w - bw) / 2;
      const by = P ? h * 0.2 : h * 0.18;
      drawWindow(ctx, bx, by, bw, bh);
      drawText(ctx, 'Victoire !', w / 2, by + 8 * ui, { scale: ui * 2, align: 'center', color: PAL.gold });
      lines.forEach((l, i) => drawText(ctx, l, w / 2, by + 28 * ui + i * 13 * ui, { scale: fitScale(l, bw - 16 * ui, ui), align: 'center', color: l.includes('niveau') ? PAL.ok : PAL.text }));
      if (this.phaseT > 0.8) drawText(ctx, '▼', bx + bw - 12 * ui, by + bh - 10 * ui + Math.round(Math.sin(this.t * 6) * 1.5) * ui, { scale: ui, color: PAL.gold });
    }
  }

  private drawBack(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const { ui } = this.c.display;
    if (this.c.input.device !== 'touch') return;
    const r = { x, y, w: 50 * ui, h: 16 * ui };
    drawWindow(ctx, r.x, r.y, r.w, r.h);
    drawText(ctx, '◀ Retour', r.x + r.w / 2, r.y + 5 * ui, { scale: ui, align: 'center', color: PAL.mist });
    this.backRect = r;
  }

  private bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, v: number, max: number, color: string, label: string): void {
    const { ui } = this.c.display;
    const h = 4 * ui;
    ctx.fillStyle = '#0a0b1e';
    ctx.fillRect(x - 1, y + 4 * ui - 1, w + 2, h + 2);
    ctx.fillStyle = '#26284a';
    ctx.fillRect(x, y + 4 * ui, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y + 4 * ui, Math.round((w * Math.max(0, v)) / Math.max(1, max)), h);
    drawText(ctx, label, x + w, y - 3 * ui, { scale: ui, align: 'right', color: PAL.text });
  }
}
