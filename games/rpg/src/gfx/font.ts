/**
 * Police bitmap originale, dessinée en code.
 * Grille de 9 lignes : 0-6 corps (capitales, chiffres), 2-6 hauteur d'x des minuscules,
 * 7-8 jambages. Les accents sont composés (glyphe de base + signe diacritique).
 */

const G: Record<string, string> = {
  // Capitales
  A: '.###.|#...#|#...#|#####|#...#|#...#|#...#',
  B: '####.|#...#|#...#|####.|#...#|#...#|####.',
  C: '.###.|#...#|#....|#....|#....|#...#|.###.',
  D: '####.|#...#|#...#|#...#|#...#|#...#|####.',
  E: '#####|#....|#....|####.|#....|#....|#####',
  F: '#####|#....|#....|####.|#....|#....|#....',
  G: '.###.|#...#|#....|#.###|#...#|#...#|.####',
  H: '#...#|#...#|#...#|#####|#...#|#...#|#...#',
  I: '###|.#.|.#.|.#.|.#.|.#.|###',
  J: '..###|...#.|...#.|...#.|#..#.|#..#.|.##..',
  K: '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#',
  L: '#....|#....|#....|#....|#....|#....|#####',
  M: '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#',
  N: '#...#|##..#|#.#.#|#..##|#...#|#...#|#...#',
  O: '.###.|#...#|#...#|#...#|#...#|#...#|.###.',
  P: '####.|#...#|#...#|####.|#....|#....|#....',
  Q: '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#',
  R: '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
  S: '.###.|#...#|#....|.###.|....#|#...#|.###.',
  T: '#####|..#..|..#..|..#..|..#..|..#..|..#..',
  U: '#...#|#...#|#...#|#...#|#...#|#...#|.###.',
  V: '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..',
  W: '#...#|#...#|#...#|#.#.#|#.#.#|##.##|#...#',
  X: '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#',
  Y: '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..',
  Z: '#####|....#|...#.|..#..|.#...|#....|#####',
  // Minuscules
  a: '.....|.....|.###.|....#|.####|#...#|.####',
  b: '#....|#....|####.|#...#|#...#|#...#|####.',
  c: '....|....|.###|#...|#...|#...|.###',
  d: '....#|....#|.####|#...#|#...#|#...#|.####',
  e: '.....|.....|.###.|#...#|#####|#....|.###.',
  f: '..##|.#..|###.|.#..|.#..|.#..|.#..',
  g: '.....|.....|.####|#...#|#...#|#...#|.####|....#|.###.',
  h: '#....|#....|####.|#...#|#...#|#...#|#...#',
  i: '#|.|#|#|#|#|#',
  j: '..#|...|.##|..#|..#|..#|..#|#.#|.#.',
  k: '#...|#...|#..#|#.#.|##..|#.#.|#..#',
  l: '#.|#.|#.|#.|#.|#.|.#',
  m: '.....|.....|####.|#.#.#|#.#.#|#.#.#|#.#.#',
  n: '.....|.....|####.|#...#|#...#|#...#|#...#',
  o: '.....|.....|.###.|#...#|#...#|#...#|.###.',
  p: '.....|.....|####.|#...#|#...#|#...#|####.|#....|#....',
  q: '.....|.....|.####|#...#|#...#|#...#|.####|....#|....#',
  r: '....|....|#.##|##..|#...|#...|#...',
  s: '.....|.....|.####|#....|.###.|....#|####.',
  t: '.#..|.#..|###.|.#..|.#..|.#..|..##',
  u: '.....|.....|#...#|#...#|#...#|#...#|.####',
  v: '.....|.....|#...#|#...#|#...#|.#.#.|..#..',
  w: '.....|.....|#...#|#...#|#.#.#|#.#.#|.#.#.',
  x: '.....|.....|#...#|.#.#.|..#..|.#.#.|#...#',
  y: '.....|.....|#...#|#...#|#...#|#...#|.####|....#|.###.',
  z: '.....|.....|#####|...#.|..#..|.#...|#####',
  ı: '.|.|#|#|#|#|#',
  // Chiffres
  '0': '.###.|#...#|#..##|#.#.#|##..#|#...#|.###.',
  '1': '..#..|.##..|..#..|..#..|..#..|..#..|.###.',
  '2': '.###.|#...#|....#|...#.|..#..|.#...|#####',
  '3': '.###.|#...#|....#|..##.|....#|#...#|.###.',
  '4': '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.',
  '5': '#####|#....|####.|....#|....#|#...#|.###.',
  '6': '.###.|#....|#....|####.|#...#|#...#|.###.',
  '7': '#####|....#|...#.|..#..|.#...|.#...|.#...',
  '8': '.###.|#...#|#...#|.###.|#...#|#...#|.###.',
  '9': '.###.|#...#|#...#|.####|....#|....#|.###.',
  // Ponctuation et symboles
  ' ': '...',
  '.': '.|.|.|.|.|.|#',
  ',': '..|..|..|..|..|..|.#|#.',
  '!': '#|#|#|#|#|.|#',
  '?': '.###.|#...#|....#|...#.|..#..|.....|..#..',
  ':': '.|.|#|.|.|#|.',
  ';': '..|..|.#|..|..|.#|#.',
  "'": '#|#',
  '"': '#.#|#.#',
  '-': '...|...|...|###',
  '+': '...|...|.#.|###|.#.',
  '=': '....|....|####|....|####',
  '/': '....#|...#.|...#.|..#..|.#...|.#...|#....',
  '(': '.#|#.|#.|#.|#.|#.|.#',
  ')': '#.|.#|.#|.#|.#|.#|#.',
  '[': '##|#.|#.|#.|#.|#.|##',
  ']': '##|.#|.#|.#|.#|.#|##',
  '%': '##..#|##.#.|...#.|..#..|.#...|.#.##|#..##',
  '&': '.##..|#..#.|#.#..|.#...|#.#.#|#..#.|.##.#',
  '#': '.....|.#.#.|#####|.#.#.|#####|.#.#.',
  '*': '.....|#.#.#|.###.|#.#.#',
  '<': '...|..#|.#.|#..|.#.|..#',
  '>': '...|#..|.#.|..#|.#.|#..',
  _: '.....|.....|.....|.....|.....|.....|.....|#####',
  '«': '....|....|.#.#|#.#.|.#.#',
  '»': '....|....|#.#.|.#.#|#.#.',
  '…': '.....|.....|.....|.....|.....|.....|#.#.#',
  '·': '.|.|.|#',
  '°': '###|#.#|###',
  '×': '...|...|#.#|.#.|#.#',
  // Pictogrammes d'interface
  '▶': '#..|##.|###|##.|#..',
  '◀': '..#|.##|###|.##|..#',
  '▲': '.....|..#..|.###.|#####',
  '▼': '.....|#####|.###.|..#..',
  '♥': '.....|##.##|#####|#####|.###.|..#..',
  '★': '..#..|..#..|#####|.###.|.#.#.',
  '♪': '..##|..#.|..#.|..#.|###.|###.',
  '■': '...|...|###|###|###|###|###',
  '→': '.....|.....|...#.|#####|...#.|.....',
  '◆': '.....|..#..|.###.|#####|.###.|..#..',
  '←': '.....|.....|.#...|#####|.#...|.....',
  '□': '...|...|###|#.#|#.#|#.#|###',
};

// Diacritiques : position relative au haut de la glyphe de base.
const ACCENTS: Record<string, { rows: string[]; dy: number; below?: boolean }> = {
  acute: { rows: ['.#', '#.'], dy: 0 },
  grave: { rows: ['#.', '.#'], dy: 0 },
  circ: { rows: ['.#.', '#.#'], dy: 0 },
  trema: { rows: ['#.#'], dy: 1 },
  cedil: { rows: ['.#', '#.'], dy: 7, below: true },
};

const COMPOSED: Record<string, [string, keyof typeof ACCENTS]> = {
  é: ['e', 'acute'], è: ['e', 'grave'], ê: ['e', 'circ'], ë: ['e', 'trema'],
  à: ['a', 'grave'], â: ['a', 'circ'], ä: ['a', 'trema'],
  ù: ['u', 'grave'], û: ['u', 'circ'], ü: ['u', 'trema'],
  ô: ['o', 'circ'], ö: ['o', 'trema'],
  î: ['ı', 'circ'], ï: ['ı', 'trema'],
  ç: ['c', 'cedil'],
  É: ['E', 'acute'], È: ['E', 'grave'], Ê: ['E', 'circ'], À: ['A', 'grave'], Ç: ['C', 'cedil'],
  Ô: ['O', 'circ'], Î: ['I', 'circ'],
};

const ALIASES: Record<string, string> = {
  '’': "'", '‘': "'", '“': '"', '”': '"', '\u00a0': ' ', '\u202f': ' ', '–': '-', '—': '-',
  œ: 'oe', Œ: 'OE', æ: 'ae', Æ: 'AE',
};

export const GLYPH_H = 9;
/** Hauteur de capitale (pour centrer verticalement). */
export const CAP_H = 7;
export const LINE_H = 12;

interface Glyph {
  w: number;
  /** Pixels (x,y) relatifs ; y peut être négatif (accent sur capitale). */
  px: Array<[number, number]>;
}

function parse(src: string): Glyph {
  const rows = src.split('|');
  const w = Math.max(...rows.map((r) => r.length));
  const px: Array<[number, number]> = [];
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) if (r[x] === '#') px.push([x, y]);
  });
  return { w, px };
}

const glyphs = new Map<string, Glyph>();
for (const [ch, src] of Object.entries(G)) glyphs.set(ch, parse(src));
for (const [ch, [base, acc]] of Object.entries(COMPOSED)) {
  const b = glyphs.get(base)!;
  const a = ACCENTS[acc];
  const isCap = base === base.toUpperCase() && base !== 'ı';
  const aw = a.rows[0].length;
  const w = Math.max(b.w, aw);
  const bx = Math.floor((w - b.w) / 2);
  const ax = Math.floor((w - aw) / 2);
  const px: Array<[number, number]> = b.px.map(([x, y]) => [x + bx, y]);
  const top = a.below ? a.dy : isCap ? a.dy - 3 : a.dy;
  a.rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) if (r[x] === '#') px.push([x + ax, top + y]);
  });
  glyphs.set(ch, { w, px });
}

function glyphFor(ch: string): Glyph {
  return glyphs.get(ch) ?? glyphs.get('?')!;
}

function normalize(text: string): string {
  let out = '';
  for (const ch of text) out += ALIASES[ch] ?? ch;
  return out;
}

/** Atlas blanc unique, recoloré par couleur et mis en cache. */
const ATLAS_PAD = 3; // marge haute pour les accents des capitales
const CELL_W = 8;
const CELL_H = GLYPH_H + ATLAS_PAD;
const charIndex = new Map<string, number>();
let atlas: HTMLCanvasElement | null = null;
const tinted = new Map<string, HTMLCanvasElement>();

function buildAtlas(): HTMLCanvasElement {
  const chars = [...glyphs.keys()];
  const cols = 32;
  const rows = Math.ceil(chars.length / cols);
  const c = document.createElement('canvas');
  c.width = cols * CELL_W;
  c.height = rows * CELL_H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  chars.forEach((ch, i) => {
    charIndex.set(ch, i);
    const ox = (i % cols) * CELL_W;
    const oy = Math.floor(i / cols) * CELL_H + ATLAS_PAD;
    for (const [x, y] of glyphs.get(ch)!.px) g.fillRect(ox + x, oy + y, 1, 1);
  });
  return c;
}

function tintedAtlas(color: string): HTMLCanvasElement {
  let t = tinted.get(color);
  if (t) return t;
  atlas ??= buildAtlas();
  t = document.createElement('canvas');
  t.width = atlas.width;
  t.height = atlas.height;
  const g = t.getContext('2d')!;
  g.drawImage(atlas, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, t.width, t.height);
  tinted.set(color, t);
  return t;
}

export function measure(text: string, scale = 1): number {
  let w = 0;
  for (const ch of normalize(text)) w += glyphFor(ch).w + 1;
  return Math.max(0, w - 1) * scale;
}

export interface TextOpts {
  color?: string;
  shadow?: string | null;
  scale?: number;
  align?: 'left' | 'center' | 'right';
  alpha?: number;
}

/** Dessine du texte ; (x, y) = coin haut-gauche des capitales. */
export function drawText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, o: TextOpts = {}): number {
  const s = o.scale ?? 1;
  const str = normalize(text);
  const w = measure(str, s);
  const cx = Math.round(o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x);
  const cy = Math.round(y);
  const prevAlpha = ctx.globalAlpha;
  if (o.alpha != null) ctx.globalAlpha = prevAlpha * o.alpha;
  const shadow = o.shadow === undefined ? '#0a0b1e' : o.shadow;
  const passes: Array<[string, number]> = shadow ? [[shadow, s], [o.color ?? '#f2f4ff', 0]] : [[o.color ?? '#f2f4ff', 0]];
  for (const [color, off] of passes) {
    const img = tintedAtlas(color);
    let px = cx + off;
    for (const ch of str) {
      const g = glyphFor(ch);
      const i = charIndex.get(glyphs.has(ch) ? ch : '?')!;
      const sx = (i % 32) * CELL_W;
      const sy = Math.floor(i / 32) * CELL_H;
      ctx.drawImage(img, sx, sy, CELL_W, CELL_H, px, cy + off - ATLAS_PAD * s, CELL_W * s, CELL_H * s);
      px += (g.w + 1) * s;
    }
  }
  ctx.globalAlpha = prevAlpha;
  return w;
}

/** Coupe un texte en lignes d'une largeur maximale (en pixels internes). */
export function wrap(text: string, maxW: number, scale = 1): string[] {
  const lines: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const test = line ? `${line} ${word}` : word;
      if (measure(test, scale) > maxW && line) {
        lines.push(line);
        line = word;
      } else line = test;
    }
    lines.push(line);
  }
  return lines;
}

/** Plus grand facteur entier (≤ max, ≥ 1) pour que le texte tienne dans maxW. */
export function fitScale(text: string, maxW: number, max: number): number {
  const w1 = measure(text, 1);
  return Math.max(1, Math.min(max, Math.floor(maxW / Math.max(1, w1))));
}
