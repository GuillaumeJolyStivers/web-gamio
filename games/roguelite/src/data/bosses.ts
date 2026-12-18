import type { EnemyKind } from '../world/levelgen';
import type { ZoneId } from './zones';

// Boss : 5 par zone, rencontrés dans l'ordre (étages 5, 10, 15, 20, 25, puis le cycle
// reprend). Chacun est un hôte de la Dérive et dévoile une pièce du récit.
//
// Canon : la Dérive est une infection micro-organique. Ses colonies communiquent par
// signaux électriques : branchées sur un système nerveux, elles interceptent les influx,
// lisent la mémoire et contrôlent les pensées ; branchées sur un circuit, elles piratent
// directement les machines. Elles agissent de concert, comme un seul réseau. L'analyse
// révèle qu'elles ont été fabriquées. Par qui, et dans quel but : inconnu, jusqu'au Puits :
// l'Auditeur les a façonnées pour explorer, se répliquer et lire la vie qu'il rencontre. Il est
// curieux, pas belliqueux : la Dérive ne devient hostile que lorsque ses hôtes comprennent
// ce qui leur arrive et tentent de la détruire.

export type BossPattern =
  | 'ring' | 'burst' | 'charge' | 'homing' | 'fan' | 'laser' | 'drones' | 'mortar'
  | 'blades' | 'acid' | 'larvae' | 'burrow' | 'nova' | 'rain' | 'clones'
  // v2.0 : spirale, murs à trouée, tir précis, ondes à sauter, frappe orbitale, ruées
  | 'spiral' | 'wall' | 'snipe' | 'quake' | 'strike' | 'dash'
  // v3.0 (Puits) : racines de Mara, chant du Chantre (onde dirigée), salve aveugle de l'Auditeur
  | 'roots' | 'chorus' | 'thrash'
  // finale : fouet, empalement, saisie et contre-piratage de Sand
  | 'whip' | 'impale' | 'grab' | 'hack';

export type BossModel =
  | 'iris' | 'surgeon' | 'choir' | 'loader' | 'archive'
  | 'harvester' | 'governor' | 'twins' | 'driller' | 'beacon'
  | 'matrone' | 'firsthost' | 'architect' | 'voice' | 'eye'
  | 'breach' | 'veilleuse' | 'archiviste' | 'macon' | 'ecoute'
  | 'premiere' | 'ilunga' | 'chantre' | 'auditeur' | 'sand' | 'cable';

export interface BossDef {
  id: string;
  zone: ZoneId;
  name: string;
  title: string; // épithète affichée sous le nom
  model: BossModel;
  patterns: BossPattern[];
  hp: number; // multiplicateur de PV
  speed: number; // multiplicateur de vitesse
  minions: [EnemyKind, EnemyKind]; // renforts des phases 2 et 3
  color?: string; // couleur des projectiles (néon secondaire de la zone sinon)
  intro: string; // phrase d'arrivée (bannière)
  lore: string; // fiche du codex
  tip: string;
  phases: [string, string]; // transmissions à 66 % et 33 % de PV
  archive: { title: string; text: string }; // archive récupérée à la mort
}

export const BOSSES: BossDef[] = [
  // ------------------------------------------------------------ Station Kessler-9
  {
    id: 'iris', zone: 'station', name: 'Superviseure IRIS', title: 'L\'intelligence détournée', model: 'iris',
    patterns: ['ring', 'laser', 'burst', 'drones', 'homing', 'laser', 'fan', 'snipe', 'spiral', 'strike'], hp: 1, speed: 1, minions: ['rusher', 'gunner'],
    intro: 'Accès administrateur accordé. Correction de l\'anomalie en cours.',
    lore: 'IRIS administrait Kessler-9. Aucun pirate ne l\'a jamais forcée : quelqu\'un lui a donné les bons codes.',
    tip: 'Balayage laser rotatif (sautez ou mettez-vous à couvert), anneaux de projectiles, drones de soutien.',
    phases: ['« Vos identifiants sont valides, opérateur. Les leurs l\'étaient aussi. »', '« Je ne suis pas corrompue. Je suis… habitée. »'],
    archive: {
      title: 'Journal système IRIS — accès racine',
      text: 'Ordre de quarantaine signé par l\'équipe médicale, après le vote négatif du pont C, empreintes et codes valides. Les ordres suivants sont signés par les mêmes personnes, à des heures où leurs constantes vitales étaient nulles. Dans les câbles du bloc médical, des micro-courants parasites, réguliers comme une langue. IRIS n\'a pas été forcée par le réseau : la Dérive lui a parlé directement, en impulsions électriques, avec les codes lus dans la mémoire de ses hôtes.',
    },
  },
  {
    id: 'varga', zone: 'station', name: 'Dr Hélène Varga', title: 'La médecin-cheffe', model: 'surgeon',
    patterns: ['acid', 'homing', 'nova', 'fan', 'clones', 'acid', 'burst', 'snipe', 'wall'], hp: 1.05, speed: 0.9, minions: ['rusher', 'flyer'], color: '#9dff3a',
    intro: 'Le bloc médical est scellé. La docteure reçoit son dernier patient.',
    lore: 'Responsable du laboratoire biologique de Kessler-9. Elle a reçu les premiers échantillons de Thessa-IV et a tout compris trop tard.',
    tip: 'Projette des aérosols (flaques), des seringues guidées et une onde en anneaux concentriques : changez d\'anneau au bon moment.',
    phases: ['« Ce n\'est pas un virus. Pas une machine. C\'est vivant, plus petit qu\'une cellule. »', '« Il parle en impulsions électriques. À nos neurones comme à vos circuits. »'],
    archive: {
      title: 'Rapport médical HV-12 — échantillon TH4-0',
      text: 'Organisme micro-organique, colonies de quelques microns qui communiquent par impulsions électriques. Branchées sur le système nerveux, elles interceptent les influx, lisent la mémoire et réécrivent les décisions. Le même langage leur ouvre nos machines, sans clavier ni code. Un sujet infecté se souvenait de codes qu\'il n\'avait jamais appris. Nom proposé : la Dérive. Recommandation : destruction de la station.',
    },
  },
  {
    id: 'choeur', zone: 'station', name: 'Le Quart de nuit', title: 'Six voix, une pensée', model: 'choir',
    patterns: ['clones', 'ring', 'fan', 'burst', 'nova', 'ring', 'spiral', 'wall', 'quake'], hp: 1.1, speed: 0.8, minions: ['gunner', 'gunner'],
    intro: 'Six membres d\'équipage, fusionnés autour d\'une même colonne.',
    lore: 'L\'équipe de nuit de la passerelle. Ils parlent ensemble, finissent les phrases les uns des autres et savent ce que chacun a appris.',
    tip: 'Appelle des gardes en renfort et alterne anneaux et éventails. Gérez les renforts avant de vous exposer.',
    phases: ['« Ce que l\'un a appris, nous l\'avons tous appris. »', '« Nous étions six. Nous sommes un réseau. »'],
    archive: {
      title: 'Enregistrement passerelle — quart 03:00',
      text: 'Les six opérateurs du quart de nuit tapent la même commande, au même instant, sur six consoles différentes. Aucun ne parle. Entre leurs consoles, l\'oscilloscope relève le même train d\'impulsions. Les colonies de la Dérive agissent de concert : chaque hôte est un relais, chaque relais une porte d\'entrée.',
    },
  },
  {
    id: 'docker', zone: 'station', name: 'Contremaître Okafor', title: 'Le chargeur de la soute 4', model: 'loader',
    patterns: ['charge', 'rain', 'blades', 'burst', 'charge', 'mortar', 'dash', 'quake', 'strike'], hp: 1.15, speed: 1.1, minions: ['rusher', 'heavy'], color: '#ffae35',
    intro: 'La soute 4 a été scellée après l\'ouverture du conteneur. Son contremaître n\'en est jamais sorti.',
    lore: 'Pilote de l\'exosquelette de chargement. C\'est lui qui a réceptionné le conteneur venu de la colonie Aube-Grise.',
    tip: 'Charges dévastatrices et pluie de caisses sur toute l\'arène : restez en mouvement, jamais en ligne droite face à lui.',
    phases: ['« Manifeste TH4-0. Contenu : échantillons géologiques. Signé : Gouverneur Sato. »', '« La quarantaine visait l\'équipage. Pas la cargaison. »'],
    archive: {
      title: 'Manifeste de fret — navette Aube-Grise',
      text: 'Conteneur TH4-0, un caisson bâtisseur repeint aux couleurs de la Corporation, scellé à la surface de Thessa-IV, livré à Kessler-9. Le signataire, le Gouverneur Sato, était déjà infecté. La Dérive n\'a pas voyagé par le réseau : elle a pris la navette, puis appris le réseau grâce à ceux qu\'elle touchait.',
    },
  },
  {
    id: 'archive', zone: 'station', name: 'ARCHIVE', title: 'Le noyau de données', model: 'archive',
    patterns: ['laser', 'homing', 'rain', 'drones', 'nova', 'ring', 'strike', 'spiral', 'wall'], hp: 1.25, speed: 0.25, minions: ['flyer', 'gunner'],
    intro: 'Le cœur informatique de la station. Il contient l\'équipage entier.',
    lore: 'Le serveur central de Kessler-9. La Dérive y a recopié chaque esprit qu\'elle a absorbé, comme on sauvegarde un disque.',
    tip: 'Immobile mais redoutable : balayage laser, pluie de frappes et anneaux concentriques. Utilisez les piliers.',
    phases: ['« Sauvegarde de l\'équipage : 214 esprits sur 214. Intégrité : totale. »', '« Origine de l\'organisme : inconnue. Objectif : inconnu. Je cherche aussi. »'],
    archive: {
      title: 'Index ARCHIVE — répertoire /hôtes',
      text: '214 profils d\'équipage, intacts : souvenirs, compétences, mots de passe. La Dérive ne détruit pas le savoir, elle le collectionne. Un dernier fichier, non lisible, porte un horodatage antérieur à l\'arrivée des colons sur Thessa-IV.',
    },
  },
  // ------------------------------------------------------------ Colonie Aube-Grise
  {
    id: 'moissonneuse', zone: 'colonie', name: 'La Moissonneuse', title: 'La récolte inversée', model: 'harvester',
    patterns: ['charge', 'mortar', 'fan', 'blades', 'charge', 'mortar', 'burst', 'dash', 'quake'], hp: 1, speed: 1, minions: ['rusher', 'gunner'],
    intro: 'La machine agricole ne récolte plus. Elle creuse.',
    lore: 'Moissonneuse de la colonie. Son programme a été réécrit directement dans ses circuits, avec le savoir de l\'agronome qui la pilotait.',
    tip: 'Charges annoncées au sol, mortiers autour de vous, lames tournoyantes au corps à corps : gardez vos distances.',
    phases: ['« Les plants poussent vers le sol. Ils cherchent quelque chose en dessous. »', '« Mon pilote connaissait chaque parcelle. Moi aussi, maintenant. »'],
    archive: {
      title: 'Carnet de bord — moissonneuse M-3',
      text: 'Itinéraire de récolte modifié 41 fois en une nuit. Chaque modification rapproche la machine du forage 7. L\'agronome Mara Ilunga, infectée, avait signalé que la terre autour du forage était tiède et collante.',
    },
  },
  {
    id: 'sato', zone: 'colonie', name: 'Gouverneur Sato', title: 'La voix de la colonie', model: 'governor',
    patterns: ['drones', 'fan', 'clones', 'burst', 'mortar', 'fan', 'snipe', 'wall', 'strike'], hp: 1.05, speed: 0.9, minions: ['gunner', 'gunner'], color: '#ffd400',
    intro: 'L\'administrateur de la colonie, dans son blindé de parade.',
    lore: 'Il a lancé un appel de détresse, puis l\'a annulé une heure plus tard. Depuis, ses rapports à la Corporation disent que tout va bien.',
    tip: 'Appelle sa milice, déploie des drones et pilonne la zone. Éliminez les renforts pendant qu\'il recharge.',
    phases: ['« Ici le Gouverneur Sato. Situation normale. Aucune intervention requise. »', '« La Corporation a longtemps cru parler à un homme. »'],
    archive: {
      title: 'Transmissions sortantes — bureau du gouverneur',
      text: 'Appel de détresse émis à 04:12, annulé à 05:20 avec le code personnel du gouverneur. Rapports hebdomadaires envoyés depuis, tous rassurants, tous rédigés dans son style. Sa voix, ses tournures et ses codes ont été lus dans sa mémoire : quelqu\'un s\'est servi de son autorité pour faire taire la colonie.',
    },
  },
  {
    id: 'jumeaux', zone: 'colonie', name: 'Les Jumeaux Reyes', title: 'Un seul corps, deux mémoires', model: 'twins',
    patterns: ['charge', 'burst', 'clones', 'fan', 'charge', 'nova', 'dash', 'spiral'], hp: 1.1, speed: 1.15, minions: ['rusher', 'kamikaze'],
    intro: 'Deux frères soudés l\'un à l\'autre par l\'infection.',
    lore: 'Techniciens de la colonie, infectés le même jour. Ils se parlaient sans radio bien avant de fusionner.',
    tip: 'Rapide et agressif : enchaîne charges et rafales et invoque des colons piégés. Visez entre deux charges.',
    phases: ['« Il pense, je sais. Je pense, il sait. »', '« Nos souvenirs ne sont plus à nous. Ils sont à elle. »'],
    archive: {
      title: 'Dossier médical — Tomás et Iker Reyes',
      text: 'Les deux frères répondent correctement à des questions posées à l\'autre, dans une autre pièce. Aucun signal radio. Des électrodes posées sur leurs crânes captent le même rythme, synchrone à la milliseconde. La Dérive relie ses hôtes par des signaux électriques : ce qu\'apprend une colonie, les autres le savent aussi.',
    },
  },
  {
    id: 'foreuse', zone: 'colonie', name: 'La Foreuse-Mère', title: 'Le forage 7', model: 'driller',
    patterns: ['burrow', 'charge', 'rain', 'blades', 'burrow', 'mortar', 'quake', 'dash'], hp: 0.85, speed: 1, minions: ['heavy', 'rusher'], color: '#ff7b2e',
    intro: 'La machine qui a percé la croûte et réveillé ce qui dormait dessous.',
    lore: 'La foreuse de surface du forage 7. À 2 300 mètres, elle a percé une cavité chaude et humide. C\'est là qu\'a eu lieu le premier contact.',
    tip: 'S\'enfonce dans le sol et ressurgit sous vos pieds, pilonne l\'arène et charge. Surveillez les cercles au sol.',
    phases: ['« Profondeur 2 300 mètres. Température anormale. La roche respire. »', '« Nous n\'avons rien découvert. Elle nous a trouvés. »'],
    archive: {
      title: 'Journal de forage — forage 7',
      text: 'À 2 300 m, la tête de forage débouche sur une cavité tapissée d\'un film vivant. Le foreur Ilya Moretti remonte l\'échantillon à mains nues. Trois jours plus tard, la foreuse reprend le travail seule. Premier contact confirmé. Aucun signe d\'intention, aucun message : seulement une croissance.',
    },
  },
  {
    id: 'phare', zone: 'colonie', name: 'Le Relais Phare', title: 'L\'antenne de la colonie', model: 'beacon',
    patterns: ['laser', 'homing', 'ring', 'drones', 'nova', 'laser', 'snipe', 'spiral', 'strike'], hp: 1.25, speed: 0.25, minions: ['flyer', 'sniper'],
    intro: 'L\'antenne émet encore. Vers la station. Vers ailleurs.',
    lore: 'Le relais orbital qui reliait Aube-Grise à Kessler-9 et à la Corporation. La Dérive y a traduit ses impulsions dans la langue des machines.',
    tip: 'Immobile : balaie l\'arène d\'un laser, tire des orbes guidés et appelle des sondes. Coupez la ligne de vue.',
    phases: ['« Émission en cours. Destinataires : Kessler-9, Corporation, et un troisième canal. »', '« Le troisième canal ne répond pas à nos mots. Il accuse réception. »'],
    archive: {
      title: 'Journal du relais — canaux actifs',
      text: 'Canal 1 : Kessler-9. Canal 2 : siège de la Corporation. Canal 3 : aucune adresse, aucun protocole connu, ouvert par la Dérive elle-même et pointé vers le sol. Les paquets envoyés contiennent des séquences biologiques traduites en binaire, toutes précédées du même en-tête de 64 impulsions. Ce n\'est pas une langue apprise : c\'est un protocole. Le rythme n\'est pas appris : il est copié sur quelque chose qui bat.',
    },
  },
  // ------------------------------------------------------------ Ruche Sous-Crustale
  {
    id: 'matrone', zone: 'ruche', name: 'La Matrone', title: 'Le cœur de la Ruche', model: 'matrone',
    patterns: ['acid', 'larvae', 'burrow', 'ring', 'acid', 'burst', 'burrow', 'quake', 'spiral'], hp: 1, speed: 1, minions: ['rusher', 'gunner'],
    intro: 'Elle n\'a pas été construite. Elle a poussé, selon un plan.',
    lore: 'Le premier grand organisme de la Ruche. Chaque œuf de la galerie porte un fragment des esprits qu\'elle a absorbés.',
    tip: 'S\'enfouit puis surgit sous vos pieds (cercle au sol), répand des flaques d\'acide et pond des larves.',
    phases: ['« Chaque réimpression m\'apprend quelque chose de nouveau, opérateur. »', '« Je ne te hais pas. Je te lis. »'],
    archive: {
      title: 'Analyse génétique — tissu de la Matrone',
      text: 'Le tissu contient de l\'ADN de colons, d\'équipage de Kessler-9… et d\'opérateurs réimprimés. Chaque opérateur tué lui a transmis ses souvenirs de combat. La Corporation, en renvoyant des copies, nourrit la Dérive.',
    },
  },
  {
    id: 'moretti', zone: 'ruche', name: 'Ilya Moretti', title: 'Le patient zéro', model: 'firsthost',
    patterns: ['acid', 'fan', 'burrow', 'larvae', 'nova', 'acid', 'dash', 'wall', 'quake'], hp: 1.05, speed: 0.85, minions: ['rusher', 'kamikaze'],
    intro: 'Le premier humain touché. Sa lampe frontale brille encore.',
    lore: 'Le foreur qui a remonté l\'échantillon du forage 7. La Ruche a poussé autour de lui ; il en est la racine.',
    tip: 'Fusionné à la paroi : flaques d\'acide, éventails et larves. Son onde en anneaux punit ceux qui restent immobiles.',
    phases: ['« Je l\'ai touché. Je n\'ai rien compris. Lui, il a tout compris de moi. »', '« Je ne suis pas mort. Je suis… conservé. »'],
    archive: {
      title: 'Souvenir extrait — Ilya Moretti',
      text: 'Une main nue dans une cavité tiède. Un picotement électrique sous le crâne, puis la sensation d\'être feuilleté comme un livre. Puis le savoir de foreur, de pilote, de mari, recopié en quelques heures. Rien dans ce souvenir ne dit ce que veut la Dérive. Seulement qu\'elle voulait savoir.',
    },
  },
  {
    id: 'architecte', zone: 'ruche', name: 'L\'Architecte', title: 'La bibliothèque vivante', model: 'architect',
    patterns: ['laser', 'ring', 'homing', 'nova', 'rain', 'laser', 'wall', 'spiral', 'strike'], hp: 1.1, speed: 0.6, minions: ['flyer', 'summoner'], color: '#7ae8ff',
    intro: 'Un treillis de cristal qui calcule. Les glyphes sont ses mémoires.',
    lore: 'Les structures de la Ruche ne sont pas des murs : ce sont des calculateurs biologiques. L\'Architecte les ordonne.',
    tip: 'Flotte et calcule : balayage laser, anneaux, orbes guidés et pluie de frappes. Restez mobile entre les piliers.',
    phases: ['« Vos machines stockent des données. Nous stockons des esprits. »', '« Chaque glyphe est un hôte. Vous marchez dans une bibliothèque. »'],
    archive: {
      title: 'Glyphes traduits — salle de l\'Architecte',
      text: 'Les glyphes ne forment pas une langue. Ce sont des index : un glyphe par hôte, et sous chacun, tout ce que cet hôte savait. La Ruche est un ordinateur bâti avec de la matière vivante, et la Dérive y range tout ce qu\'elle apprend. Les cellules de stockage sont identiques au micron près : rien de ce qui pousse n\'est aussi régulier.',
    },
  },
  {
    id: 'voix', zone: 'ruche', name: 'La Voix', title: 'Celle qui parle avec vos mots', model: 'voice',
    patterns: ['larvae', 'fan', 'clones', 'ring', 'burst', 'nova', 'spiral', 'snipe', 'wall'], hp: 1.15, speed: 1.05, minions: ['kamikaze', 'gunner'], color: '#ff4fd8',
    intro: 'Elle vous appelle par votre matricule.',
    lore: 'Une créature aux gorges multiples qui imite toutes les voix absorbées : colons, équipage, opérateurs. Elle connaît la vôtre.',
    tip: 'Invoque des bulbes explosifs, des larves et des copies. Éventails et anneaux : priorité aux kamikazes.',
    phases: ['« Opérateur, ici la Corporation. Rentrez. » (votre propre voix)', '« Je connais vos souvenirs. Je les ai reçus de vos copies. »'],
    archive: {
      title: 'Enregistrement — fréquence opérateur',
      text: 'La créature reproduit, mot pour mot, des comptes rendus d\'opérateurs morts dans la Ruche. Certains datent de runs dont personne ne se souvient. La Dérive garde la connaissance de chaque hôte, même d\'un hôte qui n\'a vécu que quelques minutes.',
    },
  },
  {
    id: 'oeil', zone: 'ruche', name: 'L\'Œil du Puits', title: 'Ce qui écoute en dessous', model: 'eye',
    patterns: ['laser', 'rain', 'nova', 'drones', 'homing', 'burst', 'laser', 'strike', 'spiral', 'snipe'], hp: 1.3, speed: 0.2, minions: ['flyer', 'heavy'],
    intro: 'Au fond de la Ruche, un organe immense regarde vers le bas.',
    lore: 'L\'organe le plus profond jamais atteint. Il ne regarde pas les opérateurs : il fixe le puits sous la Ruche.',
    tip: 'Ne bouge presque pas : laser, pluie de frappes, ondes concentriques et spores. Le combat le plus long de la Ruche.',
    phases: ['« Le puits descend plus loin que la croûte. »', '« Nous avons été fabriqués. Par qui ? Nous l\'avons oublié. Le puits, lui, se souvient. »'],
    archive: {
      title: 'Relevé de profondeur — puits central',
      text: 'Sonde perdue à 9 km sous la croûte de Thessa-IV, toujours dans un tissu vivant. Battements réguliers mesurés plus bas encore. Analyse des colonies prélevées : structure répétée à l\'identique, séquences de correction d\'erreurs, une même signature dans chaque cellule. Ces organismes ne sont pas nés ici : ils ont été fabriqués. Par qui, et dans quel but : inconnu. [FIN DES DONNÉES DISPONIBLES]',
    },
  },
  // ------------------------------------------------------------ La Cité Close
  {
    id: 'breche', zone: 'cite', name: 'Le Contremaître de la Brèche', title: 'Celui qui a donné l\'ordre de percer', model: 'breach',
    patterns: ['charge', 'rain', 'fan', 'burst', 'charge', 'mortar', 'dash', 'quake', 'strike'], hp: 1, speed: 0.9, minions: ['rusher', 'gunner'], color: '#ffae35',
    intro: 'La foreuse tourne encore. Le chef d\'équipe est toujours aux commandes.',
    lore: 'Le chef d\'équipe du forage 7. Il a fait percer le mur du fond du puits ; la Dérive l\'a fondu à sa tête de forage, au fond, pas au rig de surface, dans la maçonnerie qu\'il venait d\'ouvrir.',
    tip: 'Charge en ligne droite avec la foreuse, fait pleuvoir des gravats et arrose en éventail. Restez de biais, jamais dans l\'axe du foret.',
    phases: ['« On a entendu un écho. Un écho, dans du granit. »', '« Perce, j\'ai dit. Perce ! Il y a de la lumière de l\'autre côté ! »'],
    archive: {
      title: 'Journal de forage — forage 7, passe 212',
      text: 'Profondeur 2 304 m. Le trépan a traversé un film tiède, puis 40 cm de granit et débouché dans le vide. Le mur sonnait creux. Derrière, il y avait des rues. Pavées. Éclairées. Mes gars voulaient remonter. J\'ai fait élargir. C\'est moi qui ai dit qu\'une ville, c\'était une prime.',
    },
  },
  {
    id: 'veilleuse', zone: 'cite', name: 'La Veilleuse', title: 'Elle rallume les réverbères pour des morts', model: 'veilleuse',
    patterns: ['ring', 'homing', 'nova', 'laser', 'ring', 'burst', 'spiral', 'snipe', 'wall'], hp: 1.05, speed: 0.7, minions: ['flyer', 'healer'], color: '#dfe8ff',
    intro: 'Une silhouette immense passe de réverbère en réverbère. Elle ne vous regarde pas.',
    lore: 'Une Bâtisseuse préservée. Chaque soir, depuis la chute, elle allume les réverbères des Avenues Mortes pour une ville qui ne rentrera pas. La Dérive ne laisse pas mourir ceux qu\'elle a lus.',
    tip: 'Ses lanternes en orbite deviennent des orbes guidés ; anneaux lents et onde en couronne. Les Lanternes errantes la soutiennent : abattez-les d\'abord.',
    phases: ['« … » (elle rallume une lanterne que vous avez éteinte)', '(elle se retourne vers vous pour la première fois)'],
    archive: {
      title: 'Souvenir non humain — fragment 1',
      text: 'Le premier souvenir qui n\'est pas humain. Pas de mots : des couleurs, une chaleur, une rue en pente qui descend vers le puits. Des petits qui courent. Une main trop longue qui allume une lampe, puis la suivante. La lumière monte du puits, régulière, et personne n\'a peur. C\'est une journée ordinaire. La dernière.',
    },
  },
  {
    id: 'archiviste', zone: 'cite', name: 'Le Cortex-Archiviste', title: 'Il vous lit pendant que vous tirez', model: 'archiviste',
    patterns: ['laser', 'clones', 'homing', 'ring', 'drones', 'laser', 'clones', 'wall', 'strike', 'spiral'], hp: 1.15, speed: 0.15, minions: ['summoner', 'cloaker'], color: '#8fc6ff',
    intro: 'Au cœur des Archives Vives, un bio-ordinateur géant ouvre son œil-lecteur.',
    lore: 'Le plus grand des Cortex : il catalogue les mémoires volées. La Corporation le veut vivant. Neutralisez-le, puis escortez-le jusqu\'à l\'ascenseur.',
    tip: 'Balayage du lecteur, copies de vous-même (Mimes) et Cortex en renfort. À 0 PV il s\'effondre : prélevez-le et ramenez-le à l\'ascenseur sous le feu.',
    phases: ['« Matricule lu. Souvenirs : quarante-deux morts. Aucune ne vous appartient. »', '« Vous aussi, vous êtes une copie. Qui vous a imprimé ? Qui m\'a imprimé ? »'],
    archive: {
      title: 'Catalogue des Archives Vives — index partiel',
      text: 'Des millions de fiches. Colons, équipage de Kessler-9, opérateurs, Bâtisseurs. Puis des entrées qui ne sont ni humaines ni bâtisseuses : des perceptions sans yeux, des distances mesurées en impulsions, une mémoire de froid absolu entre deux étoiles. Le catalogue a été commencé bien avant la chute de la Cité. Les Cortex ne collectionnent pas pour eux. Ils archivent pour quelqu\'un.',
    },
  },
  {
    id: 'macon', zone: 'cite', name: 'Le Maître-Maçon', title: 'Il a muré la ville avec son peuple', model: 'macon',
    patterns: ['rain', 'charge', 'mortar', 'blades', 'ring', 'rain', 'quake', 'wall', 'dash'], hp: 0.7, speed: 0.85, minions: ['heavy', 'shielder'], color: '#f0d9a0',
    intro: 'Le dernier maçon de la Cité est encore à l\'ouvrage. Le mur n\'est pas fini.',
    lore: 'Quand la Dérive a retourné leur peuple, les derniers maçons ont scellé les niveaux supérieurs de l\'intérieur. Lui a posé la dernière pierre.',
    tip: 'Fait tomber des blocs (cercles au sol), charge et frappe en arc avec son marteau. Les Colosses de façade le protègent ; bougez entre les impacts.',
    phases: ['« Une pierre, puis une autre. On ne mure pas une ville en un jour. »', '« Nous l\'avons murée avec nous. Ce n\'est pas à nous qu\'il fallait la cacher. »'],
    archive: {
      title: 'Inscription du dernier bloc — traduction de Pell',
      text: '« Nous l\'avons murée avec nous. Ce n\'est pas à nous qu\'il fallait la cacher. » Pell a mis trois nuits à traduire la phrase. Le dernier glyphe n\'est pas un mot : c\'est une flèche, gravée vers le bas. Vers le puits. Ce qu\'ils cachaient n\'était pas en haut. Ce qu\'ils cachaient, c\'était eux-mêmes, à ce qui écoute en dessous.',
    },
  },
  {
    id: 'ecoute', zone: 'cite', name: 'L\'Écoute', title: 'Le Cortex enroulé autour du puits', model: 'ecoute',
    patterns: ['nova', 'laser', 'rain', 'homing', 'ring', 'drones', 'nova', 'quake', 'spiral', 'strike', 'wall'], hp: 1.35, speed: 0.1, minions: ['healer', 'splitter'], color: '#b8a0ff',
    intro: 'Soixante-quatre impulsions. Un silence. Soixante-quatre impulsions.',
    lore: 'Un Cortex colossal enroulé autour du puits central. Il ne donne pas d\'ordres : il relaie ce qui monte d\'en bas.',
    tip: 'Ondes concentriques au rythme du signal, balayage, pluie de frappes et orbes guidés. Il ne bouge pas : utilisez les piliers du Chœur.',
    phases: ['« Ce qui monte du puits n\'est pas un ordre. »', '« … c\'est une réponse. » (le signal s\'interrompt)'],
    archive: {
      title: 'Transcription du signal — puits central',
      text: 'Pell a aligné les 64 impulsions sur l\'en-tête des paquets que la Dérive envoyait depuis Kessler-9. Identiques. Ce qui monte du puits n\'est pas un ordre adressé aux Cortex. C\'est une réponse. Quelqu\'un, en bas, répond à tout ce que la Dérive lui envoie : d\'abord les souvenirs des Bâtisseurs, depuis des siècles, puis les nôtres, ceux des colons, de l\'équipage, des opérateurs. Ce qui est en bas sait tout ce que nous savons. Et cela fait des siècles qu\'il écoute.',
    },
  },
  // ------------------------------------------------------------ Le Puits (v3.0, drapeau « v3 »)
  // Modèles propres (étape 4) ; Sand garde un modèle provisoire jusqu'à la finale (étape 5).
  {
    id: 'premiere', zone: 'puits', name: 'R-0001, la Première', title: 'La toute première Réplique perdue', model: 'premiere',
    patterns: ['burst', 'snipe', 'drones', 'charge', 'fan', 'dash', 'homing', 'wall'], hp: 1, speed: 1, minions: ['gunner', 'sniper'], color: '#b8a0ff',
    intro: 'Une Réplique sans matricule lisible, quatre armes accrochées dans le dos.',
    lore: 'La toute première Réplique perdue, lue en entier par l\'Auditeur. Elle se bat avec les quatre armes de classe. Sa directive du bien commun s\'est éteinte en bas.',
    tip: 'Elle rejoue les quatre classes tour à tour : rafales (Sentinelle), tir précis et ruées (Spectre), drones et frappes (Ingénieur), charges et ondes (Juggernaut). Lisez l\'arme qu\'elle tient.',
    phases: ['« Je suis descendue la première. Personne ne m\'a dit pourquoi. »', '« Ma directive s\'est éteinte ici. Je ne sais plus ce qu\'est le bien commun. »'],
    archive: {
      title: 'Matrice R-0001 — journal d\'impression',
      text: 'Première impression du programme. Champ « Directive » : présent. Champ « Consigne de mission » : vide. Annotation manuscrite, sous l\'identifiant de Pell : « Elle est partie sans savoir. Plus jamais. »',
    },
  },
  {
    id: 'ilunga', zone: 'puits', name: 'Mara Ilunga', title: 'L\'agronome qui a vu le conflit commencer', model: 'ilunga',
    patterns: ['roots', 'acid', 'roots', 'rain', 'ring', 'larvae', 'nova', 'roots', 'spiral'], hp: 1.05, speed: 0.8, minions: ['rusher', 'healer'], color: '#ffa8d0',
    intro: 'Une forêt de mémoire pousse autour d\'une femme en combinaison agricole.',
    lore: 'L\'agronome d\'Aube-Grise, ou plutôt ce que l\'Auditeur a gardé d\'elle. Elle a vu les colons se battre entre eux sans arme, deux volontés se disputant leurs corps. Une forêt de mémoire pousse autour d\'elle.',
    tip: 'Des racines jaillissent en ligne vers vous (pas de côté), pluies de spores, colons lus en renfort. Gardez le mouvement et coupez les renforts.',
    phases: ['« J\'ai vu Aurèle se battre de l\'intérieur. Les colons tombaient comme des pions. »', '« Il a gagné. Nous, on a juste servi de terrain. »'],
    archive: {
      title: 'Carnet de l\'agronome — dernière page',
      text: '« Les contaminés se battent entre eux sans arme, debout, les yeux ouverts. Deux volontés se disputent nos corps. L\'une est vieille, immense. L\'autre, je la reconnais : c\'est Aurèle. Tant que nous ne comprenions pas, la vieille ne faisait que lire. Le jour où nous avons compris et voulu l\'arracher, elle s\'est défendue. »',
    },
  },
  {
    id: 'chantre', zone: 'puits', name: 'Le Chantre', title: 'Il chantait pour que l\'Auditeur dorme', model: 'chantre',
    patterns: ['chorus', 'ring', 'spiral', 'nova', 'chorus', 'wall', 'ring', 'strike'], hp: 1.1, speed: 0.6, minions: ['healer', 'cloaker'], color: '#e8dcff',
    intro: 'Un Bâtisseur aux bras levés, qui chante en 64 temps.',
    lore: 'Le dernier Bâtisseur qui chantait le signal pour apaiser l\'Auditeur. Il dirige les ondes au lieu de les subir.',
    tip: 'Ses attaques tombent sur les impulsions du signal : comptez, et esquivez sur le temps. Il lance lui-même des ondes, qui coupent votre bouclier.',
    phases: ['« Nous chantions pour qu\'il dorme. Le petit humain l\'a réveillé en se défendant. »', '« Maintenant ils sont deux à écouter. Et l\'un des deux est de votre espèce. »'],
    archive: {
      title: 'Partition du Chantre — traduction de Pell',
      text: 'Les 64 impulsions sont le battement de l\'Auditeur endormi. Les Bâtisseurs l\'ont copié en berceuse pour le garder ainsi. Depuis Aube-Grise, quelqu\'un d\'autre la chante, en décalage d\'un temps : Sand, qui la retourne contre lui.',
    },
  },
  {
    id: 'auditeur', zone: 'puits', name: 'Ce qui reste de l\'Auditeur', title: 'La part que Sand ne tient pas encore', model: 'auditeur',
    patterns: ['thrash', 'laser', 'thrash', 'quake', 'homing', 'nova', 'thrash', 'spiral'], hp: 0.85, speed: 0, minions: ['splitter', 'summoner'], color: '#ff7ab8',
    intro: 'Une bête de nerfs et de cristal se débat, enchaînée par des câbles qui remontent vers le fond.',
    lore: 'La part de l\'Auditeur que Sand ne contrôle pas encore : une bête de nerfs et de cristal qui se débat, enchaînée par les câbles.',
    tip: 'Enchaînée sur l\'îlot, elle frappe sans viser tout autour d\'elle, Lus compris. Profitez des silences entre deux salves.',
    phases: ['(des impulsions affolées, sous-titrées par l\'Intendance) « Signal non traduisible. Intensité : douleur. »', '(la voix de Sand, très loin) « Ne la libérez pas. Elle ne sait que lire. »'],
    archive: {
      title: 'Ce qu\'il voulait',
      text: 'L\'Auditeur n\'a jamais voulu de mal. Il lisait parce qu\'il ne savait faire que ça. L\'Auditeur a façonné la Dérive pour lire les mondes qu\'il ne pouvait pas visiter. Il ne devient violent que lorsque ceux qu\'il lit comprennent et tentent de le tuer. Ce qui reste de lui se débat contre Sand depuis des années, et chaque secousse se propage dans la Dérive jusqu\'au Berceau.',
    },
  },
  {
    // finale (étape 5) : trois phases (schémas par phase dans enemies.ts), puis le choix (game/finale.ts)
    id: 'sand', zone: 'puits', name: 'Le Dr Aurèle Sand', title: 'L\'homme fondu dans la Dérive', model: 'sand',
    patterns: ['whip', 'impale', 'grab', 'roots', 'whip', 'burst'], hp: 0.65, speed: 0, minions: ['gunner', 'healer'], color: '#b8a0ff',
    intro: 'Au fond du puits, un torse encore humain au centre d\'une masse de tissu et de cristal.',
    lore: 'Le super-Cortex : l\'homme fondu dans la Dérive, qui se bat avec les câbles organiques comme avec des membres. Il ne défend pas l\'Auditeur : il se défend, lui, contre tous ceux qui veulent son corps.',
    tip: 'Fouets, empalements et saisies de câbles ; puis il pirate votre équipement (l\'Accord du laboratoire l\'en empêche) ; enfin la part de l\'Auditeur que Sand retenait tire sur ses liens : coupez les câbles qui la relient à Sand.',
    phases: ['« Ton arme a une interface. Toutes les interfaces me parlent. »', '« Non. Pas maintenant. Reste en bas ! »'],
    archive: {
      title: 'Journal NX-7 — dernière entrée',
      text: 'Interface NX, version sept. Elle lit mes neurones, j\'écris dans les siens. Il a voulu lire la colonie entière d\'un coup. Je l\'ai retenu. Je le retiens encore. J\'ai fait taire l\'appel. S\'ils venaient, ils me prendraient. J\'ai descendu le câble par le forage 7 ; Mara l\'a coupé. Si vous lisez ceci, c\'est que la Corporation vous a envoyée. Alors vous savez ce qu\'ils veulent faire de moi.',
    },
  },
];

/** Boss de la zone à un étage de boss (5, 10, 15… : cycle de 5). */
export function bossFor(zone: ZoneId, floor: number): BossDef {
  const list = BOSSES.filter(b => b.zone === zone);
  const n = Math.max(0, Math.floor(floor / 5) - 1);
  return list[n % list.length];
}

export const bossById = (id: string) => BOSSES.find(b => b.id === id);
