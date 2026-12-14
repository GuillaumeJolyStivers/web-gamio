import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';

import { WebSocket } from 'ws';

import { createCoopServer } from '../src/index.ts';
import { Lobby, normalizeCode, type Client } from '../src/lobby.ts';

const ORIGIN = 'http://jeu.test';
let app: ReturnType<typeof createCoopServer>;
let url = '';

before(async () => {
  app = createCoopServer({ origins: [ORIGIN] });
  await new Promise<void>(r => app.server.listen(0, '127.0.0.1', r));
  url = `ws://127.0.0.1:${(app.server.address() as AddressInfo).port}`;
});
after(() => app.close());

/** Client de test : file des messages reçus, attente d'un type donné. */
async function client(origin = ORIGIN) {
  const ws = new WebSocket(url, { origin });
  const inbox: Record<string, unknown>[] = [];
  const waiters: [string, (m: Record<string, unknown>) => void][] = [];
  ws.on('message', raw => {
    const m = JSON.parse(raw.toString());
    const k = waiters.findIndex(([t]) => t === m.t);
    if (k >= 0) waiters.splice(k, 1)[0][1](m);
    else inbox.push(m);
  });
  await new Promise<void>((res, rej) => {
    ws.once('open', () => res());
    ws.once('error', rej);
  });
  const next = (t: string) =>
    new Promise<Record<string, unknown>>((res, rej) => {
      const k = inbox.findIndex(m => m.t === t);
      if (k >= 0) return res(inbox.splice(k, 1)[0]);
      waiters.push([t, res]);
      setTimeout(() => rej(new Error(`pas de « ${t} »`)), 2000);
    });
  const hello = await next('hello');
  return { ws, id: hello.id as string, next, send: (m: object) => ws.send(JSON.stringify(m)), close: () => ws.close() };
}

test('origine refusée', async () => {
  await assert.rejects(client('https://autre-site.example'));
});

test('partie privée : code, arrivée de l\'invité, signalisation et relais', async () => {
  const h = await client();
  h.send({ t: 'host', zone: 'ruche', level: 40 });
  const hosted = await h.next('hosted');
  assert.match(hosted.code as string, /^[A-Z2-9]{3}-[A-Z2-9]{3}$/);
  assert.equal(hosted.public, false);

  const g = await client();
  g.send({ t: 'join', code: (hosted.code as string).toLowerCase().replace('-', ' ') });
  const joined = await g.next('joined');
  assert.equal(joined.host, h.id);
  const arrival = await h.next('guest');
  assert.equal(arrival.peer, g.id);

  h.send({ t: 'signal', to: g.id, data: { offer: 'NPC1z.abc' } });
  assert.deepEqual((await g.next('signal')).data, { offer: 'NPC1z.abc' });
  g.send({ t: 'relay', to: h.id, data: { t: 'pos', x: 1 } });
  const r = await h.next('relay');
  assert.equal(r.from, g.id);
  assert.deepEqual(r.data, { t: 'pos', x: 1 });

  // partie lancée : plus personne n'entre
  h.send({ t: 'lock' });
  const late = await client();
  await new Promise(res => setTimeout(res, 50));
  late.send({ t: 'join', code: hosted.code });
  assert.equal((await late.next('error')).code, 'locked');

  // l'hôte part : l'invité est prévenu
  h.close();
  await g.next('closed');
  g.close();
  late.close();
});

test('code inconnu, puis trop d\'essais', async () => {
  const c = await client();
  for (let k = 0; k < 8; k++) {
    c.send({ t: 'join', code: 'ZZZ-ZZZ' });
    assert.equal((await c.next('error')).code, 'nocode');
  }
  c.send({ t: 'join', code: 'ZZZ-ZZZ' });
  assert.equal((await c.next('error')).code, 'slow');
  c.close();
});

test('partie rapide : le premier ouvre un salon public, le suivant le rejoint', async () => {
  const a = await client();
  a.send({ t: 'quick', zone: 'colonie', level: 70 });
  const hosted = await a.next('hosted');
  assert.equal(hosted.public, true);
  // niveau trop éloigné : nouveau salon
  const far = await client();
  far.send({ t: 'quick', zone: 'colonie', level: 5 });
  assert.equal((await far.next('hosted')).public, true);
  // autre zone : nouveau salon
  const other = await client();
  other.send({ t: 'quick', zone: 'cite', level: 70 });
  await other.next('hosted');
  // même zone, niveau proche : rejoint a
  const b = await client();
  b.send({ t: 'quick', zone: 'colonie', level: 82 });
  const joined = await b.next('joined');
  assert.equal(joined.host, a.id);
  assert.equal((await a.next('guest')).peer, b.id);
  for (const c of [a, far, other, b]) c.close();
});

test('salon complet à 4', () => {
  const lobby = new Lobby();
  const mk = (id: string) => {
    const out: Record<string, unknown>[] = [];
    const c: Client = { id, room: null, misses: [], send: m => out.push(m as Record<string, unknown>) };
    lobby.connect(c);
    return { c, out };
  };
  const h = mk('h');
  const room = lobby.host(h.c, false, 'station', 10);
  for (const id of ['a', 'b', 'c']) lobby.join(mk(id).c, room.code);
  assert.equal(room.guests.size, 3);
  const e = mk('e');
  lobby.join(e.c, room.code);
  assert.equal(e.out.at(-1)?.code, 'full');
  // un invité ne peut pas parler directement à un autre invité
  const [ga, gb] = [...room.guests.values()];
  const before = h.out.length;
  lobby.handle(ga, { t: 'relay', to: gb.id, data: 1 });
  assert.equal(h.out.length, before);
});

test('codes : saisie tolérante', () => {
  assert.equal(normalizeCode(' k7f-3qx '), 'K7F3QX');
  assert.equal(normalizeCode('K7F 3QX 99'), 'K7F3QX');
});
