// Talents, par héros : trois spécialisations qui changent la façon de jouer (effets
// branchés dans combat.ts). Points gagnés à la première victoire sur chaque caïd et à
// des paliers de maîtrise ; redistribution gratuite, conservés à la fermeture.
// Ils ne sont pas payés en étoiles : la Carte du chef (prestige.ts) est à part.

import type { HeroId } from '../content/cosmetics';
import { IRIS_TALENTS, type IrisTalentId } from './talents-iris';
import { masteryOf, type MasteryXp } from './mastery';
import { fmt } from './economy';

export type TalentId =
  | 'desossage' | 'trancheNette' | 'billot' | 'decoupe' | 'aiguise' | 'coupBillot'
  | 'poignet' | 'entaille' | 'eventail' | 'serie' | 'tourDeMain' | 'milleTranches'
  | 'cuir' | 'teteDure' | 'belier' | 'sonne' | 'souffle' | 'videur';

export type AnyTalentId = TalentId | IrisTalentId;

export interface Talent {
  id: AnyTalentId;
  name: string;
  /** Ce que ça fait, en jeu. */
  effect: string;
  /** De la voix du héros. */
  quip: string;
  cost: number;
  major?: boolean;
}

export interface Branch {
  id: string;
  name: string;
  pitch: string;
  color: string;
  /** Dans l'ordre : chaque talent demande le précédent. Le dernier est le majeur. */
  talents: Talent[];
}

/** Réglages chiffrés, lus par combat.ts : un seul endroit à retoucher. */
export const T = {
  brokenS: 3, // désossage : durée de la garde brisée
  /** Garde fendue : part de la réduction qui reste aux coups non lourds. */
  brokenGuard: 0.85,
  heavyCritMul: 0.2,
  billotBonus: 1.08,
  cleave: 0.25, // découpe en chaîne : part des dégâts sur le voisin
  notchBonus: 0.04,
  notchMax: 2,
  billotEvery: 3,
  billotMult: 1.1,
  billotStun: 1,
  quickRate: 1.05,
  cutBonus: 0.015,
  cutMax: 3,
  fanReach: 1.1,
  window: 4,
  seriesBonus: 0.02,
  seriesMax: 3,
  hasten: 1,
  slicesEvery: 3,
  slicesDmg: 0.2,
  /** Part des dégâts sur une cible gagnée par « En éventail » ou « Bélier ». */
  extraTarget: 0.12,
  leatherReduc: 0.2,
  leatherBase: 0.08,
  leatherS: 3,
  /** Tête dure : un coup sur `headEvery` étourdit (un coup de corps compte double). */
  headEvery: 6,
  headStunS: 0.8,
  ramDmg: 1.15,
  dazed: 1.1,
  /** Soins, en secondes de Récupération. */
  breathS: 2,
  bouncerS: 40,
  bouncerStun: 2,
};

const t = (id: TalentId, name: string, effect: string, quip: string, major = false): Talent => ({ id, name, effect, quip, cost: major ? 3 : 1, major });

const GASPARD: Branch[] = [
  {
    id: 'boucher', name: 'Boucher', color: '#e2503a', pitch: 'Coups lourds, gardes brisées, gros critiques.',
    talents: [
      t('desossage', 'Désossage', 'Un coup lourd sur un costaud ou un caïd fend sa garde 3 s : les autres coups y perdent bien moins.', 'Il y a toujours un os. Il suffit de taper dessus.'),
      t('trancheNette', 'Tranche nette', 'Les critiques des coups lourds font ×0,2 de plus.', 'Propre. Net. Définitif.'),
      t('billot', 'Sur le billot', 'Coups lourds : +8 % sur un ennemi étourdi ou à garde fendue.', 'Ne bouge plus. Voilà. Merci.'),
      t('decoupe', 'Découpe en chaîne', 'Un KO au coup lourd envoie 25 % des dégâts sur le voisin.', 'Les éclats, c’est offert par la maison.'),
      t('aiguise', 'Coup de fusil', 'Chaque coup non lourd aiguise la lame (2 crans) : +4 % par cran au coup lourd suivant.', 'Trois allers, trois retours. Ça calme.'),
      t('coupBillot', 'Le grand billot', 'Un coup lourd sur trois frappe ×1,1, ignore la garde et étourdit 1 s.', 'Le plat de résistance. Surtout pour eux.', true),
    ],
  },
  {
    id: 'emincer', name: 'Émincer', color: '#4fb8a0', pitch: 'Coups rapides, multi-impacts, synergies en série.',
    talents: [
      t('poignet', 'Poignet souple', 'Les coups rapides s’enchaînent 5 % plus vite.', 'Vingt kilos d’oignons par jour, ça muscle.'),
      t('entaille', 'Entailles', 'Chaque impact rapide entaille la cible : +1,5 % des coups rapides sur elle, 3 fois au plus.', 'Un légume déjà ouvert coopère mieux.'),
      t('eventail', 'En éventail', 'Les coups rapides portent 10 % plus loin et effleurent une cible de plus (12 % des dégâts).', 'Disposés en éventail. Comme à la carte.'),
      t('serie', 'Sans temps mort', 'Fenêtre de synergie de 4 s ; chaque synergie d’affilée ajoute +2 % (3 fois au plus).', 'On ne pose pas le couteau entre deux échalotes.'),
      t('tourDeMain', 'Tour de main', 'Chaque synergie avance la recharge des capacités d’une seconde.', 'Plus je coupe, plus vite le café arrive.'),
      t('milleTranches', 'Mille tranches', 'Toutes les 3 synergies : une volée de lames (0,2 × attaque) sur tout ce qui est à 4 m.', 'Julienne. Pour tout le monde.', true),
    ],
  },
  {
    id: 'bagarreur', name: 'Bagarreur', color: '#e0a32e', pitch: 'Corps à corps, charge, étourdissement, encaissement.',
    talents: [
      t('cuir', 'Cuir épais', 'Dégâts reçus −8 % en permanence, −20 % pendant 3 s après un coup de corps.', 'La plonge endurcit. Surtout les avant-bras.'),
      t('teteDure', 'Tête dure', 'Un coup sur six, quel qu’il soit, étourdit 0,8 s (un coup de corps compte double).', 'Le front, cet ustensile oublié.'),
      t('belier', 'Bélier', 'Les charges font 15 % de plus et balaient toute la ligne (12 % des dégâts au-delà des cibles normales).', 'Chaud devant. Vraiment devant.'),
      t('sonne', 'Sonné, servi', 'Les ennemis étourdis prennent +10 % de tous les coups.', 'On ne tire pas sur une ambulance. On la tranche.'),
      t('souffle', 'Second souffle', 'Étourdir rend {2} PV (2 s de Récupération).', 'Leur sieste, c’est ma pause.'),
      t('videur', 'Videur', 'Une fois par stage, un coup fatal te laisse debout avec {40} PV (40 s de Récupération) et sonne tout le monde 2 s.', 'La fermeture, c’est moi qui l’annonce.', true),
    ],
  },
];

export const TALENT_TREES: Record<HeroId, Branch[]> = { gaspard: GASPARD, iris: IRIS_TALENTS };

export const talentsOf = (hero: HeroId): Talent[] => TALENT_TREES[hero].flatMap((b) => b.talents);

export const TALENT_BY_ID = Object.fromEntries([...talentsOf('gaspard'), ...talentsOf('iris')].map((x) => [x.id, x])) as Record<AnyTalentId, Talent>;

/** Texte d'un talent : `{n}` devient les PV rendus par n secondes de Récupération. */
export const effectText = (x: Talent, regen: number): string =>
  x.effect.replace(/\{(\d+)\}/g, (_, s) => fmt(Math.max(1, Math.round(regen * Number(s)))));

// --- Points -------------------------------------------------------------------

/** Somme des niveaux de maîtrise gagnés (tous coups connus) donnant un point. */
export const MASTERY_POINTS = [4, 10, 18, 28, 40, 55];

/** `moves` et `mastery` : les coups de Gaspard, ou les sauces d'Iris. */
export function masteryLevels(moves: readonly string[], mastery: MasteryXp | Partial<Record<string, number>>): number {
  // Toute la maîtrise acquise compte, même d'un coup à recuisiner (Grande Tournée).
  const xp = mastery as Partial<Record<string, number>>;
  const all = new Set<string>([...moves, ...Object.keys(xp)]);
  return [...all].reduce((n, m) => n + masteryOf(xp[m] ?? 0).level - 1, 0);
}

export interface Points {
  total: number;
  spent: number;
  free: number;
  fromCaids: number;
  fromMastery: number;
  /** Niveaux gagnés et palier suivant (0 : plus de palier). */
  levels: number;
  next: number;
}

export function costOf(ids: readonly AnyTalentId[]): number {
  return ids.reduce((n, id) => n + (TALENT_BY_ID[id]?.cost ?? 0), 0);
}

/** `caids` : nombre de caïds différents déjà battus. */
export function pointsFor(caids: number, moves: readonly string[], mastery: MasteryXp | Partial<Record<string, number>>, taken: readonly AnyTalentId[]): Points {
  const levels = masteryLevels(moves, mastery);
  const fromMastery = MASTERY_POINTS.filter((p) => levels >= p).length;
  const total = caids + fromMastery;
  const spent = costOf(taken);
  return { total, spent, free: total - spent, fromCaids: caids, fromMastery, levels, next: MASTERY_POINTS.find((p) => levels < p) ?? 0 };
}

/** Ne garde que des talents connus, sans doublon, avec leurs prérequis et dans le budget. */
export function validTalents<T extends AnyTalentId = TalentId>(ids: readonly unknown[], budget: number, hero: HeroId = 'gaspard'): T[] {
  const out: T[] = [];
  let left = budget;
  for (const b of TALENT_TREES[hero]) {
    for (const x of b.talents) {
      if (!ids.includes(x.id) || x.cost > left) break;
      out.push(x.id as T);
      left -= x.cost;
    }
  }
  return out;
}

export type TalentState = 'pris' | 'libre' | 'cher' | 'bloque';

export function talentState(id: AnyTalentId, taken: readonly AnyTalentId[], free: number, hero: HeroId = 'gaspard'): TalentState {
  if (taken.includes(id)) return 'pris';
  for (const b of TALENT_TREES[hero]) {
    const i = b.talents.findIndex((x) => x.id === id);
    if (i < 0) continue;
    if (i > 0 && !taken.includes(b.talents[i - 1].id)) return 'bloque';
    return b.talents[i].cost <= free ? 'libre' : 'cher';
  }
  return 'bloque';
}

/** Retire un talent et tous ceux qui en dépendent (gratuit). */
export function removeTalent<T extends AnyTalentId>(id: AnyTalentId, taken: readonly T[], hero: HeroId = 'gaspard'): T[] {
  for (const b of TALENT_TREES[hero]) {
    const i = b.talents.findIndex((x) => x.id === id);
    if (i < 0) continue;
    const gone = new Set(b.talents.slice(i).map((x) => x.id));
    return taken.filter((x) => !gone.has(x));
  }
  return [...taken];
}
