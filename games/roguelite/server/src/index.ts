// Point d'entrée : WebSocket de mise en relation + /health, sur un seul port.
// En production, Tailscale Funnel fait le HTTPS devant (voir deploy/README.md).
import { randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage } from 'node:http';

import { WebSocketServer, type WebSocket } from 'ws';

import { Lobby, type Client } from './lobby.ts';

const port = Number(process.env.PORT ?? 8788);
const host = process.env.HOST ?? '127.0.0.1';
/** Sites autorisés (en-tête Origin). Le jeu est servi par GitHub Pages. */
const origins = (process.env.ALLOWED_ORIGINS ?? 'https://guillaumejolystivers.github.io')
  .split(',')
  .map(s => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);
const MAX_CLIENTS = 2000;
const MAX_PER_IP = 12;
/** Débit par connexion (jetons) : le relais de secours envoie ~40 messages/s par invité. */
const RATE = 200;
const BURST = 400;

export function createCoopServer(opts: { origins?: string[] } = {}) {
  const allowed = opts.origins ?? origins;
  const lobby = new Lobby();
  const perIp = new Map<string, number>();

  const server = createServer((req, res) => {
    const url = (req.url ?? '/').split('?')[0];
    if (url.endsWith('/health')) {
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      res.end(JSON.stringify({ ok: true, ...lobby.stats() }));
      return;
    }
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('NÉANT//PROTOCOLE — serveur de coopération (WebSocket uniquement)');
  });

  const okOrigin = (req: IncomingMessage) => {
    const o = (req.headers.origin ?? '').replace(/\/+$/, '');
    return allowed.includes('*') || allowed.includes(o);
  };
  const ipOf = (req: IncomingMessage) =>
    String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || req.socket.remoteAddress || '?';

  const wss = new WebSocketServer({
    server,
    maxPayload: 96 * 1024,
    perMessageDeflate: false,
    verifyClient: ({ req }: { req: IncomingMessage }) => okOrigin(req) && lobby.clients.size < MAX_CLIENTS && (perIp.get(ipOf(req)) ?? 0) < MAX_PER_IP,
  });

  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    const ip = ipOf(req);
    perIp.set(ip, (perIp.get(ip) ?? 0) + 1);
    let tokens = BURST;
    let last = Date.now();
    let alive = true;
    const client: Client = {
      id: randomUUID().slice(0, 8),
      room: null,
      misses: [],
      send(msg) {
        if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
      },
    };
    lobby.connect(client);
    ws.on('pong', () => (alive = true));
    (ws as WebSocket & { check?: () => boolean }).check = () => {
      if (!alive) return false;
      alive = false;
      ws.ping();
      return true;
    };
    ws.on('message', (raw, isBinary) => {
      const t = Date.now();
      tokens = Math.min(BURST, tokens + ((t - last) / 1000) * RATE);
      last = t;
      if (tokens < 1) return; // trop de messages : ignoré
      tokens--;
      if (isBinary) return;
      let msg: unknown;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object' || typeof (msg as { t?: unknown }).t !== 'string') return;
      lobby.handle(client, msg as Parameters<Lobby['handle']>[1]);
    });
    ws.on('close', () => {
      lobby.disconnect(client);
      const n = (perIp.get(ip) ?? 1) - 1;
      if (n > 0) perIp.set(ip, n);
      else perIp.delete(ip);
    });
  });

  // connexions mortes (onglet fermé sans au revoir) et salons trop vieux
  const timer = setInterval(() => {
    for (const ws of wss.clients) {
      const w = ws as WebSocket & { check?: () => boolean };
      if (w.check && !w.check()) ws.terminate();
    }
    lobby.sweep();
  }, 30_000);
  timer.unref();

  return {
    server,
    lobby,
    close: () =>
      new Promise<void>(resolve => {
        clearInterval(timer);
        for (const ws of wss.clients) ws.terminate();
        wss.close(() => server.close(() => resolve()));
      }),
  };
}

// lancement direct (pas lors des tests, qui importent createCoopServer)
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop() ?? '')) {
  const app = createCoopServer();
  app.server.listen(port, host, () => {
    console.log(`Coopération NÉANT//PROTOCOLE prête sur ${host}:${port} (origines : ${origins.join(', ')})`);
  });
  for (const sig of ['SIGINT', 'SIGTERM'] as const) process.on(sig, () => app.close().then(() => process.exit(0)));
}
