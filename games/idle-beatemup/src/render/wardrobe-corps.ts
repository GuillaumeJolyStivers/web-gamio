// Corps : tenue (torse, manches, pantalon, chaussures), tablier et accessoires.
// Ce qui descend sous la taille (tablier, pans de manteau) est découpé et fixé aux
// CUISSES : il suit les coups de pied sans être traversé.
// Les manches s'arrêtent au coude : les avant-bras et la brûlure restent visibles.

import { Shape, type V3 } from './lowpoly';
import { type HeroLook, SKIN, shadeHex } from './wardrobe';
import { type RGB, cloche, colonne, fois, lisse, melange, nappe, pastille, rgb, ruban, tube } from './hero-forme';
import { HAUT_TORSE, buste, devant, dos } from './hero-torse';
import { chaussure, main } from './hero-membres';

const BURN = '#a65848';
const RAD = Math.PI / 180;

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
  croisee: { color: '#e9e5dc', pants: '#3a3c47', shoes: '#1d1d21', sleeves: 'longues' },
  noire: { color: '#2b2a30', pants: '#44444d', shoes: '#1d1d21', sleeves: 'longues' },
  mariniere: { color: '#e9e5da', pants: '#2f3858', shoes: '#56341f', sleeves: 'longues', stripes: '#22408a' },
  tshirt: { color: '#8a8f96', pants: '#425072', shoes: '#dcd8ce', sleeves: 'courtes' },
  gala: { color: '#22212a', pants: '#22212a', shoes: '#141418', sleeves: 'longues', tails: 'arriere' },
  impermeable: { color: '#e0b01f', pants: '#354242', shoes: '#2b4535', sleeves: 'longues', boots: true, tails: 'long' },
  happi: { color: '#26417a', pants: '#272d3c', shoes: '#33261a', sleeves: 'larges' },
  parrain: { color: '#532f5c', pants: '#2e2736', shoes: '#452b1a', sleeves: 'longues', tails: 'long' },
  boucanier: { color: '#d8c8a8', pants: '#3f3a2c', shoes: '#4a2c18', sleeves: 'longues', boots: true },
  etoilee: { color: '#efebe2', pants: '#262937', shoes: '#1d1d21', sleeves: 'longues' },
};

function outfit(look: HeroLook): Outfit & { id: string; main: string; dark: string; stripe?: string } {
  const id = look.tenue && look.tenue in OUTFITS ? look.tenue : 'croisee';
  const o = OUTFITS[id];
  // Sur la marinière, la couleur choisie est celle des rayures.
  const stripe = o.stripes ? (look.tenueColor ?? o.stripes) : undefined;
  const mainColor = o.stripes ? o.color : (look.tenueColor ?? o.color);
  return { ...o, id, main: mainColor, dark: shadeHex(mainColor, 0.82), stripe };
}

const HAUTEURS = [0.13, 0.175, 0.23, 0.29, 0.37, 0.45, 0.53, 0.61, 0.69, 0.755, 0.8, 0.84, 0.875, HAUT_TORSE];

/** Couleur de l'étoffe du buste : ombres sous les bras, sous la poitrine, plis. */
function etoffe(base: RGB): (a: number, y: number) => RGB {
  return (a, y) => {
    const d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / RAD;
    let k = 1;
    k -= 0.2 * cloche(d - 92, 34) * cloche(y - 0.6, 0.13); // aisselles
    k -= 0.1 * cloche(y - 0.45, 0.045) * cloche(d - 30, 45); // sous les pectoraux
    k -= 0.22 * lisse(0.27, 0.14, y); // taille
    k -= 0.13 * Math.max(0, Math.sin(y * 95 + a * 5)) * cloche(y - 0.25, 0.055); // plis
    k -= 0.08 * cloche(d, 9) * lisse(0.5, 0.2, y);
    k -= 0.06 * cloche(d - 180, 16) * lisse(0.3, 0.6, y); // couture dorsale
    k += 0.04 * lisse(0.5, 0.75, y);
    return fois(base, k);
  };
}

/** Enveloppe du buste entre deux hauteurs. */
function enveloppe(s: Shape, ys: number[], teinte: (a: number, y: number) => RGB, e = 0, lustre = 0): void {
  const seg = 20;
  nappe(s, seg, ys.length, (i, j) => buste((i / seg) * Math.PI * 2, ys[j], e), (_p, i, j) => teinte((i / seg) * Math.PI * 2, ys[j]), {
    boucle: true, lustre, dedans: (p) => [0, p[1] - (p[1] > 0.8 ? 0.15 : 0), 0],
  });
}

/** Cordon plat autour du buste (ceinture, rayure, galon). */
function tour(s: Shape, y: number, h: number, e: number, couleur: string, lustre = 0): void {
  const pts = Array.from({ length: 10 }, (_, i) => buste((i / 10) * Math.PI * 2, y, e));
  tube(s, pts, () => [h / 2, 0.009], h < 0.03 ? 12 : 16, h < 0.03 ? 3 : 4, rgb(couleur), { ferme: true, plat: [0, 1, 0], lustre });
}

/** Bouton rond, bombé. */
function bouton(s: Shape, z: number, y: number, couleur: string, r = 0.019, lustre = 0.6): void {
  pastille(s, devant, z, y, r * 1.3, r * 1.3, 0.0105, fois(rgb(couleur), 0.55), { seg: 8 });
  pastille(s, devant, z, y, r, r, 0.0125, rgb(couleur), { seg: 8, bombe: 0.009, lustre });
}

/** Galon le long d'un chemin (z, y) sur le devant. */
function galon(s: Shape, chemin: [number, number][], large: number, couleur: RGB, e = 0.01, lustre = 0): void {
  ruban(s, devant, chemin, () => large, e, couleur, { pas: 10, lustre });
}

/** Col officier, ouvert en V devant. */
function col(s: Shape, couleur: RGB, haut = 0.965, ouvert = 26, epais = 0.015): void {
  const n = 18;
  const rang = [0.868, 0.91, haut];
  nappe(s, n + 1, rang.length, (i, j) => {
    const a = (ouvert + ((360 - 2 * ouvert) * i) / n) * RAD;
    const r = [1.16, 1, 1.05][j];
    const bout = j === 2 ? 0.03 * cloche(Math.cos(a) - 1, 0.25) : 0;
    return [-0.012 + Math.cos(a) * (0.098 + epais) * r, rang[j] - bout - (j === 2 ? 0.01 * Math.max(0, Math.cos(a)) : 0), Math.sin(a) * (0.11 + epais) * r];
  }, (p) => fois(couleur, 0.86 + (p[1] - 0.87) * 2), { double: true, dedans: (p) => [-0.012, p[1], 0] });
}

/** Croisure de la veste : le pan de dessus, son ombre et ses deux rangs de boutons. */
function croisure(s: Shape, o: ReturnType<typeof outfit>, galonColor: RGB, boutons: string, lustre: number): void {
  const bord: [number, number][] = [[-0.105, 0.19], [-0.11, 0.36], [-0.128, 0.56], [-0.135, 0.7], [-0.11, 0.79], [-0.05, 0.86]];
  galon(s, bord.map(([z, y]) => [z - 0.012, y]), 0.018, fois(rgb(o.main), 0.62), 0.005);
  galon(s, bord, 0.016, galonColor, 0.009);
  for (const y of [0.66, 0.53, 0.4, 0.27]) for (const z of [-0.073, 0.082]) bouton(s, z * (0.82 + y * 0.28), y, boutons, 0.018, lustre);
}

function jacket(s: Shape, o: ReturnType<typeof outfit>): void {
  const tissu = rgb(o.main);
  const lustre = o.id === 'impermeable' ? 0.55 : o.id === 'gala' || o.id === 'parrain' ? 0.25 : 0;
  // Bassin (pantalon) puis veste.
  enveloppe(s, [-0.1, -0.04, 0.05, 0.16], () => fois(rgb(o.pants), 0.86), -0.004);
  enveloppe(s, HAUTEURS, etoffe(tissu), 0, lustre);
  const croise = () => col(s, tissu);
  switch (o.id) {
    case 'noire':
      croise();
      croisure(s, o, rgb('#c8321f'), '#c8321f', 0.5);
      break;
    case 'mariniere':
      for (const y of [0.25, 0.37, 0.49, 0.61, 0.73]) {
        const seg = 20;
        nappe(s, seg, 2, (i, j) => buste((i / seg) * Math.PI * 2, y + (j - 0.5) * 0.058, 0.006), etoffeRayure(o.stripe!, seg, y), { boucle: true, dedans: (p) => [0, p[1], 0] });
      }
      col(s, rgb(o.stripe!), 0.915, 0, 0.004);
      break;
    case 'tshirt':
      col(s, fois(tissu, 0.72), 0.905, 0, 0.003);
      // Un petit couteau imprimé sur la poitrine.
      ruban(s, devant, [[0.07, 0.69], [0.02, 0.61], [-0.03, 0.54]], (t) => 0.012 + 0.045 * Math.sin(Math.PI * Math.min(1, t * 0.75 + 0.1)), 0.008, rgb('#f3f0e8'), { pas: 7 });
      galon(s, [[-0.036, 0.532], [-0.08, 0.465]], 0.035, rgb('#26252b'), 0.009);
      break;
    case 'gala':
      col(s, rgb('#f4f1e8'), 0.928, 20, 0.004);
      ruban(s, devant, [[0, 0.36], [0, 0.6], [0, 0.87]], (t) => 0.008 + 0.19 * t ** 0.9, 0.006, rgb('#f4f1e8'), { pas: 12, travers: 5 });
      for (const c of [-1, 1]) galon(s, [[0.008 * c, 0.35], [0.075 * c, 0.6], [0.125 * c, 0.76], [0.09 * c, 0.87]], 0.05, rgb('#4d4856'), 0.0095, 0.5);
      for (const c of [-1, 1]) tube(s, [[0.118, 0.895, 0], [0.125, 0.9, 0.04 * c], [0.114, 0.898, 0.078 * c]], (t) => [0.008 + t * 0.027, 0.008 + t * 0.008], 3, 6, rgb('#a3182a'), { plat: [0, 1, 0], lustre: 0.35 });
      colonne(s, [{ y: 0.878, x: 0.014, z: 0.016, cx: 0.124 }, { y: 0.916, x: 0.014, z: 0.016, cx: 0.124 }], 8, rgb('#7c1020'));
      for (const y of [0.68, 0.57, 0.46]) pastille(s, devant, 0, y, 0.008, 0.008, 0.012, rgb('#2a2a30'), { seg: 6, lustre: 0.92 });
      for (const y of [0.31, 0.23]) bouton(s, 0.015, y, '#d9b048', 0.017, 0.8);
      break;
    case 'impermeable':
      col(s, fois(tissu, 0.9), 0.975, 22, 0.03);
      galon(s, [[0.02, 0.18], [0.02, 0.5], [0.02, 0.86]], 0.03, fois(tissu, 0.68), 0.007, 0.4);
      for (const y of [0.7, 0.54, 0.38]) galon(s, [[-0.035, y], [0.075, y]], 0.033, rgb('#2b2b2b'), 0.012, 0.5);
      for (const c of [-1, 1]) galon(s, [[0.06 * c, 0.285], [0.15 * c, 0.3]], 0.03, fois(tissu, 0.66), 0.008, 0.4);
      break;
    case 'happi':
      for (const c of [-1, 1]) galon(s, [[0.012 * c, 0.3], [0.07 * c, 0.52], [0.125 * c, 0.72], [0.085 * c, 0.87]], 0.062, rgb('#efe9da'), 0.008 + (c > 0 ? 0.002 : 0));
      col(s, rgb('#efe9da'), 0.91, 34, 0.004);
      tour(s, 0.215, 0.11, 0.008, '#b8322a');
      // Blason dorsal : un bol.
      pastille(s, dos, 0, 0.56, 0.125, 0.125, 0.008, rgb('#efe9da'), { seg: 18 });
      ruban(s, dos, [[-0.078, 0.56], [0, 0.556], [0.078, 0.56]], () => 0.016, 0.012, rgb('#b8322a'), { pas: 6 });
      ruban(s, dos, [[-0.07, 0.538], [0, 0.515], [0.07, 0.538]], (t) => 0.014 + 0.036 * Math.sin(Math.PI * t), 0.012, rgb('#b8322a'), { pas: 8 });
      break;
    case 'parrain': {
      croise();
      croisure(s, o, rgb('#d9b048'), '#d9b048', 0.92);
      // Col de fourrure : des touffes autour du cou, basses pour laisser passer la lame.
      const poils = rgb('#d8cbb4');
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const x = -0.012 + Math.cos(a) * 0.132;
        const y = 0.862 - 0.012 * Math.cos(a);
        const z = Math.sin(a) * 0.172;
        const r = i % 2 ? 0.06 : 0.068;
        colonne(s, [{ y: y - r * 0.6, x: r * 0.85, z: r * 0.85, cx: x + Math.cos(a) * 0.012, cz: z }, { y: y + r * 0.2, x: r, z: r, cx: x, cz: z }, { y: y + r * 0.8, x: r * 0.55, z: r * 0.55, cx: x, cz: z }], 6, (p) => fois(poils, 0.82 + (p[1] - y) * 3));
      }
      for (const [z, y] of [[-0.14, 0.77], [-0.105, 0.715], [-0.055, 0.675], [0, 0.66], [0.055, 0.675], [0.105, 0.715], [0.14, 0.77]]) pastille(s, devant, z, y, 0.026, 0.026, 0.022, rgb('#f0c648'), { seg: 7, bombe: 0.016, lustre: 0.9 });
      break;
    }
    case 'boucanier': {
      // Gilet de cuir fumé, ouvert sur une chemise écrue ; lacet et boutons de laiton.
      col(s, fois(tissu, 0.9), 0.93, 34, 0.008);
      const cuir = rgb('#74421f');
      const n = 20, hs = [0.17, 0.3, 0.45, 0.6, 0.72, 0.82, 0.86];
      nappe(s, n, hs.length, (i, j) => {
        const ouvert = (16 + 20 * lisse(0.45, 0.86, hs[j])) * RAD;
        return buste(ouvert + ((Math.PI * 2 - 2 * ouvert) * i) / (n - 1), hs[j], 0.014);
      }, (p, i, j) => fois(cuir, (i < 2 || i > n - 3 ? 0.68 : 1) * (0.86 + 0.08 * (j % 2) + 0.2 * lisse(0.45, 0.75, p[1]) * lisse(-0.02, 0.1, p[0]))), { lustre: 0.4, dedans: (p) => [0, p[1], 0] });
      for (const y of [0.56, 0.44, 0.32]) {
        galon(s, [[-0.048, y], [0.048, y - 0.07]], 0.012, rgb('#2a1a0c'), 0.016);
        galon(s, [[0.048, y], [-0.048, y - 0.07]], 0.012, rgb('#2a1a0c'), 0.016);
        for (const z of [-0.058, 0.058]) bouton(s, z, y - 0.01, '#d8a840', 0.015, 0.85);
      }
      tour(s, 0.19, 0.055, 0.024, '#3a2210');
      break;
    }
    case 'etoilee':
      croise();
      croisure(s, o, rgb('#d9b048'), '#d9b048', 0.92);
      tube(s, Array.from({ length: 10 }, (_, i): V3 => {
        const a = (36 + i * 32) * RAD;
        return [-0.012 + Math.cos(a) * 0.119, 0.943 - 0.012 * Math.max(0, Math.cos(a)) - 0.025 * cloche(Math.cos(a) - 1, 0.25), Math.sin(a) * 0.132];
      }), () => [0.008, 0.008], 18, 5, rgb('#d9b048'), { lustre: 0.92 });
      for (const a of [0, 60, -60]) {
        const c = Math.sin(a * RAD) * 0.034;
        const h = Math.cos(a * RAD) * 0.034;
        galon(s, [[-0.19 - c, 0.68 - h], [-0.19 + c, 0.68 + h]], 0.014, rgb('#d9b048'), 0.014, 0.92);
      }
      break;
    default:
      croise();
      croisure(s, o, fois(tissu, 0.86), '#33333a', 0.55);
  }
}

function etoffeRayure(color: string, seg: number, y: number): (p: V3, i: number) => RGB {
  const t = etoffe(rgb(color));
  return (_p, i) => t((i / seg) * Math.PI * 2, y);
}

/** Bas du tablier de chaque modèle (y du torse) ; absent = pas de tablier. */
const LONGUEUR: Record<string, number> = { voile: -0.44, farine: -0.33, toile: -0.34, cuir: -0.32, boucher: -0.45, bavette: -0.36, maekake: -0.3 };

/** Partie du tablier portée par le torse : la taille, la ceinture et la bavette. */
function apron(s: Shape, id: string, color: string): void {
  const c = rgb(color);
  const dark = shadeHex(color, 0.65);
  const taille = () => {
    const seg = 16;
    // [y, écart, élargissement, ouverture en degrés] : le bas s'évase et le bord se
    // retire vers l'avant en une courbe qui enveloppe la hanche.
    const rang: [number, number, number, number][] = [[0.185, 0.009, 1, 132], [0.09, 0.024, 1.04, 124], [-0.005, 0.045, 1.16, 111], [-0.115, 0.064, 1.3, 90]];
    nappe(s, seg + 1, rang.length, (i, j) => {
      const u = (i / seg) * 2 - 1;
      const [y, e, large, arc] = rang[j];
      const p = buste(u * arc * RAD, y + 0.035 * u ** 4 * (j / 3), e + 0.006 * Math.sin(u * 14) * (j / 3));
      return [p[0], p[1], p[2] * large];
    }, (_p, i, j) => fois(c, 0.82 + 0.06 * j + 0.1 * Math.sin((i / seg) * 28) * (j / 3)), { double: true, dedans: (p) => [0, p[1], 0] });
  };
  const ceinture = (couleur: string, h = 0.05, y = 0.18) => tour(s, y, h, 0.018, couleur);
  const noeud = (couleur: string) => {
    const x = dos(0, 0.18, 0.03)[0];
    for (const k of [-1, 1]) {
      tube(s, [[x, 0.18, 0], [x - 0.02, 0.215, 0.055 * k], [x - 0.012, 0.17, 0.085 * k], [x, 0.172, 0.012 * k]], () => [0.017, 0.008], 7, 4, rgb(couleur), { plat: [0, 1, 0] });
      tube(s, [[x - 0.004, 0.17, 0.01 * k], [x - 0.028, 0.08, 0.036 * k], [x - 0.035, -0.04, 0.045 * k]], (t) => [0.016 + t * 0.012, 0.006], 3, 4, fois(rgb(couleur), 0.9), { plat: [0, 0, 1] });
    }
    colonne(s, [{ y: 0.155, x: 0.02, z: 0.024, cx: x - 0.004 }, { y: 0.205, x: 0.02, z: 0.024, cx: x - 0.004 }], 8, rgb(couleur));
  };
  switch (id) {
    case 'aucun':
      ceinture('#4a3424', 0.062, 0.165);
      pastille(s, devant, 0, 0.165, 0.042, 0.033, 0.03, rgb('#c9ac5e'), { seg: 4, angle: Math.PI / 4, bombe: 0.008, lustre: 0.92 });
      break;
    case 'cuir':
      taille();
      noeud(dark);
      ceinture(dark);
      tour(s, -0.045, 0.012, 0.038, '#d8b884');
      for (const z of [-0.085, 0.085]) {
        galon(s, [[z - 0.05, 0.06], [z + 0.05, 0.06]], 0.085, rgb(dark), 0.038, 0.35);
        for (const dz of [-0.04, 0.04]) pastille(s, devant, z + dz, 0.09, 0.012, 0.012, 0.046, rgb('#cfa650'), { seg: 7, bombe: 0.007, lustre: 0.92 });
      }
      break;
    case 'boucher':
      taille();
      noeud('#e8e2d2');
      ceinture('#e8e2d2');
      for (const z of [-0.12, -0.04, 0.04, 0.12]) galon(s, [[z, 0.16], [z * 1.08, -0.05]], 0.024, rgb('#e8e2d2'), 0.039);
      break;
    case 'bavette':
      taille();
      noeud(dark);
      ceinture(dark);
      ruban(s, devant, [[0, 0.17], [0, 0.45], [0, 0.7]], (t) => 0.3 - 0.08 * t, 0.018, c, { pas: 6, travers: 5 });
      galon(s, [[-0.11, 0.69], [0, 0.695], [0.11, 0.69]], 0.026, rgb(dark), 0.024);
      galon(s, [[-0.085, 0.47], [0, 0.465], [0.085, 0.47]], 0.02, rgb(dark), 0.024);
      galon(s, [[-0.085, 0.47], [-0.08, 0.36], [0, 0.345], [0.08, 0.36], [0.085, 0.47]], 0.01, rgb(dark), 0.023);
      for (const k of [-1, 1]) {
        tube(s, [devant(0.095 * k, 0.69, 0.024), devant(0.12 * k, 0.8, 0.024), [0.02, 0.905, 0.11 * k], [-0.075, 0.915, 0.07 * k], [-0.11, 0.9, 0]], () => [0.019, 0.008], 6, 4, rgb(dark), { plat: [0, 0, 1] });
        pastille(s, devant, 0.095 * k, 0.675, 0.014, 0.014, 0.026, rgb('#cfa650'), { seg: 7, bombe: 0.008, lustre: 0.92 });
      }
      break;
    case 'maekake':
      taille();
      noeud('#efe9da');
      ceinture('#efe9da', 0.082, 0.175);
      pastille(s, devant, 0, 0.045, 0.085, 0.085, 0.038, rgb('#efe9da'), { seg: 14 });
      // Marque de la maison : trois vapeurs.
      for (const z of [-0.035, 0, 0.035]) galon(s, [[z - 0.008, 0.095 - Math.abs(z) * 0.5], [z + 0.008, 0.05], [z - 0.006, 0.0 + Math.abs(z) * 0.4]], 0.016, rgb('#b8322a'), 0.042);
      break;
    case 'voile':
      // Toile à voile : grosses coutures, ceinture de cordage, oeillets.
      taille();
      noeud('#c8a870');
      ceinture('#c8a870', 0.04);
      tour(s, 0.155, 0.014, 0.03, '#8a6a40');
      for (const z of [-0.075, 0.075]) galon(s, [[z, 0.15], [z * 1.15, -0.05]], 0.009, rgb('#8a7a58'), 0.038);
      for (const z of [-0.12, 0.12]) pastille(s, devant, z, 0.125, 0.016, 0.016, 0.042, rgb('#8c949c'), { seg: 8, bombe: 0.006, lustre: 0.85 });
      break;
    case 'farine':
      // Sac de farine : lien de chanvre et marque imprimée.
      taille();
      noeud('#a8884c');
      ceinture('#a8884c', 0.028);
      for (const z of [-0.09, 0.09]) galon(s, [[z, 0.15], [z * 1.1, -0.06]], 0.022, rgb('#3a6a9a'), 0.038);
      pastille(s, devant, 0, 0.07, 0.058, 0.058, 0.036, rgb('#b84a32'), { seg: 16 });
      pastille(s, devant, 0, 0.07, 0.04, 0.04, 0.04, rgb('#efe4c8'), { seg: 16 });
      for (const k of [-1, 0, 1]) galon(s, [[0.006 * k, 0.04], [0.024 * k, 0.098]], 0.01, rgb('#a87820'), 0.046);
      break;
    default: // toile
      taille();
      noeud(color);
      ceinture(shadeHex(color, 1.2), 0.046);
  }
}

function accessory(s: Shape, id: string, color: string | undefined): void {
  switch (id) {
    case 'torchon': {
      // Jeté sur l'épaule gauche.
      const c = rgb(color ?? '#e6dab4');
      const z = 0.15;
      const pts: V3[] = [devant(z + 0.012, 0.56, 0.026), devant(z, 0.7, 0.03), devant(z, 0.8, 0.032), [-0.01, 0.89, z + 0.01], dos(z, 0.8, 0.032), dos(z, 0.66, 0.026)];
      tube(s, pts, (t) => [0.068 + 0.012 * Math.sin(t * 14), 0.011], 14, 6, (p) => {
        const raie = (p[1] > 0.595 && p[1] < 0.64) || (p[1] > 0.665 && p[1] < 0.685 && p[0] > 0);
        return fois(raie ? rgb('#b8402c') : c, 0.9 + 0.12 * Math.sin((p[2] - z) * 120) + (p[1] - 0.7) * 0.4);
      }, { plat: [0, 0, 1] });
      break;
    }
    case 'echarpe': {
      const c = rgb(color ?? '#c8321f');
      tube(s, Array.from({ length: 10 }, (_, i): V3 => {
        const a = (i / 10) * Math.PI * 2;
        return [-0.008 + Math.cos(a) * 0.122, 0.905 - 0.02 * Math.cos(a) + 0.012 * Math.sin(a * 3), Math.sin(a) * 0.132];
      }), () => [0.042, 0.034], 14, 5, (p) => fois(c, 0.9 + (p[1] - 0.9) * 3), { ferme: true, plat: [0, 1, 0] });
      tube(s, [[0.11, 0.9, 0.07], devant(0.13, 0.77, 0.048), devant(0.14, 0.6, 0.045), devant(0.15, 0.44, 0.04)], () => [0.055, 0.014], 10, 6, (p) => (p[1] > 0.47 && p[1] < 0.505 ? rgb('#f3e9d8') : fois(c, 0.75 + p[1] * 0.35)), { plat: [0, 0, 1] });
      tube(s, [[-0.11, 0.91, 0.07], dos(0.13, 0.78, 0.045), dos(0.17, 0.6, 0.04)], () => [0.05, 0.013], 7, 6, fois(c, 0.78), { plat: [0, 0, 1] });
      break;
    }
    case 'thermometre': {
      // Poche de poitrine gauche, sonde qui dépasse.
      galon(s, [[0.11, 0.57], [0.22, 0.57]], 0.12, rgb('#4a4d57'), 0.012);
      const tige = (z: number, y1: number, couleur: string) => tube(s, [devant(z, 0.6, 0.02), devant(z + 0.006, y1, 0.035)], () => [0.009, 0.009], 3, 6, rgb(couleur), { lustre: 0.92 });
      tige(0.175, 0.73, '#cfd5da');
      pastille(s, devant, 0.182, 0.75, 0.042, 0.042, 0.042, rgb(color ?? '#d8362a'), { seg: 12, bombe: 0.008, lustre: 0.6 });
      pastille(s, devant, 0.182, 0.75, 0.027, 0.027, 0.053, rgb('#f6f3ea'), { seg: 10, lustre: 0.9 });
      tige(0.135, 0.68, '#e8b423');
      break;
    }
    case 'moufle': {
      // Gant de four pendu à la hanche droite.
      const c = rgb(color ?? '#d0452f');
      tube(s, [[0.09, 0.18, -0.21], [0.13, 0.14, -0.23]], () => [0.012, 0.012], 2, 5, rgb('#3a2a1e'));
      tube(s, [[0.13, 0.145, -0.232], [0.15, 0.07, -0.25], [0.162, -0.03, -0.262], [0.17, -0.11, -0.265]], (t) => [t > 0.94 ? 0.045 : 0.062 + 0.026 * Math.sin(Math.PI * t), 0.033], 8, 9, (p) => fois(p[1] > 0.1 ? rgb('#f3e9d8') : c, 0.85 + Math.max(0, p[1]) + 0.1 * Math.sin((p[1] - p[2]) * 90)), { plat: [0.7, 0, 0.7] });
      tube(s, [[0.162, 0.05, -0.23], [0.195, 0.02, -0.2], [0.2, -0.035, -0.19]], () => [0.028, 0.024], 4, 6, fois(c, 0.92));
      break;
    }
    case 'ficelle': {
      // La ficelle du Vieux Sec : trois tours à la ceinture, un nœud, un bout qui pend.
      const c = color ?? '#d9b579';
      for (const y of [0.14, 0.175, 0.21]) tour(s, y, 0.016, 0.03, y === 0.175 ? shadeHex(c, 0.8) : c);
      const p = devant(-0.11, 0.175, 0.042);
      colonne(s, [{ y: p[1] - 0.022, x: 0.022, z: 0.022, cx: p[0], cz: p[2] }, { y: p[1] + 0.022, x: 0.022, z: 0.022, cx: p[0], cz: p[2] }], 7, rgb(c));
      for (const [dz, l] of [[0.02, 0.21], [-0.03, 0.15]]) tube(s, [p, [p[0] + 0.022, p[1] - l * 0.5, p[2] + dz * 0.6], [p[0] + 0.018, p[1] - l, p[2] + dz]], () => [0.008, 0.008], 4, 5, rgb(c));
      colonne(s, [{ y: -0.03, x: 0.012, z: 0.03, cx: p[0] + 0.022, cz: p[2] + 0.022 }, { y: 0.025, x: 0.012, z: 0.03, cx: p[0] + 0.022, cz: p[2] + 0.022 }], 8, rgb('#8c2a22'));
      break;
    }
    case 'medaille': {
      const or = color ?? '#f0c648';
      galon(s, [[0.19, 0.76], [0.155, 0.66]], 0.034, rgb('#22408a'), 0.014);
      galon(s, [[0.115, 0.76], [0.15, 0.66]], 0.034, rgb('#c8321f'), 0.015);
      pastille(s, devant, 0.152, 0.615, 0.055, 0.055, 0.019, rgb(or), { seg: 14, bombe: 0.012, lustre: 0.9 });
      pastille(s, devant, 0.152, 0.615, 0.026, 0.026, 0.033, fois(rgb(or), 0.72), { seg: 5, bombe: 0.004, lustre: 0.9 });
      break;
    }
    case 'louche': {
      // La boucle en louche : ceinture de cuir, cuilleron de laiton et manche recourbé.
      tour(s, 0.17, 0.05, 0.03, '#4a2c18');
      const or = rgb(color ?? '#d8a840');
      pastille(s, devant, -0.025, 0.165, 0.05, 0.05, 0.05, fois(or, 0.8), { seg: 14, bombe: 0.02, lustre: 0.9 });
      pastille(s, devant, -0.025, 0.165, 0.03, 0.03, 0.071, fois(or, 1.15), { seg: 12, bombe: 0.006, lustre: 0.92 });
      tube(s, [devant(0.02, 0.17, 0.062), devant(0.1, 0.19, 0.068), devant(0.13, 0.23, 0.06), devant(0.11, 0.255, 0.052)], () => [0.014, 0.01], 8, 5, or, { lustre: 0.9 });
      break;
    }
    case 'longuevue': {
      // Trois tubes de laiton coulissants, pendus à la hanche droite.
      const or = rgb(color ?? '#c89a3a');
      tour(s, 0.17, 0.035, 0.03, '#4a2c18');
      tube(s, [[0.06, 0.17, -0.205], [0.085, 0.09, -0.245]], () => [0.012, 0.012], 2, 5, rgb('#3a2414'));
      tube(s, [[0.07, 0.14, -0.26], [0.13, 0.04, -0.28]], () => [0.038, 0.038], 2, 9, or, { lustre: 0.9 });
      tube(s, [[0.13, 0.04, -0.28], [0.18, -0.045, -0.296]], () => [0.031, 0.031], 2, 9, rgb('#5a3418'), { lustre: 0.45 });
      tube(s, [[0.18, -0.045, -0.296], [0.215, -0.105, -0.307]], () => [0.025, 0.025], 2, 9, or, { lustre: 0.9 });
      tube(s, [[0.055, 0.166, -0.255], [0.074, 0.134, -0.261]], () => [0.045, 0.045], 1, 9, fois(or, 0.7), { lustre: 0.9 });
      break;
    }
    case 'grille': {
      // La grille à boucaner, en bandoulière dans le dos.
      const fer = rgb(color ?? '#3a3e44');
      const P = (z: number, y: number): V3 => [dos(Math.max(-0.14, Math.min(0.14, z)), y, 0)[0] - 0.085 - 0.02 * (1 - (z / 0.2) ** 2), y, z];
      for (let k = 0; k <= 4; k++) {
        const z = -0.19 + k * 0.095;
        tube(s, [P(z, 0.32), P(z, 0.6), P(z, 0.9)], () => [0.011, 0.011], 6, 5, fer, { lustre: 0.8 });
      }
      for (const y of [0.32, 0.61, 0.9]) tube(s, [-0.2, -0.1, 0, 0.1, 0.2].map((z) => P(z, y)), () => [0.017, 0.017], 8, 5, fer, { lustre: 0.8 });
      tube(s, [P(0, 0.9), [-0.14, 1.0, 0], P(0, 0.9)], () => [0.011, 0.011], 4, 5, fer, { lustre: 0.8 });
      for (const c of [-1, 1]) galon(s, [[0.16 * c, 0.82], [0.1 * c, 0.55], [-0.02 * c, 0.3]], 0.03, rgb('#4a2c18'), c > 0 ? 0.03 : 0.033, 0.4);
      break;
    }
    // lunettes, cure-dent, crayon : sur la tête (wardrobe-tete.ts). « aucun » : rien.
  }
}

/** Sans tablier, la veste retombe sur les hanches (en basque), sous la ceinture. */
function basque(s: Shape, color: RGB): void {
  const seg = 20;
  const rang: [number, number, number][] = [[0.17, 0.004, 1], [0.08, 0.022, 1.05], [-0.01, 0.042, 1.17], [-0.085, 0.05, 1.27]];
  nappe(s, seg, rang.length, (i, j) => {
    const [y, e, large] = rang[j];
    const p = buste((i / seg) * Math.PI * 2, y, e);
    return [p[0], p[1], p[2] * large];
  }, (_p, _i, j) => fois(color, 0.8 + 0.05 * (3 - j)), { boucle: true, double: true, dedans: (p) => [0, p[1], 0] });
}

export function buildTorso(look: HeroLook): Shape {
  const s = new Shape();
  const o = outfit(look);
  jacket(s, o);
  if (look.tablier === 'aucun') basque(s, rgb(o.main));
  apron(s, look.tablier ?? 'toile', look.apron);
  accessory(s, look.accessoire ?? 'torchon', look.accColor);
  return s;
}

/** Ombre du côté du corps (aisselle, intérieur du bras), sous l'emmanchure seulement. */
const interieur = (base: RGB, side: number) => (p: V3): RGB =>
  fois(base, 1.03 - 0.2 * lisse(0.02, -0.09, p[2] * side) * lisse(-0.04, -0.13, p[1]) - 0.1 * Math.max(0, Math.sin(p[1] * 90)) * cloche(p[1] + 0.24, 0.04));

/**
 * Bras, de l'épaule (y = 0) au coude (y = -0,29). Le sommet reste sous la pente du
 * trapèze ; la largeur est maximale au deltoïde, puis le bras s'affine. Le haut est
 * arrondi autour de l'articulation : aucun trou quand le bras se lève.
 */
export function buildUpperArm(look: HeroLook, side: 1 | -1): Shape {
  const o = outfit(look);
  const s = new Shape();
  const peau = rgb(SKIN);
  const z = (v: number) => v * side;
  const haut = (k: number) => [
    { y: 0.05, x: 0.04 * k, z: 0.036 * k },
    { y: 0.034, x: 0.074 * k, z: 0.066 * k, cz: z(0.004) },
    { y: 0.0, x: 0.094 * k, z: 0.086 * k, cz: z(0.01) },
    { y: -0.055, x: 0.102 * k, z: 0.094 * k, cz: z(0.011) },
  ];
  if (o.sleeves === 'courtes') {
    colonne(s, [
      ...haut(0.92), { y: -0.13, x: 0.092, z: 0.083, cz: z(0.006) }, { y: -0.21, x: 0.083, z: 0.074 }, { y: -0.295, x: 0.072, z: 0.068 }, { y: -0.325, x: 0.045, z: 0.045 },
    ], 12, interieur(peau, side), { lustre: 0.18 });
    colonne(s, [...haut(1.03), { y: -0.11, x: 0.101, z: 0.093, cz: z(0.008) }], 12, interieur(rgb(o.main), side));
    colonne(s, [{ y: -0.1, x: 0.104, z: 0.096, cz: z(0.008) }, { y: -0.135, x: 0.101, z: 0.092, cz: z(0.006) }], 12, fois(rgb(o.main), 0.82));
    return s;
  }
  const ample = o.sleeves === 'larges';
  const lustre = o.id === 'impermeable' ? 0.55 : 0;
  colonne(s, [
    ...haut(1),
    { y: -0.13, x: ample ? 0.098 : 0.09, z: ample ? 0.09 : 0.083, cz: z(0.006) },
    { y: -0.21, x: ample ? 0.108 : 0.082, z: ample ? 0.1 : 0.076 },
    { y: -0.29, x: ample ? 0.118 : 0.078, z: ample ? 0.108 : 0.074 },
    { y: -0.318, x: 0.052, z: 0.05 },
  ], 12, interieur(rgb(o.main), side), { lustre });
  const bague = (y: number, d: number, col: string, l = 0, cz = 0) =>
    colonne(s, [{ y: y + 0.019, x: d, z: d * 0.93, cz: z(cz) }, { y: y - 0.019, x: d * 0.975, z: d * 0.91, cz: z(cz) }], 12, rgb(col), { lustre: l });
  if (o.stripe) for (const [y, d, cz] of [[-0.07, 0.106, 0.01], [-0.15, 0.092, 0.004], [-0.23, 0.084, 0]]) bague(y, d, o.stripe, 0, cz);
  if (o.id === 'etoilee') bague(-0.22, 0.086, '#d9b048', 0.92);
  return s;
}

/** Avant-bras, du coude (y = 0) au poignet (y = -0,3). La main est à part. */
export function buildForearm(look: HeroLook, burn: boolean, side: 1 | -1): Shape {
  const o = outfit(look);
  const s = new Shape();
  const peau = rgb(SKIN);
  colonne(s, [
    { y: 0.04, x: 0.045, z: 0.043 }, { y: 0.006, x: 0.072, z: 0.069 }, { y: -0.05, x: 0.087, z: 0.081 }, { y: -0.1, x: 0.09, z: 0.082 },
    { y: -0.165, x: 0.074, z: 0.069 }, { y: -0.235, x: 0.052, z: 0.05 }, { y: -0.29, x: 0.047, z: 0.046 }, { y: -0.318, x: 0.028, z: 0.028 },
  ], 10, (p) => {
    // La brûlure de Gaspard, sur le dessus de l'avant-bras droit.
    const marque = burn ? 0.8 * cloche(p[1] + 0.15, 0.032) * lisse(0.02, 0.055, -p[2] * side - p[0] * 0.3) : 0;
    return melange(fois(peau, 0.96 + 0.06 * lisse(-0.28, -0.1, p[1])), rgb(BURN), marque);
  }, { lustre: 0.2 });
  if (o.sleeves !== 'courtes') {
    // Manche retroussée : un gros revers juste sous le coude.
    const d = o.sleeves === 'larges' ? 0.126 : 0.096;
    const col = rgb(o.main);
    colonne(s, [
      { y: 0.042, x: 0.05, z: 0.048 }, { y: 0.01, x: d - 0.012, z: d - 0.018 }, { y: -0.012, x: d, z: d - 0.006 },
      { y: -0.028, x: d - 0.01, z: d - 0.016 }, { y: -0.044, x: d + 0.003, z: d - 0.004 }, { y: -0.068, x: d - 0.006, z: d - 0.014 }, { y: -0.07, x: 0.05, z: 0.048 },
    ], 12, (p) => fois(col, p[1] < -0.02 && p[1] > -0.035 ? 0.72 : p[1] < -0.04 ? 0.95 : 0.88));
    if (o.sleeves === 'larges') colonne(s, [{ y: -0.05, x: d + 0.008, z: d }, { y: -0.075, x: d + 0.004, z: d - 0.004 }], 12, rgb('#efe9da'));
    if (o.id === 'etoilee') colonne(s, [{ y: -0.05, x: d + 0.006, z: d - 0.001 }, { y: -0.064, x: d + 0.004, z: d - 0.003 }], 12, rgb('#d9b048'), { lustre: 0.92 });
  }
  return s;
}

/** Main : maillage à part, orienté d'après ce qu'elle tient (hero.ts). */
export function buildHand(_look: HeroLook, side: 1 | -1): Shape {
  const s = new Shape();
  main(s, rgb(SKIN), side);
  return s;
}

/** Panneau d'étoffe courbe : `u` de 0 à 1 en largeur, du haut `y0` au bas `y1`. */
function panneau(s: Shape, color: RGB, y0: number, y1: number, forme: (u: number, v: number) => [number, number], lustre = 0, remonte = 0): void {
  const nu = 8;
  nappe(s, nu, 4, (i, j) => {
    const v = j / 3;
    const u = i / (nu - 1);
    const [x, z] = forme(u, v);
    return [x, y0 + (y1 - y0) * v + remonte * v ** 3 * Math.max(0, u - 0.6) ** 2 * 6, z];
  }, (_p, i, j) => fois(color, 1.02 - 0.09 * j + 0.1 * Math.sin((i / (nu - 1)) * 11) * (j / 3)), { double: true, lustre, dedans: (p) => [0, p[1], p[2] * 0.5] });
}

/** Une cuisse, avec le pan arrière qu'elle porte. */
export function buildThigh(look: HeroLook, side: 1 | -1): Shape {
  const o = outfit(look);
  const s = new Shape();
  const pants = rgb(o.pants);
  colonne(s, [
    { y: 0.06, x: 0.05, z: 0.05 }, { y: 0.025, x: 0.095, z: 0.09 }, { y: -0.04, x: 0.128, z: 0.116, cx: 0.004 },
    { y: -0.14, x: 0.129, z: 0.116, cx: 0.01 }, { y: -0.27, x: 0.114, z: 0.104, cx: 0.006 }, { y: -0.39, x: 0.097, z: 0.095 },
    { y: -0.47, x: 0.0925, z: 0.0915 }, { y: -0.5, x: 0.0915, z: 0.0905 }, { y: -0.522, x: 0.089, z: 0.088 }, { y: -0.536, x: 0.04, z: 0.04 },
  ], 12, (p) => fois(pants, (1 - 0.1 * Math.max(0, Math.sin(p[1] * 130 + p[2] * 25)) * cloche(p[1] + 0.43, 0.035)) * (0.86 + 0.07 * lisse(-0.02, -0.12, p[1]) - 0.14 * lisse(0.02, -0.08, p[2] * side) * lisse(-0.02, -0.12, p[1]) + 0.09 * cloche(p[1] + 0.22, 0.11) * lisse(0, 0.08, p[0]))));

  if (o.tails) {
    const c = fois(rgb(o.main), 0.9);
    const lustre = o.id === 'impermeable' ? 0.5 : 0.1;
    // Pan arrière : une queue-de-pie pointue pour le gala, droite sinon.
    const pointe = o.id === 'gala';
    panneau(s, c, 0.03, -0.42, (u, v) => {
      const w = pointe ? 1 - 0.68 * v : 1 + 0.08 * v;
      return [-0.15 - 0.03 * v + 0.11 * Math.max(0, u - 0.5) ** 2 * 3, side * (-0.135 + (0.135 + (u - 0.5) * 0.29 * w) - (pointe ? 0.02 * v : 0))];
    }, lustre);
  }
  return s;
}

/**
 * Moitié basse du tablier (et pan de manteau avant). Maillage à part, pendu à la
 * hanche : il suit la cuisse qui avance, mais reste droit quand elle recule.
 */
export function buildApron(look: HeroLook, side: 1 | -1): Shape {
  const o = outfit(look);
  const s = new Shape();
  const tablier = look.tablier ?? 'toile';
  const bas = LONGUEUR[tablier];
  if (bas) {
    // Du milieu du corps jusqu'au côté de la cuisse : les deux moitiés se touchent.
    const forme = (u: number, v: number): [number, number] => {
      const pli = 0.007 * Math.sin(u * 14) * v;
      // Devant : presque plat ; au-delà, l'étoffe tourne autour de la cuisse.
      if (u <= 0.6) return [0.176 + 0.018 * v + pli, side * (-0.147 + (u / 0.6) * 0.172)];
      // Le bas s'arrête plus tôt que le haut : coin arrondi.
      const a = ((u - 0.6) / 0.4) * (1.6 - 0.75 * v ** 1.5);
      return [Math.cos(a) * (0.176 + 0.018 * v) + pli, side * (0.025 + Math.sin(a) * (0.128 + 0.012 * v))];
    };
    panneau(s, rgb(look.apron), -0.045, bas, forme, 0, 0.06);
    const lisere = (y: number, color: string, gros = 0.008) => tube(
      s, [0, 0.2, 0.4, 0.6, 0.75, 0.87, 1].map((u): V3 => {
        const [x, z] = forme(u, (y + 0.05) / (bas + 0.05));
        return [x + 0.004, y, z];
      }), () => [gros, 0.005], 7, 4, rgb(color), { plat: [0, 1, 0] },
    );
    if (tablier === 'boucher') {
      for (const u of [0.165, 0.445]) {
        tube(s, [0, 0.5, 1].map((v): V3 => {
          const [x, z] = forme(u, v);
          return [x + 0.005, -0.05 + (bas + 0.05) * v, z];
        }), () => [0.013, 0.004], 6, 4, rgb('#e8e2d2'), { plat: [0, 0, 1] });
      }
    } else if (tablier === 'cuir') lisere(bas + 0.03, '#d8b884', 0.006);
    else if (tablier === 'maekake') lisere(bas + 0.035, '#efe9da', 0.012);
    else lisere(bas + 0.022, shadeHex(look.apron, 0.7), 0.011);
  }
  if (o.tails === 'long') {
    const lustre = o.id === 'impermeable' ? 0.5 : 0.1;
    panneau(s, fois(rgb(o.main), 0.9), 0.0, -0.4, (u, v) => [0.14 + 0.015 * v - 0.12 * Math.max(0, u - 0.4) ** 2 * 3, side * (0.02 + (0.14 + 0.02 * v) * u)], lustre);
  }
  return s;
}

/** Une jambe, du genou (y = 0) à la chaussure. */
export function buildShin(look: HeroLook, side: 1 | -1): Shape {
  const o = outfit(look);
  const s = new Shape();
  const pants = rgb(o.pants);
  const cuir = rgb(o.shoes);
  // Le haut répond au bas de la cuisse (même section au genou), le bas casse sur la chaussure.
  colonne(s, [
    { y: 0.05, x: 0.05, z: 0.05 }, { y: 0.028, x: 0.085, z: 0.084 }, { y: -0.012, x: 0.0885, z: 0.0875 }, { y: -0.048, x: 0.0935, z: 0.0925 },
    { y: -0.14, x: 0.103, z: 0.097, cx: -0.01 }, { y: -0.23, x: 0.096, z: 0.091, cx: -0.01 }, { y: -0.315, x: 0.082, z: 0.08, cx: -0.005 },
    { y: -0.358, x: 0.078, z: 0.078, cx: -0.003 }, { y: -0.38, x: 0.085, z: 0.085, cx: -0.004 }, { y: -0.395, x: 0.083, z: 0.083, cx: -0.004 },
    { y: -0.426, x: 0.092, z: 0.092, cx: -0.006 }, { y: -0.433, x: 0.06, z: 0.06, cx: -0.008 },
  ], 12, (p) => {
    const plis = 0.11 * Math.max(0, Math.sin(p[1] * 120 - p[2] * 30)) * (cloche(p[1] + 0.36, 0.035) + cloche(p[1] + 0.07, 0.03) * lisse(0.02, -0.06, p[0]));
    return fois(pants, (0.93 - 0.14 * lisse(0.02, -0.07, p[2] * side) * lisse(-0.02, -0.1, p[1])) * (1 - plis));
  });
  if (o.boots) {
    colonne(s, [
      { y: -0.17, x: 0.103, z: 0.1, cx: -0.014 }, { y: -0.21, x: 0.101, z: 0.097, cx: -0.014 }, { y: -0.34, x: 0.084, z: 0.084, cx: -0.006 }, { y: -0.45, x: 0.086, z: 0.086, cx: -0.01 },
    ], 12, (p) => fois(cuir, p[1] > -0.2 ? 1.45 : 1), { lustre: 0.55 });
  }
  const clair = o.id === 'tshirt';
  chaussure(s, cuir, rgb(clair ? '#8d8a84' : '#3c3a3a'), rgb(clair ? '#f4f1ea' : '#6d655c'));
  return s;
}

