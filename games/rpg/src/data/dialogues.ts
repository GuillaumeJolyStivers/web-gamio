import type { Cond, FlagSet } from '../game/flags';
import { STORY } from './story';

/**
 * Format des dialogues.
 * - Une ligne est un texte ; préfixée par `@id ` elle est dite par ce personnage
 *   (`@hero`, `@sarn`…), `@ ` seul = narration. Sinon : l'orateur par défaut du dialogue.
 * - Un nœud enchaîne des lignes, puis propose des choix ou passe au nœud `next`.
 * - `start` : liste de [condition, nœud] ; la première condition vraie l'emporte.
 */
export interface DChoice {
  text: string;
  next?: string;
  set?: FlagSet;
  if?: Cond;
}
export interface DNode {
  lines: string[];
  choices?: DChoice[];
  next?: string;
  set?: FlagSet;
  /** Effet de jeu déclenché à la fin du nœud (`repos`…), géré par le monde. */
  action?: string;
}
export interface Dialogue {
  who?: string;
  start: Array<[Cond | null, string]>;
  nodes: Record<string, DNode>;
}

/** Dialogue d'une seule réplique de narration (panneaux, objets). */
export function narration(text: string): Dialogue {
  return { start: [[null, 'a']], nodes: { a: { lines: [text] } } };
}

export const DIALOGUES: Record<string, Dialogue> = {
  tobiel: {
    who: 'tobiel',
    start: [['tobiel_met', 'again'], [null, 'first']],
    nodes: {
      first: {
        lines: ['Bienvenue à l’Échoppe de la Mèche ! Fioles, lames, robes : tout ce qu’il faut pour sortir du village et, surtout, y revenir.'],
        set: { tobiel_met: true },
        next: 'menu',
      },
      again: { lines: ['Ah, revoilà mon meilleur client. Qu’est-ce qu’il vous faut ?'], next: 'menu' },
      menu: {
        lines: [],
        choices: [
          { text: 'Voir la marchandise.', next: 'ouvre' },
          { text: 'Des nouvelles ?', next: 'nouvelles' },
          { text: 'Au revoir.', next: 'bye' },
        ],
      },
      ouvre: { lines: ['Faites votre choix.'], action: 'shop:echoppe' },
      nouvelles: {
        lines: ['Orrin, le marchand ambulant, est coincé à la Lisière. Il garde ses plus belles pièces au fond de sa besace.', 'On dit que le cercle de pierres l’empêche de repartir…'],
        next: 'menu',
      },
      bye: { lines: ['Revenez entier !'] },
    },
  },

  puits: {
    start: [[null, 'a']],
    nodes: { a: { lines: ["@ Le puits est profond. Tout au fond, l'eau reflète un ciel sans brume."] } },
  },

  porte_fermee: {
    start: [[null, 'a']],
    nodes: { a: { lines: ['@ La porte est fermée. On entend quelqu’un ronfler derrière.'] } },
  },

  gardien: {
    start: [[null, 'a']],
    nodes: {
      a: {
        lines: [
          '@ Les pierres du cercle frémissent. Une silhouette de mousse et de roc se redresse lentement.',
          "@ Deux braises s'allument au creux de sa tête. Il ne laissera passer personne.",
        ],
      },
    },
  },

  brume_dense: {
    start: [[null, 'a']],
    nodes: {
      a: {
        lines: ['@ Une brume épaisse barre le chemin, froide comme une main mouillée.', "@ Elle semble tenir au cercle de pierres, comme un chien à sa niche. Tant que le cercle veille, elle ne bougera pas."],
      },
    },
  },
};

// Trame principale et quêtes (src/data/story.ts)
Object.assign(DIALOGUES, STORY);
