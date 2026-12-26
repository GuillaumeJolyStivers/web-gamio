// Ingrédients par type nutritionnel (DESIGN.md, V1.1) : chaque ennemi lâche un type
// principal et parfois un second, plus rare. Les caïds lâchent en plus des épices.

import type { Role } from '../content/types';
import { TYPES_IZAKAYA } from '../content/izakaya';
import { TYPES_CAMBUSE } from '../content/cambuse';

export type IngType = 'legume' | 'fruit' | 'proteine' | 'glucide' | 'lipide' | 'epice';

export const ING_TYPES: IngType[] = ['legume', 'fruit', 'proteine', 'glucide', 'lipide', 'epice'];

export const ING_NAME: Record<IngType, string> = {
  legume: 'Légume', fruit: 'Fruit', proteine: 'Protéine', glucide: 'Glucide', lipide: 'Lipide', epice: 'Épice',
};

export const ING_COLOR: Record<IngType, string> = {
  legume: '#8fd46a', fruit: '#ff7a63', proteine: '#d99a6c', glucide: '#f2d478', lipide: '#f4eab5', epice: '#e88bd0',
};

export type Larder = Record<IngType, number>;

export const emptyLarder = (): Larder => ({ legume: 0, fruit: 0, proteine: 0, glucide: 0, lipide: 0, epice: 0 });

/** Id d'ennemi → [type principal, second type éventuel]. */
export const ENEMY_TYPES: Record<string, [IngType, IngType?]> = {
  // Racines
  carotte: ['legume'], radis: ['legume'], panais: ['legume'], betterave: ['legume'], celeri: ['legume'], 'big-ruta': ['legume'],
  // Légumineuses
  haricot: ['proteine'], lentille: ['proteine'], 'petit-pois': ['proteine', 'legume'], feve: ['proteine'], cosse: ['proteine', 'legume'], 'don-flageolet': ['proteine', 'legume'],
  // Légumes d'été (la courgette reste un légume)
  'tomate-cerise': ['fruit'], piment: ['fruit'], poivron: ['fruit', 'legume'], aubergine: ['fruit', 'legume'], courgette: ['legume', 'fruit'], 'coeur-de-boeuf': ['fruit'],
  // Bulbes
  echalote: ['legume'], ail: ['legume'], ciboulette: ['legume'], poireau: ['legume'], oignon: ['legume'], 'tonton-oignon': ['legume'],
  // Bœuf
  bavette: ['proteine'], onglet: ['proteine'], brochette: ['proteine', 'fruit'], 'cote-de-boeuf': ['proteine', 'lipide'], beurre: ['lipide'], 'baron-entrecote': ['proteine', 'lipide'],
  // Agneau
  cotelette: ['proteine'], noisette: ['proteine'], romarin: ['legume'], gigot: ['proteine', 'lipide'], 'carre-agneau': ['proteine', 'lipide'], 'la-couronne': ['proteine', 'lipide'],
  // Volaille
  pilon: ['proteine'], aile: ['proteine'], 'cuisse-confite': ['proteine', 'lipide'], 'poulet-roti': ['proteine', 'lipide'], 'peau-croustillante': ['lipide'], 'madame-magret': ['proteine', 'lipide'],
  // Charcuterie
  chipolata: ['lipide', 'proteine'], merguez: ['lipide', 'proteine'], boudin: ['lipide', 'proteine'], andouillette: ['lipide', 'proteine'], 'saucisse-spirale': ['lipide', 'proteine'], 'vieux-sec': ['lipide', 'proteine'],
  // Choux
  chouquette: ['glucide'], eclair: ['glucide'], profiterole: ['glucide', 'lipide'], 'paris-brest': ['glucide', 'lipide'], religieuse: ['glucide', 'lipide'], 'saint-honore': ['glucide', 'lipide'],
  // Tartes
  tartelette: ['glucide', 'fruit'], 'tarte-fine': ['glucide', 'fruit'], 'citron-meringuee': ['glucide', 'fruit'], 'tarte-tatin': ['glucide', 'fruit'], 'pate-sablee': ['glucide', 'lipide'], 'mamie-clafoutis': ['glucide', 'fruit'],
  // Crèmes
  'creme-caramel': ['glucide'], 'mousse-chocolat': ['glucide', 'lipide'], 'ile-flottante': ['glucide'], 'creme-brulee': ['glucide', 'lipide'], souffle: ['glucide', 'lipide'], 'lady-charlotte': ['glucide', 'fruit'],
  // Fournée
  madeleine: ['glucide'], canele: ['glucide'], croissant: ['glucide', 'lipide'], baba: ['lipide', 'glucide'], 'mille-feuille': ['glucide', 'lipide'], opera: ['glucide', 'lipide'],
  // La Passe
  'pot-au-feu': ['proteine', 'legume'],
  // Région 2 (content/izakaya.ts).
  ...TYPES_IZAKAYA,
  // Région 3 (content/cambuse.ts).
  ...TYPES_CAMBUSE,
};

export function typesOf(id: string): [IngType, IngType?] {
  return ENEMY_TYPES[id] ?? ['legume'];
}

/** Quantité moyenne du type principal lâchée, selon le rôle. */
export const DROP_AMOUNT: Record<Role, number> = { sbire: 0.5, rapide: 0.6, tireur: 0.7, costaud: 1.5, soutien: 0.9, caid: 6 };

/** Chance d'un second type, en proportion de la quantité principale. */
const SECOND_SHARE = 0.35;

/** Arrondi aléatoire : 1,3 donne 1, ou 2 trois fois sur dix. */
const roll = (x: number) => Math.floor(x) + (Math.random() < x % 1 ? 1 : 0);

/** Butin d'un ennemi vaincu ; `mul` = bonus « Garde-manger » de la carte du chef. */
export function rollIngredients(id: string, role: Role, mul: number): [IngType, number][] {
  const [main, second] = typesOf(id);
  const out: [IngType, number][] = [];
  const n = roll(DROP_AMOUNT[role] * mul);
  if (n > 0) out.push([main, n]);
  if (second) {
    const m = roll(DROP_AMOUNT[role] * SECOND_SHARE * mul);
    if (m > 0) out.push([second, m]);
  }
  if (role === 'caid') out.push(['epice', roll(1.5 * mul)]);
  // Le farm évite les caïds : les costauds lâchent parfois une épice, environ une tous les deux tours.
  if (role === 'costaud') {
    const e = roll(0.12 * mul);
    if (e > 0) out.push(['epice', e]);
  }
  return out;
}

/** Anciennes sauvegardes : ingrédients par ennemi → types. */
export function convertLarder(old: Record<string, number>): Larder {
  const out = emptyLarder();
  for (const [id, n] of Object.entries(old)) {
    if (!(n > 0)) continue;
    if ((ING_TYPES as string[]).includes(id)) {
      out[id as IngType] += n;
      continue;
    }
    // Un ingrédient de caïd valait une victoire : on le rend comme tel (type + épice).
    const boss = ['big-ruta', 'don-flageolet', 'coeur-de-boeuf', 'tonton-oignon', 'baron-entrecote', 'la-couronne', 'madame-magret', 'vieux-sec', 'saint-honore', 'mamie-clafoutis', 'lady-charlotte', 'opera', 'pot-au-feu'].includes(id);
    out[typesOf(id)[0]] += boss ? n * DROP_AMOUNT.caid : n;
    if (boss) out.epice += n;
  }
  return out;
}
