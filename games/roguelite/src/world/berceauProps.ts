import * as THREE from 'three';
import { tr } from '../core/i18n';
import { PartKit, block, prism, charMaterial, type CharMat } from '../game/lowpoly';
import { ps1 } from '../core/retro';

// Accessoires de décor du Berceau (v2.0, étape 3 ter) : pupitres, casiers, râtelier d'implants,
// baie d'archives, table d'examen, plaques de signalétique. Même langage que les personnages
// (lowpoly.ts) : volumes chanfreinés, usure peinte dans les sommets, textures 32–64 px au plus
// proche, pièces fusionnées par matériau. Origine au sol (y = 0), face avant vers +z.

export interface Prop {
  group: THREE.Group;
  update?(t: number, dt: number): void;
  dispose(): void;
  /** Emprise au sol en repère local (collisions). */
  obstacle?: { x0: number; z0: number; x1: number; z1: number; h: number };
}

// ---------------------------------------------------------------- police pixel 3×5

const FONT: Record<string, string> = {
  A: '.#./#.#/###/#.#/#.#', B: '##./#.#/##./#.#/##.', C: '.##/#../#../#../.##', D: '##./#.#/#.#/#.#/##.',
  E: '###/#../##./#../###', F: '###/#../##./#../#..', G: '.##/#../#.#/#.#/.##', H: '#.#/#.#/###/#.#/#.#',
  I: '###/.#./.#./.#./###', J: '..#/..#/..#/#.#/.#.', K: '#.#/#.#/##./#.#/#.#', L: '#../#../#../#../###',
  M: '#.#/###/###/#.#/#.#', N: '##./#.#/#.#/#.#/#.#', O: '.#./#.#/#.#/#.#/.#.', P: '##./#.#/##./#../#..',
  Q: '.#./#.#/#.#/##./.##', R: '##./#.#/##./#.#/#.#', S: '.##/#../.#./..#/##.', T: '###/.#./.#./.#./.#.',
  U: '#.#/#.#/#.#/#.#/###', V: '#.#/#.#/#.#/#.#/.#.', W: '#.#/#.#/###/###/#.#', X: '#.#/#.#/.#./#.#/#.#',
  Y: '#.#/#.#/.#./.#./.#.', Z: '###/..#/.#./#../###',
  '0': '###/#.#/#.#/#.#/###', '1': '.#./##./.#./.#./###', '2': '##./..#/.#./#../###', '3': '##./..#/.#./..#/##.',
  '4': '#.#/#.#/###/..#/..#', '5': '###/#../##./..#/##.', '6': '.##/#../###/#.#/###', '7': '###/..#/.#./.#./.#.',
  '8': '###/#.#/###/#.#/###', '9': '###/#.#/###/..#/##.',
  '-': '.../.../###/.../...', '.': '.../.../.../.../.#.', ':': '.../.#./.../.#./...', '/': '..#/..#/.#./#../#..',
  '%': '#.#/..#/.#./#../#.#', '+': '.../.#./###/.#./...', '_': '.../.../.../.../###', '>': '#../.#./..#/.#./#..',
  '<': '..#/.#./#../.#./..#', '!': '.#./.#./.#./.../.#.', '#': '#.#/###/#.#/###/#.#', '°': '##./##./.../.../...',
};

function norm(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
}

/** Texte en pixels (police 3×5, pas de 4 px × `sc`). */
function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, color: string, sc = 1) {
  g.fillStyle = color;
  let cx = x;
  for (const ch of norm(s)) {
    const gl = FONT[ch];
    if (gl) {
      const rows = gl.split('/');
      for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) if (rows[r][k] === '#') g.fillRect(cx + k * sc, y + r * sc, sc, sc);
    }
    cx += 4 * sc;
  }
}

const textW = (s: string, sc = 1) => Math.max(0, norm(s).length * 4 * sc - sc);
const rect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const px = (g: CanvasRenderingContext2D, x: number, y: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), 1, 1);
};
/** Aléa déterministe dans [0, 1). */
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const BG = '#05090e';
const CYAN = '#7df9ff';
const AMBER = '#ffb347';
const MAGENTA = '#ff4fd8';
const GREEN = '#3dff8b';
const RED = '#ff3355';
const DIM = '#24475a';

// ---------------------------------------------------------------- contexte de construction

type Drawer = (g: CanvasRenderingContext2D, t: number) => void;

class Ctx {
  readonly group = new THREE.Group();
  readonly kit = new PartKit();
  private own: { dispose(): void }[] = [];
  private mats = new Map<string, THREE.Material>();
  private redraws: ((t: number) => void)[] = [];
  private last = -1;

  mat(kind: CharMat, color: string): THREE.Material {
    const key = kind + color;
    let m = this.mats.get(key);
    if (!m) {
      m = charMaterial(kind, color);
      this.mats.set(key, m);
      this.own.push(m);
    }
    return m;
  }

  track<T extends { dispose(): void }>(o: T): T {
    this.own.push(o);
    return o;
  }

  add(mat: THREE.Material, geo: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, wear = 0.1) {
    this.kit.add(this.group, mat, geo, x, y, z, rx, ry, rz, wear);
  }

  /** Texture de canvas au plus proche. */
  canvas(w: number, h: number) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d')!;
    const tex = this.track(new THREE.CanvasTexture(cv));
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    return { cv, g, tex };
  }

  /** Matériau de décalque (pochoir) : texture à fond transparent, éclairée. */
  decal(tex: THREE.Texture) {
    return this.track(
      ps1(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, metalness: 0.05, transparent: true, alphaTest: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
    );
  }

  /** Écran animé (canvas `cw × ch`, plan `sw × sh` m), redessiné au plus à 4 Hz. */
  screen(cw: number, ch: number, sw: number, sh: number, draw: Drawer) {
    const { g, tex } = this.canvas(cw, ch);
    const mat = this.track(ps1(new THREE.MeshBasicMaterial({ map: tex })));
    const geo = this.track(new THREE.PlaneGeometry(sw, sh));
    const mesh = new THREE.Mesh(geo, mat);
    this.group.add(mesh);
    this.redraws.push(t => {
      draw(g, t);
      // trame de balayage
      g.fillStyle = 'rgba(0,0,0,0.22)';
      for (let y = 1; y < ch; y += 2) g.fillRect(0, y, cw, 1);
      tex.needsUpdate = true;
    });
    this.redraws[this.redraws.length - 1](0);
    return mesh;
  }

  /** Redessine les écrans toutes les 0,25 s. */
  tick(t: number) {
    if (this.last >= 0 && t - this.last < 0.249) return;
    this.last = t;
    for (const r of this.redraws) r(t);
  }

  /** Fusionne, classe les matériaux transparents après les opaques ; renvoie le nombre de maillages. */
  finish(): number {
    this.kit.build();
    this.own.push(...this.kit.geos);
    let n = 0;
    this.group.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      n++;
      if ((m.material as THREE.Material).transparent) m.renderOrder = 2;
    });
    this.group.userData.meshes = n;
    return n;
  }

  dispose() {
    this.group.parent?.remove(this.group);
    for (const o of this.own) o.dispose();
    this.own = [];
    this.redraws = [];
  }
}

/** Quad dont les UV couvrent la case (col, row) d'un atlas `cols × rows`. */
function slotQuad(w: number, h: number, col: number, row: number, cols: number, rows: number) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (col + uv.getX(i)) / cols, 1 - (row + 1 - uv.getY(i)) / rows);
  }
  return g;
}

const NAMES = ['MARCHAND', 'OKAFOR', 'LINDQVIST', 'TAKEDA', 'VOSS', 'ADEYEMI', 'CORTEZ', 'NAKAMURA'];

// ---------------------------------------------------------------- consoles

type ConsoleKind = 'cuve' | 'tactique' | 'labo';

function ecg(u: number) {
  const g = (m: number, s: number) => Math.exp(-0.5 * ((u - m) / s) ** 2);
  return 0.14 * g(0.15, 0.04) - 0.14 * g(0.3, 0.02) + g(0.35, 0.02) - 0.3 * g(0.41, 0.02) + 0.22 * g(0.65, 0.06);
}

function drawCuveMain(g: CanvasRenderingContext2D, t: number) {
  rect(g, 0, 0, 128, 64, BG);
  text(g, tr('CUVE 02 / IMPRESSION'), 3, 2, AMBER);
  rect(g, 0, 9, 128, 1, DIM);
  // électrocardiogramme défilant
  rect(g, 3, 12, 68, 27, '#07151b');
  g.fillStyle = DIM;
  g.fillRect(3, 12, 68, 1);
  g.fillRect(3, 38, 68, 1);
  for (let x = 8; x < 70; x += 8) rect(g, 3 + x, 13, 1, 25, '#0c2530');
  let py = 0;
  for (let x = 0; x < 66; x++) {
    const u = ((((x + t * 22) % 33) + 33) % 33) / 33;
    const y = Math.round(33 - ecg(u) * 17);
    const y0 = x === 0 ? y : Math.min(py, y);
    const y1 = x === 0 ? y : Math.max(py, y);
    rect(g, 4 + x, y0, 1, y1 - y0 + 1, x < 14 ? '#1b9b57' : GREEN);
    py = y;
  }
  // constantes
  const bpm = 72 + Math.round(Math.sin(t * 1.3) * 3);
  const sp = 98 - (Math.sin(t * 0.7) > 0.8 ? 1 : 0);
  const rows: [string, string][] = [[tr('FC'), String(bpm).padStart(3, '0')], ['SPO2', `${sp}%`], ['TEMP', `${(36.6 + Math.sin(t * 0.4) * 0.2).toFixed(1)}`], [tr('TA'), '12/8']];
  rows.forEach(([k, v], i) => {
    text(g, k, 76, 13 + i * 7, '#5fa4b4');
    text(g, v, 100, 13 + i * 7, GREEN);
  });
  // barre d'impression
  const p = (t / 24) % 1;
  text(g, tr('IMPRESSION {n}%', { n: String(Math.floor(p * 100)).padStart(3, '0') }), 3, 42, CYAN);
  rect(g, 3, 49, 122, 9, DIM);
  rect(g, 4, 50, 120, 7, BG);
  const n = 30;
  const f = Math.floor(p * n);
  for (let i = 0; i < n; i++) {
    if (i < f) rect(g, 5 + i * 4, 51, 3, 5, AMBER);
    else if (i === f && Math.floor(t * 4) % 2 === 0) rect(g, 5 + i * 4, 51, 3, 5, '#ffffff');
  }
  text(g, tr('REPLIQUE R-0412  PHASE {n}/5', { n: 1 + Math.floor(p * 5) }), 3, 59, '#6a8294');
}

function drawCuveSide(g: CanvasRenderingContext2D, t: number) {
  rect(g, 0, 0, 64, 48, BG);
  text(g, 'BIO-CUVE', 3, 2, CYAN);
  if (Math.floor(t * 2) % 2 === 0) text(g, 'OK', 50, 2, GREEN);
  rect(g, 0, 9, 64, 1, DIM);
  for (let i = 0; i < 5; i++) {
    const h = 6 + 18 * (0.5 + 0.5 * Math.sin(t * (0.8 + i * 0.3) + i * 1.7));
    rect(g, 5 + i * 11, 12, 8, 26, '#07151b');
    rect(g, 5 + i * 11, 38 - h, 8, h, i % 2 ? CYAN : '#3fb7c4');
    text(g, 'ABCDE'[i], 7 + i * 11, 41, '#5fa4b4');
  }
}

let planetSprite: HTMLCanvasElement | null = null;
function planet() {
  if (planetSprite) return planetSprite;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 40;
  const g = cv.getContext('2d')!;
  const img = g.createImageData(40, 40);
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const nx = (x - 19.5) / 19;
      const ny = (y - 19.5) / 19;
      const d = nx * nx + ny * ny;
      if (d > 1) continue;
      const nz = Math.sqrt(1 - d);
      const k = Math.max(0.12, nx * -0.5 + ny * -0.45 + nz * 0.75);
      const band = 0.85 + 0.15 * Math.sin(y * 0.9 + Math.sin(x * 0.3) * 1.5);
      const i = (y * 40 + x) * 4;
      img.data[i] = (20 + 80 * k) * band;
      img.data[i + 1] = (70 + 150 * k) * band;
      img.data[i + 2] = (84 + 150 * k) * band;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  planetSprite = cv;
  return cv;
}

function drawTactMain(g: CanvasRenderingContext2D, t: number) {
  rect(g, 0, 0, 128, 64, BG);
  text(g, 'THESSA-IV', 3, 2, AMBER);
  text(g, tr('ORBITE 07H'), 3, 58, '#6a8294');
  rect(g, 80, 0, 1, 64, DIM);
  const cx = 40;
  const cy = 34;
  const orbit = (back: boolean) => {
    for (let a = 0; a < Math.PI * 2; a += 0.05) {
      if ((Math.sin(a) < 0) === back) px(g, cx + Math.cos(a) * 36, cy + Math.sin(a) * 9, DIM);
    }
  };
  orbit(true);
  g.drawImage(planet(), cx - 20, cy - 20);
  // zones : repères qui tournent avec la planète
  for (let k = 0; k < 4; k++) {
    const lon = t * 0.25 + k * 1.7;
    const lat = (k % 2 ? 0.5 : -0.35) + k * 0.05;
    if (Math.cos(lon) > 0.1) {
      const zx = cx + 18 * Math.sin(lon) * Math.cos(lat);
      const zy = cy - 18 * Math.sin(lat);
      rect(g, zx - 1, zy - 1, 3, 3, k === 3 && Math.floor(t * 2) % 2 ? RED : AMBER);
    }
  }
  orbit(false);
  // satellite et sa traînée
  for (let k = 5; k >= 0; k--) {
    const a = t * 0.6 - k * 0.09;
    const s = k === 0 ? 2 : 1;
    rect(g, cx + Math.cos(a) * 36 - s / 2, cy + Math.sin(a) * 9 - s / 2, s, s, k === 0 ? '#ffffff' : AMBER);
  }
  // liste des secteurs
  text(g, tr('SECTEURS'), 84, 3, CYAN);
  const zones: [string, string][] = [['STATION', GREEN], ['COLONIE', GREEN], ['RUCHE', AMBER], ['SURFACE', RED], ['NOYAU', '#445766']];
  zones.forEach(([n, c], i) => {
    const blink = c === RED && Math.floor(t * 3) % 2 === 0;
    text(g, n, 84, 14 + i * 8, '#9fb4c8');
    rect(g, 119, 14 + i * 8, 4, 4, blink ? BG : c);
  });
  text(g, tr('LIEN OK'), 84, 58, GREEN);
}

function drawTactSide(g: CanvasRenderingContext2D, t: number) {
  rect(g, 0, 0, 64, 48, BG);
  text(g, 'RADAR', 3, 2, CYAN);
  rect(g, 0, 9, 64, 1, DIM);
  const cx = 32;
  const cy = 27;
  for (let a = 0; a < Math.PI * 2; a += 0.08) {
    px(g, cx + Math.cos(a) * 16, cy + Math.sin(a) * 16, DIM);
    if (a < 3.1) px(g, cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, '#12303c');
  }
  rect(g, cx - 16, cy, 33, 1, '#12303c');
  rect(g, cx, cy - 16, 1, 33, '#12303c');
  const sw = (t * 1.5) % (Math.PI * 2);
  for (let r = 0; r < 16; r++) px(g, cx + Math.cos(sw) * r, cy + Math.sin(sw) * r, GREEN);
  for (let k = 0; k < 4; k++) {
    const a = k * 1.6 + 0.4;
    const r = 6 + hash(k + 3) * 9;
    const age = (((sw - a) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2);
    g.globalAlpha = Math.max(0.1, 1 - age * 1.2);
    rect(g, cx + Math.cos(a) * r - 1, cy + Math.sin(a) * r - 1, 3, 3, k === 2 ? RED : AMBER);
    g.globalAlpha = 1;
  }
  text(g, tr('CONTACTS 004'), 3, 43, '#6a8294');
}

function blobR(a: number) {
  return 13 + 3.5 * Math.sin(5 * a + 0.4) + 2 * Math.sin(9 * a + 1) + 1.5 * Math.sin(2 * a);
}

function drawLaboMain(g: CanvasRenderingContext2D, t: number) {
  rect(g, 0, 0, 128, 64, BG);
  text(g, tr('SPECIMEN 07'), 3, 2, AMBER);
  rect(g, 0, 9, 128, 1, DIM);
  const cx = 36;
  const cy = 36;
  const ys = 14 + ((t * 13) % 44);
  const path = () => {
    g.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.1) {
      const r = blobR(a);
      const x = cx + Math.cos(a) * r * 1.2;
      const y = cy + Math.sin(a) * r;
      if (a === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
  };
  rect(g, 6, 13, 60, 46, '#07151b');
  path();
  g.fillStyle = '#0b2f33';
  g.fill();
  g.save();
  g.beginPath();
  g.rect(0, 0, 128, ys);
  g.clip();
  path();
  g.fillStyle = '#1a8f8a';
  g.fill();
  for (let k = 0; k < 7; k++) {
    const a = k * 0.9;
    const r = 3 + hash(k) * 8;
    rect(g, cx + Math.cos(a) * r * 1.2, cy + Math.sin(a) * r, 2, 2, k % 3 === 0 ? MAGENTA : '#7df9ff');
  }
  g.restore();
  for (let a = 0; a < Math.PI * 2; a += 0.06) px(g, cx + Math.cos(a) * blobR(a) * 1.2, cy + Math.sin(a) * blobR(a), CYAN);
  rect(g, 6, ys, 60, 1, MAGENTA);
  g.globalAlpha = 0.35;
  rect(g, 6, ys - 2, 60, 2, MAGENTA);
  g.globalAlpha = 1;
  // coins de cadrage
  for (const [x, y] of [[6, 13], [63, 13], [6, 56], [63, 56]]) rect(g, x, y, 4, 1, AMBER), rect(g, x, y, 1, 4, AMBER);
  const prog = Math.floor(((ys - 14) / 44) * 100);
  text(g, tr('MASSE 41.2'), 72, 13, '#9fb4c8');
  text(g, tr('DENS 0.88'), 72, 20, '#9fb4c8');
  text(g, tr('ANOM'), 72, 27, '#9fb4c8');
  if (Math.floor(t * 2) % 2 === 0) text(g, tr('ALERTE'), 92, 27, RED);
  const s = Math.floor(t * 4);
  for (let r = 0; r < 3; r++) {
    let line = '';
    for (let k = 0; k < 4; k++) line += Math.floor(hash(s * 0.37 + r * 7 + k) * 255).toString(16).padStart(2, '0') + ' ';
    text(g, line, 72, 36 + r * 7, '#3fa0a8');
  }
  text(g, tr('SCAN {n}%', { n: String(prog).padStart(3, '0') }), 72, 58, MAGENTA);
}

function drawLaboSide(g: CanvasRenderingContext2D, t: number) {
  rect(g, 0, 0, 64, 48, BG);
  text(g, tr('SPECTRE'), 3, 2, MAGENTA);
  rect(g, 0, 9, 64, 1, DIM);
  for (let i = 0; i < 14; i++) {
    const v = 0.5 + 0.5 * Math.sin(t * 2 + i * 0.7) * Math.cos(t * 0.7 + i);
    const h = 3 + 26 * v * (0.5 + 0.5 * Math.sin(i * 0.45 + 1));
    rect(g, 4 + i * 4, 40 - h, 3, h, i < 7 ? CYAN : MAGENTA);
  }
  rect(g, 3, 41, 58, 1, DIM);
  text(g, tr('PIC 0.62 THZ'), 3, 43, '#6a8294');
}

/** Pupitre de travail (~1,6 × 0,95 × 0,8 m) à écrans animés. */
export function consoleProps(kind: ConsoleKind = 'cuve'): Prop {
  const c = new Ctx();
  const V = {
    cuve: { body: '#c3ceda', acc: CYAN },
    tactique: { body: '#a9b6c8', acc: AMBER },
    labo: { body: '#d4d9df', acc: MAGENTA },
  }[kind];
  const body = c.mat('plate', V.body);
  const dark = c.mat('flat', '#171c23');
  const rub = c.mat('rubber', '#2a2f37');
  const acc = c.mat('glow', V.acc);
  const white = c.mat('cloth', '#e6e9ee');
  const metal = c.mat('plate', '#7a8696');
  const ECK = new THREE.Euler();

  // caisson, plan de travail, plinthe
  c.add(dark, block(1.46, 0.1, 0.7, { c: 0.02 }), 0, 0.05, 0);
  c.add(body, block(1.56, 0.8, 0.76, { c: 0.03 }), 0, 0.5, 0);
  c.add(body, block(1.6, 0.05, 0.8, { c: 0.02 }), 0, 0.925, 0.0, 0, 0, 0, 0.14);
  c.add(acc, block(1.3, 0.02, 0.01, { c: 0.004 }), 0, 0.8, 0.385);
  // façade : tiroirs sombres, poignées, grille d'aération
  for (const x of [-0.5, -0.1]) {
    c.add(dark, block(0.34, 0.4, 0.02, { c: 0.008 }), x, 0.5, 0.385);
    c.add(rub, block(0.16, 0.025, 0.03, { c: 0.008 }), x, 0.62, 0.4);
  }
  for (let i = 0; i < 6; i++) c.add(dark, block(0.3, 0.018, 0.02, { c: 0.005 }), 0.47, 0.3 + i * 0.065, 0.385);
  c.add(metal, block(0.36, 0.3, 0.02, { c: 0.008 }), 0.47, 0.5, 0.377, 0, 0, 0, 0.18);
  for (let i = 0; i < 6; i++) c.add(dark, block(0.3, 0.018, 0.02, { c: 0.005 }), 0.47, 0.37 + i * 0.045, 0.39);

  // écrans inclinés sur bras
  const mount = (sw: number, sh: number, cw: number, ch: number, x: number, y: number, z: number, rx: number, ry: number, draw: Drawer) => {
    ECK.set(rx, ry, 0);
    const o = new THREE.Vector3(0, 0, 0.03).applyEuler(ECK);
    const ob = new THREE.Vector3(0, 0, -0.065).applyEuler(ECK);
    c.add(dark, block(sw + 0.05, sh + 0.05, 0.05, { c: 0.012 }), x, y, z, rx, ry, 0);
    c.add(body, block(sw * 0.8, sh * 0.8, 0.09, { wt: sw * 0.45, dt: 0.05, c: 0.02 }), x + ob.x, y + ob.y, z + ob.z, rx, ry, 0);
    const mesh = c.screen(cw, ch, sw, sh, draw);
    mesh.position.set(x + o.x, y + o.y, z + o.z);
    mesh.rotation.copy(ECK);
    // bras de support
    c.add(metal, prism(0.02, 0.028, y - 0.97, 6), x, 0.97 + (y - 0.97) / 2 - 0.02, z - 0.08);
    c.add(rub, block(0.2, 0.025, 0.16, { c: 0.008 }), x, 0.9625, z - 0.08);
  };
  const draws = {
    cuve: [drawCuveMain, drawCuveSide],
    tactique: [drawTactMain, drawTactSide],
    labo: [drawLaboMain, drawLaboSide],
  }[kind];
  mount(0.72, 0.36, 128, 64, -0.12, 1.3, -0.22, -0.3, 0, draws[0]);
  mount(0.4, 0.3, 64, 48, 0.58, 1.25, -0.12, -0.3, -0.45, draws[1]);

  // clavier, tasse, câbles
  c.add(dark, block(0.44, 0.03, 0.16, { c: 0.008 }), -0.12, 0.965, 0.2, -0.05, 0, 0);
  for (let r = 0; r < 3; r++) c.add(rub, block(0.38, 0.012, 0.03, { c: 0.004 }), -0.12, 0.985 - r * 0.0, 0.15 + r * 0.04, -0.05);
  for (let i = 0; i < 4; i++) c.add(acc, block(0.025, 0.006, 0.02, { c: 0.002 }), -0.24 + i * 0.07, 0.992, 0.192, -0.05);
  c.add(white, prism(0.04, 0.035, 0.09, 8), -0.62, 0.995, 0.22);
  c.add(white, block(0.03, 0.05, 0.015, { c: 0.005 }), -0.67, 0.995, 0.22);
  c.add(dark, prism(0.034, 0.034, 0.005, 8), -0.62, 1.04, 0.22);
  c.add(rub, prism(0.01, 0.01, 0.35, 5), -0.3, 0.965, -0.02, Math.PI / 2, 0.2, 0);
  c.add(rub, prism(0.012, 0.012, 0.85, 5), 0.3, 0.5, -0.42);
  c.add(rub, prism(0.012, 0.012, 0.5, 5), 0.5, 0.015, -0.42, 0, 0, Math.PI / 2 - 0.2);
  c.add(rub, prism(0.012, 0.012, 0.4, 5), -0.55, 0.77, -0.43, 0, 0, 0.2);

  // accessoires propres à chaque variante
  let spinner: THREE.Mesh | null = null;
  if (kind === 'cuve') {
    c.add(dark, block(0.16, 0.03, 0.06, { c: 0.008 }), 0.32, 0.965, 0.05);
    for (let i = 0; i < 3; i++) c.add(acc, prism(0.014, 0.014, 0.1, 6), 0.27 + i * 0.05, 1.03, 0.05);
  } else if (kind === 'tactique') {
    c.add(dark, prism(0.09, 0.1, 0.03, 12), 0.3, 0.965, 0.2);
    c.add(acc, prism(0.06, 0.06, 0.006, 12), 0.3, 0.984, 0.2);
    const g = c.track(new THREE.OctahedronGeometry(0.05));
    spinner = new THREE.Mesh(g, c.track(ps1(new THREE.MeshBasicMaterial({ color: AMBER, wireframe: true }))));
    spinner.position.set(0.3, 1.16, 0.2);
    c.group.add(spinner);
  } else {
    c.add(dark, block(0.14, 0.02, 0.2, { c: 0.006 }), 0.3, 0.96, 0.18);
    c.add(metal, prism(0.015, 0.02, 0.2, 6), 0.3, 1.07, 0.12, 0.2);
    c.add(rub, prism(0.018, 0.018, 0.12, 6), 0.3, 1.05, 0.2, -0.45);
    for (const x of [-0.5, -0.4]) {
      c.add(c.mat('glass', '#9fe8ff'), prism(0.05, 0.05, 0.014, 10), x, 0.975, 0.0);
      c.add(acc, prism(0.04, 0.04, 0.006, 10), x, 0.972, 0.0);
    }
  }

  c.finish();
  return {
    group: c.group,
    update(t) {
      c.tick(t);
      if (spinner) {
        spinner.rotation.y = t * 1.2;
        spinner.position.y = 1.16 + Math.sin(t * 2) * 0.015;
      }
    },
    dispose: () => c.dispose(),
    obstacle: { x0: -0.8, z0: -0.4, x1: 0.8, z1: 0.4, h: 1.0 },
  };
}

// ---------------------------------------------------------------- casiers

/** Rangée de `n` casiers (0,5 m chacun), dont un entrouvert avec une combinaison pendue. */
export function lockerBank(n = 4, color = '#b4c0cf'): Prop {
  n = Math.max(1, Math.round(n));
  const c = new Ctx();
  const body = c.mat('plate', color);
  const door = c.mat('plate', color);
  const dark = c.mat('flat', '#14181e');
  const rub = c.mat('rubber', '#2b3038');
  const glow = c.mat('glow', AMBER);
  const suit = c.mat('cloth', '#c8742c');
  const steel = c.mat('plate', '#8c97a6');

  // atlas de pochoirs : 8 cases de 32 × 16 (nom + matricule)
  const { g, tex } = c.canvas(64, 64);
  for (let s = 0; s < 8; s++) {
    const ox = (s % 2) * 32;
    const oy = Math.floor(s / 2) * 16;
    const nm = NAMES[s % NAMES.length];
    text(g, nm, ox + Math.floor((31 - textW(nm)) / 2), oy + 3, '#1b2028');
    const id = `R-${String(Math.floor(hash(s + 11) * 9000) + 1000)}`;
    text(g, id, ox + Math.floor((31 - textW(id)) / 2), oy + 10, '#b5651d');
    // écaillures
    for (let k = 0; k < 7; k++) {
      g.clearRect(ox + Math.floor(hash(s * 9 + k) * 31), oy + Math.floor(hash(s * 5 + k + 3) * 15), 1 + (k % 2), 1);
    }
  }
  tex.needsUpdate = true;
  const label = c.decal(tex);

  const W = n * 0.5;
  const open = Math.min(n - 1, Math.floor(n / 2));
  for (let i = 0; i < n; i++) {
    const cx = -W / 2 + 0.25 + i * 0.5;
    if (i === open) {
      // caisson creux : dos, flancs, dessus, dessous, étagère, fond sombre
      c.add(body, block(0.5, 0.04, 0.5, { c: 0.01 }), cx, 0.02, 0);
      c.add(body, block(0.5, 0.06, 0.5, { c: 0.01 }), cx, 1.87, 0);
      c.add(body, block(0.025, 1.9, 0.5, { c: 0.006 }), cx - 0.2375, 0.95, 0);
      c.add(body, block(0.025, 1.9, 0.5, { c: 0.006 }), cx + 0.2375, 0.95, 0);
      c.add(body, block(0.5, 1.9, 0.03, { c: 0.008 }), cx, 0.95, -0.235);
      c.add(dark, new THREE.PlaneGeometry(0.44, 1.78), cx, 0.95, -0.218);
      c.add(steel, block(0.45, 0.025, 0.42, { c: 0.006 }), cx, 1.62, -0.02);
      c.add(rub, prism(0.012, 0.012, 0.42, 6), cx, 1.74, -0.03, 0, 0, Math.PI / 2);
      // combinaison pendue (torse, bras, jambes, col, bande lumineuse) et casque sur l'étagère
      const sz = -0.05;
      c.add(suit, block(0.32, 0.5, 0.14, { wt: 0.38, dt: 0.14, c: 0.03 }), cx, 1.38, sz);
      c.add(suit, block(0.12, 0.62, 0.11, { c: 0.025 }), cx - 0.08, 0.84, sz);
      c.add(suit, block(0.12, 0.62, 0.11, { c: 0.025 }), cx + 0.08, 0.84, sz + 0.01);
      c.add(suit, block(0.085, 0.5, 0.09, { c: 0.02 }), cx - 0.22, 1.35, sz, 0, 0, -0.08);
      c.add(suit, block(0.085, 0.5, 0.09, { c: 0.02 }), cx + 0.22, 1.35, sz, 0, 0, 0.08);
      c.add(rub, block(0.2, 0.06, 0.12, { c: 0.015 }), cx, 1.66, sz);
      c.add(rub, block(0.13, 0.05, 0.13, { c: 0.012 }), cx - 0.08, 0.5, sz + 0.02);
      c.add(rub, block(0.13, 0.05, 0.13, { c: 0.012 }), cx + 0.08, 0.5, sz + 0.03);
      c.add(glow, block(0.34, 0.02, 0.145, { c: 0.004 }), cx, 1.3, sz);
      c.add(steel, prism(0.07, 0.085, 0.1, 8), cx + 0.1, 1.68, -0.12);
      c.add(dark, block(0.1, 0.035, 0.03, { c: 0.008 }), cx + 0.1, 1.68, -0.045);
      // porte ouverte à environ 110°, charnière à gauche
      const hx = cx - 0.225;
      c.add(door, block(0.45, 1.78, 0.03, { c: 0.008 }), hx - 0.072, 0.95, 0.26 + 0.213, 0, -1.9, 0, 0.14);
      continue;
    }
    c.add(body, block(0.5, 1.9, 0.5, { c: 0.015 }), cx, 0.95, 0);
    c.add(door, block(0.45, 1.78, 0.03, { c: 0.008 }), cx, 0.95, 0.265, 0, 0, 0, 0.14);
    // grilles d'aération haute et basse
    for (let k = 0; k < 4; k++) c.add(dark, block(0.3, 0.014, 0.012, { c: 0.003 }), cx, 1.66 + k * 0.035, 0.282);
    for (let k = 0; k < 3; k++) c.add(dark, block(0.3, 0.014, 0.012, { c: 0.003 }), cx, 0.2 + k * 0.035, 0.282);
    c.add(rub, block(0.035, 0.15, 0.04, { c: 0.01 }), cx + 0.15, 1.0, 0.29);
    c.add(glow, block(0.03, 0.03, 0.01, { c: 0.004 }), cx - 0.17, 1.78, 0.282);
    c.add(label, slotQuad(0.34, 0.17, i % 2, Math.floor((i % 8) / 2), 2, 4), cx, 1.4, 0.2815);
  }
  // socle
  c.add(dark, block(W, 0.08, 0.52, { c: 0.01 }), 0, 0.04, 0.0, 0, 0, 0, 0.05);
  c.finish();
  return { group: c.group, dispose: () => c.dispose(), obstacle: { x0: -W / 2, z0: -0.25, x1: W / 2, z1: 0.3, h: 1.95 } };
}

// ---------------------------------------------------------------- râtelier d'implants

/** Râtelier de 5 capsules vitrées (1,7 × 1,95 × 0,45 m). */
export function implantRack(): Prop {
  const c = new Ctx();
  const frame = c.mat('plate', '#8d9bad');
  const dark = c.mat('flat', '#171c23');
  const rub = c.mat('rubber', '#2b3038');
  const glass = c.mat('glass', '#bff0ff');
  const mag = c.mat('glow', MAGENTA) as THREE.MeshBasicMaterial;
  const cy = c.mat('glow', CYAN) as THREE.MeshBasicMaterial;

  const { g, tex } = c.canvas(64, 32);
  for (let i = 0; i < 5; i++) {
    const ox = (i % 2) * 32;
    const oy = Math.floor(i / 2) * 8;
    text(g, `IMP-0${i + 1}`, ox + 4, oy + 1, '#1b2028');
  }
  tex.needsUpdate = true;
  const lab = c.decal(tex);
  const { g: g2, tex: tex2 } = c.canvas(32, 16);
  rect(g2, 0, 0, 32, 16, '#d8dbd2');
  rect(g2, 0, 0, 32, 3, '#ff4fd8');
  text(g2, tr('IMPLANTS'), 2, 5, '#1b2028');
  text(g2, 'NEANT CORP', 0, 11, '#7a3a60');
  for (let k = 0; k < 14; k++) px(g2, hash(k) * 32, hash(k + 9) * 16, '#8a919a');
  tex2.needsUpdate = true;
  const plaque = c.track(ps1(new THREE.MeshStandardMaterial({ map: tex2, roughness: 0.7, metalness: 0.1 })));

  // châssis
  c.add(frame, block(1.74, 0.16, 0.46, { c: 0.03 }), 0, 0.08, 0);
  c.add(frame, block(1.74, 0.18, 0.46, { c: 0.03 }), 0, 1.86, 0);
  c.add(dark, block(1.66, 1.7, 0.05, { c: 0.01 }), 0, 1.0, -0.17);
  for (let i = 0; i <= 5; i++) c.add(frame, block(0.05, 1.7, 0.12, { c: 0.012 }), -0.75 + i * 0.3, 1.0, -0.06);
  c.add(plaque, new THREE.PlaneGeometry(0.34, 0.17), 0, 1.86, 0.2325);
  for (let i = 0; i < 5; i++) {
    const x = -0.6 + i * 0.3;
    c.add(rub, prism(0.13, 0.13, 0.08, 10), x, 0.2, 0.04);
    c.add(rub, prism(0.13, 0.13, 0.06, 10), x, 1.78, 0.04);
    c.add(glass, prism(0.115, 0.115, 1.5, 10), x, 1.0, 0.04);
    c.add(rub, prism(0.008, 0.008, 1.5, 4), x, 1.0, 0.04);
    // implants variés
    const y = 1.02;
    if (i === 0) {
      c.add(mag, prism(0.03, 0.05, 0.4, 6), x, y, 0.04);
      c.add(cy, prism(0.065, 0.065, 0.012, 8), x, y + 0.14, 0.04);
    } else if (i === 1) {
      c.add(mag, block(0.08, 0.34, 0.05, { c: 0.01 }), x, y, 0.04);
      c.add(cy, block(0.04, 0.05, 0.06, { c: 0.008 }), x, y + 0.08, 0.04);
    } else if (i === 2) {
      for (let k = 0; k < 3; k++) c.add(mag, block(0.1 - k * 0.015, 0.07, 0.07, { c: 0.01 }), x, y - 0.14 + k * 0.14, 0.04, 0, k * 0.5, 0);
    } else if (i === 3) {
      for (let k = 0; k < 3; k++) c.add(mag, prism(0.05, 0.05, 0.05, 8), x, y - 0.12 + k * 0.12, 0.04);
      c.add(cy, prism(0.012, 0.012, 0.3, 4), x, y, 0.04);
    } else {
      c.add(mag, block(0.07, 0.36, 0.05, { c: 0.01 }), x, y, 0.04, 0, 0, 0.35);
      c.add(cy, prism(0.02, 0.02, 0.1, 6), x + 0.05, y - 0.1, 0.04);
    }
    // voyant d'état et étiquette
    c.add(cy, block(0.05, 0.025, 0.02, { c: 0.006 }), x, 1.69, 0.2);
    c.add(lab, slotQuad(0.24, 0.06, i % 2, Math.floor(i / 2), 2, 4), x, 0.08, 0.2335);
  }
  c.finish();
  const base = new THREE.Color(MAGENTA);
  return {
    group: c.group,
    update(t) {
      const k = 0.7 + 0.3 * Math.sin(t * 2.2);
      mag.color.copy(base).multiplyScalar(k);
      cy.color.set(CYAN).multiplyScalar(Math.sin(t * 3.1) > 0.6 ? 0.25 : 1);
    },
    dispose: () => c.dispose(),
    obstacle: { x0: -0.87, z0: -0.2, x1: 0.87, z1: 0.25, h: 2.0 },
  };
}

// ---------------------------------------------------------------- baie d'archives

/** Baie de serveurs (0,75 × 2,1 × 0,95 m) : tiroirs, diodes animées, afficheur. */
export function dataStack(): Prop {
  const c = new Ctx();
  const shell = c.mat('plate', '#4d5a6c');
  const face = c.mat('plate', '#b9c4d1');
  const dark = c.mat('flat', '#12161c');
  const rub = c.mat('rubber', '#2b3038');
  const cy = c.mat('glow', CYAN);

  c.add(shell, block(0.76, 2.1, 0.9, { c: 0.03 }), 0, 1.07, 0);
  for (const [x, z] of [[-0.3, -0.35], [0.3, -0.35], [-0.3, 0.35], [0.3, 0.35]]) c.add(rub, prism(0.05, 0.06, 0.05, 8), x, 0.025, z);
  const Y0 = 0.15;
  const P = 0.215;
  for (let i = 0; i < 8; i++) {
    const y = Y0 + P * i + P / 2;
    c.add(face, block(0.64, 0.19, 0.04, { c: 0.01 }), 0, y, 0.465, 0, 0, 0, 0.14);
    for (let k = 0; k < 3; k++) c.add(dark, block(0.3, 0.012, 0.01, { c: 0.003 }), -0.1, y - 0.045 + k * 0.03, 0.488);
    c.add(rub, block(0.12, 0.022, 0.03, { c: 0.007 }), -0.25, y + 0.055, 0.49);
  }
  // ouïes et câbles
  for (let k = 0; k < 5; k++) c.add(dark, block(0.5, 0.012, 0.01, { c: 0.003 }), 0, 2.08 - k * 0.03, 0.452);
  c.add(cy, block(0.5, 0.012, 0.01, { c: 0.003 }), 0, 0.1, 0.455);
  c.add(rub, prism(0.015, 0.015, 0.7, 5), 0.2, 1.7, -0.5, 0.0, 0, 0);
  c.add(rub, prism(0.015, 0.015, 0.7, 5), 0.25, 1.7, -0.5, 0.0, 0, 0);

  // diodes : 8 unités × 2 rangées × 4 voyants (texture 12 × 48, pixels transparents)
  const led = c.canvas(12, 48);
  const ledMat = c.track(ps1(new THREE.MeshBasicMaterial({ map: led.tex, transparent: true, alphaTest: 0.5 })));
  const ledGeo = c.track(new THREE.PlaneGeometry(0.12, P * 8));
  const ledMesh = new THREE.Mesh(ledGeo, ledMat);
  ledMesh.position.set(0.24, Y0 + P * 4, 0.4875);
  c.group.add(ledMesh);
  const drawLeds = (t: number) => {
    led.g.clearRect(0, 0, 12, 48);
    const cols = [GREEN, GREEN, AMBER, CYAN];
    for (let u = 0; u < 8; u++) {
      for (let r = 0; r < 2; r++) {
        for (let k = 0; k < 4; k++) {
          const id = u * 8 + r * 4 + k;
          const per = 0.5 + hash(id) * 2.5;
          const on = ((t / per + hash(id + 50)) % 1) < 0.35 + hash(id + 9) * 0.5;
          const bad = u === 6 && r === 0 && k === 3;
          if (on || bad) {
            const rr = bad && Math.floor(t * 4) % 2 === 0 ? RED : cols[(id + u) % 4];
            if (!bad || Math.floor(t * 4) % 2 === 0) rect(led.g, k * 3, (7 - u) * 6 + 1 + r * 2, 2, 1, rr);
          }
        }
      }
    }
    led.tex.needsUpdate = true;
  };
  drawLeds(0);

  // afficheur du haut (64 × 16)
  const disp = c.screen(64, 16, 0.44, 0.11, (g, t) => {
    rect(g, 0, 0, 64, 16, BG);
    text(g, tr('ARCHIVES'), 2, 1, AMBER);
    text(g, `${String(4096 - Math.floor(t * 0.7) % 90).padStart(4, '0')}TO`, 36, 1, '#5fa4b4');
    rect(g, 2, 8, 60, 6, DIM);
    rect(g, 3, 9, 58, 4, BG);
    const w = Math.floor(((t / 10) % 1) * 58);
    rect(g, 3, 9, w, 4, CYAN);
    if (Math.floor(t * 2) % 2 === 0) rect(g, 3 + w, 9, 2, 4, '#ffffff');
  });
  disp.position.set(0, 1.97, 0.4535);
  let lastLed = -1;

  c.finish();
  return {
    group: c.group,
    update(t) {
      c.tick(t);
      if (t - lastLed >= 0.12) {
        lastLed = t;
        drawLeds(t);
      }
    },
    dispose: () => c.dispose(),
    obstacle: { x0: -0.38, z0: -0.45, x1: 0.38, z1: 0.5, h: 2.1 },
  };
}

// ---------------------------------------------------------------- table d'examen

/** Table d'examen (0,7 × 1,9 m, plateau à 0,95 m), lampe articulée à droite, plateau d'instruments à gauche. */
export function examTable(): Prop {
  const c = new Ctx();
  const white = c.mat('plate', '#d3dae2');
  const dark = c.mat('flat', '#171c23');
  const rub = c.mat('rubber', '#2b3038');
  const pad = c.mat('cloth', '#6fb7c4');
  const steel = c.mat('plate', '#aeb9c6');
  const tool = c.mat('flat', '#d4dde8');
  const lamp = c.mat('glow', '#eafcff') as THREE.MeshBasicMaterial;
  const mag = c.mat('glow', MAGENTA);
  const glass = c.mat('glass', '#9fe8ff');

  // table : socle, colonne, plateau, matelas, tête relevée, sangles, rails
  c.add(dark, block(0.62, 0.1, 1.2, { c: 0.03 }), 0, 0.05, 0);
  c.add(white, block(0.24, 0.7, 0.3, { wt: 0.18, dt: 0.22, c: 0.03 }), 0, 0.45, 0);
  c.add(white, block(0.7, 0.08, 1.9, { c: 0.03 }), 0, 0.84, 0);
  c.add(pad, block(0.66, 0.07, 1.3, { c: 0.025 }), 0, 0.915, 0.27, 0, 0, 0, 0.14);
  c.add(pad, block(0.66, 0.07, 0.52, { c: 0.025 }), 0, 0.94, -0.7, 0.3, 0, 0, 0.14);
  for (const z of [0.05, 0.6]) c.add(rub, block(0.72, 0.016, 0.08, { c: 0.004 }), 0, 0.957, z);
  for (const x of [-0.37, 0.37]) c.add(rub, block(0.03, 0.04, 1.7, { c: 0.008 }), x, 0.83, 0);
  c.add(steel, block(0.2, 0.05, 0.1, { c: 0.01 }), 0, 0.12, 0.45);
  c.add(mag, block(0.12, 0.012, 0.012, { c: 0.003 }), 0, 0.19, 0.46);

  // lampe : pied, mât, deux bras articulés, tête et disque lumineux
  const lx = 0.72;
  const lz = -0.1;
  c.add(white, block(0.5, 0.06, 0.5, { c: 0.02 }), lx, 0.03, lz);
  for (const [dx, dz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) c.add(rub, prism(0.035, 0.035, 0.04, 8), lx + dx, 0.02, lz + dz);
  c.add(steel, prism(0.03, 0.042, 1.5, 8), lx, 0.8, lz);
  c.add(dark, prism(0.06, 0.06, 0.09, 8), lx, 1.58, lz);
  c.add(steel, prism(0.022, 0.022, 0.6, 6), lx - 0.21, 1.79, lz, 0, 0, 0.785);
  c.add(dark, prism(0.05, 0.05, 0.07, 8), lx - 0.42, 2.0, lz);
  c.add(steel, prism(0.022, 0.022, 0.5, 6), lx - 0.57, 1.93, lz, 0, 0, 2.034);
  c.add(steel, prism(0.025, 0.025, 0.1, 6), 0.03, 1.8, lz);
  c.add(white, prism(0.1, 0.2, 0.14, 12), 0.03, 1.72, lz);
  c.add(lamp, prism(0.17, 0.17, 0.01, 12), 0.03, 1.648, lz);

  // plateau d'instruments : pied roulant, plateau à rebords, instruments
  const tx = -0.68;
  const tz = 0.3;
  c.add(dark, block(0.4, 0.05, 0.4, { c: 0.015 }), tx, 0.025, tz);
  c.add(steel, prism(0.025, 0.03, 0.9, 8), tx, 0.5, tz);
  c.add(steel, block(0.5, 0.03, 0.34, { c: 0.008 }), tx, 0.935, tz);
  for (const s of [-1, 1]) {
    c.add(steel, block(0.5, 0.035, 0.015, { c: 0.004 }), tx, 0.968, tz + s * 0.1675);
    c.add(steel, block(0.015, 0.035, 0.34, { c: 0.004 }), tx + s * 0.2425, 0.968, tz);
  }
  c.add(tool, block(0.012, 0.008, 0.14, { c: 0.002 }), tx - 0.1, 0.955, tz - 0.03, 0, 0.1, 0);
  c.add(rub, prism(0.01, 0.01, 0.07, 6), tx - 0.11, 0.958, tz + 0.1, Math.PI / 2, 0.1, 0);
  c.add(tool, block(0.012, 0.008, 0.12, { c: 0.002 }), tx - 0.04, 0.955, tz - 0.02, 0, -0.15, 0);
  c.add(rub, prism(0.01, 0.01, 0.07, 6), tx - 0.03, 0.958, tz + 0.09, Math.PI / 2, -0.15, 0);
  c.add(tool, block(0.1, 0.008, 0.012, { c: 0.002 }), tx + 0.08, 0.955, tz, 0, 0.4, 0);
  c.add(glass, prism(0.018, 0.018, 0.09, 6), tx + 0.12, 0.99, tz + 0.08, 0, 0, Math.PI / 2);
  c.add(mag, prism(0.012, 0.012, 0.07, 6), tx + 0.12, 0.99, tz + 0.08, 0, 0, Math.PI / 2);
  c.add(glass, prism(0.025, 0.025, 0.05, 8), tx + 0.17, 0.98, tz - 0.08);
  c.add(pad, block(0.12, 0.02, 0.1, { c: 0.006 }), tx + 0.1, 0.96, tz - 0.08);

  c.finish();
  return {
    group: c.group,
    update(t) {
      lamp.color.set('#eafcff').multiplyScalar(0.92 + 0.08 * Math.sin(t * 9) * Math.sin(t * 1.7));
    },
    dispose: () => c.dispose(),
    obstacle: { x0: -0.95, z0: -0.98, x1: 0.97, z1: 0.98, h: 1.0 },
  };
}

// ---------------------------------------------------------------- signalétique

/** Plaque de signalétique de la Corporation (1,24 × 0,34 m), pochoir usé ; bas de la plaque à y = 0, dos à z = 0. */
export function wallSign(label = tr('SECTEUR B'), accent = AMBER): Prop {
  const c = new Ctx();
  const frame = c.mat('plate', '#7f8b9b');
  const dark = c.mat('flat', '#171c23');
  let seed = 7;
  for (const ch of label) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;

  let lines = [norm(label)];
  if (lines[0].length > 12) {
    const s = lines[0];
    const mid = Math.floor(s.length / 2);
    let cut = s.lastIndexOf(' ', mid + 3);
    if (cut < 3) cut = s.indexOf(' ', mid);
    if (cut < 0) cut = 12;
    lines = [s.slice(0, cut).trim().slice(0, 12), s.slice(cut).trim().slice(0, 12)];
  }
  const { g, tex } = c.canvas(64, 16);
  rect(g, 0, 0, 64, 16, '#d8dbd2');
  rect(g, 0, 0, 64, 1, accent);
  rect(g, 0, 15, 64, 1, accent);
  // bande de chevrons d'avertissement
  rect(g, 0, 1, 10, 14, accent);
  g.fillStyle = '#1b2028';
  for (let y = 1; y < 15; y++) for (let x = 0; x < 10; x++) if ((x + y) % 6 < 2) g.fillRect(x, y, 1, 1);
  rect(g, 10, 1, 1, 14, '#1b2028');
  // texte au pochoir (ponts verticaux)
  const sc = lines.length === 1 && lines[0].length <= 5 ? 2 : 1;
  lines.forEach((l, i) => {
    const y = lines.length === 1 ? Math.floor((16 - 5 * sc) / 2) : 3 + i * 6;
    text(g, l, 12 + Math.floor((51 - textW(l, sc)) / 2), y, '#1b2028', sc);
  });
  g.fillStyle = '#d8dbd2';
  if (sc === 2) for (let x = 12; x < 62; x += 8) g.fillRect(x + 3, 3 + 4, 1, 1);
  // usure : écaillures, éraflures, coulures de rouille, crasse
  for (let k = 0; k < 40; k++) px(g, 11 + hash(seed + k) * 53, 1 + hash(seed + k + 100) * 14, k % 3 ? '#8a919a' : '#b8bcb4');
  g.globalAlpha = 0.5;
  for (let k = 0; k < 3; k++) {
    const x = 14 + Math.floor(hash(seed + k * 13) * 46);
    for (let y = 11; y < 11 + 2 + (k % 2); y++) px(g, x, y, '#8a4a22');
  }
  g.fillStyle = '#000';
  g.globalAlpha = 0.14;
  g.fillRect(11, 12, 53, 3);
  g.globalAlpha = 1;
  tex.needsUpdate = true;
  const face = c.track(ps1(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65, metalness: 0.1, color: '#b4b8b4' })));

  c.add(frame, block(1.24, 0.34, 0.05, { c: 0.012 }), 0, 0.17, 0.025, 0, 0, 0, 0.14);
  c.add(face, new THREE.PlaneGeometry(1.2, 0.3), 0, 0.17, 0.0515);
  for (const [x, y] of [[-0.59, 0.03], [0.59, 0.03], [-0.59, 0.31], [0.59, 0.31]]) c.add(dark, prism(0.011, 0.011, 0.012, 6), x, y, 0.054, Math.PI / 2);
  c.finish();
  return { group: c.group, dispose: () => c.dispose() };
}
