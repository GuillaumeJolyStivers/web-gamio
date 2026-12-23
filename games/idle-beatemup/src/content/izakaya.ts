// Région 2, l'izakaya : point d'entrée. Les 12 familles puis la Passe, avec les
// phases des caïds, les répliques de Gaspard, les types nutritionnels et les
// carapaces. Rien n'est encore branché sur le jeu (voir ENNEMIS.md, « Région 2 »).

import type { EnemyDef, Role } from './types';
import { COQUILLAGES, PINCES, POISSONS, SAUMURE } from './izakaya-cru';
import { CHAMPIGNONS, GARNIS, NOUILLES, SOJA } from './izakaya-bouillons';
import { DOUCEURS, FRITURE, PIQUES, RIZ } from './izakaya-braise';
import { BOL_SANS_FOND } from './izakaya-boss';
import type { IngType } from '../game/ingredients';

/** Phases reprises de combat.ts, plus les quatre nouvelles (shell, ink, tangle, tide). */
export type PhaseIzakaya =
  | 'burrow' | 'summon' | 'puddle' | 'shrink' | 'burn' | 'spin' | 'volley' | 'whip' | 'root' | 'shockwave'
  | 'shell' | 'ink' | 'tangle' | 'tide';

export interface FamilleIzakaya {
  id: string;
  name: string;
  gang: string;
  /** 0 comptoir cru, 1 bouillons, 2 friture et braise, 3 la Passe. */
  poste: number;
  roster: Record<Role, EnemyDef>;
  phases: PhaseIzakaya[];
  bossLines: [string, string];
  mixed?: boolean;
}

export const POSTES_IZAKAYA = ['Comptoir cru', 'Bouillons', 'Friture et braise', 'La Passe'];

const fam = (
  id: string, name: string, gang: string, poste: number, roster: Record<Role, EnemyDef>,
  phases: PhaseIzakaya[], bossLines: [string, string],
): FamilleIzakaya => ({ id, name, gang, poste, roster, phases, bossLines });

export const FAMILLES_IZAKAYA: FamilleIzakaya[] = [
  fam('poissons', 'Poissons', 'Les Écailleux', 0, POISSONS, ['whip'],
    ['Capitaine Daurade. Un œil en moins, et il me regarde de travers.', 'Servi entier, avec la tête. Ça tombe bien, je viens pour la tête.']),
  fam('coquillages', 'Coquillages', 'Les Coquilles Closes', 0, COQUILLAGES, ['shell'],
    ['La Mère Huître. Fermée comme mon banquier.', 'Une perle. Non, pas vous, madame. Le caillou.']),
  fam('pinces', 'Crustacés et céphalopodes', 'Les Pinces', 0, PINCES, ['ink'],
    ['Maître Poulpe. Huit bras, et pas un pour faire la plonge.', 'S’il me tache la veste, je facture.']),
  fam('saumure', 'Algues et marinés', 'La Saumure', 0, SAUMURE, ['puddle'],
    ['Le Père Saumure. Il marine depuis avant mon CAP.', 'Une pierre sur la tête toute la journée. Je comprends l’humeur.']),
  fam('nouilles', 'Nouilles', 'Les Fils Emmêlés', 1, NOUILLES, ['tangle'],
    ['Maître Pelote. Personne n’a jamais trouvé le bout.', 'Trop cuit, pas assez cuit… On va dire : trop bavard.']),
  fam('soja', 'Tofu et soja', 'Le Clan Caillé', 1, SOJA, ['shrink'],
    ['Colonel Caillé. Ferme à l’extérieur, ferme à l’intérieur.', 'Un officier en tofu. Au premier coup, il y aura deux soldats.']),
  fam('champignons', 'Champignons', 'Les Chapeaux', 1, CHAMPIGNONS, ['summon'],
    ['Marquis Matsutake. Hors de prix, et il le sait.', 'Au poids, il vaut plus que mon fonds de commerce.']),
  fam('garnis', 'Raviolis et garnitures', 'Les Garnis', 1, GARNIS, ['volley'],
    ['Dame Kinchaku. Un sac à surprises. Je déteste les surprises.', 'Elle a tout sur elle. Comme ma poche de tablier.']),
  fam('friture', 'Friture', 'La Grande Friture', 2, FRITURE, ['spin'],
    ['Le Duc Croustillant. Beaucoup de panure pour une petite crevette.', 'Sous la croûte, il y a un noble. Sous le noble, il y a un apéritif.']),
  fam('piques', 'Brochettes grillées', 'Les Piques', 2, PIQUES, ['burn'],
    ['Le Père Binchotan. Trois heures qu’il chauffe. Moi, trois ans.', 'Du charbon qui parle. J’ai connu des chefs comme ça.']),
  fam('riz', 'Riz', 'Les Grains de Folie', 2, RIZ, ['shockwave'],
    ['Maman Kamameshi. Elle soulève son couvercle. Mauvais signe.', 'Surtout, ne pas racler le fond. Surtout le racler.']),
  fam('douceurs', 'Mochis et desserts', 'Les Douceurs Amères', 2, DOUCEURS, ['root'],
    ['Dame Daifuku. Douce au toucher. Je ne toucherai pas.', 'Le mochi, ça colle. Le reste de ma soirée aussi.']),
  {
    id: 'comptoir', name: 'La Passe', gang: 'Tout le comptoir', poste: 3,
    roster: { sbire: POISSONS.sbire, rapide: POISSONS.rapide, tireur: POISSONS.tireur, costaud: POISSONS.costaud, soutien: POISSONS.soutien, caid: BOL_SANS_FOND },
    phases: ['tangle', 'summon', 'tide'],
    bossLines: ['Le Bol Sans Fond. J’ai vu des additions moins profondes.', 'Tout le monde a mijoté là-dedans. Je ne goûterai pas pour rectifier.'],
    mixed: true,
  },
];

/** À ajouter à ENEMY_TYPES (game/ingredients.ts) : type principal, second éventuel. */
export const TYPES_IZAKAYA: Record<string, [IngType, IngType?]> = {
  // Poissons
  saumon: ['proteine', 'lipide'], sardine: ['proteine', 'lipide'], ikura: ['proteine', 'lipide'], thon: ['proteine'], shiso: ['legume'], 'capitaine-daurade': ['proteine'],
  // Coquillages
  palourde: ['proteine'], 'saint-jacques': ['proteine'], bulot: ['proteine'], sazae: ['proteine'], hamaguri: ['proteine'], 'mere-huitre': ['proteine', 'lipide'],
  // Crustacés et céphalopodes
  crevette: ['proteine'], hotaru: ['proteine'], encornet: ['proteine'], crabe: ['proteine', 'lipide'], 'tako-wasa': ['proteine', 'legume'], 'maitre-poulpe': ['proteine'],
  // Algues et marinés
  'concombre-battu': ['legume'], gari: ['legume'], umeboshi: ['fruit'], takuan: ['legume', 'glucide'], wakame: ['legume'], 'pere-saumure': ['legume', 'fruit'],
  // Nouilles
  udon: ['glucide'], soba: ['glucide', 'proteine'], 'ramen-frise': ['glucide'], nabeyaki: ['glucide', 'proteine'], shirataki: ['legume'], 'maitre-pelote': ['glucide'],
  // Tofu et soja
  hiyayakko: ['proteine', 'legume'], natto: ['proteine'], miso: ['proteine', 'glucide'], atsuage: ['proteine', 'lipide'], yuba: ['proteine', 'lipide'], 'colonel-caille': ['proteine', 'lipide'],
  // Champignons
  shiitake: ['legume'], enoki: ['legume'], shimeji: ['legume'], eryngii: ['legume', 'proteine'], kikurage: ['legume'], 'marquis-matsutake': ['legume', 'fruit'],
  // Raviolis et garnitures
  gyoza: ['glucide', 'proteine'], narutomaki: ['proteine', 'glucide'], ajitama: ['proteine', 'lipide'], chashu: ['lipide', 'proteine'], nori: ['legume'], 'dame-kinchaku': ['lipide', 'glucide'],
  // Friture
  'tempura-patate': ['glucide', 'lipide'], renkon: ['legume', 'lipide'], kakiage: ['lipide', 'legume'], tonkatsu: ['proteine', 'lipide'], tentsuyu: ['legume'], 'duc-croustillant': ['lipide', 'proteine'],
  // Brochettes
  negima: ['proteine', 'legume'], tsukune: ['proteine', 'lipide'], ginnan: ['fruit'], 'mais-grille': ['glucide', 'legume'], 'pot-tare': ['glucide'], 'pere-binchotan': ['proteine', 'lipide'],
  // Riz
  onigiri: ['glucide'], maki: ['glucide', 'proteine'], senbei: ['glucide'], 'yaki-onigiri': ['glucide'], ochazuke: ['glucide', 'legume'], 'maman-kamameshi': ['glucide', 'proteine'],
  // Mochis et desserts
  dango: ['glucide'], warabimochi: ['glucide'], taiyaki: ['glucide', 'fruit'], dorayaki: ['glucide', 'fruit'], 'glace-matcha': ['lipide', 'glucide'], 'dame-daifuku': ['glucide', 'fruit'],
  // La Passe
  'bol-sans-fond': ['proteine', 'glucide'],
};

/** Ennemis à carapace : nombre de crans (brisés au coup lourd). */
export const CARAPACES: Record<string, number> = { sazae: 3, hamaguri: 2, crabe: 3, atsuage: 2, tonkatsu: 3, 'yaki-onigiri': 2 };

/** Tireurs dont le projectile aveugle. */
export const ENCREURS = ['encornet'];

/** Tireurs dont le projectile attache Gaspard. */
export const FICELEURS = ['ramen-frise'];
