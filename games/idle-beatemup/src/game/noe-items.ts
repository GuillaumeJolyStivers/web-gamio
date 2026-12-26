// Équipement de Noé : modèles, noms (dont ceux de la Cambuse), qualificatifs, répliques et
// statistiques fixes de ses trois emplacements. Données pures, sur le modèle d'iris-items.ts.

export type NoeSlot = 'paire' | 'harnais' | 'chaussures';
export const NOE_SLOTS: NoeSlot[] = ['paire', 'harnais', 'chaussures'];
export const isNoeSlot = (s: string): s is NoeSlot => (NOE_SLOTS as string[]).includes(s);

export const NOE_MODELS: Record<NoeSlot, string[]> = {
  paire: ['Éminceur et office', 'Lames jumelles de l’écailler', 'Santokus croisés', 'Désosseurs de poche', 'Couteaux de légumier'],
  harnais: ['Harnais à six poches', 'Harnais à douze poches', 'Bretelles de découpe', 'Bretelles en cordage', 'Ceinture à étuis'],
  chaussures: ['Sabots antidérapants', 'Semelles de plongeur', 'Baskets de brigade', 'Mocassins de quart'],
};
/** Modèle aux bretelles en cordage (il se voit sur lui). */
export const NOE_CORDAGE = 3;

/** Ramassés à la Cambuse : mêmes modèles, noms d'ici. */
export const NOE_CAMBUSE_NAMES: Record<NoeSlot, string[]> = {
  paire: ['Surin et cure-lambi', 'Lames jumelles de flibuste', 'Sabres à boudin croisés', 'Coupe-filets de la Criée', 'Machettes de poche'],
  harnais: ['Harnais de gabier', 'Cartouchière à couteaux', 'Bretelles de calfat', 'Gréement de découpe', 'Baudrier d’abordage'],
  chaussures: ['Sabots de pont', 'Palmes raccourcies', 'Sandales de vigie', 'Bottes de cale'],
};

/** Qualificatifs par rareté (invariables). */
export const NOE_QUAL = ['à mi-temps', 'de commis', 'de demi-chef', 'de chef de partie', 'à plein salaire'];

/** Couleurs du cuir (harnais) et des semelles ; la paire prend le métal de sa rareté. */
export const NOE_ITEM_COLORS: { hex: string; name: string }[] = [
  { hex: '#c97a2b', name: 'fauve' },
  { hex: '#4f8a4a', name: 'vert poireau' },
  { hex: '#8a5a36', name: 'brun rouleau' },
  { hex: '#f2b41e', name: 'safran' },
  { hex: '#2f5fc4', name: 'cobalt' },
  { hex: '#d9402c', name: 'rouge éminceur' },
  { hex: '#2e2a30', name: 'noir de plonge' },
];
export const NOE_METAL = ['#9aa0a6', '#cdd6df', '#b8d2ee', '#8f9aa8', '#f2eee8'];

export const NOE_DESCS: Record<NoeSlot, string[][]> = {
  paire: [
    ['Deux lames. Une coupe.', 'Demi-tranchant. Comme le titre.'],
    ['Ça coupe. Ça marche.', 'Affûtées hier. Presque.'],
    ['La paire. Enfin.', 'Gauche, droite, au suivant.'],
    ['Quatre millimètres. Sans règle.', 'On n’entend rien. C’est fini.'],
    ['Payées plein tarif. Une première.', 'Je compte mes doigts. Dix.'],
  ],
  harnais: [
    ['Trois poches percées. Sur six.', 'La sangle tient. Parfois.'],
    ['Correct. Ça cliquette un peu.', 'Une poche par couteau. Presque.'],
    ['Rien ne tombe. Noté.', 'Il reste une poche. Pour la paie.'],
    ['Sur mesure. Facture envoyée.', 'Je dégaine avant d’y penser.'],
    ['Douze poches. Trois vides. Heures sup.', 'Cuir de chef. Entier.'],
  ],
  chaussures: [
    ['Elles glissent. Le nom ment.', 'La gauche seulement est antidérapante.'],
    ['Ça tient au sol gras. Ça va.', 'Une pointure de trop. Deux chaussettes.'],
    ['Bonnes. Je les garde.', 'Semelle neuve. Je teste derrière.'],
    ['Je suis passé avant de partir.', 'Aucun bruit. Gaspard sursaute.'],
    ['Elles valent mon mois.', 'Debout seize heures. Sans un mot.'],
  ],
};

/** Statistiques fixes d'un objet rare, en parts de la référence du niveau (échelle de Gaspard,
 * ramenée à la sienne par game/noe-gear.ts). Jamais d'armure : il n'en porte pas. */
export const NOE_PROFILES: Record<NoeSlot, { atk?: number; hp?: number; rate?: number; crit?: number; regen?: number; line: string }[]> = {
  paire: [
    { atk: 0.04, crit: 0.004, line: 'La base. Bien tenue.' },
    { atk: 0.035, rate: 0.018, line: 'Vives. Petits coups, vite.' },
    { atk: 0.05, rate: -0.03, crit: 0.005, line: 'Plus longues. Plus lentes.' },
    { atk: 0.035, crit: 0.014, line: 'Pointes fines. Point faible.' },
    { atk: 0.0425, rate: 0.006, line: 'Du légumier. Rien ne dépasse.' },
  ],
  harnais: [
    { hp: 0.09, rate: 0.008, line: 'Léger. Je saute mieux.' },
    { hp: 0.14, line: 'Du cuir partout. Ça amortit.' },
    { hp: 0.09, crit: 0.006, line: 'Épaules libres. Je vise.' },
    { hp: 0.1, regen: 0.25, line: 'La corde respire. Moi aussi.' },
    { hp: 0.11, rate: 0.004, line: 'Tout à la taille. Pratique.' },
  ],
  chaussures: [
    { hp: 0.05, line: 'Solides. Sans histoires.' },
    { hp: 0.04, regen: 0.2, line: 'Confortables. Je récupère.' },
    { hp: 0.035, rate: 0.01, line: 'Je cours. Je suis payé pareil.' },
    { hp: 0.035, crit: 0.006, line: 'Bien campé. Bien placé.' },
  ],
};
