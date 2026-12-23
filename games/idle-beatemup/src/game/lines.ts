// Répliques de Gaspard, dans le ton choisi au Vestiaire. Il tourne tout en blague,
// sur la nourriture et sur sa soirée, jamais sur les gens. Rares, aux moments clés.

export type Tone = 'las' | 'sarcastique' | 'taiseux';

export interface ToneLines {
  bossStart: string[];
  failure: string[];
  stageClear: string[];
  kill: string[];
  farm: string[];
  /** Au lancement d'une capacité ; vide : les répliques de la capacité. */
  ability: string[];
  prestige: string[];
  /** Les répliques propres à chaque caïd s'ajoutent à `bossStart`. */
  family: boolean;
  /** Fréquence des répliques sur un KO, par rapport au ton las. */
  chatter: number;
}

export const TONES: Record<Tone, { name: string; desc: string; sample: string }> = {
  las: { name: 'Las', desc: 'Le Gaspard d’origine : il en a vu d’autres.', sample: 'Et dire que je voulais juste faire un velouté.' },
  sarcastique: { name: 'Sarcastique', desc: 'La critique gastronomique, en pleine bagarre.', sample: 'Deux étoiles. La cuisson est ratée.' },
  taiseux: { name: 'Taiseux', desc: 'Presque muet. Le couteau parle.', sample: 'Hm.' },
};

export const TONE_IDS = Object.keys(TONES) as Tone[];

export const LINES: Record<Tone, ToneLines> = {
  las: {
    bossStart: ['Bon. Un gros. On va faire ça proprement. Ou pas.', 'Toi, tu finis en purée.', "Évidemment qu'il a des chevalières."],
    failure: [
      'Bon. Je note : la carotte, ça mord.',
      'Je recule. Stratégiquement. Avec dignité. Presque.',
      "Personne n'a rien vu. On recommence.",
      "Pas mon jour. Pas ma semaine. Pas ma carrière, peut-être.",
    ],
    stageClear: ['Trois étoiles au guide. Pour la violence.', 'Stage nettoyé. Le plan de travail, par contre…', 'Et dire que je voulais juste faire un velouté.'],
    kill: ['Julienne. Comme le surnom.', 'Trop cuit.', 'Suivant.', 'Ça, ça part en garniture.'],
    farm: ["On va s'entraîner sur les petits. Personne ne juge.", 'Échauffement. Encore.'],
    ability: [],
    prestige: ['On ferme. On nettoie. On rouvre. Plus fort. Et plus fatigué.', 'Fermeture exceptionnelle. Comme tous les soirs.', 'Demain, on recommence. Les carottes aussi, apparemment.'],
    family: true,
    chatter: 1,
  },
  sarcastique: {
    bossStart: [
      'Oh, un plat signature. Voyons ça. De très près.',
      'Quelle présentation. Dommage pour le dressage.',
      'Un chef-d’œuvre. Je vais le déstructurer.',
      'Portion généreuse. Il va falloir un doggy bag.',
    ],
    failure: [
      'Bravo, moi. Battu par une garniture.',
      'Excellent. La salade a gagné. La salade.',
      'Magnifique repli. On le mettra à la carte.',
      'Tout se passe comme prévu. Par eux.',
    ],
    stageClear: ['Deux étoiles. La cuisson est ratée.', 'Service terminé. Aucun rappel, quelle surprise.', 'Fraîcheur douteuse. Résistance aussi.'],
    kill: ['Al dente. Enfin, à la dent.', 'Assaisonnement : moi.', 'Fané avant l’heure.', 'En papillote, la prochaine fois.', 'Ça manquait de sel.'],
    farm: ['Répétons nos gammes sur les épluchures.', 'Retour au commis. Très flatteur.'],
    ability: ['Accroche-toi à ta peau.', 'Supplément maison.', 'Celui-là n’est pas au menu.'],
    prestige: ['On ferme « pour travaux ». Les travaux, c’est moi.', 'Nouvelle carte. Mêmes légumes, hélas.', 'Réouverture. Quel suspense insoutenable.'],
    family: false,
    chatter: 1.6,
  },
  taiseux: {
    bossStart: ['…', 'Bon.', 'Hm.'],
    failure: ['Hm.', '…Bon.', 'Raté.'],
    stageClear: ['Propre.', '…', 'Voilà.'],
    kill: ['…', 'Hm.', 'Cuit.'],
    farm: ['Encore.'],
    ability: ['Chaud.', '…'],
    prestige: ['On rouvre.', '…Bon. Rebelote.'],
    family: false,
    chatter: 0.4,
  },
};

export function pick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}
