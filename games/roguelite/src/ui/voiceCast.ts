// Écrans « Doublage » (options) et « Casting » (voix de chaque personnage), v3.1.
// Ils se dessinent dans un conteneur .panel fourni par Menus et ne touchent qu'aux réglages de voix.
import { tr, currentLang, LANGS } from '../core/i18n';
import { audio } from '../core/audio';
import { voice } from '../core/voice';
import { saveMeta, type MetaSave } from '../core/save';
import { ACTING, DEFAULT_CAST, ESPEAK_VARIANTS, KOKORO_VOICES, PIPER_MODEL, PIPER_SPEAKERS } from '../core/tts/cast';
import { HD_SIZE, castEntry, castOverrides, hdInstalled, installKokoro, installPiper, play, resolveSpec, saveCastOverrides, synth, uninstallHd } from '../core/tts/engine';
import type { Playing } from '../core/tts/fx';
import type { EngineId, VoiceFx, VoiceSpec } from '../core/tts/types';

const esc = (s: unknown) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const langName = () => LANGS.find(l => l.id === currentLang())?.name ?? currentLang();
const mo = (n: number) => (n / 1048576).toFixed(n >= 10485760 ? 0 : 1);

const kokoroOk = (lang = currentLang()) => !!hdInstalled().kokoro && (KOKORO_VOICES[lang]?.length ?? 0) > 0;
const piperOk = (lang = currentLang()) => !!PIPER_MODEL[lang] && !!hdInstalled()[`piper:${PIPER_MODEL[lang]}`];

// ---------------------------------------------------------------- Doublage

interface DubHooks {
  back: () => void;
  openCast: () => void;
}

/** Écran « Doublage » : voix, moteur, voix HD (téléchargement), accès au casting. */
export function renderDubbing(root: HTMLElement, meta: MetaSave, h: DubHooks) {
  const s = meta.settings;
  const lang = currentLang();
  let busy = false;
  /** Texte d'état par bloc (erreur ou succès du dernier téléchargement). */
  const notes: Record<string, string> = {};

  const apply = () => {
    voice.configure(s.voiceOn !== false, s.voiceVolume ?? 0.9, s.voiceMode ?? 'integre', s.voiceHd !== false);
    saveMeta(meta);
  };

  const block = (id: 'kokoro' | 'piper') => {
    const ok = id === 'kokoro' ? kokoroOk() : piperOk();
    const title = id === 'kokoro' ? tr('Kokoro (≈{n} Mo)', { n: HD_SIZE.kokoro }) : tr('Piper — {lang} (≈{n} Mo)', { lang: langName(), n: HD_SIZE.piper[lang] ?? 95 });
    const note = id === 'kokoro' ? tr('Voix très naturelles (anglais, français, espagnol, italien, portugais).') : tr('Voix multi-locuteurs : un seul téléchargement pour toute la distribution de la langue.');
    const unavailable = id === 'kokoro' && (KOKORO_VOICES[lang]?.length ?? 0) === 0 ? tr("Kokoro n'a pas de voix allemande : Piper est la voix HD de l'allemand.") : '';
    return `<div class="dub-block" data-hd="${id}">
      <div class="dub-head"><b>${title}</b><span class="dub-state ${ok ? 'ok' : ''}">${ok ? tr('Installé') : tr('Non installé')}</span></div>
      <p class="hint">${note}</p>
      ${unavailable ? `<p class="hint warn">${unavailable}</p>` : ''}
      <div class="row"><button class="btn small" data-dl="${id}" ${ok || unavailable ? 'disabled' : ''}>${tr('Télécharger')}</button></div>
      <div class="dub-prog" hidden><div class="bar"><i></i></div><span class="dub-pct"></span></div>
      <p class="dub-err" role="status">${esc(notes[id] ?? '')}</p>
    </div>`;
  };

  const draw = () => {
    root.innerHTML = `
      <h1>${tr('Doublage')}</h1>
      <label class="opt">${tr('Voix activées')} <input type="checkbox" id="d-on" ${s.voiceOn !== false ? 'checked' : ''}></label>
      <label class="opt">${tr('Volume des voix')} <input type="range" id="d-vol" min="0" max="1" step="0.05" value="${s.voiceVolume ?? 0.9}"><output>${Math.round((s.voiceVolume ?? 0.9) * 100)} %</output></label>
      <label class="opt">${tr('Moteur')} <select id="d-mode">
        <option value="integre" ${(s.voiceMode ?? 'integre') === 'integre' ? 'selected' : ''}>${tr('Synthèse du jeu')}</option>
        <option value="navigateur" ${s.voiceMode === 'navigateur' ? 'selected' : ''}>${tr('Voix du navigateur')}</option></select></label>
      <p class="hint">${tr("La synthèse du jeu (eSpeak) est incluse, fonctionne hors ligne et accepte des effets par personnage. Les voix du navigateur dépendent de l'appareil.")}</p>
      <h3>${tr('Voix HD')}</h3>
      <label class="opt">${tr('Utiliser les voix HD')} <input type="checkbox" id="d-hd" ${s.voiceHd !== false ? 'checked' : ''}></label>
      <p class="hint">${tr("Les voix HD sont téléchargées une seule fois (conservées dans le navigateur) ; sans elles, c'est la voix de base de chaque personnage qui parle.")}</p>
      ${block('kokoro')}
      ${block('piper')}
      <div class="row"><button class="btn small danger" id="d-clear">${tr('Effacer les voix HD')}</button><span class="hint" id="d-clear-msg"></span></div>
      <div class="row"><button class="btn" id="d-cast">${tr('Casting…')}</button><span class="hint">${tr('Voix, hauteur, débit et effets de chaque personnage')}</span></div>
      <div class="row"><button class="btn small" id="d-try">${tr('▶ Essayer une voix')}</button></div>
      <div class="row end"><button class="btn primary" id="d-back">${tr('Retour')}</button></div>`;

    const $ = <T extends HTMLElement>(id: string) => root.querySelector<T>('#' + id)!;
    $<HTMLInputElement>('d-on').addEventListener('input', e => {
      s.voiceOn = (e.target as HTMLInputElement).checked;
      apply();
    });
    $<HTMLInputElement>('d-vol').addEventListener('input', e => {
      const v = Number((e.target as HTMLInputElement).value);
      s.voiceVolume = v;
      ($('d-vol').parentElement!.querySelector('output') as HTMLElement).textContent = `${Math.round(v * 100)} %`;
      apply();
    });
    $<HTMLSelectElement>('d-mode').addEventListener('change', e => {
      s.voiceMode = (e.target as HTMLSelectElement).value as 'integre' | 'navigateur';
      apply();
    });
    $<HTMLInputElement>('d-hd').addEventListener('input', e => {
      s.voiceHd = (e.target as HTMLInputElement).checked;
      apply();
    });
    $('d-cast').addEventListener('click', h.openCast);
    $('d-back').addEventListener('click', h.back);
    $('d-try').addEventListener('click', () => {
      audio.unlock();
      voice.say('pell', tr('Les câbles ! Coupe ce qui le relie à la bête, sinon tu ne l\'entameras pas !'), 'scene');
    });
    $('d-clear').addEventListener('click', async () => {
      if (busy) return;
      if (!confirm(tr('Effacer les voix HD téléchargées ? Il faudra les télécharger de nouveau pour les réutiliser.'))) return;
      await uninstallHd();
      notes.kokoro = notes.piper = '';
      draw();
      ($('d-clear-msg') as HTMLElement).textContent = tr('Voix HD effacées ✓');
    });
    root.querySelectorAll<HTMLButtonElement>('[data-dl]').forEach(b => b.addEventListener('click', () => download(b.dataset.dl as 'kokoro' | 'piper')));
  };

  const download = async (id: 'kokoro' | 'piper') => {
    if (busy) return;
    busy = true;
    notes[id] = '';
    const blk = root.querySelector<HTMLElement>(`[data-hd="${id}"]`)!;
    const prog = blk.querySelector<HTMLElement>('.dub-prog')!;
    const bar = prog.querySelector<HTMLElement>('i')!;
    const pct = prog.querySelector<HTMLElement>('.dub-pct')!;
    const err = blk.querySelector<HTMLElement>('.dub-err')!;
    root.querySelectorAll<HTMLButtonElement>('[data-dl],#d-clear').forEach(b => (b.disabled = true));
    err.textContent = '';
    prog.hidden = false;
    pct.textContent = tr('Connexion…');
    const onProgress = (l: number, t: number) => {
      if (!blk.isConnected) return;
      bar.style.width = t ? `${Math.min(100, (l / t) * 100)}%` : '100%';
      bar.parentElement!.classList.toggle('unk', !t);
      pct.textContent = t ? tr('{a} / {b} Mo', { a: mo(l), b: mo(t) }) : tr('{a} Mo reçus', { a: mo(l) });
    };
    try {
      if (id === 'kokoro') await installKokoro(onProgress);
      else await installPiper(lang, onProgress);
      notes[id] = tr('Téléchargement terminé ✓');
    } catch (e) {
      const detail = String((e as Error)?.message ?? e).slice(0, 140);
      notes[id] = tr('Téléchargement impossible : vérifiez votre connexion (le site de téléchargement est peut-être bloqué). Détail : {e}', { e: detail });
      console.warn('téléchargement voix HD', e);
    }
    busy = false;
    if (root.isConnected) draw();
  };

  draw();
}

// ---------------------------------------------------------------- Casting

interface CastHooks {
  back: () => void;
  /** Volume des voix (0–1) pour l'écoute. */
  volume: () => number;
}

const FX_LABELS: [keyof VoiceFx, string][] = [
  ['radio', 'Radio'],
  ['metal', 'Métal'],
  ['robot', 'Robot'],
  ['echo', 'Écho'],
  ['reverb', 'Réverbération'],
  ['bass', 'Grave'],
];
const fxLabel = (k: keyof VoiceFx) => {
  switch (k) {
    case 'radio': return tr('Radio');
    case 'metal': return tr('Métal');
    case 'robot': return tr('Robot');
    case 'echo': return tr('Écho');
    case 'reverb': return tr('Réverbération');
    default: return tr('Grave');
  }
};

/** Phrase d'essai propre à chaque personnage. */
function sample(key: string): string {
  switch (key) {
    case 'pell': return tr("Les câbles ! Coupe ce qui le relie à la bête, sinon tu ne l'entameras pas !");
    case 'varn': return tr("Intrusion détectée dans l'équipement de l'opérateur.");
    case 'intendance': return tr("Cuve réinitialisée. Réplique suivante en cours d'impression.");
    case 'sand': return tr('« Ces câbles étaient à lui. Maintenant ce sont mes bras. »');
    case 'cortex': return tr('Je suis le fil qui relie chaque chose. Tu ne me coupes pas.');
    case 'voix': return tr('Tu entends ? Sous le bruit, il y a quelqu’un.');
    case 'conseil': return tr('Le Conseil de la Charte vous écoute. Veuillez décliner votre identité.');
    case 'iris': return tr('Diagnostic terminé. Je reste à votre disposition, opérateur.');
    case 'mara': return tr("Je n'ai pas fui. J'ai attendu que quelqu'un vienne.");
    case 'chantre': return tr('Écoutez la fréquence : elle chante encore.');
    case 'auditeur': return tr('Je vous ai entendu bien avant que vous ne parliez.');
    case 'femme': return tr("Si vous m'entendez, ne remontez pas par le secteur nord.");
    default: return tr("Si vous m'entendez, ne remontez pas par le secteur nord.");
  }
}

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/** Spécification éditée pour un personnage : voix HD de la langue si elle existe, sinon voix de base. */
const editedSpec = (key: string, lang: string): VoiceSpec => {
  const e = castEntry(key);
  return e.hd?.[lang] ?? e.base;
};

function persist(key: string, spec: VoiceSpec, lang: string) {
  const o = castOverrides();
  const e = (o[key] ??= {});
  if (spec.engine === 'espeak') {
    e.base = spec;
    (e.hd ??= {})[lang] = null;
  } else {
    (e.hd ??= {})[lang] = spec;
  }
  saveCastOverrides(o);
}

/** Convertit une voix vers un autre moteur en gardant débit, hauteur et effets. */
function convert(key: string, old: VoiceSpec, engine: EngineId, lang: string): VoiceSpec {
  const keep = { rate: old.rate, pitch: old.pitch, fx: old.fx, acting: old.acting };
  const def = DEFAULT_CAST[key]?.hd?.[lang];
  if (engine === 'espeak') return { ...castEntry(key).base };
  if (engine === 'kokoro') return { engine, voice: def?.engine === 'kokoro' ? def.voice : (KOKORO_VOICES[lang]?.[0] ?? 'af_heart'), ...keep };
  return { engine, voice: PIPER_MODEL[lang], speaker: def?.engine === 'piper' ? def.speaker : 0, expr: def?.expr, ...keep };
}

const speakerCount = new Map<string, number>();

/** Écran « Casting » : une carte repliable par personnage. */
export function renderCast(root: HTMLElement, h: CastHooks) {
  const lang = currentLang();
  const open = new Set<string>();
  let playing: Playing | null = null;
  let token = 0;

  const rng = (f: string, label: string, min: number, max: number, step: number, val: number, fmt: string) =>
    `<label class="crow"><span>${label}</span><input type="range" data-f="${f}" data-fmt="${fmt}" min="${min}" max="${max}" step="${step}" value="${val}"><output>${fmtVal(fmt, val)}</output></label>`;

  const eng = (e: EngineId) => (e === 'espeak' ? 'eSpeak' : e === 'kokoro' ? 'Kokoro' : 'Piper');

  const cardBody = (key: string) => {
    const spec = editedSpec(key, lang);
    const nSpk = speakerCount.get(PIPER_MODEL[lang]) ?? PIPER_SPEAKERS[lang] ?? 1;
    const engines: EngineId[] = ['espeak'];
    if (kokoroOk(lang) || spec.engine === 'kokoro') engines.push('kokoro');
    if (PIPER_MODEL[lang] && (piperOk(lang) || spec.engine === 'piper')) engines.push('piper');
    const installed = (e: EngineId) => e === 'espeak' || (e === 'kokoro' ? kokoroOk(lang) : piperOk(lang));
    let voiceCtl = '';
    if (spec.engine === 'espeak') {
      const list = ESPEAK_VARIANTS.includes(spec.voice) ? ESPEAK_VARIANTS : [spec.voice, ...ESPEAK_VARIANTS];
      voiceCtl = `<label class="crow"><span>${tr('Voix')}</span><select data-f="voice">${list.map(v => `<option ${v === spec.voice ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>`;
    } else if (spec.engine === 'kokoro') {
      const list = KOKORO_VOICES[lang] ?? [];
      voiceCtl = `<label class="crow"><span>${tr('Voix')}</span><select data-f="kvoice">${[...(list.includes(spec.voice) ? [] : [`<option value="" selected>${tr('(mélange)')}</option>`]), ...list.map(v => `<option ${v === spec.voice ? 'selected' : ''}>${esc(v)}</option>`)].join('')}</select></label>
        <label class="crow"><span>${tr('Mélange')}</span><input type="text" data-f="voice" value="${esc(spec.voice)}" spellcheck="false" placeholder="af_heart:0.6+am_adam:0.4" aria-label="${esc(tr('Mélange de voix Kokoro'))}"></label>`;
    } else {
      const sp = spec.speaker ?? 0;
      voiceCtl = `<label class="crow"><span>${tr('Locuteur')}</span><input type="range" data-f="speaker-r" min="0" max="${nSpk - 1}" step="1" value="${sp}"><input type="number" data-f="speaker" min="0" max="${nSpk - 1}" step="1" value="${sp}" aria-label="${esc(tr('Numéro de locuteur'))}"></label>`;
    }
    const fx = spec.fx ?? {};
    return `
      <label class="crow"><span>${tr('Moteur')}</span><select data-f="engine">${engines.map(e => `<option value="${e}" ${e === spec.engine ? 'selected' : ''}>${eng(e)}${installed(e) ? '' : ' — ' + tr('non installé')}</option>`).join('')}</select></label>
      ${voiceCtl}
      ${rng('rate', tr('Débit'), 0.6, 1.5, 0.01, num(spec.rate, 1), 'x')}
      ${rng('pitch', tr('Hauteur'), -12, 12, 1, num(spec.pitch, 0), 's')}
      ${rng('acting', tr('Jeu d\'acteur'), 0, 2, 0.05, num(spec.acting, ACTING[key] ?? 1), 'x')}
      ${spec.engine === 'piper' ? rng('expr', tr('Expressivité'), 0, 1.5, 0.05, num(spec.expr, 1), 'x') : ''}
      <div class="cast-fx">${FX_LABELS.map(([k]) => rng('fx-' + k, fxLabel(k), 0, 1, 0.05, num(fx[k], 0), '%')).join('')}</div>
      <div class="row"><button class="btn small" data-act="listen">${tr('▶ Écouter')}</button><button class="btn small" data-act="reset">${tr('Par défaut')}</button><span class="hint cast-msg"></span></div>`;
  };

  const summary = (key: string) => {
    const eff = resolveSpec(key, lang);
    const detail = eff.engine === 'espeak' ? eff.voice : eff.engine === 'piper' ? `#${eff.speaker ?? 0}` : eff.voice;
    const custom = !!castOverrides()[key];
    return `<b>${esc(DEFAULT_CAST[key].label)}</b><span class="cast-eng ${eff.engine !== 'espeak' ? 'hd' : ''}">${eng(eff.engine)} · ${esc(detail)}${custom ? ' ✎' : ''}</span>`;
  };

  const draw = () => {
    root.innerHTML = `
      <h1>${tr('Casting')}</h1>
      <p class="hint">${tr('Langue : {lang}. Chaque personnage a une voix de base (eSpeak) et, si les voix HD sont installées, une voix HD. Vos réglages sont enregistrés automatiquement.', { lang: langName() })}</p>
      <div class="cast-list">${Object.keys(DEFAULT_CAST).map(k => `<details class="cast-card" data-card="${k}" ${open.has(k) ? 'open' : ''}><summary>${summary(k)}</summary><div class="cast-body">${cardBody(k)}</div></details>`).join('')}</div>
      <h3>${tr('Partager le casting')}</h3>
      <p class="hint">${tr('« Exporter » copie vos réglages (JSON) ; « Importer » applique un JSON collé dans la zone.')}</p>
      <textarea id="c-json" rows="5" spellcheck="false" placeholder="${esc(tr('Réglages du casting (JSON)'))}"></textarea>
      <div class="row"><button class="btn small" id="c-exp">${tr('Exporter')}</button><button class="btn small" id="c-imp">${tr('Importer')}</button><button class="btn small danger" id="c-all">${tr('Tout remettre par défaut')}</button><span class="hint" id="c-msg"></span></div>
      <div class="row end"><button class="btn primary" id="c-back">${tr('Retour')}</button></div>`;
    root.querySelectorAll<HTMLDetailsElement>('details.cast-card').forEach(d => d.addEventListener('toggle', () => {
      if (d.open) {
        open.add(d.dataset.card!);
        void loadSpeakers(d.dataset.card!);
      } else open.delete(d.dataset.card!);
    }));
  };

  /** Lit le formulaire d'une carte. */
  const read = (card: HTMLElement): VoiceSpec => {
    const f = (n: string) => card.querySelector<HTMLInputElement>(`[data-f="${n}"]`);
    const engine = (f('engine') as unknown as HTMLSelectElement).value as EngineId;
    const spec: VoiceSpec = { engine, voice: '' };
    if (engine === 'espeak') spec.voice = (f('voice') as unknown as HTMLSelectElement).value;
    else if (engine === 'kokoro') spec.voice = f('voice')!.value.trim() || (KOKORO_VOICES[lang]?.[0] ?? 'af_heart');
    else {
      spec.voice = PIPER_MODEL[lang];
      spec.speaker = Math.max(0, Math.round(Number(f('speaker')!.value) || 0));
      spec.expr = Number(f('expr')?.value ?? 1);
    }
    spec.rate = Number(f('rate')!.value);
    spec.pitch = Number(f('pitch')!.value);
    spec.acting = Number(f('acting')?.value ?? 1);
    const fx: VoiceFx = {};
    for (const [k] of FX_LABELS) {
      const v = Number(f('fx-' + k)!.value);
      if (v > 0) fx[k] = v;
    }
    spec.fx = fx;
    return spec;
  };

  const refreshSummary = (key: string) => {
    const s = root.querySelector(`[data-card="${key}"] summary`);
    if (s) s.innerHTML = summary(key);
  };
  const say = (card: HTMLElement, t: string) => {
    const m = card.querySelector<HTMLElement>('.cast-msg');
    if (m) m.textContent = t;
  };

  /** Nombre de locuteurs réel du modèle Piper, quand il est installé. */
  async function loadSpeakers(key: string) {
    const id = PIPER_MODEL[lang];
    if (!id || speakerCount.has(id) || !piperOk(lang) || editedSpec(key, lang).engine !== 'piper') return;
    try {
      const { hdSpeakers } = await import('../core/tts/hd');
      speakerCount.set(id, await hdSpeakers(id));
      root.querySelectorAll<HTMLInputElement>('[data-f="speaker"],[data-f="speaker-r"]').forEach(i => (i.max = String(speakerCount.get(id)! - 1)));
    } catch {
      /* modèle illisible : on garde la plage par défaut */
    }
  }

  const listen = async (key: string, card: HTMLElement) => {
    const my = ++token;
    playing?.stop();
    playing = null;
    audio.unlock();
    say(card, tr('Synthèse…'));
    try {
      const spec = resolveSpec(key, lang);
      const buf = await synth(spec, sample(key), lang);
      if (my !== token) return;
      playing = play(spec, buf, Math.max(0.3, h.volume()));
      say(card, '');
      if (!playing) say(card, tr('Son indisponible : cliquez dans la page puis réessayez.'));
    } catch (e) {
      say(card, tr('Échec de la synthèse : {e}', { e: String((e as Error)?.message ?? e).slice(0, 80) }));
    }
  };

  const cardOf = (t: EventTarget | null) => (t as HTMLElement | null)?.closest<HTMLElement>('[data-card]') ?? null;

  const onChange = (e: Event) => {
    const t = e.target as HTMLInputElement;
    const card = cardOf(t);
    const f = t.dataset?.f;
    if (!card || !f) return;
    const key = card.dataset.card!;
    if (f === 'engine') {
      const next = convert(key, editedSpec(key, lang), t.value as EngineId, lang);
      persist(key, next, lang);
      card.querySelector('.cast-body')!.innerHTML = cardBody(key);
      refreshSummary(key);
      void loadSpeakers(key);
      return;
    }
    if (f === 'kvoice') {
      if (!t.value) return;
      card.querySelector<HTMLInputElement>('[data-f="voice"]')!.value = t.value;
    }
    if (f === 'speaker-r') card.querySelector<HTMLInputElement>('[data-f="speaker"]')!.value = t.value;
    if (f === 'speaker') card.querySelector<HTMLInputElement>('[data-f="speaker-r"]')!.value = t.value;
    if (t.type === 'range' && t.dataset.fmt) (t.nextElementSibling as HTMLElement).textContent = fmtVal(t.dataset.fmt, Number(t.value));
    persist(key, read(card), lang);
    refreshSummary(key);
  };
  root.addEventListener('input', onChange);
  root.addEventListener('change', e => {
    // les listes déroulantes ne déclenchent pas toujours « input » partout
    const t = e.target as HTMLElement;
    if (t instanceof HTMLSelectElement || (t instanceof HTMLInputElement && t.type === 'text')) onChange(e);
  });
  root.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    const card = cardOf(b);
    if (card && b.dataset.act === 'listen') void listen(card.dataset.card!, card);
    if (card && b.dataset.act === 'reset') {
      const o = castOverrides();
      delete o[card.dataset.card!];
      saveCastOverrides(o);
      card.querySelector('.cast-body')!.innerHTML = cardBody(card.dataset.card!);
      refreshSummary(card.dataset.card!);
    }
  });

  const $ = <T extends HTMLElement>(id: string) => root.querySelector<T>('#' + id)!;
  const msg = (t: string) => ($('c-msg').textContent = t);
  /** Boutons du pied de page : à rebrancher après chaque redessin complet. */
  const bindFooter = () => {
    $('c-back').addEventListener('click', () => {
      playing?.stop();
      h.back();
    });
    $('c-exp').addEventListener('click', () => {
      const json = JSON.stringify(castOverrides(), null, 1);
      $<HTMLTextAreaElement>('c-json').value = json;
      if (navigator.clipboard) navigator.clipboard.writeText(json).then(() => msg(tr('Copié ✓')), () => msg(tr('Texte affiché ci-dessus : copiez-le à la main.')));
      else msg(tr('Texte affiché ci-dessus : copiez-le à la main.'));
    });
    $('c-imp').addEventListener('click', () => {
      const txt = $<HTMLTextAreaElement>('c-json').value.trim();
      if (!txt) return msg(tr("Collez d'abord un JSON."));
      try {
        const data = JSON.parse(txt) as Record<string, unknown>;
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('forme');
        const clean: ReturnType<typeof castOverrides> = {};
        for (const [k, v] of Object.entries(data)) if (DEFAULT_CAST[k] && v && typeof v === 'object') clean[k] = v as never;
        saveCastOverrides(clean);
        draw();
        bindFooter();
        msg(tr('Casting importé ✓'));
      } catch {
        msg(tr('JSON invalide.'));
      }
    });
    $('c-all').addEventListener('click', () => {
      if (!confirm(tr('Remettre toutes les voix par défaut ?'))) return;
      saveCastOverrides({});
      draw();
      bindFooter();
      msg(tr('Voix remises par défaut ✓'));
    });
  };

  draw();
  bindFooter();
}

function fmtVal(fmt: string, v: number) {
  return fmt === '%' ? `${Math.round(v * 100)} %` : fmt === 's' ? `${v > 0 ? '+' : ''}${v}` : `×${v.toFixed(2)}`;
}
