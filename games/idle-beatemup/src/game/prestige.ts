// Prestige « Fermer le restaurant » : on repart du stage 1 sans pièces ni
// améliorations, contre des étoiles de chef à dépenser dans la carte du chef
// (bonus permanents). On garde les coups, la chaîne, l'équipement, les ingrédients.
//
// Grand prestige « la Grande Tournée » (V2, voir DESIGN.md) : toutes les régions
// libérées, on repart de zéro contre une toque d'or, dépensée dans un « secret de
// maison » qui change la façon de jouer.

import { REGIONS, REGION_LENGTH, firstStage, isRegionFree, regionOf, tourOf } from './waves';

export type NodeId =
  | 'miseEnPlace' | 'fondDeSauce' | 'regles'
  | 'bonneAdresse' | 'carnet' | 'oeilDeLynx'
  | 'departRapide' | 'gardeManger' | 'coupDeFeu';

export interface StarNode {
  id: NodeId;
  name: string;
  branch: 0 | 1 | 2;
  max: number;
  /** Coût en étoiles du niveau suivant. */
  cost: (lvl: number) => number;
  show: (lvl: number) => string;
  desc: string;
  /** Nœud précédent de la branche (au moins niveau 1). */
  req?: NodeId;
}

export const BRANCHES = ['Cuisine', 'Salle', 'Bureau'];

export const NODES: StarNode[] = [
  {
    id: 'miseEnPlace', name: 'Mise en place', branch: 0, max: 50, cost: (l) => 1 + Math.floor(l / 2),
    show: (l) => `Attaque +${l * 25} %`, desc: 'Tout est prêt avant le coup de feu. Surtout les coups.',
  },
  {
    id: 'fondDeSauce', name: 'Fond de sauce', branch: 0, max: 50, cost: (l) => 1 + Math.floor(l / 2), req: 'miseEnPlace',
    show: (l) => `PV +${l * 25} %`, desc: 'La base de tout. Comme la rancune.',
  },
  {
    id: 'regles', name: 'Règles de cuisine', branch: 0, max: 3, cost: (l) => [2, 6, 15][l] ?? 99, req: 'fondDeSauce',
    show: (l) => `${l} règle${l > 1 ? 's' : ''} « si… alors… »`, desc: 'Affichées au-dessus du piano. Personne ne les lit. Sauf moi.',
  },
  {
    id: 'bonneAdresse', name: 'Bonne adresse', branch: 1, max: 50, cost: (l) => 1 + Math.floor(l / 2),
    show: (l) => `Pièces +${l * 20} %`, desc: 'Le bouche-à-oreille. Même les légumes en parlent.',
  },
  {
    id: 'carnet', name: "Carnet d'adresses", branch: 1, max: 10, cost: (l) => 2 + l, req: 'bonneAdresse',
    show: (l) => `Hors ligne : ${12 + 2 * l} h, rendement ${60 + 4 * l} %`, desc: 'Des gens qui gardent la boutique quand je dors. Enfin, des gens.',
  },
  {
    id: 'oeilDeLynx', name: 'Œil de lynx', branch: 1, max: 10, cost: (l) => 2 + l, req: 'carnet',
    show: (l) => `Chance d'objet +${l * 25} %`, desc: 'Je repère le bon couteau à vingt mètres. Et le mauvais client aussi.',
  },
  {
    id: 'departRapide', name: 'Départ rapide', branch: 2, max: 10, cost: (l) => 2 + l,
    show: (l) => `Réouverture au stage ${1 + 2 * l}`, desc: 'On saute l’échauffement. Les carottes, je les connais par cœur.',
  },
  {
    id: 'gardeManger', name: 'Garde-manger', branch: 2, max: 10, cost: (l) => 1 + l, req: 'departRapide',
    show: (l) => `Ingrédients ×${(1 + 0.5 * l).toFixed(1)}`, desc: 'Des étagères. Des vraies. Avec des étiquettes.',
  },
  {
    id: 'coupDeFeu', name: 'Coup de feu', branch: 2, max: 20, cost: (l) => 2 + l, req: 'gardeManger',
    show: (l) => `Vitesse des coups +${l * 5} %`, desc: 'Le rush du soir, tous les soirs. On s’habitue. Non.',
  },
];

export const NODE_BY_ID = Object.fromEntries(NODES.map((n) => [n.id, n])) as Record<NodeId, StarNode>;

export type Tree = Partial<Record<NodeId, number>>;

export const lvl = (t: Tree, id: NodeId) => t[id] ?? 0;

/** Stage à atteindre pour gagner au moins une étoile. */
export const PRESTIGE_MIN_STAGE = 10;

/** Étoiles gagnées en fermant le restaurant, selon le stage atteint pendant la partie. */
export function starsFor(runBest: number): number {
  if (runBest < PRESTIGE_MIN_STAGE) return 0;
  return Math.floor(0.05 * (runBest - 5) ** 2.1);
}

export interface TreeEffects {
  atk: number;
  hp: number;
  coins: number;
  rate: number;
  offlineCapH: number;
  offlineEff: number;
  itemChance: number;
  ingredientMul: number;
  startStage: number;
  ruleSlots: number;
}

export function effects(t: Tree): TreeEffects {
  return {
    atk: 1 + 0.25 * lvl(t, 'miseEnPlace'),
    hp: 1 + 0.25 * lvl(t, 'fondDeSauce'),
    coins: 1 + 0.2 * lvl(t, 'bonneAdresse'),
    rate: 1 + 0.05 * lvl(t, 'coupDeFeu'),
    offlineCapH: 12 + 2 * lvl(t, 'carnet'),
    offlineEff: 0.6 + 0.04 * lvl(t, 'carnet'),
    itemChance: 1 + 0.25 * lvl(t, 'oeilDeLynx'),
    ingredientMul: 1 + 0.5 * lvl(t, 'gardeManger'),
    startStage: 1 + 2 * lvl(t, 'departRapide'),
    ruleSlots: lvl(t, 'regles'),
  };
}

export function canBuy(t: Tree, id: NodeId, stars: number): boolean {
  const n = NODE_BY_ID[id];
  const l = lvl(t, id);
  if (l >= n.max) return false;
  if (n.req && lvl(t, n.req) < 1) return false;
  return stars >= n.cost(l);
}

// --- Régions libérées (dans le monde en cours) --------------------------------
// `won` : caïds vaincus depuis la dernière Grande Tournée. Une région est libérée quand
// le boss de sa Passe en fait partie.

/** Caïds d'une région, dans l'ordre de ses 13 stages (le dernier est le boss). */
export const regionCaids = (region: number): string[] => REGIONS[region].families.map((f) => f.roster.caid.id);

export const regionBoss = (region: number): string => regionCaids(region)[REGION_LENGTH - 1];

export const worldFreed = (won: readonly string[]): boolean => REGIONS.every((r) => isRegionFree(r.index, won));

export type RegionStatus = 'libre' | 'cours' | 'verrou';

/** Une région s'ouvre quand la précédente est libérée (ou que la partie y est déjà). */
export function regionStatus(won: readonly string[], runBest: number, region: number): RegionStatus {
  if (isRegionFree(region, won)) return 'libre';
  if (region === 0 || isRegionFree(region - 1, won) || runBest >= firstStage(region)) return 'cours';
  return 'verrou';
}

/**
 * Stage où « Aller jouer » dépose Gaspard. La région où se trouve le front (`runBest`) :
 * on y retourne. Une région libérée : son premier stage, au tour le plus avancé atteint.
 * Sinon : le premier caïd pas encore vaincu.
 */
export function travelStage(won: readonly string[], runBest: number, region: number): number {
  if (regionOf(runBest).index === region) return runBest;
  const last = tourOf(runBest);
  const tour = firstStage(region, last) <= runBest ? last : Math.max(0, last - 1);
  const first = firstStage(region, tour);
  if (isRegionFree(region, won) || first > runBest) return first;
  const next = regionCaids(region).findIndex((id) => !won.includes(id));
  return first + Math.max(0, next);
}

// --- Grande Tournée ------------------------------------------------------------

export type PerkId = 'commis' | 'memoire' | 'casier' | 'habilleur' | 'consignes';

export interface Perk {
  id: PerkId;
  name: string;
  /** Ce que ça change, en clair. */
  effect: string;
  /** De la voix de Gaspard. */
  desc: string;
}

/** Secrets de maison : une toque d'or chacun. */
export const PERKS: Perk[] = [
  {
    id: 'commis', name: 'Le commis', effect: 'Achète tout seul les améliorations les moins chères.',
    desc: 'Il dépense mon argent à ma place. Enfin quelqu’un de qualifié.',
  },
  {
    id: 'memoire', name: 'La mémoire des mains', effect: 'Coups cuisinés, chaîne et emplacements survivent à la Tournée.',
    desc: 'Mes poignets n’oublient rien. Moi, si, mais eux non.',
  },
  {
    id: 'casier', name: 'Le casier cadenassé', effect: 'Le couteau porté part avec toi ; bridé au départ, il remonte avec les stages.',
    desc: 'Mon couteau voyage en cabine. Ne posez pas de questions.',
  },
  {
    id: 'habilleur', name: 'L’habilleur', effect: 'Enfile tout seul chaque objet meilleur que le tien.',
    desc: 'Il me change en pleine bagarre. Professionnel. Un peu gênant.',
  },
  {
    id: 'consignes', name: 'Les consignes de la maison', effect: 'Capacités rechargées 50 % plus vite, et une règle « si… alors… » offerte.',
    desc: 'Affichées dans toutes les cuisines. La mienne surtout.',
  },
];

export const PERK_IDS = PERKS.map((p) => p.id);

/** Toques d'or à dépenser : une par Grande Tournée, une par secret pris. */
export const toquesOf = (grands: number, perks: readonly PerkId[]): number => Math.max(0, grands - perks.length);

/** Renommée : chaque Grande Tournée ajoute +50 % d'attaque et de pièces. */
export const renownOf = (grands: number): number => 1 + 0.5 * grands;

/** « Les consignes de la maison » : vitesse de recharge des capacités. */
export const hasteOf = (perks: readonly PerkId[]): number => (perks.includes('consignes') ? 1.5 : 1);

/** Emplacements de règles : Carte du chef et « consignes de la maison » (3 au plus). */
export function ruleSlotsOf(tree: Tree, perks: readonly PerkId[]): number {
  return Math.min(3, lvl(tree, 'regles') + (perks.includes('consignes') ? 1 : 0));
}

/** Réouverture : « Départ rapide » ne saute jamais un bistrot pas encore libéré. */
export function restartStage(tree: Tree, won: readonly string[]): number {
  const s = effects(tree).startStage;
  return isRegionFree(0, won) ? s : Math.min(s, REGION_LENGTH);
}
