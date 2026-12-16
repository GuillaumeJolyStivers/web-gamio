import * as THREE from 'three';
import type { Game } from './game';
import { Enemy, type Affix } from './enemies';
import { PeerLink } from '../core/peer';
import { MatchServer, RelayLink, coopServerUrl, forceRelay, type Link, type SrvMsg } from '../core/matchServer';
import { audio } from '../core/audio';
import { CLASSES, type ClassId } from '../data/classes';
import { bossFor } from '../data/bosses';
import type { ZoneId } from '../data/zones';
import { flowField, worldToCell, type EnemyKind } from '../world/levelgen';
import { EYE } from './constants';
import { keyName } from '../ui/keys';
import { buildAvatar, type AvatarModel } from './avatar';
import type { Outfit } from '../data/outfits';
import { parseEnding } from './finale';
import { tr } from '../core/i18n';

// Coopération jusqu'à 4 joueurs, hébergée par un joueur.
// - L'hôte simule le monde (ennemis, renforts, boss) et diffuse des instantanés.
// - Chaque joueur simule son propre déplacement, ses tirs et sa progression : ses coups
//   sont envoyés à l'hôte, qui applique les dégâts et annonce les éliminations.
// - Projectiles et zones ennemies sont rejoués localement par chacun : chaque machine ne
//   blesse que son propre joueur. Le butin est propre à chacun, sauf les artefacts
//   (au premier qui les ramasse).
// - À 0 PV on est à terre : un allié peut relever ; si tout le monde est à terre, la run
//   se termine pour tous.

export type Role = 'off' | 'host' | 'guest';
const MAX_PLAYERS = 4;
const BLEED_TIME = 35;
const REVIVE_TIME = 2.6;
const REVIVE_RANGE = 2.4;

interface Avatar {
  model: AvatarModel;
  root: THREE.Group;
  body: THREE.Group;
  legs: THREE.Object3D[];
  tag: THREE.Sprite;
  downMark: THREE.Sprite;
}

export interface NetPlayer {
  id: number;
  name: string;
  cls: ClassId;
  color: string;
  outfit?: Outfit;
  link: Link | null; // côté hôte : liaison vers cet invité
  pos: THREE.Vector3;
  net: THREE.Vector3;
  yaw: number;
  netYaw: number;
  pitch: number;
  hp: number;
  downed: boolean;
  out: boolean;
  floor: number;
  avatar: Avatar | null;
  /** Tir récent (s) : l'avatar épaule son arme. */
  shotT?: number;
  /** Gestes reçus (v3.1) : arme tenue, akimbo, compteurs de tir / mêlée / capacité, rechargement (s). Absents chez un pair plus ancien. */
  /** `n*` : derniers compteurs reçus ; les autres : déjà rejoués par l'avatar. */
  fx?: { wk: string; akimbo: boolean; dirty: boolean; fire: number; fire2: number; melee: number; cast: number; reload: number; nFire: number; nFire2: number; nMelee: number; nCast: number; nReload: number };
  flow: Int16Array | null;
  flowCell: number;
  flowT: number;
  eye: THREE.Vector3;
}

export interface LobbyEntry {
  id: number;
  name: string;
  cls: ClassId;
  color: string;
  me: boolean;
}

type Msg = { t: string; [k: string]: unknown };
type EnemyTuple = [number, EnemyKind, boolean, number, number, number, number, Affix | null, number, string];

const classColor = (c: ClassId) => CLASSES.find(x => x.id === c)?.color ?? '#ffffff';
const className = (c: ClassId) => CLASSES.find(x => x.id === c)?.name ?? c;
const r2 = (v: number) => Math.round(v * 100) / 100;
/** Ordre figé : le code d'arme envoyé sur le réseau est l'indice dans cette liste. */
const WEAPON_KINDS = ['rifle', 'shotgun', 'rail', 'arc', 'plasma', 'launcher', 'minigun', 'melee', 'smg'];

export class Coop {
  role: Role = 'off';
  myId = 0;
  myCls: ClassId = 'sentinelle';
  players = new Map<number, NetPlayer>();
  /** Invité : liaison vers l'hôte. */
  hostLink: Link | null = null;
  /** Hôte : invitations en attente de réponse. */
  private pending: Link[] = [];
  /** Serveur de mise en relation (parties en ligne). */
  srv: MatchServer | null = null;
  /** Partie en ligne : code du salon, publique (partie rapide) ou privée. */
  online: { code: string; public: boolean } | null = null;
  /** Hôte en ligne : invités arrivés par le serveur (identifiant serveur → liaison). */
  private peers = new Map<string, { id: number; link: Link; timer: number }>();
  private reserved = new Set<number>();
  /** Invité en ligne : identifiant serveur de l'hôte. */
  private hostPeer = '';
  private srvOff: (() => void) | null = null;
  /** Invité en ligne : état de la connexion à l'hôte (affiché dans le salon). */
  linkStatus = '';
  /** Mises à jour de l'écran de salon. */
  onLobby: () => void = () => {};
  /** Invité : l'hôte lance la run. */
  onStart: (seed: number, zone: ZoneId) => void = () => {};
  /** Réglage de l'hôte (tyroliennes) pour générer exactement les mêmes étages. */
  zip = true;
  /** Choix final du Puits : décidé par l'hôte (false) ou au vote démocratique (true). */
  vote = false;
  // état local
  downed = false;
  out = false;
  bleedT = 0;
  private reviveT = 0;
  private reviveTarget: NetPlayer | null = null;
  private sendT = 0;
  private snapT = 0;
  private shotT = 0;
  private exitAsked = 0;
  private nextSent = false;
  private floorMsgs = new Map<number, Msg>();
  private teamEl: HTMLElement | null = null;
  private seenSnap = 0;

  constructor(private g: Game) {}

  get active() {
    return this.role !== 'off' && this.players.size > 0;
  }
  get isHost() {
    return this.role === 'host';
  }
  get isGuest() {
    return this.role === 'guest';
  }

  lobby(): LobbyEntry[] {
    const me: LobbyEntry = { id: this.myId, name: this.nameOf(this.myId, this.myCls), cls: this.myCls, color: classColor(this.myCls), me: true };
    return [me, ...[...this.players.values()].map(p => ({ id: p.id, name: p.name, cls: p.cls, color: p.color, me: false }))].sort((a, b) => a.id - b.id);
  }

  /** Ma tenue pour la classe jouée (vestiaire). */
  myOutfit(): Outfit | null {
    return this.g.meta.outfits?.[this.myCls] ?? null;
  }

  nameOf(id: number, cls: ClassId) {
    return tr('J{n} · {cls}', { n: id + 1, cls: className(cls) });
  }

  // ------------------------------------------------------------------ salon
  host(cls: ClassId) {
    this.leave();
    this.role = 'host';
    this.myId = 0;
    this.myCls = cls;
  }

  /** Hôte : nouvelle invitation. Renvoie le code et la fonction qui applique la réponse. */
  async invite(): Promise<{ code: string; accept: (answer: string) => Promise<void> }> {
    if (this.players.size + this.pending.length >= MAX_PLAYERS - 1) throw new Error(tr('Salon complet (4 joueurs)'));
    const { link, code } = await PeerLink.offer();
    this.hostSide(link, this.freeId());
    return { code, accept: (answer: string) => link.accept(answer) };
  }

  /** Hôte : branche une liaison (directe ou relayée) vers le futur joueur `id`. */
  private hostSide(link: Link, id: number) {
    this.pending.push(link);
    this.reserved.add(id);
    link.onOpen = () => {
      this.pending = this.pending.filter(l => l !== link);
      this.reserved.delete(id);
      const p = this.addPlayer(id, 'sentinelle', link);
      link.onMessage = m => this.handle(p.id, m as Msg);
      link.send({ t: 'welcome', id, zip: this.g.meta.settings.ziplines !== false });
      this.broadcastLobby();
    };
    link.onClose = () => {
      this.pending = this.pending.filter(l => l !== link);
      this.reserved.delete(id);
      this.dropPlayer(id);
    };
  }

  /** Invité : branche la liaison vers l'hôte. */
  private guestSide(link: Link) {
    this.hostLink = link;
    link.onMessage = m => this.handle(0, m as Msg);
    link.onOpen = () => {
      this.linkStatus = '';
      this.addPlayer(0, 'sentinelle', null);
      link.send({ t: 'hello', cls: this.myCls, outfit: this.myOutfit() });
    };
    link.onClose = () => this.hostLost();
  }

  /** Invité : répond à une invitation. Renvoie le code de réponse à transmettre à l'hôte. */
  async join(invite: string, cls: ClassId): Promise<string> {
    this.leave();
    this.role = 'guest';
    this.myCls = cls;
    const { link, code } = await PeerLink.answer(invite);
    this.guestSide(link);
    return code;
  }

  // ------------------------------------------------------------------ en ligne (serveur)
  /** Connexion au serveur de mise en relation (réutilisée tant qu'elle tient). */
  async server(): Promise<MatchServer> {
    const url = coopServerUrl();
    if (!url) throw Object.assign(new Error(tr('Serveur de coopération désactivé')), { code: 'disabled' });
    if (this.srv?.connected) return this.srv;
    this.srv?.close();
    const srv = new MatchServer(url);
    this.srv = srv;
    await srv.connect();
    srv.onDrop = () => {
      if (this.srv !== srv) return;
      // la partie déjà connectée continue en pair-à-pair ; seuls les relais et les arrivées s'arrêtent
      this.online = null;
      this.onLobby();
    };
    return srv;
  }

  private listen(srv: MatchServer) {
    this.srvOff?.();
    this.srvOff = srv.on(m => this.onServer(m));
  }

  /** Hôte : ouvre un salon (privé : code à partager ; public : partie rapide). */
  async hostOnline(cls: ClassId, open: boolean, zone: ZoneId, level: number) {
    const srv = await this.server();
    this.host(cls);
    this.listen(srv);
    srv.send({ t: 'host', public: open, zone, level });
    const m = await srv.wait(['hosted']);
    this.online = { code: String(m.code), public: !!m.public };
    this.onLobby();
  }

  /** Invité : rejoint un salon par son code. */
  async joinOnline(code: string, cls: ClassId) {
    const srv = await this.server();
    this.leave();
    this.role = 'guest';
    this.myCls = cls;
    this.listen(srv);
    srv.send({ t: 'join', code });
    try {
      const m = await srv.wait(['joined']);
      this.becomeGuest(m);
    } catch (err) {
      this.role = 'off';
      throw err;
    }
  }

  /** Partie rapide : rejoint un salon public de niveau proche, ou en ouvre un. Renvoie le rôle obtenu. */
  async quick(cls: ClassId, zone: ZoneId, level: number): Promise<Role> {
    const srv = await this.server();
    this.leave();
    this.myCls = cls;
    this.listen(srv);
    srv.send({ t: 'quick', zone, level });
    const m = await srv.wait(['hosted', 'joined']);
    if (m.t === 'hosted') {
      this.role = 'host';
      this.myId = 0;
      this.online = { code: String(m.code), public: true };
    } else {
      this.role = 'guest';
      this.becomeGuest(m);
    }
    this.onLobby();
    return this.role;
  }

  private becomeGuest(m: SrvMsg) {
    this.hostPeer = String(m.host);
    this.online = { code: String(m.code), public: !!m.public };
    this.linkStatus = tr('Connexion à l\'hôte…');
    this.onLobby();
  }

  private async onServer(m: SrvMsg) {
    const srv = this.srv;
    if (!srv) return;
    if (this.isHost) {
      if (m.t === 'guest') await this.acceptPeer(String(m.peer));
      else if (m.t === 'signal') {
        const p = this.peers.get(String(m.from));
        const d = m.data as { answer?: string } | null;
        if (p && d?.answer && p.link instanceof PeerLink) await p.link.accept(d.answer).catch(() => this.fallback(String(m.from)));
      } else if (m.t === 'relay') {
        const p = this.peers.get(String(m.from));
        if (p?.link instanceof RelayLink) p.link.deliver(m.data);
      } else if (m.t === 'left') {
        const p = this.peers.get(String(m.peer));
        if (p) {
          window.clearTimeout(p.timer);
          this.peers.delete(String(m.peer));
          p.link.close();
          this.pending = this.pending.filter(l => l !== p.link);
          this.reserved.delete(p.id);
          this.dropPlayer(p.id);
        }
      }
    } else if (this.isGuest) {
      if (String(m.from ?? '') && String(m.from) !== this.hostPeer) return;
      if (m.t === 'signal') {
        const d = m.data as { offer?: string; fb?: number } | null;
        if (d?.offer) {
          const { link, code } = await PeerLink.answer(d.offer);
          this.guestSide(link);
          srv.send({ t: 'signal', to: this.hostPeer, data: { answer: code } });
          this.linkStatus = tr('Établissement de la liaison directe…');
          this.onLobby();
        } else if (d?.fb) {
          // l'hôte n'a pas pu nous joindre en direct : on passe par le relais du serveur
          const old = this.hostLink;
          if (old) {
            old.onClose = () => {};
            old.close();
          }
          const relay = new RelayLink(srv, this.hostPeer);
          this.guestSide(relay);
          relay.start();
        }
      } else if (m.t === 'relay') {
        if (this.hostLink instanceof RelayLink) this.hostLink.deliver(m.data);
      } else if (m.t === 'closed') {
        if (this.active) this.hostLost();
        else {
          this.linkStatus = tr('L\'hôte a fermé la partie.');
          this.role = 'off';
          this.online = null;
          this.onLobby();
        }
      }
    }
  }

  /** Hôte : un joueur arrive par le serveur → offre WebRTC, relais de secours si elle n'aboutit pas. */
  private async acceptPeer(peer: string) {
    const srv = this.srv;
    if (!srv || this.peers.has(peer)) return;
    const id = this.freeId();
    if (id >= MAX_PLAYERS) return;
    if (forceRelay()) {
      this.peers.set(peer, { id, link: new RelayLink(srv, peer), timer: 0 });
      this.reserved.add(id);
      this.fallback(peer);
      return;
    }
    this.reserved.add(id);
    const { link, code } = await PeerLink.offer();
    const entry = { id, link: link as Link, timer: 0 };
    this.peers.set(peer, entry);
    this.hostSide(link, id);
    srv.send({ t: 'signal', to: peer, data: { offer: code } });
    entry.timer = window.setTimeout(() => {
      if (!link.open) this.fallback(peer);
    }, 12000);
  }

  /** Hôte : bascule un invité sur le relais du serveur. */
  private fallback(peer: string) {
    const srv = this.srv;
    const p = this.peers.get(peer);
    if (!srv || !p || (p.link.open && !(p.link instanceof RelayLink))) return;
    if (p.link instanceof PeerLink) {
      p.link.onClose = () => {};
      p.link.close();
      this.pending = this.pending.filter(l => l !== p.link);
    }
    const relay = new RelayLink(srv, peer);
    p.link = relay;
    this.hostSide(relay, p.id);
    srv.send({ t: 'signal', to: peer, data: { fb: 1 } });
    relay.start();
  }

  /** Hôte : run lancée, le salon n'accepte plus personne. */
  lockRoom() {
    if (this.isHost && this.online) this.srv?.send({ t: 'lock' });
  }

  /** Liaison relayée par le serveur (connexion directe impossible) ? */
  relayed(id: number) {
    const l = this.isHost ? this.players.get(id)?.link : this.hostLink;
    return l instanceof RelayLink;
  }

  setClass(cls: ClassId) {
    this.myCls = cls;
    if (this.isGuest) this.hostLink?.send({ t: 'hello', cls, outfit: this.myOutfit() });
    else if (this.isHost) this.broadcastLobby();
    this.onLobby();
  }

  leave() {
    this.sendAll({ t: 'bye' });
    for (const p of this.players.values()) {
      p.link?.close();
      this.removeAvatar(p);
    }
    for (const l of this.pending) l.close();
    this.pending = [];
    for (const p of this.peers.values()) window.clearTimeout(p.timer);
    this.peers.clear();
    this.reserved.clear();
    if (this.online) this.srv?.send({ t: 'leave' });
    this.online = null;
    this.hostPeer = '';
    this.linkStatus = '';
    this.srvOff?.();
    this.srvOff = null;
    this.hostLink?.close();
    this.hostLink = null;
    this.players.clear();
    this.role = 'off';
    this.myId = 0;
    this.downed = this.out = false;
    this.renderTeam();
  }

  private freeId() {
    for (let id = 1; id < MAX_PLAYERS; id++) if (!this.players.has(id) && !this.reserved.has(id)) return id;
    return MAX_PLAYERS;
  }

  private addPlayer(id: number, cls: ClassId, link: Link | null): NetPlayer {
    const p: NetPlayer = {
      id, cls, name: this.nameOf(id, cls), color: classColor(cls), link,
      pos: new THREE.Vector3(), net: new THREE.Vector3(), yaw: 0, netYaw: 0, pitch: 0, hp: 1,
      downed: false, out: false, floor: 0, avatar: null, flow: null, flowCell: -1, flowT: 0, eye: new THREE.Vector3(),
    };
    this.players.set(id, p);
    this.onLobby();
    return p;
  }

  private dropPlayer(id: number) {
    const p = this.players.get(id);
    if (!p) return;
    this.removeAvatar(p);
    this.players.delete(id);
    for (const e of this.g.enemies) if (e.netTarget === id) e.netTarget = 0;
    if (this.g.run) this.g.hud.notify(tr('<b>{name}</b> a quitté la partie', { name: p.name }), '#ff7b2e', 3);
    this.broadcastLobby();
    this.onLobby();
    this.renderTeam();
  }

  /** Invité : l'hôte a disparu. On continue seul, les ennemis repassent en IA locale. */
  private hostLost() {
    if (this.role !== 'guest') return;
    for (const p of this.players.values()) this.removeAvatar(p);
    this.players.clear();
    this.hostLink = null;
    this.role = 'off';
    for (const e of this.g.enemies) e.remote = false;
    if (this.downed) {
      this.downed = this.out = false;
      this.g.p.hp = Math.max(1, this.g.stats.maxHp * 0.3);
    }
    this.renderTeam();
    // équipe perdue : l'hôte part au Berceau en même temps que nous, pas de bandeau
    if (this.g.run && this.g.state !== 'dead' && !this.g.finale.ending) this.g.hud.banner(tr('LIAISON PERDUE'), tr('L\'hôte s\'est déconnecté — vous continuez seul'), 3);
    this.onLobby();
  }

  /** Hôte : renvoie l'état du salon (après un changement de réglage). */
  refreshLobby() {
    this.broadcastLobby();
  }

  private broadcastLobby() {
    if (!this.isHost) return;
    const list = this.lobby().map(e => [e.id, e.cls, e.me ? this.myOutfit() : this.players.get(e.id)?.outfit ?? null]);
    this.vote = !!this.g.meta.settings.coopVote;
    this.sendAll({ t: 'lobby', list, vote: this.vote ? 1 : 0 });
    this.onLobby();
  }

  // ------------------------------------------------------------------ messages
  send(to: number, msg: Msg) {
    if (this.isHost) this.players.get(to)?.link?.send(msg);
    else if (this.isGuest && to === 0) this.hostLink?.send(msg);
    else if (this.isGuest) this.hostLink?.send({ t: 'relay', to, m: msg });
  }

  sendAll(msg: Msg, except = -1) {
    if (this.isHost) {
      for (const p of this.players.values()) if (p.id !== except) p.link?.send(msg);
    } else if (this.isGuest) this.hostLink?.send({ ...msg, all: 1 });
  }

  private handle(from: number, m: Msg) {
    const g = this.g;
    // l'hôte relaie les messages d'un invité destinés aux autres
    if (this.isHost && m.t === 'relay') {
      const inner = m.m as Msg;
      const to = m.to as number;
      if (to === 0) this.handle(from, { ...inner, from });
      else this.players.get(to)?.link?.send({ ...inner, from });
      return;
    }
    if (this.isHost && m.all) {
      const { all: _a, ...rest } = m;
      void _a;
      this.sendAll({ ...rest, from }, from);
    }
    const src = (m.from as number | undefined) ?? from;
    switch (m.t) {
      case 'hello': {
        const p = this.players.get(from);
        if (p) {
          p.cls = m.cls as ClassId;
          p.outfit = (m.outfit as Outfit | undefined) ?? undefined;
          p.name = this.nameOf(p.id, p.cls);
          p.color = classColor(p.cls);
          this.removeAvatar(p);
        }
        this.broadcastLobby();
        break;
      }
      case 'welcome':
        this.myId = m.id as number;
        this.zip = m.zip !== false;
        this.onLobby();
        break;
      case 'lobby': {
        this.vote = !!m.vote;
        const list = m.list as [number, ClassId, Outfit | null][];
        for (const [id, cls, outfit] of list) {
          if (id === this.myId) continue;
          const p = this.players.get(id) ?? this.addPlayer(id, cls, null);
          if (p.cls !== cls || JSON.stringify(p.outfit ?? null) !== JSON.stringify(outfit)) this.removeAvatar(p);
          p.outfit = outfit ?? undefined;
          p.cls = cls;
          p.name = this.nameOf(id, cls);
          p.color = classColor(cls);
        }
        for (const id of [...this.players.keys()]) if (!list.some(([i]) => i === id)) this.dropPlayer(id);
        this.onLobby();
        break;
      }
      case 'bye':
        if (this.isGuest && src === 0) this.hostLink?.close();
        else this.dropPlayer(src);
        break;
      case 'start':
        this.zip = m.zip !== false;
        this.vote = !!m.vote;
        this.onStart(m.seed as number, m.zone as ZoneId);
        break;
      case 'floor':
        this.floorMsgs.set(m.floor as number, m);
        if (g.run && g.run.floor === m.floor && g.level) this.applyFloor();
        break;
      case 'snap':
        this.applySnap(m);
        break;
      case 'me': {
        const p = this.players.get(src);
        if (!p) break;
        const a = m.p as number[];
        p.net.set(a[0], a[1], a[2]);
        p.netYaw = a[3];
        p.pitch = a[4];
        p.hp = a[5];
        p.downed = !!a[6];
        p.out = !!a[7];
        p.floor = a[8];
        if (a.length > 14) this.applyGestures(p, a);
        break;
      }
      case 'hit': {
        if (!this.isHost) break;
        const e = g.enemies.find(x => x.id === m.id);
        if (!e || e.dead) break;
        const pt = new THREE.Vector3(...(m.p as [number, number, number]));
        g.combat.applyDamage(e, m.d as number, !!m.c, !!m.h, pt, null, src);
        break;
      }
      case 'kill': {
        const e = g.enemies.find(x => x.id === m.id);
        if (!e || e.dead) break;
        e.takeHit(e.hp + 1);
        g.combat.onKill(e);
        break;
      }
      case 'spawn':
        if (g.run && g.level && m.floor === g.run.floor) this.makeEnemy(m.e as EnemyTuple, true);
        break;
      case 'vanish': {
        const e = g.enemies.find(x => x.id === m.id);
        if (e && !e.dead) {
          e.dead = true;
          e.hp = 0;
          e.deadT = 2;
          e.model.root.visible = false;
        }
        break;
      }
      case 'proj': {
        if (!g.level || m.floor !== g.run?.floor) break;
        const a = m.a as number[];
        g.projectiles.spawn(new THREE.Vector3(a[0], a[1], a[2]), new THREE.Vector3(a[3], a[4], a[5]), a[6], a[7], m.c as string, a[8], m.tg === this.myId ? a[9] : 0, m.o as string);
        break;
      }
      case 'haz': {
        if (!g.level || m.floor !== g.run?.floor) break;
        const a = m.a as number[];
        if (m.k === 'blast') g.hazards.blast(a[0], a[1], a[2], a[3], a[4], m.c as string, m.s as string, false);
        else if (m.k === 'wave') g.hazards.wave(a[0], a[1], a[2], a[3], a[4], m.c as string, m.s as string);
        else g.hazards.pool(a[0], a[1], a[2], a[3], a[4], m.c as string, m.s as string);
        break;
      }
      case 'beam': {
        const a = m.a as number[];
        g.beams.line(new THREE.Vector3(a[0], a[1], a[2]), new THREE.Vector3(a[3], a[4], a[5]), m.c as string, a[6], a[7]);
        break;
      }
      case 'shot': {
        const a = m.a as number[];
        const from = new THREE.Vector3(a[0], a[1], a[2]);
        g.beams.line(from, new THREE.Vector3(a[3], a[4], a[5]), m.c as string, 0.035, 0.08);
        audio.play('rifle', 0.25, from);
        // le tireur épaule et encaisse le recul
        for (const o of this.players.values()) {
          // le tireur est connu par `src` (paquet relayé) ; à défaut, le plus proche de l'origine du tir
          if (this.players.has(src) ? o.id !== src : o.pos.distanceToSquared(from) > 6) continue;
          o.shotT = 0.8;
          // un pair récent envoie ses compteurs de tir : le recul vient de là
          if (!o.fx) o.avatar?.model.recoil();
        }
        break;
      }
      case 'hurt':
        if (!this.downed) g.combat.damagePlayer(m.d as number, m.x !== undefined ? new THREE.Vector3(m.x as number, 1, m.z as number) : null, m.s as string);
        break;
      case 'knock': {
        const v = m.v as number[];
        g.player.knock(v[0], v[1]);
        break;
      }
      case 'phase':
        g.hud.banner((g.boss?.name ?? String(m.n ?? '')).toUpperCase(), m.p === 1 ? tr('Phase 2 — renforts en approche') : tr('Phase finale — surcharge critique'), 2.2);
        g.finale.onPhase(null, m.p as number);
        break;
      case 'artifact':
        this.removeArtifactNear(m.x as number, m.z as number);
        break;
      case 'exit':
        if (this.isHost) this.requestNext();
        break;
      case 'next':
        this.startElevator();
        break;
      case 'revive':
        if (m.target === this.myId) this.revived(this.players.get(src)?.name ?? tr('un allié'));
        break;
      case 'wipe':
        if (g.run) this.wipe();
        break;
      // finale du Puits : votes (invité → hôte), décompte (hôte → tous), décision (hôte → tous)
      case 'vote':
        if (this.isHost) g.finale.onVote(src, parseEnding(m.e));
        break;
      case 'votes':
        g.finale.onTally(m.c as number, m.b as number, m.n as number, m.tot as number, (m.s as number) ?? 0);
        break;
      case 'fin':
        g.finale.resolve(parseEnding(m.e));
        break;
      case 'hack':
        g.finale.hack(null, m.d as number);
        break;
      case 'anchor': {
        const e = g.enemies.find(x => x.id === m.id);
        if (e && !e.anchor) {
          g.finale.asAnchor(e);
          e.maxHp = e.hp = m.hp as number;
        }
        break;
      }
    }
  }

  // ------------------------------------------------------------------ lancement et étages
  /** Hôte : lance la run pour tout le monde. */
  startRun(seed: number, zone: ZoneId) {
    this.lockRoom();
    this.downed = this.out = false;
    this.floorMsgs.clear();
    this.vote = !!this.g.meta.settings.coopVote;
    this.sendAll({ t: 'start', seed, zone, zip: this.g.meta.settings.ziplines !== false, vote: this.vote ? 1 : 0 });
  }

  /** Après le chargement local d'un étage. */
  onFloorLoaded() {
    const g = this.g;
    this.nextSent = false;
    this.exitAsked = 0;
    this.reviveT = 0;
    // on repart debout à chaque étage
    if (this.downed || this.out) {
      this.downed = this.out = false;
      g.p.hp = Math.max(g.p.hp, g.stats.maxHp * 0.3);
    }
    for (const p of this.players.values()) {
      p.flow = null;
      p.flowCell = -1;
    }
    this.renderTeam();
    if (this.isHost) {
      const enemies = g.enemies.map(e => this.tuple(e));
      this.sendAll({ t: 'floor', floor: g.run!.floor, enemies });
    } else if (this.isGuest) this.applyFloor();
  }

  private tuple(e: Enemy): EnemyTuple {
    return [e.id, e.kind, e.elite, r2(e.pos.x), r2(e.pos.z), Math.round(e.hp), Math.round(e.maxHp), e.affix ?? null, e.scale, e.guardian ? '#guard' : ''];
  }

  /** Hôte : un ennemi apparaît en cours d'étage (renforts, vagues de défi). */
  onSpawn(e: Enemy) {
    if (this.isHost && this.active) this.sendAll({ t: 'spawn', floor: this.g.run!.floor, e: this.tuple(e) });
  }

  private applyFloor() {
    const g = this.g;
    const m = this.floorMsgs.get(g.run!.floor);
    if (!m) {
      g.hud.setObjective(tr('Synchronisation avec l\'hôte…'));
      return;
    }
    this.floorMsgs.delete(g.run!.floor);
    for (const e of g.enemies) e.dispose(g.scene);
    g.enemies = [];
    g.boss = null;
    g.bossAlive = false;
    for (const t of m.enemies as EnemyTuple[]) this.makeEnemy(t, false);
    g.hud.setObjective(g.bossAlive ? tr('Éliminer le boss') : g.exitPick(tr('Trouver la porte'), tr('Trouver l\'ascenseur')));
  }

  private makeEnemy(t: EnemyTuple, spawned: boolean) {
    const g = this.g;
    const [id, kind, elite, x, z, hp, maxHp, affix, scale, name] = t;
    if (g.enemies.some(e => e.id === id)) return;
    const e = new Enemy(kind, elite, g.zone, x, z, 1, 1, -1, kind === 'boss' ? bossFor(g.run!.zone, g.run!.floor) : undefined);
    e.id = id;
    if (affix) e.setAffix(affix);
    e.maxHp = maxHp;
    e.hp = hp;
    e.scale = scale;
    e.model.root.scale.setScalar(scale);
    if (name === '#guard') e.name = tr('Gardien — {name}', { name: e.name });
    e.remote = true;
    e.netPos.copy(e.pos);
    e.netYaw = e.yaw;
    if (spawned) {
      e.spawnT = 0.5;
      e.active = true;
    }
    g.enemies.push(e);
    g.scene.add(e.model.root);
    if (kind === 'boss') {
      g.boss = e;
      g.bossAlive = true;
    }
  }

  /** Gestes de l'arme à envoyer : [arme (+16 akimbo), durée de rechargement, tirs, tirs main gauche, coups de mêlée, capacités]. */
  private gestures(): number[] {
    const g = this.g;
    const vm = g.viewModel;
    const w = g.arsenal?.weapon;
    const kind = Math.max(0, WEAPON_KINDS.indexOf(w?.kind as string));
    const ak = (w as { akimbo?: boolean } | undefined)?.akimbo ? 16 : 0;
    return [kind + ak, vm && vm.reloading ? r2(vm.reloadDuration) : 0, vm?.fireCount ?? 0, vm?.fireCount2 ?? 0, vm?.meleeCount ?? 0, vm?.castCount ?? 0];
  }

  // ------------------------------------------------------------------ boucle
  update(dt: number) {
    if (!this.active || !this.g.run || !this.g.level) return;
    const g = this.g;
    const p = g.p;
    // mon état, 20 fois par seconde
    this.sendT -= dt;
    if (this.sendT <= 0) {
      this.sendT = 0.05;
      this.sendAll({ t: 'me', p: [r2(p.pos.x), r2(p.pos.y), r2(p.pos.z), r2(p.yaw), r2(p.pitch), r2(p.hp / g.stats.maxHp), this.downed ? 1 : 0, this.out ? 1 : 0, g.run!.floor, ...this.gestures()] });
    }
    // hôte : instantané du monde
    if (this.isHost) {
      this.snapT -= dt;
      if (this.snapT <= 0) {
        this.snapT = 0.066;
        this.sendSnap();
      }
      this.updateFlows(dt);
      this.checkWipe();
    }
    // avatars
    for (const o of this.players.values()) this.updateAvatar(o, dt);
    // invité : ennemis pilotés par l'hôte
    if (this.isGuest) for (const e of g.enemies) e.netUpdate(dt);
    this.updateRevive(dt);
    this.renderTeam();
  }

  /** Gestes d'un allié : mémorise l'arme et les compteurs ; updateAvatar rejoue ce qui a changé. */
  private applyGestures(p: NetPlayer, a: number[]) {
    const wk = WEAPON_KINDS[a[9] & 15] ?? 'rifle';
    const ak = !!(a[9] & 16);
    let f = p.fx;
    if (!f) f = p.fx = { wk, akimbo: ak, dirty: true, fire: a[11], fire2: a[12], melee: a[13], cast: a[14], reload: 0, nFire: a[11], nFire2: a[12], nMelee: a[13], nCast: a[14], nReload: 0 };
    if (f.wk !== wk || f.akimbo !== ak) {
      f.wk = wk;
      f.akimbo = ak;
      f.dirty = true;
    }
    f.nReload = a[10];
    f.nFire = a[11];
    f.nFire2 = a[12];
    f.nMelee = a[13];
    f.nCast = a[14];
  }

  private sendSnap() {
    const g = this.g;
    const e: number[] = [];
    for (const x of g.enemies) {
      const charge = x.attackT < 0.45 && x.hasLos ? Math.min(1, Math.max(0, 1 - x.attackT / 0.45)) : 0;
      const flags = (x.active ? 1 : 0) | (x.windup > 0 ? 2 : 0) | (x.dead ? 8 : 0) | (x.hidden ? 16 : 0);
      e.push(x.id, r2(x.pos.x), r2(x.pos.y), r2(x.pos.z), r2(x.yaw), Math.round(x.hp), flags, r2(charge));
    }
    this.sendAll({ t: 'snap', floor: g.run!.floor, e, boss: g.bossAlive ? 1 : 0 });
  }

  private applySnap(m: Msg) {
    const g = this.g;
    if (!g.run || m.floor !== g.run.floor) return;
    this.seenSnap++;
    const a = m.e as number[];
    const byId = new Map(g.enemies.map(e => [e.id, e]));
    for (let k = 0; k + 7 < a.length + 1; k += 8) {
      const e = byId.get(a[k]);
      if (!e) continue;
      e.netPos.set(a[k + 1], a[k + 2], a[k + 3]);
      e.netYaw = a[k + 4];
      const flags = a[k + 6];
      if (!e.dead) e.hp = a[k + 5];
      e.active = !!(flags & 1);
      e.windup = flags & 2 ? 1 : 0;
      e.hidden = !!(flags & 16);
      e.netCharge = a[k + 7];
      if (flags & 8 && !e.dead) {
        // mort sans élimination (sbires d'un boss vaincu…)
        e.takeHit(e.hp + 1);
      }
    }
  }

  /** Hôte : champs de navigation vers chaque invité (les ennemis visent le plus proche). */
  private updateFlows(dt: number) {
    const lvl = this.g.level!;
    for (const o of this.players.values()) {
      o.flowT -= dt;
      const { i, j } = worldToCell(o.pos.x, o.pos.z);
      const cell = j * lvl.w + i;
      if (o.floor === this.g.run!.floor && (cell !== o.flowCell || o.flowT <= 0)) {
        o.flowCell = cell;
        o.flowT = 0.5;
        o.flow = flowField(lvl, i, j, 40);
      }
    }
  }

  /** Hôte : cible d'un ennemi (joueur le plus proche, encore debout). */
  pickTarget(e: Enemy): NetPlayer | null {
    if (!this.isHost || !this.active) return null;
    const g = this.g;
    const floor = g.run!.floor;
    let best: NetPlayer | null = null;
    const meOk = !this.downed && !this.out && g.state !== 'transition';
    let bd = meOk ? e.pos.distanceTo(g.p.pos) : Infinity;
    const cur = e.netTarget;
    for (const o of this.players.values()) {
      if (o.downed || o.out || o.floor !== floor || !o.flow) continue;
      const d = e.pos.distanceTo(o.pos) * (o.id === cur ? 0.75 : 1);
      if (d < bd * (cur === 0 ? 0.75 : 1) || bd === Infinity) {
        bd = d;
        best = o;
      }
    }
    e.netTarget = best ? best.id : 0;
    if (best) best.eye.set(best.pos.x, best.pos.y + EYE, best.pos.z);
    return best;
  }

  // ------------------------------------------------------------------ avatars
  private makeAvatar(o: NetPlayer): Avatar {
    // tenue choisie au vestiaire par ce joueur
    let h = 7;
    for (const ch of o.name) h = (h * 31 + ch.charCodeAt(0)) % 9973;
    const model = buildAvatar(o.outfit, o.color, o.cls, { serial: `R-${String(1000 + (h % 9000)).padStart(4, '0')}` });
    const root = model.root;
    const body = model.body;
    const legs = model.legs;
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.label(o.name, o.color), depthTest: false, transparent: true }));
    tag.scale.set(1.6, 0.4, 1);
    tag.position.y = 2.25;
    tag.renderOrder = 10;
    root.add(tag);
    const downMark = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.label(tr('✚ À TERRE'), '#ff3355'), depthTest: false, transparent: true }));
    downMark.scale.set(1.8, 0.45, 1);
    downMark.position.y = 1.2;
    downMark.renderOrder = 10;
    downMark.visible = false;
    root.add(downMark);
    this.g.scene.add(root);
    return { model, root, body, legs, tag, downMark };
  }

  private label(text: string, color: string) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const x = c.getContext('2d')!;
    x.font = 'bold 30px system-ui, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineWidth = 6;
    x.strokeStyle = 'rgba(0,0,0,0.8)';
    x.strokeText(text, 128, 32);
    x.fillStyle = color;
    x.fillText(text, 128, 32);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  private removeAvatar(o: NetPlayer) {
    if (!o.avatar) return;
    this.g.scene.remove(o.avatar.root);
    o.avatar.root.traverse(obj => {
      const m = obj as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.Material & { map?: THREE.Texture };
      mat?.map?.dispose();
      mat?.dispose();
    });
    o.avatar = null;
  }

  private updateAvatar(o: NetPlayer, dt: number) {
    const g = this.g;
    const here = o.floor === g.run!.floor;
    if (!o.avatar) {
      o.avatar = this.makeAvatar(o);
      if (o.fx) o.fx.dirty = true;
      o.pos.copy(o.net);
    }
    const a = o.avatar;
    a.root.visible = here && !o.out;
    if (!here) return;
    const f = o.fx;
    if (f) {
      const m = a.model;
      if (f.dirty) {
        f.dirty = false;
        m.setWeapon(f.wk, f.akimbo);
      }
      if (f.nFire !== f.fire) {
        f.fire = f.nFire;
        o.shotT = 0.8;
        m.recoil(0);
      }
      if (f.nFire2 !== f.fire2) {
        f.fire2 = f.nFire2;
        o.shotT = 0.8;
        m.recoil(1);
      }
      if (f.nMelee !== f.melee) {
        f.melee = f.nMelee;
        m.melee();
      }
      if (f.nCast !== f.cast) {
        f.cast = f.nCast;
        m.cast();
      }
      if (f.nReload > 0 && f.reload === 0) m.reload(f.nReload);
      f.reload = f.nReload;
    }
    const k = Math.min(1, dt * 14);
    const prev = o.pos.clone();
    if (o.pos.distanceToSquared(o.net) > 100) o.pos.copy(o.net);
    else o.pos.lerp(o.net, k);
    let dy = o.netYaw - o.yaw;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    o.yaw += dy * k;
    const speed = dt > 0 ? prev.distanceTo(o.pos) / dt : 0;
    a.root.position.copy(o.pos);
    a.root.rotation.y = o.yaw + Math.PI;
    // foulée, saut, épaulé quand il tire, à terre
    const airborne = o.pos.y > 0.25 && Math.abs(o.net.y - o.pos.y) > 0.01;
    a.model.animate(dt, { speed: Math.min(9, speed), air: airborne, aim: (o.shotT ?? 0) > 0 ? 1 : 0, downed: o.downed });
    if (o.shotT) o.shotT = Math.max(0, o.shotT - dt);
    a.downMark.visible = o.downed;
    if (o.downed) a.downMark.material.opacity = 0.6 + 0.4 * Math.sin(g.time * 6);
  }

  /** Repères de carte des alliés. */
  mapMarks() {
    const out: { x: number; z: number; color: string }[] = [];
    if (!this.active || !this.g.run) return out;
    for (const o of this.players.values()) if (o.floor === this.g.run.floor && !o.out) out.push({ x: o.pos.x, z: o.pos.z, color: o.downed ? '#ff3355' : o.color });
    return out;
  }

  // ------------------------------------------------------------------ combat partagé
  /** Invité : un coup porté à un ennemi (dégâts déjà multipliés par mes statistiques). */
  sendHit(e: Enemy, dmg: number, crit: boolean, head: boolean, point: THREE.Vector3) {
    this.send(0, { t: 'hit', id: e.id, d: Math.round(dmg * 10) / 10, c: crit ? 1 : 0, h: head ? 1 : 0, p: [r2(point.x), r2(point.y), r2(point.z)] });
  }

  /** Hôte : élimination confirmée. */
  onKill(e: Enemy) {
    if (this.isHost && this.active) this.sendAll({ t: 'kill', id: e.id });
  }

  onVanish(e: Enemy) {
    if (this.isHost && this.active) this.sendAll({ t: 'vanish', id: e.id });
  }

  /** Hôte : un tir ennemi, rejoué par chaque joueur (seul le joueur visé est poursuivi). */
  onEnemyShot(from: THREE.Vector3, dir: THREE.Vector3, speed: number, dmg: number, color: string, size: number, homing: number, owner: string, target: number) {
    if (!this.isHost || !this.active) return;
    this.sendAll({ t: 'proj', floor: this.g.run!.floor, a: [r2(from.x), r2(from.y), r2(from.z), r2(dir.x), r2(dir.y), r2(dir.z), r2(speed), r2(dmg), r2(size), r2(homing)], c: color, o: owner, tg: target });
  }

  onHazard(kind: 'blast' | 'pool' | 'wave', x: number, z: number, radius: number, t: number, dmg: number, color: string, source: string) {
    if (!this.isHost || !this.active) return;
    this.sendAll({ t: 'haz', floor: this.g.run!.floor, k: kind, a: [r2(x), r2(z), r2(radius), r2(t), r2(dmg)], c: color, s: source });
  }

  onBeam(a: THREE.Vector3, b: THREE.Vector3, color: string, width: number, life: number) {
    if (!this.isHost || !this.active) return;
    this.sendAll({ t: 'beam', a: [r2(a.x), r2(a.y), r2(a.z), r2(b.x), r2(b.y), r2(b.z), width, life], c: color });
  }

  onBossPhase(name: string, phase: number) {
    if (this.isHost && this.active) this.sendAll({ t: 'phase', n: name, p: phase });
  }

  /** Projection d'un invité (charge ennemie). */
  knock(target: number, vx: number, vz: number) {
    this.send(target, { t: 'knock', v: [r2(vx), r2(vz)] });
  }

  /** Dégâts infligés par l'hôte à un invité (corps à corps, tir instantané, onde de choc). */
  hurt(target: number, dmg: number, from: THREE.Vector3 | null, source: string) {
    this.send(target, { t: 'hurt', d: r2(dmg), x: from ? r2(from.x) : undefined, z: from ? r2(from.z) : undefined, s: source });
  }

  /** Mes tirs, montrés aux autres (tracé limité à ~12 par seconde). */
  onLocalShot(from: THREE.Vector3, to: THREE.Vector3, color: string) {
    if (!this.active) return;
    const now = performance.now();
    if (now - this.shotT < 80) return;
    this.shotT = now;
    this.sendAll({ t: 'shot', a: [r2(from.x), r2(from.y), r2(from.z), r2(to.x), r2(to.y), r2(to.z)], c: color });
  }

  onArtifactTaken(x: number, z: number) {
    if (this.active) this.sendAll({ t: 'artifact', x: r2(x), z: r2(z) });
  }

  private removeArtifactNear(x: number, z: number) {
    const g = this.g;
    for (let k = g.pickups.length - 1; k >= 0; k--) {
      const pk = g.pickups[k];
      if (pk.kind === 'artifact' && Math.hypot(pk.x - x, pk.z - z) < 2.5) {
        g.scene.remove(pk.mesh);
        g.pickups.splice(k, 1);
        g.hud.notify(tr('Un allié a récupéré l\'artefact'), '#ffd166', 2.5);
      }
    }
  }

  // ------------------------------------------------------------------ ascenseur
  /** Un joueur atteint l'ascenseur : tout le groupe descend. */
  reachExit() {
    if (this.isHost) this.requestNext();
    else if (performance.now() - this.exitAsked > 2000) {
      this.exitAsked = performance.now();
      this.send(0, { t: 'exit' });
    }
  }

  private requestNext() {
    if (this.nextSent) return;
    this.nextSent = true;
    this.sendAll({ t: 'next' });
    this.startElevator();
  }

  private startElevator() {
    const g = this.g;
    if (!g.run || g.state === 'transition' || g.state === 'choice') return;
    g.hud.notify(g.level?.exitDoor ? tr('Le groupe passe la porte') : tr('Le groupe prend l\'ascenseur'), '#3dff8b', 2);
    g.beginElevator();
  }

  // ------------------------------------------------------------------ à terre / réanimation
  /** Mes PV tombent à 0 : à terre au lieu de mourir, si des alliés peuvent me relever. */
  goDown() {
    const g = this.g;
    this.downed = true;
    this.bleedT = BLEED_TIME;
    g.p.hp = 0;
    g.input.mouseDown = false;
    g.hud.banner(tr('À TERRE'), tr('Un allié peut vous relever'), 2.5);
    audio.play('shieldBreak');
    this.sendT = 0;
  }

  private revived(by: string) {
    const g = this.g;
    if (!this.downed) return;
    this.downed = this.out = false;
    g.p.hp = g.stats.maxHp * 0.35;
    g.p.invulnT = 2;
    g.hud.banner(tr('RELEVÉ'), tr('{by} vous a remis sur pied', { by }), 2);
    audio.play('levelup', 0.7);
    this.sendT = 0;
  }

  /** Caméra et minuterie quand je suis à terre (remplace le contrôle du joueur). */
  updateDowned(dt: number) {
    const g = this.g;
    const p = g.p;
    if (!this.out) {
      this.bleedT -= dt;
      if (this.bleedT <= 0) {
        this.out = true;
        g.hud.banner(tr('HORS SERVICE'), tr('Vous reviendrez à l\'étage suivant'), 3);
      }
    }
    const look = g.input.consumeLook();
    const sens = 0.0022 * g.meta.settings.sensitivity;
    p.yaw -= look.x * sens;
    p.pitch = Math.max(-1, Math.min(1, p.pitch - look.y * sens * (g.meta.settings.invertY ? -1 : 1)));
    g.camera.position.set(p.pos.x, p.pos.y + 0.45, p.pos.z);
    g.camera.rotation.set(p.pitch, p.yaw, 0.35);
  }

  private updateRevive(dt: number) {
    const g = this.g;
    const prompt = document.getElementById('prompt')!;
    if (this.downed || g.state !== 'playing') {
      this.reviveTarget = null;
      this.reviveT = 0;
      if (this.downed) {
        prompt.innerHTML = this.out ? tr('Hors service — retour à l\'étage suivant') : tr('À terre — {s} s pour être relevé', { s: Math.ceil(this.bleedT) });
        prompt.classList.add('show');
      }
      return;
    }
    let near: NetPlayer | null = null;
    for (const o of this.players.values())
      if (o.downed && !o.out && o.floor === g.run?.floor && Math.hypot(o.pos.x - g.p.pos.x, o.pos.z - g.p.pos.z) < REVIVE_RANGE) near = o;
    if (!near) {
      if (this.reviveTarget) prompt.classList.remove('show');
      this.reviveTarget = null;
      this.reviveT = 0;
      return;
    }
    const K = g.meta.settings.keys;
    const holding = g.input.down(K.interact) || g.input.wasPressed(K.interact, 'act:interact') || (g.input.touchMode && this.reviveT > 0) || (g.input.pad.active && this.reviveT > 0);
    if (this.reviveTarget !== near) {
      this.reviveTarget = near;
      this.reviveT = 0;
    }
    if (holding) this.reviveT += dt;
    const pct = Math.min(100, Math.round((this.reviveT / REVIVE_TIME) * 100));
    const key = g.input.touchMode ? '' : `<kbd>${keyName(K.interact)}</kbd> `;
    prompt.innerHTML = this.reviveT > 0 ? tr('Réanimation de {name}… {pct} %', { name: near.name, pct }) : key + tr('Relever {name}', { name: near.name });
    prompt.classList.add('show');
    const use = document.getElementById('t-use')!;
    use.classList.toggle('hidden', !g.input.touchMode);
    use.textContent = tr('Relever');
    if (this.reviveT >= REVIVE_TIME) {
      this.send(near.id, { t: 'revive', target: near.id });
      near.downed = false;
      this.reviveT = 0;
      this.reviveTarget = null;
      prompt.classList.remove('show');
      g.hud.notify(tr('Vous avez relevé <b>{name}</b>', { name: near.name }), '#3dff8b', 2);
      audio.play('pickup');
    }
  }

  /** Hôte : tout le groupe est à terre → fin de run pour tous. */
  private checkWipe() {
    const g = this.g;
    if (g.state !== 'playing' && g.state !== 'paused') return;
    if (!this.downed && !this.out) return;
    const floor = g.run!.floor;
    for (const o of this.players.values()) if (o.floor === floor && !o.downed && !o.out) return;
    this.sendAll({ t: 'wipe' });
    this.wipe();
  }

  private wipe() {
    const g = this.g;
    this.downed = this.out = false;
    g.p.hp = 0;
    g.state = 'dead';
    g.deadT = 1.8;
    g.hud.banner(tr('ÉQUIPE PERDUE'), tr('Tous les opérateurs sont à terre'), 2);
    g.input.releaseLock();
    g.fadeEl.classList.add('on');
  }

  // ------------------------------------------------------------------ interface
  private renderTeam() {
    if (!this.teamEl) this.teamEl = document.getElementById('team');
    const el = this.teamEl;
    if (!el) return;
    if (!this.active || !this.g.run) {
      el.classList.add('hidden');
      return;
    }
    el.classList.remove('hidden');
    const rows = [...this.players.values()].map(o => {
      const st = o.out ? tr('hors service') : o.downed ? tr('à terre') : o.floor !== this.g.run!.floor ? tr('en transit') : '';
      return `<div class="mate${o.downed || o.out ? ' down' : ''}" style="--c:${o.color}"><b>${o.name}</b><i style="width:${Math.round(Math.max(0, Math.min(1, o.hp)) * 100)}%"></i>${st ? `<small>${st}</small>` : ''}</div>`;
    });
    const html = rows.join('');
    if (el.innerHTML !== html) el.innerHTML = html;
  }
}
