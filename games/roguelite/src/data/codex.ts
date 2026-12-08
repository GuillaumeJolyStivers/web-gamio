import type { ZoneId } from './zones';
import type { EnemyKind } from '../world/levelgen';

// Textes du codex : bestiaire par zone et archives des artefacts.

export interface BeastEntry {
  lore: string;
  tip: string;
}

export const BESTIARY: Record<ZoneId, Record<EnemyKind, BeastEntry>> = {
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
      tip: 'Anneaux de projectiles, rafales et orbes chercheurs. Appelle des renforts à 66 % et 33 % de PV.',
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
      tip: 'Charge en ligne droite puis frappe le sol : sortez du cercle rouge. Ses lames tournent sans fin.',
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
      tip: 'Rapide en dernière phase et capable de charger. Elle invoque des tireurs quand elle faiblit.',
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
};
