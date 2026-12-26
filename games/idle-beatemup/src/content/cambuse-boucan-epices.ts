// Le Boucan, épices : « Les Brûlants ». Des épices et des aromates hargneux.

import { shot } from './kit';
import { feuille, globe } from './forme-corps';
import { fois, grain, lisse, marbre, melange, profil, rgb, sculpte, tige, tube, type V3 } from './izakaya-braise-outils';
import { anneau, boucle, corps, sangle, silhouette, type Rang3 } from './cambuse-boucan-outils';

const CIVE: Rang3[] = [[0.02, 0.06, 0.08], [0.1, 0.15, 0.2], [0.24, 0.17, 0.22], [0.4, 0.14, 0.18], [0.56, 0.1, 0.14], [0.66, 0.06, 0.1]];
const PIMENT: Rang3[] = [[-0.02, 0.03, 0.03], [0.07, 0.17, 0.19], [0.18, 0.29, 0.34], [0.3, 0.31, 0.36], [0.39, 0.22, 0.25], [0.46, 0.12, 0.13], [0.5, 0.04, 0.04]];
const BOIS: Rang3[] = [[0.04, 0.05, 0.05], [0.1, 0.19, 0.19], [0.22, 0.26, 0.26], [0.35, 0.27, 0.27], [0.48, 0.22, 0.22], [0.57, 0.12, 0.12], [0.6, 0.02, 0.02]];
const POT: Rang3[] = [[0, 0.22, 0.22], [0.05, 0.27, 0.27], [0.17, 0.35, 0.35], [0.31, 0.37, 0.37], [0.44, 0.32, 0.32], [0.52, 0.22, 0.22], [0.57, 0.19, 0.19], [0.62, 0.23, 0.23]];
const BONDA: Rang3[] = [[-0.02, 0.03, 0.03], [0.16, 0.34, 0.4], [0.45, 0.66, 0.84], [0.85, 0.95, 1.22], [1.25, 1.02, 1.34], [1.6, 0.92, 1.2], [1.82, 0.62, 0.86], [1.88, 0.2, 0.28]];

export const EPICES = {
  sbire: sculpte({
    id: 'cive', name: 'Cive', role: 'sbire', family: 'epices', matter: 'legume',
    kind: 'ball', w: 0.44, h: 0.64, acc: [], lid: '#dfeec0', shape: silhouette(CIVE), eyesAt: 0.42,
    face: { size: 0.85, spread: 0.064 },
    sculpte: (s) => {
      // Botte : bulbe blanc qui verdit, deux brins serrés contre lui, radicelles en moustache.
      const peau = marbre('#f2efe0', '#8ab840', 0.28, 0.66, 0.08, 14);
      corps(s, CIVE, peau, { lustre: 0.45, relief: (a) => 1 + Math.cos(a * 6) * 0.015 });
      for (const k of [-1, 1]) {
        profil(s, [{ y: 0.04, x: 0.05, z: 0.05 }, { y: 0.14, x: 0.1, z: 0.1 }, { y: 0.32, x: 0.07, z: 0.07 }, { y: 0.6, x: 0.045, z: 0.045 }].map((r) => ({ ...r, cz: k * (0.2 + r.y * 0.06), cx: -0.08 })), peau, { seg: 10, lustre: 0.45 });
      }
      // Tignasse : feuilles creuses hirsutes, très au-dessus de la tête.
      const vert = marbre('#3f8a24', '#9ad04a', 0.55, 1.2, 0.14);
      const meches: [number, number, number, number][] = [[0, 0.02, -0.34, 1.02], [-0.04, -0.06, -0.12, 1.24], [0.02, 0.05, 0.12, 1.3], [-0.05, 0.08, 0.36, 1.08], [-0.1, -0.02, 0.02, 1.16], [-0.06, -0.14, -0.4, 0.78], [-0.07, 0.16, 0.42, 0.74], [0.04, 0.0, 0.22, 0.96]];
      for (const [x, z0, z, h] of meches) tube(s, [[-0.02, 0.58, z0], [x, 0.58 + (h - 0.58) * 0.65, z0 + (z - z0) * 0.45], [x - 0.04, h, z]], (t) => [0.04 * (1 - t * 0.85), 0.033 * (1 - t * 0.85)], 7, 6, vert, { lustre: 0.3 });
      for (let i = 0; i < 7; i++) {
        const a = -1.5 + i * 0.5;
        tige(s, [Math.cos(a) * 0.08, 0.05, Math.sin(a) * 0.12], [Math.cos(a) * 0.17, -0.06, Math.sin(a) * 0.24], 0.012, 0.004, rgb('#d8caa0'), 0.05, 4);
      }
      // Lien de liane et foulard rouge.
      sangle(s, 0.13, 0.168, 0.215, 0.055, '#a86a28', 0.1);
      sangle(s, 0.54, 0.118, 0.158, 0.05, '#c8321e', 0.1);
      for (const k of [0, 1]) tube(s, [[0, 0.54, -0.16], [-0.04, 0.47 - k * 0.03, -0.23 - k * 0.02], [-0.05, 0.4 - k * 0.08, -0.22 - k * 0.07]], (t) => [0.02 + t * 0.02, 0.008], 5, 5, rgb('#c8321e'));
    },
    limb: '#4a6a1c', skin: '#cfe29a', flesh: '#eef4d0', juice: '#a8d060', leaf: '#5a9a2c', hp: 3,
  }),

  rapide: sculpte({
    id: 'piment-vege', name: 'Piment végétarien', role: 'rapide', family: 'epices', matter: 'legume',
    kind: 'ball', w: 0.72, h: 0.52, acc: [], lid: '#e8d060', shape: silhouette(PIMENT), eyesAt: 0.56,
    face: { brow: 'sournois', mouth: 'dents', size: 0.92 },
    sculpte: (s) => {
      // Lanterne claire à quatre lobes, jaune paille veiné de vert.
      corps(s, PIMENT, (p) => {
        const c = melange(rgb('#c89c28'), rgb('#f4e884'), lisse(0.02, 0.36, p[1]));
        return fois(melange(c, rgb('#8ab848'), lisse(0.36, 0.5, p[1]) * 0.75), 1 + (grain(p, 10) - 0.5) * 0.14);
      }, { seg: 24, lustre: 0.75, relief: (a, y) => 1 - 0.12 * Math.abs(Math.sin(a * 2)) ** 0.6 * lisse(0.42, 0.2, Math.abs(y - 0.24)) - 0.05 * (1 - Math.abs(Math.cos(a * 3))) });
      // Pédoncule recourbé comme une mèche de cheveux, collerette.
      tube(s, [[0, 0.48, 0], [-0.02, 0.6, 0.02], [0.04, 0.69, 0.09], [0.1, 0.66, 0.17]], (t) => [0.045 * (1 - t * 0.6), 0.045 * (1 - t * 0.6)], 8, 6, marbre('#3a6a1c', '#82b038', 0.48, 0.68), { lustre: 0.25 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.4;
        tige(s, [0, 0.5, 0], [Math.cos(a) * 0.15, 0.44, Math.sin(a) * 0.15], 0.035, 0.008, rgb('#4a7a22'), 0.2, 4);
      }
    },
    limb: '#8a7a20', skin: '#e8d868', flesh: '#f8f0b8', juice: '#e0d060', hp: 2,
  }),

  tireur: sculpte({
    id: 'bois-dinde', name: 'Graine de bois d’Inde', role: 'tireur', family: 'epices', matter: 'legume',
    kind: 'ball', w: 0.54, h: 0.58, acc: [], lid: '#7a4a26', shape: silhouette(BOIS), eyesAt: 0.52,
    face: { mouth: 'moue', size: 0.85, skinDark: '#1c0c04' },
    sculpte: (s) => {
      // Baie brune grenue, couronnée de son calice.
      corps(s, BOIS, (p) => fois(melange(rgb('#3e2010'), rgb('#9a6434'), lisse(0.05, 0.55, p[1])), 0.8 + grain(p, 26) * 0.42), { seg: 22, lustre: 0.45 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.6;
        tube(s, [[0, 0.57, 0], [Math.cos(a) * 0.07, 0.65, Math.sin(a) * 0.07], [Math.cos(a) * 0.14, 0.65, Math.sin(a) * 0.14]], (t) => [0.032 * (1 - t * 0.7), 0.016], 4, 5, rgb('#5a3418'), { lustre: 0.2 });
      }
      // Feuille-catapulte bandée derrière : grande, vernie, avec ses graines en réserve.
      feuille(s, [[-0.16, 0.04, 0.02], [-0.34, 0.34, 0.14], [-0.38, 0.72, 0.3], [-0.24, 1.0, 0.44], [-0.02, 1.08, 0.52]], 0.5, '#2c6a26', '#7ab848', { plat: [0.15, -0.35, 0.92], lustre: 0.5, frise: 0.02 });
      tige(s, [-0.14, 0.02, 0.02], [-0.3, 0.3, 0.12], 0.035, 0.025, rgb('#7a5a24'));
      for (const [y, z] of [[1.08, 0.5], [1.0, 0.56], [1.05, 0.62]]) globe(s, [0.0, y, z], [0.12, 0.12, 0.12], { color: '#4a2a14', top: '#a87040', lustre: 0.5, segments: 7, rangs: 4 });
      // Lanière tendue.
      tube(s, [[-0.04, 1.06, 0.5], [0.06, 0.7, 0.4], [0.06, 0.28, 0.27]], () => [0.012, 0.012], 8, 4, rgb('#d8b878'));
    },
    projectile: shot.pellet('#6a3a1c', 0.17),
    limb: '#5a3a18', skin: '#6a4020', flesh: '#c89860', juice: '#8a5a28', leaf: '#4a8a30', hp: 2,
  }),

  costaud: sculpte({
    id: 'gingembre', name: 'Gingembre', role: 'costaud', family: 'epices', matter: 'legume',
    kind: 'stick', w: 0.66, h: 0.98, d: 1.02, acc: [], lid: '#c89858',
    face: { mouth: 'dents', x: 0.335, y: 0.56, size: 1.25, spread: 0.1, skinDark: '#4a2408' },
    sculpte: (s) => {
      // Main noueuse : une paume trapue et cinq doigts inégaux, écailles en anneaux.
      const peau = (p: V3) => {
        const c = melange(rgb('#a87434'), rgb('#e8c488'), lisse(0.1, 1.2, p[1]));
        const ride = Math.abs(Math.sin((p[1] * 1.1 + p[2] * 0.6) * 17 + grain(p, 4) * 3)) > 0.94 ? 0.68 : 1;
        return fois(c, ride * (0.9 + grain(p, 13) * 0.2));
      };
      profil(s, [{ y: 0, x: 0.2, z: 0.3 }, { y: 0.14, x: 0.31, z: 0.47 }, { y: 0.4, x: 0.33, z: 0.5 }, { y: 0.66, x: 0.33, z: 0.48 }, { y: 0.86, x: 0.26, z: 0.38 }, { y: 0.98, x: 0.14, z: 0.2 }], peau, { seg: 24, lustre: 0.2, n: 2.4, relief: (a, y) => 1 + (grain([a * 2, y * 4, 0], 1) - 0.5) * 0.14 * lisse(0.5, 1.2, Math.abs(a)) });
      const doigt = (pts: V3[], r: number) => {
        tube(s, pts, (t) => { const k = r * (1 - 0.18 * t) * (1 + 0.16 * Math.sin(t * 9)); return [k, k * 0.9]; }, 9, 9, peau, { lustre: 0.2 });
        const b = pts[pts.length - 1];
        globe(s, b, [r * 1.75, r * 1.75, r * 1.75], { color: '#d8b06c', top: '#f4dca8', lustre: 0.3, segments: 9, rangs: 5 });
      };
      doigt([[-0.03, 0.75, -0.28], [-0.05, 1.05, -0.5], [-0.04, 1.34, -0.55]], 0.17);
      doigt([[-0.08, 0.86, 0.02], [-0.1, 1.12, 0.06], [-0.08, 1.28, 0.0]], 0.155);
      doigt([[-0.05, 0.72, 0.3], [-0.06, 1.0, 0.54], [-0.04, 1.14, 0.74]], 0.15);
      doigt([[-0.06, 0.3, 0.42], [-0.08, 0.36, 0.7], [-0.06, 0.56, 0.84]], 0.13);
      doigt([[-0.06, 0.22, -0.4], [-0.08, 0.14, -0.66], [-0.05, 0.3, -0.82]], 0.12);
      // Ceinturon de cuir et boucle.
      sangle(s, 0.18, 0.325, 0.49, 0.13, '#4a2410', 0.35);
      boucle(s, 0.335, 0.18, 0.11);
    },
    limb: '#8a5a24', skin: '#c89858', flesh: '#f4e0a0', juice: '#e8c860', hp: 7,
  }),

  soutien: sculpte({
    id: 'colombo-poudre', name: 'Pot de poudre à colombo', role: 'soutien', family: 'epices', matter: 'legume', ingredient: 'Poudre à colombo',
    kind: 'drum', w: 0.74, h: 0.62, acc: [], lid: '#b8603a', shape: silhouette(POT), eyesAt: 0.56,
    face: { brow: 'blase', mouth: 'moue', size: 0.95 },
    sculpte: (s) => {
      // Pot de terre bombé, frise de poudre, bouchon de liège et nuage jaune.
      corps(s, POT, (p) => {
        const c = fois(melange(rgb('#7a3418'), rgb('#cc7446'), lisse(0, 0.5, p[1])), 0.9 + grain(p, 11) * 0.22);
        const frise = p[1] > 0.13 && p[1] < 0.19 && Math.sin(Math.atan2(p[2], p[0]) * 14) > 0;
        return frise ? rgb('#eaa021') : c;
      }, { seg: 20, lustre: 0.55 });
      sangle(s, 0.595, 0.232, 0.232, 0.06, '#9a4a26', 0.5);
      profil(s, [{ y: 0.6, x: 0.17, z: 0.17 }, { y: 0.73, x: 0.2, z: 0.2 }, { y: 0.76, x: 0.14, z: 0.14 }], marbre('#8a6434', '#d8b478', 0.6, 0.76, 0.35, 22), { seg: 14, lustre: 0.05 });
      // Ficelle du col et étiquette.
      sangle(s, 0.54, 0.213, 0.213, 0.026, '#e6d8b8', 0.05);
      tube(s, [[0.19, 0.54, -0.1], [0.3, 0.48, -0.17], [0.31, 0.4, -0.2]], () => [0.008, 0.008], 6, 4, rgb('#e6d8b8'));
      s.rbox(0.02, 0.13, 0.15, 0.02, { color: '#e6d8b8', top: '#f4ead0', pos: [0.33, 0.33, -0.2], shade: 0.1 });
      s.rbox(0.008, 0.05, 0.09, 0.004, { color: '#d89010', pos: [0.345, 0.33, -0.2], shade: 0 });
      // Nuage de poudre qui s'échappe.
      for (const [x, y, z, r] of [[0, 0.88, 0.1, 0.19], [-0.04, 1.02, 0.24, 0.25], [-0.02, 1.1, 0.02, 0.2], [0, 1.22, 0.2, 0.17], [-0.05, 0.98, -0.12, 0.14]]) {
        globe(s, [x, y, z], [r, r * 0.86, r], { color: '#d89a10', top: '#f8d850', lustre: 0.05, segments: 7, rangs: 5 });
      }
    },
    // Une petite cuillère doseuse, tenue bas : le visage reste libre.
    offhand: (s) => {
      tube(s, [[0, -0.1, 0], [0.06, 0.06, 0], [0.1, 0.2, 0]], () => [0.028, 0.02], 5, 6, rgb('#8a5a28'), { lustre: 0.3 });
      globe(s, [0.12, 0.27, 0], [0.13, 0.16, 0.19], { color: '#a86c30', top: '#d8a050', lustre: 0.35, segments: 9, rangs: 6 });
      globe(s, [0.13, 0.34, 0], [0.12, 0.09, 0.15], { color: '#e0a010', top: '#f8d850', lustre: 0.05, segments: 8, rangs: 4 });
    },
    limb: '#6a3418',
    skin: '#b05a30', flesh: '#f0c030', juice: '#e8b020', hp: 4,
  }),

  caid: sculpte({
    id: 'bondamanjak', name: 'Sieur Bondamanjak', role: 'caid', family: 'epices', matter: 'legume', ingredient: 'Piment de Sieur Bondamanjak',
    kind: 'ball', w: 2.35, h: 1.86, acc: [], lid: '#d8481c', shape: silhouette(BONDA), eyesAt: 0.58,
    face: { brow: 'colere', mouth: 'cri', iris: '#f0b020', size: 2.1, skinDark: '#4a0804' },
    sculpte: (s) => {
      // Piment cabossé, aussi large que haut : lobes profonds, creux sombres, peau cirée.
      const lobes = (a: number, y: number) => 1
        + (Math.sin(a * 5 + 1.9) * 0.13 + (grain([a * 2.6, y * 2.4, 0], 1) - 0.5) * 0.3) * lisse(0.45, 1.05, Math.abs(a))
        - 0.14 * lisse(1.5, 1.9, y) * Math.abs(Math.sin(a * 2.5 + 0.6)) - 0.2 * lisse(0.6, 0.1, y) * Math.abs(Math.sin(a * 2.5));
      corps(s, BONDA, (p) => {
        const a = Math.atan2(p[2], p[0]);
        let c = melange(rgb('#8a0e08'), rgb('#e83a14'), lisse(0.05, 1.0, p[1]));
        c = melange(c, rgb('#f8a81c'), lisse(1.05, 1.85, p[1] + (grain(p, 3) - 0.5) * 0.5) * 0.85);
        const creux = 1 - 0.3 * lisse(0.6, 1, Math.sin(a * 5 + 1.9) * -1) * lisse(0.45, 1.05, Math.abs(a));
        const sillon = 1 - 0.42 * Math.max(0, Math.cos(a * 7 + Math.sin(p[1] * 5) * 0.9)) ** 14 * lisse(0.95, 0.5, p[1]);
        return fois(c, creux * sillon * (0.9 + grain(p, 8) * 0.2));
      }, { seg: 34, lustre: 0.72, relief: lobes });
      // Cabosses : épaules bosselées, flancs gonflés et deux lobes pointus en bas.
      const bosse = (x: number, y: number, z: number, dx: number, dy: number, dz: number, haut: string, bas: string) =>
        globe(s, [x, y, z], [dx, dy, dz], { color: bas, top: haut, lustre: 0.72, segments: 12, rangs: 8 });
      for (const k of [-1, 1]) {
        bosse(-0.12, 1.66, k * 0.78, 0.9, 0.62, 0.84, '#f8a81c', '#d8300e');
        bosse(-0.06, 0.92, k * 1.12, 0.8, 0.95, 0.56, '#e83c12', '#a81408');
        bosse(0.22, 0.25, k * 0.5, 0.56, 0.62, 0.5, '#c8200c', '#7a0a06');
      }
      // Plis noirs de la peau, sous la bouche et au front.
      for (const [y0, z0, y1, z1] of [[0.12, -0.04, 0.6, -0.14], [0.3, 0.5, 0.95, 0.82], [0.3, -0.52, 1.0, -0.88], [1.55, 0.42, 1.82, 0.22]]) {
        const sur = (y: number, z: number): V3 => {
          let i = 0;
          while (i < BONDA.length - 2 && y > BONDA[i + 1][0]) i++;
          const [a, x0, w0] = BONDA[i], [b, x1, w1] = BONDA[i + 1];
          const u = (y - a) / (b - a);
          return [(x0 + (x1 - x0) * u) * Math.sqrt(Math.max(0, 1 - (z / (w0 + (w1 - w0) * u)) ** 2)) + 0.012, y, z];
        };
        const m = (y0 + y1) / 2, n = (z0 + z1) / 2;
        tube(s, [sur(y0, z0), sur(m, n + 0.05), sur(y1, z1)], (t) => [0.035 * Math.sin(Math.PI * (0.1 + t * 0.8)), 0.016], 9, 5, rgb('#6a0804'), { lustre: 0.5, plat: [0, 0, 1] });
      }
      // Pédoncule en plumet et sépales.
      const tigeC = marbre('#27501a', '#78a834', 1.8, 2.6, 0.2);
      tube(s, [[-0.05, 1.82, 0], [-0.1, 2.12, 0.05], [-0.02, 2.34, 0.16]], (t) => [0.15 * (1 - t * 0.4), 0.15 * (1 - t * 0.4)], 8, 8, tigeC, { lustre: 0.25 });
      for (const [dx, dy, dz] of [[-0.5, 0.55, -0.1], [-0.3, 0.75, 0.3], [0.1, 0.68, 0.55]]) {
        feuille(s, [[-0.02, 2.3, 0.16], [dx * 0.5, 2.3 + dy * 0.75, 0.16 + dz * 0.5], [dx, 2.3 + dy * 0.62, 0.16 + dz]], 0.3, '#3a7424', '#96c83c', { plat: [0.4, 0.3, -0.85], lustre: 0.3, frise: 0.05 });
      }
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.2;
        tube(s, [[-0.02, 1.9, 0], [Math.cos(a) * 0.36, 1.92, Math.sin(a) * 0.42], [Math.cos(a) * 0.6, 1.76, Math.sin(a) * 0.72]], (t) => [0.1 * (1 - t) + 0.01, 0.04], 7, 6, tigeC, { lustre: 0.3 });
      }
      // Écharpe de capitaine, ceinturon, anneaux d'or, médaillon.
      // Baudrier de cuir en travers du ventre.
      tube(s, [[-0.1, 1.5, -1.24], [0.52, 0.95, -0.98], [0.82, 0.48, -0.3], [0.8, 0.32, 0.3], [0.5, 0.38, 0.82], [-0.05, 0.62, 1.04]], () => [0.1, 0.035], 22, 6, rgb('#3a1c0c'), { plat: [0, 1, 0.5], lustre: 0.35 });
      boucle(s, 0.9, 0.36, 0.17);
      for (const k of [-1, 1]) anneau(s, [0.35, 0.82, k * 1.19], 0.14);
      // Fumerolles.
      for (const [x, y, z, k] of [[-0.1, 1.86, -0.75, 1], [-0.2, 1.7, 0.95, 0.8]]) {
        for (let i = 0; i < 4; i++) globe(s, [x, y + i * 0.2 * k, z + Math.sin(i * 1.9) * 0.1], [(0.15 + i * 0.05) * k, (0.13 + i * 0.04) * k, (0.15 + i * 0.05) * k], { color: '#8a807a', top: '#d8d0c4', lustre: 0.05, segments: 7, rangs: 4 });
      }
    },
    limb: '#8a2410', glove: '#3a2418', skin: '#d83a14', flesh: '#f8a040', juice: '#e85018', scale: 1.1, radius: 1.25, stain: 8, hp: 14,
  }),
};
