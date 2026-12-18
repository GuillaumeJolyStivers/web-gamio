import { tr } from './i18n';
// Client du serveur de mise en relation (games/roguelite/server) : salons à code court,
// partie rapide, transport des codes WebRTC et relais de secours.
// Le jeu reste en pair-à-pair : le serveur ne sert qu'à se trouver et à établir la liaison.

/** Serveur de coopération (Tailscale Funnel, voir server/deploy/README.md). `?coop=URL` le remplace, `?coop=off` le coupe. */
export const COOP_SERVER_DEFAULT = 'wss://choixfilm.tail8aea5e.ts.net/neant';

export function coopServerUrl(): string | null {
  const p = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('coop') : null;
  if (p === 'off') return null;
  return p || COOP_SERVER_DEFAULT;
}

/** Test : `?coopforce=relay` saute la connexion directe et passe tout de suite par le relais. */
export const forceRelay = () => typeof location !== 'undefined' && new URLSearchParams(location.search).get('coopforce') === 'relay';

export type SrvMsg = { t: string; [k: string]: unknown };
export interface SrvStats {
  online: number;
  rooms: number;
  searching: number;
}

/** Liaison de jeu (pair-à-pair ou relayée) : même interface que PeerLink. */
export interface Link {
  open: boolean;
  onMessage: (msg: unknown) => void;
  onOpen: () => void;
  onClose: () => void;
  send(msg: unknown): void;
  close(): void;
}

export class MatchServer {
  private ws: WebSocket | null = null;
  id = '';
  stats: SrvStats = { online: 0, rooms: 0, searching: 0 };
  private handlers = new Set<(m: SrvMsg) => void>();
  onDrop: () => void = () => {};
  private pingT = 0;

  constructor(readonly url: string) {}

  get connected() {
    return !!this.ws && this.ws.readyState === WebSocket.OPEN && !!this.id;
  }

  connect(timeout = 6000): Promise<void> {
    if (this.connected) return Promise.resolve();
    return new Promise((resolve, reject) => {
      let ws: WebSocket;
      try {
        ws = new WebSocket(this.url);
      } catch (err) {
        reject(err);
        return;
      }
      this.ws = ws;
      const t = window.setTimeout(() => {
        ws.close();
        reject(new Error(tr('Serveur injoignable')));
      }, timeout);
      ws.onmessage = ev => {
        let m: SrvMsg;
        try {
          m = JSON.parse(ev.data as string) as SrvMsg;
        } catch {
          return;
        }
        if (m.t === 'hello') {
          this.id = String(m.id);
          window.clearTimeout(t);
          resolve();
        }
        if ('online' in m) this.stats = { online: Number(m.online) || 0, rooms: Number(m.rooms) || 0, searching: Number(m.searching) || 0 };
        for (const h of [...this.handlers]) h(m);
      };
      ws.onerror = () => {
        window.clearTimeout(t);
        reject(new Error(tr('Serveur injoignable')));
      };
      ws.onclose = () => {
        window.clearTimeout(t);
        window.clearInterval(this.pingT);
        const was = this.id;
        this.ws = null;
        this.id = '';
        if (was) this.onDrop();
      };
      // garde la connexion vivante derrière les proxys et rafraîchit le nombre de joueurs
      this.pingT = window.setInterval(() => this.send({ t: 'ping' }), 20000);
    });
  }

  on(fn: (m: SrvMsg) => void) {
    this.handlers.add(fn);
    return () => this.handlers.delete(fn);
  }

  /** Attend un message parmi `types` (le premier arrivé), ou une erreur du serveur. */
  wait(types: string[], timeout = 8000): Promise<SrvMsg> {
    return new Promise((resolve, reject) => {
      const off = this.on(m => {
        if (types.includes(m.t)) {
          done();
          resolve(m);
        } else if (m.t === 'error') {
          done();
          reject(new Error(String(m.msg ?? tr('Erreur du serveur'))));
        }
      });
      const t = window.setTimeout(() => {
        done();
        reject(new Error(tr('Pas de réponse du serveur')));
      }, timeout);
      const done = () => {
        off();
        window.clearTimeout(t);
      };
    });
  }

  send(m: SrvMsg) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m));
  }

  close() {
    window.clearInterval(this.pingT);
    this.id = '';
    this.ws?.close();
    this.ws = null;
  }
}

/** Liaison de secours : les messages de jeu passent par le serveur (connexion directe impossible). */
export class RelayLink implements Link {
  open = false;
  relayed = true;
  onMessage: (msg: unknown) => void = () => {};
  onOpen: () => void = () => {};
  onClose: () => void = () => {};
  private closed = false;

  constructor(
    private srv: MatchServer,
    readonly peer: string,
  ) {}

  /** À appeler une fois les gestionnaires posés. */
  start() {
    if (this.closed || this.open) return;
    this.open = true;
    this.onOpen();
  }

  deliver(data: unknown) {
    if (this.open) this.onMessage(data);
  }

  send(msg: unknown) {
    if (this.open) this.srv.send({ t: 'relay', to: this.peer, data: msg });
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    const was = this.open;
    this.open = false;
    if (was) this.onClose();
  }
}
