// Fabrique d'ennemis : un ennemi = une fiche de données (forme du corps, couleurs,
// visage, accessoires de voyou). `mk` produit le modèle, place le visage sur la
// surface avant et calcule le squelette selon le rôle.
//
// MODE D'EMPLOI : SCULPTER UNE FAMILLE (charte : STYLE.md, « niveau Gaspard »)
//
// 1. Silhouette. Au lieu de la forme par défaut (`kind`), donner
//    `shape: profilTable([[y, avant, demiLargeur], …])` (y croissant, de la base au
//    sommet ; `h` = dernière hauteur - première). Visage, bras, accessoires et
//    collisions suivent ce profil.
// 2. Volume. `sculpt: (s, b) => { galbe(s, b, {...}) }` remplace le volume par
//    défaut. `galbe` (forme-corps.ts) accepte un Body tel quel : couleurs, `lustre`,
//    `peinture: { ombre, grain, stries: [nb, force], anneaux: [t…], taches, ventre }`,
//    `n` (section carrée), `cambre`, ou une peinture libre `teinte(p, t, azimut)`
//    (partir de `peau(...)`). `extra` s'ajoute APRÈS le visage (garnitures).
// 3. Détails (forme-corps.ts) : `globe` (bosses, grains, billes), `tige` (tiges,
//    radicelles, tentacules fins), `feuille` (fanes, nageoires), `ceinture`
//    (bandes d'étoffe, de cuir), et `nappe` / `tube` (hero-forme.ts) pour le reste.
//    Les primitives de Shape restent possibles ; les lustrer : `const n = s.taille;
//    …; s.lustrer(0.4, n)`. Segments : passer par `seg(n)` (render/matiere.ts)
//    dans les nappes maison, pour le mode bas.
// 4. Visage : automatique (expression et iris selon le rôle). Réglages par `face`:
//    brow 'colere' | 'sournois' | 'blase', mouth 'rictus' | 'dents' | 'moue' |
//    'cri' | 'sourire', iris, lid, skinDark, shades, toothpick, y, size, spread, x
//    (donner `x` pose le visage à plat à cette profondeur). `eyesAt` = hauteur
//    relative des yeux (0,6 par défaut). Ne pas modeler d'yeux ni de bouche à part.
// 5. Bras, gants, jambes, chaussures : automatiques (couleurs `limb`, `shoe`,
//    `glove`). Ne rien refaire. `offhand` / `projectile` / `fistDeco` : repère de
//    la main (+X devant, +Y haut) ; l'objet du soutien est redressé pour faire face.
// 6. Lustre : 0 farine, tissu · 0,2 pâte · 0,4 peau de légume, viande · 0,65
//    tomate, sauce, caramel · 0,85 métal. Jamais de couleur unie sur un grand
//    volume, jamais de blanc pur.
// 7. Budgets : ≤ 3 000 triangles (costaud 4 000, caïd 8 000), membres compris
//    (bras + gants + jambes ≈ 1 800 déjà). Un `galbe` par défaut ≈ 650 ; réduire
//    `segments` / `rangs` pour les pièces secondaires (un `globe` ≈ 150 à 350).

import type { Shape } from '../render/lowpoly';
import type { EnemyDef, Hull, Matter, Role } from './types';
import { face, type FaceOpts } from './face';
import { type Profil, fois, galbe, globe, nappe, rgb, tige } from './forme-corps';
import { GOLD, accessory, necklace, rim } from './forme-accessoires';
import { seg } from '../render/matiere';

export { necklace, rim };

export type Kind = 'ball' | 'cone' | 'long' | 'bean' | 'slab' | 'disc' | 'ring' | 'dome' | 'tower' | 'drum' | 'stick';

export type Acc =
  | 'bandeau' | 'casquette' | 'bonnet' | 'chaine' | 'beret' | 'chapeau' | 'toque'
  | 'noeud' | 'couronne' | 'cigare' | 'boucle' | 'foulard' | 'casque' | 'bandana';

export interface Spec {
  id: string;
  name: string;
  role: Role;
  family: string;
  matter: Matter;
  ingredient?: string;
  kind: Kind;
  /** Largeur (diamètre) et hauteur du corps. */
  w: number;
  h: number;
  /** Épaisseur (z) pour les formes plates. */
  d?: number;
  /** Surépaisseur autour du corps (garnitures) que les bras doivent contourner. */
  girth?: number;
  color: string;
  top?: string;
  /** Couleur d'accent des accessoires. */
  acc?: [Acc, string][];
  face?: Partial<FaceOpts>;
  extra?: (s: Shape, b: Body) => void;
  limb?: string;
  shoe?: string;
  skin: string;
  flesh: string;
  juice: string;
  leaf?: string;
  stain?: number;
  hp: number;
  speed?: number;
  reach?: number;
  cooldown?: number;
  radius?: number;
  scale?: number;
  projectile?: (s: Shape) => void;
  offhand?: (s: Shape) => void;
  fistDeco?: (s: Shape, side: 1 | -1) => void;
  /** Silhouette sur mesure (voir `profilTable`). */
  shape?: Partial<Profil>;
  /** Volume sur mesure, à la place de la forme `kind`. */
  sculpt?: (s: Shape, b: Body) => void;
  /** Brillance du corps (0 mat, 1 laqué) ; défaut selon la matière. */
  lustre?: number;
  /** Hauteur relative des yeux (0 bas, 1 haut du corps). */
  eyesAt?: number;
  /** Couleur des gants. */
  glove?: string;
}

/** Dimensions utiles du corps construit (pour les accessoires et le visage). */
export interface Body {
  w: number;
  h: number;
  /** Bas et haut du corps (y). */
  y0: number;
  y1: number;
  /** Abscisse de la surface avant à la hauteur y. */
  front: (y: number) => number;
  /** Demi-largeur (z) à la hauteur y. */
  half: (y: number) => number;
  /** Abscisse de la surface avant à la hauteur y, décalée de z sur le côté. */
  surf: (y: number, z: number) => number;
  /** Hauteur où poser un couvre-chef (les boules sont moins hautes que y1). */
  crown: number;
}

const ROLE_RIG: Record<Role, { leg: number; legW: number; arm: number; armW: number; fist: number; speed: number; reach: number; cd: number }> = {
  sbire: { leg: 0.3, legW: 0.07, arm: 0.3, armW: 0.06, fist: 0.12, speed: 1.6, reach: 1.15, cd: 1.6 },
  rapide: { leg: 0.26, legW: 0.06, arm: 0.22, armW: 0.05, fist: 0.1, speed: 3.2, reach: 1.0, cd: 1.1 },
  tireur: { leg: 0.32, legW: 0.065, arm: 0.3, armW: 0.055, fist: 0.11, speed: 1.3, reach: 5.2, cd: 2.2 },
  costaud: { leg: 0.48, legW: 0.14, arm: 0.58, armW: 0.15, fist: 0.27, speed: 1.0, reach: 1.5, cd: 2.6 },
  soutien: { leg: 0.34, legW: 0.08, arm: 0.32, armW: 0.075, fist: 0.13, speed: 1.2, reach: 2.8, cd: 3.0 },
  caid: { leg: 0.7, legW: 0.19, arm: 0.98, armW: 0.22, fist: 0.36, speed: 0.9, reach: 2.4, cd: 2.4 },
};

/** Profil du corps (sans géométrie) : bas, demi-profondeur et demi-largeur. */
function profile(sp: Spec): { y0: number; front: (y: number) => number; half: (y: number) => number } {
  const { w, h } = sp;
  const d = sp.d ?? w;
  const arc = (y: number, c: number, r: number) => Math.sqrt(Math.max(0, 1 - ((y - c) / r) ** 2));
  const same = (y0: number, f: (y: number) => number) => ({ y0, front: f, half: f });
  switch (sp.kind) {
    case 'ball':
      return { y0: 0, front: (y) => (w / 2) * arc(y, h / 2, h / 2), half: (y) => (d / 2) * arc(y, h / 2, h / 2) };
    case 'bean':
      return { y0: 0, front: (y) => ((w * 0.85) / 2) * arc(y, h / 2, h / 2), half: (y) => (w / 2) * arc(y, h / 2, h / 2) };
    case 'cone':
      return same(-0.12, (y) => (w * 0.09 + ((y + 0.12) / h) * w * 0.41) * 0.98);
    case 'long':
      return same(0, () => w * 0.46);
    case 'slab':
      return { y0: 0, front: () => d / 2, half: () => w / 2 };
    case 'disc':
      return { y0: 0, front: () => d * 0.66, half: (y) => Math.sqrt(Math.max(0, (w / 2) ** 2 - (y - w / 2) ** 2)) };
    case 'ring':
      return { y0: 0, front: () => d * 0.6, half: () => w / 2 };
    case 'dome':
      return same(0, (y) => (y < h * 0.45 ? w / 2 : (w / 2) * arc(y, h * 0.45, h * 0.55)));
    case 'tower':
      return same(0, (y) => (w / 2) * (1 - Math.min(2, Math.floor((y / h) * 3)) * 0.22));
    case 'drum':
      return same(0, () => w / 2);
    case 'stick':
      return { y0: 0, front: () => w / 2, half: () => d / 2 };
  }
}

const LUSTRE = { legume: 0.36, viande: 0.45, patisserie: 0.22 } as const;

/** Volume par défaut : galbé et peint, fidèle au profil de la forme. */
function volume(s: Shape, sp: Spec, pr: Profil): void {
  const { w, h } = sp;
  const d = sp.d ?? w;
  const top = sp.top ?? sp.color;
  const lustre = sp.lustre ?? LUSTRE[sp.matter];
  const o = { color: sp.color, top, lustre };
  const grain = sp.matter === 'patisserie' ? 0.09 : 0.055;
  const y1 = pr.y0 + h;
  const f = { y0: pr.y0, y1, front: pr.front, half: pr.half };
  switch (sp.kind) {
    case 'ball':
    case 'bean':
      galbe(s, f, { ...o, bout: 0, peinture: { grain, stries: sp.matter === 'legume' ? [9, 0.07] : undefined } });
      break;
    case 'cone':
      galbe(s, f, { ...o, bout: h * 0.1, peinture: { grain, anneaux: sp.matter === 'legume' ? [0.24, 0.42] : undefined } });
      break;
    case 'long': {
      const r = (y: number) => w * (0.5 - 0.06 * ((y - pr.y0) / h));
      galbe(s, { ...f, y1: y1 + 0.08, front: r, half: r }, { ...o, bout: w * 0.35, peinture: { grain, stries: [8, 0.14] } });
      break;
    }
    case 'slab': {
      const round = (k: number) => (y: number) => k * (y < h * 0.72 ? 1 : Math.sqrt(Math.max(0.05, 1 - ((y - h * 0.72) / (h * 0.3)) ** 2)));
      galbe(s, { y0: 0, y1: h * 1.01, front: round(d / 2), half: round(w / 2) }, { ...o, n: 4, bout: Math.min(0.08, h * 0.12), peinture: { grain: 0.1 } });
      break;
    }
    case 'disc': {
      // Disque debout : bord arrondi, plateau avant en couleur `top`.
      const n = seg(24, 12);
      const R = w / 2;
      const rings: [number, number, string, number][] = [
        [-d * 0.5, 0, sp.color, 0.7], [-d * 0.48, R * 0.86, sp.color, 0.75], [-d * 0.3, R * 0.99, sp.color, 0.85], [d * 0.2, R, sp.color, 1],
        [d * 0.52, R * 0.95, sp.color, 1.12], [d * 0.55, R * 0.86, sp.color, 0.8], [d * 0.62, R * 0.82, top, 0.86], [d * 0.66, R * 0.6, top, 1], [d * 0.66, 0, top, 1.06],
      ];
      const cols = rings.map((r) => fois(rgb(r[2]), r[3]));
      nappe(s, n, rings.length, (i, j) => {
        const a = (i / n) * Math.PI * 2;
        return [rings[j][0], R + Math.sin(a) * rings[j][1], Math.cos(a) * rings[j][1]];
      }, (p, _i, j) => fois(cols[j], 0.9 + 0.2 * (p[1] / w) + Math.sin(p[1] * 31) * Math.sin(p[2] * 27) * 0.04), { boucle: true, lustre, dedans: (p) => [0, R + (p[1] - R) * 0.7, p[2] * 0.7] });
      break;
    }
    case 'ring': {
      // Couronne : tore bosselé et fond.
      const R = w / 2 - d / 2;
      const nu = seg(30, 16);
      const nv = seg(10, 6);
      const c0 = rgb(sp.color);
      nappe(s, nu, nv + 1, (i, j) => {
        const a = (i / nu) * Math.PI * 2;
        const b = (j / nv) * Math.PI * 2;
        const r = d * 0.55 * (1 + 0.09 * Math.cos(a * 10));
        const rr = R + Math.cos(b) * r;
        return [Math.sin(b) * r, w / 2 + Math.sin(a) * rr, Math.cos(a) * rr];
      }, (p, i, j) => fois(c0, 0.86 + 0.22 * (p[1] / w) + 0.12 * Math.sin((j / nv) * Math.PI * 2) + 0.05 * Math.sin(i * 2.7)), {
        boucle: true, lustre,
        dedans: (p) => {
          const l = Math.hypot(p[1] - w / 2, p[2]) || 1;
          return [0, w / 2 + ((p[1] - w / 2) / l) * R, (p[2] / l) * R];
        },
      });
      const fond = (y: number) => Math.sqrt(Math.max(0, (R * 0.7) ** 2 - (y - w / 2) ** 2));
      galbe(s, { y0: w / 2 - R * 0.7, y1: w / 2 + R * 0.7, front: (y) => (fond(y) > 0 ? d * 0.28 : 0), half: fond }, { color: top, lustre, bout: 0, pos: [0.03, 0, 0], segments: 14, rangs: 8 });
      break;
    }
    case 'dome': {
      const k = sp.top && sp.top !== sp.color;
      const base = rgb(sp.color);
      const haut = rgb(top);
      galbe(s, f, {
        ...o, bout: h * 0.08,
        teinte: (p, t, a) => {
          // Deux matières : le dessus déborde en coulures sur le bas.
          const bord = 0.45 + (k ? 0.06 * Math.sin(a * 7) + 0.03 * Math.sin(a * 13) : 0);
          const c = t > bord ? haut : base;
          return fois(c, 0.78 + 0.34 * t + Math.sin(p[1] * 37) * Math.sin(p[2] * 29) * 0.04);
        },
      });
      break;
    }
    case 'tower': {
      const n = 3;
      for (let i = 0; i < n; i++) {
        const ww = (w / 2) * (1 - i * 0.22);
        const r = () => ww;
        galbe(s, { y0: (h / n) * i - (i ? 0.02 : 0), y1: (h / n) * (i + 1), front: r, half: r }, { color: i % 2 ? top : sp.color, lustre, bout: Math.min(0.07, h / 9), rangs: 7, peinture: { grain: 0.08, ombre: 0.25 } });
      }
      break;
    }
    case 'drum': {
      const r = (y: number) => (w / 2) * (1 + 0.05 * Math.sin((Math.PI * y) / h));
      galbe(s, { ...f, front: r, half: r }, { ...o, bout: Math.min(0.1, h * 0.14), peinture: { grain } });
      break;
    }
    case 'stick':
      galbe(s, f, { ...o, n: 6, bout: Math.min(0.08, h * 0.08), segments: 24, peinture: { grain: 0.08 } });
      break;
  }
}

function body(s: Shape, sp: Spec): Body {
  const { w, h } = sp;
  const base = profile(sp);
  const y0 = sp.shape?.y0 ?? base.y0;
  const front = sp.shape?.front ?? base.front;
  const half = sp.shape?.half ?? sp.shape?.front ?? base.half;
  const flat = !sp.shape && (sp.kind === 'slab' || sp.kind === 'stick' || sp.kind === 'disc' || sp.kind === 'ring');
  const oval = !!sp.shape || sp.kind === 'ball' || sp.kind === 'bean' || sp.kind === 'dome';
  const surf = (y: number, z: number): number => {
    const f = front(y);
    if (flat) return f;
    if (oval) return f * Math.sqrt(Math.max(0, 1 - (z / Math.max(0.01, half(y))) ** 2));
    return Math.sqrt(Math.max(0, f * f - z * z));
  };
  const y1 = y0 + h;
  const crown = y1 - h * (sp.kind === 'ball' || sp.kind === 'bean' ? 0.05 : sp.kind === 'dome' ? 0.03 : 0);
  const b: Body = { w, h, y0, y1, front, half, surf, crown };
  if (sp.sculpt) sp.sculpt(s, b);
  else volume(s, sp, { y0, front, half });
  return b;
}

/** Bande plaquée sur la surface avant, de ya à yb, centrée en z (rayures, gilet, côtes). */
export function strip(s: Shape, b: Body, z: number, ya: number, yb: number, width: number, color: string): void {
  const nv = seg(9, 5);
  const c = rgb(color);
  nappe(s, 5, nv, (i, j) => {
    const u = i / 4 - 0.5;
    const y = ya + ((yb - ya) * j) / (nv - 1);
    const zz = z + u * width;
    const lim = b.half(y) * 0.97;
    const zc = Math.max(-lim, Math.min(lim, zz));
    return [b.surf(y, zc) + (Math.abs(u) > 0.4 ? 0.004 : 0.028), y, zc];
  }, (_p, i, j) => fois(c, (i === 0 || i === 4 ? 0.7 : i === 2 ? 1.12 : 1) * (0.85 + 0.25 * (j / (nv - 1)))), { lustre: 0.3, dedans: (p) => [p[0] - 1, p[1], p[2]] });
}

/**
 * Épaules posées sur la surface du corps (hauteur y), pivot compris : la moitié de
 * la boule d'épaule dépasse, le bras part de l'extérieur.
 */
export function mounts(hull: Hull, y: number, armW: number): { shoulder: [number, number, number]; shoulderL: [number, number, number] } {
  const c = Math.cos(hull.turn);
  const sn = Math.sin(hull.turn);
  const z = hull.rz(y) + armW * 0.4;
  return { shoulder: [-z * sn, y, -z * c], shoulderL: [z * sn, y, z * c] };
}

/** Expression et regard de chaque rôle (modifiables par `Spec.face`). */
const HUMEUR: Record<Role, Pick<FaceOpts, 'brow' | 'mouth' | 'iris'>> = {
  sbire: { brow: 'colere', mouth: 'rictus', iris: '#9a6420' },
  rapide: { brow: 'sournois', mouth: 'dents', iris: '#4f8a3a' },
  tireur: { brow: 'sournois', mouth: 'moue', iris: '#3a6c9a' },
  costaud: { brow: 'colere', mouth: 'dents', iris: '#a8481e' },
  soutien: { brow: 'blase', mouth: 'moue', iris: '#6a7f8a' },
  caid: { brow: 'colere', mouth: 'rictus', iris: '#c0461c' },
};

/** Construit une fiche d'ennemi complète à partir d'une spécification. */
export function mk(sp: Spec): EnemyDef {
  const rig = ROLE_RIG[sp.role];
  const legLen = rig.leg;
  const round = sp.kind === 'disc' || sp.kind === 'ring';
  // Le soutien tient son bouclier bas pour laisser voir son visage.
  const sy = (round ? sp.w : sp.h) * (sp.role === 'soutien' ? 0.3 : 0.5);
  const width = sp.kind === 'slab' || round ? sp.w : (sp.d ?? sp.w);
  // Le corps pivote vers la caméra (le rig le présente presque de profil).
  const turn = sp.role === 'caid' ? -0.2 : sp.role === 'costaud' ? -0.4 : -0.55;
  const shape = profile(sp);
  const girth = sp.girth ?? 0;
  const top = shape.y0 + sp.h;
  const inner = (y: number) => Math.min(top - sp.h * 0.12, Math.max(shape.y0 + sp.h * 0.12, y));
  const hull: Hull = {
    y0: shape.y0,
    y1: top,
    turn,
    box: sp.kind === 'stick',
    rx: (y) => shape.front(inner(y)) + girth,
    rz: (y) => shape.half(inner(y)) + girth,
  };
  return {
    id: sp.id, name: sp.name, role: sp.role, family: sp.family, matter: sp.matter, ingredient: sp.ingredient,
    legLen, legW: rig.legW, armLen: rig.arm, armW: rig.armW, fist: rig.fist,
    ...mounts(hull, sy, rig.armW),
    hull,
    hipSpread: Math.min(0.45, Math.max(0.1, width * 0.22)),
    limb: sp.limb ?? '#4a3a2a',
    shoe: sp.shoe ?? '#1c1c1c',
    body: (s) => {
      const b = body(s, sp);
      const lustre = sp.lustre ?? LUSTRE[sp.matter];
      for (const [a, c] of sp.acc ?? []) accessory(s, b, a, c, ['slab', 'disc', 'ring', 'stick'].includes(sp.kind));
      const plat = sp.kind === 'disc' || sp.kind === 'ring';
      const fy = b.y0 + b.h * (sp.eyesAt ?? (plat ? 0.58 : 0.6));
      const k = Math.max(0.82, Math.min(2.4, (plat ? sp.w : Math.min(sp.w, sp.h)) * 1.36));
      // Le visage se pose devant le point le plus bombé entre sourcils et bouche.
      const fx = Math.max(b.front(fy + 0.09 * k), b.front(fy), b.front(fy - 0.17 * k));
      face(s, {
        x: fx + 0.004, y: fy, spread: 0.076 * k, size: k, ...HUMEUR[sp.role],
        lid: mix(sp.color, sp.top ?? sp.color, (fy - b.y0) / sp.h),
        surf: sp.face?.x === undefined ? (y, z) => b.surf(y, Math.max(-b.half(y) * 0.9, Math.min(b.half(y) * 0.9, z))) + 0.004 : undefined,
        ...sp.face,
      });
      const n = s.taille;
      sp.extra?.(s, b);
      // Les garnitures en primitives prennent une part du lustre du corps.
      for (let i = n; i < s.taille; i++) s.adoucir(lustre * 0.6, i);
      s.turn(turn);
    },
    offhand: sp.offhand,
    projectile: sp.projectile,
    fistDeco: sp.fistDeco ?? (sp.role === 'caid' ? goldRings : undefined),
    glove: sp.glove,
    skin: sp.skin, flesh: sp.flesh, juice: sp.juice,
    sliceD: Math.max(0.25, Math.min(1.0, Math.min(sp.w, sp.h) * 0.7)),
    leaf: sp.leaf, stain: sp.stain,
    hp: sp.hp,
    speed: sp.speed ?? rig.speed,
    reach: sp.reach ?? rig.reach,
    cooldown: sp.cooldown ?? rig.cd,
    radius: sp.radius ?? Math.max(0.28, Math.min(1.4, Math.max(sp.w, sp.d ?? sp.w) * 0.5)),
    scale: sp.scale,
  };
}

/** Mélange de deux couleurs (paupières assorties au dégradé du corps). */
function mix(a: string, b: string, t: number): string {
  const k = Math.min(1, Math.max(0, t));
  const n = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * k).toString(16).padStart(2, '0')).join('')}`;
}

function goldRings(s: Shape): void {
  // Chevalières : trois bagues rondes et une pierre, au bout des doigts (repère du gant).
  for (const z of [-0.12, 0.01, 0.13]) globe(s, [0.19, -0.09, z], [0.09, 0.07, 0.11], { color: GOLD, top: '#f6dc7a', lustre: 0.85, segments: 8, rangs: 5 });
  globe(s, [0.235, -0.09, 0.01], [0.045, 0.05, 0.06], { color: '#c0293a', lustre: 0.75 });
}

/** Projectiles courants. */
export const shot = {
  pellet: (color: string, d = 0.14) => (s: Shape) => globe(s, [0, 0, 0], [d, d, d], { color, lustre: 0.5, segments: 10, rangs: 7 }),
  chip: (color: string) => (s: Shape) => s.extrude([[0, 0], [0.12, 0.02], [0.16, 0.1], [0.06, 0.14], [-0.04, 0.08]], 0.03, { color, shade: 0 }),
  stick: (color: string) => (s: Shape) => tige(s, [[-0.17, 0, 0], [0.17, 0, 0]], 0.03, 0.008, color),
  blob: (color: string) => (s: Shape) => globe(s, [0, 0, 0], [0.2, 0.19, 0.2], { color, top: '#f4ecdc', lustre: 0.6, segments: 10, rangs: 7 }),
};

/** Boucliers de soutien : disque bombé, cerclage et ombon. */
export function shield(color: string, top: string) {
  return (s: Shape) => {
    const n = seg(20, 10);
    const c = rgb(color);
    const t = rgb(top);
    const rings: [number, number, number][] = [[0.09, 0, 0], [0.085, 0.3, 0.1], [0.1, 0.345, 0.25], [0.15, 0.35, 0.8], [0.17, 0.315, 1], [0.14, 0.28, 0.35], [0.165, 0.18, 0.5], [0.185, 0.11, 0.55], [0.22, 0.07, 1], [0.235, 0, 1]];
    nappe(s, n, rings.length, (i, j) => {
      const a = (i / n) * Math.PI * 2;
      return [rings[j][0], 0.03 + Math.sin(a) * rings[j][1] * 0.92, Math.cos(a) * rings[j][1] * 0.92];
    }, (p, i, j) => {
      const m = rings[j][2];
      const col: [number, number, number] = [c[0] + (t[0] - c[0]) * m, c[1] + (t[1] - c[1]) * m, c[2] + (t[2] - c[2]) * m];
      return fois(col, 0.85 + p[1] * 0.5 + (i % 3 === 0 ? -0.08 : 0));
    }, { boucle: true, lustre: 0.4, dedans: (p) => [0, 0.05 + (p[1] - 0.05) * 0.7, p[2] * 0.7] });
  };
}
