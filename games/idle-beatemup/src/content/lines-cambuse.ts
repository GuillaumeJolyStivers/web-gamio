// Blagues de la Cambuse (CARAIBES.md, section 6) : répliques de Gaspard et d'Iris, leurs
// dialogues et les cuisiniers pirates au passe-plat. Les panneaux du décor et les
// descriptions d'objets vivent avec les décors et les objets.

import type { Talk } from './lines-iris';

export const GASPARD_CAMBUSE = {
  stage: [
    'Des pirates en cuisine. Au moins, eux, ils assument de voler dans les caisses.',
    'Le chef a un crochet. Pratique pour les casseroles. Moins pour la vaisselle.',
    'Ils ont un trésor. C’est la recette des accras. Ils refusent de la donner.',
    '« Tout le monde sur le pont », qu’ils disent. Le pont, c’est la terrasse.',
    'Le second m’appelle moussaillon. Je l’appelle la note.',
    'Enterrer un trésor, d’accord. Enterrer les couverts propres, non.',
    'Sur la carte, une croix rouge. J’ai creusé : c’était le bac à graisse.',
    'Une bouteille à la mer. Dedans, une réclamation pour la cuisson.',
    'La plage. Enfin des vacances. Ah non, un caïd.',
    'Du sable dans la brunoise. Ça croustille. Ça ne devrait pas.',
    'Il fait trente-quatre degrés et je porte une veste croisée. C’est ça, le professionnalisme.',
  ],
  avance: ['Cap sur le stage suivant. Je dis « cap », maintenant. Au secours.'],
  mutinerie: [
    'Une mutinerie. Enfin des employés qui font quelque chose.',
    'Partage du butin : une part pour toi, une part pour toi, et la vaisselle pour moi.',
  ],
  butin: ['Ne ramasse rien par terre, disait ma mère. Elle n’avait pas vu les prix.'],
  perroquet: ['Un perroquet qui répète les ordres. Le seul commis qui m’ait écouté.'],
  canon: ['Ils tirent au canon avec des noix de coco. Au moins c’est de saison.'],
  echec: [
    'Recul stratégique. Chez les marins, on appelle ça virer de bord. C’est plus chic.',
    'Coulé par un beignet. Ne l’écrivez pas dans le livre de bord.',
    'Échoué. Comme le restaurant.',
    'Terre en vue. C’est moi qui suis dessus, à plat ventre.',
  ],
};

/** Iris, au fil du service ; certaines attendent leur famille. */
export const IRIS_CAMBUSE: { text: string; famille?: number }[] = [
  { text: 'Le sel conserve les marins, la morue et mes notes. Surtout la morue.', famille: 0 },
  { text: 'La sauce chien ne contient pas de chien. Je vérifie à chaque fois.' },
  { text: 'J’ai demandé du rhum pour une expérience. On m’a répondu : « en cuisine seulement ». C’est une cuisine !' },
  { text: 'Fumée, sel, temps : la conservation sans frigo. Les pirates ont inventé ma paillasse.', famille: 9 },
  { text: 'Le manioc amer contient du cyanure. Personne ne lèche la râpe.', famille: 4 },
  { text: 'Une carte au trésor ? Moi j’ai une table de dosage. Elle rapporte plus.' },
  { text: 'Sorbetière à manivelle. Je tourne, tu protèges la manivelle.', famille: 11 },
];

export const IRIS_PERROQUET = 'Le perroquet connaît déjà « capsaïcine ». Je suis si fière.';

const i = (text: string) => ({ who: 'iris' as const, text });
const g = (text: string) => ({ who: 'gaspard' as const, text });

export const ARRIVEE_CAMBUSE: Talk = [i('Tu as le mal de mer ?'), g('On est à terre. J’ai le mal de service.')];

export const DIALOGUES_CAMBUSE: { talk: Talk; famille?: number }[] = [
  { talk: [i('Je peux avoir un cache-œil ?'), g('Tu as des lunettes.'), i('Un cache-lunette, alors.')] },
  { talk: [g('Ne touche pas au coffre.'), i('C’est le bac à épluchures.'), g('Alors touche-le. Vide-le.')] },
  { talk: [i('« Sabord », c’est le nom d’une fenêtre pour canon.'), g('Ici c’est le passe-plat. Même danger.')], famille: 2 },
  { talk: [i('Il faut combien de temps pour dessaler une morue ?'), g('Une nuit.'), i('Et un pirate ?'), g('Essaie avec le savon.')], famille: 0 },
];

/** Têtes au passe-plat, rares. */
export const CUISINIERS = [
  'Capitaine ! Les accras ont pris la barre !',
  'J’ai navigué trente ans. Jamais vu une christophine aussi vexée.',
  'Le plongeur a sauté. Pas à la mer. Il a démissionné.',
  'Chef, on hisse le pavillon blanc ? — Non, c’est la nappe. Elle est propre.',
];
