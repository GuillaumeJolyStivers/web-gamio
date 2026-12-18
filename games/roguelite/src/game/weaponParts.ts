import * as THREE from 'three';

// v3.1 étape 2 — Armurerie : modèles 3D des accessoires d'armes (vue subjective).
//
// Chaque pièce (voir data/weaponMods.ts) est construite avec les mêmes outils bas-poly que game/viewmodel.ts
// (profils extrudés biseautés, boîtes et cylindres à densité de texture constante) : viewmodel.ts passe un
// « kit » (outils + groupe de montage) et un point d'ancrage. L'origine du groupe de montage est l'ancrage :
// +z vers l'arrière de l'arme, +y vers le haut, x vers la droite. Les pièces ne créent aucune matière :
// elles réutilisent les matières de l'arme ('metal', 'dark', 'paint', 'glow'…) et leurs géométries sont
// libérées par viewmodel.ts.

export type PartMat = 'glove' | 'sleeve' | 'metal' | 'dark' | 'paint' | 'paint2' | 'glow' | 'glass' | 'fluid' | 'brass' | 'shell' | 'hazard' | 'wood' | 'lens' | 'reticle' | 'scopeIn';

/** Outils de construction fournis par viewmodel.ts, liés au groupe de montage. */
export interface PartKit {
  /** Ajoute un maillage au groupe de montage (ou à `parent`). */
  P(geo: THREE.BufferGeometry, mat: PartMat, x?: number, y?: number, z?: number, rx?: number, ry?: number, rz?: number, parent?: THREE.Object3D): THREE.Mesh;
  bx(w: number, h: number, d: number): THREE.BufferGeometry;
  cz(rt: number, rb: number, len: number, seg?: number, open?: boolean): THREE.BufferGeometry;
  cx(r: number, len: number, seg?: number): THREE.BufferGeometry;
  prof(pts: [number, number][], width: number, holes?: [number, number][][], bevel?: number): THREE.BufferGeometry;
  /** Groupe de montage (origine = ancrage). */
  group: THREE.Object3D;
  /** Pièces animées par la montée en charge de l'arme (bobines). */
  coil: THREE.Object3D[];
  /** Tiges de piston animées par le coup de poing (gantelet). */
  pistons: THREE.Object3D[];
}

/** Point d'ancrage d'un emplacement : position, échelle et dimensions de la carcasse à cet endroit. */
export interface Anchor {
  x?: number;
  y: number;
  z: number;
  /** Échelle du groupe de montage. */
  s?: number;
  /** Demi-largeur / demi-hauteur de la carcasse à l'ancrage. */
  w?: number;
  ht?: number;
  /** Longueur disponible vers l'arrière (crosse) ou longueur de manche (marteau). */
  len?: number;
  /** Canon : rayon, largeur et hauteur du frein de bouche. */
  r?: number;
  bw?: number;
  bh?: number;
  /** Chargeur : forme et cotes du chargeur d'origine (hauteur, haut arrière / avant, inclinaison, largeur). */
  style?: 'box' | 'drum' | 'cell' | 'tank' | 'saddle' | 'fist' | 'hammer';
  magL?: number;
  zr?: number;
  zf?: number;
  lean?: number;
  magW?: number;
  drumR?: number;
}

/** Ce que la pièce apprend à l'arme (viseur : centre de la mire ; chargeur : allongement à gérer par la main). */
export interface PartInfo {
  sightY?: number;
  sightZ?: number;
  extra?: number;
}

type Builder = (k: PartKit, a: Anchor) => PartInfo | void;

const D = 8; // densité de texture, comme viewmodel.ts

/** Cylindre vertical (axe y), densité de texture constante. */
function cy(rt: number, rb: number, h: number, seg = 8) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * 2 * Math.max(rt, rb) * D, uv.getY(i) * h * D);
  return g;
}

/** Anneau dont l'axe est x (visible de profil), pour les anneaux lumineux et les boucles de languette. */
const ringX = (R: number, t: number, seg = 12) => new THREE.TorusGeometry(R, t, 4, seg);

/** Bague ouverte (axe x) : bande autour d'un tambour sans en cacher les flancs. */
function bandX(r: number, len: number, seg = 12) {
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1, true);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * 2 * r * D, uv.getY(i) * len * D);
  g.rotateZ(Math.PI / 2);
  return g;
}

// ---------------------------------------------------------------- canons

/** Décalage de la bouche (négatif = plus long, positif = plus court) selon le canon monté. */
export function canonDelta(id: string | undefined, ext: number, cut: number) {
  return id === 'c-long' ? -ext : id === 'c-court' ? cut : 0;
}

/** Dispositif de bouche posé au bout du canon : l'origine du groupe est l'extrémité du canon, +z vers l'arrière. */
function muzzle(k: PartKit, a: Anchor, kind: 'long' | 'court' | 'frein') {
  const { P, cz, bx } = k;
  const r = a.r ?? 0.014;
  if (kind === 'long') {
    // manchon à la couleur de l'arme, colliers et couronne évasée : un canon fini et lourd
    P(cz(r * 1.32, r * 1.32, 0.15, 8), 'paint', 0, 0, 0.105);
    P(cz(r * 1.7, r * 1.7, 0.02, 8), 'metal', 0, 0, 0.19);
    P(cz(r * 1.7, r * 1.7, 0.02, 8), 'metal', 0, 0, 0.04);
    P(cz(r * 1.2, r * 1.8, 0.034, 8), 'dark', 0, 0, 0.012);
  } else if (kind === 'court') {
    // bouche nue : simple couronne rabotée
    P(cz(r * 1.5, r * 1.3, 0.026, 8), 'dark', 0, 0, 0.012);
    P(new THREE.CircleGeometry(r * 0.85, 8), 'dark', 0, 0, -0.002);
  } else {
    // frein : quatre ailettes à la couleur de l'arme séparées par des fentes ; le cœur sombre se voit entre elles
    // (évents latéraux et sur le dessus)
    const bw = a.bw ?? r * 4;
    const bh = a.bh ?? r * 3.4;
    P(cz(r * 1.15, r * 1.15, 0.15, 8), 'dark', 0, 0, 0.075);
    for (const z of [0.01, 0.05, 0.09, 0.13]) P(bx(bw, bh, 0.016), 'paint', 0, 0, z);
    for (const z of [0.03, 0.07, 0.11]) {
      for (const sx of [-1, 1]) P(bx(0.006, bh * 0.55, 0.022), 'dark', sx * (bw / 2 - 0.001), 0, z);
      P(bx(bw * 0.55, 0.006, 0.022), 'dark', 0, bh / 2 - 0.001, z);
    }
  }
}

// ---------------------------------------------------------------- viseurs

/** Point rouge compact : boîtier ouvert devant et derrière, un seul point lumineux, pas de cadre. Origine = embase. */
function reflex(k: PartKit): PartInfo {
  const { P, bx } = k;
  const y = 0.036;
  P(bx(0.036, 0.008, 0.07), 'dark', 0, 0.004, 0);
  P(bx(0.028, 0.012, 0.05), 'metal', 0, 0.014, 0);
  P(bx(0.005, 0.032, 0.042), 'dark', -0.0175, y, 0);
  P(bx(0.005, 0.032, 0.042), 'dark', 0.0175, y, 0);
  P(bx(0.04, 0.006, 0.046), 'dark', 0, y + 0.019, 0);
  P(bx(0.012, 0.004, 0.012), 'glow', 0, 0.022, 0.02);
  P(new THREE.CircleGeometry(0.0025, 8), 'reticle', 0, y, -0.004).renderOrder = 2;
  P(new THREE.PlaneGeometry(0.03, 0.03), 'glass', 0, y, 0.001);
  return { sightY: y, sightZ: 0 };
}

// ---------------------------------------------------------------- poignées (origine = dessous du garde-main)

function gripVertical(k: PartKit) {
  const { P, bx } = k;
  P(bx(0.034, 0.012, 0.07), 'metal', 0, -0.004, 0);
  P(cy(0.016, 0.02, 0.11, 8), 'dark', 0, -0.065, 0);
  for (let i = 0; i < 3; i++) P(cy(0.0215, 0.0215, 0.006, 8), 'metal', 0, -0.04 - i * 0.026, 0);
  P(cy(0.022, 0.022, 0.012, 8), 'metal', 0, -0.124, 0);
}

function gripAngle(k: PartKit) {
  const { P, bx, prof } = k;
  P(bx(0.034, 0.012, 0.08), 'metal', 0, -0.004, -0.01);
  // fût couché vers l'avant : le poignet reste droit
  P(prof([[0.02, -0.006], [-0.035, -0.006], [-0.1, -0.1], [-0.115, -0.125], [-0.07, -0.135], [-0.03, -0.122], [-0.005, -0.1]], 0.036, [], 0.004), 'dark');
  for (let i = 0; i < 3; i++) P(bx(0.04, 0.006, 0.03), 'metal', 0, -0.04 - i * 0.026, -0.04 - i * 0.026, 0.8);
  P(bx(0.038, 0.012, 0.035), 'paint', 0, -0.13, -0.095, 0.6);
}

function gripStab(k: PartKit) {
  const { P, bx, cx } = k;
  P(bx(0.036, 0.012, 0.1), 'metal', 0, -0.006, 0);
  P(bx(0.058, 0.05, 0.11), 'dark', 0, -0.037, 0);
  P(cx(0.026, 0.07, 10), 'metal', 0, -0.037, 0);
  // anneau lumineux de chaque côté du bloc gyroscopique
  for (const sx of [-1, 1]) P(ringX(0.027, 0.006), 'glow', sx * 0.032, -0.037, 0, 0, Math.PI / 2, 0);
  P(bx(0.05, 0.008, 0.004), 'glow', 0, -0.037, 0.057);
  P(bx(0.05, 0.008, 0.004), 'glow', 0, -0.037, -0.057);
  P(cy(0.011, 0.013, 0.06, 6), 'dark', 0, -0.092, 0);
}

// ---------------------------------------------------------------- crosses (origine = arrière de la carcasse)

function stockHeavy(k: PartKit, a: Anchor) {
  const { P, bx, prof } = k;
  const ht = a.ht ?? 0.035;
  const L = a.len ?? 0.15;
  const top = ht;
  const bot = -ht;
  P(prof([[0, top], [L * 0.25, top + 0.022], [L * 0.92, top + 0.01], [L, top - 0.02], [L, bot - 0.085], [L * 0.8, bot - 0.09], [L * 0.35, bot - 0.035], [0, bot * 0.8]], 0.088, [], 0.008), 'dark');
  P(bx(0.064, 0.012, L * 0.55), 'paint', 0, top + 0.026, L * 0.42);
  const padH = top - bot + 0.07;
  const padY = (top - 0.02 + bot - 0.09) / 2;
  P(bx(0.1, padH, 0.026), 'dark', 0, padY, L + 0.006);
  for (let i = 0; i < 3; i++) P(bx(0.102, 0.006, 0.03), 'metal', 0, padY - padH / 2 + 0.02 + i * (padH - 0.04) / 2, L + 0.006);
  P(bx(0.09, top - bot + 0.01, 0.022), 'metal', 0, 0, 0.008);
}

/** Cadre ajouré : tôle fine évidée, plaque de crosse métallique. `dir` = +1 vers l'arrière, −1 replié vers l'avant. */
function stockFrame(k: PartKit, ht: number, L: number, dir: 1 | -1, x: number) {
  const { P, bx, prof } = k;
  const s = dir;
  const outer: [number, number][] = [[0, ht], [s * L, ht - 0.02], [s * L, -ht - 0.075], [0, -ht]];
  const t = 0.013;
  const inner: [number, number][] = [[s * 0.026, ht - t], [s * (L - t), ht - 0.02 - t], [s * (L - t), -ht - 0.075 + t], [s * 0.026, -ht + t]];
  P(prof(outer, 0.014, [inner], 0.002), 'dark', x);
  // plaque de crosse
  P(bx(0.04, ht * 2 + 0.075 + 0.02, 0.014), 'metal', x, (ht - 0.02 - ht - 0.075) / 2, s * (L + 0.003));
}

function stockSkeleton(k: PartKit, a: Anchor) {
  const ht = a.ht ?? 0.035;
  const L = a.len ?? 0.15;
  stockFrame(k, ht, L, 1, 0);
  k.P(k.bx((a.w ?? 0.04) * 2, ht * 2 * 0.7, 0.02), 'metal', 0, 0, 0.01);
}

function stockFolded(k: PartKit, a: Anchor) {
  const { P, bx, cx, prof } = k;
  const ht = a.ht ?? 0.035;
  const w = a.w ?? 0.04;
  const L = Math.min(a.len ?? 0.15, 0.2) + 0.04;
  const x = -(w + 0.016);
  // charnière à l'arrière de la carcasse, cadre rabattu à plat contre le flanc gauche, plaque de crosse vers l'avant
  P(bx(w * 2 + 0.012, ht * 2 * 0.8, 0.034), 'metal', 0, 0, 0.017);
  P(cx(0.014, w * 2 + 0.03, 8), 'dark', 0, ht * 0.4, 0.024);
  const t = 0.014;
  const top = ht * 0.75;
  const bot = -ht * 0.6;
  P(prof([[0, top], [-L, top], [-L, bot], [0, bot]], 0.014, [[[-0.026, top - t], [-L + t, top - t], [-L + t, bot + t], [-0.026, bot + t]]], 0.002), 'dark', x);
  P(bx(0.03, top - bot + 0.02, 0.014), 'metal', x, (top + bot) / 2, -L - 0.004);
  P(bx(0.022, 0.016, 0.02), 'metal', -(w + 0.008), ht * 0.4, 0.014);
}

// ---------------------------------------------------------------- chargeurs (origine = point d'attache du chargeur d'origine)

function boxMag(k: PartKit, a: Anchor, kind: 'etendu' | 'rapide' | 'tambour'): PartInfo {
  const { P, bx, cx, prof } = k;
  const L0 = a.magL ?? 0.16;
  const zr = a.zr ?? 0.05;
  const zf = a.zf ?? -0.02;
  const lean = a.lean ?? 0.03;
  const w = a.magW ?? 0.045;
  const zc = (zr + zf) / 2;
  if (kind === 'tambour') {
    const R = a.drumR ?? 0.085;
    const cy0 = -(R + 0.012);
    const cz0 = zc - lean * 0.4;
    P(bx(w, 0.034, zr - zf), 'metal', 0, -0.012, zc);
    P(cx(R, 0.06, 14), 'metal', 0, cy0, cz0);
    for (const sx of [-1, 1]) {
      P(cx(R * 0.94, 0.012, 14), 'dark', sx * 0.034, cy0, cz0);
      P(cx(R * 1.03, 0.012, 14), 'metal', sx * 0.02, cy0, cz0);
    }
    P(cx(R * 0.38, 0.072, 8), 'paint', 0, cy0, cz0);
    for (let i = 0; i < 6; i++) {
      const an = (i / 6) * Math.PI * 2;
      P(cx(0.007, 0.075, 6), 'metal', 0, cy0 + Math.cos(an) * R * 0.66, cz0 + Math.sin(an) * R * 0.66);
    }
    return { extra: Math.max(0, 2 * R + 0.02 - L0) };
  }
  const f = kind === 'etendu' ? 1.65 : 0.95;
  const L = L0 * f;
  const ln = lean * f;
  P(prof([[zr, 0], [zf, 0], [zf - ln, -L], [zr - ln, -L - 0.015]], w), 'metal');
  P(bx(w + 0.008, 0.012, zr - zf + 0.01), 'dark', 0, -L - 0.005, zc - ln, lean > 0 ? -0.25 : 0);
  if (kind === 'etendu') {
    // nervures de renfort le long du chargeur allongé
    for (let i = 0; i < 3; i++) {
      const t = 0.3 + i * 0.22;
      P(bx(w + 0.005, 0.008, (zr - zf) * 0.92), 'dark', 0, -L * t, zc - ln * t);
    }
  } else {
    // languette : sangle rouge qui dépasse sous la plaque de base + boucle, bande de danger sur le flanc
    P(bx(w * 0.62, 0.05, 0.01), 'paint2', 0, -L - 0.03, zr - ln - 0.012);
    P(ringX(0.014, 0.004, 8), 'paint2', 0, -L - 0.068, zr - ln - 0.012, 0, Math.PI / 2, 0);
    P(bx(w + 0.004, 0.022, (zr - zf) * 0.9), 'hazard', 0, -L * 0.3, zc - ln * 0.3);
  }
  return { extra: Math.max(0, L - L0) };
}

function drumMag(k: PartKit, kind: 'etendu' | 'rapide' | 'tambour'): PartInfo {
  const { P, bx, cx } = k;
  if (kind === 'etendu') {
    // double tambour : un second disque sous le premier, relié par un bloc
    for (const yy of [0, -0.078]) {
      P(cx(0.064, 0.048, 12), 'metal', 0, yy, 0);
      P(cx(0.028, 0.054, 10), 'glow', 0, yy, 0);
    }
    P(bx(0.046, 0.08, 0.12), 'dark', 0, -0.039, 0);
    return { extra: 0.07 };
  }
  if (kind === 'rapide') {
    P(cx(0.065, 0.045, 12), 'metal', 0, 0, 0);
    P(cx(0.03, 0.05, 10), 'glow', 0, 0, 0);
    for (const sx of [-1, 1]) P(bandX(0.067, 0.012, 12), 'hazard', sx * 0.016, 0, 0);
    P(bx(0.03, 0.05, 0.01), 'paint2', 0, -0.085, 0.015);
    P(ringX(0.014, 0.004, 8), 'paint2', 0, -0.122, 0.015, 0, Math.PI / 2, 0);
    return { extra: 0.04 };
  }
  P(cx(0.097, 0.07, 14), 'metal', 0, -0.02, 0);
  for (const sx of [-1, 1]) {
    P(cx(0.09, 0.012, 14), 'dark', sx * 0.04, -0.02, 0);
    P(cx(0.1, 0.012, 14), 'metal', sx * 0.022, -0.02, 0);
  }
  P(cx(0.04, 0.078, 10), 'glow', 0, -0.02, 0);
  for (let i = 0; i < 6; i++) {
    const an = (i / 6) * Math.PI * 2;
    P(cx(0.007, 0.08, 6), 'dark', 0, -0.02 + Math.cos(an) * 0.065, Math.sin(an) * 0.065);
  }
  return { extra: 0.06 };
}

/** Cellule latérale (Ohm) : verre, noyau lumineux, embouts ; axe z. */
function sideCell(k: PartKit, kind: 'etendu' | 'rapide' | 'tambour'): PartInfo {
  const { P, cz } = k;
  if (kind === 'tambour') {
    const x = -0.02;
    P(cz(0.05, 0.05, 0.11, 10), 'glass', x, 0, 0);
    P(cz(0.028, 0.028, 0.1, 8), 'glow', x, 0, 0);
    for (const z of [-0.04, 0, 0.04]) P(cz(0.054, 0.054, 0.012, 10), 'metal', x, 0, z);
    for (const z of [-0.065, 0.065]) P(cz(0.056, 0.056, 0.02, 10), 'metal', x, 0, z);
    return { extra: 0.03 };
  }
  const L = kind === 'etendu' ? 0.28 : 0.17;
  P(cz(0.03, 0.03, L, 10), 'glass', 0, 0, 0);
  P(cz(0.014, 0.014, L - 0.02, 6), 'glow', 0, 0, 0);
  for (const sz of [-1, 1]) P(cz(0.034, 0.034, 0.02, 10), 'metal', 0, 0, sz * (L / 2 + 0.01));
  if (kind === 'etendu') {
    for (const z of [-0.07, 0.0, 0.07]) P(cz(0.036, 0.036, 0.01, 10), 'dark', 0, 0, z);
    return { extra: 0.02 };
  }
  // languette : bande rouge autour de la cellule, patte et boucle à l'arrière
  P(cz(0.034, 0.034, 0.018, 10), 'paint2', 0, 0, -0.03);
  P(k.bx(0.034, 0.012, 0.05), 'paint2', 0, 0.0, L / 2 + 0.045);
  P(ringX(0.014, 0.004, 8), 'paint2', 0, 0, L / 2 + 0.075, 0, Math.PI / 2, 0);
  return { extra: 0.02 };
}

/** Réservoir sous l'arme (Halo) : verre, fluide, embouts peints ; axe z. */
function tank(k: PartKit, kind: 'etendu' | 'rapide' | 'tambour'): PartInfo {
  const { P, cz, bx } = k;
  if (kind === 'tambour') {
    P(cz(0.066, 0.066, 0.16, 12), 'glass', 0, -0.015, 0);
    P(cz(0.05, 0.05, 0.15, 10), 'fluid', 0, -0.015, 0);
    for (const sz of [-1, 1]) P(cz(0.07, 0.07, 0.02, 12), 'paint', 0, -0.015, sz * 0.09);
    for (const z of [-0.03, 0.03]) P(cz(0.069, 0.069, 0.012, 12), 'metal', 0, -0.015, z);
    return { extra: 0.04 };
  }
  if (kind === 'etendu') {
    const L = 0.34;
    const zc = -0.055;
    P(cz(0.045, 0.045, L, 10), 'glass', 0, 0, zc);
    P(cz(0.032, 0.032, L - 0.02, 8), 'fluid', 0, 0, zc);
    for (const sz of [-1, 1]) P(cz(0.05, 0.05, 0.025, 10), 'paint', 0, 0, zc + sz * (L / 2 + 0.005));
    for (const z of [-0.11, -0.055, 0]) P(cz(0.048, 0.048, 0.01, 10), 'metal', 0, 0, z);
    return { extra: 0.04 };
  }
  P(cz(0.04, 0.04, 0.22, 10), 'glass', 0, 0, 0);
  P(cz(0.028, 0.028, 0.2, 8), 'fluid', 0, 0, 0);
  for (const sz of [-1, 1]) P(cz(0.045, 0.045, 0.025, 10), 'paint', 0, 0, sz * 0.115);
  P(cz(0.043, 0.043, 0.02, 10), 'hazard', 0, 0, -0.03);
  P(bx(0.03, 0.05, 0.012), 'paint2', 0, -0.062, 0.12);
  P(ringX(0.014, 0.004, 8), 'paint2', 0, -0.098, 0.12, 0, Math.PI / 2, 0);
  return { extra: 0.04 };
}

/** Porte-cartouches latéral du fusil à pompe (origine : première cartouche). */
function saddle(k: PartKit, kind: 'etendu' | 'rapide'): PartInfo {
  const { P, bx } = k;
  const shell = (x: number, z: number) => {
    P(new THREE.CylinderGeometry(0.011, 0.011, 0.05, 8), 'shell', x, 0.004, z);
    P(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 8), 'brass', x, -0.024, z);
  };
  if (kind === 'etendu') {
    // deux porte-cartouches (un de chaque côté), cinq cartouches chacun
    for (const sx of [-1, 1]) {
      P(bx(0.006, 0.05, 0.17), 'dark', sx * 0.044, 0, -0.056);
      for (let i = 0; i < 5; i++) shell(sx * 0.054, -i * 0.028);
    }
    return {};
  }
  P(bx(0.006, 0.05, 0.14), 'dark', -0.044, 0, -0.05);
  for (let i = 0; i < 4; i++) shell(-0.054, -i * 0.028);
  // sangle à languette : un rabat rouge tendu sur les cartouches, patte pendante
  P(bx(0.01, 0.012, 0.13), 'hazard', -0.062, 0.03, -0.05);
  P(bx(0.012, 0.05, 0.012), 'paint2', -0.06, -0.045, -0.125);
  P(ringX(0.013, 0.004, 8), 'paint2', -0.06, -0.082, -0.125, 0, Math.PI / 2, 0);
  return {};
}

// ---------------------------------------------------------------- mêlée

/** Poing (gantelet) ou tête de marteau, origine = centre du bloc. Le front de frappe est vers −z. */
function meleeHead(k: PartKit, a: Anchor, kind: 'lourde' | 'lame') {
  const { P, bx, cx, cz, prof } = k;
  if (a.style === 'hammer') {
    if (kind === 'lourde') {
      // tête lestée : masse plus grosse, sombre, rivetée
      P(bx(0.46, 0.26, 0.28), 'dark', 0, 0, 0);
      P(bx(0.07, 0.3, 0.32), 'metal', -0.265, 0, 0);
      P(bx(0.07, 0.3, 0.32), 'metal', 0.265, 0, 0);
      P(bx(0.47, 0.05, 0.1), 'hazard', 0, 0.155, 0.0);
      P(bx(0.4, 0.05, 0.02), 'glow', 0, 0, -0.146);
      for (let i = 0; i < 4; i++)
        for (const sy of [-1, 1]) P(cz(0.016, 0.016, 0.02, 6), 'brass', -0.17 + i * 0.113, sy * 0.095, -0.15);
      // rivets sur le dessus (la face visible en vue subjective) et sur la tranche
      for (let i = 0; i < 4; i++) for (const sz of [-1, 1]) P(cy(0.017, 0.017, 0.02, 6), 'brass', -0.17 + i * 0.113, 0.135, sz * 0.07);
      for (const sx of [-1, 1]) for (let j = 0; j < 3; j++) P(cx(0.016, 0.02, 6), 'brass', sx * 0.305, -0.1 + j * 0.1, 0);
    } else {
      // arêtes tranchantes : trois lames dressées sur la face et une crête sur le dessus
      P(bx(0.4, 0.2, 0.22), 'paint', 0, 0, 0);
      P(bx(0.06, 0.24, 0.26), 'metal', -0.22, 0, 0);
      P(bx(0.06, 0.24, 0.26), 'metal', 0.22, 0, 0);
      for (const x of [-0.12, 0, 0.12]) {
        P(prof([[0.04, 0.08], [-0.16, 0], [0.04, -0.08]], 0.02, [], 0.003), 'metal', x, 0, -0.11);
        P(bx(0.004, 0.006, 0.14), 'glow', x + 0.011, 0, -0.18);
      }
      // crête de lames dressées sur le dessus (visible en vue subjective)
      for (let i = 0; i < 5; i++) P(prof([[0.1, 0.0], [-0.1, 0.0], [-0.02, 0.15]], 0.02, [], 0.003), 'metal', -0.15 + i * 0.075, 0.1, 0.0);
      P(bx(0.4, 0.012, 0.03), 'glow', 0, 0.104, -0.095);
    }
    return;
  }
  if (kind === 'lourde') {
    // poing lesté : bloc massif sombre, dalle de frappe métallique, rivets, masselottes d'alourdissement
    P(bx(0.25, 0.2, 0.2), 'dark', 0, 0, 0);
    P(bx(0.26, 0.05, 0.18), 'metal', 0, 0.115, 0);
    P(bx(0.25, 0.11, 0.07), 'metal', 0, 0.0, -0.13);
    P(bx(0.26, 0.04, 0.08), 'metal', 0, -0.1, -0.1);
    for (const sx of [-1, 1]) P(bx(0.04, 0.15, 0.14), 'hazard', sx * 0.145, 0, 0.0);
    for (let i = 0; i < 4; i++) {
      P(cz(0.011, 0.011, 0.014, 6), 'brass', -0.09 + i * 0.06, 0.03, -0.168);
      P(cz(0.011, 0.011, 0.014, 6), 'brass', -0.09 + i * 0.06, -0.03, -0.168);
    }
    P(bx(0.07, 0.08, 0.12), 'dark', -0.18, -0.01, 0.01, 0, 0, 0.25);
    return;
  }
  // poing à arêtes : bloc ordinaire, ailerons tranchants sur le dessus et pointes en lame sur les jointures
  P(bx(0.2, 0.16, 0.15), 'dark', 0, 0, 0);
  P(bx(0.21, 0.05, 0.12), 'paint', 0, 0.085, 0);
  for (let i = 0; i < 4; i++) {
    const x = -0.072 + i * 0.048;
    P(prof([[0.07, 0.0], [-0.07, 0.0], [-0.01, 0.1]], 0.014, [], 0.003), 'metal', x, 0.11, 0.0);
    P(cz(0.03, 0.004, 0.17, 4), 'metal', x, 0.02, -0.15);
    P(bx(0.006, 0.006, 0.1), 'glow', x, 0.047, -0.12);
  }
  P(bx(0.2, 0.05, 0.05), 'metal', 0, -0.04, -0.085);
  P(prof([[0.05, 0.0], [-0.12, -0.02], [0.05, -0.06]], 0.014, [], 0.003), 'metal', -0.12, 0.0, -0.01);
  P(bx(0.06, 0.07, 0.1), 'paint', -0.12, -0.01, 0.0, 0, 0, 0.25);
}

/** Vérins du gantelet : un par côté, tige mobile dans un groupe ajouté à `k.pistons`. Origine = mi-avant-bras. */
function gauntletRams(k: PartKit, kind: 'renfort' | 'rapide', a: Anchor) {
  const { P, cz } = k;
  const dz = a.len ?? 0;
  for (const sx of [-1, 1]) {
    const x = sx * 0.12;
    const rod = new THREE.Group();
    rod.position.set(x, -0.02, -0.13 + dz);
    k.group.add(rod);
    k.pistons.push(rod);
    if (kind === 'renfort') {
      // pistons renforcés : corps épais, frettes sombres, tige large à bandes de danger
      P(cz(0.032, 0.032, 0.24, 8), 'metal', x, -0.02, -0.02);
      for (const z of [-0.1, -0.02, 0.06]) P(cz(0.039, 0.039, 0.022, 8), 'dark', x, -0.02, z);
      P(cz(0.02, 0.02, 0.13, 8), 'brass', 0, 0, -0.03, 0, 0, 0, rod);
      P(cz(0.024, 0.024, 0.02, 8), 'hazard', 0, 0, -0.085, 0, 0, 0, rod);
    } else {
      // détente rapide : ressort apparent autour d'un fût fin, tige lumineuse
      P(cz(0.01, 0.01, 0.22, 6), 'metal', x, -0.02, -0.02);
      for (let i = 0; i < 8; i++) P(new THREE.TorusGeometry(0.024, 0.0045, 4, 8), 'metal', x, -0.02, -0.115 + i * 0.026);
      P(cz(0.012, 0.012, 0.12, 6), 'glow', 0, 0, -0.03, 0, 0, 0, rod);
      P(cz(0.02, 0.02, 0.012, 8), 'glow', 0, 0, -0.095, 0, 0, 0, rod);
    }
  }
}

/** Vérins du marteau : deux vérins le long du manche (origine = milieu du manche, axe z vers l'arrière). */
function hammerRams(k: PartKit, kind: 'renfort' | 'rapide', a: Anchor) {
  const { P, cz } = k;
  const L = a.len ?? 0.72;
  const len = L * 0.5;
  const zc = -L * 0.12;
  for (const sx of [-1, 1]) {
    const x = sx * 0.05;
    if (kind === 'renfort') {
      P(cz(0.03, 0.03, len, 8), 'metal', x, 0.0, zc);
      for (const z of [zc - len / 2 + 0.03, zc, zc + len / 2 - 0.03]) P(cz(0.037, 0.037, 0.022, 8), 'dark', x, 0, z);
      P(cz(0.019, 0.019, len * 0.55, 8), 'brass', x, 0, zc - len * 0.5);
      P(cz(0.024, 0.024, 0.02, 8), 'hazard', x, 0, zc - len * 0.7);
    } else {
      P(cz(0.01, 0.01, len, 6), 'metal', x, 0, zc);
      const n = 9;
      for (let i = 0; i < n; i++) P(new THREE.TorusGeometry(0.026, 0.0045, 4, 8), 'metal', x, 0, zc - len / 2 + (i + 0.5) * (len / n));
      P(cz(0.012, 0.012, len * 0.55, 6), 'glow', x, 0, zc - len * 0.5);
    }
  }
}

// ---------------------------------------------------------------- table des pièces

const BUILDERS: Record<string, Builder> = {
  'v-reflex': k => reflex(k),
  'c-long': (k, a) => muzzle(k, a, 'long'),
  'c-court': (k, a) => muzzle(k, a, 'court'),
  'c-frein': (k, a) => muzzle(k, a, 'frein'),
  'p-verticale': k => gripVertical(k),
  'p-angle': k => gripAngle(k),
  'p-stab': k => gripStab(k),
  's-lourde': (k, a) => stockHeavy(k, a),
  's-squelette': (k, a) => stockSkeleton(k, a),
  's-pliante': (k, a) => stockFolded(k, a),
  'm-etendu': (k, a) => (a.style === 'drum' ? drumMag(k, 'etendu') : a.style === 'cell' ? sideCell(k, 'etendu') : a.style === 'tank' ? tank(k, 'etendu') : a.style === 'saddle' ? saddle(k, 'etendu') : boxMag(k, a, 'etendu')),
  'm-rapide': (k, a) => (a.style === 'drum' ? drumMag(k, 'rapide') : a.style === 'cell' ? sideCell(k, 'rapide') : a.style === 'tank' ? tank(k, 'rapide') : a.style === 'saddle' ? saddle(k, 'rapide') : boxMag(k, a, 'rapide')),
  'm-tambour': (k, a) => (a.style === 'cell' ? sideCell(k, 'tambour') : a.style === 'tank' ? tank(k, 'tambour') : a.style === 'drum' || a.style === 'saddle' ? drumMag(k, 'tambour') : boxMag(k, a, 'tambour')),
  't-lourde': (k, a) => meleeHead(k, a, 'lourde'),
  't-lame': (k, a) => meleeHead(k, a, 'lame'),
  'r-renfort': (k, a) => (a.style === 'hammer' ? hammerRams(k, 'renfort', a) : gauntletRams(k, 'renfort', a)),
  'r-rapide': (k, a) => (a.style === 'hammer' ? hammerRams(k, 'rapide', a) : gauntletRams(k, 'rapide', a)),
};

/** Construit la pièce `id` dans le groupe de montage du kit ; ids inconnus (manches, viseurs holo/lunette) : rien. */
export function buildPart(id: string, k: PartKit, a: Anchor): PartInfo {
  return BUILDERS[id]?.(k, a) ?? {};
}
