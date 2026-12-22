// Talents, par héros : trois spécialisations qui changent la façon de jouer (effets
// branchés dans combat.ts). Points gagnés à la première victoire sur chaque caïd et à
// des paliers de maîtrise ; redistribution gratuite, conservés à la fermeture.
// Ils ne sont pas payés en étoiles : la Carte du chef (prestige.ts) est à part.

import type { HeroId } from '../content/cosmetics';
import { masteryOf, type MasteryXp } from './mastery';
import type { AttackMove } from './moves';

export type TalentId =
  | 'desossage' | 'trancheNette' | 'billot' | 'decoupe' | 'aiguise' | 'coupBillot'
  | 'poignet' | 'entaille' | 'eventail' | 'serie' | 'tourDeMain' | 'milleTranches'
  | 'cuir' | 'teteDure' | 'belier' | 'sonne' | 'souffle' | 'videur';

export interface Talent {
  id: TalentId;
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
  brokenGuard: 0.75,
  heavyCritMul: 0.25,
  billotBonus: 1.1,
  cleave: 0.3, // découpe en chaîne : part des dégâts sur le voisin
  notchBonus: 0.05,
  notchMax: 2,
  billotEvery: 3,
  billotMult: 1.15,
  billotStun: 1,
  quickRate: 1.06,
  cutBonus: 0.02,
  cutMax: 3,
  fanReach: 1.1,
  window: 4,
  seriesBonus: 0.03,
  seriesMax: 3,
  hasten: 1,
  slicesEvery: 3,
  slicesDmg: 0.25,
  /** Part des dégâts sur une cible gagnée par « En éventail » ou « Bélier ». */
  extraTarget: 0.2,
  leatherReduc: 0.2,
  leatherS: 3,
  headStun: 0.15,
  headStunS: 0.8,
  ramDmg: 1.25,
  dazed: 1.18,
  breathHeal: 0.02,
  bouncerHp: 0.3,
  bouncerStun: 2,
};

const t = (id: TalentId, name: string, effect: string, quip: string, major = false): Talent => ({ id, name, effect, quip, cost: major ? 3 : 1, major });

const GASPARD: Branch[] = [
  {
    id: 'boucher', name: 'Boucher', color: '#e2503a', pitch: 'Coups lourds, gardes brisées, gros critiques.',
    talents: [
      t('desossage', 'Désossage', 'Un coup lourd sur un costaud ou un caïd fend sa garde 3 s : les autres coups y perdent bien moins.', 'Il y a toujours un os. Il suffit de taper dessus.'),
      t('trancheNette', 'Tranche nette', 'Les critiques des coups lourds font ×0,25 de plus.', 'Propre. Net. Définitif.'),
      t('billot', 'Sur le billot', 'Coups lourds : +10 % sur un ennemi étourdi ou à garde fendue.', 'Ne bouge plus. Voilà. Merci.'),
      t('decoupe', 'Découpe en chaîne', 'Un KO au coup lourd envoie 30 % des dégâts sur le voisin.', 'Les éclats, c’est offert par la maison.'),
      t('aiguise', 'Coup de fusil', 'Chaque coup non lourd aiguise la lame (2 crans) : +5 % par cran au coup lourd suivant.', 'Trois allers, trois retours. Ça calme.'),
      t('coupBillot', 'Le grand billot', 'Un coup lourd sur trois frappe ×1,15, ignore la garde et étourdit 1 s.', 'Le plat de résistance. Surtout pour eux.', true),
    ],
  },
  {
    id: 'emincer', name: 'Émincer', color: '#4fb8a0', pitch: 'Coups rapides, multi-impacts, synergies en série.',
    talents: [
      t('poignet', 'Poignet souple', 'Les coups rapides s’enchaînent 6 % plus vite.', 'Vingt kilos d’oignons par jour, ça muscle.'),
      t('entaille', 'Entailles', 'Chaque impact rapide entaille la cible : +2 % des coups rapides sur elle, 3 fois au plus.', 'Un légume déjà ouvert coopère mieux.'),
      t('eventail', 'En éventail', 'Les coups rapides portent 10 % plus loin et effleurent une cible de plus (20 % des dégâts).', 'Disposés en éventail. Comme à la carte.'),
      t('serie', 'Sans temps mort', 'Fenêtre de synergie de 4 s ; chaque synergie d’affilée ajoute +3 % (3 fois au plus).', 'On ne pose pas le couteau entre deux échalotes.'),
      t('tourDeMain', 'Tour de main', 'Chaque synergie avance la recharge des capacités d’une seconde.', 'Plus je coupe, plus vite le café arrive.'),
      t('milleTranches', 'Mille tranches', 'Toutes les 3 synergies : une volée de lames (0,25 × attaque) sur tout ce qui est à 4 m.', 'Julienne. Pour tout le monde.', true),
    ],
  },
  {
    id: 'bagarreur', name: 'Bagarreur', color: '#e0a32e', pitch: 'Corps à corps, charge, étourdissement, encaissement.',
    talents: [
      t('cuir', 'Cuir épais', 'Après un coup de corps, dégâts reçus −20 % pendant 3 s.', 'La plonge endurcit. Surtout les avant-bras.'),
      t('teteDure', 'Tête dure', 'Les coups de corps ont 15 % de chances d’étourdir 0,8 s.', 'Le front, cet ustensile oublié.'),
      t('belier', 'Bélier', 'Les charges font 25 % de plus et balaient toute la ligne (20 % des dégâts au-delà des cibles normales).', 'Chaud devant. Vraiment devant.'),
      t('sonne', 'Sonné, servi', 'Les ennemis étourdis prennent +18 % de tous les coups.', 'On ne tire pas sur une ambulance. On la tranche.'),
      t('souffle', 'Second souffle', 'Étourdir rend 2 % des PV.', 'Leur sieste, c’est ma pause.'),
      t('videur', 'Videur', 'Une fois par stage, un coup fatal te laisse debout à 30 % des PV et sonne tout le monde 2 s.', 'La fermeture, c’est moi qui l’annonce.', true),
    ],
  },
];

export const TALENT_TREES: Record<HeroId, Branch[]> = { gaspard: GASPARD, iris: [] };

export const talentsOf = (hero: HeroId): Talent[] => TALENT_TREES[hero].flatMap((b) => b.talents);

export const TALENT_BY_ID = Object.fromEntries(talentsOf('gaspard').map((x) => [x.id, x])) as Record<TalentId, Talent>;

// --- Points -------------------------------------------------------------------

/** Somme des niveaux de maîtrise gagnés (tous coups connus) donnant un point. */
export const MASTERY_POINTS = [4, 10, 18, 28, 40, 55];

export function masteryLevels(moves: readonly AttackMove[], mastery: MasteryXp): number {
  return moves.reduce((n, m) => n + masteryOf(mastery[m] ?? 0).level - 1, 0);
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

export function costOf(ids: readonly TalentId[]): number {
  return ids.reduce((n, id) => n + (TALENT_BY_ID[id]?.cost ?? 0), 0);
}

/** `caids` : nombre de caïds différents déjà battus. */
export function pointsFor(caids: number, moves: readonly AttackMove[], mastery: MasteryXp, taken: readonly TalentId[]): Points {
  const levels = masteryLevels(moves, mastery);
  const fromMastery = MASTERY_POINTS.filter((p) => levels >= p).length;
  const total = caids + fromMastery;
  const spent = costOf(taken);
  return { total, spent, free: total - spent, fromCaids: caids, fromMastery, levels, next: MASTERY_POINTS.find((p) => levels < p) ?? 0 };
}

/** Ne garde que des talents connus, sans doublon, avec leurs prérequis et dans le budget. */
export function validTalents(ids: readonly unknown[], budget: number, hero: HeroId = 'gaspard'): TalentId[] {
  const out: TalentId[] = [];
  let left = budget;
  for (const b of TALENT_TREES[hero]) {
    for (const x of b.talents) {
      if (!ids.includes(x.id) || x.cost > left) break;
      out.push(x.id);
      left -= x.cost;
    }
  }
  return out;
}

export type TalentState = 'pris' | 'libre' | 'cher' | 'bloque';

export function talentState(id: TalentId, taken: readonly TalentId[], free: number, hero: HeroId = 'gaspard'): TalentState {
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
export function removeTalent(id: TalentId, taken: readonly TalentId[], hero: HeroId = 'gaspard'): TalentId[] {
  for (const b of TALENT_TREES[hero]) {
    const i = b.talents.findIndex((x) => x.id === id);
    if (i < 0) continue;
    const gone = new Set(b.talents.slice(i).map((x) => x.id));
    return taken.filter((x) => !gone.has(x));
  }
  return [...taken];
}
