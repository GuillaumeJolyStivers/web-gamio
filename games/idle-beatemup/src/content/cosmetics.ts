// Catalogue du Vestiaire : données pures (aucun rendu). Une fiche par pièce, teinte,
// tenue complète ou attitude, avec sa condition de déblocage, et les fonctions
// pures qui composent l'apparence à partir de l'équipement et des choix du joueur.
//
// Les identifiants (« coiffe:toque ») sont stables : ils vont dans les sauvegardes.

import { isIrisSlot } from '../game/iris-items';
import { isNoeSlot } from '../game/noe-items';
import type { HeroAction, HeroLook } from '../render/hero';
import { KNIVES, type GearSlot, type Item } from '../game/gear';

export type HeroId = 'gaspard' | 'iris';

export type Category =
  | 'coiffe' | 'tenue' | 'tablier' | 'arme' | 'coiffure' | 'barbe' | 'accessoire'
  | 'teinte' | 'metal' | 'panoplie' | 'victoire' | 'provocation' | 'repos';

export const CATEGORY_LABEL: Record<Category, string> = {
  coiffe: 'Coiffe', tenue: 'Tenue', tablier: 'Tablier', arme: 'Arme', coiffure: 'Coiffure', barbe: 'Barbe',
  accessoire: 'Accessoire', teinte: 'Teinte', metal: 'Métal', panoplie: 'Tenues complètes',
  victoire: 'Victoire', provocation: 'Provocation', repos: 'Repos',
};

export type Condition =
  | { type: 'base' }
  /** Avoir trouvé un objet de ce type (base, couleur ou rareté minimale). */
  | { type: 'objet'; slot?: GearSlot; base?: number; color?: string; rarity?: number }
  | { type: 'caid'; id: string }
  | { type: 'region'; region: 1 | 2 | 3 }
  | { type: 'fermetures'; n: number }
  | { type: 'ko'; n: number };

export interface Cosmetic {
  /** `categorie:cle`, stable. */
  id: string;
  hero: HeroId;
  category: Category;
  name: string;
  /** De la voix de Gaspard. */
  desc: string;
  unlock: Condition;
  /** Panoplies : pièces posées d'un coup. */
  pieces?: LookChoice;
  /** Attitudes : action de `Hero.play`. */
  action?: HeroAction;
  /** Teintes et métaux : couleur. Pièces : couleur proposée au départ. */
  color?: string;
}

/** Choix du joueur : un champ absent suit l'équipement (ou le Gaspard d'origine). */
export interface LookChoice {
  coiffe?: string;
  /** Teinte de la coiffe (« teinte:… » ou couleur propre à la pièce). */
  coiffeColor?: string;
  tenue?: string;
  tenueColor?: string;
  tablier?: string;
  tablierColor?: string;
  arme?: string;
  /** Métal de lame (« metal:n »). */
  metal?: string;
  coiffure?: string;
  barbe?: string;
  hairColor?: string;
  accessoire?: string;
  accColor?: string;
}

export interface AttitudeChoice {
  victoire: string;
  provocation: string;
  repos: string;
}

export const DEFAULT_ATTITUDES: AttitudeChoice = { victoire: 'victoire:epaule', provocation: 'provocation:bandana', repos: 'repos:torchon' };

// --- Conditions réutilisées -----------------------------------------------------

const BASE: Condition = { type: 'base' };
const caid = (id: string): Condition => ({ type: 'caid', id });
const ferm = (n: number): Condition => ({ type: 'fermetures', n });
const ko = (n: number): Condition => ({ type: 'ko', n });
const obj = (slot: GearSlot, base: number): Condition => ({ type: 'objet', slot, base });

/** Région 1 : caïd du stage i + 1 (même ordre que game/waves.ts). */
export const CAIDS_REGION1 = [
  'big-ruta', 'don-flageolet', 'coeur-de-boeuf', 'tonton-oignon', 'baron-entrecote', 'la-couronne',
  'madame-magret', 'vieux-sec', 'saint-honore', 'mamie-clafoutis', 'lady-charlotte', 'opera', 'pot-au-feu',
];
/** Région 2 : caïd du stage 14 + i (ordre de content/izakaya.ts). */
export const CAIDS_REGION2 = [
  'capitaine-daurade', 'mere-huitre', 'maitre-poulpe', 'pere-saumure', 'maitre-pelote', 'colonel-caille',
  'marquis-matsutake', 'dame-kinchaku', 'duc-croustillant', 'pere-binchotan', 'maman-kamameshi', 'dame-daifuku', 'bol-sans-fond',
];

/** Région 3, la Cambuse : caïd du stage 27 + i (ordre de content/cambuse.ts). */
export const CAIDS_REGION3 = [
  'grand-dessale', 'vivaneau', 'grand-pere-lambi', 'madame-langouste', 'barbe-manioc', 'commandant-plantain',
  'sire-giraumon', 'quartier-maitre-coco', 'bondamanjak', 'boucan-fume', 'gros-bokit', 'veuve-tourment', 'commodore',
];

/** Le boss qui libère chaque région, et le nom de la région. */
export const REGION_WON = { 1: ['pot-au-feu', 'le bistrot'], 2: ['bol-sans-fond', 'l’izakaya'], 3: ['commodore', 'la Cambuse'] } as const;

export const CAID_NAMES: Record<string, string> = {
  'grand-dessale': 'le Grand Dessalé', vivaneau: 'Vivaneau Rouge-Gueule', 'grand-pere-lambi': 'Grand-Père Lambi', 'madame-langouste': 'Madame la Langouste',
  'barbe-manioc': 'Barbe-Manioc', 'commandant-plantain': 'le Commandant Plantain', 'sire-giraumon': 'Sire Giraumon', 'quartier-maitre-coco': 'le Quartier-Maître Coco',
  bondamanjak: 'Sieur Bondamanjak', 'boucan-fume': 'Boucan le Fumé', 'gros-bokit': 'le Gros Bokit', 'veuve-tourment': 'la Veuve Tourment d’Amour', commodore: 'le Commodore Court-Bouillon',
  'big-ruta': 'Big Ruta', 'don-flageolet': 'Don Flageolet', 'coeur-de-boeuf': 'la Cœur-de-Bœuf', 'tonton-oignon': 'Tonton Oignon',
  'baron-entrecote': 'le Baron Entrecôte', 'la-couronne': 'la Couronne', 'madame-magret': 'Madame Magret', 'vieux-sec': 'le Vieux Sec',
  'saint-honore': 'le Saint-Honoré', 'mamie-clafoutis': 'Mamie Clafoutis', 'lady-charlotte': 'Lady Charlotte', opera: 'l’Opéra',
  'pot-au-feu': 'le Pot-au-feu Suprême', 'capitaine-daurade': 'le Capitaine Daurade', 'mere-huitre': 'la Mère Huître',
  'maitre-poulpe': 'Maître Poulpe', 'pere-saumure': 'le Père Saumure', 'maitre-pelote': 'Maître Pelote', 'colonel-caille': 'le Colonel Caillé',
  'marquis-matsutake': 'le Marquis Matsutake', 'dame-kinchaku': 'Dame Kinchaku', 'duc-croustillant': 'le Duc Croustillant',
  'pere-binchotan': 'le Père Binchotan', 'maman-kamameshi': 'Maman Kamameshi', 'dame-daifuku': 'Dame Daifuku', 'bol-sans-fond': 'le Bol Sans Fond',
};

// --- Fiches -----------------------------------------------------------------------

type Row = [key: string, name: string, desc: string, unlock: Condition, color?: string];

const rows = (category: Category, list: Row[]): Cosmetic[] =>
  list.map(([key, name, desc, unlock, color]) => ({ id: `${category}:${key}`, hero: 'gaspard', category, name, desc, unlock, color }));

const COIFFES = rows('coiffe', [
  ['bandana', 'Bandana', 'Le mien. On ne discute pas.', BASE],
  ['aucune', 'Tête nue', 'Les services d’hygiène sont en congé. Définitif, je crois.', BASE],
  ['foulard', 'Foulard', 'Noué de côté. Il paraît que ça change tout. Non.', obj('bandana', 1)],
  ['bandeau', 'Bandeau', 'Pour montrer que j’ai encore des cheveux.', obj('bandana', 2)],
  ['fichu', 'Fichu', 'Celui de ma grand-mère. Elle frappait plus fort que moi.', obj('bandana', 3)],
  ['toque', 'Toque', 'La vraie. Haute, blanche, parfaitement inutile en bagarre.', caid('pot-au-feu'), '#f6f3ea'],
  ['calot', 'Calot', 'Modèle cantine. Glorieux comme un plateau-repas.', ko(500), '#f1ede2'],
  ['casquette', 'Casquette à l’envers', 'Je fais jeune. Je fais surtout commis.', caid('tonton-oignon'), '#22408a'],
  ['bonnet', 'Bonnet', 'Pour la chambre froide. Et les dimanches tristes.', caid('capitaine-daurade'), '#22605a'],
  ['paille', 'Chapeau de paille', 'Les vacances que je n’ai pas prises.', caid('coeur-de-boeuf'), '#d9b35e'],
  ['serretete', 'Serre-tête à radis', 'On me l’a offert. Je le porte sous la contrainte.', ko(5000), '#3f7a2b'],
  ['hachimaki', 'Hachimaki', 'Un bandeau blanc pour les grands efforts. Ou les petits.', caid('maitre-pelote'), '#f4f1e8'],
  ['vigie', 'Foulard de vigie', 'Retient la sueur. Pas les mauvaises nouvelles.', caid('vivaneau'), '#2a6f8f'],
  ['hibiscus', 'Bandeau d’hibiscus', 'La fleur est fausse. Ma bonne humeur aussi.', caid('madame-langouste'), '#3f7a35'],
]);

const TENUES = rows('tenue', [
  ['croisee', 'Veste croisée', 'Manches retroussées. Deux boutons en moins. Une vie.', BASE, '#f3f0e8'],
  ['noire', 'Veste noire', 'Les taches ne se voient pas. Les cernes, si.', ko(1000), '#26252b'],
  ['mariniere', 'Marinière', 'Rayé comme un grill. Ça tombe bien.', caid('mere-huitre'), '#22408a'],
  ['tshirt', 'T-shirt et bras nus', 'Tenue de plonge. La brûlure prend l’air.', ko(100), '#8a8f96'],
  ['gala', 'Tenue de gala', 'La grande soirée a fini par avoir lieu. Avec des légumes.', caid('opera'), '#1c1b22'],
  ['impermeable', 'Ciré de poissonnier', 'Étanche au jus. Pas aux remarques.', caid('capitaine-daurade'), '#e3b31f'],
  ['happi', 'Veste de taverne', 'Un bol dans le dos. Je fais de la publicité gratuite.', { type: 'region', region: 2 }, '#233a6b'],
  ['parrain', 'Manteau de parrain', 'Du faux poil. Big Ruta, lui, y croyait.', caid('big-ruta'), '#4a2a52'],
  ['boucanier', 'Gilet fumé', 'Cuir passé à la fumée. Il embaume le jambon.', caid('boucan-fume'), '#6a3c22'],
  ['etoilee', 'Veste étoilée', 'Trois étoiles brodées par mes soins. Le guide n’est pas au courant.', ferm(1), '#f7f4ec'],
]);

const TABLIERS = rows('tablier', [
  ['toile', 'Tablier de toile', 'Noué serré. Comme mon budget.', BASE],
  ['aucun', 'Ceinture seule', 'Vivre dangereusement, version textile.', BASE],
  ['cuir', 'Tablier de cuir', 'Deux poches, six rivets, zéro regret.', obj('tablier', 1)],
  ['boucher', 'Tablier de boucher', 'Long et rayé. Les jambons me saluent.', obj('tablier', 2)],
  ['bavette', 'Tablier à bavette', 'Pas le morceau. Le plastron.', obj('tablier', 3)],
  ['maekake', 'Tablier japonais', 'Court et solide. Comme le service du midi.', caid('pere-binchotan')],
  ['voile', 'Tablier en toile à voile', 'Cousu dans une grand-voile. Il claque quand je soupire.', { type: 'region', region: 3 }],
  ['farine', 'Tablier en sac de farine', 'Rescapé du tonneau, comme le personnel.', caid('gros-bokit')],
]);

const ARMES = rows('arme', [
  ['chef', 'Couteau de chef', 'Le grand. Le mien. Celui qui parle pour moi.', BASE],
  ['hachoir', 'Hachoir', 'La subtilité, c’est pour les desserts.', obj('couteau', 1)],
  ['santoku', 'Santoku', 'Trois vertus, paraît-il. J’en cherche encore une.', obj('couteau', 2)],
  ['desosseur', 'Désosseur', 'Fin, courbe, rancunier.', obj('couteau', 3)],
  ['feuille', 'Feuille de boucher', 'Elle a un trou pour la pendre. Je ne la pends jamais.', obj('couteau', 4)],
  ['pain', 'Couteau à pain', 'Des dents. Plus que certains de mes clients.', caid('saint-honore')],
  ['fromage', 'Tranche-fromage', 'Des trous et une fourche. Il fait tout, mal mais fort.', caid('lady-charlotte')],
  ['cimeterre', 'Cimeterre de boucher', 'Courbé comme mon dos à la fermeture.', caid('baron-entrecote')],
  ['deba', 'Deba', 'Épais. Têtu. On s’entend bien.', caid('maitre-poulpe')],
  ['yanagiba', 'Yanagiba', 'Long et fin, pour des tranches qu’on lit à travers.', caid('bol-sans-fond')],
  ['coco', 'Coutelas à coco', 'Pour ouvrir les noix. Et les conversations.', caid('quartier-maitre-coco')],
  ['ecailler', 'Couteau à écailler du cambusier', 'Il a écaillé mille poissons. Aucun n’a porté plainte.', caid('grand-dessale')],
]);

const COIFFURES = rows('coiffure', [
  ['courte', 'Courte', 'Coupe d’urgence, faite à la cisaille à volaille.', BASE],
  ['rasee', 'Rasée', 'Plus de cheveux dans la sauce. Plus de cheveux.', BASE],
  ['catogan', 'Catogan', 'La queue de cheval du chef qui a des opinions.', ko(250)],
  ['epis', 'En pétard', 'Je sors de la friteuse.', ko(2000)],
  ['banane', 'Banane', 'Tient au beurre clarifié.', caid('madame-magret')],
  ['milong', 'Mi-longs', 'Je n’ai pas eu le temps. Depuis trois ans.', ferm(2)],
]);

const BARBES = rows('barbe', [
  ['troisjours', 'Trois jours', 'Trois jours. Depuis des années.', BASE],
  ['rase', 'Rasé de près', 'J’ai dormi, je me suis rasé. Qui suis-je ?', BASE],
  ['moustache', 'Moustache', 'Elle filtre la soupe. Gratuitement.', caid('don-flageolet')],
  ['bouc', 'Bouc', 'Pour avoir l’air fourbe au-dessus des fourneaux.', ko(1500)],
  ['favoris', 'Favoris', 'Deux côtelettes. Sur mes joues. Voilà.', caid('la-couronne')],
  ['pleine', 'Barbe pleine', 'La barbe des grandes défaites.', ferm(3)],
]);

const ACCESSOIRES = rows('accessoire', [
  ['torchon', 'Torchon', 'Je ne le lâche jamais. Il m’a tout vu faire.', BASE, '#e6dab4'],
  ['aucun', 'Rien', 'Les mains libres. Enfin, occupées par un sabre.', BASE],
  ['thermometre', 'Thermomètre de poche', 'À cœur : bouillant. Comme moi.', ko(300), '#d8362a'],
  ['curedent', 'Cure-dent', 'J’ai arrêté de fumer. Pas de mâchonner.', ko(50)],
  ['crayon', 'Crayon à l’oreille', 'Pour noter les commandes. Il n’y en a plus.', ferm(1), '#e8b423'],
  ['moufle', 'Gant de four', 'Accroché à la hanche, prêt pour un plat qui n’arrivera pas.', caid('mamie-clafoutis'), '#d0452f'],
  ['echarpe', 'Écharpe', 'La chambre froide ne pardonne pas.', caid('pere-saumure'), '#c8321f'],
  ['lunettes', 'Lunettes rondes', 'Pour lire les tickets. Et les intentions des carottes.', caid('marquis-matsutake'), '#c9a227'],
  ['medaille', 'Médaille du travail', 'Vingt ans de maison. J’en ai huit.', ferm(5), '#f0c648'],
  ['louche', 'Boucle en louche', 'La boucle de ceinture du gardien des vivres. Elle ne sert à rien. Elle brille.', { type: 'region', region: 3 }, '#d8a840'],
  ['longuevue', 'Longue-vue de cuisine', 'Pour surveiller le lait depuis la terrasse.', caid('vivaneau'), '#c89a3a'],
  ['grille', 'Grille dans le dos', 'Toujours prêt à griller. Surtout à être grillé.', caid('boucan-fume'), '#3a3e44'],
  ['ficelle', 'Ficelle du Vieux Sec', 'Trois tours à la ceinture. Il n’en a plus besoin.', caid('vieux-sec'), '#d9b579'],
]);

/** Teintes de tissu : les huit couleurs de l'équipement (game/gear.ts). */
const TEINTES = rows('teinte', ([
  ['rouge', 'Rouge tomate', '#c8321f', 'La maison.'],
  ['noir', 'Noir charbon', '#1d1c1f', 'Comme le fond de la poêle.'],
  ['blanc', 'Blanc cassé', '#e6dccb', 'Blanc. Pour une heure.'],
  ['poireau', 'Vert poireau', '#3f7a2b', 'Porter la couleur de l’ennemi. Audacieux.'],
  ['marine', 'Bleu marine', '#22408a', 'Très brasserie.'],
  ['moutarde', 'Jaune moutarde', '#d9a21c', 'Elle monte au nez.'],
  ['betterave', 'Violet betterave', '#7a1641', 'Ça, au moins, ça ne tache plus.'],
  ['cuir', 'Brun cuir', '#7a4a2a', 'Sent le vieux comptoir.'],
] as const).map(([key, name, color, desc], i): Row => [key, name, desc, i < 3 ? BASE : { type: 'objet', color }, color]));

/** Métal de la lame : la rareté des couteaux trouvés. */
const METAUX = rows('metal', [
  ['0', 'Acier terne', 'Il a vécu. Mal.', BASE, '#98a0a6'],
  ['1', 'Acier', 'Honnête. Il coupe.', BASE, '#c9d1d7'],
  ['2', 'Acier bleuté', 'Reflet de fin de service.', { type: 'objet', slot: 'couteau', rarity: 2 }, '#b8d2ee'],
  ['3', 'Damas violet', 'Trois cents couches. J’en ai compté quatre.', { type: 'objet', slot: 'couteau', rarity: 3 }, '#c9b2ec'],
  ['4', 'Or', 'Ne coupe pas mieux. Coupe plus cher.', { type: 'objet', slot: 'couteau', rarity: 4 }, '#f0cf72'],
]);

const panoplie = (key: string, name: string, desc: string, unlock: Condition, pieces: LookChoice): Cosmetic => ({
  id: `panoplie:${key}`, hero: 'gaspard', category: 'panoplie', name, desc, unlock, pieces,
});

/** Tenues complètes : leurs pièces rares se débloquent avec elles (voir `unlocked`). */
export const PANOPLIES: Cosmetic[] = [
  panoplie('parrain', 'Le Parrain du potager', 'On m’embrasse la bague. Je n’ai pas de bague.', caid('big-ruta'),
    { tenue: 'parrain', coiffe: 'aucune', coiffure: 'banane', barbe: 'moustache', tablier: 'aucun', accessoire: 'curedent' }),
  panoplie('trophee', 'Le Trophée discret', 'Noir sobre, et un bout de ficelle. Les connaisseurs savent.', caid('vieux-sec'),
    { tenue: 'noire', coiffe: 'calot', coiffeColor: '#26252b', tablier: 'aucun', accessoire: 'ficelle', barbe: 'favoris' }),
  panoplie('gala', 'La Grande Soirée', 'Celle qu’on m’a gâchée. Je la porte quand même.', caid('opera'),
    { tenue: 'gala', coiffe: 'aucune', coiffure: 'banane', barbe: 'rase', tablier: 'aucun', accessoire: 'aucun' }),
  panoplie('bistrot', 'Chef du bistrot', 'Ma cuisine. Reprise. Poste par poste.', { type: 'region', region: 1 },
    { tenue: 'croisee', coiffe: 'toque', tablier: 'bavette', tablierColor: 'teinte:rouge', accessoire: 'medaille' }),
  panoplie('poissonnier', 'La Marée', 'Ciré, bottes, bonnet. Je sens déjà le port.', caid('capitaine-daurade'),
    { tenue: 'impermeable', coiffe: 'bonnet', tablier: 'boucher', tablierColor: 'teinte:noir', barbe: 'pleine', accessoire: 'aucun' }),
  panoplie('comptoir', 'Maître du comptoir', 'J’ai vidé le bol. Ils m’ont donné la veste.', { type: 'region', region: 2 },
    { tenue: 'happi', coiffe: 'hachimaki', tablier: 'maekake', tablierColor: 'teinte:marine', arme: 'yanagiba', coiffure: 'catogan', accessoire: 'aucun' }),
  panoplie('cambusier', 'Le Cambusier', 'Gardien des vivres. Enfin un poste où on me respecte.', { type: 'region', region: 3 },
    { tenue: 'croisee', coiffe: 'foulard', coiffeColor: '#d8432f', tablier: 'voile', tablierColor: '#e0d2ac', accessoire: 'louche' }),
  panoplie('vigie', 'La Vigie', 'Je vois les ennuis arriver. De très loin. Ça ne les arrête pas.', caid('vivaneau'),
    { tenue: 'mariniere', coiffe: 'bonnet', coiffeColor: '#d8432f', tablier: 'aucun', accessoire: 'longuevue' }),
  panoplie('boucanier', 'Le Boucanier', 'Je sens la fumée. Pour une fois ce n’est pas ma carrière.', caid('boucan-fume'),
    { tenue: 'boucanier', coiffe: 'paille', tablier: 'aucun', accessoire: 'grille', barbe: 'troisjours' }),
  panoplie('reouverture', 'Grande Réouverture', 'On a changé le propriétaire. C’est toujours moi.', ferm(1),
    { tenue: 'etoilee', coiffe: 'calot', tablier: 'cuir', tablierColor: 'teinte:noir', accessoire: 'crayon' }),
  panoplie('conges', 'Congés forcés', 'Cinq fermetures. On appelle ça des vacances.', ferm(5),
    { tenue: 'mariniere', coiffe: 'paille', tablier: 'aucun', barbe: 'pleine', accessoire: 'curedent' }),
];

const attitude = (category: 'victoire' | 'provocation' | 'repos', key: string, name: string, desc: string, action: HeroAction, unlock: Condition): Cosmetic => ({
  id: `${category}:${key}`, hero: 'gaspard', category, name, desc, unlock, action,
});

export const ATTITUDES: Cosmetic[] = [
  attitude('victoire', 'epaule', 'Couteau sur l’épaule', 'Voilà. Personne n’applaudit. Comme d’habitude.', 'victoireEpaule', BASE),
  attitude('victoire', 'poing', 'Poing levé', 'Deux fois. C’est mon maximum d’enthousiasme.', 'victoirePoing', ko(200)),
  attitude('victoire', 'salut', 'Révérence', 'Merci, merci. L’addition arrive.', 'victoireSalut', caid('lady-charlotte')),
  attitude('victoire', 'toupie', 'Tour de lame', 'Inutile et dangereux. J’adore.', 'victoireToupie', caid('la-couronne')),
  attitude('victoire', 'parfait', 'C’est parfait', 'Le geste du chef content. Je l’ai vu chez les autres.', 'victoireChef', caid('pot-au-feu')),
  attitude('victoire', 'mat', 'Terre en vue', 'Le lélé planté comme un mât, et l’horizon. Il n’y a rien. Tant mieux.', 'victoireMat', { type: 'region', region: 3 }),
  attitude('provocation', 'bandana', 'Ajuster sa coiffe', 'Quand je serre, c’est sérieux.', 'bandana', BASE),
  attitude('provocation', 'pointe', 'Lame pointée', 'Toi. Sur la planche.', 'provocPointe', caid('big-ruta')),
  attitude('provocation', 'viens', 'Viens là', 'Approche, c’est chaud.', 'provocViens', caid('baron-entrecote')),
  attitude('provocation', 'nuque', 'Craquer la nuque', 'Ce bruit, c’est quinze ans de plonge.', 'provocNuque', ko(1000)),
  attitude('provocation', 'lele', 'Tour de lélé', 'Ça tourne, puis je montre l’assiette. Ils comprennent vite.', 'provocLele', caid('grand-dessale')),
  attitude('repos', 'torchon', 'Coup de torchon', 'Une lame propre, c’est du respect. Pour la lame.', 'wipe', BASE),
  attitude('repos', 'epaules', 'Haussement d’épaules', 'Bof. En version longue.', 'shrug', BASE),
  attitude('repos', 'affutage', 'Affûtage', 'La seule chose ici qui s’améliore avec le frottement.', 'reposAffutage', ko(400)),
  attitude('repos', 'coco', 'À la paille', 'Une noix de coco. Ne prenez pas ça pour de la joie.', 'reposCoco', caid('quartier-maitre-coco')),
  attitude('repos', 'baillement', 'Bâillement', 'Service de midi, service du soir, invasion. Je suis claqué.', 'reposBaillement', ferm(1)),
];

export const COSMETICS: Cosmetic[] = [
  ...COIFFES, ...TENUES, ...TABLIERS, ...ARMES, ...COIFFURES, ...BARBES, ...ACCESSOIRES, ...TEINTES, ...METAUX,
  ...PANOPLIES, ...ATTITUDES,
];

export const COSMETIC_BY_ID: Record<string, Cosmetic> = Object.fromEntries(COSMETICS.map((c) => [c.id, c]));

export const cosmeticsOf = (category: Category, hero: HeroId = 'gaspard'): Cosmetic[] =>
  COSMETICS.filter((c) => c.category === category && c.hero === hero);

/** Cheveux : couleurs libres. */
export const HAIR_COLORS = [
  { name: 'Brun', color: '#2b1d16' },
  { name: 'Châtain', color: '#6b4226' },
  { name: 'Roux', color: '#a5491f' },
  { name: 'Blond', color: '#c99c4e' },
  { name: 'Poivre et sel', color: '#77706a' },
  { name: 'Noir', color: '#141110' },
];

// --- Déblocage ----------------------------------------------------------------------

export interface Progress {
  /** Looks déjà trouvés (`lookKeys`), même vendus : à conserver dans la sauvegarde. */
  looks: ReadonlySet<string>;
  /** Caïds vaincus au moins une fois. */
  caids: ReadonlySet<string>;
  fermetures: number;
  ko: number;
}

/** Clés de look qu'un objet débloque pour toujours. */
export function lookKeys(it: Pick<Item, 'slot' | 'base' | 'color' | 'rarity'>): string[] {
  const keys = [`${it.slot}:${it.base}`];
  // Objets d'Iris et de Noé : des couleurs à part, qui n'ouvrent rien à Gaspard.
  if (isNoeSlot(it.slot)) {
    if (it.slot !== 'paire') keys.push(`teinte-noe:${it.color.toLowerCase()}`);
  } else if (isIrisSlot(it.slot)) {
    if (it.slot !== 'pistolets') keys.push(`teinte-iris:${it.color.toLowerCase()}`);
  } else if (it.slot === 'couteau') for (let r = 0; r <= it.rarity; r++) keys.push(`rarete:${r}`);
  else keys.push(`couleur:${it.color.toLowerCase()}`);
  return keys;
}

/**
 * Progression à partir des données de la sauvegarde. Les caïds du bistrot se
 * déduisent du meilleur stage (1 à 13) ; ceux de l'izakaya sont à passer dans
 * `caids` (un joueur a pu dépasser le stage 13 en rejouant le bistrot).
 */
export function progressFrom(d: {
  items: readonly Item[];
  looks?: Iterable<string>;
  caids?: Iterable<string>;
  bestStage: number;
  prestiges: number;
  totalKills: number;
}): Progress {
  const looks = new Set(d.looks ?? []);
  for (const it of d.items) for (const k of lookKeys(it)) looks.add(k);
  const caids = new Set(d.caids ?? []);
  CAIDS_REGION1.forEach((id, i) => {
    if (d.bestStage >= i + 1) caids.add(id);
  });
  return { looks, caids, fermetures: d.prestiges, ko: d.totalKills };
}

function met(c: Condition, p: Progress): boolean {
  switch (c.type) {
    case 'base':
      return true;
    case 'objet':
      if (c.color) return p.looks.has(`couleur:${c.color}`);
      if (c.rarity !== undefined) return p.looks.has(`rarete:${c.rarity}`);
      return p.looks.has(`${c.slot}:${c.base}`);
    case 'caid':
      return p.caids.has(c.id);
    case 'region':
      // Une région est terminée quand son boss est tombé.
      return p.caids.has(REGION_WON[c.region][0]);
    case 'fermetures':
      return p.fermetures >= c.n;
    case 'ko':
      return p.ko >= c.n;
  }
}

/** Pièce débloquée par sa condition, ou parce qu'elle fait partie d'une panoplie gagnée. */
export function unlocked(cosmetic: Cosmetic, progress: Progress): boolean {
  if (met(cosmetic.unlock, progress)) return true;
  const key = cosmetic.id.slice(cosmetic.category.length + 1);
  return PANOPLIES.some((p) => p.hero === cosmetic.hero && (p.pieces as Record<string, string>)[cosmetic.category] === key && met(p.unlock, progress));
}

/** Texte de la condition (silhouettes du Vestiaire). */
export function conditionText(c: Condition): string {
  switch (c.type) {
    case 'base':
      return 'De base';
    case 'objet': {
      if (c.color) return `Trouver un bandana ou un tablier ${TEINTES.find((t) => t.color === c.color)?.name.toLowerCase() ?? ''}`;
      if (c.rarity !== undefined) return `Trouver un couteau ${['commun', 'peu commun', 'rare', 'épique', 'légendaire'][c.rarity]} ou mieux`;
      const names = c.slot === 'couteau' ? KNIVES.map((k) => k.name) : c.slot === 'bandana' ? ['Bandana', 'Foulard', 'Bandeau', 'Fichu'] : ['Tablier de toile', 'Tablier de cuir', 'Tablier de boucher', 'Tablier à bavette'];
      return `Trouver : ${names[c.base ?? 0]}`;
    }
    case 'caid':
      return `Vaincre ${CAID_NAMES[c.id] ?? c.id}`;
    case 'region':
      return `Libérer ${REGION_WON[c.region][1]}`;
    case 'fermetures':
      return c.n === 1 ? 'Fermer le restaurant une fois' : `Fermer le restaurant ${c.n} fois`;
    case 'ko':
      return `Mettre ${c.n.toLocaleString('fr-FR')} ennemis KO`;
  }
}

// --- Composition de l'apparence -----------------------------------------------------

/** Gaspard sans équipement ni choix (identique à `DEFAULT_LOOK` de hero.ts). */
const ORIGIN = { bandana: '#c8321f', apron: '#1d1c1f', blade: '#c9d1d7', handle: '#231b18', shape: 0 };

/** Apparence donnée par l'équipement porté : couleurs et forme de lame (comme avant). */
export function lookFromGear(worn: readonly Item[]): HeroLook {
  const look: HeroLook = { ...ORIGIN };
  for (const it of worn) {
    if (it.slot === 'couteau') {
      look.blade = it.color;
      look.handle = KNIVES[it.base].handle;
      look.shape = KNIVES[it.base].shape;
    } else if (it.slot === 'bandana') look.bandana = it.color;
    else look.apron = it.color;
  }
  return look;
}

const HEX = /^#[0-9a-f]{6}$/i;

/** « teinte:marine », « metal:3 » ou « #rrggbb » → couleur. */
export function colorOf(value: string | undefined): string | undefined {
  if (!value) return undefined;
  return HEX.test(value) ? value : COSMETIC_BY_ID[value]?.color;
}

const key = (category: Category, k: string | undefined): string | undefined => (k && COSMETIC_BY_ID[`${category}:${k}`] ? k : undefined);

/** Apparence finale : les choix du joueur par-dessus l'équipement. */
export function composeLook(worn: readonly Item[], choice: LookChoice = {}): HeroLook {
  const look = lookFromGear(worn);
  const coiffe = key('coiffe', choice.coiffe);
  if (coiffe) {
    look.coiffe = coiffe;
    // Une coiffe de métier a sa couleur à elle (toque blanche, paille…), pas celle du bandana porté.
    const own = COSMETIC_BY_ID[`coiffe:${coiffe}`].color;
    if (own) look.bandana = own;
  }
  look.bandana = colorOf(choice.coiffeColor) ?? look.bandana;
  look.apron = colorOf(choice.tablierColor) ?? look.apron;
  look.tenue = key('tenue', choice.tenue);
  look.tenueColor = colorOf(choice.tenueColor);
  look.tablier = key('tablier', choice.tablier);
  look.coiffure = key('coiffure', choice.coiffure);
  look.barbe = key('barbe', choice.barbe);
  look.hairColor = colorOf(choice.hairColor);
  look.accessoire = key('accessoire', choice.accessoire);
  look.accColor = colorOf(choice.accColor);
  look.blade = colorOf(choice.metal) ?? look.blade;
  const arme = key('arme', choice.arme);
  if (arme) {
    look.arme = arme;
    const handles: Record<string, string> = {
      chef: '#231b18', hachoir: '#4a2e1c', santoku: '#1d2a33', desosseur: '#3a3330', feuille: '#2b2b2b',
      pain: '#8a5a2c', fromage: '#5a2618', cimeterre: '#2f241c', deba: '#b98d5a', yanagiba: '#c9a675',
      coco: '#5a3a20', ecailler: '#8a6a4a',
    };
    look.handle = handles[arme];
  }
  return look;
}

/** Choix obtenu en enfilant une panoplie (remplace les pièces précédentes, garde métal et cheveux). */
export function applyPanoplie(id: string, choice: LookChoice = {}): LookChoice {
  const p = COSMETIC_BY_ID[id];
  if (!p?.pieces) return choice;
  return { metal: choice.metal, hairColor: choice.hairColor, coiffure: choice.coiffure, barbe: choice.barbe, arme: choice.arme, ...p.pieces };
}

const CHOICE_FIELDS: [keyof LookChoice, Category | 'couleur'][] = [
  ['coiffe', 'coiffe'], ['coiffeColor', 'couleur'], ['tenue', 'tenue'], ['tenueColor', 'couleur'], ['tablier', 'tablier'],
  ['tablierColor', 'couleur'], ['arme', 'arme'], ['metal', 'couleur'], ['coiffure', 'coiffure'], ['barbe', 'barbe'],
  ['hairColor', 'couleur'], ['accessoire', 'accessoire'], ['accColor', 'couleur'],
];

/** Pour la sauvegarde : ne garde que des champs et des identifiants connus. */
export function sanitizeChoice(raw: unknown): LookChoice {
  const out: LookChoice = {};
  if (typeof raw !== 'object' || raw === null) return out;
  for (const [field, kind] of CHOICE_FIELDS) {
    const v = (raw as Record<string, unknown>)[field];
    if (typeof v !== 'string') continue;
    if (kind === 'couleur' ? colorOf(v) !== undefined : key(kind, v) !== undefined) out[field] = v;
  }
  return out;
}

export function sanitizeAttitudes(raw: unknown): AttitudeChoice {
  const out = { ...DEFAULT_ATTITUDES };
  if (typeof raw !== 'object' || raw === null) return out;
  for (const k of ['victoire', 'provocation', 'repos'] as const) {
    const v = (raw as Record<string, unknown>)[k];
    if (typeof v === 'string' && COSMETIC_BY_ID[v]?.category === k) out[k] = v;
  }
  return out;
}
