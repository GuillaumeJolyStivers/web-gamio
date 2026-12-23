// Talents d'Iris : Pyromane, Acidulée, Liante. Même format que talents.ts, mêmes points
// (un par caïd différent battu, plus les paliers de maîtrise de SES sauces), coût 1 ou 3
// (majeur), chaque talent demande le précédent. Les effets sont déjà écrits dans
// reactions.ts et iris.ts, qui lisent l'ensemble `talents`.
//
// Comment brancher
// ----------------
// talents.ts : élargir `TalentId` en `TalentId | IrisTalentId` (ou rendre `Talent` et
// `Branch` génériques), mettre `TALENT_TREES.iris = IRIS_TALENTS`, et construire
// `TALENT_BY_ID` sur les deux héros. `validTalents`, `talentState` et `removeTalent`
// prennent déjà le héros en argument ; `costOf` et `pointsFor` suivent `TALENT_BY_ID`.
// `effectText(x, regen)` marche tel quel pour les `{n}` (PV fixes).

export type IrisTalentId =
  | 'meche' | 'braise' | 'caramelCroquant' | 'sucreFlambe' | 'retourFlamme' | 'grandFlambage'
  | 'decapant' | 'zeste' | 'bulles' | 'levain' | 'marinadeExpress' | 'geyser'
  | 'nappe' | 'goutez' | 'filet' | 'onctueuse' | 'tandem' | 'liaison';

export interface IrisTalent {
  id: IrisTalentId;
  name: string;
  effect: string;
  quip: string;
  cost: number;
  major?: boolean;
}

export interface IrisBranch {
  id: string;
  name: string;
  pitch: string;
  color: string;
  talents: IrisTalent[];
}

/** Réglages chiffrés des talents. */
export const IT = {
  mecheSpread: 1, // voisins en plus pour l'huile pimentée
  braiseBurn: 1.7, // toutes les brûlures d'Iris
  braiseStack: 0.8, // braise : intensité en plus par tir de piquante sur un feu
  croquantMul: 1.4, // casse du caramel
  acideDmg: 1.7, // décapant : jets d'acide
  zesteSplash: 0.7,
  zesteR: 1.6,
  bullesDmg: 1.5,
  expressTaken: 0.08,
  nappeDmg: 1.2,
  goutezDmg: 1.08,
  onctueuseDmg: 1.8,
  braiseMax: 2,
  flambeDps: 0.3,
  quickShot: 0.5, // retour de flamme : durée du tir suivant
  flambageEvery: 3,
  flambageDmg: 1.3,
  decapantKeep: 0.3,
  decapantNotches: 2,
  bullesS: 1.5,
  geyserDelay: 0.8,
  geyserMul: 0.45,
  nappeR: 1.6,
  /** Soins en secondes de Récupération. */
  goutezS: 1,
  goutezCd: 4,
  filetHp: 0.35,
  filetCd: 20,
  onctueuseMore: 2,
  onctueuseDur: 1.5,
  tandem: 0.5,
};

const t = (id: IrisTalentId, name: string, effect: string, quip: string, major = false): IrisTalent => ({ id, name, effect, quip, cost: major ? 3 : 1, major });

export const IRIS_TALENTS: IrisBranch[] = [
  {
    id: 'pyromane', name: 'Pyromane', color: '#ff6a1f', pitch: 'Le feu se propage et le caramel vole en éclats.',
    talents: [
      t('meche', 'Mèche courte', 'L’huile pimentée gagne un voisin de plus, et le feu d’un ennemi qui tombe saute sur le plus proche.', 'La flamme ne meurt pas. Elle déménage.'),
      t('braise', 'Braise tenace', 'Brûlures +70 %. Tirer piquante sur un ennemi déjà en feu les attise : +80 % par tir (2 fois au plus).', 'Une deuxième dose. Pour la science.'),
      t('caramelCroquant', 'Caramel croquant', 'Le caramel casse aussi sur un coup critique de Gaspard, même léger, et sa casse fait 40 % de plus.', 'Cent soixante-dix degrés : cassant. Exactement.'),
      t('sucreFlambe', 'Sucre flambé', 'Les éclats de caramel mettent le feu aux voisins.', 'Des éclats chauds. Tout le monde en aura !'),
      t('retourFlamme', 'Retour de flamme', 'Après une huile pimentée ou une caramélisation, le tir suivant part deux fois plus vite.', 'Je suis inspirée. Ne me parlez pas.'),
      t('grandFlambage', 'Grand flambage', 'Toutes les 3 réactions de feu, tous les ennemis en feu s’embrasent d’un coup (1,3 × attaque).', 'Flambage général. J’ai prévenu. Dans ma tête.', true),
    ],
  },
  {
    id: 'acidulee', name: 'Acidulée', color: '#b7d92a', pitch: 'Corrosion, carapaces, effervescences en chaîne.',
    talents: [
      t('decapant', 'Décapant', 'Jets d’acide +70 %. La corrosion fait fondre 70 % de la garde et retire 2 crans de carapace au lieu d’un.', 'Ce n’est pas du détartrant. Presque.'),
      t('zeste', 'Zeste qui gicle', 'Chaque jet d’acide éclabousse un voisin (70 %). Un ennemi corrodé qui tombe corrode ses deux voisins.', 'Un zeste partout, justice nulle part.'),
      t('bulles', 'Bulles partout', 'Effervescence +50 %, et tous ceux qu’elle touche flottent 1,5 s (sauf les caïds).', 'Regarde-les flotter. Archimède serait ému.'),
      t('levain', 'Levain', 'Après une effervescence, la cible reste couverte de mousse : le prochain tir d’acide relance.', 'Une base mère. Je l’ai appelée Josette.'),
      t('marinadeExpress', 'Marinade express', 'La marinade a son plein effet même dans l’ordre inverse, et attendrit 8 points de plus.', 'Vingt-quatre heures en une seconde. Ne me demandez pas.'),
      t('geyser', 'Geyser', 'Chaque effervescence recommence 0,8 s plus tard, à 45 % de puissance.', 'Deuxième service de mousse !', true),
    ],
  },
  {
    id: 'liante', name: 'Liante', color: '#9a5cd0', pitch: 'Contrôle, émulsions et coups de main à Gaspard.',
    talents: [
      t('nappe', 'Nappe d’huile', 'Un ennemi qui tombe se fait mal (1,2 × attaque) et éclabousse : ses voisins à 1,6 m deviennent glissants.', 'Effet domino. En beurre.'),
      t('goutez', 'Goûte-moi ça', 'Les coups de Gaspard sur un ennemi saucé font +8 % et lui rendent {1} PV (toutes les 4 s au plus).', 'Gaspard ! C’est nourrissant ! Probablement !'),
      t('filet', 'Filet de secours', 'Gaspard sous 35 % des PV : Iris noie ses assaillants de mousse (toutes les 20 s).', 'Plan B comme bicarbonate.'),
      t('onctueuse', 'Émulsion onctueuse', 'L’émulsion atteint deux voisins de plus, dure moitié plus longtemps et frappe 80 % plus fort.', 'Plus stable qu’une vinaigrette. Plus stable que moi.'),
      t('tandem', 'Tandem', 'Chaque réaction avance d’une demi-seconde les capacités des deux cuistots.', 'On forme un excellent mélange. Ne fais pas cette tête.'),
      t('liaison', 'Liaison parfaite', 'Une réaction sur deux ne consomme que la première sauce : la seconde reste et peut réagir à son tour.', 'Une liaison qui tient. Du jamais vu depuis la béarnaise.', true),
    ],
  },
];

export const IRIS_TALENT_BY_ID = Object.fromEntries(IRIS_TALENTS.flatMap((b) => b.talents).map((x) => [x.id, x])) as Record<IrisTalentId, IrisTalent>;
