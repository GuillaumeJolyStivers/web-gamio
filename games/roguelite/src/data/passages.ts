import type { ZoneId } from './zones';
import { feature } from '../core/features';

// Passages entre zones (v2.0, drapeau « monde ») : la première fois qu'un opérateur termine
// les 25 étages d'une zone, il est extrait automatiquement et une courte scène explique,
// archives à l'appui, pourquoi le Berceau l'envoie plus loin.

export interface Passage {
  from: ZoneId;
  to: ZoneId | null;
  title: string;
  /** Répliques : [locuteur, texte]. */
  lines: [string, string][];
}

export const PASSAGES: Passage[] = [
  {
    from: 'station', to: 'colonie', title: 'Cap sur Thessa-IV',
    lines: [
      ['varn', 'ARCHIVE est tombé. Kessler-9 ne répondra plus à personne.'],
      ['pell', 'Son dernier fichier est daté d\'avant l\'arrivée des colons sur Thessa-IV. La Dérive n\'est pas venue de la station : elle y est montée.'],
      ['pell', 'Les échantillons TH4-0 venaient de la colonie Aube-Grise. Elle n\'émet plus depuis des mois.'],
      ['varn', 'Alors la prochaine copie descend à la surface. Préparez une capsule pour la tempête.'],
    ],
  },
  {
    from: 'colonie', to: 'ruche', title: 'Le canal 3',
    lines: [
      ['varn', 'Le Relais Phare est éteint. Trois canaux : la station, le siège, et un troisième.'],
      ['pell', 'Le canal 3 n\'a pas d\'adresse. Il est pointé vers le sol, sous la colonie. Chaque paquet commence par le même en-tête : soixante-quatre impulsions.'],
      ['pell', 'Les relevés sismiques battent toujours sous Aube-Grise. Quarante et un par minute.'],
      ['varn', 'Le forage 7 descend sous la croûte. Vous suivrez le câble.'],
    ],
  },
  {
    from: 'ruche', to: 'cite', title: 'Le mur du forage 7',
    lines: [
      ['varn', 'L\'Œil ne regardait pas nos opérateurs. Il fixait le puits, plus bas.'],
      ['pell', 'Les colonies prélevées sont identiques au micron près. La sonde confirme ce que Varga avait deviné : ces organismes ont été fabriqués. Et le forage 7 n\'a pas fini sa course dans la roche.'],
      ['pell', 'Journal de l\'équipe de forage : « le mur sonnait creux ». Il y a des rues derrière. Des réverbères allumés.'],
      ['varn', 'Une ville, sous la Ruche. La Corporation veut un de ces Cortex vivant. La prochaine Réplique passera le mur.'],
    ],
  },
  {
    from: 'cite', to: null, title: 'La réponse',
    lines: [
      ['varn', 'L\'Écoute ne relaie plus rien. Le signal s\'est interrompu au milieu d\'une salve.'],
      ['pell', 'Ce qui montait du puits n\'était pas un ordre. C\'était une réponse à tout ce que la Dérive envoyait en bas : d\'abord les souvenirs des Bâtisseurs, depuis des siècles, puis les nôtres.'],
      ['pell', 'Les Bâtisseurs ne murent pas la Dérive dehors : ils la murent dedans, pour que ce qui écoute n\'entende rien de plus.'],
      ['varn', 'Archivez tout. Personne ne descend plus bas tant que la Corporation n\'a pas statué.'],
    ],
  },
];

/** v3.0 : la fin de la Cité n'est plus une fin provisoire, la Réplique descend au Puits. */
export const PASSAGE_PUITS: Passage = {
  from: 'cite', to: 'puits', title: 'La descente',
  lines: [
    ['varn', 'Le signal a repris. Une salve complète, puis une seconde. Il ne répond plus : il appelle.'],
    ['pell', 'Le puits descend encore de trois kilomètres sous l\'Écoute. Les câbles des Cortex y convergent tous.'],
    ['intendance', 'Capsule de forage prête. Profondeur cible : inconnue.'],
    ['varn', 'Objectif : l\'actif, intact. Je répète : intact.'],
  ],
};

export const passageFrom = (z: ZoneId): Passage | null =>
  (z === 'cite' && feature('v3') ? PASSAGE_PUITS : PASSAGES.find(p => p.from === z)) ?? null;

/** Drapeau d'histoire : zone terminée une première fois (25 étages). */
export const zoneDoneFlag = (z: ZoneId) => `zone:${z}:fin`;

/** Dernier étage d'une zone (cinq hôtes). */
export const ZONE_FLOORS = 25;
