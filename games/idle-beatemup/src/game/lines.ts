// Répliques de Gaspard : désabusé, cynique, il tourne tout en blague.
// Rares, aux moments clés (DESIGN.md).

export const LINES = {
  bossStart: [
    'Bon. Un gros. On va faire ça proprement. Ou pas.',
    'Toi, tu finis en purée.',
    "Évidemment qu'il a des chevalières.",
  ],
  failure: [
    'Bon. Je note : la carotte, ça mord.',
    'Je recule. Stratégiquement. Avec dignité. Presque.',
    "Personne n'a rien vu. On recommence.",
    "Pas mon jour. Pas ma semaine. Pas ma carrière, peut-être.",
  ],
  stageClear: [
    'Trois étoiles au guide. Pour la violence.',
    'Stage nettoyé. Le plan de travail, par contre…',
    'Et dire que je voulais juste faire un velouté.',
  ],
  kill: ['Julienne. Comme le surnom.', 'Trop cuit.', 'Suivant.', 'Ça, ça part en garniture.'],
  farm: ["On va s'entraîner sur les petits. Personne ne juge.", 'Échauffement. Encore.'],
};

export function pick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}
