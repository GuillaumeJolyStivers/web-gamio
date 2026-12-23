// --- 7. Champignons : « Les Chapeaux » -------------------------------------------

import { bouillon, chaine, chapeau, corps, ecu, fil, galet, galette, grain, lisse, melange, nappe, peint, rgb, TAU, uni, vague, type RGB, type Shape, type V3 } from './izakaya-bouillons-outils';

const L = 'legume' as const;

/** Chair de pied : fibres verticales plus sombres, lissées sur le visage. */
function fibres(bas: string, haut: string, y1: number, n = 11): (p: V3, a: number) => RGB {
  const base = peint({ bas, haut, y0: 0, y1, grain: 0.025 });
  return (p, a) => {
    const c = base(p);
    const devant = lisse(0.5, 1.0, Math.abs(Math.atan2(Math.sin(a), Math.cos(a))));
    const k = 1 + 0.11 * Math.sin(a * n + Math.sin(p[1] * 7) * 0.8) * (0.3 + 0.7 * devant);
    return [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
  };
}

const shiitake = bouillon({
  id: 'shiitake', name: 'Shiitake', role: 'sbire', family: 'champignons', matter: L,
  kind: 'drum', w: 0.4, h: 0.52, color: '#d8c4a0', top: '#f0e0c0',
  limb: '#8a6a48', skin: '#6a3a1c', flesh: '#f0e0c0', juice: '#c8a878', hp: 3,
  vx: 0.196, vr: 0.22, lid: '#cdb48c',
  sculpte: (s) => {
    corps(s, [[0, 0], [0.01, 0.15], [0.08, 0.215], [0.2, 0.196], [0.36, 0.188], [0.5, 0.2], [0.58, 0.16]], fibres('#b4946a', '#f0ddb8', 0.55), { seg: 18, lustre: 0.2 });
    // Chapeau velouté, entaille en étoile, marge plus claire et mouchetée.
    const brun = peint({ bas: '#4a2210', haut: '#90522a', y0: 0.54, y1: 0.9, grain: 0.07, ombre: 0 });
    const creme = rgb('#f2dfb8');
    chapeau(s, {
      c: [-0.04, 0.56, 0], r: 0.43, h: 0.3, penche: -0.07, seg: 32, pied: 0.17, lustre: 0.35,
      lames: '#f4e4c4', creux: '#b09468',
      dessus: (p, u) => {
        const x = p[0] + 0.04, z = p[2];
        const d = Math.min(Math.abs(x - z), Math.abs(x + z));
        if (d < 0.045 && Math.hypot(x, z) < 0.27) return d < 0.022 ? creme : melange(creme, rgb('#9a6030'), 0.6);
        if (u > 0.62 && vague(p, 34) > 0.45) return rgb('#d8bc8c');
        return brun(p);
      },
    });
    // Étoile nette posée sur le dôme.
    const trait = uni('#f4e2bc');
    for (const k of [-1, 1]) fil(s, [[-0.23, 0.815, -k * 0.19], [-0.04, 0.868, 0], [0.15, 0.805, k * 0.19]], 0.075, trait, { long: 8, tour: 4, aplati: 0.5, plat: [1, 0, -k], fin: 0 });
  },
});

const enoki = bouillon({
  id: 'enoki', name: 'Enoki', role: 'rapide', family: 'champignons', matter: L,
  kind: 'drum', w: 0.32, h: 0.55, color: '#f0e8c8', top: '#fffbe8',
  face: { brow: 'sournois', mouth: 'dents' },
  limb: '#a89868', skin: '#f4ecd0', flesh: '#fffbe8', juice: '#f0e4b8', hp: 2,
  vx: 0.163, vr: 0.19, lid: '#e4d8b0',
  sculpte: (s) => {
    // Botte : un tronc cannelé, chaque cannelure est une tige.
    const ivoire = peint({ bas: '#b89458', haut: '#fbf4dc', y0: 0, y1: 0.45, grain: 0.02 });
    const rel = (a: number) => 1 + 0.16 * Math.abs(Math.sin(a * 5.5)) * lisse(0.5, 1.0, Math.abs(Math.atan2(Math.sin(a), Math.cos(a))));
    corps(s, [[0, 0], [0.01, 0.1], [0.07, 0.17], [0.16, 0.14], [0.36, 0.158], [0.52, 0.162], [0.56, 0.11]], (p, a) => {
      const c = ivoire(p);
      const k = 0.84 + 0.2 * Math.abs(Math.sin(a * 5.5));
      return [c[0] * k, c[1] * k, c[2] * k];
    }, { seg: 20, lustre: 0.5, relief: rel });
    const tige = peint({ bas: '#e4d4a4', haut: '#fffbe6', y0: 0.45, y1: 0.9, ombre: 0 });
    for (let i = 0; i < 11; i++) {
      const a = i * 0.571 + 0.2;
      const x = -0.03 + Math.cos(a) * 0.09;
      const z = Math.sin(a) * 0.11;
      const h = 0.8 + (i % 4) * 0.095;
      const bout: V3 = [x * 2.3, h, z * 2.9];
      fil(s, [[x, 0.48, z], [x * 1.2, 0.48 + (h - 0.48) * 0.55, z * 1.5], bout], 0.046, tige, { long: 4, tour: 3, lustre: 0.55 });
      galet(s, bout, [0.072, 0.052, 0.072], peint({ bas: '#d09c3c', haut: '#fbe8a8', y0: h - 0.05, y1: h + 0.05, ombre: 0 }), { seg: 7, rangs: 4, lustre: 0.7 });
    }
    // Petit lien de paille.
    const lien: V3[] = [];
    for (let i = 0; i < 8; i++) lien.push([Math.cos((i / 8) * TAU) * 0.18, 0.11, Math.sin((i / 8) * TAU) * 0.18]);
    fil(s, lien, 0.035, uni('#a87c34'), { long: 10, tour: 3, ferme: true });
  },
});

/** Petit champignon entier (pied courbe et chapeau), pour les compagnons. */
function compagnon(s: Shape, x: number, z: number, h: number, r: number): void {
  fil(s, [[x * 0.5, 0.0, z * 0.45], [x * 0.9, h * 0.45, z * 0.95], [x, h, z]], r * 0.95, peint({ bas: '#b8a484', haut: '#f4ead2', y0: 0, y1: h, ombre: 0.2 }), { long: 5, tour: 5, lustre: 0.3, fin: 0.2 });
  const c = peint({ bas: '#5c4632', haut: '#b49a7c', y0: h - 0.02, y1: h + r * 0.8, ombre: 0 });
  chapeau(s, { c: [x, h - 0.02, z], r, h: r * 0.72, penche: 0.12, seg: 14, pied: r * 0.4, lames: '#efe4ca', creux: '#a89474', lustre: 0.45, dessus: (p) => (vague(p, 41) > 0.5 ? rgb('#c8b494') : c(p)) });
}

const shimeji = bouillon({
  id: 'shimeji', name: 'Shimeji', role: 'tireur', family: 'champignons', matter: L,
  kind: 'drum', w: 0.42, h: 0.68, color: '#e8dcc4', top: '#f8f0dc',
  face: { mouth: 'moue' },
  limb: '#8a7a60', skin: '#8a7460', flesh: '#f8f0dc', juice: '#d8c8a8', hp: 2,
  vx: 0.21, vr: 0.23, lid: '#dccfb2',
  sculpte: (s) => {
    corps(s, [[0, 0], [0.01, 0.15], [0.09, 0.225], [0.24, 0.215], [0.42, 0.205], [0.58, 0.19], [0.68, 0.15]], fibres('#b8a27e', '#f8eed6', 0.65, 9), { seg: 15, lustre: 0.3 });
    const gris = peint({ bas: '#54402e', haut: '#a88e72', y0: 0.66, y1: 0.95, grain: 0.05, ombre: 0 });
    chapeau(s, { c: [-0.03, 0.68, 0], r: 0.31, h: 0.24, penche: 0.14, seg: 20, pied: 0.16, lustre: 0.45, lames: '#f4ead0', creux: '#ae9a78', dessus: (p) => (vague(p, 37) > 0.42 ? rgb('#c4ae8e') : gris(p)) });
    compagnon(s, -0.09, 0.35, 0.76, 0.19);
    compagnon(s, -0.12, -0.33, 0.52, 0.17);
  },
  projectile: (s) => {
    fil(s, [[0, -0.14, 0], [0.01, 0.02, 0]], 0.08, uni('#f0e8d0'), { long: 3, tour: 7, lustre: 0.3 });
    chapeau(s, { c: [0, 0.01, 0], r: 0.13, h: 0.1, seg: 16, pied: 0.04, lames: '#efe4ca', creux: '#a89474', lustre: 0.45, dessus: () => rgb('#8a7058') });
  },
});

const eryngii = bouillon({
  id: 'eryngii', name: 'Eryngii', role: 'costaud', family: 'champignons', matter: L,
  kind: 'long', w: 0.95, h: 1.45, color: '#e8d4a8', top: '#fff0d0',
  face: { mouth: 'dents' },
  limb: '#8a7048', skin: '#a8804c', flesh: '#fff0d0', juice: '#d8c090', stain: 4, hp: 7,
  vx: 0.45, vr: 0.5, lid: '#dcc494',
  sculpte: (s) => {
    // Pied en massue : base énorme, taille, puis col.
    corps(
      s,
      [[0, 0], [0.01, 0.32], [0.08, 0.5], [0.24, 0.565], [0.46, 0.51], [0.68, 0.445], [0.9, 0.43], [1.12, 0.435], [1.3, 0.4], [1.45, 0.35], [1.54, 0.3]],
      fibres('#c0a070', '#fbeccb', 1.45, 13), { seg: 20, lustre: 0.25 },
    );
    const tan = peint({ bas: '#7a5028', haut: '#c89c62', y0: 1.5, y1: 1.9, tache: ['#a87844', 0.3, 11], grain: 0.04, ombre: 0 });
    chapeau(s, { c: [-0.04, 1.52, 0], r: 0.68, h: 0.3, penche: 0.14, seg: 28, pied: 0.31, lustre: 0.45, lames: '#f6e8c8', creux: '#b09870', dessus: (p, u) => (u > 0.75 ? melange(tan(p), rgb('#ecd4a4'), 0.55) : tan(p)) });
    chaine(s, 0.52, 0.17, (y) => (y < 0.3 ? 0.565 : y < 0.5 ? 0.52 : 0.49), (y) => (y < 0.3 ? 0.565 : y < 0.5 ? 0.52 : 0.49), 0.085, 13, 1.75);
  },
});

/** Oreille de bois : lobe plissé en coupe, ambré et translucide, marge claire. */
function oreille(s: Shape, c: V3, r: number, ep: number, seg: number): void {
  const bord = (a: number) => 1 + 0.12 * Math.sin(a * 3 + 0.9) + 0.065 * Math.sin(a * 5 + 2.2);
  // Bourrelet intérieur et ondulation de la marge (le centre reste lisse sous le visage).
  const voile = (u: number, a: number) =>
    Math.exp(-(((u - 0.76) / 0.11) ** 2)) * 0.13 * r * (1 + 0.4 * Math.sin(a * 4)) + u ** 3 * r * (0.17 * Math.sin(a * 5 + 1) - 0.06);
  const brun = rgb('#3a1806');
  const ambre = rgb('#883c12');
  const clair = rgb('#e8994a');
  galette(
    s, c, r, r, ep,
    (p, u, a) => {
      let col = melange(brun, ambre, lisse(0.25, 0.68, u));
      // Creux derrière le bourrelet, puis lumière qui traverse la marge.
      col = melange(col, brun, 0.75 * Math.exp(-(((u - 0.6) / 0.08) ** 2)));
      col = melange(col, clair, lisse(0.72, 1, u) * 0.85);
      // Veines qui rayonnent.
      col = melange(col, clair, lisse(0.82, 1, Math.sin(a * 9 + Math.sin(u * 6) * 1.4)) * lisse(0.3, 0.6, u) * 0.5);
      return melange(col, ambre, lisse(c[1] - r, c[1] + r, p[1]) * 0.18);
    },
    { seg, anneaux: [0, 0.42, 0.62, 0.77, 0.9, 1], lustre: 0.68, bord: (a) => bord(a), voile },
  );
  const marge: V3[] = [];
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const k = r * bord(a);
    marge.push([c[0] + voile(1, a), c[1] + Math.cos(a) * k, c[2] + Math.sin(a) * k]);
  }
  fil(s, marge, r * 0.13, peint({ bas: '#d88a38', haut: '#ffd088', y0: c[1] - r, y1: c[1] + r, ombre: 0 }), { long: 22, tour: 3, lustre: 0.75, ferme: true });
}

const kikurage = bouillon({
  id: 'kikurage', name: 'Kikurage', role: 'soutien', family: 'champignons', matter: L,
  kind: 'disc', w: 0.76, h: 0.76, d: 0.18, color: '#4a240c', top: '#8a4616',
  face: { brow: 'blase', mouth: 'moue', skinDark: '#f4c890' },
  limb: '#4a280e', skin: '#8a4618', flesh: '#a8603a', juice: '#a86028', hp: 4,
  vx: 0.135, lid: '#8a4a1c',
  sculpte: (s) => {
    oreille(s, [0, 0.4, 0], 0.41, 0.22, 20);
    // Un oreillon accroché derrière.
    oreille(s, [-0.14, 0.72, -0.25], 0.18, 0.09, 12);
  },
  offhand: (s) => {
    // Écu d'écorce (la bûche où il pousse), cerclé d'ambre.
    const ecorce = (p: V3) => melange(rgb('#3c2410'), rgb('#8a6234'), Math.abs(Math.sin(p[2] * 38 + Math.sin(p[1] * 17))));
    ecu(s, { w: 0.34, champ: ecorce, bord: '#ffc878', ombon: '#d8903c' });
  },
});

const marquis = bouillon({
  id: 'marquis-matsutake', name: 'Marquis Matsutake', role: 'caid', family: 'champignons', matter: L, ingredient: 'Spore du Marquis',
  kind: 'long', w: 1.3, h: 2.2, color: '#d8bc90', top: '#f4e4c0',
  face: { brow: 'sournois', mouth: 'moue' },
  limb: '#6a4a28', skin: '#a86a34', flesh: '#f4e4c0', juice: '#c8a470', scale: 1.2, radius: 1.1, hp: 14,
  vx: 0.6, vr: 0.64, lid: '#d0b080',
  sculpte: (s) => {
    // Pied trapu, écailles brunes en bas et dans le dos.
    const chair = fibres('#cbab78', '#fbeccc', 2.2, 15);
    const ecaille = rgb('#8a5a2c');
    corps(
      s,
      [[0, 0], [0.02, 0.4], [0.14, 0.6], [0.45, 0.64], [0.7, 0.62], [0.95, 0.59], [1.2, 0.57], [1.45, 0.575], [1.7, 0.56], [1.95, 0.52], [2.15, 0.47], [2.3, 0.4]],
      (p, a) => {
        const devant = p[0] > 0.35 && p[1] > 0.55 && p[1] < 1.85;
        const e = devant ? 0 : lisse(0.25, 0.55, vague([p[0] * 2.4, p[1] * 0.9, p[2] * 2.4], 6.5) - (p[1] - 0.5) * 0.3);
        return melange(chair(p, a), ecaille, e * 0.85);
      },
      { seg: 30, lustre: 0.2 },
    );
    // Grand chapeau craquelé : plaques brunes sur fond crème.
    const brun = peint({ bas: '#582c10', haut: '#a86a34', y0: 2.3, y1: 3.1, grain: 0.05, ombre: 0 });
    chapeau(s, {
      c: [-0.08, 2.36, 0], r: 1.24, h: 0.72, penche: 0.12, seg: 46, pied: 0.42, lustre: 0.45,
      lames: '#f8ead0', creux: '#b49a70',
      dessus: (p, u) => {
        const fente = Math.abs(vague([p[0], p[1] * 0.3, p[2]], 8.5));
        if (fente < 0.14 && u > 0.15) return rgb('#e8cc9c');
        return u > 0.85 ? melange(brun(p), rgb('#d8b47c'), 0.6) : brun(p);
      },
    });
    for (const [x, z, r] of [[0.42, 0.42, 0.17], [0.2, -0.62, 0.14], [-0.5, 0.28, 0.16], [0.6, -0.18, 0.11], [-0.4, -0.38, 0.13]]) {
      const rr = Math.hypot(x, z) / 1.24;
      const y = 2.36 + 0.72 * (1 - rr * rr * 0.62) + x * 0.12;
      galet(s, [x - 0.08, y - 0.015, z], [r, 0.055, r * 0.85], peint({ bas: '#c89c64', haut: '#f4dcae', y0: y - 0.05, y1: y + 0.05, ombre: 0 }), { seg: 10, rangs: 5, lustre: 0.3, bosse: (p) => 1 + 0.14 * vague(p, 23) });
    }
    // Jabot de dentelle : trois volants plissés.
    const dentelle = peint({ bas: '#cfc8b8', haut: '#fbf8f0', y0: 0.3, y1: 0.85, ombre: 0 });
    for (const [y, w, h] of [[0.74, 0.5, 0.17], [0.62, 0.42, 0.17], [0.5, 0.3, 0.16]]) {
      nappe(
        s, 13, 3,
        (i, j) => {
          const u = i / 12 - 0.5;
          const k = j / 2;
          const onde = (i % 2 ? 0.05 : -0.012) * k;
          const z = u * 2 * w * (0.45 + 0.55 * k);
          const yy = y - k * h * (1 - u * u * 1.6);
          return [Math.sqrt(Math.max(0, 0.66 ** 2 - z * z)) + 0.01 + k * 0.05 + onde, yy, z];
        },
        (p, i, j) => (i % 2 || j === 0 ? dentelle(p) : melange(dentelle(p), rgb('#a89c88'), 0.4)),
        { double: true, lustre: 0.3, dedans: (p) => [0, p[1], 0] },
      );
    }
    galet(s, [0.675, 0.72, 0], [0.045, 0.065, 0.065], peint({ bas: '#7a1420', haut: '#e04454', y0: 0.65, y1: 0.79, ombre: 0 }), { seg: 10, rangs: 7, lustre: 0.8 });
    // Moustache en croc, sous la bouche.
    const poil = peint({ bas: '#2a1408', haut: '#6a4020', y0: 0.9, y1: 1.15, ombre: 0 });
    for (const k of [-1, 1]) fil(s, [[0.645, 0.95, k * 0.02], [0.645, 0.9, k * 0.2], [0.6, 0.93, k * 0.38], [0.55, 1.08, k * 0.46], [0.56, 1.14, k * 0.39]], 0.085, poil, { long: 16, tour: 5, lustre: 0.55, fin: 0.85 });
    // Canne à pommeau d'or.
    const ebene = peint({ bas: '#24100a', haut: '#6a3420', y0: -0.6, y1: 1.4, ombre: 0 });
    fil(s, [[0.45, -0.66, -1.12], [0.3, 1.38, -1.0]], 0.11, ebene, { long: 3, tour: 7, lustre: 0.75 });
    const or = peint({ bas: '#b8821c', haut: '#ffe070', y0: 1.3, y1: 1.6, ombre: 0 });
    galet(s, [0.29, 1.5, -0.99], [0.13, 0.13, 0.13], or, { seg: 12, rangs: 9, lustre: 0.84 });
    galet(s, [0.3, 1.36, -1.0], [0.09, 0.04, 0.09], or, { seg: 10, rangs: 4, lustre: 0.84 });
    // Petits spécimens à ses pieds.
    for (const [x, z, k] of [[0.34, 0.92, 1], [-0.24, -0.82, 0.8]]) {
      fil(s, [[x, -0.24, z], [x, 0.3, z]], 0.22 * k, peint({ bas: '#b89c70', haut: '#f4e2b8', y0: -0.25, y1: 0.3, ombre: 0 }), { long: 3, tour: 9, lustre: 0.2, fin: 0.25 });
      const c = peint({ bas: '#6a3816', haut: '#c08448', y0: 0.2, y1: 0.45, grain: 0.06, ombre: 0 });
      chapeau(s, { c: [x, 0.25, z], r: 0.25 * k, h: 0.18 * k, seg: 18, pied: 0.09 * k, lames: '#f0e0c0', creux: '#b09870', lustre: 0.45, dessus: (p) => (grain(p) > 0.8 ? rgb('#e0bc88') : c(p)) });
    }
  },
});

export const CHAMPIGNONS = { sbire: shiitake, rapide: enoki, tireur: shimeji, costaud: eryngii, soutien: kikurage, caid: marquis };
