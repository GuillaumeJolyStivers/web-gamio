import { audio } from '../core/audio';
import { settings } from '../core/storage';
import { parseMidi } from './midi';
import { compile, type Sequence } from './sequence';
import { SONGS } from './songs';
import { Synth } from './synth';

/**
 * Musique du jeu : un contexte (« village », « combat »…) → une séquence jouée en boucle.
 * Source, par ordre de priorité :
 *   1. un .mid importé par le joueur (Options → Musiques), gardé dans IndexedDB ;
 *   2. un .mid du jeu déclaré dans `music/tracks.json` (fichiers déposés dans `music/`) ;
 *   3. la composition intégrée (src/audio/songs.ts).
 * Les notes sont programmées un peu en avance sur l'horloge audio (lecture sans à-coups).
 */

const LOOKAHEAD = 0.25;
const TICK_MS = 40;

class Player {
  private idx = 0;
  /** Instant audio correspondant au début de la passe en cours. */
  private origin = 0;
  /** Passe 0 : depuis le début ; passes suivantes : depuis le début de boucle. */
  private pass = 0;
  readonly gain: GainNode;
  private synth: Synth;
  private timer = 0;
  stopped = false;

  constructor(
    private ctx: AudioContext,
    readonly seq: Sequence,
    out: AudioNode,
    fadeIn: number,
  ) {
    this.gain = ctx.createGain();
    // chaque morceau a son synthé (et son écho) branché sur son propre volume : fondus enchaînés propres
    this.synth = new Synth(ctx, this.gain);
    this.gain.gain.setValueAtTime(fadeIn > 0 ? 0 : 1, ctx.currentTime);
    if (fadeIn > 0) this.gain.gain.linearRampToValueAtTime(1, ctx.currentTime + fadeIn);
    this.gain.connect(out);
    this.origin = ctx.currentTime + 0.08;
    this.timer = window.setInterval(() => this.pump(), TICK_MS);
    this.pump();
  }

  private get loopStart(): number {
    return this.seq.loopStart ?? 0;
  }

  private timeOf(t: number): number {
    return this.pass === 0 ? this.origin + t : this.origin + (t - this.loopStart);
  }

  private pump(): void {
    if (this.stopped) return;
    const until = this.ctx.currentTime + LOOKAHEAD;
    const ev = this.seq.events;
    for (let guard = 0; guard < 400; guard++) {
      if (this.idx >= ev.length) {
        const passEnd = this.timeOf(this.seq.length);
        if (!this.seq.loop) {
          this.stop(0.5, passEnd - this.ctx.currentTime);
          return;
        }
        if (passEnd > until) return; // on attend d'approcher la fin de passe
        this.origin = passEnd;
        this.pass++;
        this.idx = ev.findIndex((e) => e.t >= this.loopStart - 1e-6);
        if (this.idx < 0) return;
        continue;
      }
      const e = ev[this.idx];
      const t = this.timeOf(e.t);
      if (t > until) return;
      if (t >= this.ctx.currentTime - 0.02) this.synth.note(Math.max(t, this.ctx.currentTime), e.inst, e.midi, e.dur, e.vel, e.pan ?? 0);
      this.idx++;
    }
  }

  stop(fade = 0.6, delay = 0): void {
    if (this.stopped) return;
    this.stopped = true;
    clearInterval(this.timer);
    const at = this.ctx.currentTime + Math.max(0, delay);
    this.gain.gain.cancelScheduledValues(at);
    this.gain.gain.setValueAtTime(this.gain.gain.value, at);
    this.gain.gain.linearRampToValueAtTime(0, at + fade);
    setTimeout(() => this.gain.disconnect(), (Math.max(0, delay) + fade + 3) * 1000);
  }
}

// ------------------------------------------------------------ Stockage des imports (IndexedDB)

const DB = 'web-gamio:rpg';
const STORE = 'musique';

function db(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  try {
    const d = await db();
    return await new Promise((res) => {
      const q = d.transaction(STORE).objectStore(STORE).get(key);
      q.onsuccess = () => res(q.result as T);
      q.onerror = () => res(undefined);
    });
  } catch {
    return undefined;
  }
}

async function idbSet(key: string, val: unknown): Promise<boolean> {
  try {
    const d = await db();
    return await new Promise((res) => {
      const tx = d.transaction(STORE, 'readwrite');
      if (val === undefined) tx.objectStore(STORE).delete(key);
      else tx.objectStore(STORE).put(val, key);
      tx.oncomplete = () => res(true);
      tx.onerror = () => res(false);
    });
  } catch {
    return false;
  }
}

export interface ImportedTrack {
  name: string;
  data: ArrayBuffer;
}

// ------------------------------------------------------------ Gestionnaire

export type Source = 'importée' | 'fichier du jeu' | 'originale';

class MusicManager {
  private bus: GainNode | null = null;
  private player: Player | null = null;
  private current: string | null = null;
  private wanted: string | null = null;
  private cache = new Map<string, Sequence>();
  private sources = new Map<string, Source>();
  private tracks: Record<string, string | null> | null = null;
  private tracksBase = '';
  private token = 0;

  constructor() {
    audio.onChange(() => this.refresh());
    audio.onUnlock(() => this.refresh());
  }

  private ensure(): boolean {
    const ctx = audio.ctx;
    if (!ctx || !audio.musicBus) return false;
    if (!this.bus) {
      this.bus = ctx.createGain();
      this.bus.connect(audio.musicBus);
    }
    return true;
  }

  /** Change de musique (fondu enchaîné). Sans effet si c'est déjà celle-ci. */
  play(id: string, fade = 0.8): void {
    this.wanted = id;
    if (this.current === id && this.player && !this.player.stopped) return;
    void this.start(id, fade);
  }

  stop(fade = 0.8): void {
    this.wanted = null;
    this.current = null;
    this.player?.stop(fade);
    this.player = null;
  }

  /** Après un changement de mute ou le premier geste : (re)lance ce qu'il faut. */
  refresh(): void {
    if (settings.muted) {
      this.player?.stop(0.3);
      this.player = null;
      this.current = null;
      return;
    }
    if (this.wanted && !this.player) void this.start(this.wanted, 0.5);
  }

  private async start(id: string, fade: number): Promise<void> {
    const my = ++this.token;
    this.player?.stop(fade);
    this.player = null;
    this.current = id;
    if (settings.muted || !this.ensure()) return;
    const seq = await this.sequence(id);
    if (my !== this.token || !seq || settings.muted) return;
    this.player = new Player(audio.ctx!, seq, this.bus!, fade);
  }

  /** Séquence d'un contexte, selon la priorité des sources (mise en cache). */
  async sequence(id: string): Promise<Sequence | null> {
    const hit = this.cache.get(id);
    if (hit) return hit;
    let seq: Sequence | null = null;
    const imported = await idbGet<ImportedTrack>(`import:${id}`);
    if (imported) {
      try {
        seq = parseMidi(imported.data, imported.name);
        this.sources.set(id, 'importée');
      } catch {
        seq = null;
      }
    }
    if (!seq) {
      const file = (await this.loadTracks())[id];
      if (file) {
        try {
          const r = await fetch(this.tracksBase + file);
          if (r.ok) {
            seq = parseMidi(await r.arrayBuffer(), file);
            this.sources.set(id, 'fichier du jeu');
          }
        } catch {
          seq = null;
        }
      }
    }
    if (!seq && SONGS[id]) {
      seq = compile(SONGS[id]);
      this.sources.set(id, 'originale');
    }
    if (seq) this.cache.set(id, seq);
    return seq;
  }

  /** `music/tracks.json` : cherché à côté de la page, puis un dossier au-dessus. */
  private async loadTracks(): Promise<Record<string, string | null>> {
    if (this.tracks) return this.tracks;
    this.tracks = {};
    for (const base of ['music/', '../music/']) {
      try {
        const r = await fetch(base + 'tracks.json', { cache: 'no-cache' });
        if (!r.ok) continue;
        const j = (await r.json()) as Record<string, unknown>;
        const out: Record<string, string | null> = {};
        for (const [k, v] of Object.entries(j)) if (typeof v === 'string' && /\.midi?$/i.test(v) && !v.includes('..')) out[k] = v;
        this.tracks = out;
        this.tracksBase = base;
        break;
      } catch {
        /* pas de fichier : compositions intégrées */
      }
    }
    return this.tracks;
  }

  async sourceOf(id: string): Promise<{ source: Source; name: string }> {
    await this.sequence(id);
    const imp = await idbGet<ImportedTrack>(`import:${id}`);
    const source = this.sources.get(id) ?? 'originale';
    return { source, name: source === 'importée' ? imp?.name ?? '' : source === 'fichier du jeu' ? (await this.loadTracks())[id] ?? '' : SONGS[id]?.name ?? id };
  }

  /** Importe un .mid pour un contexte ; lève une erreur lisible si le fichier est invalide. */
  async importFor(id: string, name: string, data: ArrayBuffer): Promise<Sequence> {
    const seq = parseMidi(data, name);
    if (!(await idbSet(`import:${id}`, { name, data } satisfies ImportedTrack))) throw new Error('Le navigateur refuse de garder ce fichier.');
    this.cache.delete(id);
    this.sources.delete(id);
    if (this.current === id) {
      this.current = null;
      this.play(id, 0.4);
    }
    return seq;
  }

  async resetImport(id: string): Promise<void> {
    await idbSet(`import:${id}`, undefined);
    this.cache.delete(id);
    this.sources.delete(id);
    if (this.current === id) {
      this.current = null;
      this.play(id, 0.4);
    }
  }

  /** Contexte demandé (même si le son est coupé). */
  get wantedId(): string | null {
    return this.wanted;
  }

  get playing(): string | null {
    return this.player && !this.player.stopped ? this.current : null;
  }
}

export const music = new MusicManager();
