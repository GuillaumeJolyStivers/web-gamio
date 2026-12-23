// L'arbre de Gaspard : Boucher, Émincer, Bagarreur. Les six premiers de chaque branche
// sont les talents d'origine (effets écrits dans combat.ts) ; les autres sont décrits en
// données (talent-effects.ts). Réglage d'ensemble de leur puissance : `P`.

import { dmg, on, stat } from './talent-effects';
import { buildBranches, type Branch } from './talents-layout';

/** Puissance des effets chiffrés des nouveaux talents (équilibrage). */
const P = 1;
const d = (c: Parameters<typeof dmg>[0], v: number) => dmg(c, v * P);
const x = (v: number) => Math.round(v * P * 100) / 100;

export type OldTalentId =
  | 'desossage' | 'trancheNette' | 'billot' | 'decoupe' | 'aiguise' | 'coupBillot'
  | 'poignet' | 'entaille' | 'eventail' | 'serie' | 'tourDeMain' | 'milleTranches'
  | 'cuir' | 'teteDure' | 'belier' | 'sonne' | 'souffle' | 'videur';

export type TalentId = OldTalentId | `gb_${string}` | `ge_${string}` | `gg_${string}`;

export const GASPARD_TALENTS: Branch<TalentId>[] = buildBranches<TalentId>([
  {
    id: 'boucher', name: 'Boucher', color: '#e2503a', pitch: 'Coups lourds, gardes brisées, gros critiques.',
    old: [
      ['desossage', 'Désossage', 'Un coup lourd sur un costaud ou un caïd fend sa garde 3 s : les autres coups y perdent bien moins.', 'Il y a toujours un os. Il suffit de taper dessus.'],
      ['trancheNette', 'Tranche nette', 'Les critiques des coups lourds font ×0,2 de plus.', 'Propre. Net. Définitif.'],
      ['billot', 'Sur le billot', 'Coups lourds : +8 % sur un ennemi étourdi ou à garde fendue.', 'Ne bouge plus. Voilà. Merci.'],
      ['decoupe', 'Découpe en chaîne', 'Un KO au coup lourd envoie 25 % des dégâts sur le voisin.', 'Les éclats, c’est offert par la maison.'],
      ['aiguise', 'Coup de fusil', 'Chaque coup non lourd aiguise la lame (2 crans) : +4 % par cran au coup lourd suivant.', 'Trois allers, trois retours. Ça calme.'],
      ['coupBillot', 'Le grand billot', 'Un coup lourd sur trois frappe ×1,1, ignore la garde et étourdit 1 s.', 'Le plat de résistance. Surtout pour eux.'],
    ],
    more: [
      ['gb_moelle', 'Os à moelle', [stat('atk', 0.009 * P)], 'La moelle, c’est la santé. La leur est finie.'],
      ['gb_poigne', 'Poigne de boucher', [d('lourd', 0.016)], 'Je serre la main. On ne me la rend pas.'],
      ['gb_cuir', 'Cuir de billot', [stat('hp', 0.02 * P)], 'Le billot n’a jamais demandé de congé. Moi non plus.'],
      ['gb_persille', 'Persillé', [stat('critMul', 0.035 * P)], 'Le gras, c’est là qu’est le goût. Et le critique.'],
      ['gb_fendoir', 'Fendoir volant', [on('lourd', { a: 'zone', x: x(0.3) }, 4)], 'Il est parti tout seul. Il revient. Parfois.'],
      ['gb_eclats', 'Nerf à vif', [on('crit', { a: 'splash', x: x(0.25) }, 1, 4)], 'Les éclats, c’est compris dans le prix.'],
      ['gb_entree', 'Entrée en matière', [on('boss', { a: 'stun', s: 1.5 })], 'Je me présente. Avec le manche.'],
      ['gb_attendrisseur', 'Attendrisseur', [on('lourd', { a: 'break', n: 1 }, 5)], 'Trois coups de maillet et la morale lâche.'],
      ['gb_piece', 'La pièce du boucher', [on('lourd', { a: 'zone', x: x(0.8) }, 6)], 'On ne la vend pas. On la lance.'],
      ['gb_maturation', 'Maturation', [d('boss', 0.14)], 'Quarante jours au frais. La rancune aussi.'],
      ['gb_ficelage', 'Ficelage', [on('stun', { a: 'splash', x: x(0.1) }, 1, 3)], 'Un rôti bien ficelé ne discute pas.'],
      ['gb_cordeau', 'Découpe au cordeau', [d('low', 0.04)], 'Quand c’est entamé, on finit.'],
      ['gb_bouillon', 'Bouillon d’os', [on('kill', { a: 'heal', s: 3 }, 8)], 'On ne jette rien. Surtout pas les ennemis.'],
      ['gb_froid', 'Chambre froide', [on('lowhp', { a: 'guard', v: 0.25, s: 5 }, 1, 30)], 'Le sang-froid, ça se conserve au frais.'],
      ['gb_pourboire', 'Pourboire du boucher', [stat('coins', 0.04)], 'Le client laisse toujours quelque chose. Parfois lui-même.'],
      ['gb_manche', 'Manche bien en main', [stat('heavy', 0.015 * P)], 'Mon couteau et moi, on s’est compris.'],
      ['gb_lent', 'Trancher dans le lard', [d('lourd', 0.12), stat('rate', -0.04)], 'Lent. Mais définitif.'],
      ['gb_etal', 'Étal généreux', [on('kill', { a: 'loot', x: 3 }, 8)], 'Une tournée de saucisses. Payante.'],
      ['gb_ecole', 'École du billot', [d('crit', 0.015)], 'Mon maître disait : frappe juste. Puis il frappait.'],
      ['gb_sommet', 'Le grand quartier', [d('lourd', 0.08), on('lourd', { a: 'stun', s: 1, all: true }, 8)], 'Tout le quartier est servi. Le quartier entier.'],
    ],
  },
  {
    id: 'emincer', name: 'Émincer', color: '#4fb8a0', pitch: 'Coups rapides, multi-impacts, synergies en série.',
    old: [
      ['poignet', 'Poignet souple', 'Les coups rapides s’enchaînent 5 % plus vite.', 'Vingt kilos d’oignons par jour, ça muscle.'],
      ['entaille', 'Entailles', 'Chaque impact rapide entaille la cible : +1,5 % des coups rapides sur elle, 3 fois au plus.', 'Un légume déjà ouvert coopère mieux.'],
      ['eventail', 'En éventail', 'Les coups rapides portent 10 % plus loin et effleurent une cible de plus (12 % des dégâts).', 'Disposés en éventail. Comme à la carte.'],
      ['serie', 'Sans temps mort', 'Fenêtre de synergie de 4 s ; chaque synergie d’affilée ajoute +2 % (3 fois au plus).', 'On ne pose pas le couteau entre deux échalotes.'],
      ['tourDeMain', 'Tour de main', 'Chaque synergie avance la recharge des capacités d’une seconde.', 'Plus je coupe, plus vite le café arrive.'],
      ['milleTranches', 'Mille tranches', 'Toutes les 3 synergies : une volée de lames (0,2 × attaque) sur tout ce qui est à 4 m.', 'Julienne. Pour tout le monde.'],
    ],
    more: [
      ['ge_fusil', 'Aiguisage minute', [stat('rate', 0.005 * P)], 'Dix secondes sur le fusil. Le reste au hasard.'],
      ['ge_julienne', 'Julienne fine', [d('rapide', 0.016)], 'Fin comme un cheveu. Le leur.'],
      ['ge_oeil', 'Poignets d’acier', [stat('crit', 0.005 * P)], 'Ils craquent. Mais ils visent.'],
      ['ge_rythme', 'Rythme du service', [stat('cd', 0.025)], 'Un deux, un deux. Le café est prêt.'],
      ['ge_rebond', 'Rebond de lame', [on('synergy', { a: 'splash', x: x(0.3) }, 4)], 'La lame rebondit. Pas eux.'],
      ['ge_nappe', 'Nappé, tranché', [d('sauced', 0.1)], 'Elle assaisonne, je découpe. Sans un mot. Surtout elle.'],
      ['ge_midi', 'Coup de midi', [on('wave', { a: 'haste', v: 0.12, s: 5 })], 'Midi. Tout le monde a faim. Surtout d’en finir.'],
      ['ge_chiffonnade', 'Chiffonnade', [on('kill', { a: 'zone', x: x(0.25) }, 6)], 'Des rubans. De basilic. En principe.'],
      ['ge_roulant', 'Feu roulant', [on('synergy', { a: 'buff', v: x(0.16), s: 6 }, 8)], 'Quand ça s’enchaîne, je ne réponds plus au téléphone.'],
      ['ge_danse', 'Danse des couteaux', [on('move', { a: 'zone', x: x(0.8) }, 10)], 'Ce n’est pas une danse. C’est une urgence.'],
      ['ge_enchaine', 'Enchaîné', [d('synergy', 0.025)], 'Après l’un, l’autre. Après l’autre, l’addition.'],
      ['ge_premier', 'Premier sang', [d('healthy', 0.04)], 'Les entrées d’abord.'],
      ['ge_frais', 'Note de frais', [on('ability', { a: 'zone', x: x(0.6) })], 'Chaque pause se paie. Par eux.'],
      ['ge_tablier', 'Tablier qui vole', [on('hurt', { a: 'haste', v: 0.15, s: 3 }, 1, 8)], 'On m’a touché le tablier. Le PROPRE.'],
      ['ge_restes', 'Restes du jour', [stat('ing', 0.05)], 'Rien ne se perd. Surtout pas les légumes.'],
      ['ge_legere', 'Lame légère', [stat('quick', 0.015 * P)], 'Deux cents grammes de moins. Je les ai comptés.'],
      ['ge_apnee', 'Sans respirer', [stat('rate', 0.07 * P), stat('hp', -0.05)], 'L’oxygène, c’est pour la salle.'],
      ['ge_econome', 'Geste économe', [stat('cd', 0.12)], 'Moins je bouge, plus vite ça recharge. Science.'],
      ['ge_diplome', 'Diplôme de julienne', [d('synergy', 0.012), d('rapide', 0.008)], 'Encadré. Au-dessus de l’évier.'],
      ['ge_sommet', 'Mille et une tranches', [stat('rate', 0.04), on('synergy', { a: 'zone', x: x(0.8) }, 5)], 'La mille et unième, c’est la meilleure.'],
    ],
  },
  {
    id: 'bagarreur', name: 'Bagarreur', color: '#e0a32e', pitch: 'Corps à corps, charge, étourdissement, encaissement.',
    old: [
      ['cuir', 'Cuir épais', 'Dégâts reçus −8 % en permanence, −20 % pendant 3 s après un coup de corps.', 'La plonge endurcit. Surtout les avant-bras.'],
      ['teteDure', 'Tête dure', 'Un coup sur six, quel qu’il soit, étourdit 0,8 s (un coup de corps compte double).', 'Le front, cet ustensile oublié.'],
      ['belier', 'Bélier', 'Les charges font 15 % de plus et balaient toute la ligne (12 % des dégâts au-delà des cibles normales).', 'Chaud devant. Vraiment devant.'],
      ['sonne', 'Sonné, servi', 'Les ennemis étourdis prennent +10 % de tous les coups.', 'On ne tire pas sur une ambulance. On la tranche.'],
      ['souffle', 'Second souffle', 'Étourdir rend {2} PV (2 s de Récupération).', 'Leur sieste, c’est ma pause.'],
      ['videur', 'Videur', 'Une fois par stage, un coup fatal te laisse debout avec {40} PV (40 s de Récupération) et sonne tout le monde 2 s.', 'La fermeture, c’est moi qui l’annonce.'],
    ],
    more: [
      ['gg_carrure', 'Carrure', [stat('hp', 0.022 * P)], 'Ce n’est pas du gras. C’est de l’équipement.'],
      ['gg_coude', 'Coude pointu', [d('corps', 0.025)], 'Le coude, couteau suisse du pauvre.'],
      ['gg_soupe', 'Soupe du personnel', [stat('regen', 0.04)], 'Personne ne sait ce qu’il y a dedans. Ça tient.'],
      ['gg_coques', 'Chaussures de sécurité', [stat('reduc', 0.008 * P)], 'Homologuées. Pour les coups dans les deux sens.'],
      ['gg_boule', 'Coup de boule', [on('corps', { a: 'stun', s: 0.8 }, 4)], 'La toque amortit. Un peu.'],
      ['gg_plonge', 'Fureur de plonge', [on('hurt', { a: 'buff', v: x(0.14), s: 5 }, 1, 8)], 'Qui a mis la poêle sale dans le bac propre ?'],
      ['gg_porte', 'Porte battante', [on('corps', { a: 'splash', x: x(0.35) }, 3)], 'La porte de la cuisine. Dans les deux sens.'],
      ['gg_gueulante', 'La gueulante', [on('wave', { a: 'stun', s: 0.8, all: true }, 3)], 'SERVICE ! Ils sursautent. Toujours.'],
      ['gg_carre', 'Dernier carré', [d('hurtHero', 0.22)], 'Il me reste une jambe de bon. Amplement.'],
      ['gg_patron', 'Patron de salle', [on('stun', { a: 'zone', x: x(0.55) }, 1, 6)], 'Qui dort pendant le service prend le plateau.'],
      ['gg_mule', 'Tête de mule', [d('stunned', 0.03)], 'Je n’insiste pas. Je persiste.'],
      ['gg_contre', 'Seul contre tous', [d('crowd', 0.02)], 'Plus ils sont, moins je vise. Ça marche.'],
      ['gg_verre', 'Verre d’eau', [on('wave', { a: 'heal', s: 2.5 })], 'Un verre. Debout. Le luxe.'],
      ['gg_rappel', 'Rappel à l’ordre', [on('lowhp', { a: 'stun', s: 2, all: true }, 1, 25)], 'On se calme. Surtout vous.'],
      ['gg_nuit', 'Heures de nuit', [d('farm', 0.05), stat('item', 0.04)], 'Payées double. En équipement trouvé par terre.'],
      ['gg_double', 'Tablier doublé', [stat('armor', 0.05)], 'Deux tabliers. Un seul homme. Zéro regret.'],
      ['gg_plongeur', 'Dos de plongeur', [stat('hp', 0.12 * P), stat('reduc', 0.04), stat('atk', -0.04)], 'Large, solide, un peu lent à la détente.'],
      ['gg_brute', 'Brute de service', [d('corps', 0.14), stat('reduc', -0.04)], 'Je ne pare plus. Je réponds.'],
      ['gg_commis', 'Endurance de commis', [stat('hp', 0.012 * P), stat('regen', 0.02)], 'Quinze heures debout. Sans chaise. Sans plainte.'],
      ['gg_sommet', 'Le patron', [stat('hp', 0.08), on('corps', { a: 'zone', x: x(0.9) }, 5)], 'Ici, c’est chez moi. Et je range.'],
    ],
  },
]);
