import type { Cond, FlagSet } from '../game/flags';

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
  sarn: {
    who: 'sarn',
    start: [['!sarn_met', 'first'], [null, 'after']],
    nodes: {
      first: {
        lines: ["Hé, le Veilleur. Tu as vu le ciel, ce matin ?", "La brume monte plus tôt chaque jour. Elle avale les sons, d'abord. Ensuite, les gens."],
        choices: [
          { text: "Tu crois qu'elle est vivante ?", next: 'vivante', set: { sarn_met: true, sarn_reponse: 'vivante' } },
          { text: 'Les Lanternes la retiendront.', next: 'lanternes', set: { sarn_met: true, sarn_reponse: 'lanternes' } },
          { text: "Je n'ai pas peur.", next: 'peur', set: { sarn_met: true, sarn_reponse: 'peur' } },
        ],
      },
      vivante: { lines: ['Vivante, non. Affamée, oui.', 'Il y a une différence. Mais elle est mince.'] },
      lanternes: { lines: ['Les Lanternes sont éteintes, Bram. Toutes.', "À moins que quelqu'un se décide enfin à les rallumer…"] },
      peur: { lines: ["Tant mieux. Moi, si. C'est pour ça que mes lames sont toujours affûtées."] },
      after: {
        lines: ['Si tu pars vers la forêt, préviens-moi.', 'Je ne laisse personne marcher seul dans la brume.'],
      },
    },
  },

  ilore: {
    who: 'ilore',
    start: [['ilore_met', 'after'], [null, 'first']],
    nodes: {
      first: {
        lines: ["Bonsoir, Bram. Tu as l'air de quelqu'un qui n'a pas dormi depuis trois lunes."],
        choices: [
          { text: 'Je vais bien.', next: 'bien', set: { ilore_met: true } },
          { text: "C'est vrai, je suis épuisé.", next: 'fatigue', set: { ilore_met: true, ilore_soin: true } },
        ],
      },
      bien: { lines: ['Menteur. Mais un menteur poli, c’est déjà ça.'] },
      fatigue: {
        lines: ['Viens là. Ne bouge pas.', "@ Une chaleur douce coule de ses mains, comme une lampe qu'on approche.", 'Voilà. Ça ne remplace pas le sommeil, mais ça aide à marcher.'],
      },
      after: { lines: ['Si tu croises des blessés, envoie-les-moi.', 'Ou mieux : ramène-les-moi entiers.'] },
    },
  },

  vesperin: {
    who: 'vesperin',
    start: [['vesperin_enigme', 'after'], ['vesperin_essais>=1', 'again'], [null, 'first']],
    nodes: {
      first: {
        lines: ['Ah, un auditeur.', "Dis-moi, Veilleur : qu'est-ce qui grandit quand on le partage, et meurt quand on le garde pour soi ?"],
        next: 'choix',
      },
      again: { lines: ['Alors, cette énigme ? Ce qui grandit quand on le partage…'], next: 'choix' },
      choix: {
        lines: [],
        choices: [
          { text: "L'or.", next: 'or', set: { vesperin_essais: { add: 1 } } },
          { text: 'Une flamme.', next: 'juste', set: { vesperin_enigme: true } },
          { text: 'Un secret.', next: 'secret', set: { vesperin_essais: { add: 1 } } },
        ],
      },
      or: { lines: ["L'or ? L'or ne grandit jamais. Il change seulement de poche."], next: 'retry' },
      secret: { lines: ['Un secret partagé meurt, au contraire. Presque, presque.'], next: 'retry' },
      retry: { lines: ['Reviens quand la réponse te brûlera les doigts.'] },
      juste: {
        lines: ['Une flamme. Allume une bougie à une autre : aucune des deux ne perd rien.', 'Tu feras peut-être un bon gardien de Lanterne, finalement.'],
      },
      after: { lines: ['La brume chante, tu sais. Une note grave, très lente.', 'Un jour, je trouverai la note qui lui répond.'] },
    },
  },

  faline: {
    who: 'faline',
    start: [['faline_met', 'after'], [null, 'first']],
    nodes: {
      first: {
        lines: [
          'Ah, Bram ! Quand j’étais petite, la grande Lanterne brillait si fort qu’on lisait la nuit sur la place.',
          'Maintenant, elle couve à peine. Comme un cœur qui hésite.',
        ],
        set: { faline_met: true },
      },
      after: { lines: ['Ne reste pas planté là, tu vas prendre racine. Va donc voir Odon, il sait des choses sur les Lanternes.'] },
    },
  },

  pipo: {
    who: 'pipo',
    start: [['pipo_n>=2', 'c'], ['pipo_n==1', 'b'], [null, 'a']],
    nodes: {
      a: { lines: ['Tu sais quoi ? Si on crie très fort dans la brume, elle crie pas en retour.', 'Elle mange les cris !'], set: { pipo_n: { add: 1 } } },
      b: { lines: ["Maman dit qu'il faut pas toucher la Lanterne. Moi je l'ai touchée.", 'Elle était tiède !'], set: { pipo_n: { add: 1 } } },
      c: { lines: ['Un jour, je serai Lame-Vent, comme Sarn. Je m’entraîne sur les poules.'] },
    },
  },

  brunelle: {
    who: 'brunelle',
    start: [['brunelle_met', 'after'], [null, 'first']],
    nodes: {
      first: {
        lines: ['Entre, entre, et ferme la porte : la brume s’invite partout.'],
        choices: [
          { text: 'Que savez-vous de la brume ?', next: 'brume', set: { brunelle_met: true } },
          { text: 'Je ne faisais que passer.', next: 'passer', set: { brunelle_met: true } },
        ],
      },
      brume: {
        lines: [
          "Ma grand-mère disait qu'elle vient d'en dessous. Pas du ciel, pas de la mer : d'en dessous.",
          "Elle disait aussi qu'on pouvait la faire reculer avec une chanson. Mais elle chantait faux, alors on n'a jamais su.",
        ],
      },
      passer: { lines: ['Alors passe donc. Mais prends une pomme, tu es tout pâle.'] },
      after: { lines: ['Le feu ne s’éteint jamais, ici. C’est la seule promesse que je tiens depuis cinquante ans.'] },
    },
  },

  odon: {
    who: 'odon',
    start: [['odon_lanternes', 'after'], [null, 'first']],
    nodes: {
      first: {
        lines: ['Silence, je recopie. Ah, c’est toi. Tant mieux, j’ai une question.', "Combien de Lanternes crois-tu qu'il reste sur l'archipel ?"],
        choices: [
          { text: 'Trois.', next: 'trois', set: { odon_lanternes: true } },
          { text: 'Aucune.', next: 'aucune', set: { odon_lanternes: true } },
          { text: 'Je ne sais pas.', next: 'sais', set: { odon_lanternes: true } },
        ],
      },
      trois: { lines: ['Trois ! C’est aussi ce que disent mes vieux registres.'], next: 'liste' },
      aucune: { lines: ['Pessimiste. Mes registres en comptent trois, cachées là où plus personne n’ose aller.'], next: 'liste' },
      sais: { lines: ['Personne ne sait, c’est bien le problème. Mes registres en mentionnent trois.'], next: 'liste' },
      liste: {
        lines: [
          'La Grotte des Échos, la Tour Engloutie et le Sanctuaire Muet.',
          'Si tu trouves l’une d’elles, reviens me raconter. Je veux l’écrire avant d’oublier comment on écrit.',
        ],
      },
      after: { lines: ['La Grotte des Échos, la Tour Engloutie, le Sanctuaire Muet.', 'Je te les répète, au cas où la brume t’aurait mangé la mémoire.'] },
    },
  },

  orrin: {
    who: 'orrin',
    start: [[null, 'first']],
    nodes: {
      first: {
        lines: ['Holà ! Orrin, marchand ambulant, pour vous servir. Enfin… pour vous servir bientôt.'],
        next: 'menu',
      },
      menu: {
        lines: [],
        choices: [
          { text: 'Que vendez-vous ?', next: 'vend' },
          { text: 'Que faites-vous si loin ?', next: 'loin' },
          { text: 'Au revoir.', next: 'bye' },
        ],
      },
      vend: {
        lines: ['Ma carriole est restée de l’autre côté de la brume… mais ma besace, elle, me suit partout.'],
        action: 'shop:orrin',
      },
      loin: {
        lines: ['Je suivais la route quand la brume s’est refermée derrière moi.', 'Depuis, j’attends qu’elle se lasse. Elle ne se lasse jamais.'],
        next: 'menu',
      },
      bye: { lines: ['Gardez votre lanterne allumée !'] },
    },
  },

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

  lanterne: {
    start: [['vesperin_enigme', 'reconnu'], [null, 'eteinte']],
    nodes: {
      eteinte: { lines: ['@ Une grande Lanterne, éteinte. Une braise y palpite encore, comme un cœur qui attend.'], next: 'repos' },
      reconnu: {
        lines: ['@ La braise frémit quand tu approches la main, comme si elle te reconnaissait.', "@ Il faudra plus qu'une énigme pour la rallumer. Mais c'est un début."],
        next: 'repos',
      },
      repos: { lines: ['@ Sa chaleur te gagne. Le groupe reprend des forces.'], action: 'repos' },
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

  gardien_vaincu: {
    start: [[null, 'a']],
    nodes: { a: { lines: ['@ Il ne reste du Gardien qu’un tas de pierres moussues. Au centre, la terre est tiède.'] } },
  },

  brume_dense: {
    start: [[null, 'a']],
    nodes: {
      a: {
        lines: ['@ Une brume épaisse barre le chemin, froide comme une main mouillée.', "@ Impossible d'aller plus loin pour l'instant. (La suite du monde arrive avec le contenu.)"],
      },
    },
  },
};
