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
  },
};

export const ARTIFACT_LORE: Record<string, string> = {
  coeur: 'Un organe synthétique qui bat encore, prélevé sur un hôte de la Dérive.',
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
