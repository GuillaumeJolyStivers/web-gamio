// Garde-robe d'Iris « Ravigote » : données pures, au format de cosmetics.ts, et les
// fonctions qui composent son apparence.
//
// BRANCHEMENT (Vestiaire, sauvegarde) :
//   - les fiches sont dans `IRIS_COSMETICS` (hero: 'iris'), par catégorie avec
//     `irisCosmeticsOf`. Les catégories de cosmetics.ts sont réutilisées, avec les
//     libellés de `IRIS_CATEGORY_LABEL` : coiffe = lunettes, tenue = manteau,
//     accessoire = foulard, arme = pistolets, teinte, metal, coiffure, panoplie,
//     victoire, provocation, repos.
//   - le choix du joueur est un `LookChoice` (fiche `heroes.iris`) : mêmes champs, où
//     tenueColor = manteau, tablierColor = doublure, accColor = foulard,
//     coiffeColor = monture. Nettoyer à l'import avec `sanitizeIrisChoice`.
//   - `composeIrisLook(choix)` donne l'`IrisLook` à passer à `Iris.setLook`.
//   - déblocage : `irisUnlocked(fiche, progress)` avec le `Progress` de cosmetics.ts ;
//     le texte de la condition reste `conditionText`.
// Les identifiants (« tenue:iris-cache ») ne croisent pas ceux de Gaspard.

import type { IrisAction } from '../render/iris-poses';
import { IRIS_LOOK, type IrisLook } from '../render/iris-wardrobe';
import { IRIS_MODELS, isIrisSlot, type IrisSlot } from '../game/iris-items';
import type { Item } from '../game/gear';
import { colorOf, conditionText, unlocked, type Category, type Condition, type Cosmetic, type LookChoice, type Progress } from './cosmetics';

export type IrisCosmetic = Omit<Cosmetic, 'action'> & { action?: IrisAction };

export const IRIS_CATEGORY_LABEL: Partial<Record<Category, string>> = {
  coiffure: 'Coiffure', coiffe: 'Lunettes', tenue: 'Manteau', accessoire: 'Foulard', arme: 'Pistolets',
  teinte: 'Couleur', metal: 'Métal', panoplie: 'Panoplies', victoire: 'Victoire', provocation: 'Provocation', repos: 'Repos',
};

const BASE: Condition = { type: 'base' };
const caid = (id: string): Condition => ({ type: 'caid', id });
const ko = (n: number): Condition => ({ type: 'ko', n });
const ferm = (n: number): Condition => ({ type: 'fermetures', n });
const IZAKAYA: Condition = { type: 'region', region: 2 };
const CAMBUSE: Condition = { type: 'region', region: 3 };

type Row = [key: string, name: string, desc: string, unlock: Condition, color?: string];
const rows = (category: Category, list: Row[]): IrisCosmetic[] =>
  list.map(([key, name, desc, unlock, color]) => ({ id: `${category}:iris-${key}`, hero: 'iris', category, name, desc, unlock, color }));

// Les descriptions restent de la voix de Gaspard.
const COIFFURES = rows('coiffure', [
  ['tornade', 'Tornade', 'On la repère de la salle. Les carottes aussi.', BASE],
  ['carre', 'Carré ébouriffé', 'Coupé au ciseau de cuisine. Entre deux expériences.', BASE],
  ['chignons', 'Deux macarons', 'Deux chignons. Elle dit que ça équilibre.', ko(800)],
  ['pixie', 'Courte en pétard', 'Une réaction a mal tourné. Elle adore le résultat.', caid('mere-huitre')],
  ['tresse', 'Grande tresse', 'Trois brins. Sucré, salé, acide, paraît-il.', caid('maitre-pelote')],
  ['houppe', 'Houppe en douille', 'Montée comme une crème. Elle tient mieux.', caid('dame-daifuku')],
]);

const LUNETTES = rows('coiffe', [
  ['ronde', 'Lunettes relevées', 'Protection des yeux. Sur les cheveux. Bien joué.', BASE],
  ['cou', 'Lunettes au cou', 'Un peu plus près des yeux. On progresse.', BASE],
  ['carree', 'Lunettes de paillasse', 'Carrées. Elle a l’air presque sérieuse.', ko(1500)],
  ['soudeur', 'Verres fumés', 'Pour les réactions qu’il ne faut pas regarder.', caid('pere-binchotan')],
  ['pont', 'Bandana de pont', 'Un foulard sur la tête. Elle se dit gabière. Elle a le vertige.', CAMBUSE],
  ['visiere', 'Visière d’atelier', 'Contre les éclaboussures. Surtout les siennes.', caid('duc-croustillant')],
]);

const MANTEAUX = rows('tenue', [
  ['cache', 'Cache-poussière', 'Violet. Doublé citron. On ne la perd pas.', BASE, '#7a37a8'],
  ['blouse', 'Blouse de labo', 'Elle était blanche. Il y a longtemps, vers mardi.', ko(600), '#e9e4d6'],
  ['veste', 'Veste de comptoir', 'Courte, pour tournoyer sans s’emmêler.', caid('capitaine-daurade'), '#2f4f8f'],
  ['redingote', 'Redingote à pèlerine', 'Très dramatique. Elle prend des notes dedans.', caid('marquis-matsutake'), '#4b1f5e'],
  ['cire', 'Ciré anti-éclaboussures', 'Enfin une précaution. Jaune, évidemment.', caid('pere-saumure'), '#e3b31f'],
  ['gabiere', 'Ciré de gabière', 'Court, pour grimper. Des fioles en corde. Elle cliquette.', CAMBUSE, '#2a6f8f'],
]);

const FOULARDS = rows('accessoire', [
  ['noue', 'Foulard noué', 'Citron vert. Visible de l’espace.', BASE, '#bbe032'],
  ['bandana', 'Bandana de saloon', 'Elle imite les bandits. Mal. Avec entrain.', ko(300), '#d8362a'],
  ['long', 'Longue écharpe', 'Elle traîne dans tout. Surtout dans les sauces.', caid('colonel-caille'), '#f2a93b'],
  ['col', 'Tour de cou', 'Chaud, pratique, sans histoires. Pas son genre.', caid('dame-kinchaku'), '#2fa58c'],
  ['papillon', 'Nœud papillon', 'Pour les grandes découvertes. Elle en fait douze par jour.', caid('maman-kamameshi'), '#e2518a'],
]);

const PISTOLETS = rows('arme', [
  ['pompe', 'Les pompes', 'Deux pompes à sauce. Elle les appelle par des prénoms.', BASE],
  ['biberon', 'Les flacons souples', 'On presse, ça part. La science.', ko(1000)],
  ['siphon', 'Les siphons', 'De la chantilly de combat. Je n’ai rien à ajouter.', caid('mere-huitre')],
  ['poche', 'Les poches à douille', 'Pâtissière un jour, dangereuse toujours.', caid('dame-daifuku')],
  ['coco', 'Les noix à pression', 'Deux noix de coco vertes et un piston. C’est de saison.', caid('quartier-maitre-coco')],
  ['burette', 'Les fioles à serpentin', 'Ça bouillonne tout seul. C’est prévu, dit-elle.', IZAKAYA],
]);

const TEINTES = rows('teinte', ([
  ['violet', 'Violet chou rouge', '#7a37a8', BASE],
  ['citron', 'Citron vert', '#bbe032', BASE],
  ['rose', 'Rose acide', '#e2518a', BASE],
  ['base', 'Vert base', '#2fa58c', ko(200)],
  ['encre', 'Bleu encre', '#2f4f8f', ko(700)],
  ['safran', 'Safran', '#f2a93b', caid('capitaine-daurade')],
  ['piment', 'Rouge piment', '#d8362a', caid('maitre-poulpe')],
  ['reglisse', 'Réglisse', '#2e2836', caid('pere-binchotan')],
  ['creme', 'Crème', '#efe6d2', ferm(1)],
] as const).map(([k, n, c, u]): Row => [k, n, `${n}. Elle a un échantillon.`, u, c]));

const METAUX = rows('metal', [
  ['laiton', 'Laiton', 'Comme une vieille balance.', BASE, '#d9a441'],
  ['inox', 'Inox', 'Facile à nettoyer. Elle ne le fera pas.', BASE, '#c3ccd4'],
  ['cuivre', 'Cuivre', 'Conduit la chaleur, et les ennuis.', ko(2500), '#d9784a'],
  ['or', 'Or', 'Ne gicle pas mieux. Gicle plus cher.', ferm(3), '#f0cf55'],
]);

const panoplie = (key: string, name: string, desc: string, unlock: Condition, pieces: LookChoice): IrisCosmetic => ({
  id: `panoplie:iris-${key}`, hero: 'iris', category: 'panoplie', name, desc, unlock, pieces,
});

export const IRIS_PANOPLIES: IrisCosmetic[] = [
  panoplie('labo', 'Travaux pratiques', 'La tenue réglementaire. Elle a lu le règlement.', ko(2000),
    { tenue: 'iris-blouse', coiffe: 'iris-carree', coiffure: 'iris-chignons', accessoire: 'iris-col', accColor: 'teinte:iris-base', arme: 'iris-burette', metal: 'metal:iris-inox' }),
  panoplie('maree', 'Marée montante', 'Jaune de la tête aux pieds. Les mouettes hésitent.', caid('capitaine-daurade'),
    { tenue: 'iris-cire', tablierColor: 'teinte:iris-encre', coiffe: 'iris-visiere', coiffure: 'iris-tresse', accessoire: 'iris-bandana', accColor: 'teinte:iris-piment', arme: 'iris-biberon', metal: 'metal:iris-cuivre' }),
  panoplie('patisserie', 'Atelier sucré', 'Rose, crème et nœud papillon. Méfiez-vous.', caid('dame-daifuku'),
    { tenue: 'iris-veste', tenueColor: 'teinte:iris-rose', tablierColor: 'teinte:iris-creme', coiffure: 'iris-houppe', coiffe: 'iris-cou', accessoire: 'iris-papillon', accColor: 'teinte:iris-creme', arme: 'iris-poche', metal: 'metal:iris-inox' }),
  panoplie('alchimiste', 'La Grande Réaction', 'Elle a vidé le Bol Sans Fond. Elle a tout noté.', IZAKAYA,
    { tenue: 'iris-redingote', tablierColor: 'teinte:iris-safran', coiffe: 'iris-soudeur', coiffure: 'iris-tornade', accessoire: 'iris-long', accColor: 'teinte:iris-safran', arme: 'iris-siphon', metal: 'metal:iris-or', hairColor: '#e9e2f2' }),
  panoplie('gabiere', 'Iris, gabière', 'Rouler des manches et des sauces.', CAMBUSE,
    { tenue: 'iris-gabiere', coiffe: 'iris-pont', coiffeColor: 'teinte:iris-piment', tablierColor: 'teinte:iris-creme', accessoire: 'iris-noue', accColor: 'teinte:iris-creme', arme: 'iris-coco', metal: 'metal:iris-laiton' }),
];

const attitude = (category: 'victoire' | 'provocation' | 'repos', key: string, name: string, desc: string, action: IrisAction, unlock: Condition): IrisCosmetic => ({
  id: `${category}:iris-${key}`, hero: 'iris', category, name, desc, unlock, action,
});

export const IRIS_ATTITUDES: IrisCosmetic[] = [
  attitude('victoire', 'eclat', 'Éclat', 'Les deux becs en l’air. Ça retombe sur moi.', 'victoireEclat', BASE),
  attitude('victoire', 'note', 'C’est noté !', 'Elle gagne, puis elle rédige.', 'victoireNote', ko(500)),
  attitude('victoire', 'drapeau', 'Pavillon de louche', 'Un torchon monte le long de la louche. Elle salue. Sérieusement.', 'victoireDrapeau', CAMBUSE),
  attitude('provocation', 'maracas', 'Lire l’étiquette', 'Deux fioles en maracas, puis elle lit la notice. Après.', 'provocMaracas', caid('grand-dessale')),
  attitude('provocation', 'cobaye', 'Cobaye numéro un', 'Elle appelle ça un volontaire.', 'provocation', BASE),
  attitude('repos', 'gribouille', 'Gribouillis', 'Des formules. Et un dessin de moi, mécontent.', 'reposGribouille', BASE),
  attitude('repos', 'flacon', 'Agiter avant emploi', 'Elle secoue. Je recule.', 'reposFlacon', ko(100)),
  attitude('repos', 'perroquet', 'Leçon de vocabulaire', 'Elle apprend « pipette » à un perroquet. Il progresse plus vite que moi.', 'reposPerroquet', caid('madame-langouste')),
  attitude('repos', 'observe', 'Observation', 'Elle regarde les légumes. Ils détestent.', 'reposObserve', caid('maitre-poulpe')),
];

export const IRIS_DEFAULT_ATTITUDES = { victoire: 'victoire:iris-eclat', provocation: 'provocation:iris-cobaye', repos: 'repos:iris-gribouille' };

export const IRIS_COSMETICS: IrisCosmetic[] = [
  ...COIFFURES, ...LUNETTES, ...MANTEAUX, ...FOULARDS, ...PISTOLETS, ...TEINTES, ...METAUX, ...IRIS_PANOPLIES, ...IRIS_ATTITUDES,
];

export const IRIS_COSMETIC_BY_ID: Record<string, IrisCosmetic> = Object.fromEntries(IRIS_COSMETICS.map((c) => [c.id, c]));

export const irisCosmeticsOf = (category: Category): IrisCosmetic[] => IRIS_COSMETICS.filter((c) => c.category === category);

export const IRIS_HAIR_COLORS = [
  { name: 'Cuivre', color: '#c4521f' },
  { name: 'Châtain', color: '#6b4226' },
  { name: 'Noir prune', color: '#33203a' },
  { name: 'Blond', color: '#d9ab55' },
  { name: 'Rose betterave', color: '#b52f6e' },
  { name: 'Blanc azote', color: '#e9e2f2' },
];

/** Emplacement de butin qui montre chaque sorte de pièce. */
const LOOT_SLOT: Partial<Record<Category, IrisSlot>> = { arme: 'pistolets', coiffe: 'lunettes', tenue: 'manteau' };
const pieceKey = (c: IrisCosmetic) => c.id.slice(c.category.length + 1).replace('iris-', '');

/** Vrai si un objet déjà trouvé (même vendu) montre cette pièce ou cette couleur. */
function found(c: IrisCosmetic, progress: Progress): boolean {
  if (c.category === 'teinte') return progress.looks.has(`teinte-iris:${c.color}`);
  const slot = LOOT_SLOT[c.category];
  return !!slot && IRIS_MODELS[slot].some((m, i) => m.look === pieceKey(c) && progress.looks.has(`${slot}:${i}`));
}

/** Comment obtenir la pièce : sa condition, et le butin qui la donne aussi. */
export function irisCondition(c: IrisCosmetic): string {
  const slot = LOOT_SLOT[c.category];
  const loot = c.category === 'teinte' || (!!slot && IRIS_MODELS[slot].some((m) => m.look === pieceKey(c)));
  return `${conditionText(c.unlock)}${loot ? ' (ou en butin)' : ''}`;
}

/** Condition remplie, pièce trouvée en butin, ou pièce d'une panoplie gagnée. */
export function irisUnlocked(c: IrisCosmetic, progress: Progress): boolean {
  const met = (x: IrisCosmetic) => unlocked({ ...x, action: undefined }, progress);
  if (met(c) || found(c, progress)) return true;
  const key = c.id.slice(c.category.length + 1);
  return IRIS_PANOPLIES.some((p) => (p.pieces as Record<string, string>)[c.category] === key && met(p));
}

const couleur = (v: string | undefined): string | undefined => (v ? (IRIS_COSMETIC_BY_ID[v]?.color ?? colorOf(v)) : undefined);

const piece = (category: Category, k: string | undefined): IrisCosmetic | undefined => (k ? IRIS_COSMETIC_BY_ID[`${category}:${k}`] : undefined);
const nu = (k: string) => k.replace('iris-', '');

/** L'Iris d'origine, habillée de ce qu'elle porte (modèle, couleur, métal de rareté). */
export function irisLookFromGear(worn: readonly Item[] = []): IrisLook {
  const look: IrisLook = { ...IRIS_LOOK };
  for (const it of worn) {
    if (!isIrisSlot(it.slot)) continue;
    const key = IRIS_MODELS[it.slot][it.base]?.look;
    if (!key) continue;
    if (it.slot === 'pistolets') {
      look.pistolets = key;
      look.pistoletMetal = it.color;
    } else if (it.slot === 'lunettes') {
      look.lunettes = key;
      look.monture = it.color;
    } else {
      look.manteau = key;
      look.manteauColor = it.color;
      look.pistoletColor = it.color;
    }
  }
  return look;
}

/** Apparence finale : les choix du joueur par-dessus ce qu'elle porte. */
export function composeIrisLook(choice: LookChoice = {}, worn: readonly Item[] = []): IrisLook {
  const look = irisLookFromGear(worn);
  const glasses = worn.some((i) => i.slot === 'lunettes');
  if (piece('coiffure', choice.coiffure)) look.coiffure = nu(choice.coiffure!);
  if (piece('coiffe', choice.coiffe)) {
    const k = nu(choice.coiffe!);
    look.lunettesAuCou = k === 'cou';
    look.lunettes = k === 'cou' ? 'ronde' : k;
  }
  const m = piece('tenue', choice.tenue);
  if (m) {
    look.manteau = nu(choice.tenue!);
    look.manteauColor = m.color!;
    look.pistoletColor = m.color!;
  }
  const f = piece('accessoire', choice.accessoire);
  if (f) {
    look.foulard = nu(choice.accessoire!);
    look.foulardColor = f.color!;
  }
  if (piece('arme', choice.arme)) look.pistolets = nu(choice.arme!);
  look.manteauColor = couleur(choice.tenueColor) ?? look.manteauColor;
  look.pistoletColor = couleur(choice.tenueColor) ?? look.pistoletColor;
  look.doublure = couleur(choice.tablierColor) ?? look.doublure;
  look.foulardColor = couleur(choice.accColor) ?? look.foulardColor;
  look.monture = couleur(choice.coiffeColor) ?? look.monture;
  look.pistoletMetal = couleur(choice.metal) ?? look.pistoletMetal;
  if (!choice.coiffeColor && !glasses) look.monture = look.pistoletMetal;
  look.cheveux = couleur(choice.hairColor) ?? look.cheveux;
  return look;
}

export function applyIrisPanoplie(id: string, choice: LookChoice = {}): LookChoice {
  const p = IRIS_COSMETIC_BY_ID[id];
  if (!p?.pieces) return choice;
  return { hairColor: choice.hairColor, coiffure: choice.coiffure, ...p.pieces };
}

const CHOICE_FIELDS: [keyof LookChoice, Category | 'couleur'][] = [
  ['coiffure', 'coiffure'], ['coiffe', 'coiffe'], ['coiffeColor', 'couleur'], ['tenue', 'tenue'], ['tenueColor', 'couleur'],
  ['tablierColor', 'couleur'], ['accessoire', 'accessoire'], ['accColor', 'couleur'], ['arme', 'arme'], ['metal', 'couleur'], ['hairColor', 'couleur'],
];

/** Pour la sauvegarde : ne garde que des champs et des identifiants connus. */
export function sanitizeIrisChoice(raw: unknown): LookChoice {
  const out: LookChoice = {};
  if (typeof raw !== 'object' || raw === null) return out;
  for (const [field, kind] of CHOICE_FIELDS) {
    const v = (raw as Record<string, unknown>)[field];
    if (typeof v !== 'string') continue;
    if (kind === 'couleur' ? couleur(v) !== undefined : piece(kind, v) !== undefined) out[field] = v;
  }
  return out;
}
