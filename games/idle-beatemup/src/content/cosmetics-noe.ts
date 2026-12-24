// Garde-robe de Noé « Sifflet » : données pures, au format de cosmetics.ts, et les
// fonctions qui composent son apparence.
//
// BRANCHEMENT (Vestiaire, sauvegarde ; lot 5) :
//   - les fiches sont dans `NOE_COSMETICS`, par catégorie avec `noeCosmeticsOf`. Les
//     catégories de cosmetics.ts sont réutilisées, avec les libellés de
//     `NOE_CATEGORY_LABEL` : coiffe = calot, tenue = veste, tablier = tablier,
//     accessoire = harnais, arme = manches, metal = lames, coiffure, teinte,
//     panoplie, victoire, repos.
//   - `HeroId` de cosmetics.ts ne connaît pas encore 'noe' : d'où `NoeCosmetic`.
//   - le choix du joueur est un `LookChoice` : tenueColor = veste, accColor = harnais.
//     Nettoyer à l'import avec `sanitizeNoeChoice`.
//   - `composeNoeLook(choix)` donne le `NoeLook` à passer à `Noe.setLook`.
//   - déblocage : `noeUnlocked(fiche, progress)` avec le `Progress` de cosmetics.ts.
//     Les conditions reprennent des caïds déjà connus ; à revoir avec son arrivée.
// Les identifiants (« tenue:noe-paquetage ») ne croisent ceux de personne.

import { NOE_LOOK, type NoeLook } from '../render/noe-matiere';
import type { NoeScene } from '../render/noe-scenes';
import { unlocked, type Category, type Condition, type Cosmetic, type LookChoice, type Progress } from './cosmetics';

export type NoeCosmetic = Omit<Cosmetic, 'hero' | 'action'> & { hero: 'noe'; action?: NoeScene };

export const NOE_CATEGORY_LABEL: Partial<Record<Category, string>> = {
  coiffure: 'Coiffure', coiffe: 'Calot', tenue: 'Veste', tablier: 'Tablier', accessoire: 'Harnais', arme: 'Manches',
  metal: 'Lames', teinte: 'Couleur', panoplie: 'Tenues complètes', victoire: 'Victoire', repos: 'Repos',
};

const BASE: Condition = { type: 'base' };
const caid = (id: string): Condition => ({ type: 'caid', id });
const ko = (n: number): Condition => ({ type: 'ko', n });
const ferm = (n: number): Condition => ({ type: 'fermetures', n });

type Row = [key: string, name: string, desc: string, unlock: Condition, color?: string];
const rows = (category: Category, list: Row[]): NoeCosmetic[] =>
  list.map(([key, name, desc, unlock, color]) => ({ id: `${category}:noe-${key}`, hero: 'noe', category, name, desc, unlock, color }));

// Les descriptions restent de la voix de Gaspard.
const PIECES: NoeCosmetic[] = [
  ...rows('coiffure', [
    ['chignon', 'Chignon ficelé', 'Ficelé comme un rôti. Il tient mieux que certains rôtis.', BASE],
    ['queue', 'Grande queue', 'Nouée à la ficelle. Derrière, on ne voit qu’elle.', ko(1500)],
  ]),
  ...rows('coiffe', [
    ['aucun', 'Tête nue', 'Le chignon prend l’air.', BASE],
    ['calot', 'Calot', 'Réglementaire. Ça le change.', ko(600), '#ece6d8'],
  ]),
  ...rows('tenue', [
    ['cobalt', 'Veste cobalt', 'On le repère au fond de la salle. Les carottes aussi.', BASE, '#2f5fc4'],
    ['noire', 'Veste noire', 'Ça ne montre pas les taches. Il y en a quand même.', ko(600), '#33323a'],
    ['ecrue', 'Veste écrue', 'Propre. Profitez-en.', ko(1500), '#e6dcc0'],
    ['matelot', 'Vareuse marine', 'Il a pris goût aux embruns.', caid('capitaine-daurade'), '#24406e'],
  ]),
  ...rows('tablier', [
    ['aucun', 'Sans tablier', 'Il dit que ça le gêne pour sauter.', BASE],
    ['cire', 'Tablier ciré', 'Jaune poissonnier. Les éclaboussures glissent.', caid('mere-huitre'), '#e3b31f'],
  ]),
  ...rows('accessoire', [
    ['cuir', 'Harnais fauve', 'Onze étuis. J’ai compté. Lui aussi.', BASE, '#c97a2b'],
    ['vert', 'Harnais vert', 'Couleur poireau. Camouflage de légumerie.', ko(1500), '#4f8a4a'],
    ['rouleau', 'Rouleau en bandoulière', 'Des couteaux en plus. Évidemment.', ko(600), '#8a5a36'],
    ['cordage', 'Bretelles en cordage', 'De la vraie corde. Il sent le large.', caid('maitre-poulpe'), '#a98a58'],
  ]),
  ...rows('arme', [
    ['couleurs', 'Manches de famille', 'Une couleur par métier. Simple.', BASE],
    ['nacre', 'Manches en nacre', 'Très joli. Il les essuie toutes les deux minutes.', ferm(1), '#f2eee8'],
  ]),
  ...rows('metal', [
    ['acier', 'Acier', 'Affûté ce matin. Et à midi.', BASE, '#cdd6df'],
    ['damas', 'Lames damassées', 'Des vagues dans l’acier. Il les regarde trop.', ferm(3), '#8f9aa8'],
  ]),
];

const panoplie = (key: string, name: string, desc: string, unlock: Condition, pieces: LookChoice): NoeCosmetic => ({
  id: `panoplie:noe-${key}`, hero: 'noe', category: 'panoplie', name, desc, unlock, pieces,
});

export const NOE_PANOPLIES: NoeCosmetic[] = [
  panoplie('ficele', 'Le Ficelé', 'La tenue de tous les jours. Ficelée serré.', BASE,
    { coiffure: 'noe-chignon', coiffe: 'noe-aucun', tenue: 'noe-cobalt', tablier: 'noe-aucun', accessoire: 'noe-cuir', arme: 'noe-couleurs', metal: 'metal:noe-acier' }),
  panoplie('paquetage', 'Le Paquetage', 'Calot, veste noire et le rouleau. Prêt à embarquer.', ko(600),
    { coiffure: 'noe-chignon', coiffe: 'noe-calot', tenue: 'noe-noire', tablier: 'noe-aucun', accessoire: 'noe-rouleau', arme: 'noe-couleurs', metal: 'metal:noe-acier' }),
  panoplie('queue', 'La Grande Queue', 'Cheveux lâchés d’un cran, harnais vert.', ko(1500),
    { coiffure: 'noe-queue', coiffe: 'noe-aucun', tenue: 'noe-ecrue', tablier: 'noe-aucun', accessoire: 'noe-vert', arme: 'noe-couleurs', metal: 'metal:noe-acier' }),
  panoplie('poissonnier', 'Le Poissonnier', 'Ciré jaune. Le poisson sait à qui il a affaire.', caid('mere-huitre'),
    { coiffure: 'noe-chignon', coiffe: 'noe-calot', tenue: 'noe-matelot', tablier: 'noe-cire', accessoire: 'noe-cuir', arme: 'noe-couleurs', metal: 'metal:noe-acier' }),
  panoplie('ecailler', 'L’Écailler', 'Cordage, nacre et damas. Il frime, et il peut.', caid('maitre-poulpe'),
    { coiffure: 'noe-queue', coiffe: 'noe-aucun', tenue: 'noe-matelot', tablier: 'noe-aucun', accessoire: 'noe-cordage', arme: 'noe-nacre', metal: 'metal:noe-damas' }),
];

const attitude = (category: 'victoire' | 'repos', key: string, name: string, desc: string, action: NoeScene, unlock: Condition): NoeCosmetic => ({
  id: `${category}:noe-${key}`, hero: 'noe', category, name, desc, unlock, action,
});

export const NOE_ATTITUDES: NoeCosmetic[] = [
  attitude('victoire', 'salut', 'Au passe', 'Il range, il salue, il repart.', 'victoire', BASE),
  attitude('repos', 'jongle', 'Jonglage à l’économe', 'Un jour il se coupera. Pas aujourd’hui.', 'maniJongle', BASE),
  attitude('repos', 'aiguise', 'Au fusil', 'Il aiguise ce qui est déjà aiguisé.', 'maniAiguise', ko(100)),
  attitude('repos', 'compte', 'Compter les étuis', 'Il recompte. Il en manque toujours zéro.', 'maniCompte', ko(300)),
];

export const NOE_COSMETICS: NoeCosmetic[] = [...PIECES, ...NOE_PANOPLIES, ...NOE_ATTITUDES];

export const NOE_COSMETIC_BY_ID: Record<string, NoeCosmetic> = Object.fromEntries(NOE_COSMETICS.map((c) => [c.id, c]));

export const noeCosmeticsOf = (category: Category): NoeCosmetic[] => NOE_COSMETICS.filter((c) => c.category === category);

const piece = (category: Category, k: string | undefined): NoeCosmetic | undefined => (k ? NOE_COSMETIC_BY_ID[`${category}:${k}`] : undefined);
const HEX = /^#[0-9a-f]{6}$/i;
/** Couleur libre (« #rrggbb ») ou couleur d'une fiche. */
const couleur = (v: string | undefined): string | undefined => (v ? (HEX.test(v) ? v : NOE_COSMETIC_BY_ID[v]?.color) : undefined);

/** Apparence finale : les choix du joueur par-dessus le Noé d'origine. */
export function composeNoeLook(choice: LookChoice = {}): NoeLook {
  const look: NoeLook = { ...NOE_LOOK };
  if (piece('coiffure', choice.coiffure)) look.coiffure = choice.coiffure === 'noe-queue' ? 'queue' : 'chignon';
  if (choice.coiffe === 'noe-calot') look.calot = piece('coiffe', choice.coiffe)!.color!;
  const veste = piece('tenue', choice.tenue);
  if (veste) look.veste = veste.color!;
  if (choice.tenue === 'noe-noire') look.manchettes = '#e6dcc0';
  if (choice.tenue === 'noe-ecrue') look.col = '#b9a57e';
  if (choice.tenue === 'noe-matelot') look.manchettes = '#f1e6cf';
  if (choice.tablier === 'noe-cire') look.tablier = piece('tablier', choice.tablier)!.color!;
  const harnais = piece('accessoire', choice.accessoire);
  if (harnais) {
    if (choice.accessoire === 'noe-rouleau') look.rouleau = harnais.color!;
    else look.harnais = harnais.color!;
    look.cordage = choice.accessoire === 'noe-cordage';
  }
  look.nacre = choice.arme === 'noe-nacre';
  look.damas = choice.metal === 'metal:noe-damas';
  look.veste = couleur(choice.tenueColor) ?? look.veste;
  look.harnais = couleur(choice.accColor) ?? look.harnais;
  return look;
}

export function applyNoePanoplie(id: string, choice: LookChoice = {}): LookChoice {
  const p = NOE_COSMETIC_BY_ID[id];
  return p?.pieces ? { ...p.pieces } : choice;
}

const CHOICE_FIELDS: [keyof LookChoice, Category | 'couleur'][] = [
  ['coiffure', 'coiffure'], ['coiffe', 'coiffe'], ['tenue', 'tenue'], ['tenueColor', 'couleur'], ['tablier', 'tablier'],
  ['accessoire', 'accessoire'], ['accColor', 'couleur'], ['arme', 'arme'], ['metal', 'metal'],
];

/** Pour la sauvegarde : ne garde que des champs et des identifiants connus. */
export function sanitizeNoeChoice(raw: unknown): LookChoice {
  const out: LookChoice = {};
  if (typeof raw !== 'object' || raw === null) return out;
  for (const [field, kind] of CHOICE_FIELDS) {
    const v = (raw as Record<string, unknown>)[field];
    if (typeof v !== 'string') continue;
    // Le métal est rangé avec son préfixe (« metal:noe-damas »), comme chez les autres.
    const connu = kind === 'couleur' ? couleur(v) !== undefined : kind === 'metal' ? NOE_COSMETIC_BY_ID[v]?.category === 'metal' : piece(kind, v) !== undefined;
    if (connu) out[field] = v;
  }
  return out;
}

/** Condition remplie, ou pièce d'une tenue complète gagnée. */
export function noeUnlocked(c: NoeCosmetic, progress: Progress): boolean {
  // `unlocked` ignore encore ce héros : il ne regarde que la condition.
  const met = (x: NoeCosmetic) => unlocked({ ...x, hero: 'gaspard', action: undefined }, progress);
  if (met(c)) return true;
  const key = c.category === 'metal' ? c.id : c.id.slice(c.category.length + 1);
  return NOE_PANOPLIES.some((p) => (p.pieces as Record<string, string>)[c.category] === key && met(p));
}
