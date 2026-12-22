// Tête : visage, coiffure, barbe, coiffe et accessoires du visage.
// Repère local : origine à la base du cou, visage vers +X, côté droit -Z.
// Le crâne va de y = 0,11 à 0,45 ; les coiffes restent au-dessus de y = 0,36 à
// l'avant pour ne jamais cacher la cicatrice (x = 0,184, z = -0,092).

import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Shape, type V3 } from './lowpoly';
import { type HeroLook, HAIR, SKIN, shadeHex } from './wardrobe';

const SCAR = '#efc0ab';
const EYE = '#18100c';
const STUBBLE = '#b07f64';

/** Coiffes qui laissent le dessus du crâne (et donc la coiffure) visible. */
const OPEN = new Set(['aucune', 'bandeau', 'serretete', 'hachimaki']);

function face(s: Shape, hair: string): void {
  s.cyl(0.16, 0.16, 0.18, 8, { color: SKIN, pos: [0, 0.06, 0] });
  s.rbox(0.3, 0.34, 0.28, 0.1, { color: SKIN, pos: [0.02, 0.28, 0], shade: 0.1 });
  s.rbox(0.085, 0.1, 0.07, 0.03, { color: SKIN, pos: [0.172, 0.262, 0], rot: [0, 0, -0.12], shade: 0.08 }); // nez
  s.box(0.02, 0.022, 0.1, { color: '#5a3b2e', pos: [0.172, 0.175, 0], rot: [0.08, 0, 0], shade: 0 }); // bouche, pli blasé
  for (const z of [-0.072, 0.072]) {
    s.box(0.012, 0.038, 0.066, { color: '#f4ede4', pos: [0.169, 0.3, z], shade: 0 });
    s.box(0.012, 0.034, 0.026, { color: EYE, pos: [0.175, 0.297, z * 0.96], shade: 0 });
    s.box(0.018, 0.016, 0.072, { color: shadeHex(SKIN, 0.78), pos: [0.173, 0.321, z], shade: 0 }); // paupière lourde
    s.box(0.035, 0.028, 0.102, { color: hair, pos: [0.165, 0.347, z], rot: [z > 0 ? 0.18 : -0.18, 0, 0], shade: 0 });
    s.rbox(0.055, 0.09, 0.035, 0.016, { color: SKIN, pos: [0, 0.28, z * 2.1] }); // oreilles
  }
  // Cicatrice au sourcil droit (côté caméra).
  s.box(0.016, 0.13, 0.018, { color: SCAR, pos: [0.184, 0.33, -0.092], rot: [0.35, 0, 0], shade: 0 });
}

function beard(s: Shape, id: string, hair: string): void {
  const jaw = (color: string, w: number, h: number, d: number, pos: V3, shade = 0, top = color) =>
    s.rbox(w, h, d, 0.06, { color, top, pos, shade });
  const moustache = () => {
    for (const z of [-0.045, 0.045]) s.rbox(0.045, 0.04, 0.1, 0.018, { color: hair, pos: [0.187, 0.205, z], rot: [z > 0 ? 0.3 : -0.3, 0, 0], shade: 0.1 });
  };
  switch (id) {
    case 'rase':
      break;
    case 'moustache':
      moustache();
      for (const z of [-0.095, 0.095]) s.box(0.03, 0.03, 0.035, { color: hair, pos: [0.18, 0.215, z], rot: [z > 0 ? -0.7 : 0.7, 0, 0], shade: 0 });
      break;
    case 'bouc':
      moustache();
      jaw(hair, 0.09, 0.11, 0.12, [0.14, 0.12, 0], 0.15);
      s.box(0.02, 0.05, 0.024, { color: hair, pos: [0.18, 0.165, -0.06], shade: 0 });
      s.box(0.02, 0.05, 0.024, { color: hair, pos: [0.18, 0.165, 0.06], shade: 0 });
      break;
    case 'pleine':
      moustache();
      jaw(hair, 0.31, 0.16, 0.296, [0.025, 0.15, 0], 0.2);
      jaw(hair, 0.13, 0.13, 0.19, [0.14, 0.095, 0], 0.2);
      break;
    case 'favoris':
      jaw(STUBBLE, 0.308, 0.12, 0.288, [0.022, 0.17, 0], 0, SKIN);
      for (const z of [-0.142, 0.142]) {
        s.rbox(0.09, 0.17, 0.022, 0.01, { color: hair, pos: [0.05, 0.27, z], shade: 0 });
        s.rbox(0.12, 0.075, 0.024, 0.01, { color: hair, pos: [0.095, 0.19, z], shade: 0 });
      }
      break;
    default: // trois jours
      jaw(STUBBLE, 0.308, 0.145, 0.288, [0.022, 0.182, 0], 0, SKIN);
  }
}

/** Cheveux : arrière et côtés toujours ; le dessus seulement si la coiffe le laisse voir. */
function haircut(s: Shape, id: string, hair: string, open: boolean): void {
  const back = () => s.rbox(0.19, 0.24, 0.3, 0.085, { color: hair, pos: [-0.075, 0.3, 0] });
  // Calotte de cheveux, au même profil que le bandana : elle coiffe le crâne sans jour.
  const top = (dome = 0.07) => cap(s, hair, hair, 0.405, 0.035, dome);
  switch (id) {
    case 'rasee': {
      // Un voile : la peau, à peine teintée par la couleur des cheveux.
      const c = Color3.Lerp(Color3.FromHexString(SKIN), Color3.FromHexString(hair), 0.35).toHexString();
      s.rbox(0.17, 0.19, 0.286, 0.08, { color: c, pos: [-0.052, 0.32, 0], shade: 0 });
      if (open) cap(s, c, c, 0.405, 0.025, 0.04);
      break;
    }
    case 'catogan':
      back();
      if (open) top();
      s.rbox(0.075, 0.07, 0.09, 0.03, { color: '#8c2a1c', pos: [-0.195, 0.27, 0] });
      s.rbox(0.11, 0.2, 0.12, 0.05, { color: hair, pos: [-0.235, 0.17, 0], rot: [0, 0, -0.45], shade: 0.15 });
      break;
    case 'milong':
      back();
      if (open) {
        top(0.09);
        s.rbox(0.09, 0.09, 0.14, 0.04, { color: hair, pos: [0.11, 0.455, 0.065], rot: [0.25, 0, -0.25] });
      }
      s.rbox(0.14, 0.26, 0.34, 0.065, { color: hair, pos: [-0.12, 0.2, 0], shade: 0.2 });
      for (const z of [-0.155, 0.155]) s.rbox(0.13, 0.24, 0.05, 0.022, { color: hair, pos: [-0.05, 0.24, z], shade: 0.15 });
      break;
    case 'epis':
      back();
      if (open) {
        top(0.06);
        for (const [x, z, a, b] of [[0.11, -0.08, -0.55, -0.3], [0.1, 0.05, -0.4, 0.2], [0.02, -0.02, 0, -0.1], [-0.02, 0.1, 0.2, 0.55], [-0.06, -0.09, 0.3, -0.55], [-0.11, 0.02, 0.6, 0.1]]) {
          s.cyl(0.17, 0.005, 0.085, 5, { color: hair, pos: [x, 0.5, z], rot: [b, 0, a], shade: 0.1 });
        }
      }
      break;
    case 'banane':
      back();
      for (const z of [-0.144, 0.144]) s.box(0.055, 0.13, 0.02, { color: hair, pos: [0.04, 0.3, z], shade: 0 }); // pattes
      if (open) {
        top();
        s.rbox(0.19, 0.15, 0.23, 0.07, { color: hair, top: shadeHex(hair, 1.5), pos: [0.11, 0.5, 0], rot: [0, 0, 0.2] });
      } else s.rbox(0.07, 0.07, 0.17, 0.03, { color: hair, top: shadeHex(hair, 1.5), pos: [0.155, 0.405, 0.02], rot: [0.1, 0, 0.2] });
      break;
    default: // courte
      back();
      if (open) {
        top(0.05);
        for (const [z, a] of [[-0.07, 0.3], [0.01, -0.15], [0.085, -0.35]]) s.rbox(0.09, 0.05, 0.075, 0.022, { color: hair, pos: [0.145, 0.455, z], rot: [a, 0, -0.35] });
      }
  }
}

/** Calotte ronde posée sur le crâne : base à `y`, rayon proche de celui du bandana. */
function cap(s: Shape, color: string, dark: string, y: number, h: number, dome: number): void {
  s.cyl(h, 0.33, 0.335, 7, { color: dark, top: color, pos: [0.005, y + h / 2, 0], scale: [1.06, 1, 1.02], shade: 0 });
  if (dome) s.cyl(dome, 0.18, 0.33, 7, { color, pos: [0, y + h + dome / 2 - 0.005, 0], scale: [1.06, 1, 1.02] });
}

/** Bande fine qui fait le tour du crâne. */
function ring(s: Shape, color: string, y: number, h: number, d = 0.335): void {
  s.cyl(h, d, d, 10, { color, pos: [0.005, y, 0], scale: [1.07, 1, 1.02], shade: 0 });
}

function hat(s: Shape, id: string, color: string): void {
  const dark = shadeHex(color, 0.75);
  const dot = '#f3e9d8';
  switch (id) {
    case 'aucune':
      break;
    case 'foulard':
      cap(s, color, dark, 0.375, 0.1, 0.085);
      // Nœud sur la nuque côté gauche (la lame repose à droite), deux longs pans.
      s.rbox(0.1, 0.095, 0.1, 0.038, { color, pos: [-0.17, 0.41, 0.085] });
      s.cyl(0.27, 0.085, 0.03, 4, { color, pos: [-0.23, 0.28, 0.1], rot: [-0.1, 0, -0.45], shade: 0.1 });
      s.cyl(0.21, 0.08, 0.025, 4, { color: dark, pos: [-0.2, 0.31, 0.03], rot: [0.1, 0, -0.15], shade: 0.1 });
      ring(s, shadeHex(color, 1.45), 0.4, 0.026, 0.339);
      break;
    case 'bandeau':
      ring(s, color, 0.385, 0.06, 0.338);
      s.rbox(0.07, 0.07, 0.08, 0.03, { color: dark, pos: [-0.18, 0.4, 0] });
      s.box(0.19, 0.055, 0.02, { color, pos: [-0.26, 0.34, 0.03], rot: [0, 0.2, 0.8] });
      s.box(0.16, 0.05, 0.02, { color: dark, pos: [-0.25, 0.31, -0.03], rot: [0, -0.2, 1.15] });
      break;
    case 'fichu': {
      cap(s, color, dark, 0.37, 0.1, 0.095);
      // Grand triangle rabattu dans le dos, noué sur le haut du front.
      s.extrude([[-0.15, 0.02], [0.15, 0.02], [0, -0.26]], 0.025, { color, pos: [-0.182, 0.37, 0], rot: [0, Math.PI / 2, 0], shade: 0.2 });
      for (const z of [-0.035, 0.035]) s.cyl(0.08, 0.012, 0.055, 4, { color, pos: [0.12, 0.54, z], rot: [z > 0 ? 0.9 : -0.9, 0, -0.5] });
      s.ball(0.055, { color: dark, pos: [0.13, 0.52, 0] });
      for (const [x, y, z] of [[0.175, 0.43, 0.05], [0.04, 0.45, -0.172], [-0.1, 0.45, -0.145], [0.06, 0.53, -0.1], [-0.02, 0.45, 0.17]]) s.ball(0.032, { color: dot, pos: [x, y, z] });
      break;
    }
    case 'toque':
      s.cyl(0.11, 0.33, 0.335, 14, { color: shadeHex(color, 0.92), pos: [0.005, 0.43, 0], scale: [1.07, 1, 1.03], shade: 0 });
      s.cyl(0.24, 0.34, 0.3, 14, { color, pos: [-0.005, 0.6, 0], shade: 0.12 });
      s.ball(0.3, { color, pos: [-0.01, 0.74, 0], scale: [1.2, 0.68, 1.2], shade: 0.15 });
      for (const [x, z] of [[0.1, -0.1], [-0.12, -0.09], [-0.09, 0.11], [0.1, 0.09]]) s.ball(0.17, { color, pos: [x, 0.74, z], shade: 0.12 });
      break;
    case 'calot':
      s.cyl(0.13, 0.31, 0.337, 10, { color, pos: [-0.01, 0.45, 0], scale: [1.07, 1, 1.02], shade: 0.05 });
      s.extrude([[-0.19, 0], [0.19, 0], [0.12, 0.12], [-0.13, 0.09]], 0.14, { color, pos: [-0.005, 0.5, 0], shade: 0.08 });
      ring(s, '#2c4a8a', 0.415, 0.024, 0.34);
      break;
    case 'casquette':
      cap(s, color, dark, 0.39, 0.065, 0.1);
      // À l'envers : visière vers la nuque, languette devant.
      s.rbox(0.19, 0.03, 0.2, 0.012, { color: dark, pos: [-0.24, 0.41, 0], rot: [0, 0, 0.2] });
      s.box(0.02, 0.028, 0.14, { color: dark, pos: [0.182, 0.425, 0], shade: 0 });
      s.ball(0.045, { color: dark, pos: [0, 0.555, 0] });
      break;
    case 'bonnet':
      s.cyl(0.085, 0.345, 0.35, 12, { color: dark, pos: [0.005, 0.415, 0], scale: [1.07, 1, 1.03], shade: 0 });
      s.cyl(0.12, 0.28, 0.33, 12, { color, pos: [-0.005, 0.505, 0], scale: [1.07, 1, 1.02] });
      s.ball(0.29, { color, pos: [-0.025, 0.55, 0], scale: [1.04, 0.62, 1] });
      s.ball(0.1, { color: dot, pos: [-0.05, 0.665, 0] });
      for (const z of [-0.176, -0.09, 0.09, 0.176]) s.box(0.018, 0.075, 0.012, { color, pos: [Math.abs(z) > 0.1 ? 0.03 : 0.178, 0.415, z], shade: 0 });
      break;
    case 'paille': {
      const straw = color;
      s.cyl(0.026, 0.47, 0.5, 16, { color: straw, top: shadeHex(straw, 1.1), pos: [0, 0.435, 0], rot: [0, 0, 0.05], shade: 0 });
      s.cyl(0.14, 0.27, 0.34, 12, { color: straw, pos: [-0.005, 0.51, 0], scale: [1.07, 1, 1.02], shade: 0.15 });
      s.ball(0.27, { color: straw, pos: [-0.005, 0.575, 0], scale: [1.05, 0.35, 1] });
      ring(s, '#7a2418', 0.47, 0.042, 0.335);
      break;
    }
    case 'serretete':
      for (const [a, y, z] of [[0, 0.5, 0], [0.75, 0.465, 0.11], [-0.75, 0.465, -0.11], [1.35, 0.39, 0.155], [-1.35, 0.39, -0.155]]) {
        s.box(0.055, 0.032, 0.125, { color, pos: [0.015, y, z], rot: [a, 0, 0], shade: 0 });
      }
      // Deux petits radis-antennes sur ressorts.
      for (const z of [-0.085, 0.085]) {
        s.cyl(0.13, 0.012, 0.012, 5, { color: '#9aa1a8', pos: [0.015, 0.56, z * 1.15], rot: [z * 3, 0, 0] });
        s.ball(0.07, { color: '#e0475a', pos: [0.015, 0.635, z * 1.5] });
        s.cyl(0.06, 0.005, 0.035, 4, { color: '#5aa13a', pos: [0.015, 0.685, z * 1.6], rot: [z * 2, 0, 0] });
      }
      break;
    case 'hachimaki':
      ring(s, color, 0.39, 0.062, 0.34);
      s.cyl(0.012, 0.06, 0.06, 10, { color: '#c8321f', pos: [0.19, 0.392, 0.01], rot: [0, 0, Math.PI / 2], shade: 0 });
      s.rbox(0.08, 0.08, 0.09, 0.03, { color, pos: [-0.19, 0.405, 0] });
      s.box(0.22, 0.05, 0.022, { color, pos: [-0.29, 0.43, 0.05], rot: [0, 0.3, -0.35], shade: 0.05 });
      s.box(0.2, 0.05, 0.022, { color, pos: [-0.28, 0.35, -0.04], rot: [0, -0.3, 0.55], shade: 0.05 });
      break;
    default: // bandana
      cap(s, color, dark, 0.35, 0.14, 0.07);
      s.box(0.03, 0.03, 0.03, { color: dot, pos: [0.18, 0.44, -0.08], shade: 0 });
      s.box(0.03, 0.03, 0.03, { color: dot, pos: [0.16, 0.49, 0.06], shade: 0 });
      s.rbox(0.1, 0.1, 0.11, 0.04, { color, pos: [-0.2, 0.41, 0] });
      s.box(0.2, 0.06, 0.07, { color, pos: [-0.28, 0.34, 0.04], rot: [0, 0.2, 0.9] });
      s.box(0.17, 0.05, 0.07, { color: dark, pos: [-0.27, 0.33, -0.04], rot: [0, -0.2, 1.2] });
  }
}

function faceAccessory(s: Shape, id: string | undefined, color: string | undefined): void {
  if (id === 'lunettes') {
    const c = color ?? '#c9a227';
    for (const z of [-0.072, 0.072]) {
      // Monture ronde fine (quatre côtés) et un reflet.
      for (const y of [0.262, 0.34]) s.box(0.012, 0.012, 0.076, { color: c, pos: [0.197, y, z], shade: 0 });
      for (const dz of [-0.043, 0.043]) s.box(0.012, 0.062, 0.012, { color: c, pos: [0.197, 0.301, z + dz], shade: 0 });
      s.box(0.006, 0.014, 0.014, { color: '#eaf6ff', pos: [0.199, 0.322, z - 0.022], shade: 0 });
      s.box(0.2, 0.012, 0.012, { color: c, pos: [0.095, 0.315, z * 2.13], shade: 0 });
    }
    s.box(0.012, 0.012, 0.035, { color: c, pos: [0.198, 0.318, 0], shade: 0 });
  } else if (id === 'curedent') {
    s.cyl(0.17, 0.008, 0.016, 5, { color: '#e8cf98', pos: [0.232, 0.16, -0.085], rot: [-0.85, 0, -1.2], shade: 0 });
    s.box(0.022, 0.022, 0.022, { color: '#c8321f', pos: [0.29, 0.135, -0.15], shade: 0 });
  } else if (id === 'crayon') {
    const c = color ?? '#e8b423';
    s.cyl(0.22, 0.03, 0.03, 6, { color: c, pos: [0.01, 0.345, -0.183], rot: [0, 0, 1.25], shade: 0 });
    s.cyl(0.05, 0.004, 0.03, 6, { color: '#3a2a1e', pos: [0.138, 0.385, -0.183], rot: [0, 0, -1.89], shade: 0 });
    s.box(0.035, 0.034, 0.034, { color: '#d9606a', pos: [-0.108, 0.308, -0.183], rot: [0, 0, -0.32], shade: 0 });
  }
}

export function buildHead(look: HeroLook): Shape {
  const s = new Shape();
  const hair = look.hairColor ?? HAIR;
  const coiffe = look.coiffe ?? 'bandana';
  face(s, hair);
  beard(s, look.barbe ?? 'troisjours', hair);
  haircut(s, look.coiffure ?? 'courte', hair, OPEN.has(coiffe));
  hat(s, coiffe, look.bandana);
  faceAccessory(s, look.accessoire, look.accColor);
  return s;
}
