// Le Jardin, famille 2 : les bananes, « Le Régime ». Arêtes marquées, bouts noirs,
// rousseurs ; le Commandant porte sa propre pelure en manteau.

import { bandana, feuille, fiche, plat, fois, galet, grain, lisse, marbre, melange, miette, courbeContour, rgb, tige, tube, type RGB, type Shape, type V3 } from './cambuse-jardin-outils';

/** Peau de banane : dégradé, arêtes, rousseurs, bouts. */
function peau(bas: string, haut: string, y0: number, y1: number, o: { rousseurs?: number; bout?: string } = {}): (p: V3) => RGB {
  const base = marbre(bas, haut, y0, y1, 0.07, 7);
  const bout = rgb(o.bout ?? '#3a2a12');
  return (p) => {
    let c = base(p);
    if (o.rousseurs) c = melange(c, rgb('#5a3608'), lisse(0.66, 0.82, grain(p, 13, 5)) * o.rousseurs);
    const e = Math.min(p[1] - y0, y1 - p[1]) / (y1 - y0);
    return melange(c, bout, lisse(0.09, 0.02, e));
  };
}

/** Cinq arêtes arrondies, dont une de face entre les yeux et la joue. */
const aretes = (a: number) => 1 + 0.06 * (Math.abs(Math.cos(a * 2.5 + 0.4)) - 0.6);

/** Queue coupée au sommet, penchée avec le croissant. */
function queue(s: Shape, y: number, z: number, k: number, color: string, bout = '#2e200c'): void {
  tube(s, [[0, y - 0.08 * k, z], [0, y + 0.06 * k, z - 0.02 * k], [0, y + 0.17 * k, z - 0.07 * k]], (t) => [k * (0.055 - t * 0.02), k * (0.055 - t * 0.02)], 5, 7, (p) => melange(rgb(color), rgb(bout), lisse(y + 0.1 * k, y + 0.15 * k, p[1])), { lustre: 0.25 });
}

/** Bicorne : deux ailes relevées, liseré doré, cocarde. */
function bicorne(s: Shape, y: number, z: number, k: number): void {
  const contour = courbeContour([[0, 0.26], [0.2, 0.22], [0.36, 0.07], [0.56, 0.02], [0.4, -0.08], [0, -0.04], [-0.4, -0.08], [-0.56, 0.02], [-0.36, 0.07], [-0.2, 0.22]], 3);
  galet(s, { y: y + 0.06 * k, z, x: 0.02, contour: (a) => { const [u, v] = contour(a); return [u * k, v * k]; }, avant: 0.2 * k, arriere: 0.22 * k, seg: 34, lustre: 0.25 }, (p, sc) => (sc > 0.9 && Math.abs(p[0]) < 0.19 * k ? rgb('#e8b83c') : melange(rgb('#10142a'), rgb('#2e3a66'), lisse(y, y + 0.3 * k, p[1]))));
  s.cyl(0.03, 0.14 * k, 0.14 * k, 12, { color: '#d8432f', pos: [0.23 * k, y + 0.08 * k, z - 0.05 * k], rot: [0, 0, Math.PI / 2], shade: 0 });
  s.ball(0.06 * k, { color: '#f0c84c', pos: [0.245 * k, y + 0.08 * k, z - 0.05 * k], shade: 0 });
}

/** Triangle de limbe, visible devant (+X) et, assombri, derrière. */
function face3(s: Shape, pts: [V3, V3, V3], k: number): void {
  const col: number[] = [];
  for (const p of pts) {
    const t = melange(rgb('#2a6a20'), rgb('#7ac044'), lisse(0.2, 1.6, p[1]) * 0.75 + grain(p, 7) * 0.25);
    const f = fois(t, k * (1 + 0.12 * Math.sin((p[1] - Math.abs(p[2]) * 0.55) * 42)));
    col.push(f[0], f[1], f[2], 0.7);
  }
  const u = [0, 1, 2].map((d) => pts[1][d] - pts[0][d]), v = [0, 1, 2].map((d) => pts[2][d] - pts[0][d]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(n[0], n[1], n[2]);
  if (l < 1e-6) return;
  n = n.map((x) => x / l);
  const devant = n[0] > 0;
  if (!devant) n = n.map((x) => -x);
  // Babylon : le produit des arêtes d'une face visible pointe vers l'intérieur.
  s.brut(pts.flat(), devant ? [0, 2, 1] : [0, 1, 2], col, [...n, ...n, ...n]);
  s.brut(pts.flatMap((p) => [p[0] - 0.012, p[1], p[2]]), devant ? [0, 1, 2] : [0, 2, 1], col.map((x, i) => (i % 4 === 3 ? x : x * 0.7)), [...n, ...n, ...n].map((x) => -x));
}

const croissant = (mid: number, k: number) => (y: number) => k * (y - mid) ** 2;

export const BANANES = {
  sbire: fiche({
    id: 'ti-nain', name: 'Ti-nain', role: 'sbire', family: 'bananes',
    w: 0.42, lid: '#57912a',
    table: [[-0.04, 0.05, 0.05], [0.06, 0.12, 0.13], [0.22, 0.18, 0.2], [0.48, 0.19, 0.215], [0.74, 0.16, 0.17], [0.9, 0.09, 0.1], [1.0, 0.045, 0.05]],
    peint: peau('#2c6418', '#7cb034', -0.04, 1.0, { bout: '#4a3a14' }),
    vol: { cz: croissant(0.42, 0.62), relief: aretes, lustre: 0.45 },
    plus: (s, b) => {
      queue(s, 1.0, 0.21, 1, '#6a8a22');
      bandana(s, b, 0.27, 0.08, '#d8432f');
    },
    face: { y: 0.55 },
    limb: '#3c6018', skin: '#5e9a2a', flesh: '#f4eab8', juice: '#dcd890', hp: 3,
  }),

  rapide: fiche({
    id: 'figue-pomme', name: 'Figue-pomme', role: 'rapide', family: 'bananes',
    w: 0.46, lid: '#eab41c',
    table: [[0, 0.05, 0.06], [0.06, 0.17, 0.2], [0.2, 0.23, 0.28], [0.36, 0.23, 0.29], [0.5, 0.17, 0.21], [0.6, 0.05, 0.05]],
    peint: peau('#c88a08', '#ffd838', 0, 0.6, { rousseurs: 0.8 }),
    // Couchée en boulet : le croissant relève les deux bouts.
    vol: { cz: croissant(0.3, -1.4), relief: aretes, lustre: 0.5 },
    plus: (s) => {
      queue(s, 0.6, -0.13, 0.85, '#9a8a20');
      miette(s, [0, -0.01, -0.13], 0.05, '#2e200c');
      // Traînées de vitesse : deux pelures qui volettent derrière.
      for (const k of [-1, 1]) feuille(s, [[-0.18, 0.36, k * 0.15], [-0.4, 0.44, k * 0.24], [-0.56, 0.34, k * 0.3]], 0.14, '#e8a818', '#fff0a8', { frise: 0 });
    },
    face: { y: 0.33, mouth: 'dents', brow: 'sournois' },
    limb: '#8a5a0a', skin: '#f0c01e', flesh: '#fff4c8', juice: '#f4e090', hp: 2,
  }),

  tireur: plat({
    id: 'banane-pesee', name: 'Banane pesée', role: 'tireur', family: 'bananes',
    w: 0.72, h: 0.74, d: 0.16, lid: '#e8a31a',
    face: { x: 0.115, y: 0.42, mouth: 'moue', skinDark: '#4a2004' },
    dessine: (s) => {
      // Palet écrasé : bord irrégulier, craquelé et caramélisé.
      const tranche = (r: number) => (a: number): [number, number] => {
        const k = r * (1 + 0.06 * Math.sin(a * 7) + 0.04 * Math.sin(a * 13 + 1));
        return [Math.cos(a) * k, Math.sin(a) * k];
      };
      galet(s, { y: 0.37, contour: tranche(0.37), avant: 0.1, arriere: 0.08, seg: 40, lustre: 0.45, couches: [[0, -1], [0.86, -0.85], [1, -0.2], [1, 0.25], [0.9, 0.78], [0.78, 1.05], [0.66, 0.92], [0.3, 0.98], [0, 1]] }, (p, sc) => {
        if (sc > 0.93) return melange(rgb('#8a3c04'), rgb('#c87010'), grain(p, 22));
        const c = melange(rgb('#e09008'), rgb('#ffd43c'), grain(p, 8));
        return melange(c, rgb('#9a4a04'), lisse(0.6, 0.8, grain(p, 6, 3)) * 0.7);
      });
      // Cœur de la banane : trois petites graines en étoile.
      for (let i = 0; i < 9; i++) {
        const a = (i % 3) * 2.09 + 1.57, r = 0.04 + Math.floor(i / 3) * 0.035;
        miette(s, [0.11, 0.6 + Math.sin(a) * r, Math.cos(a) * r], 0.012, '#6a2c02');
      }
      for (const [z, y] of [[-0.3, 0.55], [0.27, 0.2], [0.3, 0.5], [-0.24, 0.14]]) miette(s, [0.09, y, z], 0.02, '#fff8e0', 0.5);
    },
    projectile: (s) => galet(s, { y: 0, contour: (a) => [Math.cos(a) * 0.13, Math.sin(a) * 0.13], avant: 0.035, seg: 16 }, (p, sc) => (sc > 0.9 ? rgb('#9a4a04') : melange(rgb('#e09008'), rgb('#ffd43c'), grain(p, 14)))),
    limb: '#7a4404', skin: '#e8a31a', flesh: '#ffe488', juice: '#f0b830', hp: 2,
  }),

  costaud: fiche({
    id: 'regime', name: 'Le régime entier', role: 'costaud', family: 'bananes', ingredient: 'Régime',
    w: 1.15, lid: '#7aa02c',
    table: [[0.08, 0.1, 0.14], [0.22, 0.3, 0.42], [0.5, 0.38, 0.52], [0.8, 0.37, 0.5], [1.0, 0.27, 0.38], [1.12, 0.12, 0.16]],
    peint: peau('#4a7a1c', '#a8c440', 0.08, 1.12),
    vol: { n: 2.4, lustre: 0.35, relief: (a) => 1 + 0.05 * Math.abs(Math.sin(a * 6)) * lisse(0.6, 1.1, Math.abs(a)) },
    plus: (s, b) => {
      // Mains de bananes à l'envers : les doigts partent du tronc et remontent.
      const doigt = (a: number, y: number, long: number, ton: number) => {
        const c = Math.cos(a), n = Math.sin(a);
        const x = c * b.front(y) * 0.9, z = n * b.half(y) * 0.9;
        const pts: V3[] = [[x, y, z], [x + c * 0.2, y - 0.01, z + n * 0.24], [x + c * 0.27, y + long * 0.55, z + n * 0.33], [x + c * 0.24, y + long, z + n * 0.28]];
        tube(s, pts, (t) => { const r = 0.085 * (t > 0.85 ? 1 - (t - 0.85) * 4 : 0.7 + t * 0.4); return [r, r]; }, 9, 7, (p) => {
          const col = melange(rgb('#3e6e16'), rgb('#c8d044'), lisse(y - 0.05, y + long, p[1]) * ton);
          return melange(col, rgb('#33240c'), lisse(y + long - 0.05, y + long, p[1]));
        }, { lustre: 0.45 });
      };
      for (const k of [-1, 1]) {
        doigt(k * 0.98, 0.2, 0.4, 1);
        doigt(k * 1.55, 0.2, 0.52, 0.9);
        doigt(k * 2.15, 0.22, 0.48, 0.8);
        doigt(k * 1.2, 0.62, 0.46, 1);
        doigt(k * 1.85, 0.64, 0.5, 0.85);
        doigt(k * 2.6, 0.66, 0.44, 0.75);
        doigt(k * 1.0, 0.92, 0.34, 0.95);
      }
      // Hampe coupée et cœur violet qui pend derrière la tête.
      tube(s, [[0, 1.06, 0], [-0.08, 1.34, 0.02], [-0.06, 1.46, 0.16]], (t) => [0.11 - t * 0.04, 0.11 - t * 0.04], 7, 8, marbre('#4a5a18', '#8a9a34', 1.1, 1.45, 0.15));
      tube(s, [[-0.06, 1.45, 0.16], [0.0, 1.42, 0.34], [0.02, 1.26, 0.42]], (t) => [0.11 * Math.sin(Math.PI * (0.18 + t * 0.78)), 0.11 * Math.sin(Math.PI * (0.18 + t * 0.78))], 7, 8, marbre('#4a1028', '#9a2c54', 1.26, 1.45, 0.14), { lustre: 0.5 });
      bandana(s, { front: (y) => b.front(y), half: (y) => b.half(y) }, 0.24, 0.1, '#e6d8b8', '#2a6f8f');
    },
    face: { mouth: 'dents', y: 0.68, spread: 0.12, size: 1.45 },
    limb: '#3a5a16', skin: '#8ab02e', flesh: '#f4ecb0', juice: '#dcd880', radius: 0.7, hp: 7,
  }),

  soutien: plat({
    id: 'feuille-bananier', name: 'Feuille de bananier', role: 'soutien', family: 'bananes', ingredient: 'Feuille à papillote',
    w: 0.74, h: 1.55, d: 0.12, lid: '#4a9a34',
    face: { x: 0.14, y: 0.66, size: 1.4, spread: 0.11, brow: 'blase', mouth: 'moue', skinDark: '#10280a' },
    dessine: (s) => {
      // Grande voile : deux moitiés déchirées de part et d'autre de la nervure.
      const bords: Record<number, [number, number][]> = {
        [-1]: [[0.2, 0.26], [0.42, 0.42], [0.62, 0.45], [0.66, 0.2], [0.74, 0.44], [1.0, 0.46], [1.2, 0.38], [1.24, 0.18], [1.32, 0.3], [1.5, 0.14], [1.62, 0.02]],
        [1]: [[0.2, 0.22], [0.36, 0.4], [0.55, 0.44], [0.84, 0.47], [0.9, 0.2], [0.98, 0.43], [1.2, 0.4], [1.42, 0.26], [1.52, 0.12], [1.62, 0.02]],
      };
      for (const k of [-1, 1]) {
        const rows = bords[k];
        const pos = (i: number, y: number, w: number): V3 => {
          const u = i / 3;
          return [0.05 - u * u * 0.14 - Math.max(0, y - 1.25) * 0.5, y + u * 0.09, k * u * w];
        };
        for (let j = 0; j < rows.length - 1; j++) {
          const [y0, w0] = rows[j], [y1, w1] = rows[j + 1];
          for (let i = 0; i < 3; i++) {
            const a = pos(i, y0, w0), b = pos(i + 1, y0, w0), c = pos(i + 1, y1, w1), d = pos(i, y1, w1);
            face3(s, [a, b, c], 1);
            face3(s, [a, c, d], 1);
          }
        }
      }
      // Nervure centrale et pétiole.
      tube(s, [[0.04, -0.16, 0], [0.065, 0.3, 0], [0.07, 0.9, 0], [0.04, 1.3, 0], [-0.14, 1.62, 0]], (t) => [0.055 * (1 - t * 0.75), 0.04 * (1 - t * 0.7)], 14, 6, marbre('#b8c858', '#e4ec98', 0, 1.6), { lustre: 0.4 });
    },
    limb: '#3a6a1c', skin: '#4a9a34', flesh: '#c8e890', juice: '#8ac850', leaf: '#4a9a34', radius: 0.42, hp: 4,
  }),

  caid: fiche({
    id: 'commandant-plantain', name: 'Commandant Plantain', role: 'caid', family: 'bananes', ingredient: 'Plantain du Commandant',
    w: 1.05, lid: '#d89a10',
    table: [[-0.12, 0.08, 0.09], [0.15, 0.24, 0.27], [0.55, 0.38, 0.42], [1.2, 0.47, 0.52], [1.7, 0.45, 0.49], [2.2, 0.34, 0.37], [2.55, 0.18, 0.2], [2.68, 0.09, 0.1]],
    peint: (p) => {
      let c = peau('#c07c04', '#ffcc28', -0.12, 2.68, { rousseurs: 0.5, bout: '#24180a' })(p);
      // Plantain mûr : grandes plages noires.
      c = melange(c, rgb('#2a1804'), lisse(0.62, 0.76, grain(p, 2.6, 11)) * 0.92 * (p[0] < 0.25 || p[1] < 1.1 || p[1] > 2.15 ? 1 : 0.1));
      return c;
    },
    vol: { rangs: 18, seg: 26, cz: croissant(1.3, 0.3), relief: aretes, lustre: 0.45 },
    plus: (s, b) => {
      // Manteau de pelure : quatre pans ouverts, intérieur crème.
      for (const [a0, long, ouvert] of [[1.25, 1.55, 0.62], [2.3, 1.7, 0.5], [-1.25, 1.55, 0.62], [-2.3, 1.7, 0.5]]) {
        const c = Math.cos(a0), n = Math.sin(a0);
        const haut = 1.42;
        const pt = (t: number): V3 => {
          const y = haut - long * t;
          const r = 1.02 + ouvert * t * t;
          return [c * b.front(Math.max(0.25, y)) * r, y + t * t * t * 0.25, n * b.half(Math.max(0.25, y)) * r + 0.3 * (y - 1.3) ** 2];
        };
        const pts = [pt(0), pt(0.33), pt(0.66), pt(1)];
        tube(s, pts, (t) => [0.3 * (1 - t * t * 0.7), 0.035], 10, 8, (p, i) => {
          const dedans = i >= 4;
          return dedans ? fois(rgb('#f6dc8a'), 0.8 + grain(p, 10) * 0.25) : melange(peau('#a86c04', '#f0b818', -0.1, 1.6)(p), rgb('#2a1804'), lisse(0.6, 0.76, grain(p, 3.4, 4)));
        }, { plat: [-n, 0, c], lustre: 0.3 });
      }
      queue(s, 2.68, 0.57, 1.8, '#8a6a10');
      // Ceinture de commandement et boucle.
      tube(s, Array.from({ length: 12 }, (_, i): V3 => { const a = (i / 12) * Math.PI * 2; return [Math.cos(a) * (b.front(0.62) + 0.02), 0.62, Math.sin(a) * (b.half(0.62) + 0.02) + 0.14]; }), () => [0.09, 0.022], 24, 5, rgb('#8a2014'), { ferme: true, plat: [0, 1, 0] });
      s.rbox(0.05, 0.2, 0.24, 0.02, { color: '#b8861c', top: '#f8dc70', pos: [b.front(0.62) + 0.04, 0.62, 0.0] });
      // Épaulettes à franges et galons.
      for (const k of [-1, 1]) {
        const z = k * (b.half(1.3) + 0.02) + 0.0;
        s.ball(0.3, { color: '#c89820', top: '#f8dc70', pos: [0, 1.42, z], scale: [1, 0.45, 1] });
        for (let i = -2; i <= 2; i++) tube(s, [[i * 0.055, 1.42, z + k * 0.11], [i * 0.06, 1.24, z + k * 0.15]], () => [0.02, 0.02], 2, 4, rgb('#f0c440'), { lustre: 0.7 });
      }
      bicorne(s, 2.38, 0.33, 1.35);
    },
    offhand: (s) => {
      // Sabre d'abordage.
      tige(s, [[0.14, -0.2, 0], [0.14, 0.06, 0]], 0.05, 0.045, '#4a2a14');
      s.rbox(0.09, 0.05, 0.32, 0.02, { color: '#b8861c', top: '#f8dc70', pos: [0.14, 0.09, 0] });
      tube(s, [[0.14, 0.1, 0], [0.15, 0.55, 0.02], [0.22, 0.95, -0.05], [0.36, 1.18, -0.14]], (t) => [0.11 * (t > 0.85 ? (1 - t) * 6.6 : 1), 0.022], 12, 6, marbre('#9aa4b4', '#e8eef4', 0.1, 1.2), { plat: [0, 0.2, 1], lustre: 0.85 });
    },
    face: { mouth: 'rictus', y: 1.72, spread: 0.15, size: 1.9, skinDark: '#2a1402' },
    extra: (s, b) => {
      // Grande moustache.
      for (const k of [-1, 1]) tube(s, [[b.surf(1.5, 0) + 0.05, 1.5, k * 0.01], [b.surf(1.47, k * 0.2) + 0.07, 1.45, k * 0.2], [b.surf(1.55, k * 0.34) + 0.04, 1.58, k * 0.4]], (t) => [0.06 * (1 - t * 0.85), 0.04], 8, 6, rgb('#2a1804'), { plat: [0, 1, 0] });
    },
    limb: '#8a5a08', shoe: '#24140a', skin: '#e8a814', flesh: '#ffe8a0', juice: '#f0c850', radius: 0.8, hp: 14,
  }),
};
