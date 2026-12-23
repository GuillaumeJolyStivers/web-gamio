// « L'école du sabre » : les dix coups de découpe de la région 2 (ENNEMIS.md,
// « Nouveaux coups »). Données seules : rien ici n'est encore branché sur la partie.
//
// Comment brancher
// ----------------
// 1. moves.ts : ajouter `SabreMove` à `AttackMove` et `'sabre'` à `MoveTag` et `TAGS`,
//    verser `SABRE_DEFS` dans `DEFS`, ajouter `SABRE_SYNERGIES` APRÈS les huit
//    synergies (la première qui convient l'emporte) et `SABRE_RECIPES` à `RECIPES`.
//    Les champs neufs (`SabreProps`) sont à reporter dans `MoveDef`.
//    moveAnim.ts : `cutOf` lit aussi `SABRE_CUTS`.
// 2. combat.ts, `strike(move, i)` :
//    - `finalDmg` : dégâts du dernier impact (grandPlateau) au lieu de `dmg` ;
//    - `shellNotches` : crans de carapace retirés ; `cutsLinks` : liens enlevés
//      (ruban : tous ; les autres coups `rapide` gardent « un lien ») ;
//    - `cleansInk` : efface l'encre ; `surfsTide` : ni dégâts ni recul pendant la
//      marée, comme `charge` (le coup porte d'ailleurs les deux étiquettes) ;
//    - `condCrit` : critique garanti si le coup précédent n'a pas cette étiquette ;
//    - `vsBig` : dégâts en plus sur les costauds et les caïds ;
//    - `nick` : chaque impact ajoute `perHit` aux dégâts reçus par la cible, au
//      plus `max`, pendant `duration` s ;
//    - `smallTide` : après le dernier impact, marée qui ne touche que les ennemis ;
//    - aucun `kb` : ces coups ne repoussent personne.
// 3. Animation : `hero.play(move.id, …)` la trouve déjà. `dash` ne doit pas être
//    appliqué d'un bloc : le répartir sur la fenêtre `SABRE_DASH[id]`.
// 4. Effets (src/render/sabre-fx.ts) :
//      const sabre = new SabreFx(scene, hero.root);   // une fois
//      sabre.setLowDetail(quality.low);
//      sabre.start(move.id, Hero.duration(move.id) / hero.rate);   // avec hero.play
//      sabre.impact(i, cibles);                       // dans strike, AVANT kill()
//      sabre.update(dt);                              // chaque image, après hero.update
//      sabre.clear();                                 // changement de stage, KO
//    Pour une cible vaincue par un coup `sabre`, `impact` renvoie celles qu'il a
//    séparées en tranches : pour elles, `kill` ne doit pas appeler `pieces.burst`
//    (garder `pieces.splash`).
// 5. Sons : jouer `SABRE_SFX[id]` (repères en temps normalisé) à la place du
//    `sfx.slash(move.id)` du premier impact.

import type { IngType } from './ingredients';
import type { BaseMove, MoveDef, MoveTag } from './moves';

export type SabreMove =
  | 'leveeFilets' | 'couteauHuitre' | 'attendri' | 'ruban' | 'lamesTransparentes'
  | 'trancheTiree' | 'misACuit' | 'courant' | 'couteauAuRepos' | 'grandPlateau';

export type SabreTag = MoveTag | 'sabre';

/** Propriétés propres à l'école du sabre. */
export interface SabreProps {
  /** Crans de carapace retirés. */
  shellNotches?: number;
  /** Tranche tous les liens de nouilles. */
  cutsLinks?: boolean;
  /** Nettoie l'encre. */
  cleansInk?: boolean;
  /** Passe la marée sans dégâts. */
  surfsTide?: boolean;
  /** Critique garanti si le coup précédent ne porte pas cette étiquette. */
  condCrit?: { prevNot: SabreTag };
  /** Dégâts en plus contre les costauds et les caïds (0,5 = +50 %). */
  vsBig?: number;
  /** Entailles : la cible prend `perHit` de plus par impact, au plus `max`. */
  nick?: { perHit: number; max: number; duration: number };
  /** Multiplicateur du dernier impact, quand il diffère des autres. */
  finalDmg?: number;
  /** Petite marée qui ne touche que les ennemis, après le dernier impact. */
  smallTide?: boolean;
}

export type SabreDef = Omit<MoveDef, 'id' | 'hits' | 'dash' | 'tags' | 'base'> &
  SabreProps & { base: BaseMove; tags: SabreTag[]; hits?: number; dash?: number };

export const SABRE_DEFS: Record<SabreMove, SabreDef> = {
  leveeFilets: {
    name: 'Levée de filets', base: 'brunoise', dmg: 0.75, hits: 3, reach: 2.4, width: 1.0, targets: 2, vsBig: 0.5,
    tags: ['sabre', 'lourd'],
    desc: 'Un filet, deux filets, l’arête. On ne jette rien.',
  },
  couteauHuitre: {
    name: 'Pointe à la charnière', base: 'epaule', dmg: 1.2, reach: 2.2, width: 0.6, targets: 1, dash: 0.8, shellNotches: 3,
    tags: ['sabre', 'charge'],
    desc: 'La pointe dans la charnière. Et on tourne. Sans les doigts.',
  },
  attendri: {
    name: 'Mille entailles', base: 'brunoise', dmg: 0.22, hits: 6, reach: 2.4, width: 1.0, targets: 3, cleansInk: true,
    nick: { perHit: 0.03, max: 0.18, duration: 4 }, tags: ['sabre', 'rapide'],
    desc: 'On attendrit d’abord. C’est la seule tendresse de la maison.',
  },
  ruban: {
    name: 'Pelage au ruban', base: 'service', dmg: 0.45, hits: 3, reach: 2.6, width: 1.8, targets: 5, cutsLinks: true,
    tags: ['sabre', 'balayage'],
    desc: 'Un seul ruban, sans le casser. Toute la file d’un coup.',
  },
  lamesTransparentes: {
    name: 'Tranches transparentes', base: 'brunoise', dmg: 0.3, hits: 5, reach: 2.2, width: 0.9, targets: 1, crit: 0.15,
    tags: ['sabre', 'rapide'],
    desc: 'On doit voir l’assiette à travers. Ou le mur d’en face.',
  },
  trancheTiree: {
    name: 'Tranche tirée', base: 'taille', dmg: 2.3, reach: 3.0, width: 0.9, targets: 3,
    tags: ['sabre', 'lourd'],
    desc: 'On ne pousse pas. On ne scie pas. On tire. Une fois.',
  },
  misACuit: {
    name: 'Aller-retour mi-cuit', base: 'taille', dmg: 1.1, reach: 2.5, width: 1.1, targets: 3, burn: 0.3, burnS: 3,
    tags: ['sabre', 'feu'],
    desc: 'Trois secondes de chaque côté. Le cœur reste cru. Le mien aussi.',
  },
  courant: {
    name: 'Contre-courant', base: 'epaule', dmg: 1.3, reach: 3.0, width: 1.2, targets: 99, dash: 2.5, surfsTide: true,
    tags: ['sabre', 'charge'],
    desc: 'Le poisson remonte le courant. Moi, je remonte la file.',
  },
  couteauAuRepos: {
    name: 'Lame au repos', base: 'eclair', dmg: 2.8, reach: 2.6, width: 0.8, targets: 1, condCrit: { prevNot: 'sabre' },
    tags: ['sabre'],
    desc: 'Le bon geste, c’est celui qu’on ne voit pas. L’addition, on la voit.',
  },
  grandPlateau: {
    name: 'Le grand plateau', base: 'service', dmg: 0.8, finalDmg: 2.0, hits: 6, reach: 4.5, width: 3, targets: 99,
    ultimate: true, smallTide: true, tags: ['sabre', 'lourd', 'balayage'],
    desc: 'Assortiment du chef. Pour douze personnes. Servi.',
  },
};

export const SABRE_MOVES = Object.keys(SABRE_DEFS) as SabreMove[];

export interface SabreSynergy {
  name: string;
  from: SabreTag;
  to: SabreTag;
  mult: number;
  crit?: boolean;
}

export const SABRE_SYNERGIES: SabreSynergy[] = [
  { name: 'Fil continu', from: 'sabre', to: 'sabre', mult: 1.35 },
  { name: 'Lame tirée', from: 'charge', to: 'sabre', mult: 1.45, crit: true },
  { name: 'Mi-cuit', from: 'sabre', to: 'feu', mult: 1.5 },
];

/**
 * Recettes, dans l'ordre d'apprentissage : la première coûte à peu près autant que la
 * fin de la région 1 (hachage : 2 600, « Service ! » : 5 300), puis cela monte.
 */
export const SABRE_RECIPES: { move: SabreMove; needs: Partial<Record<IngType, number>> }[] = [
  { move: 'couteauHuitre', needs: { proteine: 1600, legume: 900, epice: 40 } },
  { move: 'leveeFilets', needs: { proteine: 2200, lipide: 800, epice: 50 } },
  { move: 'attendri', needs: { proteine: 2400, legume: 1200, fruit: 400, epice: 60 } },
  { move: 'ruban', needs: { legume: 2600, glucide: 1800, epice: 70 } },
  { move: 'lamesTransparentes', needs: { legume: 3200, fruit: 1500, epice: 90 } },
  { move: 'trancheTiree', needs: { proteine: 3000, glucide: 2400, fruit: 800, epice: 110 } },
  { move: 'misACuit', needs: { proteine: 3200, lipide: 2000, glucide: 1400, epice: 140 } },
  { move: 'courant', needs: { proteine: 3600, legume: 2400, lipide: 1600, epice: 160 } },
  { move: 'couteauAuRepos', needs: { proteine: 4200, glucide: 3200, fruit: 1800, epice: 220 } },
  { move: 'grandPlateau', needs: { proteine: 6000, glucide: 4500, legume: 3500, lipide: 2500, epice: 400 } },
];

/**
 * Bruitages, avec les sons déjà écrits dans core/audio.ts. `t` : instant normalisé
 * de l'animation (les diviser par la vitesse de Gaspard comme elle) ; `son` : nom
 * de la méthode d'`Audio`, `arg` : son argument.
 */
export type SabreCue =
  | { t: number; son: 'slash'; arg: string }
  | { t: number; son: 'ui'; arg: number }
  | { t: number; son: 'guard' | 'burn' | 'splash' | 'shockwave' | 'combo' };

const traits = (arg: string, ts: number[]): SabreCue[] => ts.map((t) => ({ t, son: 'slash', arg }));

// `slash` ignore deux sons identiques à moins de 30 ms ; tous les repères ci-dessous
// sont plus espacés. « revers », « ciseler »… contiennent plusieurs temps : on ne les
// répète pas impact par impact.
export const SABRE_SFX: Record<SabreMove, SabreCue[]> = {
  // Trois « chlac » de plus en plus graves.
  leveeFilets: [{ t: 0.25, son: 'slash', arg: 'eclairHaut' }, { t: 0.5, son: 'slash', arg: 'eclair' }, { t: 0.78, son: 'slash', arg: 'eclairBas' }],
  // La pointe, puis le « clac » de la charnière.
  couteauHuitre: [{ t: 0.4, son: 'slash', arg: 'embrocher' }, { t: 0.6, son: 'ui', arg: 0.55 }, { t: 0.7, son: 'guard' }],
  attendri: traits('eclair', [0.31, 0.39, 0.47, 0.55, 0.63, 0.71]),
  ruban: [{ t: 0.24, son: 'slash', arg: 'tournedos' }, { t: 0.62, son: 'slash', arg: 'montante' }],
  lamesTransparentes: traits('eclair', [0.21, 0.35, 0.49, 0.63, 0.77]),
  // Un long chuintement, puis le silence.
  trancheTiree: [{ t: 0.44, son: 'slash', arg: 'eclairBas' }, { t: 0.52, son: 'slash', arg: 'eclairHaut' }],
  misACuit: [{ t: 0.14, son: 'burn' }, { t: 0.59, son: 'slash', arg: 'chalumeau' }, { t: 0.73, son: 'slash', arg: 'revers' }],
  courant: [{ t: 0.24, son: 'splash' }, { t: 0.59, son: 'slash', arg: 'eclairHaut' }],
  // Rien, puis un éclair, puis le « clic » de la lame rangée.
  couteauAuRepos: [{ t: 0.46, son: 'slash', arg: 'eclairHaut' }, { t: 0.82, son: 'ui', arg: 1.6 }],
  grandPlateau: [
    ...traits('eclair', [0.15, 0.23]),
    { t: 0.3, son: 'slash', arg: 'tournedos' },
    ...traits('eclairHaut', [0.43, 0.52]),
    { t: 0.63, son: 'slash', arg: 'genou' },
    { t: 0.82, son: 'slash', arg: 'fendante' },
    { t: 0.84, son: 'shockwave' },
    { t: 0.92, son: 'combo' },
  ],
};
