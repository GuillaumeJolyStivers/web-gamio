// Tête : coiffures, barbes, coiffes et accessoires du visage. Le visage lui-même
// est sculpté dans hero-tete.ts ; tout ce qui le couvre est une coque qui suit la
// même surface. Les coiffes restent au-dessus de y = 0,385 à l'avant pour ne pas
// cacher les sourcils ni la cicatrice.

import { Shape, type V3 } from './lowpoly';
import { type HeroLook, HAIR, SKIN } from './wardrobe';
import { type RGB, fois, lisse, melange, nappe, pastille, rgb, ruban, tube, colonne } from './hero-forme';
import { MENTON, SOMMET, coque, crane, face, limite, visage } from './hero-tete';

const RAD = Math.PI / 180;

/** Coiffes qui laissent le dessus du crâne (et donc la coiffure) visible. */
const OPEN = new Set(['aucune', 'bandeau', 'serretete', 'hachimaki', 'hibiscus']);

/** Bord bas de chaque coiffe fermée, en [degrés depuis l'avant, hauteur]. */
const BORDS: Record<string, number[][]> = {
  bandana: [[0, 0.394], [40, 0.392], [68, 0.378], [95, 0.362], [130, 0.31], [180, 0.262]],
  vigie: [[0, 0.405], [45, 0.394], [90, 0.362], [135, 0.3], [180, 0.262]],
  foulard: [[0, 0.396], [50, 0.39], [95, 0.36], [135, 0.3], [180, 0.265]],
  fichu: [[0, 0.402], [45, 0.394], [95, 0.365], [180, 0.3]],
  casquette: [[0, 0.402], [60, 0.385], [110, 0.352], [180, 0.3]],
  bonnet: [[0, 0.39], [60, 0.37], [100, 0.318], [180, 0.25]],
  toque: [[0, 0.4], [60, 0.392], [100, 0.37], [180, 0.33]],
  calot: [[0, 0.418], [60, 0.408], [100, 0.39], [180, 0.35]],
  paille: [[0, 0.405], [90, 0.41], [180, 0.415]],
};

/** Naissance des cheveux. */
const LIGNE = [[0, 0.418], [28, 0.432], [50, 0.408], [66, 0.366], [76, 0.272], [86, 0.29], [93, 0.342], [113, 0.335], [132, 0.232], [180, 0.198]];

/** Petites ondulations : la matière n'est jamais tout à fait lisse. */
const froisse = (a: number, v: number, k: number) => k * Math.sin(a * 7 + v * 9) * Math.sin(a * 3 - v * 4);

/** Mèche : tube effilé de la racine à la pointe. */
function meche(s: Shape, pts: V3[], large: number, couleur: RGB, epais = large * 0.55): void {
  tube(s, pts, (t) => {
    const k = (1 - t) ** 0.6 * (0.55 + 0.45 * Math.min(1, t * 5));
    return [large * k + 0.0008, epais * k + 0.0008];
  }, 3, 4, (p) => fois(couleur, 0.85 + (p[1] - 0.2) * 0.8), { plat: [-pts[0][2], 0, pts[0][0]], lustre: 0.3 });
}

/** Point de tête en degrés, pour écrire les mèches. */
const pt = (deg: number, y: number, e = 0.012): V3 => crane(deg * RAD, y, e);

function barbe(s: Shape, id: string, poil: RGB): void {
  const teinte = (a: number, y: number): RGB => fois(poil, 0.9 + 0.22 * Math.sin(a * 29 + y * 40) * Math.sin(a * 11) + (y - 0.14) * 0.6);
  const moustache = (long: number, tombe: number) => {
    for (const c of [-1, 1]) {
      tube(
        s, [face(0, 0.217, 0.012), face(0.028 * c, 0.213, 0.018), face(0.058 * c, 0.198, 0.014), face((0.058 + long) * c, 0.2 - tombe, 0.012)],
        (t) => {
          const k = 0.0015 + Math.sin(Math.PI * (0.22 + t * 0.78)) ** 0.8;
          return [0.017 * k, 0.012 * k];
        },
        4, 5, (p) => fois(poil, 0.9 + (p[1] - 0.19) * 3), { plat: [0, 1, 0], lustre: 0.3 },
      );
    }
  };
  switch (id) {
    case 'moustache':
      moustache(0.042, -0.012);
      break;
    case 'bouc':
      moustache(0.014, 0.03);
      coque(s, () => MENTON + 0.001, (a) => limite([[0, 0.158], [20, 0.162], [38, 0.14], [45, 0.1]], a), (a, v) => 0.014 + 0.008 * (1 - v) * Math.cos(a), teinte, { arc: [-44 * RAD, 44 * RAD], seg: 7, rangs: 3 });
      for (const d of [-13, 0, 13]) meche(s, [pt(d, 0.13, 0.012), pt(d * 0.7, 0.1, 0.02), [0.172, 0.056, d * 0.0014]], 0.022, poil);
      break;
    case 'pleine': {
      const haut = (a: number) => limite([[0, 0.166], [16, 0.172], [32, 0.205], [55, 0.222], [74, 0.258], [86, 0.315], [96, 0.3]], a);
      coque(
        s, () => MENTON, haut,
        (a, v) => 0.008 + (0.03 * (1 - v) ** 0.7 + froisse(a, v, 0.004)) * Math.max(0.25, Math.cos(a)),
        teinte, { arc: [-93 * RAD, 93 * RAD], seg: 14, rangs: 4 },
      );
      for (const d of [-48, -25, 0, 25, 48]) {
        const k = 1 - Math.abs(d) / 90;
        meche(s, [pt(d, 0.145, 0.026), pt(d * 0.9, 0.1, 0.034), [crane(d * RAD * 0.8, 0.11)[0] + 0.004, 0.09 - 0.06 * k, crane(d * RAD * 0.8, 0.11)[2]]], 0.03, poil, 0.02);
      }
      moustache(0.036, 0.04);
      break;
    }
    case 'favoris':
      for (const c of [-1, 1]) {
        coque(
          s, (a) => limite([[50, 0.2], [62, 0.165], [86, 0.19]], a), (a) => limite([[50, 0.215], [66, 0.24], [78, 0.34], [88, 0.34]], a),
          (a, v) => 0.016 + froisse(a, v, 0.005), teinte, { arc: c > 0 ? [50 * RAD, 88 * RAD] : [-88 * RAD, -50 * RAD], seg: 6, rangs: 5 },
        );
        meche(s, [pt(62 * c, 0.2), pt(52 * c, 0.175, 0.02), pt(42 * c, 0.165, 0.014)], 0.024, poil);
      }
      break;
    // rasé et trois jours : peints sur la peau (hero-tete.ts).
  }
}

/** Cheveux : côtés et nuque toujours ; le dessus seulement si la coiffe le laisse voir. */
function cheveux(s: Shape, id: string, poil: RGB, coiffe: string): void {
  const ouvert = OPEN.has(coiffe);
  const bord = BORDS[coiffe] ?? BORDS.bandana;
  const ras = id === 'rasee';
  const base = ras ? melange(rgb(SKIN), poil, 0.45) : poil;
  const gris = rgb('#b4ada6');
  const teinte = (a: number, y: number): RGB => {
    const d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / RAD;
    // Poivre et sel aux tempes.
    const sel = lisse(48, 64, d) * lisse(104, 86, d) * lisse(0.43, 0.37, y);
    return fois(melange(base, gris, sel * (ras ? 0.3 : 0.45)), 0.92 + (ras ? 0.04 : 0.2) * Math.sin(a * 17 + y * 30) * Math.sin(a * 5) + (y - 0.3) * 0.55);
  };
  const volume = id === 'courte' ? 0.015 : id === 'milong' ? 0.022 : id === 'epis' ? 0.014 : id === 'catogan' || id === 'banane' ? 0.011 : 0.002;
  coque(
    s, (a) => limite(LIGNE, a), ouvert ? () => SOMMET : (a) => limite(bord, a) + 0.022,
    (a, v) => (ras ? 0.0022 : ouvert ? 0.004 + volume * Math.min(1, v * 3) + froisse(a, v, 0.006) : 0.007 + froisse(a, v, 0.002)),
    teinte, { rangs: ouvert ? 7 : 3, lustre: ras ? 0.15 : 0.3 },
  );
  if (ras) return;

  // Ce qui dépasse sous la coiffe : mèches des tempes et de la nuque.
  for (const c of [-1, 1]) {
    meche(s, [pt(64 * c, 0.385, 0.008), pt(74 * c, 0.345, 0.022), pt(72 * c, 0.29, 0.014)], 0.022, melange(poil, gris, 0.28));
    meche(s, [pt(74 * c, 0.37, 0.008), pt(82 * c, 0.33, 0.018), pt(83 * c, 0.262, 0.01)], 0.017, melange(poil, gris, 0.55));
  }
  if (id !== 'catogan' && id !== 'milong') {
    for (const [d, y] of [[142, 0.215], [161, 0.198], [180, 0.19], [199, 0.198], [218, 0.215]]) {
      meche(s, [pt(d, y + 0.055, 0.006), pt(d, y + 0.008, 0.02), pt(d + (d - 180) * 0.12, y - 0.035, 0.028)], 0.03, poil);
    }
  }

  switch (id) {
    case 'catogan': {
      tube(s, [pt(180, 0.275, 0.004), [-0.205, 0.268, 0.002], [-0.235, 0.215, 0.008], [-0.226, 0.135, 0.016], [-0.24, 0.085, 0.02]], (t) => {
        const r = 0.006 + 0.04 * Math.sin(Math.PI * (0.12 + t * 0.82));
        return [r, r * 0.75];
      }, 8, 7, (p) => fois(poil, 0.85 + (p[1] - 0.15)), { lustre: 0.3 });
      tube(s, [[-0.192, 0.288, 0], [-0.212, 0.245, 0.004]], () => [0.031, 0.031], 2, 9, rgb('#8c2a1c'));
      break;
    }
    case 'milong': {
      // Un rideau dans le dos et sur les côtés, terminé en mèches.
      coque(
        s, () => 0.18, () => 0.39,
        (a, v) => 0.012 + 0.03 * (1 - v) + froisse(a, v, 0.005), teinte, { arc: [95 * RAD, 265 * RAD], seg: 10, rangs: 4, lustre: 0.3 },
      );
      for (const d of [100, 126, 153, 180, 207, 234, 260]) {
        meche(s, [pt(d, 0.235, 0.028), pt(d, 0.17, 0.045), pt(d + (d - 180) * 0.1, 0.105, 0.052)], 0.035, poil, 0.018);
      }
      for (const c of [-1, 1]) meche(s, [pt(60 * c, 0.42, 0.02), pt(80 * c, 0.34, 0.035), pt(84 * c, 0.24, 0.035), pt(92 * c, 0.17, 0.04)], 0.03, poil, 0.016);
      if (ouvert) meche(s, [pt(-10, 0.462, 0.022), [0.2, 0.455, 0.05], [0.19, 0.4, 0.11], pt(62, 0.36, 0.022)], 0.038, poil, 0.018);
      break;
    }
    case 'epis':
      if (ouvert) {
        for (const [d, y, l, dx, dz] of [[-38, 0.446, 0.1, 0.8, -0.4], [2, 0.452, 0.12, 1, 0.1], [44, 0.446, 0.095, 0.7, 0.5], [-95, 0.455, 0.1, 0, -0.9], [95, 0.455, 0.1, 0, 0.9], [0, 0.488, 0.115, 0.35, -0.15], [180, 0.458, 0.11, -0.9, 0], [-150, 0.42, 0.09, -0.9, -0.4], [150, 0.42, 0.09, -0.9, 0.4]]) {
          const p = pt(d, y, 0.004);
          meche(s, [p, [p[0] + dx * l * 0.3, p[1] + l * 0.55, p[2] + dz * l * 0.35], [p[0] + dx * l * 0.75, p[1] + l * 0.95, p[2] + dz * l * 0.75]], 0.036, poil, 0.026);
        }
      }
      break;
    case 'banane':
      if (ouvert) {
        const clair = fois(poil, 1.35);
        tube(s, [pt(180, 0.43, 0.002), [-0.05, 0.497, 0], [0.07, 0.522, 0], [0.165, 0.515, 0], [0.19, 0.47, 0], [0.15, 0.45, 0]], (t) => {
          const k = Math.sin(Math.PI * (0.06 + t * 0.9)) ** 0.6;
          return [0.098 * k + 0.004, 0.062 * k + 0.003];
        }, 10, 10, (p) => melange(poil, clair, (p[1] - 0.46) * 13), { lustre: 0.5 });
      } else meche(s, [pt(30, 0.415, 0.004), [0.2, 0.43, 0.015], [0.205, 0.39, -0.035], [0.185, 0.385, -0.06]], 0.03, fois(poil, 1.3), 0.022);
      for (const c of [-1, 1]) meche(s, [pt(76 * c, 0.34, 0.008), pt(77 * c, 0.27, 0.012), pt(72 * c, 0.21, 0.006)], 0.022, poil);
      break;
    case 'courte':
      if (ouvert) {
        // Mèches balayées sur le côté ; sans rien sur la tête, elles descendent sur le front.
        const bas = coiffe === 'aucune' ? 0 : 0.022;
        for (const [d, y] of [[-30, 0.436], [-8, 0.444], [15, 0.444]]) {
          meche(s, [pt(d - 8, y + 0.022 + bas * 0.6, 0.012), pt(d + 8, y + 0.012 + bas, 0.032), pt(d + 30, y - 0.006 + bas, 0.018)], 0.028, poil, 0.012);
        }
      }
      break;
  }
}

/** Liseré roulé le long du bord d'une coiffe. */
function ourlet(s: Shape, bord: number[][], e: number, r: number, couleur: RGB, haut = 0, seg = 18): void {
  const pts = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return crane(a, limite(bord, a) + haut, e);
  });
  tube(s, pts, () => [r, r * 0.8], seg, 4, couleur, { ferme: true, plat: [0, 1, 0] });
}

/** Deux pans d'étoffe qui pendent du nœud. */
function pan(s: Shape, pts: V3[], large: number, couleur: RGB): void {
  tube(s, pts, (t) => [large * (0.45 + 0.75 * t) * (t > 0.92 ? 0.45 : 1), 0.006], 6, 6, (p, _i, j) => fois(couleur, 0.82 + 0.05 * (j % 3) + (p[1] - 0.3) * 0.5), { plat: [0, 0, 1] });
}

function noeud(s: Shape, p: V3, r: number, couleur: RGB): void {
  for (const c of [-1, 1]) {
    tube(s, [[p[0], p[1], p[2]], [p[0] - 0.012, p[1] + 0.012, p[2] + 0.04 * c], [p[0] - 0.002, p[1] - 0.008, p[2] + 0.062 * c]], (t) => {
      const k = Math.sin(Math.PI * (0.18 + t * 0.78));
      return [r * k, r * 0.75 * k];
    }, 4, 6, couleur, { plat: [0, 1, 0] });
  }
  colonne(s, [{ y: p[1] - r, x: r * 0.55, z: r * 0.55, cx: p[0], cz: p[2] }, { y: p[1], x: r, z: r, cx: p[0] - 0.008, cz: p[2] }, { y: p[1] + r * 0.9, x: r * 0.55, z: r * 0.55, cx: p[0], cz: p[2] }], 7, fois(couleur, 0.9));
}

function hat(s: Shape, id: string, color: string): void {
  const c = rgb(color);
  const sombre = fois(c, 0.72);
  const pois = rgb('#f3e9d8');
  const bord = BORDS[id] ?? BORDS.bandana;
  const bas = (a: number) => limite(bord, a);
  const tissu = (k = 0.18) => (a: number, y: number, v: number): RGB => fois(c, 0.9 + k * Math.sin(a * 6 + v * 7) * Math.sin(a * 2.5) + (y - 0.4) * 0.8);
  /** Motif posé sur le tissu, à l'azimut `d` (degrés) et à la hauteur `y`. */
  const motif = (d: number, y: number, e: number, couleur: RGB, r = 0.011) => {
    const surf = (z: number, yy: number, ecart: number) => crane(d * RAD + z / 0.165, yy, ecart);
    pastille(s, surf, 0, y, r, r, e, couleur, { seg: 4, bombe: 0.0015 });
  };
  switch (id) {
    case 'aucune':
      break;
    case 'foulard':
      coque(s, bas, () => SOMMET, (a, v) => 0.016 + froisse(a, v, 0.003) + 0.02 * Math.max(0, -Math.cos(a)) * Math.sin(Math.PI * v), tissu(), { rangs: 7 });
      ourlet(s, bord, 0.014, 0.014, fois(c, 1.35), 0.008);
      noeud(s, pt(152, 0.292, 0.026), 0.036, c);
      pan(s, [pt(150, 0.29, 0.03), [-0.215, 0.215, 0.11], [-0.245, 0.12, 0.125], [-0.235, 0.03, 0.15]], 0.038, c);
      pan(s, [pt(155, 0.285, 0.03), [-0.2, 0.22, 0.055], [-0.212, 0.14, 0.05], [-0.235, 0.085, 0.04]], 0.032, sombre);
      break;
    case 'bandeau':
      coque(s, (a) => limite([[0, 0.39], [90, 0.362], [180, 0.305]], a), (a) => limite([[0, 0.446], [90, 0.42], [180, 0.368]], a), (a, v) => 0.021 + 0.005 * Math.sin(v * Math.PI) + froisse(a, v, 0.002), tissu(0.12), { rangs: 3 });
      noeud(s, pt(160, 0.335, 0.033), 0.03, sombre);
      pan(s, [pt(160, 0.33, 0.035), [-0.235, 0.3, 0.075], [-0.265, 0.235, 0.1], [-0.255, 0.17, 0.13]], 0.026, c);
      pan(s, [pt(165, 0.328, 0.035), [-0.225, 0.27, 0.035], [-0.23, 0.2, 0.025]], 0.022, sombre);
      break;
    case 'fichu': {
      coque(s, bas, () => SOMMET, (a, v) => 0.018 + froisse(a, v, 0.004), tissu(), { rangs: 7 });
      ourlet(s, bord, 0.015, 0.01, sombre, 0.006);
      // Grand triangle rabattu sur la nuque.
      nappe(s, 7, 4, (i, j) => {
        const u = i / 6 - 0.5;
        const v = j / 3;
        const a = Math.PI + u * 2.1 * (1 - v);
        const y = limite(bord, a) + 0.015 - v * 0.17;
        return crane(a, Math.max(0.2, y), 0.028 + v * 0.024);
      }, fois(c, 0.88), { double: true, dedans: (p) => [0, p[1], 0] });
      // Nœud à oreilles sur le front.
      const n = pt(0, 0.466, 0.034);
      for (const d of [-1, 1]) meche(s, [n, [n[0] + 0.01, n[1] + 0.05, 0.035 * d], [n[0] - 0.005, n[1] + 0.052, 0.085 * d]], 0.024, c, 0.01);
      noeud(s, [n[0] + 0.004, n[1], 0], 0.022, sombre);
      for (const [d, y] of [[-28, 0.44], [24, 0.425], [-70, 0.42], [70, 0.43], [-118, 0.4], [118, 0.39], [-46, 0.472], [50, 0.475], [160, 0.42], [-158, 0.43]]) motif(d, y, 0.023, pois);
      break;
    }
    case 'toque': {
      coque(s, bas, (a) => limite([[0, 0.458], [90, 0.45], [180, 0.42]], a), () => 0.02, (_a, y) => fois(c, 0.86 + (y - 0.4) * 1.4), { rangs: 3 });
      ourlet(s, bord, 0.018, 0.008, fois(c, 0.8), 0.004);
      // Le bouillonné : anneaux plissés qui s'évasent.
      const rangs: [number, number, number][] = [[0.43, 0.15, 0], [0.5, 0.156, 0.3], [0.6, 0.172, 0.7], [0.67, 0.2, 1], [0.735, 0.208, 1], [0.775, 0.165, 0.7], [0.795, 0.08, 0.3], [0.798, 0.005, 0]];
      nappe(s, 36, rangs.length, (i, j) => {
        const [y, r, pli] = rangs[j];
        const a = (i / 36) * Math.PI * 2;
        const k = r * (1 + 0.075 * pli * Math.abs(Math.sin(a * 6)) - 0.04 * pli);
        return [Math.cos(a) * k - 0.008 - (y - 0.43) * 0.06, y + 0.014 * pli * Math.sin(a * 3), Math.sin(a) * k];
      }, (p, i) => fois(c, 0.86 + 0.14 * Math.abs(Math.sin((i / 36) * Math.PI * 12)) + (p[1] - 0.6) * 0.3), { boucle: true, dedans: (p) => [0, p[1] - 0.03, 0] });
      break;
    }
    case 'calot': {
      coque(s, bas, () => SOMMET, () => 0.014, (_a, y) => fois(c, 0.9 + (y - 0.42)), { rangs: 5 });
      // Le dessus plié en bateau.
      const haut: [number, number, number, number][] = [[0.438, 0.176, 0.172, 0], [0.505, 0.178, 0.118, 0], [0.552, 0.15, 0.05, 1], [0.556, 0.13, 0.004, 1]];
      nappe(s, 20, haut.length, (i, j) => {
        const [y, x, z, pli] = haut[j];
        const a = (i / 20) * Math.PI * 2;
        return [Math.cos(a) * x - 0.008, y + pli * 0.018 * Math.cos(a), Math.sin(a) * z];
      }, (p) => fois(c, 0.86 + (p[1] - 0.45) * 1.2), { boucle: true, dedans: (p) => [0, p[1] - 0.02, 0] });
      ourlet(s, bord, 0.017, 0.008, rgb('#2c4a8a'), 0.012);
      break;
    }
    case 'casquette':
      coque(s, bas, () => SOMMET, (_a, v) => 0.018 + 0.012 * Math.sin(v * Math.PI * 0.85), tissu(0.06), { rangs: 7 });
      ourlet(s, bord, 0.018, 0.01, sombre, 0.008);
      // À l'envers : visière courbe vers la nuque, languette sur le front.
      nappe(s, 9, 4, (i, j) => {
        const u = (i / 8) * 2 - 1;
        const v = j / 3;
        const p = crane(Math.PI + u * 0.75 * (1 - 0.25 * v), 0.318 + 0.02 * u * u, 0.022);
        return [p[0] - v * 0.115 * (1 - 0.35 * u * u), p[1] - v * 0.03, p[2] * (1 - 0.05 * v)];
      }, sombre, { double: true, dedans: (p) => [p[0], p[1] - 1, p[2]] });
      ruban(s, face, [[-0.072, 0.419], [0, 0.424], [0.072, 0.419]], () => 0.015, 0.024, sombre, { pas: 6 });
      colonne(s, [{ y: SOMMET + 0.012, x: 0.022, z: 0.022 }, { y: SOMMET + 0.034, x: 0.016, z: 0.016 }], 8, sombre);
      break;
    case 'bonnet': {
      coque(s, bas, () => SOMMET, (a, v) => 0.022 + 0.034 * Math.sin(v * Math.PI * 0.8) * (1 + 0.9 * Math.max(0, -Math.cos(a))) + 0.02 * v, (a, y) => fois(c, 0.9 + 0.1 * Math.sin(a * 24) + (y - 0.4) * 0.7), { seg: 24, rangs: 7 });
      coque(s, (a) => bas(a) - 0.006, (a) => bas(a) + 0.052, (_a, v) => 0.031 + 0.006 * Math.sin(v * Math.PI), (a, _y, v) => fois(sombre, 0.9 + 0.22 * Math.abs(Math.sin(a * 12)) + v * 0.05), { seg: 36, rangs: 2 });
      nappe(s, 10, 6, (i, j) => {
        const t = (j / 5) * Math.PI;
        const a = (i / 10) * Math.PI * 2;
        const r = 0.048 * Math.sin(t) * (1 + 0.14 * ((i + j) % 2));
        return [-0.03 + Math.cos(a) * r, 0.592 - Math.cos(t) * 0.046, Math.sin(a) * r];
      }, (p) => fois(pois, 0.82 + (p[1] - 0.55) * 3), { boucle: true });
      break;
    }
    case 'paille': {
      const paille = (p: V3): RGB => fois(c, 0.94 + 0.12 * Math.sin(Math.hypot(p[0], p[2]) * 260) + (p[1] - 0.45) * 0.5);
      const rang: [number, number, number][] = [[0.4, 0.3, -0.012], [0.424, 0.245, 0], [0.43, 0.165, 0], [0.5, 0.15, 0], [0.542, 0.125, 0], [0.548, 0.07, 0], [0.54, 0.004, 0]];
      nappe(s, 24, rang.length, (i, j) => {
        const [y, r, pli] = rang[j];
        const a = (i / 24) * Math.PI * 2;
        return [Math.cos(a) * r * 1.06, y + Math.cos(a) * 0.012 + pli * Math.cos(a * 2), Math.sin(a) * r];
      }, paille, { boucle: true, dedans: (p) => [0, p[1] - 0.05, 0] });
      nappe(s, 24, 2, (i, j) => {
        const a = (i / 24) * Math.PI * 2;
        const [r, y, pli] = j ? [0.165, 0.418, 0] : [0.3, 0.397, -0.012];
        return [Math.cos(a) * r * 1.06, y + Math.cos(a) * 0.012 + pli * Math.cos(a * 2), Math.sin(a) * r];
      }, fois(c, 0.62), { boucle: true, dedans: (p) => [p[0], p[1] + 0.1, p[2]] });
      // Ruban : une bande nette qui épouse la calotte.
      nappe(s, 24, 3, (i, j) => {
        const a = (i / 24) * Math.PI * 2;
        const [r, y] = [[0.1685, 0.431], [0.167, 0.457], [0.1575, 0.483]][j];
        return [Math.cos(a) * r * 1.06, y + Math.cos(a) * 0.012, Math.sin(a) * r];
      }, (p) => fois(rgb('#7a2418'), 0.85 + (p[1] - 0.43) * 5), { boucle: true, dedans: (p) => [0, p[1], 0] });
      break;
    }
    case 'serretete': {
      tube(s, [-112, -80, -42, 0, 42, 80, 112].map((d): V3 => {
        const t = d * RAD;
        return [0.005, 0.3 + Math.cos(t) * 0.228, Math.sin(t) * 0.197];
      }), () => [0.026, 0.009], 14, 6, c, { plat: [1, 0, 0] });
      // Deux petits radis-antennes sur ressorts.
      for (const d of [-1, 1]) {
        const tige: V3[] = [[0.005, 0.505, 0.08 * d], [0.02, 0.56, 0.11 * d], [-0.005, 0.595, 0.12 * d], [0.012, 0.64, 0.14 * d]];
        tube(s, tige, () => [0.006, 0.006], 7, 5, rgb('#9aa1a8'), { lustre: 0.92 });
        colonne(s, [[0.628, 0.01], [0.645, 0.034], [0.668, 0.04], [0.69, 0.024]].map(([y, r]) => ({ y, x: r, z: r, cx: 0.014, cz: 0.143 * d })), 9, (p) => (p[1] < 0.648 ? pois : rgb('#e0475a')), { lustre: 0.4 });
        for (const k of [-1, 1]) meche(s, [[0.014, 0.686, 0.143 * d], [0.014 + 0.012 * k, 0.72, 0.147 * d], [0.014 + 0.035 * k, 0.735, 0.155 * d]], 0.014, rgb('#5aa13a'), 0.005);
      }
      break;
    }
    case 'hachimaki': {
      coque(s, (a) => limite([[0, 0.392], [90, 0.362], [180, 0.318]], a), (a) => limite([[0, 0.45], [90, 0.42], [180, 0.376]], a), () => 0.022, tissu(0.08), { rangs: 2 });
      pastille(s, face, 0, 0.421, 0.021, 0.021, 0.0235, rgb('#c8321f'), { seg: 12 });
      noeud(s, pt(180, 0.347, 0.034), 0.032, c);
      pan(s, [pt(178, 0.345, 0.036), [-0.25, 0.36, 0.05], [-0.31, 0.335, 0.085], [-0.36, 0.34, 0.1]], 0.024, c);
      pan(s, [pt(182, 0.34, 0.036), [-0.235, 0.3, -0.01], [-0.275, 0.24, -0.02], [-0.3, 0.19, -0.015]], 0.022, fois(c, 0.85));
      break;
    }
    // La Cambuse : foulard de vigie à bandes, et bandeau à fleur d'hibiscus.
    case 'vigie': {
      const ecru = rgb('#f0e4c8');
      coque(s, bas, () => SOMMET, (a, v) => 0.018 + froisse(a, v, 0.004), (a, y, v) => (Math.floor(v * 7) % 2 ? ecru : tissu(0.14)(a, y, v)), { rangs: 8 });
      ourlet(s, bord, 0.016, 0.015, sombre, 0.008);
      noeud(s, pt(96, 0.34, 0.034), 0.042, c);
      pan(s, [pt(100, 0.336, 0.036), [-0.05, 0.24, 0.235], [-0.1, 0.15, 0.245], [-0.12, 0.07, 0.25]], 0.042, c);
      pan(s, [pt(108, 0.332, 0.036), [-0.11, 0.26, 0.215], [-0.18, 0.2, 0.2], [-0.21, 0.13, 0.19]], 0.034, ecru);
      break;
    }
    case 'hibiscus': {
      coque(s, (a) => limite([[0, 0.392], [90, 0.362], [180, 0.305]], a), (a) => limite([[0, 0.444], [90, 0.418], [180, 0.366]], a), (a, v) => 0.022 + froisse(a, v, 0.002), tissu(0.12), { rangs: 3 });
      noeud(s, pt(170, 0.335, 0.033), 0.028, sombre);
      // La fleur, fausse, côté salle : cinq pétales et un pistil.
      const coeur = pt(-58, 0.43, 0.05);
      for (let k = 0; k < 5; k++) {
        const u = (k / 5) * Math.PI * 2 + 0.3;
        const bout: V3 = [coeur[0] + Math.sin(u) * 0.05 + 0.012, coeur[1] + Math.cos(u) * 0.085, coeur[2] - Math.sin(u) * 0.055 - 0.022];
        tube(s, [coeur, [(coeur[0] + bout[0]) / 2 + 0.014, (coeur[1] + bout[1]) / 2, (coeur[2] + bout[2]) / 2 - 0.012], bout],
          (t) => [0.008 + Math.sin(Math.PI * Math.min(1, t * 0.82)) * 0.036, 0.008], 6, 6, (p) => fois(rgb('#e0382c'), 0.9 + (p[1] - coeur[1]) * 2), { plat: [-0.5, 0, 0.85], lustre: 0.35 });
      }
      tube(s, [coeur, [coeur[0] + 0.05, coeur[1] + 0.02, coeur[2] - 0.055]], () => [0.009, 0.009], 2, 5, rgb('#f4c838'), { lustre: 0.5 });
      colonne(s, [{ y: coeur[1] + 0.008, x: 0.014, z: 0.014, cx: coeur[0] + 0.052, cz: coeur[2] - 0.058 }, { y: coeur[1] + 0.034, x: 0.014, z: 0.014, cx: coeur[0] + 0.052, cz: coeur[2] - 0.058 }], 7, rgb('#f8e070'));
      break;
    }
    default: { // bandana
      const ampleur = (a: number, v: number) => 0.022 * Math.max(0, -Math.cos(a)) * Math.sin(Math.PI * v);
      coque(s, bas, () => SOMMET, (a, v) => 0.017 + froisse(a, v, 0.004) + ampleur(a, v), tissu(), { seg: 22, rangs: 6 });
      // Bord roulé.
      ourlet(s, bord, 0.014, 0.0125, fois(c, 0.86), 0.01);
      for (const [d, y] of [[-24, 0.438], [20, 0.447], [-62, 0.415], [58, 0.42], [-2, 0.476], [-92, 0.445], [92, 0.44], [-128, 0.39], [128, 0.385], [-55, 0.467], [46, 0.468], [-158, 0.42], [160, 0.425]]) {
        motif(d, y, 0.0212 + ampleur(d * RAD, 0.6), pois);
      }
      // Nœud sur la nuque, un peu à gauche (la lame repose à droite), et deux pans.
      noeud(s, pt(167, 0.292, 0.032), 0.036, sombre);
      pan(s, [pt(166, 0.29, 0.034), [-0.228, 0.24, 0.075], [-0.248, 0.175, 0.1], [-0.232, 0.11, 0.135]], 0.033, c);
      pan(s, [pt(172, 0.285, 0.034), [-0.222, 0.225, 0.012], [-0.228, 0.16, 0.012], [-0.25, 0.115, 0]], 0.028, sombre);
    }
  }
}

function faceAccessory(s: Shape, id: string | undefined, color: string | undefined): void {
  if (id === 'lunettes') {
    const c = rgb(color ?? '#c9a227');
    const o = { lustre: 0.92 };
    for (const d of [-1, 1]) {
      const zc = 0.066 * d;
      const x = face(zc, 0.31, 0.03)[0];
      tube(s, Array.from({ length: 10 }, (_, i): V3 => {
        const a = (i / 10) * Math.PI * 2;
        return [x - 0.006 * Math.cos(a) * d * Math.sign(zc), 0.308 + 0.034 * Math.sin(a), zc + 0.044 * Math.cos(a)];
      }), () => [0.0052, 0.0052], 12, 3, c, { ...o, ferme: true });
      tube(s, [[x - 0.008, 0.318, 0.11 * d], [0.11, 0.322, 0.172 * d], [-0.005, 0.318, 0.19 * d], [-0.04, 0.29, 0.188 * d]], () => [0.005, 0.005], 5, 3, c, o);
      pastille(s, (z, y) => [x + 0.004, y, z], zc - 0.018, 0.322, 0.005, 0.009, 0, [1, 1, 1], { seg: 5, lustre: 1, angle: 0.5 });
    }
    const x = face(0.022, 0.318, 0.03)[0];
    tube(s, [[x, 0.316, -0.022], [x + 0.012, 0.33, 0], [x, 0.316, 0.022]], () => [0.005, 0.005], 4, 4, c, o);
  } else if (id === 'curedent') {
    tube(s, [face(-0.038, 0.188, 0.004), [0.225, 0.172, -0.072], [0.262, 0.15, -0.135]], (t) => [0.0065 - t * 0.003, 0.0065 - t * 0.003], 5, 5, rgb('#e8cf98'), { lustre: 0.3 });
    tube(s, [[0.256, 0.154, -0.125], [0.268, 0.146, -0.147]], () => [0.01, 0.01], 1, 6, rgb('#c8321f'));
  } else if (id === 'crayon') {
    const c = rgb(color ?? '#e8b423');
    const pts: V3[] = [[-0.11, 0.3, -0.197], [0.0, 0.338, -0.202], [0.11, 0.376, -0.19]];
    tube(s, pts, () => [0.015, 0.015], 3, 6, c, { lustre: 0.5 });
    tube(s, [pts[2], [0.157, 0.392, -0.182]], (t) => [0.015 * (1 - t) + 0.001, 0.015 * (1 - t) + 0.001], 2, 6, (p) => rgb(p[0] > 0.14 ? '#2b221c' : '#e8cf98'));
    tube(s, [[-0.135, 0.291, -0.196], pts[0]], () => [0.017, 0.017], 2, 6, (p) => rgb(p[0] > -0.12 ? '#c9d1d7' : '#d9606a'), { lustre: 0.4 });
  }
}

export function buildHead(look: HeroLook): Shape {
  const s = new Shape();
  const poil = rgb(look.hairColor ?? HAIR);
  const coiffe = look.coiffe ?? 'bandana';
  const barbeId = look.barbe ?? 'troisjours';
  visage(s, { cheveux: poil, barbe: barbeId === 'rase' ? 0.14 : barbeId === 'troisjours' ? 0.72 : 0.35 });
  barbe(s, barbeId, poil);
  cheveux(s, look.coiffure ?? 'courte', poil, coiffe);
  hat(s, coiffe, look.bandana);
  faceAccessory(s, look.accessoire, look.accColor);
  return s;
}
