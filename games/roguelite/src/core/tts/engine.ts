// Moteur de doublage intégré (v3.1) : eSpeak (base, inclus) + Piper et Kokoro (HD, téléchargés à la demande).
//
// Choix d'une voix pour (personnage, langue) :
//   casting du joueur (localStorage) › distribution par défaut (cast.ts) ;
//   voix HD de la langue si son moteur est installé, sinon la voix de base eSpeak.
// Les répliques synthétisées sont gardées en mémoire (les scènes préparent les suivantes à l'avance).
import { audio } from '../audio';
import { currentLang } from '../i18n';
import { ACTING, DEFAULT_CAST, PIPER_MODEL, castKey } from './cast';
import type { CastEntry, VoiceSpec } from './types';
import { espeakSpeak } from './espeak';
import { playVoice, type Playing } from './fx';
import type { Progress } from './store';
import { hdSpeak, hdBump, hdPiperLoad, hdKokoroLoad, hdPhonemize, PRI } from './hd';
import { direct, resample, stitch, type LineKind } from './acting';
export { PRI } from './hd';

const CAST_KEY = 'web-gamio:roguelite:cast';
const HD_KEY = 'web-gamio:roguelite:voxhd';

type Overrides = Record<string, { base?: VoiceSpec; hd?: Record<string, VoiceSpec | null> }>;

function readJson<T>(k: string, d: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : d;
  } catch {
    return d;
  }
}
function writeJson(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* stockage indisponible */
  }
}

/** Moteurs HD installés (téléchargés) : { kokoro: true, 'piper:fr_FR-mls-medium': true }. */
export function hdInstalled(): Record<string, boolean> {
  return readJson(HD_KEY, {} as Record<string, boolean>);
}
function markInstalled(id: string, on: boolean) {
  const m = hdInstalled();
  if (on) m[id] = true;
  else delete m[id];
  writeJson(HD_KEY, m);
}
/** Les voix HD sont-elles autorisées (réglage « Voix HD » des options) ? */
let hdEnabled = true;
export function setHdEnabled(on: boolean) {
  hdEnabled = on;
}

export function castOverrides(): Overrides {
  return readJson(CAST_KEY, {} as Overrides);
}
export function saveCastOverrides(o: Overrides) {
  writeJson(CAST_KEY, o);
  cache.clear();
}

/** Fiche complète d'un personnage (défaut + réglages du joueur). */
export function castEntry(key: string): CastEntry {
  const d = DEFAULT_CAST[key] ?? DEFAULT_CAST.homme;
  const o = castOverrides()[key];
  if (!o) return d;
  const hd = { ...(d.hd ?? {}) } as Record<string, VoiceSpec | undefined>;
  for (const [l, v] of Object.entries(o.hd ?? {})) hd[l] = v ?? undefined;
  return { label: d.label, base: o.base ?? d.base, hd };
}

function engineReady(spec: VoiceSpec) {
  if (spec.engine === 'espeak') return true;
  if (!hdEnabled) return false;
  const m = hdInstalled();
  return spec.engine === 'kokoro' ? !!m.kokoro : !!m[`piper:${spec.voice}`];
}

/** Voix effective d'un personnage dans la langue courante. */
export function resolveSpec(who: string, lang = currentLang()): VoiceSpec {
  const key = castKey(who);
  const e = castEntry(key);
  const hd = e.hd?.[lang];
  const spec = hd && engineReady(hd) ? hd : e.base;
  // jeu d'acteur : réglage du casting, sinon le tempérament du personnage
  return spec.acting === undefined ? { ...spec, acting: ACTING[key] ?? 1 } : spec;
}

const cache = new Map<string, Promise<AudioBuffer>>();
/** Synthèses HD encore en file dans le worker, par réplique (pour les rendre urgentes au moment de les dire). */
const queued = new Map<string, number[]>();
const CACHE_MAX = 96;

function pcmBuffer(ctx: AudioContext, pcm: Float32Array, rate: number) {
  // les voix neuronales dépassent parfois 1 (saturation) : on ramène la crête à 0,95
  let peak = 0;
  for (let i = 0; i < pcm.length; i++) peak = Math.max(peak, Math.abs(pcm[i]));
  if (peak > 0.95) {
    const g = 0.95 / peak;
    for (let i = 0; i < pcm.length; i++) pcm[i] *= g;
  }
  const b = ctx.createBuffer(1, Math.max(1, pcm.length), rate);
  b.copyToChannel(pcm as Float32Array<ArrayBuffer>, 0);
  return b;
}

/** Décalage de hauteur des voix neuronales : par vitesse de lecture, le débit étant compensé à la synthèse. */
const pitchRate = (spec: VoiceSpec) => (spec.engine === 'espeak' ? 1 : Math.pow(2, (spec.pitch ?? 0) / 12));

async function render(spec: VoiceSpec, text: string, lang: string, kind: LineKind, pri: number, key: string): Promise<AudioBuffer> {
  const ctx = audio.ctx;
  if (!ctx) throw new Error('audio non débloqué');
  const rate = spec.rate ?? 1;
  // jeu d'acteur : une direction par phrase (acting.ts)
  const takes = direct(text, kind, spec.acting ?? 1, !(spec.engine === 'piper' && /-mls-/.test(spec.voice)));
  if (spec.engine === 'espeak') {
    const bufs = await Promise.all(takes.map(t => espeakSpeak(t.text, lang, spec.voice, (spec.pitch ?? 0) + t.semis, rate * t.rate).then(w => ctx.decodeAudioData(w))));
    const parts = bufs.map((b, i) => ({ pcm: b.getChannelData(0), gain: takes[i].gain, pause: takes[i].pause }));
    return pcmBuffer(ctx, stitch(parts, ctx.sampleRate), ctx.sampleRate);
  }
  const pr = pitchRate(spec);
  const jobs = takes.map(t => {
    // hauteur de la phrase par rééchantillonnage, débit compensé à la synthèse (voir resample)
    const r = Math.pow(2, t.semis / 12);
    return hdSpeak(
      { engine: spec.engine as 'piper' | 'kokoro', voice: spec.voice, text: t.text, speaker: spec.speaker, tempo: (rate * t.rate) / (pr * r), expr: (spec.expr ?? 1) * t.expr },
      pri,
    );
  });
  queued.set(key, jobs.map(j => j.id));
  try {
    const outs = await Promise.all(jobs.map(j => j.p));
    const sr = outs[0].rate;
    const parts = outs.map((o, i) => ({ pcm: resample(o.pcm, Math.pow(2, takes[i].semis / 12)), gain: takes[i].gain, pause: takes[i].pause }));
    return pcmBuffer(ctx, stitch(parts, sr), sr);
  } finally {
    queued.delete(key);
  }
}

/**
 * Synthétise (ou reprend en mémoire) une réplique ; repli sur eSpeak si la voix HD échoue.
 * `pri` : PRI.now (à dire tout de suite), PRI.soon (scène en cours), PRI.later (préparation de l'étage).
 */
export function synth(spec: VoiceSpec, text: string, lang = currentLang(), kind: LineKind = 'scene', pri: number = PRI.now): Promise<AudioBuffer> {
  const key = `${lang}|${kind}|${JSON.stringify(spec)}|${text}`;
  let p = cache.get(key);
  if (p) {
    // déjà préparée : si elle attend encore dans le worker, elle passe devant
    for (const id of queued.get(key) ?? []) hdBump(id, pri);
    // remise en fin de liste (la plus récemment utilisée)
    cache.delete(key);
    cache.set(key, p);
    return p;
  }
  p = render(spec, text, lang, kind, pri, key).catch(err => {
    cache.delete(key);
    if (spec.engine !== 'espeak') {
      console.warn('voix HD indisponible, repli eSpeak :', err);
      return render({ engine: 'espeak', voice: 'm1', fx: spec.fx, acting: spec.acting }, text, lang, kind, pri, key + '|repli');
    }
    throw err;
  });
  cache.set(key, p);
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value!);
  return p;
}

/** Joue une réplique déjà synthétisée avec les effets de sa voix. */
export function play(spec: VoiceSpec, buf: AudioBuffer, volume: number): Playing | null {
  const ctx = audio.ctx;
  const bus = audio.bus('voice');
  if (!ctx || !bus) return null;
  return playVoice(ctx, bus, buf, spec.fx, pitchRate(spec), volume);
}

// --- installation des voix HD

/**
 * Taille des téléchargements (Mo, mesurée), pour l'affichage. Chaque total compte le phonétiseur
 * multilingue (19 Mo), commun à toutes les voix HD et téléchargé une seule fois.
 */
export const HD_SIZE = {
  kokoro: 111,
  piper: { fr: 95, de: 96, es: 95, it: 82, pt: 82, en: 97 } as Record<string, number>,
};

export async function installKokoro(progress?: Progress) {
  await hdKokoroLoad(progress);
  markInstalled('kokoro', true);
  cache.clear();
}

export async function installPiper(lang = currentLang(), progress?: Progress) {
  const id = PIPER_MODEL[lang];
  if (!id) return;
  await hdPiperLoad(id, progress);
  markInstalled(`piper:${id}`, true);
  cache.clear();
}

export async function uninstallHd() {
  const { clearVoices } = await import('./store');
  await clearVoices();
  writeJson(HD_KEY, {});
  cache.clear();
}

// atelier / tests automatisés
const phonemize = (text: string, espeakVoice: string) => hdPhonemize(text, espeakVoice);
Object.assign(window as object, { __tts: { synth, resolveSpec, castEntry, hdInstalled, installKokoro, installPiper, phonemize } });
