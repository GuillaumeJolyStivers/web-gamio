// Corps : tenue (torse, manches, pantalon, chaussures), tablier et accessoires.
// Ce qui descend sous la taille (long tablier, pans de manteau) est découpé en
// deux et fixé aux CUISSES : il suit les coups de pied sans les traverser.
// Les manches s'arrêtent toujours au coude : la brûlure reste visible.

import { Shape, type V3 } from './lowpoly';
import { type HeroLook, SKIN, shadeHex } from './wardrobe';

const BURN = '#a65848';

interface Outfit {
  /** Couleur par défaut (remplacée par `tenueColor`). */
  color: string;
  pants: string;
  shoes: string;
  /** `longues` : manches retroussées ; `courtes` : bras nus ; `larges` : manches amples. */
  sleeves: 'longues' | 'courtes' | 'larges';
  /** Rayures (marinière). */
  stripes?: string;
  /** Bottes montantes. */
  boots?: boolean;
  /** Pans portés par les cuisses, derrière et éventuellement devant. */
  tails?: 'arriere' | 'long';
}

const OUTFITS: Record<string, Outfit> = {
  croisee: { color: '#f3f0e8', pants: '#30313a', shoes: '#151515', sleeves: 'longues' },
  noire: { color: '#26252b', pants: '#3a3a42', shoes: '#151515', sleeves: 'longues' },
  mariniere: { color: '#f1ede2', pants: '#2b3350', shoes: '#4a2e1c', sleeves: 'longues', stripes: '#22408a' },
  tshirt: { color: '#8a8f96', pants: '#3b4766', shoes: '#e8e4da', sleeves: 'courtes' },
  gala: { color: '#1c1b22', pants: '#1c1b22', shoes: '#0d0d10', sleeves: 'longues', tails: 'arriere' },
  impermeable: { color: '#e3b31f', pants: '#2f3a3a', shoes: '#243a2e', sleeves: 'longues', boots: true, tails: 'long' },
  happi: { color: '#233a6b', pants: '#1f2430', shoes: '#2a2018', sleeves: 'larges' },
  parrain: { color: '#4a2a52', pants: '#26202c', shoes: '#3a2416', sleeves: 'longues', tails: 'long' },
  etoilee: { color: '#f7f4ec', pants: '#20222c', shoes: '#151515', sleeves: 'longues' },
};

function outfit(look: HeroLook): Outfit & { id: string; main: string; dark: string; stripe?: string } {
  const id = look.tenue && look.tenue in OUTFITS ? look.tenue : 'croisee';
  const o = OUTFITS[id];
  // Sur la marinière, la couleur choisie est celle des rayures.
  const stripe = o.stripes ? (look.tenueColor ?? o.stripes) : undefined;
  const main = o.stripes ? o.color : (look.tenueColor ?? o.color);
  return { ...o, id, main, dark: shadeHex(main, 0.9), stripe };
}

/** Demi-diamètre du torse à la hauteur `y` (avant l'écrasement en X). */
const torsoD = (y: number) => 0.5 + 0.2 * (y - 0.1);

/** Bande autour du torse. */
function band(s: Shape, y: number, h: number, color: string, grow = 0.012): void {
  s.cyl(h, torsoD(y + h / 2) + grow, torsoD(y - h / 2) + grow, 6, { color, pos: [0, y, 0], scale: [0.72, 1, 1], shade: 0 });
}

function jacket(s: Shape, o: ReturnType<typeof outfit>): void {
  s.cyl(0.7, 0.64, 0.5, 6, { color: o.dark, top: o.main, pos: [0, 0.45, 0], scale: [0.72, 1, 1], shade: 0.1 });
  s.rbox(0.37, 0.15, 0.74, 0.075, { color: o.main, pos: [0, 0.755, 0] }); // carrure
  s.cyl(0.09, 0.3, 0.36, 6, { color: o.main, pos: [0, 0.85, 0] });
  const buttons = (color: string, zs = [-0.09, 0.1]) => {
    for (const y of [0.62, 0.48, 0.34]) for (const z of zs) s.box(0.03, 0.035, 0.035, { color, pos: [0.235, y, z], shade: 0 });
  };
  const seam = (color: string) => s.box(0.02, 0.5, 0.025, { color, pos: [0.232, 0.47, 0.01], shade: 0 });
  switch (o.id) {
    case 'noire':
      buttons('#c8321f');
      seam('#c8321f');
      break;
    case 'mariniere':
      for (const y of [0.26, 0.38, 0.5, 0.62]) band(s, y, 0.055, o.stripe!);
      s.rbox(0.378, 0.04, 0.748, 0.018, { color: o.stripe!, pos: [0, 0.74, 0], shade: 0 });
      s.cyl(0.03, 0.31, 0.32, 8, { color: o.stripe!, pos: [0, 0.885, 0], shade: 0 });
      break;
    case 'tshirt':
      s.cyl(0.035, 0.25, 0.27, 10, { color: shadeHex(o.main, 0.7), pos: [0, 0.895, 0], shade: 0 });
      // Un petit couteau imprimé sur la poitrine.
      s.box(0.015, 0.16, 0.05, { color: '#f3f0e8', pos: [0.232, 0.58, 0], rot: [-0.6, 0, 0], shade: 0 });
      s.box(0.017, 0.07, 0.035, { color: '#26252b', pos: [0.232, 0.49, -0.062], rot: [-0.6, 0, 0], shade: 0 });
      break;
    case 'gala':
      s.extrude([[-0.001, 0], [0.001, 0], [0.11, 0.4], [-0.11, 0.4]], 0.02, { color: '#f6f3ea', pos: [0.228, 0.46, 0], rot: [0, Math.PI / 2, 0], shade: 0 });
      for (const z of [-0.075, 0.075]) s.box(0.022, 0.42, 0.045, { color: '#47434f', pos: [0.232, 0.66, z], rot: [z > 0 ? 0.26 : -0.26, 0, 0], shade: 0 });
      for (const z of [-0.05, 0.05]) s.cyl(0.075, 0.005, 0.08, 4, { color: '#a3182a', pos: [0.215, 0.85, z], rot: [z > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0], shade: 0 });
      s.box(0.045, 0.045, 0.04, { color: '#7c1020', pos: [0.215, 0.85, 0], shade: 0 });
      for (const y of [0.34, 0.24]) s.box(0.03, 0.035, 0.035, { color: '#d9b048', pos: [0.225, y, 0.02], shade: 0 });
      break;
    case 'impermeable':
      seam(shadeHex(o.main, 0.6));
      for (const y of [0.66, 0.5, 0.34]) s.box(0.04, 0.04, 0.09, { color: '#2b2b2b', pos: [0.23, y, 0.02], shade: 0 });
      s.cyl(0.1, 0.34, 0.33, 10, { color: shadeHex(o.main, 0.85), pos: [-0.015, 0.91, 0], shade: 0 }); // col montant
      s.box(0.03, 0.09, 0.17, { color: shadeHex(o.main, 0.75), pos: [0.225, 0.3, -0.16], shade: 0 }); // poche
      break;
    case 'happi':
      for (const z of [-0.085, 0.085]) s.box(0.022, 0.6, 0.075, { color: '#efe9da', pos: [0.23, 0.55, z * 0.9], rot: [z > 0 ? 0.2 : -0.2, 0, 0], shade: 0 });
      band(s, 0.24, 0.1, '#b8322a');
      // Blason dorsal : un bol.
      s.cyl(0.015, 0.26, 0.26, 14, { color: '#efe9da', pos: [-0.222, 0.53, 0], rot: [0, 0, Math.PI / 2], shade: 0 });
      s.extrude([[-0.08, 0], [0.08, 0], [0.04, -0.07], [-0.04, -0.07]], 0.012, { color: '#b8322a', pos: [-0.234, 0.53, 0], rot: [0, Math.PI / 2, 0], shade: 0 });
      break;
    case 'parrain': {
      seam('#d9b048');
      buttons('#d9b048', [0.09]);
      // Col de fourrure : des boules autour du cou, basses pour laisser passer la lame.
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2;
        s.ball(0.12, { color: '#d8cbb4', pos: [Math.cos(a) * 0.15 - 0.01, 0.838, Math.sin(a) * 0.2], shade: 0.25 });
      }
      for (const [y, z] of [[0.73, -0.12], [0.68, -0.08], [0.65, -0.02], [0.65, 0.05], [0.69, 0.11], [0.74, 0.14]]) s.ball(0.045, { color: '#f0c648', pos: [0.235, y, z] });
      break;
    }
    case 'etoilee':
      buttons('#d9b048');
      seam('#d9b048');
      s.cyl(0.025, 0.31, 0.32, 10, { color: '#d9b048', pos: [0, 0.89, 0], shade: 0 });
      for (const a of [0, Math.PI / 3, -Math.PI / 3]) s.box(0.012, 0.085, 0.024, { color: '#d9b048', pos: [0.236, 0.7, -0.19], rot: [a, 0, 0], shade: 0 });
      break;
    default:
      buttons('#2a2a2a');
      seam(o.dark);
  }
}

function apron(s: Shape, id: string, color: string): void {
  const dark = shadeHex(color, 0.7);
  const waist = () => s.cyl(0.46, 0.55, 0.64, 6, { color, pos: [0.02, -0.01, 0], scale: [0.8, 1, 1.02], shade: 0.3 });
  const knot = () => {
    s.box(0.08, 0.07, 0.06, { color, pos: [-0.26, 0.2, 0] });
    s.box(0.03, 0.26, 0.05, { color, pos: [-0.28, 0.06, 0.04], rot: [0, 0, 0.15] });
    s.box(0.03, 0.22, 0.05, { color, pos: [-0.28, 0.07, -0.05], rot: [0, 0, -0.1] });
  };
  const belt = (c: string, h = 0.055, y = 0.2) => s.cyl(h, 0.56, 0.57, 6, { color: c, pos: [0.02, y, 0], scale: [0.82, 1, 1.04], shade: 0 });
  switch (id) {
    case 'aucun':
      belt('#3a2a1e', 0.07, 0.19);
      s.box(0.02, 0.06, 0.08, { color: '#b9a15a', pos: [0.252, 0.19, 0], shade: 0 });
      break;
    case 'cuir':
      waist();
      knot();
      belt(dark);
      for (const z of [-0.13, 0.13]) {
        s.box(0.025, 0.14, 0.15, { color: dark, pos: [0.252, 0.0, z], shade: 0.1 }); // poches
        for (const dz of [-0.055, 0.055]) s.ball(0.03, { color: '#cfa650', pos: [0.268, 0.055, z + dz] });
      }
      s.cyl(0.02, 0.56, 0.565, 6, { color: '#d8b884', pos: [0.022, -0.19, 0], scale: [0.89, 1, 1.13], shade: 0 }); // couture
      break;
    case 'boucher':
      waist();
      knot();
      belt('#e8e2d2');
      for (const z of [-0.14, -0.047, 0.047, 0.14]) s.box(0.014, 0.4, 0.03, { color: '#e8e2d2', pos: [0.262, -0.02, z], rot: [0, 0, 0.075], shade: 0 });
      break;
    case 'bavette':
      waist();
      knot();
      belt(dark);
      s.extrude([[-0.19, 0], [0.19, 0], [0.13, 0.52], [-0.13, 0.52]], 0.022, { color, pos: [0.248, 0.2, 0], rot: [0, Math.PI / 2, 0], shade: 0.15 });
      for (const z of [-0.12, 0.12]) s.box(0.035, 0.22, 0.045, { color: dark, pos: [0.19, 0.79, z * 1.1], rot: [0, 0, 0.55], shade: 0 });
      s.box(0.02, 0.12, 0.17, { color: dark, pos: [0.262, 0.44, 0], shade: 0 });
      break;
    case 'maekake': {
      s.cyl(0.4, 0.56, 0.63, 6, { color, pos: [0.02, 0.02, 0], scale: [0.81, 1, 1.02], shade: 0.15 });
      belt('#efe9da', 0.085, 0.19);
      s.cyl(0.012, 0.2, 0.2, 14, { color: '#efe9da', pos: [0.262, -0.02, 0], rot: [0, 0, Math.PI / 2 + 0.07], shade: 0 });
      // Marque de la maison : trois vapeurs.
      for (const z of [-0.045, 0, 0.045]) s.box(0.016, 0.11 - Math.abs(z), 0.022, { color: '#b8322a', pos: [0.27, -0.02 + Math.abs(z) * 0.3, z], shade: 0 });
      s.rbox(0.1, 0.09, 0.1, 0.035, { color: '#efe9da', pos: [-0.25, 0.19, 0] });
      break;
    }
    default: // toile
      waist();
      knot();
  }
}

function accessory(s: Shape, id: string, color: string | undefined): void {
  switch (id) {
    case 'torchon': {
      const c = color ?? '#e6dab4';
      const stripe = '#b8402c';
      s.box(0.44, 0.05, 0.2, { color: c, pos: [0, 0.86, 0.3] });
      s.box(0.04, 0.34, 0.19, { color: c, pos: [0.21, 0.68, 0.3] });
      s.box(0.042, 0.05, 0.195, { color: stripe, pos: [0.21, 0.6, 0.3], shade: 0 });
      s.box(0.04, 0.26, 0.19, { color: c, pos: [-0.21, 0.72, 0.3] });
      break;
    }
    case 'echarpe': {
      const c = color ?? '#c8321f';
      s.cyl(0.11, 0.3, 0.37, 10, { color: c, pos: [0, 0.885, 0], scale: [1.02, 1, 1.04], shade: 0.1 });
      s.box(0.05, 0.44, 0.13, { color: c, pos: [0.245, 0.64, 0.14], rot: [0.06, 0, 0.06], shade: 0.15 });
      s.box(0.052, 0.04, 0.132, { color: '#f3e9d8', pos: [0.235, 0.47, 0.13], rot: [0.06, 0, 0.06], shade: 0 });
      s.box(0.05, 0.34, 0.12, { color: shadeHex(c, 0.8), pos: [-0.23, 0.7, 0.17], rot: [0, 0, -0.1] });
      break;
    }
    case 'thermometre': {
      // Poche de poitrine gauche, sonde qui dépasse.
      s.box(0.03, 0.14, 0.14, { color: '#4a4d57', pos: [0.232, 0.57, 0.17], shade: 0 });
      s.cyl(0.2, 0.022, 0.022, 6, { color: '#cfd5da', pos: [0.255, 0.69, 0.19], shade: 0 });
      s.cyl(0.03, 0.09, 0.09, 12, { color: color ?? '#d8362a', pos: [0.262, 0.81, 0.19], rot: [0, 0, Math.PI / 2], shade: 0 });
      s.cyl(0.035, 0.055, 0.055, 12, { color: '#f6f3ea', pos: [0.264, 0.81, 0.19], rot: [0, 0, Math.PI / 2], shade: 0 });
      s.cyl(0.19, 0.018, 0.018, 6, { color: '#e8b423', pos: [0.255, 0.66, 0.13], shade: 0 });
      break;
    }
    case 'moufle': {
      // Gant de four pendu à la hanche droite.
      const c = color ?? '#d0452f';
      s.box(0.035, 0.08, 0.035, { color: '#3a2a1e', pos: [0.17, 0.19, -0.31], shade: 0 });
      s.rbox(0.09, 0.27, 0.16, 0.042, { color: c, pos: [0.19, 0.03, -0.345], rot: [0.14, -0.55, 0] });
      s.rbox(0.07, 0.11, 0.065, 0.03, { color: c, pos: [0.25, 0.05, -0.3], rot: [-0.5, -0.55, 0] });
      s.rbox(0.1, 0.06, 0.175, 0.025, { color: '#f3e9d8', pos: [0.182, 0.15, -0.33], rot: [0.14, -0.55, 0] });
      break;
    }
    case 'ficelle': {
      // La ficelle du Vieux Sec : trois tours à la ceinture, un nœud, un bout qui pend.
      const c = color ?? '#d9b579';
      for (const y of [0.155, 0.19, 0.225]) s.cyl(0.017, 0.59, 0.59, 6, { color: y === 0.19 ? shadeHex(c, 0.8) : c, pos: [0.02, y, 0], scale: [0.84, 1, 1.06], shade: 0 });
      s.ball(0.07, { color: c, pos: [0.235, 0.19, -0.14] });
      s.box(0.018, 0.2, 0.018, { color: c, pos: [0.265, 0.08, -0.125], rot: [0.1, 0, 0.12], shade: 0 });
      s.box(0.018, 0.15, 0.018, { color: c, pos: [0.262, 0.1, -0.17], rot: [0.35, 0, 0.1], shade: 0 });
      s.cyl(0.07, 0.055, 0.055, 8, { color: '#8c2a22', pos: [0.278, -0.05, -0.115], rot: [0.1, 0, 0.12] }); // rondelle
      break;
    }
    case 'medaille': {
      s.box(0.016, 0.12, 0.04, { color: '#22408a', pos: [0.238, 0.72, 0.14], rot: [-0.25, 0, 0], shade: 0 });
      s.box(0.017, 0.12, 0.04, { color: '#c8321f', pos: [0.238, 0.72, 0.095], rot: [0.25, 0, 0], shade: 0 });
      s.cyl(0.025, 0.11, 0.11, 14, { color: color ?? '#f0c648', pos: [0.245, 0.63, 0.118], rot: [0, 0, Math.PI / 2], shade: 0 });
      s.cyl(0.032, 0.055, 0.055, 8, { color: shadeHex(color ?? '#f0c648', 0.75), pos: [0.247, 0.63, 0.118], rot: [0, 0, Math.PI / 2], shade: 0 });
      break;
    }
    // lunettes, cure-dent, crayon : sur la tête (wardrobe-tete.ts). « aucun » : rien.
  }
}

export function buildTorso(look: HeroLook): Shape {
  const s = new Shape();
  jacket(s, outfit(look));
  apron(s, look.tablier ?? 'toile', look.apron);
  accessory(s, look.accessoire ?? 'torchon', look.accColor);
  return s;
}

export function buildUpperArm(look: HeroLook): Shape {
  const o = outfit(look);
  const s = new Shape();
  if (o.sleeves === 'courtes') {
    s.cyl(0.3, 0.165, 0.15, 8, { color: SKIN, pos: [0, -0.15, 0], shade: 0.08 });
    s.ball(0.18, { color: o.main, pos: [0, -0.03, 0] });
    s.cyl(0.14, 0.185, 0.175, 8, { color: o.main, pos: [0, -0.08, 0], shade: 0.05 });
    return s;
  }
  s.ball(0.18, { color: o.main, pos: [0, -0.03, 0] });
  s.cyl(0.3, 0.175, o.sleeves === 'larges' ? 0.215 : 0.16, 8, { color: o.dark, top: o.main, pos: [0, -0.15, 0] });
  if (o.stripe) for (const y of [-0.08, -0.17, -0.26]) s.cyl(0.038, 0.18, 0.178, 8, { color: o.stripe, pos: [0, y, 0], shade: 0 });
  if (o.id === 'etoilee') s.cyl(0.025, 0.182, 0.182, 8, { color: '#d9b048', pos: [0, -0.23, 0], shade: 0 });
  return s;
}

/** `side` : +1 main gauche, -1 main droite (côté du pouce). */
export function buildForearm(look: HeroLook, burn: boolean, side: 1 | -1): Shape {
  const o = outfit(look);
  const s = new Shape();
  if (o.sleeves === 'courtes') {
    s.ball(0.15, { color: SKIN, pos: [0, 0.01, 0], shade: 0.05 });
  } else {
    const d = o.sleeves === 'larges' ? 0.22 : 0.175;
    s.cyl(0.075, d, d + 0.005, 8, { color: o.main, pos: [0, -0.02, 0], shade: 0.05 }); // manche retroussée
    s.ball(0.155, { color: o.main, pos: [0, 0.01, 0], shade: 0.05 });
    if (o.sleeves === 'larges') s.cyl(0.018, 0.228, 0.228, 8, { color: '#efe9da', pos: [0, -0.055, 0], shade: 0 });
  }
  s.cyl(0.26, 0.15, 0.11, 8, { color: SKIN, pos: [0, -0.17, 0], shade: 0.08 });
  // Main : paume, rangée de doigts repliés et pouce.
  s.rbox(0.12, 0.13, 0.12, 0.045, { color: SKIN, pos: [0, -0.34, 0], shade: 0.1 });
  s.rbox(0.07, 0.075, 0.125, 0.032, { color: SKIN, top: shadeHex(SKIN, 1.08), pos: [0.045, -0.375, 0], shade: 0.12 });
  s.rbox(0.055, 0.09, 0.045, 0.022, { color: SKIN, pos: [0.055, -0.325, -0.058 * side], rot: [0, 0, 0.4], shade: 0.08 });
  if (burn) s.box(0.06, 0.1, 0.02, { color: BURN, pos: [0.01, -0.15, -0.062], shade: 0 });
  return s;
}

/** Une cuisse (les deux sont identiques), avec les pans qu'elle porte. */
export function buildThigh(look: HeroLook): Shape {
  const o = outfit(look);
  const s = new Shape();
  s.ball(0.24, { color: o.pants, pos: [0, -0.02, 0] });
  s.cyl(0.47, 0.24, 0.18, 8, { color: o.pants, pos: [0, -0.24, 0], shade: 0.08 });
  const flap = (x: number, y0: number, y1: number, w0: number, w1: number, color: string, tilt: number) => {
    const pos: V3 = [x, 0, 0];
    s.extrude([[-w1 / 2, y1], [w1 / 2, y1], [w0 / 2, y0], [-w0 / 2, y0]], 0.028, { color, pos, rot: [0, Math.PI / 2, tilt], shade: 0.2 });
  };
  if (o.tails) {
    const c = shadeHex(o.main, 0.93);
    flap(-0.135, -0.04, -0.4, 0.25, o.id === 'gala' ? 0.08 : 0.27, c, 0);
    if (o.tails === 'long') flap(0.132, -0.1, -0.4, 0.22, 0.24, c, 0);
  }
  const tablier = look.tablier ?? 'toile';
  if (tablier === 'boucher') {
    flap(0.155, -0.16, -0.44, 0.27, 0.29, look.apron, 0);
    s.box(0.012, 0.25, 0.03, { color: '#e8e2d2', pos: [0.172, -0.3, 0], shade: 0 });
  }
  return s;
}

export function buildShin(look: HeroLook): Shape {
  const o = outfit(look);
  const s = new Shape();
  s.ball(0.19, { color: o.pants, pos: [0, 0, 0] });
  s.cyl(0.42, 0.185, 0.15, 8, { color: o.pants, pos: [0, -0.21, 0] });
  if (o.boots) {
    s.cyl(0.3, 0.205, 0.18, 10, { color: o.shoes, pos: [0, -0.31, 0], shade: 0.1 });
    s.cyl(0.035, 0.22, 0.22, 10, { color: shadeHex(o.shoes, 1.4), pos: [0, -0.165, 0], shade: 0 });
  }
  // Chaussure : bout arrondi, semelle.
  s.rbox(0.36, 0.15, 0.21, 0.07, { color: o.shoes, top: shadeHex(o.shoes, 1.35), pos: [0.07, -0.458, 0], shade: 0.1 });
  s.rbox(0.385, 0.05, 0.228, 0.022, { color: '#3b3b3b', pos: [0.072, -0.535, 0], shade: 0 });
  return s;
}
