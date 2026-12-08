import type { EnemyKind } from '../world/levelgen';
import type { ZoneId } from './zones';

// Boss : 5 par zone, rencontrés dans l'ordre (étages 5, 10, 15, 20, 25, puis le cycle
// reprend). Chacun est un hôte de la Dérive et dévoile une pièce du récit.
//
// Canon : la Dérive est une infection micro-organique. Ses colonies communiquent par
// signaux électriques : branchées sur un système nerveux, elles interceptent les influx,
// lisent la mémoire et contrôlent les pensées ; branchées sur un circuit, elles piratent
// directement les machines. Elles agissent de concert, comme un seul réseau. L'analyse
// révèle qu'elles ont été fabriquées. Par qui, et dans quel but : inconnu.

export type BossPattern =
  | 'ring' | 'burst' | 'charge' | 'homing' | 'fan' | 'laser' | 'drones' | 'mortar'
  | 'blades' | 'acid' | 'larvae' | 'burrow' | 'nova' | 'rain' | 'clones';

export type BossModel =
  | 'iris' | 'surgeon' | 'choir' | 'loader' | 'archive'
  | 'harvester' | 'governor' | 'twins' | 'driller' | 'beacon'
  | 'matrone' | 'firsthost' | 'architect' | 'voice' | 'eye';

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
    id: 'iris', zone: 'station', name: 'Superviseur IRIS', title: 'L\'intelligence détournée', model: 'iris',
    patterns: ['ring', 'laser', 'burst', 'drones', 'homing', 'laser', 'fan'], hp: 1, speed: 1, minions: ['rusher', 'gunner'],
    intro: 'Accès administrateur accordé. Correction de l\'anomalie en cours.',
    lore: 'IRIS administrait Kessler-9. Aucun pirate ne l\'a jamais forcée : quelqu\'un lui a donné les bons codes.',
    tip: 'Balayage laser rotatif (sautez ou mettez-vous à couvert), anneaux de projectiles, drones de soutien.',
    phases: ['« Vos identifiants sont valides, opérateur. Les leurs l\'étaient aussi. »', '« Je ne suis pas corrompue. Je suis… habitée. »'],
    archive: {
      title: 'Journal système IRIS — accès racine',
      text: 'Ordre de quarantaine signé par l\'équipe médicale, empreintes et codes valides. Les ordres suivants sont signés par les mêmes personnes, à des heures où leurs constantes vitales étaient nulles. Dans les câbles du bloc médical, des micro-courants parasites, réguliers comme une langue. IRIS n\'a pas été forcée par le réseau : la Dérive lui a parlé directement, en impulsions électriques, avec les codes lus dans la mémoire de ses hôtes.',
    },
  },
  {
    id: 'varga', zone: 'station', name: 'Dr Hélène Varga', title: 'La médecin-cheffe', model: 'surgeon',
    patterns: ['acid', 'homing', 'nova', 'fan', 'clones', 'acid', 'burst'], hp: 1.05, speed: 0.9, minions: ['rusher', 'flyer'], color: '#9dff3a',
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
    patterns: ['clones', 'ring', 'fan', 'burst', 'nova', 'ring'], hp: 1.1, speed: 0.8, minions: ['gunner', 'gunner'],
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
    patterns: ['charge', 'rain', 'blades', 'burst', 'charge', 'mortar'], hp: 1.15, speed: 1.1, minions: ['rusher', 'heavy'], color: '#ffae35',
    intro: 'La soute 4 n\'a jamais été ouverte. Son contremaître non plus n\'en est jamais sorti.',
    lore: 'Pilote de l\'exosquelette de chargement. C\'est lui qui a réceptionné le conteneur venu de la colonie Aube-Grise.',
    tip: 'Charges dévastatrices et pluie de caisses sur toute l\'arène : restez en mouvement, jamais en ligne droite face à lui.',
    phases: ['« Manifeste TH4-0. Contenu : échantillons géologiques. Signé : Gouverneur Sato. »', '« La soute 4 était en quarantaine. Pas la cargaison. »'],
    archive: {
      title: 'Manifeste de fret — navette Aube-Grise',
      text: 'Conteneur TH4-0, scellé à la surface de Thessa-IV, livré à Kessler-9. Le signataire, le Gouverneur Sato, était déjà infecté. La Dérive n\'a pas voyagé par le réseau : elle a pris la navette, puis appris le réseau grâce à ceux qu\'elle touchait.',
    },
  },
  {
    id: 'archive', zone: 'station', name: 'ARCHIVE', title: 'Le noyau de données', model: 'archive',
    patterns: ['laser', 'homing', 'rain', 'drones', 'nova', 'ring'], hp: 1.25, speed: 0.25, minions: ['flyer', 'gunner'],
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
    patterns: ['charge', 'mortar', 'fan', 'blades', 'charge', 'mortar', 'burst'], hp: 1, speed: 1, minions: ['rusher', 'gunner'],
    intro: 'La machine agricole ne récolte plus. Elle creuse.',
    lore: 'Moissonneuse automatisée de la colonie. Son programme a été réécrit directement dans ses circuits, avec le savoir de l\'agronome qui la pilotait.',
    tip: 'Charges annoncées au sol, mortiers autour de vous, lames tournoyantes au corps à corps : gardez vos distances.',
    phases: ['« Les plants poussent vers le sol. Ils cherchent quelque chose en dessous. »', '« Mon pilote connaissait chaque parcelle. Moi aussi, maintenant. »'],
    archive: {
      title: 'Carnet de bord — moissonneuse M-3',
      text: 'Itinéraire de récolte modifié 41 fois en une nuit. Chaque modification rapproche la machine du forage 7. L\'agronome Mara Ilunga, infectée, avait signalé que la terre autour du forage était tiède et collante.',
    },
  },
  {
    id: 'sato', zone: 'colonie', name: 'Gouverneur Sato', title: 'La voix de la colonie', model: 'governor',
    patterns: ['drones', 'fan', 'clones', 'burst', 'mortar', 'fan'], hp: 1.05, speed: 0.9, minions: ['gunner', 'gunner'], color: '#ffd400',
    intro: 'L\'administrateur de la colonie, dans son blindé de parade.',
    lore: 'Il a lancé un appel de détresse, puis l\'a annulé une heure plus tard. Depuis, ses rapports à la Corporation disent que tout va bien.',
    tip: 'Appelle sa milice, déploie des drones et pilonne la zone. Éliminez les renforts pendant qu\'il recharge.',
    phases: ['« Ici le Gouverneur Sato. Situation normale. Aucune intervention requise. »', '« La Corporation croit encore parler à un homme. »'],
    archive: {
      title: 'Transmissions sortantes — bureau du gouverneur',
      text: 'Appel de détresse émis à 04:12, annulé à 05:20 avec le code personnel du gouverneur. Rapports hebdomadaires envoyés depuis, tous rassurants, tous rédigés dans son style. Sa voix, ses tournures et ses codes ont été lus dans sa mémoire : la Dérive a utilisé son autorité pour faire taire la colonie.',
    },
  },
  {
    id: 'jumeaux', zone: 'colonie', name: 'Les Jumeaux Reyes', title: 'Un seul corps, deux mémoires', model: 'twins',
    patterns: ['charge', 'burst', 'clones', 'fan', 'charge', 'nova'], hp: 1.1, speed: 1.15, minions: ['rusher', 'kamikaze'],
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
    patterns: ['burrow', 'charge', 'rain', 'blades', 'burrow', 'mortar'], hp: 1.2, speed: 1, minions: ['heavy', 'rusher'], color: '#ff7b2e',
    intro: 'La machine qui a percé la croûte et réveillé ce qui dormait dessous.',
    lore: 'La foreuse géante du forage 7. À 2 300 mètres, elle a percé une cavité chaude et humide. C\'est là qu\'a eu lieu le premier contact.',
    tip: 'S\'enfonce dans le sol et ressurgit sous vos pieds, pilonne l\'arène et charge. Surveillez les cercles au sol.',
    phases: ['« Profondeur 2 300 mètres. Température anormale. La roche respire. »', '« Nous n\'avons rien découvert. Elle nous a trouvés. »'],
    archive: {
      title: 'Journal de forage — puits 7',
      text: 'À 2 300 m, la tête de forage débouche sur une cavité tapissée d\'un film vivant. Le foreur Ilya Moretti remonte l\'échantillon à mains nues. Trois jours plus tard, la foreuse reprend le travail seule. Premier contact confirmé. Aucun signe d\'intention, aucun message : seulement une croissance.',
    },
  },
  {
    id: 'phare', zone: 'colonie', name: 'Le Relais Phare', title: 'L\'antenne de la colonie', model: 'beacon',
    patterns: ['laser', 'homing', 'ring', 'drones', 'nova', 'laser'], hp: 1.25, speed: 0.25, minions: ['flyer', 'sniper'],
    intro: 'L\'antenne émet encore. Vers la station. Vers ailleurs.',
    lore: 'Le relais orbital qui reliait Aube-Grise à Kessler-9 et à la Corporation. La Dérive y a traduit ses impulsions dans la langue des machines.',
    tip: 'Immobile : balaie l\'arène d\'un laser, tire des orbes guidés et appelle des sondes. Coupez la ligne de vue.',
    phases: ['« Émission en cours. Destinataires : Kessler-9, Corporation, et un troisième canal. »', '« Le troisième canal ne répond pas. Il écoute. »'],
    archive: {
      title: 'Journal du relais — canaux actifs',
      text: 'Canal 1 : Kessler-9. Canal 2 : siège de la Corporation. Canal 3 : aucune adresse, aucun protocole connu, ouvert par la Dérive elle-même et pointé vers le sol. Les paquets envoyés contiennent des séquences biologiques traduites en binaire, toutes précédées du même en-tête de 64 impulsions. Ce n\'est pas une langue apprise : c\'est un protocole.',
    },
  },
  // ------------------------------------------------------------ Ruche Sous-Crustale
  {
    id: 'matrone', zone: 'ruche', name: 'La Matrone', title: 'Le cœur de la Ruche', model: 'matrone',
    patterns: ['acid', 'larvae', 'burrow', 'ring', 'acid', 'burst', 'burrow'], hp: 1, speed: 1, minions: ['rusher', 'gunner'],
    intro: 'Elle n\'a pas été construite. Elle a poussé.',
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
    patterns: ['acid', 'fan', 'burrow', 'larvae', 'nova', 'acid'], hp: 1.05, speed: 0.85, minions: ['rusher', 'kamikaze'],
    intro: 'Le premier humain touché. Sa lampe frontale brille encore.',
    lore: 'Le foreur qui a remonté l\'échantillon du puits 7. La Ruche a poussé autour de lui ; il en est la racine.',
    tip: 'Fusionné à la paroi : flaques d\'acide, éventails et larves. Son onde en anneaux punit ceux qui restent immobiles.',
    phases: ['« Je l\'ai touché. Je n\'ai rien compris. Lui, il a tout compris de moi. »', '« Je ne suis pas mort. Je suis… conservé. »'],
    archive: {
      title: 'Souvenir extrait — Ilya Moretti',
      text: 'Une main gantée dans une cavité tiède. Un picotement électrique sous le crâne, puis la sensation d\'être feuilleté comme un livre. Puis le savoir de foreur, de pilote, de mari, recopié en quelques heures. Rien dans ce souvenir ne dit ce que veut la Dérive. Seulement qu\'elle voulait savoir.',
    },
  },
  {
    id: 'architecte', zone: 'ruche', name: 'L\'Architecte', title: 'La bibliothèque vivante', model: 'architect',
    patterns: ['laser', 'ring', 'homing', 'nova', 'rain', 'laser'], hp: 1.1, speed: 0.6, minions: ['flyer', 'summoner'], color: '#7ae8ff',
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
    patterns: ['larvae', 'fan', 'clones', 'ring', 'burst', 'nova'], hp: 1.15, speed: 1.05, minions: ['kamikaze', 'gunner'], color: '#ff4fd8',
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
    patterns: ['laser', 'rain', 'nova', 'drones', 'homing', 'burst', 'laser'], hp: 1.3, speed: 0.2, minions: ['flyer', 'heavy'],
    intro: 'Au fond de la Ruche, un organe immense regarde vers le bas.',
    lore: 'L\'organe le plus profond jamais atteint. Il ne regarde pas les opérateurs : il fixe le puits sous la Ruche.',
    tip: 'Ne bouge presque pas : laser, pluie de frappes, ondes concentriques et spores. Le combat le plus long de la Ruche.',
    phases: ['« Le puits descend plus loin que la croûte. »', '« Nous avons été fabriqués. Par qui ? Nous l\'avons oublié. Le puits, lui, se souvient. »'],
    archive: {
      title: 'Relevé de profondeur — puits central',
      text: 'Sonde perdue à 9 km sous la croûte de Thessa-IV, toujours dans un tissu vivant. Battements réguliers mesurés plus bas encore. Analyse des colonies prélevées : structure répétée à l\'identique, séquences de correction d\'erreurs, une même signature dans chaque cellule. Ces organismes ne sont pas nés ici : ils ont été fabriqués. Par qui, et dans quel but : inconnu. [FIN DES DONNÉES DISPONIBLES]',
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
