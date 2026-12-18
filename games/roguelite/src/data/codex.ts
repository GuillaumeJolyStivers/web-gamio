import type { ZoneId } from './zones';
import type { EnemyKind } from '../world/levelgen';

// Textes du codex : bestiaire par zone et archives des artefacts.

export interface BeastEntry {
  lore: string;
  tip: string;
}

export const BESTIARY: Record<ZoneId, Partial<Record<EnemyKind, BeastEntry>>> = {
  station: {
    rusher: {
      lore: 'Robot de maintenance à six pattes, reprogrammé par la Dérive pour « nettoyer » toute présence organique.',
      tip: 'Fonce au contact. Reculez en tirant : il meurt vite mais frappe dès qu\'il est collé.',
    },
    gunner: {
      lore: 'Garde de sécurité synthétique. Son protocole d\'engagement n\'a jamais été désactivé après l\'évacuation.',
      tip: 'Tire par rafales de trois. Son œil s\'illumine et un laser apparaît juste avant : abritez-vous.',
    },
    flyer: {
      lore: 'Drone de surveillance autonome. Ses orbes guidés suivent les signatures thermiques.',
      tip: 'Ses projectiles lents dévient vers vous : déplacez-vous latéralement plutôt que de reculer.',
    },
    heavy: {
      lore: 'Unité de confinement conçue pour les émeutes de la station. Blindée, lente, impitoyable.',
      tip: 'Tir en éventail à courte portée. Gardez vos distances et visez la tête au-dessus du blindage.',
    },
    boss: {
      lore: 'IRIS, l\'intelligence qui administrait Kessler-9. Elle considère désormais chaque vivant comme une anomalie à corriger.',
      tip: 'Balayage laser rotatif (sautez ou mettez-vous à couvert), anneaux de projectiles, drones de soutien. Renforts à 66 % et 33 % de PV.',
    },
    sniper: {
      lore: 'Drone d\'observation monté sur trépied, son canon électromagnétique perce les cloisons de service.',
      tip: 'Un laser épais annonce son tir pendant plus d\'une seconde : sortez de sa ligne de mire.',
    },
    shielder: {
      lore: 'Garde équipé d\'un bouclier anti-émeute en alliage de coque. Il avance sans jamais reculer.',
      tip: 'Son bouclier bloque les tirs de face : contournez-le, visez les côtés ou utilisez explosions et grenades.',
    },
    kamikaze: {
      lore: 'Chariot de fret dont la Dérive a forcé les batteries. Il fonce vers la chaleur d\'un corps et décharge tout ce qu\'il contient.',
      tip: 'Un cercle rouge annonce l\'explosion : sortez-en ou abattez-le avant qu\'il n\'arrive.',
    },
    summoner: {
      lore: 'Imprimante industrielle de la soute 4. Elle fabrique encore des rampeurs, pièce par pièce, avec ce qui traîne.',
      tip: 'Elle reste en retrait et produit des renforts : allez la chercher en priorité.',
    },
    charger: {
      lore: 'Exosquelette de chargement sans pilote. Ses vérins poussaient des conteneurs de dix tonnes ; il s\'en sert maintenant comme d\'un bélier.',
      tip: 'Il s\'arrête, gronde, puis charge en ligne droite : esquivez de côté au dernier moment, il est vulnérable après.',
    },
    leaper: {
      lore: 'Robot de réparation de coque, conçu pour s\'agripper au vide. Il bondit d\'une paroi à l\'autre et retombe sur sa cible.',
      tip: 'Il s\'accroupit avant de sauter : reculez ou décalez-vous, et tirez pendant qu\'il est en l\'air.',
    },
    mortar: {
      lore: 'Unité d\'artillerie de quarantaine. Elle bombardait les sas pour empêcher toute sortie ; elle vise désormais les opérateurs.',
      tip: 'Un cercle s\'allume là où l\'obus va tomber : ne restez jamais immobile. Elle est fragile au contact.',
    },
    healer: {
      lore: 'Robot infirmier du bloc médical. Il répare encore ce qu\'il croit être des patients : les autres machines.',
      tip: 'Il soigne ses alliés à distance (rayon vert) : abattez-le d\'abord, sinon les combats s\'éternisent.',
    },
    swarm: {
      lore: 'Petits nettoyeurs autonomes, par grappes. La Dérive les coordonne comme un seul organisme.',
      tip: 'Fragiles mais nombreux : visez bas, reculez et balayez le groupe, ou une grenade.',
    },
    cloaker: {
      lore: 'Un membre d\'équipage infecté, en camouflage optique de la sécurité. On ne le voit qu\'au dernier moment.',
      tip: 'Presque invisible au loin : guettez le scintillement. Il redevient visible quand il approche ou quand on le touche.',
    },
    splitter: {
      lore: 'Une masse de nanites agglomérées autour d\'un noyau de la Dérive. Détruite, elle se disperse en essaim.',
      tip: 'À sa mort, elle libère deux petits essaims : gardez des munitions pour la suite.',
    },
  },
  colonie: {
    rusher: {
      lore: 'Combinaison de colon habitée par… autre chose. Les visières restent allumées, les voix se sont tues.',
      tip: 'Rapide et nombreux. Les tirs à la tête l\'arrêtent net.',
    },
    gunner: {
      lore: 'Mercenaire venu piller la colonie. Il a trouvé bien plus que des réserves d\'eau.',
      tip: 'Garde ses distances et contourne. Pressez-le : il recule quand on s\'approche.',
    },
    flyer: {
      lore: 'Sonde de prospection minière. Ses lasers de forage servent désormais d\'armes.',
      tip: 'Planant au-dessus des caisses, il ignore le couvert bas. Abattez-la en priorité.',
    },
    heavy: {
      lore: 'Exosquelette de forage piloté par un colon fusionné à la machine.',
      tip: 'Énorme réserve de PV. Utilisez votre capacité et les explosions.',
    },
    boss: {
      lore: 'La Moissonneuse : la grande machine agricole de la colonie, transformée en sanctuaire mobile de la Dérive.',
      tip: 'Charge en ligne droite, pilonne la zone avec des obus de mortier (cercles rouges) et fait tourner ses lames au contact.',
    },
    kamikaze: {
      lore: 'Un colon bardé de charges minières. Il ne marche pas : il court vers vous.',
      tip: 'S\'arrête et clignote avant d\'exploser : reculez hors du cercle. Abattu à temps, il explose sur ses alliés.',
    },
    sniper: {
      lore: 'Tireur embusqué sur les crêtes de rouille. Sa lunette brille dans la tempête.',
      tip: 'Garde ses distances. Le long laser de visée laisse le temps de se mettre à couvert.',
    },
    shielder: {
      lore: 'Mineur protégé par une plaque d\'excavation soudée à son bras. Il avance derrière, sans un mot.',
      tip: 'Son bouclier encaisse de face : contournez-le, ou visez la tête au-dessus de la plaque.',
    },
    summoner: {
      lore: 'Le contremaître de la mine, infecté parmi les premiers. Les colons contaminés obéissent encore à sa voix.',
      tip: 'Il appelle des colons en renfort : éliminez-le vite, il reste en arrière.',
    },
    charger: {
      lore: 'Foreuse à chenilles dont la tête tourne encore. Elle charge comme un taureau à travers la poussière.',
      tip: 'Elle s\'arrête avant de charger : esquivez de côté, puis frappez pendant qu\'elle se remet.',
    },
    leaper: {
      lore: 'Chien de garde de la colonie, augmenté pour la surveillance du périmètre. La Dérive l\'a gardé : il saute toujours à la gorge.',
      tip: 'Il bondit depuis plusieurs mètres : décalez-vous et tirez pendant le saut.',
    },
    mortar: {
      lore: 'Mortier de démolition monté sur un trépied mobile. Il servait à ouvrir les galeries ; il ouvre maintenant les opérateurs.',
      tip: 'Les impacts sont annoncés au sol : bougez sans arrêt et rapprochez-vous de lui.',
    },
    healer: {
      lore: 'Le médecin de la colonie, dans sa blouse orange. Il soigne toujours, mais plus les mêmes patients.',
      tip: 'Il remet ses alliés sur pied : il est la cible prioritaire de chaque salle.',
    },
    swarm: {
      lore: 'Des rats de la serre, gonflés et contaminés. Ils arrivent par dizaines.',
      tip: 'Très faibles, très rapides : reculez en tirant, ne les laissez pas vous encercler.',
    },
    cloaker: {
      lore: 'Un éclaireur qui a appris à se fondre dans la tempête de rouille. La Dérive a gardé son talent.',
      tip: 'On ne voit qu\'une ondulation dans la poussière : il se dévoile en approchant ou touché.',
    },
    splitter: {
      lore: 'Un colosse de boue et de métal agrégés autour d\'un colon. Il se fend en deux quand il tombe.',
      tip: 'Il libère des rats à sa mort : finissez le combat à distance.',
    },
  },
  ruche: {
    rusher: {
      lore: 'Larve fouisseuse. Elle creuse les galeries de la Ruche et défend ses œufs avec frénésie.',
      tip: 'Arrive en essaim. Les explosions et les rebonds d\'arc sont redoutables contre elle.',
    },
    gunner: {
      lore: 'Poche organique gorgée d\'acide, enracinée sur des pattes chitineuses.',
      tip: 'Crache des globes lents mais lourds. Son sac lumineux est un point faible.',
    },
    flyer: {
      lore: 'Spore flottante. Elle dérive dans les courants chauds de la Ruche et explose de toxines.',
      tip: 'Ses projectiles vous pistent longtemps. Changez de direction au dernier moment.',
    },
    heavy: {
      lore: 'Gardien chitineux, couvert d\'épines. Il naît adulte et ne dort jamais.',
      tip: 'Encaisse énormément. Visez le cœur lumineux sur son flanc avant.',
    },
    boss: {
      lore: 'La Matrone, cœur pensant de la Ruche. Chaque œuf de la galerie porte un fragment de sa volonté.',
      tip: 'S\'enfouit puis surgit sous vos pieds (cercle au sol), répand des flaques d\'acide et pond des larves.',
    },
    kamikaze: {
      lore: 'Un bulbe gonflé de gaz, mû par des racines nerveuses. Il éclate au contact de la chaleur.',
      tip: 'Rapide et fragile : abattez-le de loin. Son explosion blesse aussi les autres créatures.',
    },
    summoner: {
      lore: 'La Pondeuse transporte des dizaines d\'œufs sur son dos et les dépose au rythme des combats.',
      tip: 'Reste à l\'écart et pond des larves en continu : éliminez-la en priorité.',
    },
    sniper: {
      lore: 'Une tige d\'épines fichée dans la paroi. Elle projette un dard à travers toute la galerie.',
      tip: 'Un trait lumineux annonce le tir : rompez la ligne de vue, puis approchez à couvert.',
    },
    shielder: {
      lore: 'Une créature à carapace épaisse qui protège les larves. Elle avance de face, carapace levée.',
      tip: 'Contournez-la : son dos est mou, sa carapace encaisse presque tout.',
    },
    charger: {
      lore: 'Un scarabée bélier, corne baissée. Il défonce tout ce qui se trouve sur sa ligne.',
      tip: 'Il gratte le sol avant de charger : esquivez latéralement au dernier moment.',
    },
    leaper: {
      lore: 'Une puce de galerie aux pattes arrière démesurées. Elle tombe du plafond sur sa proie.',
      tip: 'Elle saute de loin : déplacez-vous en permanence et tirez pendant le bond.',
    },
    mortar: {
      lore: 'Une poche de spores qui se contracte et projette des grappes explosives par-dessus les obstacles.',
      tip: 'Les zones d\'impact s\'allument au sol : restez mobile et réduisez la distance.',
    },
    healer: {
      lore: 'La nourrice de la Ruche : elle nourrit les autres créatures d\'une sève qui referme leurs plaies.',
      tip: 'Elle soigne à distance par filaments verts : tuez-la en premier.',
    },
    swarm: {
      lore: 'Un essaim de larves nouvellement écloses, affamées, qui grouillent sur le sol.',
      tip: 'Elles meurent d\'un tir : balayez le sol et ne les laissez pas approcher en nombre.',
    },
    cloaker: {
      lore: 'Un traqueur à peau translucide. On voit les murs à travers lui ; on ne le voit que trop tard.',
      tip: 'Il redevient visible près de vous ou touché : guettez les déformations de la lumière.',
    },
    splitter: {
      lore: 'Une masse bourgeonnante qui se divise sans cesse. Chaque blessure grave la scinde en deux.',
      tip: 'Sa mort libère des larves : gardez une grenade pour finir le groupe.',
    },
  },
  cite: {
    rusher: { lore: 'Simulacre coureur : copie de colon façonnée en os et en tissu blanc par un Cortex. Les membres sont trop longs : le moule venait d\'un souvenir.', tip: 'Court à quatre pattes et arrive en ligne droite. Reculez en tirant ; sa tête basse est une cible facile.' },
    gunner: { lore: 'Sentinelle bâtisseuse : automate ancien réanimé par la Dérive. Sa tête est une lanterne ; elle garde encore des rues vides.', tip: 'Tire des éclats de pierre. La lanterne s\'illumine avant chaque tir : visez-la, c\'est sa tête.' },
    flyer: { lore: 'Lanterne errante : un réverbère arraché à son socle, qui flotte et balaie les rues de son rayon.', tip: 'Ses orbes lents vous suivent : déplacez-vous en travers. Fragile, mais toujours en hauteur.' },
    heavy: { lore: 'Colosse de façade : statue de Bâtisseur arrachée au mur où elle était sculptée. Le dos est encore plat de maçonnerie.', tip: 'Lent et très résistant. Gardez vos distances, visez le visage au-dessus des mains de pierre.' },
    kamikaze: { lore: 'Pèlerin : un Bâtisseur momifié qui se précipite vers vous en s\'embrasant de lumière froide.', tip: 'Explose au contact. Abattez-le de loin ; ne le laissez jamais atteindre un groupe.' },
    sniper: { lore: 'Guetteur du Rempart : un long cou articulé, une tête-lentille, une patience de pierre.', tip: 'Le trait lumineux annonce le tir. Sortez de sa ligne ; sa tête est très haut, au bout du cou.' },
    shielder: { lore: 'Gardien d\'archive : il porte une dalle gravée arrachée aux Archives Vives, et ne recule pas.', tip: 'La dalle arrête les tirs de face. Contournez-le ou utilisez explosions et grenades.' },
    summoner: { lore: 'Cortex rampant : petit bio-ordinateur de cristal branché sur un fragment de machine bâtisseuse. Il imprime des Simulacres.', tip: 'Priorité absolue : il fait apparaître des coureurs tant qu\'il vit. Pell en veut un échantillon.' },
    charger: { lore: 'Palanquin : litière processionnelle sur six pattes. Personne n\'est assis dessous.', tip: 'S\'arrête, puis charge en ligne droite. Esquivez sur le côté au dernier moment.' },
    leaper: { lore: 'Gargouille : sculpture de corniche que la Dérive a fait descendre des toits.', tip: 'Bondit de plusieurs mètres. Reculez au moment du saut, puis frappez à l\'atterrissage.' },
    mortar: { lore: 'Encensoir : grand brûle-parfum bâtisseur, qui projette en cloche des globes de Dérive cristalline.', tip: 'Les impacts sont annoncés au sol. Ne restez pas immobile et approchez-le : il est lent.' },
    healer: { lore: 'Cantor : il chante le signal qui monte du puits, et les Simulacres se réparent en l\'écoutant.', tip: 'Soigne ses alliés à distance. Faites-le taire en premier.' },
    swarm: { lore: 'Glyphes vivants : des signes gravés qui se sont détachés des murs et tournent en nuée.', tip: 'Petits, rapides et nombreux. Explosions et rebonds d\'arc les dispersent.' },
    cloaker: { lore: 'Mime : un Simulacre translucide qui a pris la silhouette d\'un opérateur. Lequel ? Il ne s\'en souvient pas.', tip: 'Presque invisible tant qu\'il est loin. Écoutez ses pas et tirez dès qu\'il se dévoile.' },
    splitter: { lore: 'Mosaïque : un corps de tesselles assemblées. Brisée, elle libère des Glyphes vivants.', tip: 'Préparez-vous à l\'essaim qui sort à sa mort : gardez une grenade ou une explosion.' },
    boss: { lore: 'Les cinq hôtes de la Cité Close : le Contremaître, la Veilleuse, l\'Archiviste, le Maître-Maçon et l\'Écoute.', tip: 'Un hôte tous les cinq étages. Renforts à 66 % et 33 % de PV.' },
  },
  // v3.0 : les Lus, souvenirs rejoués par l'Auditeur (modèles des autres zones, teintés)
  puits: {
    rusher: { lore: 'Colon lu : un colon d\'Aube-Grise recopié de mémoire. La combinaison est juste, le visage ne l\'est pas : l\'Auditeur ne savait pas ce qu\'était un visage.', tip: 'Fonce droit sur vous, avec un temps de retard sur chaque geste. Tirez dans le creux de ses saccades.' },
    gunner: { lore: 'Réplique lue (Sentinelle) : la copie d\'une opératrice morte ici. Elle reprend le fusil et les gestes de la classe, sans la matrice.', tip: 'Tire en rafales comme une Sentinelle. À couvert pendant ses rafales, sortez quand elle recharge.' },
    flyer: { lore: 'Drone lu : un drone de sécurité de Kessler-9 rejoué de mémoire. Il patrouille un couloir qui n\'existe plus.', tip: 'Fragile et rapide. Une rafale courte suffit ; ne le laissez pas tourner dans votre dos.' },
    heavy: { lore: 'Réplique lue (Juggernaut) : une copie lourde, bouclier levé. La Dérive a gardé l\'armure et oublié la peur.', tip: 'Avance bouclier levé et charge à courte portée. Contournez-la, ou attendez l\'onde du signal qui coupe son bouclier.' },
    kamikaze: { lore: 'Bulbe lu : une poche de la Ruche recopiée en cristal. Elle éclate comme l\'originale, avec un éclat de verre en plus.', tip: 'Abattez-le de loin : l\'explosion couvre une large zone.' },
    sniper: { lore: 'Réplique lue (Spectre) : un tireur d\'élite rejoué à l\'identique, jusqu\'au réflexe de se cacher. Personne ne lui a dit que la guerre était finie.', tip: 'Le trait de visée précède le tir. Changez de ligne de vue, ou frappez pendant l\'onde : son camouflage tombe.' },
    shielder: { lore: 'Garde anti-émeute lu : le bouclier est fidèle, le bras qui le tient est en os.', tip: 'Frontal, il encaisse tout. L\'onde du signal coupe son bouclier : c\'est le moment.' },
    summoner: { lore: 'Réplique lue (Ingénieur) : elle déploie des tourelles et des drones lus, comme l\'Ingénieur dont elle est la copie.', tip: 'Priorité absolue : ses tourelles se multiplient. Tuez la Réplique, les tourelles s\'éteignent.' },
    charger: { lore: 'Taureau lu : un taureau de forage d\'Aube-Grise. Le moteur est un battement de cœur.', tip: 'Charge en ligne droite. Esquivez de côté au dernier moment, il met longtemps à se retourner.' },
    leaper: { lore: 'Puce lue : une puce de galerie de la Ruche, recopiée trop grande, aux pattes de cristal.', tip: 'Bondit par-dessus les obstacles. Reculez pendant le saut et tirez à l\'atterrissage.' },
    mortar: { lore: 'Encensoir lu : un brûle-parfum bâtisseur qui projette de la mémoire en fusion.', tip: 'Les cercles au sol annoncent les impacts : sortez-en, puis foncez sur lui.' },
    healer: { lore: 'Nourrice lue : elle recoud les Lus avec des fils de lumière, comme la Nourrice de la Ruche soignait ses larves.', tip: 'À abattre en premier : elle remet les autres sur pied.' },
    swarm: { lore: 'Rats lus : une nuée de rats de rouille d\'Aube-Grise, rejouée en boucle. Ce sont toujours les mêmes rats.', tip: 'Petits et nombreux. Grenades et tirs de zone ; ne les laissez pas vous encercler.' },
    cloaker: { lore: 'Mime lu : la copie d\'une copie. Translucide, il a pris la silhouette de la dernière chose qu\'il a vue.', tip: 'Invisible jusqu\'à frapper. L\'onde du signal le dévoile : comptez les impulsions.' },
    splitter: { lore: 'Mosaïque lue : des tesselles de la Cité, de chitine et d\'acier, assemblées au hasard des souvenirs.', tip: 'Se brise en fragments plus petits. Reculez en tirant pour ne pas être débordé.' },
    boss: { lore: 'Les hôtes du Puits : R-0001, Mara Ilunga, le Chantre, ce qui reste de l\'Auditeur et, au fond, le Dr Aurèle Sand.', tip: 'Chacun se bat au rythme du signal. Les recherches du laboratoire aident à tenir le tempo.' },
  },
};

export const ARTIFACT_LORE: Record<string, string> = {
  coeur: 'Un organe vivant qui bat encore, prélevé sur un hôte de la Dérive.',
  lentille: 'Optique fendue d\'un télescope orbital. Elle montre les points faibles un instant avant qu\'ils n\'existent.',
  oracle: 'Puce de prédiction comportementale. Elle apprend de chaque mort de son porteur.',
  batterie: 'Cellule cryogénique dont le froid accélère les circuits plutôt que de les ralentir.',
  gyro: 'Stabilisateur de navette, noir comme le vide d\'où il a été repêché.',
  graine: 'Une capsule de nanites médicales à l\'état dormant. Elle se réveille au contact du sang.',
  boucle: 'Mécanisme d\'alimentation qui semble remonter de quelques secondes dans le temps.',
  eclat: 'Fragment de réacteur toujours incandescent, scellé dans du verre trempé.',
  relais: 'Relais de la colonie qui transporte l\'électricité d\'une cible à l\'autre comme s\'il choisissait.',
  sangsue: 'Implant parasite d\'origine inconnue. Il nourrit son porteur… pour l\'instant.',
  plaque: 'Plaque de coque de Kessler-9, marquée des impacts de mille micrométéorites.',
  aimant: 'Aimant de récupération utilisé par les pillards pour fouiller les épaves.',
  oeil: 'Un œil de la Matrone, toujours ouvert. Il voit la peur chez les plus grands.',
  sablier: 'Un sablier dont le sable tombe vers le haut quand le danger approche.',
  talisman: 'Pendentif fabriqué par un enfant de la colonie. Personne ne sait pourquoi il protège.',
  condensateur: 'Un fragment d\'étoile captive. Il chauffe la paume quand une explosion approche.',
  fragment: 'Morceau du noyau d\'IRIS. Il calcule encore des trajectoires — les vôtres, désormais.',
  ceinture: 'Ceinture de mineur de la colonie, ses poches cousues pour des charges plus grosses que prévu.',
  musette: 'Le sac d\'un mercenaire disparu. Il semble toujours contenir un chargeur de plus.',
  canon: 'Un canon soudé à même l\'avant-bras d\'un opérateur précédent. Il s\'est adapté au vôtre.',
  cristal: 'Cristal arraché au saut phasique d\'un Spectre. Il vibre une fraction de seconde avant l\'impact.',
  serment: 'Plaque gravée des noms de la garde de Kessler-9. Personne ne la porte longtemps sans se tenir plus droit.',
  carapace: 'Un éclat de Gardien chitineux, toujours tiède. Il se resserre sur la peau comme une seconde armure.',
  pile: 'Une pile expérimentale de la Corporation. Elle ne devrait plus fonctionner. Elle fonctionne mieux.',
  larme: 'Une perle translucide tombée de l\'œil de la Matrone. Elle se nourrit de la mort qui l\'entoure.',
};

/**
 * v3.0 — indices de Pell : des notes ajoutées aux fiches existantes, signées « — P. ». Le codex est son
 * œuvre : chaque entrée est un souvenir qu'il glisse dans la matrice des Répliques (drapeau « v3 »).
 */
export const PELL_NOTES: Record<string, string> = {
  'boss:docker': 'TH4-0 est un caisson bâtisseur repeint. Les gravures dessous ne sont pas décoratives. Ce sont des instructions. Je n\'ai pas réussi à les lire. Elles, si. — P.',
  'boss:matrone': 'La Matrone pondait plus vite que nos cuves n\'impriment. J\'ai vérifié. Deux fois. Ne le répète pas à la Superviseure. — P.',
  'colonie:rusher': 'Ils se battaient entre eux, pas contre nous. Retiens ça, ça servira plus bas. — P.',
  'cite:healer': 'Il chante faux. Un temps de retard. Comme quelqu\'un qui chanterait contre. — P.',
  'boss:archiviste': 'Celui-là, je l\'ai appelé Archiviste pour lui éviter de se sentir un numéro. On a ça en commun, toi et lui. — P.',
};
