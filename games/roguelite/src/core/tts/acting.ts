// Jeu d'acteur des voix de synthèse (v3.2.1).
//
// Une réplique dite d'un seul tenant sonne « linéaire » : même hauteur, même débit, même énergie du début à
// la fin. On la découpe donc en phrases, et chaque phrase reçoit sa propre direction :
//   - selon sa ponctuation : « ! » plus haut, plus vite, plus fort et plus varié ; « ? » plus haut ;
//     « … » plus lent, plus bas, plus doux, suivi d'un silence plus long ;
//   - selon sa place : la première phrase porte l'élan, les suivantes descendent un peu (déclinaison) ;
//   - selon le contexte : la radio en combat presse le débit, les échos (souvenirs) le ralentissent ;
//   - une petite variation stable (tirée du texte) pour que deux répliques voisines ne se ressemblent pas ;
//   - des silences entre les phrases, plus ou moins longs selon la ponctuation.
// Réglages mesurés (v3.2.1, session voix HD) : les modèles varient déjà d'eux-mêmes de 2–3 demi-tons d'une
// phrase à l'autre ; des écarts de ±1 demi-ton et ±7 % de débit se perdaient dans ce bruit. On vise ±1,5–2,5
// demi-tons et ±10–15 % de débit, plafonnés pour rester naturels.
// L'intensité de tout cela dépend du personnage (`acting`, 0 = monocorde … 2 = théâtral) : l'Intendance
// et IRIS restent presque plates, le Chantre et Sand en font beaucoup.

export type LineKind = 'scene' | 'echo' | 'radio';

export interface Take {
  text: string;
  /** Débit relatif (1 = celui du personnage). */
  rate: number;
  /** Décalage de hauteur en demi-tons, en plus de celui du personnage. */
  semis: number;
  /** Expressivité relative (bruit de prosodie Piper). */
  expr: number;
  /** Gain (1 = inchangé). */
  gain: number;
  /** Silence après la phrase, en secondes. */
  pause: number;
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
/** Nombre pseudo-aléatoire stable dans [0, 1). */
const rnd = (s: string) => (hash(s) % 10007) / 10007;

/** Découpe en phrases (ponctuation finale conservée) ; les fragments trop courts rejoignent leur voisine. */
export function sentences(text: string): string[] {
  const raw = text.match(/[^.!?…]+(?:[.!?…]+|$)\s*/g)?.map(s => s.trim()).filter(Boolean) ?? [text];
  const out: string[] = [];
  for (const s of raw) {
    // « Oui. » ou « Non ! » restent des phrases à part ; un fragment sans lettre rejoint la précédente
    if (out.length && !/[\p{L}\d]/u.test(s)) out[out.length - 1] += s;
    else out.push(s);
  }
  // au-delà de 6 phrases, on regroupe par deux (moins d'inférences, pas de perte audible)
  while (out.length > 6) {
    const merged: string[] = [];
    for (let i = 0; i < out.length; i += 2) merged.push(out.slice(i, i + 2).join(' '));
    out.splice(0, out.length, ...merged);
  }
  return out.length ? out : [text];
}

/**
 * Direction de chaque phrase d'une réplique. `acting` : intensité du jeu du personnage. `split` faux : la
 * réplique reste d'un tenant (voix Piper MLS, qui ralentissent et deviennent peu intelligibles phrase par
 * phrase) ; elle reçoit alors une seule direction, celle de sa dernière phrase.
 */
export function direct(text: string, kind: LineKind, acting = 1, split = true): Take[] {
  const a = Math.max(0, Math.min(2, acting));
  const list = split ? sentences(text) : [text];
  const ctxRate = kind === 'radio' ? 1.04 : kind === 'echo' ? 0.97 : 1;
  return list.map((s, i) => {
    const end = s.replace(/[\s"»”)]+$/, '');
    const excl = /!+$/.test(end) || /![?]$|[?]!$/.test(end);
    const quest = !excl && /\?+$/.test(end);
    const trail = /(…|\.\.\.)$/.test(end);
    const short = s.split(/\s+/).length <= 3;
    let rate = ctxRate;
    let semis = 0;
    let expr = 1;
    let gain = 1;
    let pause = 0.26;
    if (excl) {
      rate *= 1 + 0.1 * a;
      semis += 1.5 * a;
      expr *= 1 + 0.3 * a;
      gain *= 1 + 0.12 * a;
      pause = 0.2;
    } else if (quest) {
      semis += 1 * a;
      expr *= 1 + 0.2 * a;
      pause = 0.32;
    } else if (trail) {
      rate *= 1 - 0.12 * a;
      semis -= 0.9 * a;
      expr *= 1 + 0.15 * a;
      gain *= 1 - 0.1 * a;
      pause = 0.5;
    }
    // phrase brève et sèche (« Feu. », « Maintenant. ») : posée, un peu plus lente
    if (short && !excl && !quest) rate *= 1 - 0.06 * a;
    // déclinaison : l'élan au début, la retombée ensuite
    if (i === 0 && list.length > 1) semis += 0.5 * a;
    semis -= Math.min(0.8, 0.3 * i) * a;
    // variation stable propre à la phrase
    const seed = `${s}|${i}`;
    semis += (rnd(seed + 'p') - 0.5) * 1.2 * a;
    rate *= 1 + (rnd(seed + 'r') - 0.5) * 0.1 * a;
    // au-delà de ±2,5 demi-tons, le rééchantillonnage déplace trop les formants (voix « accélérée »)
    semis = Math.max(-2.5, Math.min(2.5, semis));
    rate = Math.max(0.75, Math.min(1.3, rate));
    expr *= 1 + (rnd(seed + 'e') - 0.5) * 0.2 * a;
    // les silences s'allongent un peu chez les personnages lents ou théâtraux
    pause *= 0.7 + 0.3 * a;
    if (i === list.length - 1) pause = 0;
    return { text: s, rate, semis, expr, gain, pause };
  });
}

/** Rééchantillonne (interpolation linéaire) : facteur > 1 = plus aigu et plus court. */
export function resample(pcm: Float32Array, factor: number): Float32Array {
  if (Math.abs(factor - 1) < 1e-3) return pcm;
  const n = Math.max(1, Math.floor(pcm.length / factor));
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = i * factor;
    const j = Math.floor(x);
    const f = x - j;
    const a = pcm[j] ?? 0;
    const b = pcm[j + 1] ?? a;
    out[i] = a + (b - a) * f;
  }
  return out;
}

/**
 * Bornes utiles d'une phrase synthétisée : Piper et Kokoro entourent chaque sortie de 0,2–0,4 s de silence,
 * qui s'ajoutaient aux pauses voulues (0,9–1,3 s entre deux phrases au lieu de 0,3–0,5 s). On garde 40 ms
 * avant la voix et 80 ms après (fin des consonnes et du souffle).
 */
export function trimSilence(pcm: Float32Array, rate: number): [number, number] {
  const win = Math.max(1, Math.round(rate * 0.01));
  let peak = 0;
  for (let i = 0; i < pcm.length; i++) peak = Math.max(peak, Math.abs(pcm[i]));
  if (peak === 0) return [0, pcm.length];
  const thr = peak * 0.03;
  const loud = (i: number) => {
    let m = 0;
    for (let k = i; k < Math.min(pcm.length, i + win); k++) m = Math.max(m, Math.abs(pcm[k]));
    return m > thr;
  };
  let a = 0;
  while (a < pcm.length && !loud(a)) a += win;
  let b = pcm.length;
  while (b > a && !loud(b - win)) b -= win;
  return [Math.max(0, a - Math.round(rate * 0.04)), Math.min(pcm.length, b + Math.round(rate * 0.08))];
}

/** Recolle les phrases (bords silencieux rognés, gain, silences, fondus de 8 ms pour éviter les clics). */
export function stitch(parts: { pcm: Float32Array; gain: number; pause: number }[], rate: number): Float32Array {
  const fade = Math.round(rate * 0.008);
  const cut = parts.map(p => (parts.length > 1 ? trimSilence(p.pcm, rate) : ([0, p.pcm.length] as [number, number])));
  let total = 0;
  parts.forEach((p, k) => (total += cut[k][1] - cut[k][0] + Math.round(p.pause * rate)));
  const out = new Float32Array(total);
  let o = 0;
  parts.forEach((p, k) => {
    const [a, b] = cut[k];
    const n = b - a;
    for (let i = 0; i < n; i++) {
      const env = Math.min(1, i / fade, (n - 1 - i) / fade);
      out[o + i] = p.pcm[a + i] * p.gain * Math.max(0, env);
    }
    o += n + Math.round(p.pause * rate);
  });
  return out;
}
