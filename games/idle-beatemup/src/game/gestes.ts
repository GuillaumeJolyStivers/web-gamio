// LES 35 GESTES DE NOÉ (coups/COUPS.md §2 et §3) : données seulement. Les durées et les
// instants d'impact viennent de l'animation (`NOE_ACTIONS`, render/noe.ts) ; le cerveau
// (game/noe.ts) lit les effets ici.
//
// `dmg` : multiple de l'attaque de Noé, par coup, sur la cible principale. Les cibles en plus
// reçoivent chaque coup à 60 % (au plus 2,4 fois le total d'une cible), sauf `spread`.

import type { Role } from '../content/types';
import type { IngType } from './ingredients';
import type { Famille, Geste } from './noe-contrat';

export interface GesteFx {
  /** Crans offerts à chaque cible, au premier coup. */
  pare?: number;
  /** +1 cran tous les n coups. */
  pareEvery?: number;
  /** Chaque critique pose +1 cran. */
  careCrit?: boolean;
  /** Crans de carapace ôtés. */
  shell?: number;
  /** Arrachée : au dernier coup, toute la carapace si Paré ≥ `need`, sinon `else` crans. */
  rip?: { need: number; else: number };
  bonus?: { roles: Role[]; mul: number };
  critLast?: boolean;
  critPlus?: number;
  /** Part de la garde qui reste, pour toute l'équipe, pendant `s` secondes. */
  guardCut?: { keep: number; s: number };
  ignoreGuard?: boolean;
  ignoreShield?: boolean;
  /** La cible frappe moins fort (part retirée). */
  weaken?: { k: number; s: number };
  untouchable?: boolean;
  /** Finisseur : +`per` par cran présent, puis `then` crans. */
  finisher?: { per: number; then: number };
  /** `n` cibles touchées : 1 appui rendu. */
  appuiTargets?: number;
  /** Cible à `n` crans : 1 appui rendu. */
  appuiCrans?: number;
  /** Les `n` gestes suivants posent +1 cran. */
  nextPare?: number;
  stun?: number;
  cutLinks?: boolean;
  /** Atteint aussi un tireur du second rang. */
  reach2?: boolean;
  /** Les crans de la cible ne repoussent plus (s). */
  noRegrow?: number;
  /** Cible marquée (s) : ripostes et Gaspard +10 %. */
  mark?: number;
  /** Le prochain coup de la cible rate (dans les s secondes). */
  blind?: number;
  /** Un K.O. éclabousse les voisins (multiple de l'attaque). */
  splash?: number;
  /** Bonus sur les cibles à moins de `n` crans. */
  below?: { n: number; mul: number };
  noHeal?: number;
  /** +`n` crans si la cible est un soignant ou un cupide. */
  pareGreedy?: number;
  /** La cible prend les critiques plus fort (s). */
  critVuln?: { mul: number; s: number };
  /** Coups répartis d'une cible à l'autre. */
  spread?: boolean;
  /** La recharge d'appui avance (s). */
  hasteAppui?: number;
  /** Brûlures et réactions d'Iris plus fortes sur la cible (s). */
  irisBonus?: { mul: number; s: number };
  /** À la mort de la cible, ses crans passent au voisin. */
  inherit?: boolean;
  snuff?: boolean;
}

export interface GesteDef extends Geste {
  fx: GesteFx;
  /** Où sa fiche tombe (aucun : donné à l'arrivée). */
  sheet?: { caid: string; version: number };
  /** Ce qu'il faut cuisiner (aucun : offert tout prêt). */
  needs?: Partial<Record<IngType, number>>;
}

const F: Record<string, Famille> = { E: 'eminceur', P: 'petit', S: 'pain', D: 'desosseur', F: 'filet' };

const g = (id: string, name: string, cut: string, hits: number, dmg: number, targets: number, fx: GesteFx): GesteDef =>
  ({ id, name, prend: F[cut[0]], finit: F[cut[1]], hits, dmg, targets, fx });

export const GESTES_NOE: GesteDef[] = [
  // Les dix de HEROS3.
  g('sifflets', 'Tailler en sifflets', 'EF', 6, 0.17, 2, { pare: 2 }),
  g('chiffonnade', 'Chiffonnade', 'EP', 10, 0.09, 1, { pareEvery: 2 }),
  g('mirepoix', 'Mirepoix', 'SE', 5, 0.24, 3, { shell: 1 }),
  g('paysanne', 'Paysanne', 'SE', 8, 0.12, 4, { pare: 1 }),
  g('batonnets', 'Bâtonnets', 'DS', 9, 0.14, 1, { bonus: { roles: ['tireur', 'caid'], mul: 1.3 } }),
  g('jardiniere', 'Jardinière', 'FP', 12, 0.09, 5, { appuiTargets: 3 }),
  g('tourner', 'Tourner', 'PD', 7, 0.16, 1, { critLast: true }),
  g('canneler', 'Canneler', 'PF', 8, 0.12, 2, { guardCut: { keep: 0.5, s: 3 } }),
  g('habiller', 'Habiller', 'FD', 5, 0.2, 1, { untouchable: true, weaken: { k: 0.2, s: 4 } }),
  g('peler', 'Peler à vif', 'DS', 11, 0.11, 1, { finisher: { per: 0.04, then: 3 } }),
  // Se prend avec l'éminceur.
  g('fusil', 'Coup de fusil', 'EE', 6, 0.11, 1, { nextPare: 3 }),
  g('julienne', 'Julienne', 'EP', 14, 0.07, 1, { careCrit: true }),
  g('concasser', 'Concasser', 'ES', 7, 0.13, 3, { stun: 0.4 }),
  g('debrider', 'Débrider', 'ED', 6, 0.15, 2, { cutLinks: true, snuff: true }),
  g('rouelles', 'Rouelles', 'EF', 9, 0.11, 3, { reach2: true }),
  // Le petit couteau.
  g('monder', 'Monder', 'PE', 8, 0.12, 2, { noRegrow: 5 }),
  g('dentsDeLoup', 'Dents de loup', 'PP', 10, 0.1, 2, { appuiCrans: 5 }),
  g('copeaux', 'Copeaux', 'PS', 12, 0.08, 3, { pare: 1 }),
  g('historier', 'Historier', 'PD', 9, 0.11, 1, { mark: 4 }),
  g('zester', 'Zester', 'PF', 11, 0.09, 2, { blind: 1.5 }),
  // Le couteau à pain.
  g('ecrouter', 'Écroûter', 'SP', 6, 0.19, 2, { shell: 1, ignoreGuard: true }),
  g('croutons', 'Croûtons', 'SS', 12, 0.09, 3, { splash: 0.15 }),
  g('croute', 'Casser la croûte de sel', 'SD', 4, 0.26, 2, { bonus: { roles: ['soutien'], mul: 1.5 }, ignoreShield: true }),
  g('araser', 'Araser', 'SD', 7, 0.14, 5, { below: { n: 3, mul: 1.25 } }),
  g('ouvrir', 'Ouvrir en deux', 'SF', 6, 0.17, 1, { pare: 4 }),
  // Le désosseur.
  g('denerver', 'Dénerver', 'DE', 8, 0.13, 1, { weaken: { k: 0.3, s: 4 }, bonus: { roles: ['costaud'], mul: 1.25 } }),
  g('manchonner', 'Manchonner', 'DE', 7, 0.15, 2, { bonus: { roles: ['tireur', 'soutien'], mul: 1.25 } }),
  g('noix', 'Détacher la noix', 'DP', 5, 0.21, 1, { shell: 2, ignoreShield: true }),
  g('crapaudine', 'Crapaudine', 'DD', 10, 0.11, 2, { inherit: true }),
  g('degraisser', 'Dégraisser', 'DF', 9, 0.11, 1, { noHeal: 4, pareGreedy: 2 }),
  // Le filet de sole.
  g('escaloper', 'Escaloper', 'FE', 7, 0.14, 3, { critPlus: 0.15 }),
  g('depouiller', 'Dépouiller', 'FP', 4, 0.23, 1, { rip: { need: 6, else: 2 } }),
  g('portefeuille', 'Portefeuille', 'FS', 8, 0.13, 2, { critVuln: { mul: 1.25, s: 4 } }),
  g('goujonnettes', 'Goujonnettes', 'FS', 13, 0.08, 4, { spread: true, hasteAppui: 1 }),
  g('quadriller', 'Quadriller', 'FF', 12, 0.085, 1, { pare: 2, irisBonus: { mul: 1.15, s: 4 } }),
];

export const GESTE_NOE: Record<string, GesteDef> = Object.fromEntries(GESTES_NOE.map((x) => [x.id, x]));
export const GESTE_IDS = GESTES_NOE.map((x) => x.id);

/** Les quatre de l'arrivée : trois raccords sur quatre, la casse se voit. */
export const GESTES_DEPART = ['sifflets', 'jardiniere', 'canneler', 'paysanne'];

// --- Acquisition (COUPS §3) -------------------------------------------------------

/** Ordre des restaurants puis des stages : la V1 d'abord quand un caïd en doit deux. */
type Row = [geste: string, caid: string, version: number, a: IngType, n: number, b?: IngType, m?: number, spice?: number];

const v1 = (geste: string, caid: string, type: IngType, n: number, spice: number): Row => [geste, caid, 1, type, n, undefined, 0, spice];
const v2 = (geste: string, caid: string, a: IngType, b: IngType): Row => [geste, caid, 2, a, 45, b, 12, 3];
const v3 = (geste: string, caid: string, a: IngType, b: IngType): Row => [geste, caid, 3, a, 65, b, 20, 5];

const FICHES: Row[] = [
  v1('chiffonnade', 'commandant-plantain', 'glucide', 26, 1),
  v1('tourner', 'sire-giraumon', 'legume', 28, 1),
  v1('manchonner', 'quartier-maitre-coco', 'fruit', 26, 1),
  v1('batonnets', 'bondamanjak', 'fruit', 30, 2),
  v1('habiller', 'boucan-fume', 'proteine', 32, 2),
  v1('mirepoix', 'gros-bokit', 'glucide', 34, 2),
  v1('monder', 'veuve-tourment', 'glucide', 34, 2),
  v1('peler', 'commodore', 'proteine', 36, 3),
  v2('copeaux', 'big-ruta', 'legume', 'proteine'),
  v2('julienne', 'tonton-oignon', 'legume', 'fruit'),
  v2('denerver', 'baron-entrecote', 'proteine', 'lipide'),
  v2('crapaudine', 'madame-magret', 'proteine', 'legume'),
  v2('escaloper', 'capitaine-daurade', 'proteine', 'legume'),
  v2('noix', 'mere-huitre', 'proteine', 'lipide'),
  v2('rouelles', 'pere-binchotan', 'proteine', 'glucide'),
  v2('dentsDeLoup', 'maman-kamameshi', 'glucide', 'legume'),
  v2('depouiller', 'vivaneau', 'proteine', 'legume'),
  v2('debrider', 'madame-langouste', 'proteine', 'fruit'),
  v2('concasser', 'barbe-manioc', 'glucide', 'legume'),
  v2('croutons', 'gros-bokit', 'glucide', 'lipide'),
  v3('degraisser', 'vieux-sec', 'lipide', 'proteine'),
  v3('ouvrir', 'opera', 'glucide', 'lipide'),
  v3('araser', 'mamie-clafoutis', 'glucide', 'fruit'),
  v3('historier', 'saint-honore', 'glucide', 'lipide'),
  v3('fusil', 'duc-croustillant', 'lipide', 'proteine'),
  v3('quadriller', 'maitre-poulpe', 'proteine', 'legume'),
  v3('croute', 'pere-saumure', 'legume', 'fruit'),
  v3('goujonnettes', 'grand-dessale', 'proteine', 'legume'),
  v3('zester', 'commandant-plantain', 'glucide', 'fruit'),
  v3('ecrouter', 'commodore', 'proteine', 'glucide'),
];

for (const [id, caid, version, a, n, b, m, spice] of FICHES) {
  const d = GESTE_NOE[id];
  d.sheet = { caid, version };
  d.needs = { [a]: n, ...(b ? { [b]: m } : {}), ...(spice ? { epice: spice } : {}) };
}
// Barbe-Manioc offre le sien tout prêt : il referme la première boucle.
GESTE_NOE.portefeuille.sheet = { caid: 'barbe-manioc', version: 1 };
