// Répliques de Noé « Sifflet » et ses échanges avec Gaspard et Iris (HEROS3 §1). Jeune,
// vif, insolent mais gentil ; il compte ses couteaux. Humour sur la cuisine et la
// nourriture d'abord, jamais sur les gens. Phrases courtes : une bulle de téléphone.
//
// Branchement : game/noe.ts. Une seule bulle à la fois, rare (mêmes chances qu'Iris sur
// un KO, un caïd et une victoire), et jamais par-dessus une conversation en cours.

export type NoeTone = 'commande' | 'compteur' | 'canaille';

export const NOE_TONES: Record<NoeTone, { name: string; desc: string; sample: string }> = {
  commande: { name: 'Bon de commande', desc: 'Court, net, le vocabulaire du service.', sample: 'Ça marche !' },
  compteur: { name: 'Compteur', desc: 'Il compte tout : coups, couteaux, rondelles.', sample: 'Douze. Treize. Quatorze.' },
  canaille: { name: 'Canaille', desc: 'Il chambre les légumes, avec le sourire.', sample: 'Fais pas la fine herbe.' },
};

export const NOE_TONE_IDS = Object.keys(NOE_TONES) as NoeTone[];

export const noeTone = (t: string): NoeTone => NOE_TONE_IDS.find((x) => x === t) ?? 'commande';

export type NoeRegion = 'bistrot' | 'izakaya' | 'cambuse';

export interface NoeToneLines {
  bossStart: string[];
  down: string[];
  revive: string[];
  stageClear: string[];
  kill: string[];
  crit: string[];
  /** Le geste est fini et la cible tient encore. */
  survive: string[];
  /** Nouvelle cible. */
  target: string[];
  /** La chaîne casse : il dégaine. */
  draw: string[];
  dodge: string[];
  perfect: string[];
  hurt: string[];
  /** Saut vers la ligne arrière. */
  jump: string[];
  /** Il ne reste que des tireurs. */
  shooters: string[];
  /** Un long moment sans personne. */
  idle: string[];
  region: Record<NoeRegion, string[]>;
}

export const NOE_LINES: Record<NoeTone, NoeToneLines> = {
  commande: {
    bossStart: ['Un caïd entier. Je prends les deux moitiés.', 'Grosse pièce au passe. Ça marche !', 'Deux secondes, j’affûte.'],
    down: ['Je me pose. Une moitié de minute.', 'Deux minutes.', 'Aïe. Compté.', 'Le harnais a pris cher.'],
    revive: ['Debout. À mi-temps.', 'Retour au billot !'],
    stageClear: ['Envoyé ! Au suivant.', 'Table débarrassée.', 'Stage fini. On parle de mon grade ?'],
    kill: ['Épluché, paré, au suivant.', 'Envoyé !', 'Le bon couteau, c’est le suivant.', 'Demi-chef. Pas demi-portion.'],
    crit: ['Net. Sans bavure.', 'Coupe au cordeau !', 'En plein dans le trognon !'],
    survive: ['Trop épais. Je recommence.'],
    target: ['Ça marche !'],
    draw: ['Deux secondes, je change de lame.', 'Qui a rangé mon économe ? Moi ? Pardon.'],
    dodge: ['Raté. D’un demi.', 'Presque, mon chou.', 'Trop cuit, ton coup.'],
    perfect: ['Pas touche au harnais.', 'Merci pour l’ouverture !'],
    hurt: ['Touché ! Ça, c’est hors forfait.', 'Aïe ! Pas le tablier.'],
    jump: ['La ligne arrière, c’est ma partie.', 'Je passe en cuisine du fond.'],
    shooters: ['Il reste un tireur. Il reste. Il restait.'],
    idle: ['Qui a rangé mon économe ? Moi ? Pardon.', 'Plus personne ? J’épluche, en attendant.'],
    region: {
      bistrot: ['Le bistrot ! Mon ancien billot.', 'Ça sent le roux. Ça m’avait manqué.'],
      izakaya: ['Du poisson. Je sors la lame fine.', 'Bouillon chaud, couteaux au frais.'],
      cambuse: ['Ça sent le lambi. Et les ennuis.', 'Du piment partout. Je garde mes doigts.'],
    },
  },
  compteur: {
    bossStart: ['Un caïd. Deux cents rondelles, au moins.', 'Gros calibre. Il me faudra les neuf.', 'Un caïd entier. Soit deux moitiés.'],
    down: ['Une demi-minute. Je compte.', 'Zéro point pour moi, là.', 'Aïe. Compté.'],
    revive: ['Debout. À mi-temps.', 'Cinquante pour cent. Ça suffit.'],
    stageClear: ['Neuf couteaux au départ, neuf au retour.', 'Total : zéro légume debout.', 'Stage fini. Et ma deuxième moitié ?'],
    kill: ['Douze. Treize. Quatorze. Je compte, moi.', 'Un de moins au bon de commande.', 'En soixante dés.', 'Quatre quarts. Le compte est bon.'],
    crit: ['Celui-là compte double !', 'Au millimètre.', 'Sept rondelles d’un coup !'],
    survive: ['Il en manque un. Coup, je veux dire.'],
    target: ['Suivant : numéro deux.'],
    draw: ['Lame numéro cinq. Non, six.', 'Huit… neuf. Ouf, ils sont tous là.'],
    dodge: ['Raté. D’un demi.', 'Raté de trois millimètres.', 'Zéro sur un.'],
    perfect: ['Quatre pour un. Bon taux.', 'Pas touche au harnais.'],
    hurt: ['Aïe. Un bleu. Ça fait trois.', 'Touché ! Une fois. Pas deux.'],
    jump: ['La ligne arrière, c’est ma partie.', 'Un, deux, hop !'],
    shooters: ['Il reste un tireur. Il reste. Il restait.'],
    idle: ['Sept, huit, neuf couteaux. Parfait.', 'Je compte les miettes. Quarante-deux.'],
    region: {
      bistrot: ['Le bistrot. Mille oignons épluchés ici.', 'Douze marches jusqu’à la cave. Toujours.'],
      izakaya: ['Huit bras au menu ? Je compte.', 'Des nouilles. Je ne les compte pas.'],
      cambuse: ['Des cocos. Deux coups chacun.', 'Piment : un. Larmes : deux.'],
    },
  },
  canaille: {
    bossStart: ['Oh, le gros légume. Au sens propre.', 'Toi, tu finis en petits dés.', 'Un caïd entier. Je prends les deux moitiés.'],
    down: ['Je teste le sol. Il manque de sel.', 'Je fais la sieste. Une demie.', 'Le harnais a pris cher.'],
    revive: ['Debout. À mi-temps.', 'Tu m’as cru cuit ? À peine saisi.'],
    stageClear: ['Sans rancune. Juste des rondelles.', 'Qui fait la vaisselle ? Pas moi !', 'Stage fini. On parle de mon grade ?'],
    kill: ['Fais pas la fine herbe.', 'Allez, en salade !', 'Épluché, paré, au suivant.', 'Tu pleures ? C’est l’oignon.'],
    crit: ['Cadeau de la maison !', 'Ça, c’est de la julienne !', 'Droit au cœur d’artichaut !'],
    survive: ['Coriace, le navet. J’y retourne.'],
    target: ['Toi, approche. Ça marche !'],
    draw: ['Attends, j’en ai un plus joli.', 'Deux secondes, je change de lame.'],
    dodge: ['Raté. D’un demi.', 'Tu vises comme une courge.', 'Loupé, ma purée !'],
    perfect: ['Pas touche au harnais.', 'Et hop, retour à l’envoyeur.'],
    hurt: ['Hé ! C’est mon bon tablier.', 'Touché ! Ça, c’est hors forfait.'],
    jump: ['Coucou, le fond de la salle !', 'La ligne arrière, c’est ma partie.'],
    shooters: ['Il reste un tireur. Il reste. Il restait.'],
    idle: ['Gaspard, je peux goûter ? Trop tard.', 'Qui a rangé mon économe ? Moi ? Pardon.'],
    region: {
      bistrot: ['Ça sent le graillon. La maison !', 'Mon vieux bistrot. Toujours aussi gras.'],
      izakaya: ['Attention, nouilles glissantes.', 'Qui a dit « à volonté » ?'],
      cambuse: ['Du rhum dans les gâteaux. Pas pour moi.', 'Ça pique rien qu’à regarder.'],
    },
  },
};

export type NoeSpeaker = 'noe' | 'gaspard' | 'iris' | 'caid';
export interface NoeSay {
  who: NoeSpeaker;
  text: string;
}
export type NoeTalk = NoeSay[];

const N = (text: string): NoeSay => ({ who: 'noe', text });
const G = (text: string): NoeSay => ({ who: 'gaspard', text });
const I = (text: string): NoeSay => ({ who: 'iris', text });
const C = (text: string): NoeSay => ({ who: 'caid', text });

/** Son arrivée : en entier, une fois (reprise au relevé si Gaspard tombe). */
export const NOE_ARRIVAL: NoeTalk = [
  N('Tu avais dit « bientôt ».'),
  G('On est bientôt.'),
  N('Ça fait quatre ans. J’ai la date.'),
  N('Demi-tarif.'),
  G('Demi-pause.'),
  N('Ça marche.'),
];

/** Son retour après une Grande Tournée. */
export const NOE_RETOUR: NoeTalk = [
  N('Tu es reparti sans moi.'),
  G('Tu as la date ?'),
  N('Évidemment.'),
];

/** Avant un caïd (ceux qui nomment Iris demandent sa présence). */
export const NOE_BOSS_TALKS: NoeTalk[] = [
  [N('Qui prend les tireurs ?'), G('Toi.'), N('Et les caïds ?'), G('Toi aussi, jusqu’à ce que j’arrive.')],
  [C('À moi, l’équipage !'), N('Ils sont coupés.'), G('De l’équipage ou en quatre ?'), I('Les deux, je confirme.')],
];

export const NOE_VICTORY_TALKS: NoeTalk[] = [
  [I('Tu es chef de quelle partie ?'), N('La moitié.'), G('Il exagère.')],
  [N('Quatre ans que j’attends.'), G('La cuisson lente, ça attendrit.'), I('Pas les demi-chefs. J’ai vérifié.')],
  [G('Reste près de moi.'), N('Derrière !'), G('Voilà. Il a entendu l’inverse.')],
  [I('Il me faut des dés de 4 millimètres.'), N('En voilà soixante.'), I('3,9.'), N('Oui chef.')],
  [I('Tu as combien de couteaux ?'), N('Neuf.'), G('Et de fourchettes pour manger ?'), N('Je mange debout.')],
];
