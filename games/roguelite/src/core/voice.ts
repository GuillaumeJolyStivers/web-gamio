// Doublage (v3.1) : gestion des répliques dites (priorités, file, atténuation de la musique).
// Mode « integre » (par défaut) : synthèse du jeu, core/tts/ (eSpeak inclus + voix HD Piper/Kokoro
// téléchargées à la demande, effets par personnage). Mode « navigateur » (et dernier recours) :
// voix de synthèse du système (Web Speech API), décrites ci-dessous.
//
// - Aucune donnée ni clé : les voix sont celles installées sur l'appareil, dans la langue choisie
//   (core/i18n.ts). Leur qualité dépend du système (très bonnes sur Edge/Chrome en ligne, plus
//   métalliques ailleurs). Sans voix disponible, rien ne se passe : les sous-titres restent.
// - Chaque personnage a un profil (genre de voix préféré, hauteur, débit). Les inconnus (échos,
//   journaux) reçoivent un profil stable tiré de leur nom.
// - La synthèse du navigateur ne passe pas par Web Audio : pas de filtre radio possible ; la musique
//   est seulement atténuée pendant qu'une voix parle.
// - Priorités : une réplique de scène coupe tout ; un écho coupe la radio ; la radio fait la queue
//   (une seule en attente : on ne rattrape pas un retard de transmissions en plein combat).
import { currentLang } from './i18n';
import { audio } from './audio';
import { resolveSpec, synth as ttsSynth, play as ttsPlay, setHdEnabled, PRI } from './tts/engine';
import type { LineKind } from './tts/acting';
import type { Playing } from './tts/fx';

type Gender = 'f' | 'm' | 'n';
interface Profile {
  g: Gender;
  pitch: number;
  rate: number;
  /** Préférer une voix « synthétique » (IA du vaisseau). */
  robot?: boolean;
}

/** Profils par identifiant de locuteur (cinématiques) ou par nom affiché (radio, échos), en minuscules. */
const PROFILES: Record<string, Profile> = {
  pell: { g: 'm', pitch: 0.82, rate: 0.9 },
  varn: { g: 'f', pitch: 1.0, rate: 1.06 },
  'superviseure varn': { g: 'f', pitch: 1.0, rate: 1.06 },
  intendance: { g: 'n', pitch: 1.25, rate: 1.02, robot: true },
  sand: { g: 'm', pitch: 0.7, rate: 0.86 },
  'dr aurèle sand': { g: 'm', pitch: 0.7, rate: 0.86 },
  cortex: { g: 'm', pitch: 0.5, rate: 0.8 },
  voix: { g: 'n', pitch: 0.35, rate: 0.78 },
  '???': { g: 'n', pitch: 0.35, rate: 0.78 },
  conseil: { g: 'f', pitch: 0.92, rate: 0.95 },
  'conseil de la charte': { g: 'f', pitch: 0.92, rate: 0.95 },
  iris: { g: 'f', pitch: 1.3, rate: 1.05, robot: true },
  mara: { g: 'f', pitch: 1.0, rate: 0.95 },
  'mara ilunga': { g: 'f', pitch: 1.0, rate: 0.95 },
  chantre: { g: 'm', pitch: 0.6, rate: 0.75 },
  auditeur: { g: 'n', pitch: 0.2, rate: 0.7 },
};

const LOCALE: Record<string, string> = { fr: 'fr-FR', en: 'en-US', es: 'es-ES', de: 'de-DE', it: 'it-IT', pt: 'pt-BR' };
const FEMALE = /female|femme|woman|amelie|amélie|audrey|aurelie|marie|julie|hortense|denise|celine|léa|lea\b|helena|elvira|laura|monica|mónica|paulina|lucia|anna|katja|hedda|petra|marlene|vicki|alice|elsa|isabella|paola|federica|samantha|victoria|karen|moira|tessa|fiona|zira|hazel|susan|ellen|aria|jenny|sonia|libby|luciana|joana|francisca|raquel|vitoria|leticia|catarina|fernanda/i;
const MALE = /\bmale|homme|man\b|thomas|daniel|paul|nicolas|henri|claude|jorge|diego|juan|pablo|alvaro|markus|stefan|hans|conrad|killian|luca|cosimo|diego|giorgio|rishi|alex|fred|david|mark|george|guy|ryan|antonio|felipe|duarte|ricardo|guilherme/i;

let settings = { on: true, volume: 0.9, mode: 'integre' as VoiceMode };
/** « integre » : synthèse du jeu (eSpeak + voix HD) ; « navigateur » : voix du système. */
export type VoiceMode = 'integre' | 'navigateur';
let playing: Playing | null = null;
let voices: SpeechSynthesisVoice[] = [];
let duck: ((on: boolean) => void) | null = null;
let current: { pri: number; who: string } | null = null;
let pending: { who: string; text: string; pri: number } | null = null;
let speaking = false;
/** Numéro de la réplique en cours : la fin d'une réplique interrompue ne doit pas clore la suivante. */
let serial = 0;

const synth = (): SpeechSynthesis | null => (typeof speechSynthesis !== 'undefined' ? speechSynthesis : null);

function loadVoices() {
  const s = synth();
  if (!s) return;
  try {
    voices = s.getVoices();
  } catch {
    voices = [];
  }
}
if (synth()) {
  loadVoices();
  try {
    synth()!.addEventListener('voiceschanged', loadVoices);
  } catch {
    /* anciens navigateurs */
  }
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function profileFor(who: string): Profile {
  const k = who.trim().toLowerCase();
  if (PROFILES[k]) return PROFILES[k];
  for (const [name, p] of Object.entries(PROFILES)) if (name.length > 3 && k.includes(name)) return p;
  // inconnu : profil stable tiré du nom
  const h = hash(k);
  return { g: h % 2 ? 'm' : 'f', pitch: 0.85 + ((h >> 3) % 30) / 100, rate: 0.92 + ((h >> 9) % 14) / 100 };
}

function voiceFor(p: Profile, who: string): SpeechSynthesisVoice | null {
  const loc = LOCALE[currentLang()] ?? 'fr-FR';
  const lang2 = loc.slice(0, 2);
  let pool = voices.filter(v => v.lang?.toLowerCase().replace('_', '-') === loc.toLowerCase());
  if (!pool.length) pool = voices.filter(v => v.lang?.toLowerCase().startsWith(lang2));
  if (!pool.length) return null;
  // voix en ligne (Google, Microsoft « Natural ») d'abord : nettement plus naturelles
  const good = (v: SpeechSynthesisVoice) => (/natural|neural|online|google/i.test(v.name) ? 0 : 1);
  pool = [...pool].sort((a, b) => good(a) - good(b));
  const gendered = p.g === 'f' ? pool.filter(v => FEMALE.test(v.name)) : p.g === 'm' ? pool.filter(v => MALE.test(v.name) && !FEMALE.test(v.name)) : pool;
  const list = gendered.length ? gendered : pool;
  if (p.robot) return list.find(v => !/natural|neural/i.test(v.name)) ?? list[0];
  // personnages secondaires : variété stable parmi les voix du bon genre
  return list[PROFILES[who.trim().toLowerCase()] ? 0 : hash(who) % list.length];
}

/** Texte prononçable : sans balises, sans didascalies entre parenthèses, sans guillemets. */
export function speakable(text: string) {
  return text
    .replace(/<[^>]+>/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[«»“”"]/g, ' ')
    .replace(/[—–]/g, ', ')
    .replace(/…/g, '...')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Découpe en phrases (Chrome coupe les énoncés trop longs). */
function chunks(t: string): string[] {
  const parts = t.match(/[^.!?]+[.!?]*\s*/g) ?? [t];
  const out: string[] = [];
  let cur = '';
  for (const p of parts) {
    if ((cur + p).length > 180 && cur) {
      out.push(cur.trim());
      cur = '';
    }
    cur += p;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function start(who: string, text: string, pri: number) {
  if (settings.mode === 'integre') startIntegrated(who, text, pri);
  else startBrowser(who, text, pri);
}

/** Synthèse intégrée : la réplique est calculée (worker eSpeak, ou Piper/Kokoro), puis jouée sur le bus « voix ». */
function startIntegrated(who: string, text: string, pri: number) {
  const t = speakable(text);
  if (!t || !/[\p{L}\d]/u.test(t)) return;
  current = { pri, who };
  speaking = true;
  const id = ++serial;
  duck?.(true);
  const spec = resolveSpec(who);
  const kind: LineKind = pri === 3 ? 'scene' : pri === 2 ? 'echo' : 'radio';
  ttsSynth(spec, t, undefined, kind, PRI.now)
    .then(buf => {
      if (id !== serial) return;
      playing = ttsPlay(spec, buf, settings.volume);
      if (!playing) return finish();
      void playing.done.then(() => {
        if (id === serial) finish();
      });
    })
    .catch(() => {
      // dernier recours : la voix du navigateur
      if (id === serial) startBrowser(who, text, pri);
    });
}

function startBrowser(who: string, text: string, pri: number) {
  const s = synth();
  if (!s) return;
  const t = speakable(text);
  if (!t || !/[\p{L}\d]/u.test(t)) return;
  const p = profileFor(who);
  const v = voiceFor(p, who);
  if (!v && !voices.length) return; // aucune voix installée
  const loc = LOCALE[currentLang()] ?? 'fr-FR';
  const list = chunks(t);
  current = { pri, who };
  speaking = true;
  const id = ++serial;
  duck?.(true);
  list.forEach((c, i) => {
    const u = new SpeechSynthesisUtterance(c);
    if (v) u.voice = v;
    u.lang = v?.lang ?? loc;
    u.pitch = Math.max(0, Math.min(2, p.pitch));
    u.rate = Math.max(0.5, Math.min(1.6, p.rate));
    u.volume = settings.volume;
    if (i === list.length - 1) {
      u.onend = u.onerror = () => {
        if (id === serial) finish();
      };
    }
    try {
      s.speak(u);
    } catch {
      if (id === serial) finish();
    }
  });
}

function finish() {
  speaking = false;
  current = null;
  if (pending) {
    const n = pending;
    pending = null;
    start(n.who, n.text, n.pri);
    return;
  }
  duck?.(false);
}

export const voice = {
  /** Réglages (options) : voix activées et volume 0–1. */
  configure(on: boolean, volume: number, mode: VoiceMode = 'integre', hd = true) {
    settings = { on, volume: Math.max(0, Math.min(1, volume)), mode };
    setHdEnabled(hd);
    if (!on) this.stop();
  },
  mode() {
    return settings.mode;
  },
  /**
   * Prépare une réplique à l'avance, dans le worker, sans gêner le jeu : les scènes calculent les suivantes
   * pendant que l'actuelle est dite, et chaque étage prépare dès son chargement les répliques qu'il contient
   * (échos posés, hôte, transmissions prévues). `kind` doit être celui avec lequel elle sera dite.
   */
  prefetch(who: string, text: string, kind: LineKind = 'scene', soon = true) {
    if (!settings.on || settings.mode !== 'integre' || !audio.ctx) return;
    const t = speakable(text);
    if (t) ttsSynth(resolveSpec(who), t, undefined, kind, soon ? PRI.soon : PRI.later).catch(() => {});
  },
  /** Atténuation de la musique pendant qu'une voix parle. */
  onDuck(fn: (on: boolean) => void) {
    duck = fn;
  },
  available() {
    return settings.mode === 'integre' || (!!synth() && voices.length > 0);
  },
  /**
   * Fait dire une réplique. `kind` : 'scene' (cinématiques, coupe tout), 'echo' (coupe la radio),
   * 'radio' (transmissions en jeu, file d'une place).
   */
  say(who: string, text: string, kind: 'scene' | 'echo' | 'radio' = 'scene') {
    if (!settings.on || (settings.mode === 'navigateur' && !synth())) return;
    const pri = kind === 'scene' ? 3 : kind === 'echo' ? 2 : 1;
    if (speaking && current && pri < current.pri) {
      pending = { who, text, pri };
      return;
    }
    if (speaking && current && pri === 1 && current.pri === 1) {
      pending = { who, text, pri };
      return;
    }
    pending = null;
    try {
      synth()?.cancel();
    } catch {
      /* rien */
    }
    playing?.stop();
    playing = null;
    speaking = false;
    serial++;
    start(who, text, pri);
  },
  /** Vrai tant qu'une réplique est en cours (les cinématiques l'attendent avant d'avancer). */
  busy() {
    return speaking;
  },
  stop() {
    serial++;
    playing?.stop();
    playing = null;
    pending = null;
    current = null;
    speaking = false;
    try {
      synth()?.cancel();
    } catch {
      /* rien */
    }
    duck?.(false);
  },
  /** Atelier de test : liste des voix et du choix par personnage. */
  describe() {
    const names = ['pell', 'varn', 'intendance', 'sand', 'cortex', 'voix', 'conseil', 'Moretti', 'Reyes'];
    return {
      lang: LOCALE[currentLang()],
      voices: voices.length,
      cast: names.map(n => `${n} → ${voiceFor(profileFor(n), n)?.name ?? '(aucune)'}`),
    };
  },
};

Object.assign(window as object, { __voice: voice });
