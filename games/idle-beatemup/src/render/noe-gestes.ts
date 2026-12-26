// Registre des gestes de découpe. CE FICHIER NE CHANGE PAS quand on ajoute un geste :
// il ramasse tout seul les `noe-gestes-*.ts` du dossier.
//
// AJOUTER UN GESTE
//  1. Créer (ou reprendre le sien) un fichier `noe-gestes-<lot>.ts` qui exporte
//     `export const gestes: Record<string, NoeActionDef> = { monGeste: geste(…) };`
//     Le nom doit être unique (le registre refuse les doublons).
//  2. `geste({ dur, prend, finit, sortie }, (e) => { … })`, avec les briques de
//     noe-briques.ts. Les instants vont de 0 à 1 ; la pose de départ est celle affichée,
//     la garde revient toute seule à 1, et la lame de fin sort à `sortie`.
//  3. Familles (`prend` → `finit`) : eminceur, petit, pain, desosseur, filet. Le
//     dégainage de la famille de départ est ajouté par `Noe.play` si la main ne
//     raccorde pas : ne pas l'écrire dans le geste.
//  4. Règles : un pied ne change de place qu'en l'air (`e.pas`, `bond`) ; finir en
//     moins d'un pas de la garde (`replacer`) ; si la main gauche prend un autre
//     couteau, lui rendre l'office (`e.lame(t, 'L', 'office')`). Les lames contournent
//     le corps toutes seules, mais viser devant soi reste plus beau.
//  5. Effets et son : `geste({ …, fx: { timbre, gerbe, liens, blocs, aliment } })`
//     (types dans noe-poses.ts) ; rien à toucher dans decoupe-fx ni decoupe-sfx.
//     `outil` : le couteau exact tenu au départ (économe, huîtres…). `exact: true` :
//     la durée donnée est la durée finale. `langue` : un canal, il tire la langue.
//  6. Vérifier au banc : images, impacts, pieds qui glissent, lames dans le corps.

import { type NoeActionDef, FAMILLE_DE, LAME_DE } from './noe-briques';

export { FAMILLE_DE, LAME_DE };

/** Nom d'un geste (les dix premiers sont ceux de HEROS3.md). */
export type NoeGeste =
  | 'sifflets' | 'chiffonnade' | 'mirepoix' | 'paysanne' | 'batonnets' | 'jardiniere' | 'tourner' | 'canneler' | 'habiller' | 'peler'
  | (string & {});

const fichiers = import.meta.glob<{ gestes: Record<string, NoeActionDef> }>('./noe-gestes-*.ts', { eager: true });

export const GESTES: Record<string, NoeActionDef> = {};
for (const [fichier, module] of Object.entries(fichiers)) {
  for (const [nom, def] of Object.entries(module.gestes)) {
    if (nom in GESTES) throw new Error(`Geste de Noé en double : « ${nom} » (${fichier})`);
    GESTES[nom] = def;
  }
}
