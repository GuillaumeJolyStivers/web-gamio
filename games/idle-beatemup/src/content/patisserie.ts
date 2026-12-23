// Poste pâtisserie, familles 9 à 12, et la Passe : le Pot-au-feu Suprême.
// Découpe en miettes, crème et sauce. Les fiches gardent les gabarits de `mk`
// (squelette, collision, épaules) ; les corps sont sculptés dans patisserie-*.ts.

import { mk, shot, type Spec } from './kit';
import { face, type FaceOpts } from './face';
import type { Shape } from '../render/lowpoly';
import type { EnemyDef } from './types';
import { DETAIL } from '../render/matiere';
import * as choux from './patisserie-choux';
import * as tartes from './patisserie-tartes';
import * as cremes from './patisserie-cremes';
import * as fournee from './patisserie-fournee';
import { massue, potAuFeu } from './patisserie-marmite';

const P = 'patisserie' as const;
const CREME = '#f5ecd8';
const CHOCO = '#3a1e12';

/** Fiche commune, corps remplacé par la sculpture ; le visage et le pivot restent communs. */
/** `fin` : finesse propre au modèle, pour tenir le budget de triangles. */
function sculpte(sp: Spec, corps: (s: Shape) => FaceOpts, fin = 1): EnemyDef {
  const d = mk(sp);
  d.body = (s) => {
    const k = DETAIL.k;
    DETAIL.k = k * fin;
    face(s, corps(s));
    DETAIL.k = k;
    s.turn(d.hull!.turn);
  };
  return d;
}

// --- 9. Choux : « Les Choux Furieux » ------------------------------------------------

export const CHOUX = {
  sbire: sculpte({
    id: 'chouquette', name: 'Chouquette', role: 'sbire', family: 'choux', matter: P,
    kind: 'dome', w: 0.6, h: 0.55, color: '#c98a3a', top: '#e8b86a',
    limb: '#6a4a2a',
    skin: '#d99a4a', flesh: '#f4e0b0', juice: CREME, hp: 3,
  }, choux.chouquette),
  rapide: sculpte({
    id: 'eclair', name: 'Éclair', role: 'rapide', family: 'choux', matter: P,
    kind: 'long', w: 0.32, h: 0.82, color: '#c98a4a', top: CHOCO,
    limb: '#6a4a2a',
    skin: '#c98a4a', flesh: '#f0e0b8', juice: CREME, hp: 2,
  }, choux.eclair, 0.8),
  tireur: sculpte({
    id: 'profiterole', name: 'Profiterole', role: 'tireur', family: 'choux', matter: P,
    kind: 'dome', w: 0.62, h: 0.58, color: '#d9a05a', top: CHOCO,
    projectile: shot.blob('#4a2a1a'), limb: '#6a4a2a',
    skin: '#d9a05a', flesh: '#f4f0e0', juice: '#4a2a1a', hp: 2,
  }, choux.profiterole, 0.86),
  costaud: sculpte({
    id: 'paris-brest', name: 'Paris-Brest', role: 'costaud', family: 'choux', matter: P,
    kind: 'ring', w: 1.45, h: 1.45, d: 0.4, color: '#c98a3a', top: '#e8d0a8',
    speed: 1.3, limb: '#6a4a2a',
    skin: '#c98a3a', flesh: '#d8a060', juice: '#d8b888', hp: 7,
  }, choux.parisBrest, 0.64),
  soutien: sculpte({
    id: 'religieuse', name: 'Religieuse', role: 'soutien', family: 'choux', matter: P,
    kind: 'dome', w: 0.78, h: 0.72, color: '#7a4a2a', top: '#5a3020',
    limb: '#4a2a1a', skin: '#8a5a3a', flesh: '#c89466', juice: CREME, hp: 4,
  }, choux.religieuse, 0.8),
  caid: sculpte({
    id: 'saint-honore', girth: 0.08, name: 'Saint-Honoré', role: 'caid', family: 'choux', matter: P, ingredient: 'Caramel du Saint-Honoré',
    kind: 'drum', w: 2.3, h: 1.2, color: '#d9a05a', top: '#f4ecd8',
    limb: '#6a4a2a', skin: '#d9a05a', flesh: '#f4ecd8', juice: CREME, scale: 1.2, hp: 14,
  }, choux.saintHonore, 0.86),
};

// --- 10. Tartes : « Les Fonds de Tarte » ----------------------------------------------

export const TARTES = {
  sbire: sculpte({
    id: 'tartelette', name: 'Tartelette aux fraises', role: 'sbire', family: 'tartes', matter: P,
    kind: 'disc', w: 0.68, h: 0.68, d: 0.2, color: '#d09a50', top: '#d02a2a',
    limb: '#6a4a2a', skin: '#d9a05a', flesh: '#f4dcc0', juice: '#e04a4a', hp: 3,
  }, tartes.tartelette, 0.75),
  rapide: sculpte({
    id: 'tarte-fine', name: 'Tarte fine aux pommes', role: 'rapide', family: 'tartes', matter: P,
    kind: 'disc', w: 0.6, h: 0.6, d: 0.1, color: '#d9a05a', top: '#e8c06a',
    limb: '#6a4a2a',
    skin: '#d9a05a', flesh: '#f0d890', juice: '#e8d080', hp: 2,
  }, tartes.tarteFine, 0.62),
  tireur: sculpte({
    id: 'citron-meringuee', name: 'Tarte au citron meringuée', role: 'tireur', family: 'tartes', matter: P,
    kind: 'disc', w: 0.76, h: 0.76, d: 0.22, color: '#e0b060', top: '#fff3a0',
    projectile: shot.blob('#fffaf0'), limb: '#6a4a2a',
    skin: '#e8c06a', flesh: '#fff3b0', juice: '#fff0a0', hp: 2,
  }, tartes.citronMeringuee, 0.81),
  costaud: sculpte({
    id: 'tarte-tatin', name: 'Tarte Tatin', role: 'costaud', family: 'tartes', matter: P,
    kind: 'disc', w: 1.45, h: 1.45, d: 0.38, color: '#7a3e14', top: '#c06a2a',
    limb: '#4a2a1a',
    skin: '#8a4a1a', flesh: '#e8b060', juice: '#c07a2a', stain: 6, hp: 7,
  }, tartes.tarteTatin, 0.5),
  soutien: sculpte({
    id: 'pate-sablee', name: 'Pâte sablée', role: 'soutien', family: 'tartes', matter: P,
    kind: 'disc', w: 0.85, h: 0.85, d: 0.22, color: '#d8b070', top: '#f0d098',
    offhand: tartes.biscuit, limb: '#6a4a2a',
    skin: '#e0b878', flesh: '#f4e0b8', juice: CREME, hp: 4,
  }, tartes.pateSablee, 0.64),
  caid: sculpte({
    id: 'mamie-clafoutis', name: 'Mamie Clafoutis', role: 'caid', family: 'tartes', matter: P, ingredient: 'Noyau de Mamie Clafoutis',
    kind: 'drum', w: 2.3, h: 1.5, color: '#d09a50', top: '#f0d8a0',
    limb: '#6a4a2a', skin: '#d9a05a', flesh: '#f0d8a0', juice: '#c01a2a', scale: 1.2, hp: 14,
  }, tartes.mamieClafoutis, 0.86),
};

// --- 11. Crèmes & entremets : « Les Tremblants » --------------------------------------

export const CREMES = {
  sbire: sculpte({
    id: 'creme-caramel', name: 'Crème caramel', role: 'sbire', family: 'cremes', matter: P,
    kind: 'drum', w: 0.6, h: 0.55, color: '#f0d070', top: '#8a4a1a',
    limb: '#8a6a2a', skin: '#f0d070', flesh: '#fff0b0', juice: '#c07a2a', hp: 3,
  }, cremes.cremeCaramel, 0.93),
  rapide: sculpte({
    id: 'mousse-chocolat', name: 'Mousse au chocolat', role: 'rapide', family: 'cremes', matter: P,
    kind: 'drum', w: 0.42, h: 0.48, color: '#4a2414', top: '#7a4428',
    limb: '#3a1a10', skin: '#5a2e1a', flesh: '#8a5438', juice: '#5a2e1a', hp: 2,
  }, cremes.mousseChocolat, 0.8),
  tireur: sculpte({
    id: 'ile-flottante', name: 'Île flottante', role: 'tireur', family: 'cremes', matter: P,
    kind: 'drum', w: 0.74, h: 0.32, color: '#f0d890', top: '#f4e8b0',
    projectile: shot.blob('#ffffff'), limb: '#8a6a2a',
    skin: '#f0e0a0', flesh: '#fff8e0', juice: CREME, hp: 2,
  }, cremes.ileFlottante, 0.86),
  costaud: sculpte({
    id: 'creme-brulee', name: 'Crème brûlée', role: 'costaud', family: 'cremes', matter: P,
    kind: 'drum', w: 1.4, h: 1.05, color: '#f4f1e8', top: '#ffffff',
    limb: '#8a6a2a', skin: '#c07a2a', flesh: '#f8e8a8', juice: '#f0d890', hp: 7,
  }, cremes.cremeBrulee, 0.71),
  soutien: sculpte({
    id: 'souffle', name: 'Soufflé', role: 'soutien', family: 'cremes', matter: P,
    kind: 'drum', w: 0.72, h: 0.6, color: '#f4f1e8', top: '#ffffff',
    limb: '#8a6a2a', skin: '#e8b870', flesh: '#fff4d8', juice: CREME, hp: 4,
  }, cremes.souffle, 0.87),
  caid: sculpte({
    id: 'lady-charlotte', girth: 0.16, name: 'Lady Charlotte', role: 'caid', family: 'cremes', matter: P, ingredient: 'Ruban de Lady Charlotte',
    kind: 'drum', w: 2.2, h: 1.8, color: '#f0e0c0', top: '#d04a6a',
    limb: '#6a4a2a', skin: '#d9a860', flesh: '#f4e8d0', juice: '#d04a6a', scale: 1.2, hp: 14,
  }, cremes.ladyCharlotte, 0.8),
};

// --- 12. Gâteaux & viennoiseries : « La Fournée » --------------------------------------

export const FOURNEE = {
  sbire: sculpte({
    id: 'madeleine', name: 'Madeleine', role: 'sbire', family: 'fournee', matter: P,
    kind: 'bean', w: 0.52, h: 0.72, color: '#c98a3a', top: '#e8c070',
    limb: '#6a4a2a', skin: '#d9a04a', flesh: '#f4e0a0', juice: CREME, hp: 3,
  }, fournee.madeleine, 0.93),
  rapide: sculpte({
    id: 'canele', name: 'Canelé', role: 'rapide', family: 'fournee', matter: P,
    kind: 'drum', w: 0.44, h: 0.52, color: '#4a1e0a', top: '#8a4a22',
    limb: '#3a1a0a', skin: '#5a2a12', flesh: '#f0d090', juice: '#c08040', hp: 2,
  }, fournee.canele, 0.93),
  tireur: sculpte({
    id: 'croissant', girth: 0.3, name: 'Croissant', role: 'tireur', family: 'fournee', matter: P,
    kind: 'bean', w: 0.82, h: 0.6, color: '#c88030', top: '#e8b860',
    projectile: fournee.miniCroissant,
    limb: '#6a4a2a', skin: '#d99a3a', flesh: '#f4e0b0', juice: CREME, hp: 2,
  }, fournee.croissant, 0.92),
  costaud: sculpte({
    id: 'baba', name: 'Baba au rhum', role: 'costaud', family: 'fournee', matter: P,
    kind: 'dome', w: 1.15, h: 1.3, color: '#a8601a', top: '#fffaf0',
    limb: '#6a4a2a',
    skin: '#c07a2a', flesh: '#e8b060', juice: '#d89040', stain: 6, hp: 7,
  }, fournee.baba, 0.73),
  soutien: sculpte({
    id: 'mille-feuille', name: 'Mille-feuille', role: 'soutien', family: 'fournee', matter: P,
    kind: 'stick', w: 0.55, h: 0.75, d: 0.75, color: '#e0b878', top: '#ffffff',
    offhand: fournee.plaqueFeuilletee, limb: '#6a4a2a',
    skin: '#e8c890', flesh: '#fff0c8', juice: CREME, hp: 4,
  }, fournee.milleFeuille, 0.55),
  caid: sculpte({
    id: 'opera', name: "L'Opéra", role: 'caid', family: 'fournee', matter: P, ingredient: "Feuille d'or de L'Opéra",
    kind: 'stick', w: 1.6, h: 2.1, d: 1.9, color: '#2a140a', top: '#4a2414',
    limb: '#2a140a', skin: '#3a1e12', flesh: '#8a5a32', juice: '#4a2a1a', scale: 1.2, hp: 14,
  }, fournee.opera, 0.8),
};

// --- La Passe : le Pot-au-feu Suprême ------------------------------------------------

export const POT_AU_FEU = sculpte({
  id: 'pot-au-feu', name: 'Le Pot-au-feu Suprême', role: 'caid', family: 'passe', matter: 'legume', ingredient: 'Bouillon Suprême',
  kind: 'drum', w: 2.6, h: 1.8, color: '#c4622c', top: '#e08a48',
  offhand: massue, limb: '#5a2a16', skin: '#c4622c', flesh: '#e0a028', juice: '#c08a3a', stain: 12, scale: 1.05, radius: 1.4, hp: 30,
}, potAuFeu, 0.55);
