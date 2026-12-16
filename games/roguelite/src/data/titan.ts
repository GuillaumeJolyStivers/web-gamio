// Programme Titan : lore du Juggernaut, découvert en jeu (codex « Programme Titan »).
// Clés enregistrées dans meta.logs sous la forme `titan:<id>`.

export interface TitanEntry {
  id: 'fiche' | 'journal' | 'epave';
  title: string;
  text: string;
  /** Indice affiché tant que l'entrée est verrouillée. */
  hint: string;
}

export const TITAN_LORE: TitanEntry[] = [
  {
    id: 'fiche',
    title: 'Programme Titan — fiche technique',
    hint: 'Déployer un Juggernaut.',
    text: 'Armure de démolition de la branche minière, modèle Titan. Coque épaisse formant cage, commandes hydrauliques, aucun réseau embarqué : '
      + 'la Dérive ne peut ni la pirater ni lire son pilote, seulement l\'immobiliser. Armement : gantelet-pilon, faute de calculateur de tir. '
      + 'Rotor de siège : seul calculateur à bord ; son port se referme de lui-même après 3 s. '
      + 'Recycleur sanguin : biomasse des cibles stérilisée par choc thermique et réinjectée au pilote (stérilisation garantie à 99,7 %). '
      + 'Le pilote est réimprimé dans la coque et n\'en sort pas. Hors cuve, une Réplique se désagrège d\'elle-même : rien n\'est recyclé. « Il n\'en a d\'ailleurs pas l\'usage. »',
  },
  {
    id: 'journal',
    title: 'Journal de l\'équipe de démolition — forage 7',
    hint: 'Lire les terminaux de la Colonie Aube-Grise.',
    text: 'J-3 : la Corporation nous confie six Titan pour élargir le forage 7. Lourds, sourds, magnifiques.\n'
      + 'J-1 : à 2 300 m, la paroi est tiède. Elle ne se fissure pas sous le pilon : elle s\'écarte.\n'
      + 'J0 : le forage a percé. Moretti remonte quelque chose à mains nues ; on lui crie de mettre ses gants.\n'
      + 'J+2 : les combinaisons de l\'équipe de surface grésillent sur toutes les fréquences. Pas les Titan. Là-dedans, on n\'entend rien.\n'
      + 'J+3 : ordre de Sato de redescendre « vérifier la cavité ». On scelle les coques. Si on ne remonte pas, les coques diront pourquoi.\n'
      + 'J+4 : plus rien ne bouge dans les coques. Le tissu les tient aux articulations.',
  },
  {
    id: 'epave',
    title: 'Épave Titan — forage 7',
    hint: 'Trouver une armure Titan abandonnée dans la Ruche Sous-Crustale.',
    text: 'Une armure Titan affaissée contre la paroi, couverte de tissu vivant séché. La coque est intacte, scellée de l\'intérieur ; '
      + 'aucune trace d\'effraction. Le diagnostic de bord s\'allume encore : « Pilote : absent. Scellement : nominal. Dernière ouverture : jamais. » '
      + 'Le siège est vide : le pilote, immobilisé par le tissu, s\'est désagrégé comme toute Réplique imprimée. Le harnais de pilotage est toujours attaché… à rien.',
  },
];

export const titanKey = (id: TitanEntry['id']) => `titan:${id}`;
