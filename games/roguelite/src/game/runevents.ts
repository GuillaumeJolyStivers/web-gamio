import * as THREE from 'three';
import type { Game } from './game';
import type { Enemy } from './enemies';
import { Rng, hashSeed } from '../core/rng';
import { audio } from '../core/audio';
import { saveMeta } from '../core/save';
import type { Stats } from '../core/stats';
import { BOSS_EVERY, type ZoneId } from '../data/zones';
import { IMPLANTS } from '../data/implants';
import { SECONDARY_WEAPONS, weaponById } from '../data/weapons';
import { LOGS, MODIFIERS, PACTS, pactById, type ModifierDef, type PactDef, type ShopOffer } from '../data/run-events';
import { CELL, Cell, cellAt, worldToCell, type EnemyKind, type Special, type SpecialKind } from '../world/levelgen';
import { keyName } from '../ui/keys';
import { TITAN_LORE, titanKey } from '../data/titan';
import { DEFAULT_OUTFIT } from '../data/outfits';
import { buildAvatar } from './avatar';
import { PIECES, buildPieceModel, pieceForZone, type PieceId } from './antenne';
import { feature } from '../core/features';
import { tr } from '../core/i18n';

// Contenu de la run sans fin : salles spéciales, événements d'étage, objectifs secondaires,
// paliers, téléporteurs et balise de l'ascenseur.

export type Objective = 'marked' | 'data' | null;

export interface FloorPlan {
  modifier: ModifierDef | null;
  objective: Objective;
  guardian: boolean;
  tier: number;
  specials: Partial<Record<SpecialKind, number>>;
}

export function planFloor(seed: number, floor: number, zone: ZoneId): FloorPlan {
  const rng = new Rng(hashSeed(seed, floor, zone, 'plan'));
  const boss = floor % BOSS_EVERY === 0;
  const modifier = floor >= 6 && !boss && rng.chance(0.45) ? rng.pick(MODIFIERS) : null;
  const objective: Objective = floor >= 2 && !boss && rng.chance(0.55) ? (rng.chance(0.5) ? 'marked' : 'data') : null;
  return {
    modifier,
    objective,
    guardian: floor % 10 === 0,
    tier: Math.floor((floor - 1) / 10),
    specials: boss ? {} : {
      shop: floor >= 2 ? 0.45 : 0,
      challenge: floor >= 3 ? 0.3 : 0,
      altar: floor >= 4 ? 0.25 : 0,
      terminal: 0.35,
    },
  };
}

interface Interactable {
  kind: SpecialKind | 'teleport' | 'wreck' | 'piece';
  /** v3.1 : pièce de l'antenne pirate (kind « piece »). */
  piece?: PieceId;
  x: number;
  z: number;
  group: THREE.Group;
  used: boolean;
  glow: THREE.MeshBasicMaterial;
}

const LABELS: Record<SpecialKind, string> = {
  shop: tr('Ouvrir la boutique'),
  challenge: tr('Lancer le défi'),
  altar: tr('Approcher de l\'autel'),
  terminal: tr('Lire le terminal'),
};
const COLORS: Record<SpecialKind | 'teleport' | 'wreck' | 'piece', number> = {
  piece: 0x7dffd0,
  wreck: 0xff6b3d,
  shop: 0xffd166,
  challenge: 0xff3355,
  altar: 0xb44dff,
  terminal: 0x25d8ff,
  teleport: 0x7df9ff,
};

export class RunEvents {
  plan: FloorPlan = { modifier: null, objective: null, guardian: false, tier: 0, specials: {} };
  items: Interactable[] = [];
  offers: ShopOffer[] = [];
  private near: Interactable | null = null;
  private tpCooldown = 0;
  private pieceHint = false;
  private toxicT = 0;
  beacon = false;
  dataFound = 0;
  dataTotal = 0;
  marked: Enemy | null = null;
  objectiveDone = false;
  challenge: { wave: number; waves: number; ids: Set<number>; room: number; done: boolean } | null = null;
  private promptEl = document.getElementById('prompt')!;
  private useBtn = document.getElementById('t-use')!;
  private waypoint = document.getElementById('waypoint')!;
  private v = new THREE.Vector3();

  constructor(private g: Game) {}

  /** Modificateurs permanents de la run (pactes) et de l'étage (surcharge). */
  applyStats(s: Stats) {
    for (const id of this.g.run?.pacts ?? []) pactById(id)?.apply(s);
    if (this.plan.modifier?.id === 'overcharge') s.damage *= 1.2;
    // Cité : l'Archiviste prélevé alourdit l'opérateur
    if (this.g.mission?.carrying) s.moveSpeed *= 0.72;
  }

  clear() {
    for (const it of this.items) this.g.scene.remove(it.group);
    this.items = [];
    this.offers = [];
    this.near = null;
    this.pieceHint = false;
    this.beacon = false;
    this.dataFound = 0;
    this.dataTotal = 0;
    this.marked = null;
    this.objectiveDone = false;
    this.challenge = null;
    this.promptEl.classList.remove('show');
    this.useBtn.classList.add('hidden');
    this.waypoint.style.display = 'none';
  }

  /** Appelé après la création de l'étage et des ennemis. */
  setup() {
    const g = this.g;
    const lvl = g.level!;
    const run = g.run!;
    const f = run.floor;
    for (const sp of lvl.specials) this.items.push(this.buildSpecial(sp));
    if (lvl.teleporters.length === 2) for (const t of lvl.teleporters) this.items.push(this.buildPad(t.x, t.z));
    // épave Titan (lore du Juggernaut) : décor rare de la Ruche, même tirage pour tous en coopération
    if (run.zone === 'ruche' && f >= 2 && f % BOSS_EVERY !== 0) {
      const rng = new Rng(hashSeed(run.seed, f, 'titan'));
      if (rng.chance(0.4)) {
        const spot = this.wreckSpot(rng);
        if (spot) this.items.push(this.buildWreck(spot.x, spot.z, spot.ry));
      }
    }
    // v3.1, étape 6 : pièce de l'antenne pirate de Pell (quête lancée), même tirage pour toute l'équipe
    const piece = feature('v3') && f >= 3 && f % BOSS_EVERY !== 0 ? pieceForZone(g.meta, run.zone) : null;
    if (piece) {
      const rng = new Rng(hashSeed(run.seed, f, 'antenne', piece.id));
      if (rng.chance(0.4)) {
        const spot = this.farSpot(rng);
        if (spot) this.items.push(this.buildPiece(piece.id, spot.x, spot.z, spot.ry));
      }
    }
    // modificateurs d'étage appliqués aux ennemis
    const mod = this.plan.modifier;
    if (mod?.id === 'overcharge') for (const e of g.enemies) e.speed *= 1.25;
    // gardien de palier
    if (this.plan.guardian && g.boss) {
      const b = g.boss;
      b.maxHp = b.hp = b.maxHp * 1.5;
      b.scale = 1.3;
      b.model.root.scale.setScalar(1.3);
      b.guardian = true;
      b.name = tr('Gardien — {name}', { name: b.name });
    }
    // objectif secondaire
    if (this.plan.objective === 'marked') {
      const pool = g.enemies.filter(e => e.kind !== 'boss' && e.kind !== 'rusher');
      if (pool.length) {
        const rng = new Rng(hashSeed(run.seed, f, 'mark'));
        const e = rng.pick(pool);
        e.marked = true;
        if (!e.elite) {
          e.maxHp *= 2;
          e.hp = e.maxHp;
        }
        const mk = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color: 0xffd400 }));
        mk.name = 'mark';
        mk.position.y = e.def.headY + 0.8;
        e.model.root.add(mk);
        this.marked = e;
      } else this.plan.objective = null;
    } else if (this.plan.objective === 'data') {
      this.dataTotal = g.pickups.filter(p => p.kind === 'data').length;
      if (!this.dataTotal) this.plan.objective = null;
    }
    // boutique
    if (lvl.specials.some(s => s.kind === 'shop')) this.offers = this.makeOffers();
    this.refreshObjective();
  }

  objectiveText(): string {
    const parts: string[] = [];
    const order = this.g.mission?.objectiveText();
    if (order) parts.push(order);
    if (this.challenge && !this.challenge.done) parts.push(tr('Défi : vague {w}/{n}', { w: this.challenge.wave, n: this.challenge.waves }));
    if (this.plan.objective === 'marked' && this.marked) parts.push(this.objectiveDone ? tr('Bonus : cible marquée éliminée ✓') : tr('Bonus : éliminer la cible marquée ({name})', { name: this.marked.name.replace(tr(' (élite)'), '') }));
    if (this.plan.objective === 'data') parts.push(this.objectiveDone ? tr('Bonus : données récupérées ✓') : tr('Bonus : fragments de données {a}/{b}', { a: this.dataFound, b: this.dataTotal }));
    if (this.plan.modifier) parts.push(`⚠ ${this.plan.modifier.name}`);
    return parts.join('\n');
  }

  refreshObjective() {
    if (this.g.run?.hub) return this.g.hubObjective();
    const el = document.getElementById('objective2');
    if (el) el.textContent = this.objectiveText();
  }

  private bonus(label: string, xp: number, cores: number) {
    const run = this.g.run!;
    run.stats.bonusXp = (run.stats.bonusXp ?? 0) + xp;
    run.stats.cores += cores;
    this.g.hud.notify(tr('<b>{label}</b><br>+{xp} XP bonus · +{cores} noyaux', { label, xp, cores }), '#ffd400', 4);
    audio.play('artifact');
  }

  onEnemyKilled(e: Enemy) {
    const run = this.g.run!;
    if (e === this.marked && !this.objectiveDone) {
      this.objectiveDone = true;
      this.bonus(tr('Cible marquée éliminée'), 30 * run.floor, 8 * run.floor);
    }
    if (this.plan.modifier?.id === 'elites' && e.elite) run.stats.cores += Math.round(e.cores * 0.5);
    if (this.challenge && this.challenge.ids.delete(e.id) && this.challenge.ids.size === 0) this.nextWave();
    this.refreshObjective();
  }

  onDataPicked() {
    const run = this.g.run!;
    this.dataFound++;
    audio.play('pickup');
    if (this.dataFound >= this.dataTotal && !this.objectiveDone) {
      this.objectiveDone = true;
      this.bonus(tr('Données récupérées'), 30 * run.floor, 8 * run.floor);
    } else this.g.hud.notify(tr('Fragment de données {a}/{b}', { a: this.dataFound, b: this.dataTotal }), '#7df9ff', 2);
    this.refreshObjective();
  }

  // ---------- Construction des objets interactifs
  private buildSpecial(sp: Special): Interactable {
    const g = new THREE.Group();
    const color = COLORS[sp.kind];
    const glow = new THREE.MeshBasicMaterial({ color });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1a2030, metalness: 0.25, roughness: 0.85, flatShading: true });
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, y: number, rx = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.y = y;
      m.rotation.x = rx;
      g.add(m);
      return m;
    };
    if (sp.kind === 'shop') {
      add(new THREE.BoxGeometry(1.6, 1.1, 0.9), dark, 0.55);
      add(new THREE.BoxGeometry(1.3, 0.6, 0.05), glow, 1.45, -0.3).position.z = 0.3;
      add(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6), dark, 1.8).position.x = 0.7;
      const sign = add(new THREE.OctahedronGeometry(0.25, 0), glow, 2.6);
      sign.name = 'spin';
    } else if (sp.kind === 'challenge') {
      add(new THREE.CylinderGeometry(0.35, 0.6, 2.4, 5), dark, 1.2);
      const ring = add(new THREE.TorusGeometry(0.75, 0.05, 4, 24), glow, 1.6, Math.PI / 2);
      ring.name = 'spin';
      add(new THREE.SphereGeometry(0.18, 8, 6), glow, 2.6);
    } else if (sp.kind === 'altar') {
      add(new THREE.CylinderGeometry(0.9, 1.1, 0.6, 7), dark, 0.3);
      add(new THREE.CylinderGeometry(0.25, 0.35, 1, 7), dark, 1.1);
      const flame = add(new THREE.ConeGeometry(0.3, 0.9, 6), glow, 2.0);
      flame.name = 'flame';
    } else {
      add(new THREE.BoxGeometry(0.9, 1.2, 0.5), dark, 0.6);
      add(new THREE.BoxGeometry(0.8, 0.5, 0.04), glow, 1.35, -0.5).position.z = 0.22;
    }
    // halo au sol
    const halo = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.45, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.03;
    g.add(halo);
    g.position.set(sp.x, 0, sp.z);
    this.g.scene.add(g);
    return { kind: sp.kind, x: sp.x, z: sp.z, group: g, used: false, glow };
  }

  /** Emplacement de l'épave : contre un mur d'une salle de combat ou de butin. */
  private wreckSpot(rng: Rng): { x: number; z: number; ry: number } | null {
    const lvl = this.g.level!;
    const rooms = lvl.rooms.filter(r => (r.type === 'combat' || r.type === 'loot') && r.w >= 3 && r.h >= 3);
    if (!rooms.length) return null;
    const r = rng.pick(rooms);
    const spots: { x: number; z: number; ry: number }[] = [];
    for (let j = r.y; j < r.y + r.h; j++) for (let i = r.x; i < r.x + r.w; i++) {
      if (cellAt(lvl, i, j) !== Cell.Floor) continue;
      // dos au mur : l'épave regarde vers l'intérieur de la salle
      const walls: [number, number, number][] = [[0, -1, 0], [0, 1, Math.PI], [-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]];
      for (const [di, dj, ry] of walls) {
        if (cellAt(lvl, i + di, j + dj) === Cell.Wall) spots.push({ x: (i + 0.5 + di * 0.3) * CELL, z: (j + 0.5 + dj * 0.3) * CELL, ry });
      }
    }
    return spots.length ? rng.pick(spots) : null;
  }

  /** Emplacement d'une pièce d'antenne : contre un mur d'une des trois salles les plus reculées (hors départ, sortie, salles spéciales). */
  private farSpot(rng: Rng): { x: number; z: number; ry: number } | null {
    const lvl = this.g.level!;
    const far = (r: { x: number; y: number; w: number; h: number }) => Math.hypot((r.x + r.w / 2) * CELL - lvl.start.x, (r.y + r.h / 2) * CELL - lvl.start.z);
    const rooms = lvl.rooms
      .filter(r => (r.type === 'combat' || r.type === 'loot') && r.w >= 3 && r.h >= 3)
      .filter(r => !lvl.specials.some(sp => Math.hypot(sp.x - (r.x + r.w / 2) * CELL, sp.z - (r.y + r.h / 2) * CELL) < 6))
      .sort((a, b) => far(b) - far(a))
      .slice(0, 3);
    if (!rooms.length) return null;
    const r = rng.pick(rooms);
    const spots: { x: number; z: number; ry: number }[] = [];
    for (let j = r.y; j < r.y + r.h; j++) for (let i = r.x; i < r.x + r.w; i++) {
      if (cellAt(lvl, i, j) !== Cell.Floor) continue;
      const walls: [number, number, number][] = [[0, -1, 0], [0, 1, Math.PI], [-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]];
      for (const [di, dj, ry] of walls) {
        if (cellAt(lvl, i + di, j + dj) === Cell.Wall) spots.push({ x: (i + 0.5 + di * 0.3) * CELL, z: (j + 0.5 + dj * 0.3) * CELL, ry });
      }
    }
    return spots.length ? rng.pick(spots) : null;
  }

  /** Pièce de l'antenne pirate : posée contre un mur, brille faiblement (net seulement de près). */
  private buildPiece(piece: PieceId, x: number, z: number, ry: number): Interactable {
    const g = new THREE.Group();
    const m = buildPieceModel(piece, COLORS.piece);
    g.add(m.group);
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    this.g.scene.add(g);
    return { kind: 'piece', piece, x, z, group: g, used: false, glow: m.glow };
  }

  /** Armure Titan vide, agenouillée, couverte de tissu séché. */
  private buildWreck(x: number, z: number, ry: number): Interactable {
    const g = new THREE.Group();
    const outfit = DEFAULT_OUTFIT('juggernaut');
    // rouille et suie : l'armure est là depuis le premier contact
    outfit.colors = { head: '#2e3036', face: '#0a0b0e', body: '#1e2024', legs: '#2a2420', feet: '#0e0f12', armor: '#4a2e1e' };
    const model = buildAvatar(outfit, '#ff6b3d', 'juggernaut', { serial: 'T-0001' });
    const glow = new THREE.MeshBasicMaterial({ color: COLORS.wreck });
    // assise, affaissée contre la paroi : jambes tendues, buste penché, tête basse, bras ballants
    model.pose('slump');
    model.root.scale.setScalar(1.15);
    g.add(model.root);
    // tissu vivant séché sur la coque
    const crust = new THREE.MeshStandardMaterial({ color: 0x4a5a2a, roughness: 1, flatShading: true });
    for (let k = 0; k < 6; k++) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16 + (k % 3) * 0.06, 0), crust);
      m.position.set(Math.sin(k * 2.3) * 0.45, 0.25 + (k % 4) * 0.28, -0.3 + Math.cos(k * 1.7) * 0.25);
      g.add(m);
    }
    // voyant de diagnostic encore allumé
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.03), glow);
    lamp.position.set(0, 0.95, 0.42);
    g.add(lamp);
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    this.g.scene.add(g);
    return { kind: 'wreck', x, z, group: g, used: false, glow };
  }

  private buildPad(x: number, z: number): Interactable {
    const g = new THREE.Group();
    const glow = new THREE.MeshBasicMaterial({ color: COLORS.teleport });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.12, 20), new THREE.MeshStandardMaterial({ color: 0x141a26, metalness: 0.8, roughness: 0.3 }));
    base.position.y = 0.06;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.05, 4, 32), glow);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.16;
    ring.name = 'spin';
    const ring2 = ring.clone();
    ring2.scale.setScalar(0.6);
    ring2.position.y = 0.9;
    ring2.name = 'bob';
    g.add(base, ring, ring2);
    g.position.set(x, 0, z);
    this.g.scene.add(g);
    return { kind: 'teleport', x, z, group: g, used: false, glow };
  }

  private makeOffers(): ShopOffer[] {
    const run = this.g.run!;
    const f = run.floor;
    const rng = new Rng(hashSeed(run.seed, f, 'shop'));
    const scale = 1 + 0.08 * f;
    const pool = IMPLANTS.filter(i => (run.implants[i.id] ?? 0) < i.max);
    const out: ShopOffer[] = [];
    for (let k = 0; k < 3 && pool.length; k++) {
      const imp = rng.weighted(pool, i => [10, 5, 2][i.rarity]);
      pool.splice(pool.indexOf(imp), 1);
      out.push({ kind: 'implant', id: imp.id, name: imp.name, desc: imp.desc, price: Math.round([40, 80, 140][imp.rarity] * scale) });
    }
    if (rng.chance(0.6)) {
      const wdef = rng.pick(SECONDARY_WEAPONS);
      out.push({ kind: 'weapon', id: wdef.id, name: tr('{name} niv. {lvl}', { name: wdef.name, lvl: f + 1 }), desc: wdef.desc ?? '', price: Math.round(70 * scale) });
    }
    out.push({ kind: 'heal', name: tr('Kit de réparation'), desc: tr('Restaure tous les PV et le bouclier.'), price: Math.round(25 * scale) });
    out.push({ kind: 'map', name: tr('Plan de l\'étage'), desc: tr('Révèle la carte et active la balise de l\'ascenseur.'), price: Math.round(15 * scale) });
    return out;
  }

  buy(index: number): boolean {
    const g = this.g;
    const run = g.run!;
    const o = this.offers[index];
    if (!o || o.sold || run.stats.cores < o.price) return false;
    run.stats.cores -= o.price;
    o.sold = true;
    if (o.kind === 'implant' && o.id) {
      run.implants[o.id] = (run.implants[o.id] ?? 0) + 1;
      g.recomputeStats();
      g.hud.setImplants(run.implants);
    } else if (o.kind === 'heal') {
      g.p.hp = g.stats.maxHp;
      g.p.shield = g.stats.shieldMax;
    } else if (o.kind === 'weapon' && o.id) {
      const def = weaponById(o.id);
      if (def) {
        const old = g.arsenal.equip(def, run.floor + 1);
        if (old) g.loot.spawnPickup('weapon', g.p.pos.x, g.p.pos.z, 0, { wid: old.def.id, level: old.level });
      }
    } else if (o.kind === 'map') {
      this.revealAll();
    }
    audio.play('pickup');
    return true;
  }

  revealAll() {
    this.g.seen.fill(1);
    this.g.exitSeen = true;
    this.activateBeacon();
  }

  activateBeacon() {
    if (this.beacon) return;
    this.beacon = true;
    this.g.exitSeen = true;
    this.g.hud.notify(tr('Balise de l\'ascenseur activée'), '#3dff8b', 3);
  }

  // ---------- Interaction
  interact() {
    const it = this.near;
    if (!it || it.used) return;
    const g = this.g;
    const run = g.run!;
    if (it.kind === 'shop') {
      g.openOverlay();
      g.events.onShop(this.offers, () => run.stats.cores, i => this.buy(i), () => g.closeOverlay());
    } else if (it.kind === 'altar') {
      const rng = new Rng(hashSeed(run.seed, run.floor, 'altar'));
      const pool = PACTS.filter(p => !(run.pacts ?? []).includes(p.id));
      const picks: PactDef[] = [];
      while (picks.length < 2 && pool.length) picks.push(pool.splice(Math.floor(rng.next() * pool.length), 1)[0]);
      g.openOverlay();
      g.events.onAltar(picks, id => {
        if (id) {
          run.pacts = [...(run.pacts ?? []), id];
          it.used = true;
          it.glow.color.setHex(0x333333);
          g.recomputeStats();
          g.p.hp = Math.min(g.p.hp, g.stats.maxHp);
          g.hud.notify(tr('<b>Pacte scellé :</b> {name}', { name: pactById(id)!.name }), '#b44dff', 4);
          audio.play('boss', 0.5);
        }
        g.closeOverlay();
      });
    } else if (it.kind === 'wreck') {
      it.used = true;
      it.glow.color.setHex(0x2a0c04);
      audio.play('servo', 0.5);
      const t = TITAN_LORE.find(x => x.id === 'epave')!;
      const isNew = g.unlockTitan('epave');
      g.openOverlay();
      g.events.onTerminal(t.title, t.text, isNew, () => g.closeOverlay(), tr('PROGRAMME TITAN // diagnostic de bord · ajouté au codex'));
    } else if (it.kind === 'piece' && it.piece) {
      this.takePiece(it);
    } else if (it.kind === 'terminal') {
      it.used = true;
      it.glow.color.setHex(0x0a3040);
      this.revealAll();
      const logs = LOGS[g.zone.id];
      const meta = g.meta;
      meta.logs = meta.logs ?? [];
      // Colonie : le journal de l'équipe de démolition (programme Titan) après deux journaux lus
      const colRead = logs.filter((_, k) => meta.logs.includes(`${g.zone.id}:${k}`)).length;
      if (g.zone.id === 'colonie' && colRead >= 2 && !meta.logs.includes(titanKey('journal'))) {
        const t = TITAN_LORE.find(x => x.id === 'journal')!;
        g.unlockTitan('journal');
        g.openOverlay();
        g.events.onTerminal(t.title, t.text, true, () => g.closeOverlay(), tr('PROGRAMME TITAN // journal récupéré · ajouté au codex'));
        return;
      }
      const idx = logs.findIndex((_, k) => !meta.logs.includes(`${g.zone.id}:${k}`));
      const log = idx >= 0 ? logs[idx] : logs[Math.floor(Math.random() * logs.length)];
      if (idx >= 0) {
        meta.logs.push(`${g.zone.id}:${idx}`);
        saveMeta(meta);
      }
      g.openOverlay();
      g.events.onTerminal(log.title, log.text, idx >= 0, () => g.closeOverlay());
    } else if (it.kind === 'challenge') {
      if (g.coop.isGuest && g.coop.active) {
        g.hud.notify(tr('En coopération, seul l\'hôte peut lancer un défi'), '#ff3355', 2.5);
        return;
      }
      it.used = true;
      it.glow.color.setHex(0x441018);
      const room = g.level!.roomOf[worldToCell(it.x, it.z).j * g.level!.w + worldToCell(it.x, it.z).i];
      this.challenge = { wave: 0, waves: 3, ids: new Set(), room, done: false };
      g.doors.lockRoom(room, 'challenge');
      g.hud.banner(tr('DÉFI'), tr('Survivez à trois vagues'), 2);
      audio.play('boss', 0.5);
      this.nextWave();
    }
  }

  /** Ramasse une pièce d'antenne : enregistrée tout de suite (pas besoin d'extraction). La bobine de la Ruche réveille sa garde. */
  private takePiece(it: Interactable) {
    const g = this.g;
    const run = g.run!;
    const def = PIECES.find(p => p.id === it.piece)!;
    it.used = true;
    g.scene.remove(it.group);
    g.meta.story.flags[`antenne:p${def.id}`] = Date.now();
    saveMeta(g.meta);
    audio.play('artifact', 0.8);
    g.hud.banner(tr('PIÈCE D\'ANTENNE'), def.name, 2.4);
    g.hud.transmit('Pell', def.id === 2
      ? tr('C\'est elle ! Prends-la et pars : ce qui dormait avec va se réveiller.')
      : def.id === 1 ? tr('Ça, c\'est une vraie parabole. Garde-la en vie jusqu\'au Berceau, je m\'occupe du reste.') : tr('Un cristal bâtisseur. Il tiendra la voix à travers la roche. Rapporte-le-moi.'), '#ffc27a', 6);
    if (def.id === 2 && !g.coop.isGuest) {
      // mini-rencontre : la garde du cocon surgit autour de la bobine
      const rng = new Rng(hashSeed(run.seed, run.floor, 'antenne-garde'));
      const kinds: EnemyKind[] = ['rusher', 'gunner', 'flyer', 'heavy'];
      const n = 4 + Math.floor(run.floor / 6);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + rng.range(0, 0.6);
        const d = rng.range(5, 9);
        const x = it.x + Math.cos(a) * d;
        const z = it.z + Math.sin(a) * d;
        const c = worldToCell(x, z);
        if (cellAt(g.level!, c.i, c.j) !== Cell.Floor) continue;
        g.spawnEnemy(kinds[k % (run.floor >= 8 ? 4 : 3)], x, z, k === 0);
      }
      g.hud.notify(tr('<b>Le cocon se déchire</b> : sa garde se réveille'), '#ff3355', 4);
    }
  }

  private nextWave() {
    const c = this.challenge;
    if (!c) return;
    const g = this.g;
    const run = g.run!;
    if (c.wave >= c.waves) {
      c.done = true;
      run.stats.challenges = (run.stats.challenges ?? 0) + 1;
      const cores = 12 * run.floor;
      run.stats.cores += cores;
      run.stats.bonusXp = (run.stats.bonusXp ?? 0) + 20 * run.floor;
      g.hud.notify(tr('<b>Défi réussi !</b><br>+{cores} noyaux · implant offert', { cores }), '#ff3355', 4);
      audio.play('artifact');
      g.openOverlay();
      g.events.onReward(g.implantOptions(), id => {
        if (id) {
          run.implants[id] = (run.implants[id] ?? 0) + 1;
          g.recomputeStats();
          g.hud.setImplants(run.implants);
        }
        g.closeOverlay();
      });
      this.refreshObjective();
      return;
    }
    c.wave++;
    const lvl = g.level!;
    const r = lvl.rooms[c.room];
    const n = 3 + Math.floor(run.floor / 3) + c.wave;
    const rng = new Rng(hashSeed(run.seed, run.floor, 'wave', c.wave));
    const kinds: EnemyKind[] = ['rusher', 'gunner', 'flyer', 'heavy'];
    for (let k = 0; k < n; k++) {
      let i = 0;
      let j = 0;
      for (let t = 0; t < 20; t++) {
        i = rng.int(r.x, r.x + r.w - 1);
        j = rng.int(r.y, r.y + r.h - 1);
        if (cellAt(lvl, i, j) === Cell.Floor) break;
      }
      const kind = c.wave === 3 && k === 0 ? 'heavy' : rng.pick(kinds.slice(0, c.wave >= 2 ? 3 : 2));
      const e = g.spawnEnemy(kind, (i + 0.5) * CELL, (j + 0.5) * CELL, c.wave === 3 && k < 2);
      c.ids.add(e.id);
    }
    this.refreshObjective();
  }

  // ---------- Mise à jour
  update(dt: number, floorT: number) {
    const g = this.g;
    const p = g.p;
    const t = g.time;
    // animations des objets
    for (const it of this.items) {
      it.group.traverse(o => {
        if (o.name === 'spin') o.rotation.z += dt * 1.5;
        if (o.name === 'bob') o.position.y = 0.9 + Math.sin(t * 2) * 0.3;
        if (o.name === 'flame') o.scale.set(1, 0.8 + Math.sin(t * 9) * 0.2, 1);
      });
    }
    if (this.marked && !this.marked.dead) {
      const mk = this.marked.model.root.getObjectByName('mark');
      if (mk) mk.rotation.y += dt * 3;
    }
    // pièce d'antenne : un signal faible de loin, net de près
    for (const it of this.items) {
      if (it.kind !== 'piece' || it.used) continue;
      const d = Math.hypot(p.pos.x - it.x, p.pos.z - it.z);
      const k = Math.max(0.12, Math.min(1, 1.15 - d / 16));
      it.glow.color.setHex(COLORS.piece).multiplyScalar(k);
      if (d < 26 && !this.pieceHint && it.piece) {
        this.pieceHint = true;
        g.hud.notify(tr('<b>Signal faible</b> : quelque chose émet, au loin'), '#7dffd0', 4);
      }
    }
    // proximité / invite d'interaction
    this.near = null;
    for (const it of this.items) {
      if (it.kind === 'teleport' || it.used) continue;
      if (Math.hypot(p.pos.x - it.x, p.pos.z - it.z) < 2.2) this.near = it;
    }
    const hub = g.berceau?.near ?? null;
    const mis = !hub ? g.finale.near() ?? g.mission.near() : null;
    if (mis) this.near = null;
    const zip = !this.near && !hub && !mis && !g.zip.ride ? g.zip.padNear(p.pos.x, p.pos.z) : null;
    const wpk = !this.near && !hub && !zip && g.arsenal.secondary ? g.loot.nearWeapon() : null;
    const label = hub ? hub.label : mis ? mis.label : this.near ? (this.near.kind === 'wreck' ? tr('Examiner l\'armure Titan') : this.near.kind === 'piece' ? tr('Prendre : {name}', { name: PIECES.find(x => x.id === this.near!.piece)?.name ?? tr('la pièce') }) : LABELS[this.near.kind as SpecialKind]) : zip ? tr('S\'accrocher à la tyrolienne') : wpk ? tr('Échanger contre {name} niv. {lvl}', { name: weaponById(wpk.wid ?? '')?.name ?? tr('l\'arme'), lvl: wpk.level ?? 1 }) : null;
    if (label) {
      const key = g.input.touchMode ? '' : `<kbd>${keyName(g.meta.settings.keys.interact)}</kbd> `;
      this.promptEl.innerHTML = `${key}${label}`;
      this.promptEl.classList.add('show');
      this.useBtn.classList.toggle('hidden', !g.input.touchMode);
      this.useBtn.textContent = label;
    } else {
      this.promptEl.classList.remove('show');
      this.useBtn.classList.add('hidden');
    }
    if (g.input.wasPressed(g.meta.settings.keys.interact, 'act:interact')) {
      if (hub) g.openHub(hub.id);
      else if (mis) mis.use();
      else if (zip) g.zip.start(zip.from, zip.to);
      else if (wpk) g.loot.takeWeapon(wpk);
      else this.interact();
    }
    // téléporteurs
    this.tpCooldown = Math.max(0, this.tpCooldown - dt);
    const pads = this.items.filter(i => i.kind === 'teleport');
    if (pads.length === 2 && this.tpCooldown <= 0) {
      for (let k = 0; k < 2; k++) {
        const a = pads[k];
        if (Math.hypot(p.pos.x - a.x, p.pos.z - a.z) < 1.0 && p.pos.y < 0.5) {
          const b = pads[1 - k];
          g.particles.emit(p.pos.x, 1, p.pos.z, 40, new THREE.Color(0x7df9ff), 5, 0.5, 0.25, -4);
          p.pos.set(b.x, 0, b.z);
          p.vel.set(0, 0, 0);
          g.particles.emit(b.x, 1, b.z, 40, new THREE.Color(0x7df9ff), 5, 0.5, 0.25, -4);
          audio.play('dash');
          this.tpCooldown = 3;
          break;
        }
      }
    }
    // gaz toxique dans les couloirs
    if (this.plan.modifier?.id === 'toxic') {
      const { i, j } = worldToCell(p.pos.x, p.pos.z);
      if (g.level!.roomOf[j * g.level!.w + i] === -1) {
        this.toxicT += dt;
        if (this.toxicT >= 0.5) {
          this.toxicT = 0;
          g.combat.damagePlayer(1.5, null, tr('Gaz toxique'));
        }
      }
    }
    // balise automatique après 2 min 30
    if (!this.beacon && floorT > 150 && !g.bossAlive) this.activateBeacon();
    this.updateWaypoint();
  }

  private updateWaypoint() {
    const g = this.g;
    const lvl = g.level!;
    if (!this.beacon || g.bossAlive) {
      this.waypoint.style.display = 'none';
      return;
    }
    this.v.set(lvl.exit.x, 1.5, lvl.exit.z);
    const dist = Math.hypot(lvl.exit.x - g.p.pos.x, lvl.exit.z - g.p.pos.z);
    this.v.project(g.camera);
    const W = window.innerWidth;
    const H = window.innerHeight;
    let x = this.v.x;
    let y = this.v.y;
    if (this.v.z > 1) {
      x = -x;
      y = -y;
    }
    const m = 0.9;
    const k = Math.max(Math.abs(x) / m, Math.abs(y) / m, 1);
    if (this.v.z > 1) {
      const kk = Math.max(Math.abs(x), Math.abs(y)) / m || 1;
      x /= kk;
      y /= kk;
    } else {
      x /= k;
      y /= k;
    }
    this.waypoint.style.display = 'block';
    this.waypoint.style.transform = `translate(${(x * 0.5 + 0.5) * W}px, ${(-y * 0.5 + 0.5) * H}px) translate(-50%, -50%)`;
    this.waypoint.querySelector('span')!.textContent = `${Math.round(dist)} m`;
  }
}
