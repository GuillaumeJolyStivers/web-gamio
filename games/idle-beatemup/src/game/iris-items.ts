// Équipement d'Iris : modèles, qualificatifs, répliques et statistiques fixes de ses trois
// emplacements. Données pures (lues par game/gear.ts, qui fabrique et mesure les objets).

export type IrisSlot = 'pistolets' | 'lunettes' | 'manteau';
export const IRIS_SLOTS: IrisSlot[] = ['pistolets', 'lunettes', 'manteau'];
export const isIrisSlot = (s: string): s is IrisSlot => (IRIS_SLOTS as string[]).includes(s);

/** Modèles : nom, et la pièce d'apparence (content/cosmetics-iris.ts) qu'il montre sur elle. */
export const IRIS_MODELS: Record<IrisSlot, { name: string; look: string }[]> = {
  pistolets: [
    { name: 'Pompes de cantine', look: 'pompe' },
    { name: 'Biberons à sauce', look: 'biberon' },
    { name: 'Siphons à chantilly', look: 'siphon' },
    { name: 'Poches à douille', look: 'poche' },
    { name: 'Fioles à serpentin', look: 'burette' },
  ],
  lunettes: [
    { name: 'Lunettes rondes', look: 'ronde' },
    { name: 'Lunettes de paillasse', look: 'carree' },
    { name: 'Lunettes de soudeur', look: 'soudeur' },
    { name: 'Visière anti-éclaboussures', look: 'visiere' },
  ],
  manteau: [
    { name: 'Cache-poussière', look: 'cache' },
    { name: 'Blouse de labo', look: 'blouse' },
    { name: 'Veste de comptoir', look: 'veste' },
    { name: 'Redingote à pèlerine', look: 'redingote' },
    { name: 'Ciré anti-éclaboussures', look: 'cire' },
  ],
};

/**
 * Ce qu'on ramasse à la Cambuse porte un nom d'ici. Même ordre et mêmes apparences que
 * `IRIS_MODELS` : seul le nom change, l'objet reste le même.
 */
export const IRIS_CAMBUSE_NAMES: Record<IrisSlot, string[]> = {
  pistolets: ['Pompes de fond de cale', 'Biberons à sirop de canne', 'Siphons à lait de coco', 'Poches en toile à voile', 'Fioles à la longue-vue'],
  lunettes: ['Lunettes de vigie', 'Lunettes de cartographe', 'Lunettes de boucanier', 'Visière contre les embruns'],
  manteau: ['Cache-poussière de gabière', 'Blouse en sac de farine', 'Vareuse de la Criée', 'Redingote du second', 'Ciré de gros temps'],
};

/** Qualificatifs par rareté (invariables : ils vont à tous les modèles). */
export const IRIS_QUAL: Record<IrisSlot, string[]> = {
  pistolets: ['de fond de tiroir', 'de travaux pratiques', 'de cheffe de partie', 'de compétition', 'du prix Nobel'],
  lunettes: ['du TP raté', 'de stagiaire', 'de labo sérieux', 'de chercheuse', 'du prix Nobel'],
  manteau: ['du TP raté', 'de stagiaire', 'de laborantine', 'de chercheuse', 'du prix Nobel'],
};

/** Couleurs des lunettes (monture) et des manteaux ; le métal des pistolets suit la rareté. */
export const IRIS_ITEM_COLORS: { hex: string; name: string }[] = [
  { hex: '#7a37a8', name: 'violet chou rouge' },
  { hex: '#bbe032', name: 'citron vert' },
  { hex: '#e2518a', name: 'rose acide' },
  { hex: '#2fa58c', name: 'vert base' },
  { hex: '#2f4f8f', name: 'bleu encre' },
  { hex: '#f2a93b', name: 'safran' },
  { hex: '#d8362a', name: 'rouge piment' },
  { hex: '#efe6d2', name: 'crème' },
];
export const IRIS_METAL = ['#8d9296', '#c3ccd4', '#d9a441', '#d9784a', '#f0cf55'];

export const IRIS_DESCS: Record<IrisSlot, string[][]> = {
  pistolets: [
    ['Elles fuient. Je considère ça comme un échantillon.', 'Une seule des deux marche. Laquelle ? Suspense scientifique !'],
    ['Pression correcte. Je leur ai donné des prénoms provisoires.', 'Elles giclent droit. Enfin, plus droit que moi.'],
    ['Calibrées au millilitre ! J’ai pleuré un peu.', 'Gaspard dit que ce sont des ustensiles. Il a raison, et c’est magnifique.'],
    ['Débit laminaire ! Regarde ça ! Non, regarde vraiment !', 'Je peux écrire mon nom en béarnaise à six mètres.'],
    ['Pour la science, pour la gloire, et pour la mayonnaise.', 'Je dors avec. Lavées. La plupart du temps.'],
  ],
  lunettes: [
    ['Il manque un verre. Je ferme l’œil correspondant.', 'Fendues. La fissure fait un joli dendrite.'],
    ['Propres. Une première historique.', 'La buée est incluse. Gratuitement !'],
    ['Je vois enfin la différence entre le sel et le sucre. De loin.', 'Sérieuses. J’ai l’air d’avoir un diplôme. J’en ai un.'],
    ['Je vois les réactions avant qu’elles arrivent. Presque.', 'Avec elles, je prends des notes en lisant mes notes.'],
    ['Je vois les molécules. Elles me font coucou.', 'On ne m’a pas donné le prix. Juste les lunettes. Ça compte.'],
  ],
  manteau: [
    ['Il raconte toutes mes expériences. Surtout les ratées.', 'Trois trous. Un pour chaque explosion mémorable.'],
    ['Des poches ! Partout des poches ! Une pour le crayon de secours.', 'Il tient bien la tache. Il la tient depuis mardi.'],
    ['Coupe impeccable. Doublure citron. Science et panache.', 'Il a arrêté une projection de poivre. Respect.'],
    ['Traité contre la saumure. Et contre les critiques.', 'Il vole au vent quand je tourne. C’est fonctionnel. Aussi.'],
    ['Un manteau qui a son propre comité de lecture.', 'Rien ne le traverse. Ni la sauce, ni le doute.'],
  ],
};

/** Statistiques fixes d'un objet rare, en parts de la référence du niveau (déjà à son échelle). */
export interface IrisProfileStats {
  atk?: number;
  hp?: number;
  rate?: number;
  crit?: number;
  regen?: number;
  armor?: number;
  line: string;
}

export const IRIS_PROFILES: Record<IrisSlot, IrisProfileStats[]> = {
  pistolets: [
    { atk: 0.13, rate: 0.015, crit: 0.008, line: 'Fiables. Comme un protocole bien écrit.' },
    { atk: 0.11, rate: 0.05, line: 'On presse, ça part. Vite et souvent.' },
    { atk: 0.15, rate: -0.035, crit: 0.015, line: 'Lents à charger. Ça décoiffe.' },
    { atk: 0.12, crit: 0.028, line: 'La douille vise. Moi aussi, maintenant.' },
    { atk: 0.14, rate: 0.01, line: 'Le serpentin chauffe la sauce. Et les doigts.' },
  ],
  lunettes: [
    { hp: 0.035, crit: 0.012, line: 'Je vois mieux, je vise mieux.' },
    { hp: 0.035, rate: 0.025, line: 'Rien ne me distrait. Sauf tout.' },
    { hp: 0.045, armor: 0.02, line: 'Contre les éclairs, les éclats et les éclairs au café.' },
    { hp: 0.035, regen: 0.2, line: 'Derrière la visière, on respire.' },
  ],
  manteau: [
    { hp: 0.08, armor: 0.02, rate: 0.015, line: 'Long mais léger. Je cours mieux que je n’encaisse.' },
    { hp: 0.07, regen: 0.25, line: 'Dans les poches : des encas. Pour la récupération.' },
    { hp: 0.07, armor: 0.02, crit: 0.01, line: 'Court aux manches. La visée d’abord.' },
    { hp: 0.09, armor: 0.045, line: 'Du drap épais. Très dramatique, très utile.' },
    { hp: 0.12, armor: 0.055, line: 'Imperméable à la sauce, à la marée et aux reproches.' },
  ],
};
