// Région 2, poste 1 : le comptoir cru (poissons, coquillages, crustacés et
// céphalopodes, algues et légumes marinés).

import { MER } from './izakaya-formes';
import { mk } from './kit';
import * as po from './izakaya-cru-poissons';
import * as co from './izakaya-cru-coquillages';
import * as pi from './izakaya-cru-pinces';
import * as sa from './izakaya-cru-saumure';

const L = 'legume' as const;

// --- 1. Poissons : « Les Écailleux » ---------------------------------------------

export const POISSONS = {
  sbire: mk({
    id: 'saumon', name: 'Tranche de saumon', role: 'sbire', family: 'poissons', matter: MER,
    kind: 'slab', w: 0.66, h: 0.82, d: 0.26, color: '#f0763a', top: '#ff9456', acc: [['bandeau', '#22408a']],
    limb: '#7a3418', skin: '#e2582a', flesh: '#ff6c40', juice: '#f28a50', hp: 3,
    sculpt: po.saumon,
  }),
  rapide: mk({
    id: 'sardine', name: 'Sardine', role: 'rapide', family: 'poissons', matter: MER,
    kind: 'bean', w: 0.4, h: 0.8, color: '#9ab4c8', top: '#4a6a90', acc: [],
    face: { brow: 'sournois', mouth: 'dents' }, limb: '#2a4a70',
    skin: '#7a96b0', flesh: '#e8b8a8', juice: '#c8d8e8', hp: 2,
    sculpt: po.sardine,
  }),
  tireur: mk({
    id: 'ikura', name: 'Ikura', role: 'tireur', family: 'poissons', matter: MER,
    kind: 'ball', w: 0.6, h: 0.6, color: '#f26418', top: '#ff8a28', face: { mouth: 'moue' },
    projectile: po.oeufLance,
    limb: '#8a3008', skin: '#f0600e', flesh: '#ffb040', juice: '#ff8a20', hp: 2,
    sculpt: po.ikura,
  }),
  costaud: mk({
    id: 'thon', name: 'Pavé de thon', role: 'costaud', family: 'poissons', matter: MER,
    kind: 'stick', w: 0.7, h: 1.35, d: 1.05, color: '#b81c3a', top: '#d83c50', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents', skinDark: '#1a0408', size: 1.2, spread: 0.095 },
    limb: '#2a1018', radius: 0.55, skin: '#1a2438', flesh: '#c0283a', juice: '#d04858', stain: 6, hp: 7,
    sculpt: po.thon,
  }),
  soutien: mk({
    id: 'shiso', name: 'Shiso', role: 'soutien', family: 'poissons', matter: L,
    kind: 'disc', w: 0.66, h: 0.66, d: 0.08, color: '#3a8a2c', top: '#57a83c', face: { brow: 'colere', mouth: 'moue', size: 1.02, spread: 0.082, iris: '#c88a20' },
    offhand: po.bouclierShiso,
    limb: '#2a5a20', skin: '#3f8f30', flesh: '#8ac860', juice: '#7ab850', leaf: '#3f8f30', hp: 4,
    sculpt: po.shiso,
  }),
  caid: mk({
    id: 'capitaine-daurade', name: 'Capitaine Daurade', role: 'caid', family: 'poissons', matter: MER, ingredient: 'Arête du Capitaine',
    kind: 'bean', w: 1.85, h: 2.45, color: '#e89a98', top: '#e07c88', acc: [['chaine', '#e2b33c']],
    face: { brow: 'colere', mouth: 'dents' },
    limb: '#8a2a3a', skin: '#e06a70', flesh: '#f8d0c0', juice: '#f0a0a0', scale: 1.2, hp: 14,
    sculpt: po.daurade,
  }),
};

// --- 2. Coquillages : « Les Coquilles Closes » -----------------------------------

export const COQUILLAGES = {
  sbire: {
    ...mk({
    id: 'palourde', name: 'Palourde', role: 'sbire', family: 'coquillages', matter: MER,
    kind: 'ball', w: 0.6, h: 0.52, d: 0.56, color: '#f4ac98', top: '#ffd0bc', acc: [],
    limb: '#5a4636', radius: 0.43, skin: '#a8927a', flesh: '#f0e0c8', juice: '#d8d0b8', hp: 3,
    sculpt: co.palourde,
  }),
    lid: co.COUVERCLE_PALOURDE,
  },
  rapide: mk({
    id: 'saint-jacques', name: 'Saint-Jacques', role: 'rapide', family: 'coquillages', matter: MER,
    kind: 'drum', w: 0.4, h: 0.4, color: '#f6e8d0', top: '#eccb94', face: { brow: 'sournois', mouth: 'dents' },
    limb: '#8a3a48', skin: '#f4e4c8', flesh: '#fff4e0', juice: '#f0e0c0', hp: 2,
    sculpt: co.saintJacques,
  }),
  tireur: mk({
    id: 'bulot', name: 'Bulot', role: 'tireur', family: 'coquillages', matter: MER,
    kind: 'ball', w: 0.52, h: 0.5, color: '#ead0ae', top: '#f4e0c4', face: { mouth: 'moue' },
    projectile: co.coquilleLancee, limb: '#7a5a40', radius: 0.32,
    skin: '#b8845a', flesh: '#e8c8a8', juice: '#d8b890', hp: 2,
    sculpt: co.bulot,
  }),
  costaud: mk({
    id: 'sazae', name: 'Sazae', role: 'costaud', family: 'coquillages', matter: MER,
    kind: 'ball', w: 1.2, h: 1.25, color: '#5c7a62', top: '#7a9678', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents', skinDark: '#101a12' },
    limb: '#2a3a2e', skin: '#4a6a52', flesh: '#d8c8a0', juice: '#a8b890', stain: 6, hp: 7,
    sculpt: co.sazae,
  }),
  soutien: {
    ...mk({
    id: 'hamaguri', name: 'Hamaguri', role: 'soutien', family: 'coquillages', matter: MER,
    kind: 'ball', w: 0.86, h: 0.74, d: 0.5, color: '#d8b48a', top: '#ecd6b6', acc: [['beret', '#3a1e2e']],
    face: { brow: 'blase', mouth: 'moue' },
    offhand: co.bouclierPalourde,
    limb: '#5a3a24', skin: '#c8a070', flesh: '#f8e8d0', juice: '#e8d8b8', hp: 4,
    sculpt: co.hamaguri,
  }),
    lid: co.COUVERCLE_HAMAGURI,
  },
  caid: {
    ...mk({
    id: 'mere-huitre', name: 'La Mère Huître', role: 'caid', family: 'coquillages', matter: MER, ingredient: 'Perle de la Mère Huître',
    kind: 'ball', w: 1.7, h: 1.5, d: 1.5, color: '#d4ccbc', top: '#ece4d4', acc: [['boucle', '#e2b33c']],
    face: { brow: 'sournois', mouth: 'rictus', spread: 0.17 },
    limb: '#4a4a44', skin: '#8a887a', flesh: '#f0e8d8', juice: '#d8d4c8', scale: 1.2, radius: 1.0, hp: 14,
    sculpt: co.mereHuitre,
  }),
    lid: co.COUVERCLE_HUITRE,
  },
};

// --- 3. Crustacés et céphalopodes : « Les Pinces » -------------------------------

export const PINCES = {
  sbire: mk({
    id: 'crevette', name: 'Crevette', role: 'sbire', family: 'pinces', matter: MER,
    kind: 'bean', w: 0.46, h: 0.82, color: '#f4885a', top: '#ffaa80', acc: [['bandana', '#2a6a5a']],
    limb: '#a83a1a', skin: '#f0784a', flesh: '#ffe0d0', juice: '#ff9a70', hp: 3,
    sculpt: pi.crevette,
  }),
  rapide: mk({
    id: 'hotaru', name: 'Calmar luciole', role: 'rapide', family: 'pinces', matter: MER,
    kind: 'drum', w: 0.36, h: 0.5, color: '#a0609a', top: '#bc78ac', face: { brow: 'sournois', mouth: 'dents' },
    limb: '#5a2a50', skin: '#a85a8a', flesh: '#f0d8e8', juice: '#6a3a6a', hp: 2,
    sculpt: pi.hotaru,
  }),
  tireur: mk({
    id: 'encornet', name: 'Encornet', role: 'tireur', family: 'pinces', matter: MER,
    kind: 'drum', w: 0.52, h: 0.82, color: '#ecd8d4', top: '#f4e8e6', face: { mouth: 'moue' },
    projectile: pi.encre,
    limb: '#8a6a70', skin: '#e8d0cc', flesh: '#fff8f4', juice: '#241c30', hp: 2,
    sculpt: pi.encornet,
  }),
  costaud: mk({
    id: 'crabe', name: 'Crabe', role: 'costaud', family: 'pinces', matter: MER,
    kind: 'ball', w: 1.3, h: 0.9, d: 1.5, color: '#c83a20', top: '#e05430', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents' },
    limb: '#7a1c10', radius: 0.7, skin: '#c8381c', flesh: '#fff0e0', juice: '#f08050', stain: 6, hp: 7,
    sculpt: pi.crabe,
  }),
  soutien: mk({
    id: 'tako-wasa', name: 'Tako-wasa', role: 'soutien', family: 'pinces', matter: MER,
    kind: 'drum', w: 0.7, h: 0.62, color: '#3c5e86', top: '#48709a', acc: [],
    face: { brow: 'blase', mouth: 'moue' },
    offhand: pi.bouclierBol, limb: '#2a3a50',
    skin: '#c8708a', flesh: '#f8e0e4', juice: '#9ac85a', hp: 4,
    sculpt: pi.takoWasa,
  }),
  caid: mk({
    id: 'maitre-poulpe', name: 'Maître Poulpe', role: 'caid', family: 'pinces', matter: MER, ingredient: 'Encre de Maître Poulpe',
    kind: 'ball', w: 1.8, h: 2.3, color: '#a83454', top: '#c84c64', acc: [['chaine', '#e2b33c']],
    face: { brow: 'sournois', mouth: 'rictus', toothpick: true },
    limb: '#6a1a34', skin: '#a83454', flesh: '#f8e0e4', juice: '#241c30', scale: 1.2, radius: 1.1, stain: 8, hp: 14,
    sculpt: pi.poulpe,
  }),
};

// --- 4. Algues et légumes marinés : « La Saumure » -------------------------------

export const SAUMURE = {
  sbire: mk({
    id: 'concombre-battu', name: 'Concombre battu', role: 'sbire', family: 'saumure', matter: L,
    kind: 'long', w: 0.34, h: 0.84, color: '#3a7a28', top: '#549034', acc: [['bandeau', '#f4f1e8']],
    limb: '#2a4a1a', skin: '#3f7a2a', flesh: '#d8eea8', juice: '#a8d870', hp: 3,
    sculpt: sa.concombre,
  }),
  rapide: mk({
    id: 'gari', name: 'Gari', role: 'rapide', family: 'saumure', matter: L,
    kind: 'disc', w: 0.56, h: 0.56, d: 0.07, color: '#f2a4b4', top: '#ffc4ce', acc: [['casquette', '#7a1a3a']],
    face: { brow: 'sournois', mouth: 'dents' },
    limb: '#a84a6a', skin: '#f0a0b0', flesh: '#ffe0e8', juice: '#ffb0c0', hp: 2,
    sculpt: sa.gari,
  }),
  tireur: mk({
    id: 'umeboshi', name: 'Umeboshi', role: 'tireur', family: 'saumure', matter: L,
    kind: 'ball', w: 0.66, h: 0.62, color: '#a82440', top: '#bc3450', acc: [['beret', '#3f6b2a']],
    face: { mouth: 'moue', skinDark: '#20040a' },
    projectile: sa.prune, limb: '#5a1020',
    skin: '#a82038', flesh: '#e86070', juice: '#c83048', hp: 2,
    sculpt: sa.umeboshi,
  }),
  costaud: mk({
    id: 'takuan', name: 'Takuan', role: 'costaud', family: 'saumure', matter: L,
    kind: 'long', w: 0.92, h: 1.65, color: '#eab618', top: '#fcd030', acc: [['chaine', '#e2b33c'], ['bandana', '#5a2a7a']],
    face: { mouth: 'dents' },
    limb: '#8a6a10', skin: '#f0c020', flesh: '#ffe880', juice: '#f0d040', stain: 5, hp: 7,
    sculpt: sa.takuan,
  }),
  soutien: mk({
    id: 'wakame', name: 'Wakame', role: 'soutien', family: 'saumure', matter: L,
    kind: 'dome', w: 0.74, h: 0.82, color: '#1e6a3e', top: '#2c7e4a', acc: [],
    face: { brow: 'blase', mouth: 'moue', skinDark: '#04140a' },
    offhand: sa.bouclierAlgue, limb: '#14502e',
    skin: '#1c6238', flesh: '#5ab870', juice: '#4a9a60', leaf: '#1c6238', hp: 4,
    sculpt: sa.wakame,
  }),
  caid: mk({
    id: 'pere-saumure', name: 'Le Père Saumure', role: 'caid', family: 'saumure', matter: L, ingredient: 'Pierre du Père Saumure',
    kind: 'drum', w: 2.0, h: 1.9, color: '#a8703c', top: '#c08a52', acc: [['chaine', '#e2b33c']],
    face: { brow: 'colere', mouth: 'moue' },
    limb: '#5a3818', skin: '#a87040', flesh: '#e8c898', juice: '#d8c860', scale: 1.2, radius: 1.15, stain: 8, hp: 14,
    sculpt: sa.pereSaumure,
  }),
};
