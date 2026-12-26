// Répliques d'Iris « Ravigote » et ses dialogues avec Gaspard. Elle est enthousiaste,
// précise et drôle ; il soupire, elle prend ça pour un encouragement. Humour sur la
// nourriture et la chimie, jamais sur les gens, et rien qu'on puisse refaire de travers.
//
// Comment brancher
// ----------------
// - Ton choisi au Vestiaire : `IrisTone` (fiche `heroes.iris.tone`), textes dans
//   `IRIS_LINES[ton]`. Bulles rares, comme pour Gaspard (game/lines.ts, `pick`).
// - Dialogues : une réplique à la fois, `who` dit au-dessus de qui afficher la bulle,
//   environ 2,4 s chacune (`combat.after`). Arrivée : `ARRIVAL` en entier, une fois.
//   Caïd : `BOSS_TALKS[family.id]`. Réaction : `REACTION_TALKS[id]`, à la première
//   fois puis rarement. Victoire et défaite : `VICTORY_TALKS`, `DEFEAT_TALKS`.

import type { ReactionId } from '../game/sauces';

export type IrisTone = 'exaltee' | 'precise' | 'espiegle';

export interface IrisToneLines {
  bossStart: string[];
  down: string[];
  revive: string[];
  stageClear: string[];
  kill: string[];
  idle: string[];
  reaction: Record<ReactionId, string[]>;
}

export const IRIS_TONES: Record<IrisTone, { name: string; desc: string; sample: string }> = {
  exaltee: { name: 'Exaltée', desc: 'Tout est une découverte, surtout ce qui explose.', sample: 'Fascinant ! Il fond !' },
  precise: { name: 'Précise', desc: 'Elle mesure, elle note, elle arrondit à regret.', sample: 'Noté : fonte à quarante-deux degrés.' },
  espiegle: { name: 'Espiègle', desc: 'La science, avec un clin d’œil.', sample: 'C’est pas sale, c’est expérimental.' },
};

export const IRIS_TONE_IDS = Object.keys(IRIS_TONES) as IrisTone[];

export const IRIS_LINES: Record<IrisTone, IrisToneLines> = {
  exaltee: {
    bossStart: ['Oh ! Un gros spécimen !', 'Regarde la taille de cet échantillon !', 'Je veux tout noter. TOUT.'],
    down: ['Aïe… mais quelle trajectoire…', 'Je fais une pause. Par terre. Scientifiquement.'],
    revive: ['Me revoilà ! J’ai eu une idée au sol !', 'Debout ! Le carnet n’a rien !'],
    stageClear: ['Expérience réussie ! On recommence ?', 'Résultats magnifiques ! Et collants !'],
    kill: ['Fascinant ! Il fond !', 'Superbe réaction !', 'Oh, les jolies bulles !', 'Encore un pour la collection !'],
    idle: ['Et si on mettait du yuzu partout ?', 'J’ai trois hypothèses et une louche.'],
    reaction: {
      huilePimentee: ['Ça prend ! Ça PREND !', 'Le gras transporte le piquant ! Je l’avais dit !'],
      caramelisation: ['Cristallisé ! Ne touche pas. Si, touche, fort !', 'Quel ambre magnifique !'],
      effervescence: ['BOUM ! Du gaz carbonique partout !', 'Mousse générale !'],
      emulsion: ['Ça prend comme une mayonnaise !', 'Liés pour toujours ! Enfin, six secondes !'],
      marinade: ['Tendre ! Tellement tendre !', 'Il marine en direct !'],
      chocThermique: ['Du froid, du feu, et CRAC !', 'Contraste thermique ! Magnifique !'],
      boucanage: ['Fumé à cœur ! Plus rien ne rentre !', 'Une conserve ! Vivante !'],
      bonneMorsure: ['Ça mord ! Ça mord partout !', 'La chienne de sauce ! Enfin, la sauce chien !'],
    },
  },
  precise: {
    bossStart: ['Sujet de grande masse. Dosage doublé.', 'Hypothèse : il va détester l’acide.', 'Prise de notes engagée.'],
    down: ['Choc mesuré. Huit secondes d’arrêt.', 'Erreur de positionnement. La mienne.'],
    revive: ['Reprise du protocole.', 'Constantes correctes. Tablier moins.'],
    stageClear: ['Protocole terminé. Écart : négligeable.', 'Tout est consigné. En violet.'],
    kill: ['Conforme aux prévisions.', 'Rendement : excellent.', 'Point de rupture atteint.', 'Un de moins dans l’échantillon.'],
    idle: ['Ce bouillon est à quatre-vingt-trois degrés. Environ. Exactement.', 'Je recalibre mes flacons.'],
    reaction: {
      huilePimentee: ['Solubilité confirmée.', 'Capsaïcine en phase grasse. Parfait.'],
      caramelisation: ['Caramel à point. Dur et cassant.', 'Saccharose transformé. Frappe maintenant.'],
      effervescence: ['Acide plus base : dégagement gazeux.', 'Volume multiplié. Comme prévu.'],
      emulsion: ['Gouttelettes dispersées.', 'Émulsion stable. Pour l’instant.'],
      marinade: ['Protéines détendues.', 'Attendrissement en cours.'],
      chocThermique: ['Écart de température : cent soixante degrés.', 'Fracture conforme.'],
      boucanage: ['Surface saturée. Soins : zéro.', 'Fumage accéléré, noté.'],
      bonneMorsure: ['Diffusion des arômes : trois sujets.', 'Vecteur gras confirmé.'],
    },
  },
  espiegle: {
    bossStart: ['Toi, tu vas finir en sujet d’étude.', 'Souris ! C’est pour mon mémoire.', 'Un grand modèle. Je prends.'],
    down: ['Je teste le carrelage. Il est dur.', 'C’est voulu. Ne note pas ça.'],
    revive: ['Tu as cru que c’était fini ? Moi aussi !', 'Résurrection, façon pâte levée.'],
    stageClear: ['C’est pas sale, c’est expérimental.', 'Qui nettoie ? Ah non, pas la scientifique.'],
    kill: ['Bien assaisonné, celui-là.', 'Supplément sauce, offert.', 'Il a pas aimé ma vinaigrette.', 'Nappé, c’est pesé.'],
    idle: ['Gaspard, goûte. Non ? C’est la bleue. Il n’y a pas de bleue.', 'Je m’ennuie. Il me faut une réaction.'],
    reaction: {
      huilePimentee: ['Ça va chauffer pour toute la tablée !', 'Petite sauce maison. Très maison. Elle a brûlé la maison.'],
      caramelisation: ['Pomme d’amour, version bagarre.', 'Croquant dehors, vexé dedans.'],
      effervescence: ['Volcan de kermesse, grand modèle !', 'À vos souhaits !'],
      emulsion: ['Tout le monde dans la vinaigrette !', 'Partage équitable, c’est la maison qui régale.'],
      marinade: ['Une nuit au frais, en express.', 'Il va être fondant. Il sera ravi.'],
      chocThermique: ['Glaçon flambé, servi !', 'Oups, ça a craqué.'],
      boucanage: ['Il va sentir le feu de bois jusqu’à Noël.', 'Ferme la porte, ça garde le goût.'],
      bonneMorsure: ['Il mord, et il n’est même pas méchant.', 'Partage, partage !'],
    },
  },
};

export type Speaker = 'gaspard' | 'iris';
export interface Say {
  who: Speaker;
  text: string;
}
export type Talk = Say[];

const G = (text: string): Say => ({ who: 'gaspard', text });
const I = (text: string): Say => ({ who: 'iris', text });

/** Son arrivée, après le Pot-au-feu Suprême : en entier, une fois. */
export const ARRIVAL: Talk = [
  I('Chef ! J’ai tout vu ! Le pot-au-feu a explosé ! C’était magnifique !'),
  G('C’était ma soirée qui explosait. Tu es qui ?'),
  I('Iris. Cuisine moléculaire. Surnom : Ravigote. J’ai deux pistolets.'),
  G('À sauce.'),
  I('Et une thèse sur la viscosité.'),
  G('Il y a des cousins à eux dans une taverne. Tu sais tenir une distance ?'),
  I('Sept mètres. Six et demi pour le vinaigre.'),
  G('…Bon. Tu fais la plonge après.'),
];

/** Avant un caïd, par famille (bistrot : revus au tour suivant ; izakaya : la région 2). */
export const BOSS_TALKS: Record<string, Talk> = {
  // Bistrot
  racines: [I('Un rutabaga ! Riche en fibres !'), G('Riche tout court. Regarde les bagues.')],
  legumineuses: [I('Les flageolets contiennent des sucres que personne ne digère !'), G('Personne ne digère ce type non plus.')],
  ete: [I('Une tomate ! Techniquement un fruit !'), G('Techniquement un problème.')],
  bulbes: [I('Il dégage un gaz lacrymogène naturel ! Passionnant !'), G('Passionne-toi sans pleurer sur ma veste.')],
  boeuf: [I('Réaction de Maillard sur pattes !'), G('Ne l’admire pas. Il le prend bien.')],
  agneau: [I('Regarde cette couronne : des côtes en parfaite symétrie.'), G('La symétrie tourne. Baisse-toi.')],
  volaille: [I('La peau va croustiller si je sèche bien au sel.'), G('Elle va chanter si tu lui dis ça.')],
  charcuterie: [I('Un saucisson centenaire ! Affinage record !'), G('Il a surtout un sale caractère affiné.')],
  choux: [I('Pâte à choux : c’est la vapeur qui la gonfle.'), G('Et c’est moi qui la dégonfle.')],
  tartes: [I('Mamie Clafoutis ! Je peux avoir la recette ?'), G('Demande-lui. Les noyaux sont en prime.')],
  cremes: [I('Des entremets qui tremblent. La gélatine a peur.'), G('La gélatine a raison.')],
  fournee: [I('Un opéra ! Sept couches ! Je les compte !'), G('Compte vite. Il chante.')],
  passe: [I('Toute la carte dans une marmite ! Le bouillon doit être divin !'), G('On ne goûte pas l’ennemi. Règle de la maison.')],
  // Izakaya
  poissons: [I('Une daurade avec un cache-œil. Je note : borgne, fraîche.'), G('Fraîche, c’est le problème.')],
  coquillages: [I('L’acide ronge le calcaire. Je dis ça comme ça.'), G('Dis-le à sa coquille.')],
  pinces: [I('Huit bras ! Imagine le nombre de pistolets !'), G('Imagine le nombre de taches.')],
  saumure: [I('Un maître de la marinade. J’ai tellement de questions.'), G('Pose-les après. Ou jamais.')],
  nouilles: [I('Un peu de gras et ses nœuds glissent. Théoriquement.'), G('J’aimerais de la pratique.')],
  soja: [I('Coagulation des protéines, grade colonel.'), G('Repos, colonel. Définitif.')],
  champignons: [I('Un matsutake ! Ça vaut plus que mon matériel !'), G('Ne le range pas dans ta poche.')],
  garnis: [I('Une aumônière pleine de surprises. J’adore les surprises !'), G('Évidemment.')],
  friture: [I('La panure protège et retient la vapeur. Malin, ce duc.'), G('Malin ou pas, il sera croquant.')],
  piques: [I('Du charbon qui parle. Combustion bavarde.'), G('Ne souffle pas dessus.')],
  riz: [I('Le fond de la marmite doit être caramélisé à point…'), G('On raclera quand il sera calme.')],
  douceurs: [I('Elle est élastique, c’est l’amidon ! Je peux toucher ?'), G('Non.'), I('Juste un pistolet ?')],
  comptoir: [I('Un bol sans fond ! Volume infini ! C’est impossible !'), G('Comme mes heures sup. Vise le fond quand même.')],
};

/** À la première fois que chaque réaction se produit, puis rarement. */
export const REACTION_TALKS: Record<ReactionId, Talk[]> = {
  huilePimentee: [
    [I('Huile pimentée ! Le feu voyage !'), G('Tant qu’il ne voyage pas jusqu’à mon tablier.')],
    [G('C’est moi ou ça se propage ?'), I('C’est toi. Et aussi tous les autres.')],
  ],
  caramelisation: [
    [I('Caramélisé ! Un coup lourd, vite !'), G('Tu commandes, maintenant ?')],
    [G('Il est figé.'), I('Il est confit. Casse-le !')],
  ],
  effervescence: [
    [I('Effervescence !'), G('Tu as transformé la salle en bain moussant.'), I('De rien.')],
    [G('Ça fait quoi, exactement ?'), I('Du gaz carbonique. Comme ta limonade.'), G('Je ne bois plus de limonade.')],
  ],
  emulsion: [
    [I('L’émulsion prend ! Ça passe aux voisins !'), G('Comme la mauvaise humeur en cuisine.')],
    [G('Ils glissent tous.'), I('Science de la vinaigrette, chef.')],
  ],
  marinade: [
    [I('Il est attendri. Profite.'), G('Moi aussi, à ce rythme.')],
    [G('Tu le fais mariner debout ?'), I('Méthode accélérée. Déposée nulle part.')],
  ],
  chocThermique: [
    [I('Choc thermique ! Tu as entendu ce craquement ?'), G('J’ai cru que c’était mon dos.')],
    [G('Glacé puis flambé.'), I('Une omelette norvégienne. En plus agressive.')],
  ],
  boucanage: [
    [I('Salé, puis fumé : plus aucun soin ne pénètre !'), G('Comme les conseils sur moi.')],
    [G('Il sent la cheminée.'), I('Il se conserve. C’est un service qu’on lui rend.')],
  ],
  bonneMorsure: [
    [I('L’huile emporte les herbes chez les voisins ! Tape, tape !'), G('Je tape. Je tape toujours.')],
    [G('Pourquoi « chien » ?'), I('Personne n’est d’accord. J’ai lu trois versions.')],
  ],
};

export const VICTORY_TALKS: Talk[] = [
  [I('On forme un excellent mélange !'), G('On forme un excellent chantier.')],
  [I('J’ai noté dix-sept observations.'), G('J’ai noté une douleur au dos.')],
  [I('Tu as souri !'), G('C’était le piment.')],
  [G('Pas mal, les bulles.'), I('Un compliment ! Je le date !')],
  [I('Victoire ! Pourcentage de sauce sur le plafond : quarante.'), G('Le plafond, c’est toi qui le fais.')],
  [G('Service terminé.'), I('Expérience numéro un terminée.'), G('Il y en aura d’autres ?'), I('Mille.'), G('…Formidable.')],
];

export const DEFEAT_TALKS: Talk[] = [
  [I('Échec ! C’est très instructif !'), G('Instruis-toi en reculant.')],
  [G('On s’est fait retourner.'), I('Comme une crêpe. Trajectoire impeccable.')],
  [I('Je change la concentration.'), G('Change aussi le plan.'), I('Quel plan ?'), G('Voilà.')],
  [G('Tu vas bien ?'), I('J’ai du soja dans une chaussette.'), G('Ça va, donc.')],
  [I('Hypothèse invalidée.'), G('Moi, c’est la soirée entière qui l’est.')],
];
