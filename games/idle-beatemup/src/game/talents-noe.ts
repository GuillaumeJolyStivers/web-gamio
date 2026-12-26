// L'arbre de Noé : L'Anguille (esquive), Le Pareur (équipe), La Rafale (harnais). Même forme
// et mêmes règles que Gaspard et Iris (talents-layout.ts). La colonne du milieu de chaque
// branche porte ses six majeurs (HEROS3 §8), branchés dans noe.ts par les réglages de
// noe-mods.ts (talents-noe-acts.ts) ; les autres sont décrits en données (talent-effects.ts).
// Le Paré reste à un cran tous les quatre coups, et ses plafonds ne bougent pas.

import { dmg, on, stat } from './talent-effects';
import { buildBranches, type Branch, type Talent } from './talents-layout';

/** Puissance des effets chiffrés (équilibrage). */
const P = 1;
const d = (c: Parameters<typeof dmg>[0], v: number) => dmg(c, v * P);
const x = (v: number) => Math.round(v * P * 100) / 100;

export type NoeMajorId =
  | 'an_passchasse' | 'an_croix' | 'an_tete' | 'an_troptard' | 'an_glisse' | 'an_intouchable'
  | 'pa_epluchures' | 'pa_ablanc' | 'pa_passe' | 'pa_assaison' | 'pa_peau' | 'pa_miseanu'
  | 'ra_leste' | 'ra_fond' | 'ra_joker' | 'ra_sept' | 'ra_poches' | 'ra_rein';

export type NoeTalentId = NoeMajorId | `an_${string}` | `pa_${string}` | `ra_${string}`;

export const NOE_TALENTS: Branch<NoeTalentId>[] = buildBranches<NoeTalentId>([
  {
    id: 'anguille', name: 'L’Anguille', color: '#1f9e96', pitch: 'Rester vivant là où ça coupe, et le faire payer.', allMajor: true,
    old: [
      ['an_passchasse', 'Pas chassé', 'Un 4e appui.', 'Un de plus. Je les compte.'],
      ['an_croix', 'Riposte en croix', 'Tes ripostes comptent 8 coups au lieu de 4 : elles font le double.', 'Huit. Pas un de moins.'],
      ['an_tete', 'Appui sur la tête', 'Un ennemi qui tombe sous tes coups rend 1 appui.', 'Merci pour le marchepied.'],
      ['an_troptard', 'Trop tard', 'Une zone s’esquive toutes les 20 s au plus : marée, et à court d’appuis encre, fil ou éclats.', 'Déjà parti. Désolé.'],
      ['an_glisse', 'Glissade parfaite', 'La riposte étourdit 0,6 s (un caïd : 0,24 s).', 'Sol mouillé. Exprès.'],
      ['an_intouchable', 'Intouchable', 'À 4 appuis : +25 % de dégâts.', 'Quatre appuis. Zéro tache.'],
    ],
    more: [
      ['an_souplesse', 'Chevilles souples', [stat('appui', 0.03 * P)], 'Échauffement : deux secondes.'],
      ['an_cuir', 'Harnais doublé', [stat('hp', 0.022 * P)], 'Du cuir. Deux couches.'],
      ['an_lame', 'Contre-lame', [stat('riposte', 0.05 * P)], 'Réponse comprise dans le prix.'],
      ['an_souffle', 'Second service', [stat('regen', 0.05)], 'Je souffle en coupant.'],
      ['an_pied', 'Pied léger', [on('dodge', { a: 'haste', v: 0.14, s: 4 }, 4)], 'Lancé. On ne m’arrête plus.'],
      ['an_derriere', 'Derrière toi', [d('back', 0.13)], 'La ligne arrière, ma partie.'],
      ['an_contre', 'Coup de revers', [on('perfect', { a: 'splash', x: x(0.6) })], 'Il y en a pour tous.'],
      ['an_pas', 'Reprise d’appui', [on('perfect', { a: 'heal', s: 2.5 })], 'Une gorgée. Vite.'],
      ['an_danse', 'Danse du plongeur', [on('dodge', { a: 'appui', n: 1 }, 6)], 'Six esquives, une offerte.'],
      ['an_ombre', 'Sortie de secours', [on('lowhp', { a: 'guard', v: 0.4, s: 5 }, 1, 30)], 'Je ne suis pas là.'],
      ['an_vif', 'Vif comme l’anguille', [d('back', 0.06)], 'Attrape-moi. Non.'],
      ['an_sauve', 'Vite relevé', [stat('revive', 0.08)], 'À mi-temps, mais mieux.'],
      ['an_revers', 'Manche dans les côtes', [on('perfect', { a: 'stun', s: 0.8 })], 'Le manche. Gratuit.'],
      ['an_harnais', 'Susceptible', [on('hurt', { a: 'buff', v: x(0.18), s: 5 }, 1, 8)], 'Pas touche au harnais.'],
      ['an_pourboire', 'Rab de rondelles', [stat('coins', 0.04)], 'Un pourboire dans la poche à couteaux.'],
      ['an_oeil', 'Coup d’œil', [stat('crit', 0.006 * P)], 'Vu. Coupé.'],
      ['an_funambule', 'Sans filet', [stat('atk', 0.12 * P), stat('hp', -0.08)], 'Plus léger. Plus méchant.'],
      ['an_prudent', 'Plastron', [stat('hp', 0.16 * P), stat('atk', -0.04)], 'Lourd. Mais vivant.'],
      ['an_ecole', 'École du pas de côté', [stat('riposte', 0.03 * P), stat('appui', 0.012 * P)], 'Trois pas. Toujours.'],
      ['an_sommet', 'Partout à la fois', [stat('appui', 0.08), on('perfect', { a: 'zone', x: x(2.2) })], 'Derrière. Devant. Derrière.'],
    ],
  },
  {
    id: 'pareur', name: 'Le Pareur', color: '#c9702a', pitch: 'Préparer la viande des autres.', allMajor: true,
    old: [
      ['pa_epluchures', 'Épluchures', 'Les crans d’un ennemi qui tombe passent à son voisin.', 'Rien ne se perd.'],
      ['pa_ablanc', 'À blanc', 'Le Paré monte à 12 crans (les plafonds de dégâts ne bougent pas).', 'Jusqu’à l’os. Presque.'],
      ['pa_passe', 'Passe au chef', 'Quand Gaspard frappe un ennemi au maximum de crans, tu retrouves 1 appui.', 'Servi, chef. De rien.'],
      ['pa_assaison', 'Assaisonnement', 'Les sauces d’Iris durent 30 % de plus sur un ennemi paré.', 'Ça pénètre mieux.'],
      ['pa_peau', 'Peau neuve interdite', 'Les crans ne repoussent plus.', 'Épluché reste épluché.'],
      ['pa_miseanu', 'Mise à nu collective', 'Sur un ennemi au maximum de crans, les critiques des trois héros font 10 % de plus.', 'Plus rien pour se cacher.'],
    ],
    more: [
      ['pa_economes', 'Économe aiguisé', [d('pare', 0.016)], 'Une pelure à la fois.'],
      ['pa_lame', 'Fil du rasoir', [stat('atk', 0.009 * P)], 'Affûté ce matin. Trois fois.'],
      ['pa_tablier', 'Tablier renforcé', [stat('hp', 0.02 * P)], 'Offert par la maison. Enfin.'],
      ['pa_gros', 'Grosses pièces', [d('big', 0.035)], 'Plus gros, plus d’épluchures.'],
      ['pa_partage', 'Tournée d’épluchage', [on('chain', { a: 'pare', n: 1, all: true }, 8)], 'Tout le monde y passe.'],
      ['pa_ouverture', 'Entaille d’ouverture', [on('crit', { a: 'pare', n: 2 }, 1, 4)], 'Ouvert. Au suivant.'],
      ['pa_devant', 'Mise en place', [on('boss', { a: 'pare', n: 4, all: true })], 'Prêt avant le chef.'],
      ['pa_brigade', 'Pré-parage', [on('wave', { a: 'pare', n: 1, all: true })], 'Arrivés. Déjà entamés.'],
      ['pa_mandoline', 'Mandoline', [d('pare', 0.11)], 'Fin. Régulier. Dangereux.'],
      ['pa_commande', 'Bon de commande', [on('ability', { a: 'pare', n: 3, all: true })], 'Trois de plus. Ça marche !'],
      ['pa_caid', 'Pièce de choix', [d('boss', 0.04)], 'Un caïd. Deux moitiés.'],
      ['pa_foule', 'Coup de chaîne', [d('crowd', 0.03)], 'En série. Comme les carottes.'],
      ['pa_cuistot', 'Repas du personnel', [on('kill', { a: 'ally', s: 3 }, 5)], 'Mange, chef. Debout.'],
      ['pa_epluchage', 'Pluie de pelures', [on('chain', { a: 'splash', x: x(0.6) }, 10)], 'Ça vole. Ça coupe.'],
      ['pa_restes', 'Fanes et parures', [stat('ing', 0.05)], 'Pour le bouillon.'],
      ['pa_aiguise', 'Au fusil', [stat('crit', 0.005 * P)], 'Deux allers. Deux retours.'],
      ['pa_fond', 'Jusqu’au trognon', [d('pare', 0.15), stat('atk', -0.05)], 'Patient. Puis définitif.'],
      ['pa_large', 'Dans le tas', [d('melee', 0.12)], 'Devant aussi, ça s’épluche.'],
      ['pa_diplome', 'Demi-diplôme', [d('pare', 0.014), stat('atk', 0.005 * P)], 'La moitié est encadrée.'],
      ['pa_sommet', 'Toute la brigade épluche', [d('pare', 0.07), on('ability', { a: 'pare', n: 5, all: true })], 'Personne ne garde sa peau.'],
    ],
  },
  {
    id: 'rafale', name: 'La Rafale', color: '#d2528c', pitch: 'Toujours plus de coups, sans casser la chaîne.', allMajor: true,
    old: [
      ['ra_leste', 'Main leste', 'Un raccord raté garde la moitié de la Cadence.', 'Lâché. Rattrapé.'],
      ['ra_fond', 'Double fond', 'Chaque 10e coup compte double.', 'Dix. Le dixième pèse.'],
      ['ra_joker', 'Joker', 'Une fois par boucle, un geste pris avec un petit couteau raccorde avec tout.', 'Celui-là va partout.'],
      ['ra_sept', 'Septième vitesse', 'La Cadence monte à 7 crans.', 'Six, sept. Je compte.'],
      ['ra_poches', 'Poches cousues', 'Tu rafles en passant ce qui tombe : +10 % de chance d’objet et d’ingrédients.', 'Recousues. Elles tiennent.'],
      ['ra_rein', 'Coup de rein', 'Après une boucle sans casse, le geste suivant frappe deux fois plus fort.', 'Celui-là, offert.'],
    ],
    more: [
      ['ra_poignets', 'Poignets de protection', [stat('rate', 0.006 * P)], 'Serrés. Rapides.'],
      ['ra_compte', 'Il compte ses coups', [d('chained', 0.018)], 'Trente-sept. Trente-huit.'],
      ['ra_etuis', 'Étuis graissés', [stat('draw', 0.08)], 'Ça glisse tout seul.'],
      ['ra_metro', 'Métronome', [stat('cadence', 0.005 * P)], 'Tac, tac, tac.'],
      ['ra_onze', 'Onzième couteau', [on('chain', { a: 'splash', x: x(0.5) }, 6)], 'J’en avais dit neuf.'],
      ['ra_ticket', 'Coup de feu', [on('chain', { a: 'buff', v: x(0.15), s: 6 }, 12)], 'Douze bons. Sans pause.'],
      ['ra_deux', 'Élan', [on('kill', { a: 'haste', v: 0.14, s: 4 }, 4)], 'Au suivant. Vite.'],
      ['ra_sifflet', 'Coup de sifflet', [on('crit', { a: 'hasten', s: 1 }, 1, 5)], 'Sifflé. C’est reparti.'],
      ['ra_service', 'Service continu', [on('chain', { a: 'zone', x: x(1.6) }, 15)], 'Quinze gestes. Tout le monde.'],
      ['ra_coup', 'Deux secondes', [on('ability', { a: 'buff', v: x(0.22), s: 6 })], 'Deux secondes. Regarde bien.'],
      ['ra_demi', 'Moitié pile', [d('crit', 0.04)], 'Coupé en deux. Net.'],
      ['ra_fin', 'Dernière coupe', [d('low', 0.05)], 'On finit ce qu’on commence.'],
      ['ra_rappel', 'Ricochet', [on('dodge', { a: 'splash', x: x(0.55) }, 5)], 'Je pars, ça reste.'],
      ['ra_pause', 'Une moitié de pause', [on('kill', { a: 'hasten', s: 3 }, 10)], 'Trente secondes. Quinze.'],
      ['ra_pourboire', 'Hors forfait', [stat('coins', 0.04)], 'Ça, c’est en plus.'],
      ['ra_heures', 'Heures sup', [stat('item', 0.04)], 'Trois poches encore vides.'],
      ['ra_frenesie', 'Frénésie', [stat('rate', 0.07 * P), stat('hp', -0.06)], 'Plus vite. Sans filet.'],
      ['ra_precision', 'Coupe au cordeau', [stat('critMul', 0.2 * P), stat('rate', -0.03)], 'À 3,9 millimètres.'],
      ['ra_compter', 'Tout est compté', [d('chained', 0.012), stat('cd', 0.02)], 'Je range. Je compte.'],
      ['ra_sommet', 'Tout le harnais, toute l’année', [stat('capDur', 0.25), on('chain', { a: 'zone', x: x(2.6) }, 20)], 'Neuf lames. Vingt gestes.'],
    ],
  },
]);

export const NOE_TALENT_BY_ID = Object.fromEntries(NOE_TALENTS.flatMap((b) => b.talents).map((t) => [t.id, t])) as Record<NoeTalentId, Talent<NoeTalentId>>;
