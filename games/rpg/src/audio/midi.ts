import type { NoteEv, Sequence } from './sequence';
import type { Inst } from './synth';

/**
 * Lecture et écriture de fichiers MIDI standard (.mid, formats 0 et 1).
 * Les instruments General MIDI sont rendus par le synthé chiptune :
 * le canal 10 devient la batterie, les familles d'instruments choisissent un timbre.
 * Boucle : marqueurs texte « loopStart » / « loopEnd » s'ils existent, sinon le morceau entier.
 */

/** Famille General MIDI → timbre du synthé. */
export function programToInst(p: number): Inst {
  if (p === 81) return 'lead2';
  if (p >= 80 && p <= 87) return 'lead';
  if (p === 38 || p === 39) return 'bass2';
  if (p >= 32 && p <= 39) return 'bass';
  if (p >= 8 && p <= 15) return 'bell';
  if (p <= 7) return 'bell';
  if (p >= 24 && p <= 31) return 'arp';
  if (p >= 40 && p <= 55) return 'pad';
  if (p >= 88 && p <= 95) return 'pad';
  if (p >= 16 && p <= 23) return 'pad';
  if (p >= 56 && p <= 63) return 'lead2';
  if (p >= 64 && p <= 79) return 'lead';
  return 'lead2';
}

const INST_PROGRAM: Record<Inst, number> = {
  lead: 80, lead2: 81, arp: 24, pad: 89, bass: 33, bass2: 38, bell: 10, kick: 0, snare: 0, hat: 0, crash: 0,
};

function drumInst(note: number): Inst {
  if (note === 35 || note === 36 || (note >= 41 && note <= 50 && note % 2 === 1 && note !== 49)) return 'kick';
  if (note === 38 || note === 40 || note === 37 || note === 39) return 'snare';
  if (note === 49 || note === 57 || note === 52 || note === 55 || note === 51 || note === 59) return 'crash';
  return 'hat';
}

class Reader {
  pos = 0;
  constructor(readonly b: Uint8Array) {}
  u8(): number {
    if (this.pos >= this.b.length) throw new Error('Fichier MIDI tronqué');
    return this.b[this.pos++];
  }
  u16(): number {
    return (this.u8() << 8) | this.u8();
  }
  u32(): number {
    return ((this.u8() << 24) | (this.u8() << 16) | (this.u8() << 8) | this.u8()) >>> 0;
  }
  vlq(): number {
    let v = 0;
    for (let i = 0; i < 4; i++) {
      const c = this.u8();
      v = (v << 7) | (c & 0x7f);
      if (!(c & 0x80)) return v;
    }
    return v;
  }
  str(n: number): string {
    let s = '';
    for (let i = 0; i < n; i++) s += String.fromCharCode(this.u8());
    return s;
  }
}

interface RawEv {
  tick: number;
  order: number;
  kind: 'on' | 'off' | 'tempo' | 'prog' | 'cc' | 'marker' | 'end';
  ch: number;
  a: number;
  b: number;
  text?: string;
}

export function parseMidi(buf: ArrayBuffer, name = 'MIDI'): Sequence {
  const r = new Reader(new Uint8Array(buf));
  if (r.str(4) !== 'MThd') throw new Error('Ce n’est pas un fichier MIDI');
  const hlen = r.u32();
  const format = r.u16();
  const ntrks = r.u16();
  const division = r.u16();
  r.pos += hlen - 6;
  if (format > 1) throw new Error('Format MIDI 2 non pris en charge');
  const smpte = (division & 0x8000) !== 0;
  const tpq = smpte ? 0 : division;
  const secPerTickSmpte = smpte ? 1 / (-((division >> 8) << 24 >> 24) * (division & 0xff)) : 0;

  const evs: RawEv[] = [];
  let order = 0;
  for (let t = 0; t < ntrks && r.pos < r.b.length; t++) {
    const id = r.str(4);
    const len = r.u32();
    const end = r.pos + len;
    if (id !== 'MTrk') {
      r.pos = end;
      continue;
    }
    let tick = 0;
    let status = 0;
    while (r.pos < end) {
      tick += r.vlq();
      let st = r.b[r.pos];
      if (st & 0x80) r.pos++;
      else st = status; // statut courant
      if (st === 0xff) {
        const type = r.u8();
        const l = r.vlq();
        if (type === 0x51 && l === 3) evs.push({ tick, order: order++, kind: 'tempo', ch: 0, a: (r.u8() << 16) | (r.u8() << 8) | r.u8(), b: 0 });
        else if (type === 0x01 || type === 0x06) evs.push({ tick, order: order++, kind: 'marker', ch: 0, a: 0, b: 0, text: r.str(l) });
        else {
          if (type === 0x2f) evs.push({ tick, order: order++, kind: 'end', ch: 0, a: 0, b: 0 });
          r.pos += l;
        }
        continue;
      }
      if (st === 0xf0 || st === 0xf7) {
        const l = r.vlq(); // (lire la longueur avant de déplacer la position)
        r.pos += l;
        continue;
      }
      status = st;
      const type = st & 0xf0;
      const ch = st & 0x0f;
      const a = r.u8();
      const b = type === 0xc0 || type === 0xd0 ? 0 : r.u8();
      if (type === 0x90 && b > 0) evs.push({ tick, order: order++, kind: 'on', ch, a, b });
      else if (type === 0x80 || (type === 0x90 && b === 0)) evs.push({ tick, order: order++, kind: 'off', ch, a, b });
      else if (type === 0xc0) evs.push({ tick, order: order++, kind: 'prog', ch, a, b });
      else if (type === 0xb0) evs.push({ tick, order: order++, kind: 'cc', ch, a, b });
    }
    r.pos = end;
  }
  evs.sort((x, y) => x.tick - y.tick || x.order - y.order);

  // tempo : conversion ticks → secondes
  let usPerQ = 500000;
  let lastTick = 0;
  let lastSec = 0;
  let firstTempo = 0;
  const toSec = (tick: number) => (smpte ? tick * secPerTickSmpte : lastSec + ((tick - lastTick) * usPerQ) / 1e6 / tpq);

  const prog = new Array(16).fill(0);
  const vol = new Array(16).fill(100);
  const expr = new Array(16).fill(127);
  const pan = new Array(16).fill(64);
  const open = new Map<string, NoteEv & { start: number }>();
  const notes: NoteEv[] = [];
  let loopStart: number | undefined;
  let loopEnd: number | undefined;
  let endSec = 0;
  for (const e of evs) {
    const sec = toSec(e.tick);
    switch (e.kind) {
      case 'tempo':
        lastSec = sec;
        lastTick = e.tick;
        usPerQ = e.a || 500000;
        if (!firstTempo) firstTempo = usPerQ;
        break;
      case 'prog':
        prog[e.ch] = e.a;
        break;
      case 'cc':
        if (e.a === 7) vol[e.ch] = e.b;
        if (e.a === 11) expr[e.ch] = e.b;
        if (e.a === 10) pan[e.ch] = e.b;
        break;
      case 'marker': {
        const tx = (e.text ?? '').toLowerCase().replace(/\s/g, '');
        if (tx === 'loopstart' || tx === 'loop') loopStart = sec;
        if (tx === 'loopend') loopEnd = sec;
        break;
      }
      case 'on': {
        const drums = e.ch === 9;
        if (!drums && (e.a < 21 || e.a > 108)) break;
        const inst = drums ? drumInst(e.a) : programToInst(prog[e.ch]);
        const vel = (e.b / 127) * (vol[e.ch] / 127) * (expr[e.ch] / 127) * 1.1;
        const ev = { t: sec, dur: drums ? 0.1 : 0, midi: e.a, inst, vel: Math.min(1, vel), pan: (pan[e.ch] - 64) / 80, start: sec };
        const key = `${e.ch}:${e.a}`;
        const prev = open.get(key);
        if (prev) prev.dur = Math.max(0.03, sec - prev.start);
        open.set(key, ev);
        notes.push(ev);
        break;
      }
      case 'off': {
        const key = `${e.ch}:${e.a}`;
        const n = open.get(key);
        if (n) {
          if (n.dur === 0 || e.ch !== 9) n.dur = Math.max(0.03, sec - n.start);
          open.delete(key);
        }
        break;
      }
      case 'end':
        endSec = Math.max(endSec, sec);
        break;
    }
  }
  for (const n of open.values()) if (!n.dur) n.dur = 0.5;
  const lastNote = notes.reduce((m, n) => Math.max(m, n.t + n.dur), 0);
  const length = loopEnd ?? Math.max(lastNote, endSec);
  const events = notes.filter((n) => n.t < length).map(({ t, dur, midi, inst, vel, pan }) => ({ t, dur, midi, inst, vel, pan }));
  if (events.length === 0) throw new Error('Aucune note dans ce fichier MIDI');
  return { name, events, length, loop: true, loopStart: loopStart && loopStart < length ? loopStart : 0, bpm: firstTempo ? 60e6 / firstTempo : 120 };
}

// ------------------------------------------------------------ Écriture

function vlq(n: number): number[] {
  const out = [n & 0x7f];
  n >>= 7;
  while (n > 0) {
    out.unshift((n & 0x7f) | 0x80);
    n >>= 7;
  }
  return out;
}

function chunk(id: string, data: number[]): number[] {
  const len = data.length;
  return [...[...id].map((c) => c.charCodeAt(0)), (len >>> 24) & 255, (len >>> 16) & 255, (len >>> 8) & 255, len & 255, ...data];
}

/** Exporte une séquence en fichier MIDI (format 1, 480 ticks par noire). */
export function encodeMidi(seq: Sequence): Uint8Array<ArrayBuffer> {
  const tpq = 480;
  const bpm = seq.bpm ?? 120;
  const tick = (s: number) => Math.round((s * bpm * tpq) / 60);
  const tracks: number[][] = [];
  // piste 0 : tempo et marqueurs de boucle
  const us = Math.round(60e6 / bpm);
  const t0: number[] = [0, 0xff, 0x51, 3, (us >> 16) & 255, (us >> 8) & 255, us & 255];
  const text = (dt: number, s: string) => [...vlq(dt), 0xff, 0x06, s.length, ...[...s].map((c) => c.charCodeAt(0))];
  const trackName = [...seq.name].map((c) => c.charCodeAt(0) & 0x7f);
  t0.push(0, 0xff, 0x03, trackName.length, ...trackName);
  if (seq.loop) {
    t0.push(...text(tick(seq.loopStart ?? 0), 'loopStart'));
    t0.push(...text(tick(seq.length) - tick(seq.loopStart ?? 0), 'loopEnd'));
  }
  t0.push(0, 0xff, 0x2f, 0);
  tracks.push(t0);
  // une piste par timbre
  const byInst = new Map<string, NoteEv[]>();
  for (const e of seq.events) {
    const drums = e.inst === 'kick' || e.inst === 'snare' || e.inst === 'hat' || e.inst === 'crash';
    const k = drums ? 'drums' : e.inst;
    if (!byInst.has(k)) byInst.set(k, []);
    byInst.get(k)!.push(e);
  }
  let ch = 0;
  for (const [k, list] of byInst) {
    const channel = k === 'drums' ? 9 : ch++;
    if (ch === 9) ch++;
    const msgs: Array<{ t: number; d: number[] }> = [];
    if (k !== 'drums') msgs.push({ t: 0, d: [0xc0 | channel, INST_PROGRAM[k as Inst]] });
    for (const e of list) {
      const v = Math.max(1, Math.min(127, Math.round(e.vel * 110)));
      msgs.push({ t: tick(e.t), d: [0x90 | channel, e.midi, v] });
      msgs.push({ t: tick(e.t + e.dur) - 1, d: [0x80 | channel, e.midi, 0] });
    }
    // à tick égal : changement d'instrument, puis fins de notes, puis débuts
    const rank = (d: number[]) => ((d[0] & 0xf0) === 0xc0 ? 0 : (d[0] & 0xf0) === 0x80 ? 1 : 2);
    msgs.sort((a, b) => a.t - b.t || rank(a.d) - rank(b.d));
    const data: number[] = [];
    let last = 0;
    for (const m of msgs) {
      const t = Math.max(last, m.t);
      data.push(...vlq(t - last), ...m.d);
      last = t;
    }
    data.push(...vlq(Math.max(0, tick(seq.length) - last)), 0xff, 0x2f, 0);
    tracks.push(data);
  }
  const header = chunk('MThd', [0, 1, 0, tracks.length, (tpq >> 8) & 255, tpq & 255]);
  return new Uint8Array([...header, ...tracks.flatMap((t) => chunk('MTrk', t))]);
}
