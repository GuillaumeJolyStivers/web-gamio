// Prise en main progressive : les systèmes apparaissent un par un, au moment où ils
// servent, avec une courte présentation de Gaspard. Jamais deux explications à la
// fois, le combat continue, et la carte s'efface seule : un joueur qui ne touche à
// rien n'est jamais bloqué. L'affichage est dans `ui/guide.ts`.

export type StepId =
  | 'bienvenue' | 'boutique' | 'capacites' | 'avancer' | 'vitesse' | 'chaine'
  | 'cuisine' | 'maitrise' | 'equipement' | 'etoiles' | 'regles' | 'vestiaire'
  // Région 2 : à la première rencontre de chaque mécanique.
  | 'maree' | 'carapace' | 'encre' | 'nouilles'
  // Région 3, de même.
  | 'butin' | 'mutinerie' | 'abordage' | 'canon' | 'perroquet'
  // Iris, après le Pot-au-feu Suprême.
  | 'iris' | 'sauces' | 'reactions' | 'irisCapacites'
  // Une fois l'izakaya bouclé : le bon moment pour fermer ou partir en Tournée.
  | 'tournee'
  // La V2 du bistrot vient de s'ouvrir sur la carte.
  | 'version';

export interface GuideState {
  /** Présentations déjà faites : l'élément correspondant est affiché. */
  seen: StepId[];
  /** Tout passé (ou partie déjà avancée) : tout est affiché, plus d'explications. */
  off: boolean;
}

/** Ce que le jeu observe pour choisir le bon moment. */
export interface GuideContext {
  coins: number;
  wave: number;
  hpRatio: number;
  farming: boolean;
  runBest: number;
  bestStage: number;
  recipeReady: boolean;
  slotAffordable: boolean;
  masteryUp: boolean;
  items: number;
  stars: number;
  prestiges: number;
  ruleSlots: number;
  /** La V2 du bistrot est ouverte et pas encore entamée. */
  freshVersion: boolean;
  /** Les deux cuisines sont libérées (dans le monde en cours). */
  worldFreed: boolean;
  /** Mécaniques de la région 2 déjà rencontrées en combat. */
  met: { maree: boolean; carapace: boolean; encre: boolean; nouilles: boolean; butin: boolean; mutinerie: boolean; abordage: boolean; canon: boolean; perroquet: boolean };
  /** Iris est là et sa scène d'arrivée est terminée. */
  iris: boolean;
  irisReaction: boolean;
}

export interface Step {
  id: StepId;
  title: string;
  /** La réplique de Gaspard. */
  line: string;
  /** Ce qu'il faut faire. */
  todo: string;
  /** Présentations qui doivent avoir eu lieu avant. */
  needs?: StepId[];
  /** Carte montrée une fois même si le guide a été passé ou coupé (contenu arrivé après). */
  always?: boolean;
  when: (c: GuideContext) => boolean;
}

/** Dans l'ordre de priorité quand plusieurs sont prêtes. */
export const STEPS: Step[] = [
  // Les mécaniques de l'izakaya passent devant : on les explique quand elles arrivent.
  {
    id: 'maree', title: 'Marée de bouillon', always: true,
    line: 'La cuisine déborde. Littéralement.',
    todo: 'Surfe-la avec un coup à « charge » ou « Coup de feu ». Après elle, un coup lourd écrase.',
    when: (c) => c.met.maree,
  },
  {
    id: 'carapace', title: 'Carapaces', always: true,
    line: 'Celui-là a gardé son emballage.',
    todo: 'Les segments gris encaissent : coups « lourds », « Service ! » ou « Flambé » les retirent.',
    when: (c) => c.met.carapace,
  },
  {
    id: 'encre', title: 'Encre', always: true,
    line: 'De l’encre dans les yeux. Je cuisinais déjà au toucher.',
    todo: 'Des coups ratent. « Pause café » ou la marée nettoient ; les « balayages » touchent toujours.',
    when: (c) => c.met.encre,
  },
  {
    id: 'nouilles', title: 'Nouilles', always: true,
    line: 'Ficelé comme un rôti. Pour une fois que c’est moi.',
    todo: 'À trois liens, plus moyen d’avancer. Un coup « rapide » en tranche un, « Flambé » les brûle tous.',
    when: (c) => c.met.nouilles,
  },
  {
    id: 'butin', title: 'Le butin', always: true,
    line: 'Ils lâchent des bourses et se battent pour. Un équipage, quoi.',
    todo: 'Passe dessus ou couvre-la d’un « balayage » ou d’une « charge ». Sinon un matelot la prend et frappe plus fort.',
    when: (c) => c.met.butin,
  },
  {
    id: 'mutinerie', title: 'Mutinerie !', always: true,
    line: 'Le partage n’est pas juste. Il ne l’est jamais. Pour une fois, ça m’arrange.',
    todo: 'Pavillon de « Grogne » plein : un matelot change de camp, puis se rend. Un caïd, lui, encaisse plus.',
    when: (c) => c.met.mutinerie,
  },
  {
    id: 'abordage', title: 'Abordage', always: true,
    line: 'Il arrive par la corde. Personne ne prend donc la porte, ici ?',
    todo: 'Un coup « corps » ou « projection » à l’atterrissage l’étale.',
    when: (c) => c.met.abordage,
  },
  {
    id: 'canon', title: 'Canonnier', always: true,
    line: 'Une mèche. En cuisine. J’ai vu des fours plus prudents.',
    todo: 'Étourdis-le ou fonce avec une « charge » avant la fin de la mèche : pschit.',
    when: (c) => c.met.canon,
  },
  {
    id: 'perroquet', title: 'Perroquet', always: true,
    line: 'Il répète tout. Les coups aussi. Surtout les coups.',
    todo: 'Un coup « lourd » sur celui qui le porte le fait s’envoler. Sans soutien, plus de perroquet.',
    when: (c) => c.met.perroquet,
  },
  {
    id: 'iris', title: 'Iris « Ravigote »', always: true,
    line: 'On a une stagiaire. Elle tire des sauces. J’ai demandé un apprenti, pas un laboratoire.',
    todo: 'Elle combat seule, avec sa barre de vie. À terre, elle se relève : seul le KO de Gaspard perd le combat.',
    when: (c) => c.iris,
  },
  {
    id: 'sauces', title: 'Ses sauces', always: true, needs: ['iris'],
    line: 'Sa chaîne à elle. L’ordre compte, paraît-il. Elle a des schémas.',
    todo: '« Combos » (C), puis « Iris » : choisis et ordonne ses sauces. La « Cuisine » en prépare d’autres.',
    when: (c) => c.iris,
  },
  {
    id: 'irisCapacites', title: 'Ses capacités', always: true, needs: ['sauces'],
    line: 'Elle aussi a des boutons. Ne les confonds pas avec les miens.',
    todo: 'Sa rangée violette (touches U, I, O, L, N ; sur petit écran, le médaillon bascule). « Auto » vaut pour nous deux.',
    when: (c) => c.iris,
  },
  {
    id: 'reactions', title: 'Réactions', always: true, needs: ['iris'],
    line: 'Ça a réagi. Elle note. Moi, je recule.',
    todo: 'Deux sauces dans le bon ordre réagissent. Tes découvertes sont dans le « Carnet » (Combos ou Pause).',
    when: (c) => c.irisReaction,
  },
  {
    id: 'version', title: 'Le bistrot, V2', always: true,
    line: 'La carte propose une V2. Même cuisine, clients plus durs, pourboires plus gros. Appelons ça une promotion.',
    todo: '« Carte » (T) : un restaurant libéré se rejoue en V2, V3… Plus dur, plus de pièces, d’objets et d’ingrédients. Rien n’est remis à zéro.',
    when: (c) => c.freshVersion,
  },
  {
    id: 'tournee', title: 'Le bon moment', always: true,
    line: 'Deux cuisines libérées. C’est le moment idéal pour fermer, ou partir en tournée. Ou dormir, mais on m’a refusé.',
    todo: '« Fermer » (★) donne des étoiles ; la Grande Tournée part de la « Carte ». Rien ne presse : le service continue.',
    when: (c) => c.worldFreed,
  },
  {
    id: 'bienvenue', title: 'Le service',
    line: 'Je frappe tout seul. Toi, tu gères le reste. C’est à peu près l’inverse d’un vrai restaurant.',
    todo: 'Regarde la mêlée : le reste arrive au fur et à mesure.',
    when: () => true,
  },
  {
    id: 'boutique', title: 'Améliorations', needs: ['bienvenue'],
    line: 'De la monnaie sur des carottes. J’ai arrêté de chercher à comprendre.',
    todo: 'Achète l’Affûtage dans « Améliorer » (touche 1) pour frapper plus fort.',
    when: (c) => c.coins >= 10,
  },
  {
    id: 'capacites', title: 'Capacités', needs: ['bienvenue'],
    line: 'Quand ça déborde, j’ai deux ou trois trucs. Aucun n’est homologué.',
    todo: 'Touche une capacité prête (F, G), ou passe sur « Auto » (K).',
    when: (c) => c.wave >= 4 || c.hpRatio < 0.6 || c.runBest >= 2,
  },
  {
    id: 'avancer', title: 'Avancer ou farmer', needs: ['bienvenue'],
    line: 'On peut avancer, ou tourner en rond pour les pourboires. J’ai fait les deux toute ma carrière.',
    todo: '« Avancer » affronte le caïd ; « Farmer » rejoue le stage sans lui. Après un échec, Gaspard farme un peu puis retente seul.',
    when: (c) => c.farming || c.runBest >= 2,
  },
  {
    id: 'chaine', title: 'Combos', needs: ['boutique'],
    line: 'Mes enchaînements se préparent à l’avance. Comme la sauce. Comme les regrets.',
    todo: 'Ouvre « Combos » (C) : touche un emplacement, puis un coup. L’ordre crée des synergies.',
    when: (c) => c.recipeReady || c.slotAffordable,
  },
  {
    id: 'cuisine', title: 'Cuisine', needs: ['chaine'],
    line: 'J’ai une fiche et de quoi la cuisiner. Oui, ici on apprend à frapper en cuisinant.',
    todo: 'Dans « Combos », ouvre « Cuisine » et appuie sur « Cuisiner ».',
    when: (c) => c.recipeReady,
  },
  {
    id: 'equipement', title: 'Équipement', needs: ['boutique'],
    line: 'Un légume portait du matériel. Il n’en aura plus l’usage.',
    todo: 'Ouvre « Équipement » (E), touche l’objet, puis « Équiper ».',
    when: (c) => c.items > 0,
  },
  {
    id: 'vestiaire', title: 'Le Vestiaire', needs: ['bienvenue'],
    line: 'J’ai un casier. Dedans : des talents, des tenues, et un sandwich de l’an dernier.',
    todo: 'Ouvre le « Vestiaire » (B) : talents, apparence, attitudes et sauvegardes de build. Le combat continue.',
    when: (c) => c.items > 0 || c.bestStage >= 1,
  },
  {
    id: 'vitesse', title: 'Vitesse ×2', needs: ['bienvenue'],
    line: 'Il existe un mode « samedi soir ». Tout va deux fois plus vite, sauf ma paie.',
    todo: 'Touche « ×1 » pour accélérer le combat (touche V, B à la manette).',
    when: (c) => c.bestStage >= 1,
  },
  {
    id: 'maitrise', title: 'Maîtrise', needs: ['chaine'],
    line: 'À force de répéter le même geste, on devient bon. Ou fou. Moi, les deux.',
    todo: 'Chaque coup monte en maîtrise ; les épices des caïds paient une « Leçon » pour aller plus vite.',
    when: (c) => c.masteryUp,
  },
  {
    id: 'etoiles', title: 'Carte du chef', needs: ['bienvenue'],
    line: 'Un jour, on fermera pour rouvrir mieux. Le plan est nul, mais c’est le mien.',
    todo: 'La « Carte du chef » (★) : à partir du niveau 10, fermer le restaurant rapporte des étoiles permanentes.',
    when: (c) => c.runBest >= 8 || c.stars > 0 || c.prestiges > 0,
  },
  {
    id: 'regles', title: 'Règles de cuisine', needs: ['chaine'],
    line: 'Je sais même suivre des consignes. Profite, ça ne se verra qu’ici.',
    todo: 'En bas de « Combos », compose tes règles « si… alors… ».',
    when: (c) => c.ruleSlots > 0,
  },
];

export const STEP_IDS = STEPS.map((s) => s.id);

/** La carte s'efface seule après ce temps de jeu (s). */
export const CARD_SECONDS = 20;
/** Respiration entre deux présentations (s). */
const GAP_SECONDS = 4;

export class Guide {
  current: Step | null = null;
  /** Temps restant avant que la carte s'efface. */
  left = 0;
  private gap = 1.5;

  constructor(
    private state: () => GuideState,
    private onChange: () => void,
  ) {}

  unlocked(id: StepId): boolean {
    const s = this.state();
    return s.off || s.seen.includes(id);
  }

  /** `dt` : temps réel passé en jeu (la vitesse ×2 ne presse pas la lecture). */
  update(dt: number, ctx: GuideContext): void {
    const s = this.state();
    if (this.current) {
      this.left -= dt;
      if (this.left <= 0) this.dismiss();
      return;
    }
    this.gap -= dt;
    if (this.gap > 0) return;
    const next = STEPS.find((x) => (!s.off || x.always) && !s.seen.includes(x.id) && (x.needs ?? []).every((n) => s.seen.includes(n)) && x.when(ctx));
    if (!next) {
      this.gap = 0.5;
      return;
    }
    s.seen.push(next.id);
    this.current = next;
    this.left = CARD_SECONDS;
    this.onChange();
  }

  dismiss(): void {
    if (!this.current) return;
    this.current = null;
    this.gap = GAP_SECONDS;
    this.onChange();
  }

  skipAll(): void {
    this.state().off = true;
    this.current = null;
    this.onChange();
  }
}
