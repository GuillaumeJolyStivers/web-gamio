// Arme : toujours un couteau de cuisine géant à deux mains. Repère local : manche
// de y = -0,21 à 0,21, lame vers +Y, tranchant vers +X, dos à x = -0,035.
// Toutes les lames tiennent dans le gabarit d'origine (0,42 de large, 1,62 de haut)
// pour que les animations restent propres.

import { Shape } from './lowpoly';
import { type HeroLook, STEEL, shadeHex } from './wardrobe';

type Pt = [number, number];

interface Knife {
  /** Contours à éventail (chacun visible depuis son premier point). */
  parts: Pt[][];
  /** Tranchant (biseau), de la garde à la pointe. */
  edge: Pt[];
  handle: 'rivets' | 'wa' | 'corde';
  /** Trous ou alvéoles : centre et diamètre. */
  holes?: [number, number, number][];
}

const X0 = -0.035;
const simple = (pts: Pt[], handle: Knife['handle'] = 'rivets'): Knife => ({ parts: [pts], edge: pts.slice(1, -1), handle });

/** Dents de scie le long du tranchant. */
function teeth(x: number, from: number, to: number, n: number): Pt[][] {
  const h = (to - from) / n;
  return Array.from({ length: n }, (_, i): Pt[] => [[x, from + i * h], [x + 0.05, from + (i + 0.35) * h], [x, from + (i + 1) * h]]);
}

const KNIFE_SHAPES: Record<string, Knife> = {
  chef: simple([[X0, 0.25], [0.26, 0.25], [0.26, 0.95], [0.2, 1.3], [0.09, 1.52], [X0, 1.62]]),
  hachoir: simple([[X0, 0.25], [0.42, 0.25], [0.42, 1.12], [0.34, 1.2], [X0, 1.2]]),
  santoku: simple([[X0, 0.25], [0.28, 0.25], [0.28, 1.0], [0.18, 1.32], [X0, 1.48]]),
  desosseur: {
    parts: [
      [[X0, 0.25], [0.24, 0.25], [0.24, 0.36], [0.1, 0.55], [X0, 0.55]],
      [[X0, 0.55], [0.1, 0.55], [0.11, 1.15], [0.19, 1.4], [0.1, 1.54], [X0, 1.62]],
    ],
    edge: [[0.24, 0.36], [0.1, 0.55], [0.11, 1.15], [0.19, 1.4], [0.1, 1.54], [X0, 1.62]],
    handle: 'corde',
  },
  feuille: {
    parts: [[[X0, 0.25], [0.28, 0.25], [0.42, 0.5], [0.42, 1.34], [0.34, 1.46], [X0, 1.4]]],
    edge: [[0.28, 0.25], [0.42, 0.5], [0.42, 1.34], [0.34, 1.46]],
    handle: 'rivets',
    holes: [[0.07, 1.25, 0.09]],
  },
  pain: {
    parts: [[[X0, 0.25], [0.17, 0.25], [0.17, 1.46], [0.1, 1.6], [X0, 1.58]], ...teeth(0.17, 0.34, 1.46, 9)],
    edge: [],
    handle: 'rivets',
  },
  yanagiba: simple([[X0, 0.25], [0.15, 0.25], [0.15, 1.32], [0.08, 1.52], [X0, 1.62]], 'wa'),
  deba: simple([[X0, 0.25], [0.36, 0.25], [0.37, 0.62], [0.27, 1.0], [0.12, 1.26], [X0, 1.38]], 'wa'),
  cimeterre: {
    parts: [
      [[X0, 0.25], [0.17, 0.25], [0.17, 0.7], [X0, 0.7]],
      [[X0, 0.7], [0.17, 0.7], [0.25, 1.1], [0.39, 1.34], [0.2, 1.43], [-0.14, 1.62], [-0.06, 1.3]],
    ],
    edge: [[0.17, 0.25], [0.17, 0.7], [0.25, 1.1], [0.39, 1.34], [0.2, 1.43], [-0.14, 1.62]],
    handle: 'corde',
  },
  // La Cambuse : coutelas à coco (ventre large, bec crochu) et couteau à écailler.
  coco: {
    parts: [
      [[X0, 0.25], [0.17, 0.25], [0.19, 0.7], [X0, 0.7]],
      [[X0, 0.7], [0.19, 0.7], [0.36, 1.0], [0.4, 1.2], [0.24, 1.36], [X0, 1.24]],
      [[0.24, 1.36], [0.4, 1.2], [0.37, 1.44]],
    ],
    edge: [[0.17, 0.25], [0.19, 0.7], [0.36, 1.0], [0.4, 1.2], [0.37, 1.44]],
    handle: 'corde',
  },
  ecailler: {
    parts: [
      [[X0, 0.25], [0.15, 0.25], [0.15, 1.12], [0.24, 1.34], [0.13, 1.56], [X0, 1.44]],
      ...teeth(0.15, 0.3, 1.08, 6),
    ],
    edge: [[0.15, 1.12], [0.24, 1.34], [0.13, 1.56]],
    handle: 'rivets',
    holes: [[0.05, 1.3, 0.09]],
  },
  fromage: {
    parts: [
      [[X0, 0.25], [0.3, 0.25], [0.3, 1.24], [0.14, 1.3], [X0, 1.24]],
      [[X0, 1.22], [0.07, 1.24], [-0.01, 1.58]],
      [[0.19, 1.24], [0.3, 1.22], [0.36, 1.58]],
    ],
    edge: [[0.3, 0.25], [0.3, 1.24]],
    handle: 'rivets',
    holes: [[0.1, 0.52, 0.13], [0.15, 0.8, 0.09], [0.08, 1.04, 0.12]],
  },
};

/** Forme d'équipement (0, 1, 2) → modèle, quand aucune arme n'est choisie. */
const BY_SHAPE = ['chef', 'hachoir', 'santoku'];

export function buildKnife(look: HeroLook): Shape {
  const k = KNIFE_SHAPES[look.arme ?? BY_SHAPE[look.shape] ?? 'chef'] ?? KNIFE_SHAPES.chef;
  const s = new Shape();
  if (k.handle === 'wa') {
    // Manche japonais : bois clair à huit pans, bague sombre.
    s.cyl(0.42, 0.095, 0.095, 5, { color: look.handle, pos: [0, 0, 0], shade: 0.1 });
    s.cyl(0.07, 0.108, 0.108, 5, { color: '#17120f', pos: [0, 0.19, 0], shade: 0 });
    s.cyl(0.03, 0.105, 0.105, 5, { color: '#17120f', pos: [0, -0.21, 0], shade: 0 });
  } else {
    s.cyl(0.42, 0.085, 0.095, 8, { color: look.handle, pos: [0, 0.0, 0], shade: 0.1 });
    s.ball(0.11, { color: STEEL, pos: [0, -0.21, 0], scale: [1, 0.6, 1] }); // pommeau
    if (k.handle === 'corde') {
      for (let y = -0.14; y <= 0.15; y += 0.07) s.cyl(0.028, 0.099, 0.099, 8, { color: '#c9a86a', pos: [0, y, 0], rot: [0, 0, 0.18], shade: 0 });
    } else for (const y of [-0.1, 0.03, 0.15]) s.box(0.1, 0.02, 0.02, { color: STEEL, pos: [0, y, 0], shade: 0 });
    s.rbox(0.13, 0.055, 0.075, 0.022, { color: STEEL, pos: [0.005, 0.23, 0] }); // mitre
  }
  // Le manche (bois, cuir) est satiné ; tout ce qui suit est du métal poli.
  s.lustrer(0.4);
  const metal = s.taille;
  for (const pts of k.parts) s.extrude(pts, 0.034, { color: look.blade, top: shadeHex(look.blade, 1.12), shade: 0.12 });
  // Biseau du tranchant : il suit le contour, de la garde à la pointe.
  const bevel = shadeHex(look.blade, 1.3);
  for (let i = 0; i < k.edge.length - 1; i++) {
    const [x0, y0] = k.edge[i];
    const [x1, y1] = k.edge[i + 1];
    const k0 = 0.055;
    const k1 = i + 2 === k.edge.length ? 0.012 : 0.055;
    s.extrude([[x0 - k0, y0], [x0, y0], [x1, y1], [x1 - k1 * 0.6, y1 - k1 * 0.6]], 0.04, { color: bevel, shade: 0 });
  }
  for (const [x, y, d] of k.holes ?? []) s.cyl(0.044, d, d, 10, { color: shadeHex(look.blade, 0.4), pos: [x, y, 0], rot: [Math.PI / 2, 0, 0], shade: 0 });
  // Détails propres à certaines lames.
  if (look.arme === 'yanagiba') s.box(0.012, 1.0, 0.038, { color: shadeHex(look.blade, 0.55), pos: [0.015, 0.82, 0], shade: 0 });
  if (look.arme === 'deba') s.box(0.03, 0.95, 0.046, { color: shadeHex(look.blade, 0.5), pos: [-0.02, 0.75, 0], shade: 0 });
  // Méplat plus sombre le long du dos : la lame accroche la lumière en deux tons.
  if (!k.holes && look.arme !== 'yanagiba' && look.arme !== 'deba') s.box(0.045, 0.82, 0.037, { color: shadeHex(look.blade, 0.82), top: look.blade, pos: [0.0, 0.72, 0], shade: 0 });
  s.lustrer(0.85, metal);
  return s;
}
