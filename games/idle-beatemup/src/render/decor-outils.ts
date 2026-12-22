// Outils de sculpture des DÉCORS, communs aux huit thèmes. Mode d'emploi : en tête de
// themes.ts. Tout s'empile dans un `Shape` (`d.s` éclairé, `d.g` lumineux) : aucun
// matériau ni maillage en plus. Le `lustre` (0 = mat, 1 = très brillant) est lu par
// decor-lumiere.ts, qui peint le reflet dans les couleurs.

import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { fois, lisse, melange, nappe, rgb, type RGB, type Teinte } from './hero-forme';
import type { Shape, V3 } from './lowpoly';

export { fois, melange, nappe, rgb, type RGB, type Teinte };

/** Plan de la face visible du mur et profondeur du premier plan. */
export const MUR = 3.38;
export const AVANT = -3.95;

/** Détail courant (1, ou moins en qualité basse) : réglé par stage.ts avant `build`. */
let detail = 1;
export function reglerDetail(v: number): void {
  detail = v;
}
/** Nombre de divisions adapté à la qualité. */
export const div = (n: number, min = 3): number => Math.max(min, Math.round(n * detail));

/** Couleur hexadécimale mélangée ou assombrie, au format des outils. */
export const teinte = (hex: string, k = 1): RGB => fois(rgb(hex), k);

/** Bruit lissé déterministe (0 à 1) : usure, grain, nuances. */
export function bruit(x: number, y: number): number {
  const h = (i: number, j: number) => {
    let n = (i * 374761393 + j * 668265263) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const f = (t: number) => t * t * (3 - 2 * t);
  const fx = f(x - xi);
  const fy = f(y - yi);
  return (h(xi, yi) * (1 - fx) + h(xi + 1, yi) * fx) * (1 - fy) + (h(xi, yi + 1) * (1 - fx) + h(xi + 1, yi + 1) * fx) * fy;
}

/** Faces plates à quatre coins (p0 bas gauche, puis sens trigonométrique vu de face). */
export interface Face {
  p: [V3, V3, V3, V3];
  c: RGB | [RGB, RGB, RGB, RGB];
}

/** Pose des faces (un sommet par coin). `dedans` : un point situé derrière elles. */
export function faces(s: Shape, liste: Face[], lustre = 0, dedans?: V3): void {
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (const f of liste) {
    const n = pos.length / 3;
    const [a, b, c, d] = f.p;
    for (let k = 0; k < 4; k++) {
      pos.push(...f.p[k]);
      const t = (Array.isArray(f.c[0]) ? f.c[k] : f.c) as RGB;
      col.push(t[0], t[1], t[2], 1 - lustre);
    }
    // Normale de la face (diagonales), orientée à l'opposé du point intérieur.
    const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
    const nx = u[1] * v[2] - u[2] * v[1];
    const ny = u[2] * v[0] - u[0] * v[2];
    const nz = u[0] * v[1] - u[1] * v[0];
    const i = dedans ?? [a[0], a[1], a[2] + 1];
    const dehors = nx * ((a[0] + c[0]) / 2 - i[0]) + ny * ((a[1] + c[1]) / 2 - i[1]) + nz * ((a[2] + c[2]) / 2 - i[2]);
    // Babylon : le produit des arêtes d'une face visible pointe vers l'intérieur.
    if (dehors > 0) idx.push(n, n + 2, n + 1, n, n + 3, n + 2);
    else idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const nor: number[] = [];
  VertexData.ComputeNormals(pos, idx, nor);
  s.brut(pos, idx, col, nor);
}

/** Panneau vertical tourné vers la salle, avec dégradé du bas vers le haut. */
export function panneau(s: Shape, x: number, y: number, z: number, w: number, h: number, bas: RGB, haut: RGB = bas, lustre = 0): void {
  faces(s, [{ p: [[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], c: [bas, bas, haut, haut] }], lustre);
}

export interface OptsBloc {
  color: string;
  /** Couleur du haut (dégradé). */
  top?: string;
  lustre?: number;
  /** Largeur du chanfrein (0,02 à 0,06 suffisent). */
  c?: number;
  /** Faces jamais vues, à économiser : dos (z+) et dessous sont omis d'office. */
  rot?: V3;
}

/** Boîte chanfreinée centrée en `p` : les arêtes accrochent la lumière (30 triangles). */
export function bloc(s: Shape, p: V3, w: number, h: number, d: number, o: OptsBloc): void {
  const c = Math.min(o.c ?? 0.03, w / 3, h / 3, d / 3);
  const bas = teinte(o.color, 0.86);
  const haut = rgb(o.top ?? o.color);
  const m = o.rot ? Matrix.RotationYawPitchRoll(o.rot[1], o.rot[0], o.rot[2]) : null;
  // Point du bloc : coin (sx, sy, sz), rentré de `c` sur les axes demandés.
  const pt = (sx: number, sy: number, sz: number, ax: number, ay: number, az: number): V3 => {
    let v: V3 = [sx * (w / 2 - c * ax), sy * (h / 2 - c * ay), sz * (d / 2 - c * az)];
    if (m) {
      const r = Vector3.TransformCoordinates(new Vector3(...v), m);
      v = [r.x, r.y, r.z];
    }
    return [p[0] + v[0], p[1] + v[1], p[2] + v[2]];
  };
  const col = (q: V3): RGB => melange(bas, haut, (q[1] - p[1]) / h + 0.5);
  const q = (a: V3, b: V3, cc: V3, dd: V3, k = 1): Face => ({ p: [a, b, cc, dd], c: [fois(col(a), k), fois(col(b), k), fois(col(cc), k), fois(col(dd), k)] });
  const f: Face[] = [
    // Avant, dessus, côtés.
    q(pt(-1, -1, -1, 1, 1, 0), pt(1, -1, -1, 1, 1, 0), pt(1, 1, -1, 1, 1, 0), pt(-1, 1, -1, 1, 1, 0)),
    q(pt(-1, 1, -1, 1, 0, 1), pt(1, 1, -1, 1, 0, 1), pt(1, 1, 1, 1, 0, 1), pt(-1, 1, 1, 1, 0, 1)),
    // Chanfreins : arête haute claire, montants, arête basse sombre.
    q(pt(-1, 1, -1, 1, 1, 0), pt(1, 1, -1, 1, 1, 0), pt(1, 1, -1, 1, 0, 1), pt(-1, 1, -1, 1, 0, 1), 1.16),
    q(pt(-1, -1, -1, 1, 0, 1), pt(1, -1, -1, 1, 0, 1), pt(1, -1, -1, 1, 1, 0), pt(-1, -1, -1, 1, 1, 0), 0.7),
  ];
  for (const k of [-1, 1]) {
    f.push(q(pt(k, -1, -1, 0, 1, 1), pt(k, -1, 1, 0, 1, 1), pt(k, 1, 1, 0, 1, 1), pt(k, 1, -1, 0, 1, 1)));
    f.push(q(pt(k, -1, -1, 1, 1, 0), pt(k, -1, -1, 0, 1, 1), pt(k, 1, -1, 0, 1, 1), pt(k, 1, -1, 1, 1, 0), k > 0 ? 1.08 : 0.9));
  }
  faces(s, f, o.lustre ?? 0, p);
}

export interface OptsTour {
  lustre?: number;
  rot?: V3;
  /** Côtes en relief (tomate, courge) : [nombre, profondeur 0 à 0,2]. */
  cotes?: [number, number];
  /** Échelle latérale (objet aplati). */
  scale?: V3;
}

/**
 * Volume tourné autour de l'axe Y, posé en `p` : `profil` = [rayon, hauteur, couleur]
 * de bas en haut. Légumes, pots, casseroles, abat-jour, assiettes, pieds.
 */
export function tour(s: Shape, p: V3, profil: [number, number, string][], seg: number, o: OptsTour = {}): void {
  const n = div(seg, 5);
  const m = o.rot ? Matrix.Compose(new Vector3(...(o.scale ?? [1, 1, 1])), Quaternion.FromEulerAngles(...o.rot), new Vector3(...p)) : null;
  const [ex, ey, ez] = o.scale ?? [1, 1, 1];
  const cols = profil.map((r) => rgb(r[2]));
  const place = (v: V3): V3 => {
    if (!m) return [p[0] + v[0] * ex, p[1] + v[1] * ey, p[2] + v[2] * ez];
    const r = Vector3.TransformCoordinates(new Vector3(...v), m);
    return [r.x, r.y, r.z];
  };
  const axe = profil.map((r) => place([0, r[1], 0]));
  nappe(
    s, n, profil.length,
    (i, j) => {
      const a = (i / n) * Math.PI * 2;
      const r = profil[j][0] * (o.cotes ? 1 - o.cotes[1] * (1 - Math.abs(Math.cos((a * o.cotes[0]) / 2))) : 1);
      return place([Math.cos(a) * r, profil[j][1], Math.sin(a) * r]);
    },
    (_q, i, j) => (o.cotes && Math.abs(Math.cos((i / n) * Math.PI * o.cotes[0])) < 0.35 ? fois(cols[j], 0.82) : cols[j]),
    {
      boucle: true,
      lustre: o.lustre,
      dedans: (q) => {
        // Point de l'axe le plus proche : oriente les faces vers l'extérieur.
        let best = axe[0];
        let dist = Infinity;
        for (const a of axe) {
          const k = (a[0] - q[0]) ** 2 + (a[1] - q[1]) ** 2 + (a[2] - q[2]) ** 2;
          if (k < dist) (dist = k), (best = a);
        }
        return best;
      },
    },
  );
}

/** Tige ronde de `a` à `b` (barres, anses, poignées, fils). */
export function tube(s: Shape, a: V3, b: V3, r: number, color: string, lustre = 0.6, seg = 5): void {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const l = Math.hypot(dx, dy, dz);
  const rot: V3 = [Math.atan2(Math.hypot(dx, dz), dy), Math.atan2(dx, dz), 0];
  tour(s, a, [[r, 0, color], [r, l, color]], seg, { lustre, rot });
}

export interface OptsBois {
  /** Deux ou trois essences voisines : les veines passent de l'une à l'autre. */
  tons: string[];
  lustre?: number;
  /** Longueur d'une lame (joints), en mètres. */
  lame?: number;
}

/**
 * Rend `f(x)` périodique sur un segment (8 m) : le dernier mètre se fond dans le début,
 * pour que deux segments voisins se raccordent sans marque.
 */
function raccord(x: number, f: (x: number) => RGB): RGB {
  return x <= 7 ? f(x) : melange(f(x), f(x - 8), lisse(7, 8, x));
}

/** Couleur d'un bois veiné au point (le long du fil, en travers). */
export function veine(tons: RGB[], long: number, travers: number): RGB {
  const onde = travers * 11 + bruit(long * 0.9, travers * 3) * 5 + bruit(long * 3.1, travers * 7);
  const t = 0.5 + 0.5 * Math.sin(onde * 2.2);
  const base = melange(tons[0], tons[1] ?? tons[0], t * t);
  return tons[2] && bruit(long * 0.6 + 17, travers * 9) > 0.66 ? melange(base, tons[2], 0.6) : base;
}

/**
 * Plateau de bois de x0 à x1 : dessus veiné à la hauteur `y`, chant avant chanfreiné
 * (arête claire) d'épaisseur `h`, profondeur de `z0` (bord avant) à `z1`.
 */
export function plateau(s: Shape, x0: number, x1: number, y: number, z0: number, z1: number, h: number, o: OptsBois): void {
  const tons = o.tons.map(rgb);
  const nx = div((x1 - x0) * 2.2, 3) + 1;
  // Profil en travers : [y, z, éclat] du bas du chant jusqu'au fond du dessus.
  const c = Math.min(0.035, h / 3);
  const prof: [number, number, number][] = [[y - h, z0 + c, 0.5], [y - h + c, z0, 0.74], [y - c, z0, 0.9], [y, z0 + c, 1.32]];
  const nz = div((z1 - z0) * 5, 3);
  for (let k = 1; k <= nz; k++) prof.push([y, z0 + c + ((z1 - z0 - c) * k) / nz, 1.04 - 0.16 * (k / nz)]);
  // Un nombre entier de lames par segment.
  const lame = 8 / Math.round(8 / (o.lame ?? 1.7));
  nappe(
    s, nx, prof.length,
    (i, j) => [x0 + ((x1 - x0) * i) / (nx - 1), prof[j][0], prof[j][1]],
    (p, _i, j) => {
      const rang = Math.floor((p[2] - z0) / 0.3);
      const v = raccord(p[0], (x) => fois(veine(tons, x + rang * 3.7, p[2] + p[1] * 0.6), 0.93 + bruit(x * 1.7 + rang * 9, rang) * 0.14));
      const joint = Math.abs(((p[0] + rang * 0.83) % lame) - lame / 2) > lame / 2 - 0.06 ? 0.72 : 1;
      return fois(v, prof[j][2] * joint);
    },
    { lustre: o.lustre ?? 0.3, dedans: (p) => [p[0], y - h, z1] },
  );
}

/** Pan de bois vertical face à la salle, fil horizontal (lambris, caissons). */
export function lambris(s: Shape, x0: number, x1: number, y0: number, y1: number, z: number, o: OptsBois): void {
  const tons = o.tons.map(rgb);
  const nx = div((x1 - x0) * 2, 2) + 1;
  const ny = div((y1 - y0) * 6, 3) + 1;
  nappe(
    s, nx, ny,
    (i, j) => [x0 + ((x1 - x0) * i) / (nx - 1), y0 + ((y1 - y0) * j) / (ny - 1), z],
    (p) => fois(raccord(p[0], (x) => veine(tons, x, p[1])), 0.82 + 0.22 * ((p[1] - y0) / (y1 - y0))),
    { lustre: o.lustre ?? 0.2, dedans: (p) => [p[0], p[1], z + 1] },
  );
}

/**
 * Façade à moulures (porte, tiroir) centrée en (x, y), face avant au plan `z` : cadre,
 * gorge en creux et panneau bombé. Les biseaux sont peints comme éclairés d'en haut.
 */
export function facade(s: Shape, x: number, y: number, w: number, h: number, z: number, color: string, lustre = 0.35): void {
  const base = rgb(color);
  // Anneaux successifs : [retrait, profondeur].
  const an: [number, number][] = [[0, 0], [0.01, -0.035], [0.075, -0.035], [0.115, 0.004], [0.18, -0.028]];
  const coins = (k: number): V3[] => {
    const [r, dz] = an[k];
    const hw = w / 2 - Math.min(r, w / 2 - 0.02);
    const hh = h / 2 - Math.min(r, h / 2 - 0.02);
    return [[x - hw, y - hh, z + dz], [x + hw, y - hh, z + dz], [x + hw, y + hh, z + dz], [x - hw, y + hh, z + dz]];
  };
  const f: Face[] = [];
  // Éclat par côté (bas, droite, haut, gauche), selon que le biseau monte ou descend.
  const eclat = [0.72, 0.9, 1.2, 1.05];
  for (let k = 0; k < an.length - 1; k++) {
    const a = coins(k);
    const b = coins(k + 1);
    const pente = Math.sign(an[k + 1][1] - an[k][1]);
    for (let c = 0; c < 4; c++) {
      const e = pente === 0 ? 1 : pente < 0 ? eclat[c] : eclat[(c + 2) % 4];
      f.push({ p: [a[c], a[(c + 1) % 4], b[(c + 1) % 4], b[c]], c: fois(base, e) });
    }
  }
  const m = coins(an.length - 1);
  f.push({ p: [m[0], m[1], m[2], m[3]], c: [fois(base, 0.9), fois(base, 0.92), fois(base, 1.08), fois(base, 1.06)] });
  faces(s, f, lustre, [x, y, z + 1]);
}

export interface OptsCarreaux {
  /** Taille d'un carreau (m). */
  tw: number;
  th: number;
  colors: string[];
  joint: string;
  lustre?: number;
  /** Une rangée sur deux décalée d'un demi-carreau (métro, briques). */
  quinconce?: boolean;
}

/** Crédence ou mur carrelé en volume (joints nets, chaque carreau a son reflet). */
export function carreaux(s: Shape, x0: number, x1: number, y0: number, y1: number, z: number, o: OptsCarreaux): void {
  panneau(s, (x0 + x1) / 2, (y0 + y1) / 2, z + 0.006, x1 - x0, y1 - y0, rgb(o.joint));
  const cols = o.colors.map(rgb);
  const f: Face[] = [];
  const j = 0.012;
  const rangs = Math.max(1, Math.round((y1 - y0) / o.th));
  const h = (y1 - y0) / rangs;
  for (let r = 0; r < rangs; r++) {
    const dec = o.quinconce && r % 2 ? o.tw / 2 : 0;
    // Grille commune à tous les segments, comptée depuis x = 0.
    for (let k = Math.floor((x0 - dec) / o.tw); k * o.tw + dec < x1 - 1e-6; k++) {
      const g = k * o.tw + dec;
      // Carreau à cheval sur deux segments : pas de joint au bord, et même couleur.
      const a = g < -1e-6 && x0 === 0 ? 0 : Math.max(x0, g) + j;
      const b = g + o.tw > 8 + 1e-6 && x1 === 8 ? 8 : Math.min(x1, g + o.tw) - j;
      if (b - a < 0.005) continue;
      const t = bruit((((Math.round(g * 100) % 800) + 800) % 800) * 0.173, r * 5.9);
      const c = fois(cols[Math.floor(t * 97) % cols.length], 0.93 + t * 0.12);
      const bas = y0 + r * h + j;
      // Dégradé compté sur le carreau entier : un carreau coupé garde sa continuité.
      const u = (x: number) => Math.min(1, Math.max(0, (x - g - j) / (o.tw - 2 * j)));
      const ombre = (x: number) => fois(c, 0.84 + 0.08 * u(x));
      const clair = (x: number) => fois(c, 1.02 + 0.12 * u(x));
      f.push({ p: [[a, bas, z], [b, bas, z], [b, bas + h - 2 * j, z], [a, bas + h - 2 * j, z]], c: [ombre(a), ombre(b), clair(b), clair(a)] });
    }
  }
  faces(s, f, o.lustre ?? 0.5, [x0, y0, z + 1]);
}

/**
 * Grand pan peint (enduit, pierre, ciel) : `peint(x, y)` donne la couleur de chaque
 * sommet d'une grille de pas `pas`.
 */
export function enduit(s: Shape, x0: number, x1: number, y0: number, y1: number, z: number, peint: (x: number, y: number) => RGB, pas = 0.4): void {
  const nx = div((x1 - x0) / pas, 2) + 1;
  const ny = div((y1 - y0) / pas, 2) + 1;
  nappe(s, nx, ny, (i, j) => [x0 + ((x1 - x0) * i) / (nx - 1), y0 + ((y1 - y0) * j) / (ny - 1), z], (p) => peint(p[0], p[1]), {
    dedans: (p) => [p[0], p[1], z + 1],
  });
}

export interface OptsDrape {
  /** Nombre de plis et profondeur. */
  plis: number;
  amp: number;
  /** Rayures verticales (une couleur : uni). */
  colors: string[];
  rayures?: number;
  /** Feston du bas (auvent). */
  feston?: number;
  /** Le haut recule de `pente` (auvent incliné). */
  pente?: number;
  /** Resserre le haut (rideau noué, torchon pendu) : 0 à 1. */
  fronce?: number;
}

/** Tissu plié pendu en (x, y) (milieu du bord haut) : rideau, torchon, auvent. */
export function drape(s: Shape, x: number, y: number, z: number, w: number, h: number, o: OptsDrape): void {
  const bandes = o.rayures ?? 1;
  const par = div((o.plis * 4) / bandes, 2);
  for (let b = 0; b < bandes; b++) {
    const c = rgb(o.colors[b % o.colors.length]);
    nappe(
      s, par + 1, 5,
      (i, j) => {
        const u = (b + i / par) / bandes;
        const v = j / 4;
        const pli = Math.sin(u * o.plis * Math.PI * 2);
        const bas = o.feston ? Math.abs(Math.sin(u * bandes * Math.PI)) * o.feston * (v === 1 ? 1 : 0) : 0;
        return [
          x + (u - 0.5) * w * (1 - (o.fronce ?? 0) * (1 - v)),
          y - v * h - bas,
          z + pli * o.amp * (0.3 + 0.7 * v) + (o.pente ?? 0) * (1 - v),
        ];
      },
      (_p, i, j) => {
        const pli = Math.sin(((b + i / par) / bandes) * o.plis * Math.PI * 2);
        return fois(c, (0.93 - pli * 0.17) * (1.06 - 0.16 * (j / 4)));
      },
      { dedans: (p) => [p[0], p[1], p[2] + 1], double: true },
    );
  }
}

/** Métal brossé (inox, zinc) : bandes verticales douces et brillantes. */
export function brosse(s: Shape, x0: number, x1: number, y0: number, y1: number, z: number, color: string, lustre = 0.8): void {
  const c = rgb(color);
  const nx = div((x1 - x0) * 6, 3) + 1;
  nappe(
    s, nx, 4,
    (i, j) => [x0 + ((x1 - x0) * i) / (nx - 1), y0 + ((y1 - y0) * j) / 3, z - (i === 0 || i === nx - 1 || j === 0 || j === 3 ? 0 : 0.012)],
    (p, _i, j) => fois(c, 0.84 + 0.22 * bruit(p[0] * 5.3, 1) + 0.16 * Math.sin((p[0] + p[1] * 0.7) * 3.1) + j * 0.02),
    { lustre, dedans: (p) => [p[0], p[1], z + 1] },
  );
}
