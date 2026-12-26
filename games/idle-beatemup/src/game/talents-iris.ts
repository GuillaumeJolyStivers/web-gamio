// Talents d'Iris : Pyromane, Acidulée, Liante. Même forme d'arbre et mêmes règles que
// Gaspard (talents-layout.ts). Les six premiers de chaque branche sont les talents
// d'origine, écrits dans reactions.ts et iris.ts ; les autres sont décrits en données
// (talent-effects.ts). Réglage d'ensemble de leur puissance : `P`.

import { dmg, on, stat } from './talent-effects';
import { buildBranches, type Branch, type Talent } from './talents-layout';

/** Puissance des effets chiffrés des nouveaux talents (équilibrage). */
const P = 1;
const d = (c: Parameters<typeof dmg>[0], v: number) => dmg(c, v * P);
const x = (v: number) => Math.round(v * P * 100) / 100;

export type OldIrisTalentId =
  | 'meche' | 'braise' | 'caramelCroquant' | 'sucreFlambe' | 'retourFlamme' | 'grandFlambage'
  | 'decapant' | 'zeste' | 'bulles' | 'levain' | 'marinadeExpress' | 'geyser'
  | 'nappe' | 'goutez' | 'filet' | 'onctueuse' | 'tandem' | 'liaison';

export type IrisTalentId = OldIrisTalentId | `ip_${string}` | `ia_${string}` | `il_${string}`;

/** Réglages chiffrés des talents. */
export const IT = {
  mecheSpread: 1, // voisins en plus pour l'huile pimentée
  braiseBurn: 1.7, // toutes les brûlures d'Iris
  braiseStack: 0.8, // braise : intensité en plus par tir de piquante sur un feu
  croquantMul: 1.4, // casse du caramel
  acideDmg: 1.7, // décapant : jets d'acide
  zesteSplash: 0.7,
  zesteR: 1.6,
  bullesDmg: 1.5,
  expressTaken: 0.08,
  nappeDmg: 1.2,
  goutezDmg: 1.08,
  onctueuseDmg: 1.8,
  braiseMax: 2,
  flambeDps: 0.3,
  quickShot: 0.5, // retour de flamme : durée du tir suivant
  flambageEvery: 3,
  flambageDmg: 1.3,
  decapantKeep: 0.3,
  decapantNotches: 2,
  bullesS: 1.5,
  geyserDelay: 0.8,
  geyserMul: 0.45,
  nappeR: 1.6,
  /** Soins en secondes de Récupération. */
  goutezS: 1,
  goutezCd: 4,
  filetHp: 0.35,
  filetCd: 20,
  onctueuseMore: 2,
  onctueuseDur: 1.5,
  /** Braise : ratés de l'ennemi enfumé, en plus. */
  braiseSmoke: 1.35,
  tandem: 0.5,
};

export const IRIS_TALENTS: Branch<IrisTalentId>[] = buildBranches<IrisTalentId>([
  {
    id: 'pyromane', name: 'Pyromane', color: '#ff6a1f', pitch: 'Le feu se propage et le caramel vole en éclats.',
    old: [
      ['meche', 'Mèche courte', 'L’huile pimentée gagne un voisin de plus, et le feu d’un ennemi qui tombe saute sur le plus proche.', 'La flamme ne meurt pas. Elle déménage.'],
      ['braise', 'Braise tenace', 'Brûlures +70 %. Tirer piquante sur un ennemi déjà en feu les attise : +80 % par tir (2 fois au plus). Un ennemi enfumé (Boucanée) rate un tiers de fois plus.', 'Une deuxième dose. Pour la science.'],
      ['caramelCroquant', 'Caramel croquant', 'Le caramel casse aussi sur un coup critique de Gaspard, même léger, et sa casse fait 40 % de plus.', 'Cent soixante-dix degrés : cassant. Exactement.'],
      ['sucreFlambe', 'Sucre flambé', 'Les éclats de caramel mettent le feu aux voisins.', 'Des éclats chauds. Tout le monde en aura !'],
      ['retourFlamme', 'Retour de flamme', 'Après une huile pimentée ou une caramélisation, le tir suivant part deux fois plus vite.', 'Je suis inspirée. Ne me parlez pas.'],
      ['grandFlambage', 'Grand flambage', 'Toutes les 3 réactions de feu, tous les ennemis en feu s’embrasent d’un coup (1,3 × attaque).', 'Flambage général. J’ai prévenu. Dans ma tête.'],
    ],
    more: [
      ['ip_espelette', 'Piment d’Espelette', [d('piquante', 0.025)], 'Appellation contrôlée. Moi, moins.'],
      ['ip_thermometre', 'Thermomètre à sucre', [d('brulure', 0.035)], 'Deux cents degrés. C’est noté. C’est dépassé.'],
      ['ip_gants', 'Gants ignifuges', [stat('hp', 0.02 * P)], 'Ils résistent à tout. Sauf à mes idées.'],
      ['ip_allumettes', 'Allumettes de rechange', [stat('rate', 0.006 * P)], 'J’en ai quarante-deux. Au cas où.'],
      ['ip_postillon', 'Postillon pimenté', [on('shot', { a: 'splash', x: x(0.35) }, 6)], 'Ça gicle. C’est prévu. Depuis maintenant.'],
      ['ip_volantes', 'Braises volantes', [on('kill', { a: 'burn', x: x(0.12), s: 3 }, 5)], 'Il s’en va, mais il laisse de la chaleur.'],
      ['ip_roussi', 'Odeur de roussi', [on('boss', { a: 'buff', v: x(0.18), s: 8 })], 'Un gros gabarit. Enfin une grande quantité à flamber.'],
      ['ip_chaud', 'Coup de chaud', [on('react', { a: 'haste', v: 0.2, s: 4 }, 4)], 'Mon cœur bat à la vitesse du fouet électrique.'],
      ['ip_artificiere', 'Cheffe artificière', [d('reaction', 0.16)], 'Diplôme non reconnu. Résultats indéniables.'],
      ['ip_marmite', 'Marmite infernale', [on('shot', { a: 'zone', x: x(0.9) }, 10)], 'Elle déborde. Je l’encourage.'],
      ['ip_croute', 'Croûte noire', [d('big', 0.035)], 'Plus ils sont gros, plus ils gratinent.'],
      ['ip_fond', 'Fond de casserole', [d('low', 0.045)], 'Le meilleur, c’est ce qui attache à la fin.'],
      ['ip_secours', 'Flambée de secours', [on('lowhp', { a: 'burn', x: x(0.4), s: 5 }, 1, 30)], 'Plan d’urgence : tout brûle, sauf nous.'],
      ['ip_attention', 'Gaspard, attention !', [on('gsauce', { a: 'splash', x: x(0.3) }, 1, 5)], 'Ne bouge pas. Trop tard. Bravo.'],
      ['ip_recup', 'Récup de marmite', [stat('ing', 0.05)], 'Ce qui n’a pas brûlé se garde.'],
      ['ip_huiles', 'Pistolets huilés', [stat('crit', 0.007 * P)], 'Ça glisse. Ça vise. Ça gicle.'],
      ['ip_troprouge', 'Beaucoup trop fort', [d('brulure', 0.22), stat('rate', -0.05)], 'L’échelle de Scoville a déposé plainte.'],
      ['ip_doux', 'À feu doux', [stat('dur', 0.25)], 'Ça reste. Longtemps. Comme mes remarques.'],
      ['ip_doctorat', 'Doctorat en flambage', [d('reaction', 0.018), d('brulure', 0.012)], 'Thèse soutenue. Jury évacué.'],
      ['ip_eruption', 'Éruption', [d('brulure', 0.12), on('react', { a: 'zone', x: x(1.1) }, 6)], 'Le Piton de la Fournaise, mais dans une casserole.'],
    ],
  },
  {
    id: 'acidulee', name: 'Acidulée', color: '#b7d92a', pitch: 'Corrosion, carapaces, effervescences en chaîne.',
    old: [
      ['decapant', 'Décapant', 'Jets d’acide +70 %. La corrosion fait fondre 70 % de la garde et retire 2 crans de carapace au lieu d’un.', 'Ce n’est pas du détartrant. Presque.'],
      ['zeste', 'Zeste qui gicle', 'Chaque jet d’acide éclabousse un voisin (70 %). Un ennemi corrodé qui tombe corrode ses deux voisins.', 'Un zeste partout, justice nulle part.'],
      ['bulles', 'Bulles partout', 'Effervescence +50 %, et tous ceux qu’elle touche flottent 1,5 s (sauf les caïds).', 'Regarde-les flotter. Archimède serait ému.'],
      ['levain', 'Levain', 'Après une effervescence, la cible reste couverte de mousse : le prochain tir d’acide relance.', 'Une base mère. Je l’ai appelée Josette.'],
      ['marinadeExpress', 'Marinade express', 'La marinade a son plein effet même dans l’ordre inverse, et attendrit 8 points de plus.', 'Vingt-quatre heures en une seconde. Ne me demandez pas.'],
      ['geyser', 'Geyser', 'Chaque effervescence recommence 0,8 s plus tard, à 45 % de puissance.', 'Deuxième service de mousse !'],
    ],
    more: [
      ['ia_ph', 'pH zéro virgule', [d('acide', 0.025)], 'La virgule est importante. Très.'],
      ['ia_loupe', 'Loupe de labo', [stat('crit', 0.008 * P)], 'Je vois le point faible. Et une miette.'],
      ['ia_blouse', 'Blouse épaisse', [stat('reduc', 0.008 * P)], 'Quatre couches. Dont une propre.'],
      ['ia_dosage', 'Dosage précis', [d('reaction', 0.025)], 'Une goutte. Une seule. Bon, trois.'],
      ['ia_goutte', 'La goutte de trop', [on('shot', { a: 'sauce', n: 1 }, 6)], 'Le voisin n’avait rien demandé. Le voisin est servi.'],
      ['ia_fiole', 'Fiole cassée', [on('kill', { a: 'zone', x: x(0.4) }, 6)], 'Elle n’était pas vide. Personne ne l’est.'],
      ['ia_bec', 'Bec verseur', [on('shot', { a: 'quick' }, 5)], 'Coule plus vite. Comme mes économies.'],
      ['ia_vapeurs', 'Vapeurs', [on('react', { a: 'stun', s: 0.9, all: true }, 5)], 'Ouvrez les fenêtres. Il n’y a pas de fenêtre.'],
      ['ia_reactif', 'Réactif pur', [d('two', 0.18)], 'Deux sauces, un destin.'],
      ['ia_fioles', 'Chaîne de fioles', [on('react', { a: 'sauce', n: 2 }, 3)], 'L’une renverse l’autre. Méthode scientifique.'],
      ['ia_detartrage', 'Détartrage', [d('big', 0.035)], 'Les gros dépôts partent aussi.'],
      ['ia_titrage', 'Titrage', [d('crowd', 0.025)], 'Il me faut beaucoup d’échantillons. Venez tous.'],
      ['ia_paravent', 'Écran de labo', [on('hurt', { a: 'block', s: 2 }, 1, 14)], 'La sécurité d’abord. Enfin, juste après.'],
      ['ia_eureka', 'Eurêka !', [on('react', { a: 'hasten', s: 2 }, 6)], 'J’ai trouvé ! Quoi ? On verra.'],
      ['ia_sponsor', 'Sponsor du labo', [stat('coins', 0.04)], 'Une marque de vinaigre. Très généreuse.'],
      ['ia_monture', 'Monture en titane', [stat('armor', 0.05)], 'Les lunettes survivront. C’est l’essentiel.'],
      ['ia_concentre', 'Concentré', [d('acide', 0.2), stat('dur', -0.12)], 'Bref. Violent. Comme une réunion.'],
      ['ia_dilue', 'Allongé à l’eau', [stat('rate', 0.08 * P), stat('atk', -0.04)], 'Moins fort, plus souvent. Le principe du café.'],
      ['ia_carnet', 'Carnet de chimie', [d('reaction', 0.015), stat('atk', 0.006 * P)], 'Page douze : « ne plus jamais ». Page treize : « encore ».'],
      ['ia_nobel', 'Prix Nobel (auto-décerné)', [d('reaction', 0.1), on('react', { a: 'sauce', n: 3 }, 5)], 'Je remercie moi-même, sans qui.'],
    ],
  },
  {
    id: 'liante', name: 'Liante', color: '#9a5cd0', pitch: 'Contrôle, émulsions et coups de main à Gaspard.',
    old: [
      ['nappe', 'Nappe d’huile', 'Un ennemi qui tombe se fait mal (1,2 × attaque) et éclabousse : ses voisins à 1,6 m deviennent glissants.', 'Effet domino. En beurre.'],
      ['goutez', 'Goûte-moi ça', 'Les coups de Gaspard sur un ennemi saucé font +8 % et lui rendent {1} PV (toutes les 4 s au plus). Le Mordant (Chien) tient un coup de plus.', 'Gaspard ! C’est nourrissant ! Probablement !'],
      ['filet', 'Filet de secours', 'Gaspard sous 35 % des PV : Iris noie ses assaillants de mousse (toutes les 20 s).', 'Plan B comme bicarbonate.'],
      ['onctueuse', 'Émulsion onctueuse', 'L’émulsion atteint deux voisins de plus, dure moitié plus longtemps et frappe 80 % plus fort. Le givre de la Coco givrée dure aussi moitié plus.', 'Plus stable qu’une vinaigrette. Plus stable que moi.'],
      ['tandem', 'Tandem', 'Chaque réaction avance d’une demi-seconde les capacités des deux cuistots.', 'On forme un excellent mélange. Ne fais pas cette tête.'],
      ['liaison', 'Liaison parfaite', 'Une réaction sur deux ne consomme que la première sauce : la seconde reste et peut réagir à son tour.', 'Une liaison qui tient. Du jamais vu depuis la béarnaise.'],
    ],
    more: [
      ['il_jaune', 'Jaune d’œuf', [stat('dur', 0.05)], 'Le liant originel. Respect.'],
      ['il_louche', 'Louche généreuse', [stat('atk', 0.01 * P)], 'Je ne mesure plus. C’est plus honnête.'],
      ['il_pied', 'Bon appui', [stat('hp', 0.025 * P)], 'Semelles antidérapantes. Ironique.'],
      ['il_mains', 'Mains chaudes', [stat('regen', 0.04)], 'Bon pour la pâte feuilletée : non. Pour moi : oui.'],
      ['il_coup', 'Coup de main', [on('gsauce', { a: 'ally', s: 2 }, 1, 6)], 'Tiens. Bois. Ne demande pas quoi.'],
      ['il_savon', 'Sol savonné', [on('shot', { a: 'stun', s: 0.9 }, 8)], 'Attention, sol mouillé. Je n’ai pas mis de panneau.'],
      ['il_paquet', 'Paquet-cadeau', [on('shot', { a: 'sauce', n: 1 }, 7)], 'Un pour toi, un pour ton ami.'],
      ['il_tisane', 'Tisane de brigade', [on('wave', { a: 'heal', s: 3 }), on('wave', { a: 'ally', s: 2 })], 'Verveine. Pour tout le monde. Sauf eux.'],
      ['il_rang', 'Cheffe de rang', [d('gsauced', 0.12)], 'Je prépare, tu sers. Et dis merci.'],
      ['il_mayo', 'Mayonnaise générale', [on('react', { a: 'stun', s: 1.2, all: true }, 7)], 'Tout prend. Plus rien ne bouge.'],
      ['il_double', 'Nappé double', [d('two', 0.045)], 'Une couche, c’est timide.'],
      ['il_binome', 'Binôme', [d('gsauced', 0.025)], 'Lui le couteau, moi la tête. Il n’est pas d’accord.'],
      ['il_airbag', 'Airbag de mousse', [on('lowhp', { a: 'block', s: 3 }, 1, 25), on('lowhp', { a: 'ally', s: 8 }, 1, 25)], 'C’est mou, c’est blanc, ça sauve.'],
      ['il_relance', 'Relance', [on('ability', { a: 'hasten', s: 2 })], 'Encore une ! Et une autre ! Note tout !'],
      ['il_nez', 'Nez pour les affaires', [stat('item', 0.05), stat('coins', 0.015)], 'Ça sent la promotion.'],
      ['il_nuit', 'Nocturne', [d('farm', 0.05), stat('coins', 0.025)], 'Les expériences de nuit ne comptent pas. Officiellement.'],
      ['il_tres', 'Très liant', [d('gsauced', 0.16), stat('atk', -0.05)], 'Je colle à l’équipe. Littéralement.'],
      ['il_solo', 'Soliste', [stat('atk', 0.1 * P), stat('regen', -0.15)], 'Je travaille mieux seule. Ne pars pas.'],
      ['il_persever', 'Persévérance', [stat('atk', 0.006 * P), stat('hp', 0.008 * P)], 'La mayonnaise n’a jamais pris du premier coup.'],
      ['il_fatale', 'Liaison (pas) dangereuse', [stat('dur', 0.15), on('react', { a: 'zone', x: x(0.9) }, 6), on('react', { a: 'ally', s: 3 }, 6)], 'Tout se tient. Même nous.'],
    ],
  },
]);

export const IRIS_TALENT_BY_ID = Object.fromEntries(IRIS_TALENTS.flatMap((b) => b.talents).map((x) => [x.id, x])) as Record<IrisTalentId, Talent<IrisTalentId>>;
