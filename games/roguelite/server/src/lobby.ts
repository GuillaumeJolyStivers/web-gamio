// Mise en relation de la coopération de NÉANT//PROTOCOLE.
//
// Le jeu se joue en pair-à-pair (WebRTC) : ce serveur ne fait que mettre les joueurs en contact.
//   - Partie privée : l'hôte ouvre un salon et reçoit un code court (ex. K7F-3QX) ; ses amis le tapent.
//   - Partie rapide : on rejoint un salon public de la même zone, de niveau proche ; s'il n'y en a
//     pas, on devient l'hôte d'un salon public que les suivants rejoindront.
//   - Signalisation : les codes de connexion WebRTC (déjà produits par le jeu) passent par ici au
//     lieu d'être copiés à la main.
//   - Relais de secours : si la connexion directe échoue (certains réseaux mobiles), les messages
//     de jeu transitent par le serveur, entre membres du même salon uniquement.
//
// Rien n'est stocké : tout vit en mémoire, le temps du salon. Aucun pseudo, aucun compte.

import { randomInt } from 'node:crypto';

export const MAX_PLAYERS = 4;
/** Alphabet des codes : sans 0/O, 1/I/L, pour se dicter sans erreur. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const ZONES = new Set(['station', 'colonie', 'ruche', 'cite']);
/** Un salon vit au plus 3 h, et 10 min sans hôte. */
const ROOM_TTL = 3 * 3600_000;
/** Messages de signalisation : quelques kilo-octets (description de session compressée). */
const MAX_SIGNAL = 24_000;

export interface Client {
  id: string;
  send(msg: object): void;
  room: Room | null;
  /** Échecs de « join » récents (anti-devinette des codes). */
  misses: number[];
}

export interface Room {
  code: string;
  host: Client;
  guests: Map<string, Client>;
  open: boolean; // public (partie rapide)
  locked: boolean; // run lancée : plus personne n'entre
  zone: string;
  level: number;
  created: number;
}

type In =
  | { t: 'host'; public?: unknown; zone?: unknown; level?: unknown }
  | { t: 'join'; code?: unknown }
  | { t: 'quick'; zone?: unknown; level?: unknown }
  | { t: 'signal'; to?: unknown; data?: unknown }
  | { t: 'relay'; to?: unknown; data?: unknown }
  | { t: 'lock'; locked?: unknown }
  | { t: 'leave' }
  | { t: 'ping' };

export function normalizeCode(raw: unknown): string {
  return String(raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

export function formatCode(code: string) {
  return `${code.slice(0, 3)}-${code.slice(3)}`;
}

const lvl = (v: unknown) => Math.max(1, Math.min(999, Math.round(Number(v) || 1)));
const zoneOf = (v: unknown) => (typeof v === 'string' && ZONES.has(v) ? v : 'station');

export class Lobby {
  rooms = new Map<string, Room>();
  clients = new Set<Client>();

  private now: () => number;

  constructor(now: () => number = Date.now) {
    this.now = now;
  }

  connect(c: Client) {
    this.clients.add(c);
    c.send({ t: 'hello', id: c.id, ...this.stats() });
  }

  disconnect(c: Client) {
    this.leave(c);
    this.clients.delete(c);
  }

  stats() {
    let searching = 0;
    for (const r of this.rooms.values()) if (r.open && !r.locked && r.guests.size + 1 < MAX_PLAYERS) searching += 1 + r.guests.size;
    return { online: this.clients.size, rooms: this.rooms.size, searching };
  }

  handle(c: Client, msg: In) {
    switch (msg.t) {
      case 'host':
        return this.host(c, msg.public === true, zoneOf(msg.zone), lvl(msg.level));
      case 'join':
        return this.join(c, normalizeCode(msg.code));
      case 'quick':
        return this.quick(c, zoneOf(msg.zone), lvl(msg.level));
      case 'signal':
      case 'relay':
        return this.forward(c, msg.t, msg.to, msg.data);
      case 'lock':
        if (c.room && c.room.host === c) c.room.locked = msg.locked !== false;
        return;
      case 'leave':
        return this.leave(c);
      case 'ping':
        return c.send({ t: 'pong', ...this.stats() });
      default:
        c.send({ t: 'error', code: 'unknown', msg: 'Message inconnu' });
    }
  }

  private newCode() {
    for (;;) {
      let s = '';
      for (let k = 0; k < 6; k++) s += ALPHABET[randomInt(ALPHABET.length)];
      if (!this.rooms.has(s)) return s;
    }
  }

  host(c: Client, open: boolean, zone: string, level: number) {
    this.leave(c);
    const room: Room = { code: this.newCode(), host: c, guests: new Map(), open, locked: false, zone, level, created: this.now() };
    this.rooms.set(room.code, room);
    c.room = room;
    c.send({ t: 'hosted', code: formatCode(room.code), public: open, zone });
    return room;
  }

  join(c: Client, code: string) {
    const t = this.now();
    c.misses = c.misses.filter(m => t - m < 60_000);
    if (c.misses.length >= 8) return c.send({ t: 'error', code: 'slow', msg: 'Trop d\'essais : patientez une minute' });
    const room = this.rooms.get(code);
    if (!room) {
      c.misses.push(t);
      return c.send({ t: 'error', code: 'nocode', msg: 'Aucune partie avec ce code' });
    }
    if (room.host === c) return c.send({ t: 'error', code: 'self', msg: 'C\'est votre propre partie' });
    if (room.locked) return c.send({ t: 'error', code: 'locked', msg: 'La partie a déjà commencé' });
    if (room.guests.size + 1 >= MAX_PLAYERS) return c.send({ t: 'error', code: 'full', msg: 'Partie complète (4 joueurs)' });
    this.enter(c, room);
  }

  private enter(c: Client, room: Room) {
    this.leave(c);
    room.guests.set(c.id, c);
    c.room = room;
    c.send({ t: 'joined', code: formatCode(room.code), host: room.host.id, zone: room.zone, public: room.open });
    room.host.send({ t: 'guest', peer: c.id });
  }

  /** Partie rapide : salon public de la même zone et de niveau proche, sinon on en ouvre un. */
  quick(c: Client, zone: string, level: number) {
    this.leave(c);
    let best: Room | null = null;
    let bestScore = Infinity;
    for (const r of this.rooms.values()) {
      if (!r.open || r.locked || r.zone !== zone || r.guests.size + 1 >= MAX_PLAYERS) continue;
      const gap = Math.abs(r.level - level) / Math.max(10, Math.min(r.level, level));
      if (gap > 0.6) continue; // écart de niveau trop grand
      // plus le salon est rempli et le niveau proche, mieux c'est
      const score = gap - r.guests.size * 0.2;
      if (score < bestScore) {
        bestScore = score;
        best = r;
      }
    }
    if (best) return this.enter(c, best);
    this.host(c, true, zone, level);
  }

  private forward(c: Client, kind: 'signal' | 'relay', to: unknown, data: unknown) {
    const room = c.room;
    if (!room || typeof to !== 'string') return;
    const dest = room.host.id === to ? room.host : room.guests.get(to);
    // uniquement entre l'hôte et ses invités (jamais d'invité à invité : le jeu passe par l'hôte)
    if (!dest || dest === c || (dest !== room.host && c !== room.host)) return;
    if (kind === 'signal' && JSON.stringify(data ?? null).length > MAX_SIGNAL) return;
    dest.send({ t: kind, from: c.id, data });
  }

  leave(c: Client) {
    const room = c.room;
    if (!room) return;
    c.room = null;
    if (room.host === c) {
      this.rooms.delete(room.code);
      for (const g of room.guests.values()) {
        g.room = null;
        g.send({ t: 'closed', msg: 'L\'hôte a fermé la partie' });
      }
      room.guests.clear();
    } else {
      room.guests.delete(c.id);
      room.host.send({ t: 'left', peer: c.id });
    }
  }

  /** Ménage périodique : salons trop vieux. */
  sweep() {
    const t = this.now();
    for (const r of [...this.rooms.values()]) if (t - r.created > ROOM_TTL) this.leave(r.host);
  }
}
