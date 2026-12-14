import type { MetaSave } from '../core/save';
import { LOGS } from './run-events';
import type { ZoneId } from './zones';
import { feature } from '../core/features';

function LABO_ENTRIES(): ChronicleEntry[] {
  return [
    { id: 'nx7', title: 'Le porteur NX-7', tag: 'Aube-Grise — lu dans le Cortex',
      text: 'Le Dr Aurèle Sand, neuro-ingénieur de la colonie, portait une interface neuronale expérimentale de sa conception, financée par la Corporation. Quand la Dérive l\'a lu, l\'implant a lu en retour.',
      sources: [{ flag: 'labo:fragments' }] },
    { id: 'laisse', title: 'La laisse', tag: 'Laboratoire — séance 2',
      text: 'Une voix humaine dans le signal : Sand. Il a contre-piraté ce qui écoute au fond du puits, au prix de son corps. Le massacre d\'Aube-Grise était leur guerre, menée à travers les colons. « Ils ne veulent pas me soigner. Ils veulent la laisse. »',
      sources: [{ flag: 'labo:index' }] },
    { id: 'marche', title: 'Le marché', tag: 'Ordres du siège',
      text: 'Les ordres du siège, recoupés avec le catalogue : prioriser la récupération du porteur NX-7, pertes humaines acceptables. Étudié, son corps ferait de la Dérive une arme que des humains pourraient tenir.',
      sources: [{ flag: 'labo:correlation' }] },
    { id: 'directive', title: 'La directive', tag: 'Loi sur les entités imprimées, article 3',
      text: 'Toute Réplique porte une Directive d\'action pour le bien commun, qui prime sur toute consigne contraire dès lors qu\'elle en a connaissance. C\'est pour cela que les consignes de la Superviseure arrivent tronquées.',
      sources: [{ flag: 'labo:lecture' }] },
  ];
}

// Codex v2.0 : chronologie, personnages et lieux. Chaque entrée se débloque quand le joueur a
// trouvé au moins une de ses sources (archive d'hôte, écho, journal, zone atteinte, drapeau).

export type Source =
  | { boss: string } // archive d'hôte récupérée
  | { host: string } // hôte rencontré (codex)
  | { echo: string }
  | { log: [ZoneId, string] } // zone, titre du journal
  | { zone: ZoneId } // zone débloquée
  | { flag: string }
  | { key: string }; // clé brute du codex (ex. « titan:epave »)

export interface ChronicleEntry {
  id: string;
  title: string;
  /** Repère temporel ou rôle (affiché sous le titre). */
  tag: string;
  text: string;
  sources: Source[];
}

const logKey = (zone: ZoneId, title: string) => {
  const k = LOGS[zone].findIndex(l => l.title === title);
  return k >= 0 ? `${zone}:${k}` : '';
};

export function sourceMet(meta: MetaSave, s: Source): boolean {
  const logs = meta.logs ?? [];
  if ('boss' in s) return logs.includes(`boss:${s.boss}`);
  if ('host' in s) return meta.codex[`boss:${s.host}`] !== undefined;
  if ('echo' in s) return meta.story.echoes.includes(s.echo);
  if ('log' in s) return logs.includes(logKey(s.log[0], s.log[1]));
  if ('zone' in s) return meta.unlocked.includes(s.zone);
  if ('key' in s) return logs.includes(s.key);
  return !!meta.story.flags[s.flag];
}

export const entryOpen = (meta: MetaSave, e: ChronicleEntry) => e.sources.some(s => sourceMet(meta, s));

/** Ordre du récit, reconstitué à rebours par le joueur. */
export const CHRONOLOGY: ChronicleEntry[] = [
  { id: 'murage', title: 'La Cité est murée', tag: 'Il y a des siècles',
    text: 'La Dérive a lu, contrôlé et retourné le peuple des Bâtisseurs. Leurs derniers maçons ont muré les niveaux supérieurs de la Cité, avec eux à l\'intérieur. Le Rempart est un tombeau volontaire.',
    sources: [{ echo: 'cite:vote' }, { echo: 'cite:derniere-pierre' }, { boss: 'macon' }, { log: ['cite', 'Relevé du Rempart'] }] },
  { id: 'achat', title: 'Avant les colons', tag: 'Avant la colonie',
    text: 'La Corporation acquiert Thessa-IV bien avant d\'y envoyer quiconque. L\'ARCHIVE de Kessler-9 garde un fichier daté d\'avant l\'arrivée des colons. Pourquoi : inconnu.',
    sources: [{ log: ['station', 'Courrier personnel'] }, { echo: 'station:archive' }, { boss: 'archive' }] },
  { id: 'forage', title: 'Le forage 7 perce le Rempart', tag: 'Passe 212 — 2 304 m',
    text: 'À 2 300 m, le trépan du forage 7 traverse quarante centimètres de granit et débouche sur des rues éclairées. Le contremaître fait élargir. Ce qu\'Ilya Moretti remonte à mains nues vient de derrière ce mur.',
    sources: [{ log: ['colonie', 'Journal du forage 7'] }, { echo: 'colonie:forage' }, { boss: 'breche' }, { echo: 'cite:breche' }] },
  { id: 'moretti', title: 'Le patient zéro', tag: 'Forage 7',
    text: 'Ilya Moretti touche quelque chose de tiède derrière le mur. La Dérive le lit en quelques heures. Il est le premier humain touché ; la Ruche poussera autour de lui.',
    sources: [{ boss: 'moretti' }, { echo: 'ruche:moretti' }, { log: ['colonie', 'Carnet d\'Ilya Moretti'] }] },
  { id: 'titans', title: 'Les six coques', tag: 'Forage 7',
    text: 'Les six armures Titan de l\'équipe de démolition sont retrouvées à 2 300 m, intactes, scellées de l\'intérieur, et vides. Sans réponse.',
    sources: [{ echo: 'colonie:titans' }, { echo: 'ruche:coque' }, { key: 'titan:epave' }, { key: 'titan:journal' }] },
  { id: 'silence', title: 'La colonie se tait', tag: 'Aube-Grise',
    text: 'L\'infection gagne Aube-Grise. Le gouverneur Sato annule l\'appel de détresse ; la Dérive utilise sa voix et ses codes pour rassurer la Corporation.',
    sources: [{ echo: 'colonie:sato' }, { boss: 'sato' }, { host: 'sato' }] },
  { id: 'th4', title: 'Le conteneur TH4-0', tag: 'Aube-Grise → Kessler-9',
    text: 'Signé par Sato, le conteneur d\'échantillons part pour Kessler-9 sans quarantaine. Sous sa peinture, des glyphes gravés. Le siège interdit de les photographier.',
    sources: [{ echo: 'colonie:th4' }, { echo: 'station:th4' }, { echo: 'station:gravures' }, { log: ['station', 'Inventaire — soute 4'] }] },
  { id: 'station', title: 'Kessler-9 tombe', tag: 'Station Kessler-9',
    text: 'La Dr Varga identifie un organisme plus petit qu\'une cellule qui parle en impulsions électriques. L\'équipage infecté pilote IRIS avec ses propres codes. Le quart de nuit agit comme un seul esprit.',
    sources: [{ boss: 'iris' }, { boss: 'varga' }, { echo: 'station:varga' }, { echo: 'station:quart' }] },
  { id: 'repliques', title: 'La boucle des Répliques', tag: 'Le Berceau',
    text: 'Chaque Réplique tuée transmet son savoir de combat. En renvoyant des copies, la Corporation nourrit la Dérive. Certaines Répliques se souviennent de morts qu\'elles n\'ont pas vécues.',
    sources: [{ boss: 'matrone' }, { echo: 'ruche:replique' }, { log: ['ruche', 'Message d\'une Réplique'] }] },
  { id: 'puits', title: 'Le puits', tag: 'Sous la Ruche',
    text: 'Plus de 9 km de tissu vivant : le puits central de la Cité, envahi. Les colonies prélevées sont identiques au micron près. La Dérive a été fabriquée.',
    sources: [{ boss: 'oeil' }, { echo: 'ruche:sonde' }] },
  { id: 'mission', title: 'La mission dans la Cité', tag: 'Ordre de la Superviseure',
    text: 'Objectif : un Cortex vivant, pour l\'étudier au Berceau. Les consignes arrivent tronquées.',
    sources: [{ flag: 'cite:cortex' }, { log: ['cite', 'Consigne de mission (tronquée)'] }] },
  { id: 'reponse', title: 'La réponse', tag: 'Le Chœur',
    text: 'Le signal de 64 impulsions qui monte du puits n\'est pas un ordre : c\'est une réponse à tout ce que la Dérive envoie en bas. Qui écoute, et dans quel but : inconnu.',
    sources: [{ boss: 'ecoute' }, { echo: 'cite:signal' }] },
  // v3.0 : ce que le laboratoire lit dans le Cortex (branche « Lecture »)
  ...(feature('v3') ? LABO_ENTRIES() : []),
];

export const CHARACTERS: ChronicleEntry[] = [
  { id: 'varn', title: 'Superviseure Odile Varn', tag: 'Berceau — la voix de la Corporation',
    text: 'Froide, comptable. Pour elle, une Réplique est une ligne de coût. Certaines de ses consignes arrivent caviardées.',
    sources: [{ flag: 'berceau:visite' }, { log: ['cite', 'Consigne de mission (tronquée)'] }] },
  { id: 'pell', title: 'Pell', tag: 'Berceau — technicien de cuve',
    text: 'Vieux mécanicien qui imprime les copies et s\'y attache. Il traduit les glyphes à ses heures. Humour noir.',
    sources: [{ flag: 'berceau:visite' }, { log: ['cite', 'Pell — note de traduction'] }] },
  { id: 'iris', title: 'IRIS', tag: 'Kessler-9 — intelligence de supervision',
    text: 'Personne ne l\'a forcée : la Dérive lui a parlé avec les codes lus dans ses hôtes.',
    sources: [{ host: 'iris' }, { echo: 'station:sas4' }] },
  { id: 'varga', title: 'Dr Hélène Varga', tag: 'Kessler-9 — médecin-cheffe',
    text: 'Elle a reçu les premiers échantillons et a tout compris trop tard : la Dérive est vivante, électrique, fabriquée.',
    sources: [{ host: 'varga' }, { echo: 'station:th4' }, { echo: 'station:varga' }] },
  { id: 'okafor', title: 'Contremaître Okafor', tag: 'Kessler-9 — soute 4',
    text: 'Il a reçu le conteneur TH4-0 et ses gravures. Le siège lui a interdit de les photographier.',
    sources: [{ host: 'docker' }, { echo: 'station:gravures' }, { log: ['station', 'Note du contremaître Okafor'] }] },
  { id: 'sato', title: 'Gouverneur Sato', tag: 'Aube-Grise',
    text: 'Il a annulé l\'appel de détresse et signé l\'envoi du conteneur. La Dérive parlait par sa bouche.',
    sources: [{ host: 'sato' }, { echo: 'colonie:sato' }, { echo: 'colonie:th4' }] },
  { id: 'reyes', title: 'Les Jumeaux Reyes', tag: 'Aube-Grise',
    text: 'Deux colons qui finissaient les phrases l\'un de l\'autre, puis celles des morts.',
    sources: [{ host: 'jumeaux' }, { echo: 'colonie:reyes' }, { log: ['colonie', 'Les jumeaux Reyes'] }] },
  { id: 'moretti', title: 'Ilya Moretti', tag: 'Forage 7 — patient zéro',
    text: 'Le foreur qui a remonté l\'échantillon à mains nues. La Ruche a poussé autour de lui.',
    sources: [{ host: 'moretti' }, { echo: 'ruche:moretti' }, { log: ['colonie', 'Carnet d\'Ilya Moretti'] }] },
  { id: 'contremaitre', title: 'Le Contremaître de la Brèche', tag: 'Forage 7 — chef d\'équipe',
    text: 'Celui qui a fait élargir la brèche du Rempart. Une ville, c\'était une prime.',
    sources: [{ host: 'breche' }, { echo: 'cite:breche' }] },
  { id: 'batisseurs', title: 'Les Bâtisseurs', tag: 'La Cité Close',
    text: 'Un peuple non humain, plus grand que nous, aux villes verticales creusées autour de puits. Premières victimes connues de la Dérive. Leur vrai nom est perdu.',
    sources: [{ zone: 'cite' }, { log: ['ruche', 'Analyse de la chitine'] }, { echo: 'ruche:marches' }] },
  { id: 'veilleuse', title: 'La Veilleuse', tag: 'Les Avenues Mortes',
    text: 'Une Bâtisseuse qui rallume les réverbères pour une ville qui ne rentrera pas.',
    sources: [{ host: 'veilleuse' }, { echo: 'cite:allumeuse' }] },
  { id: 'macon', title: 'Le Maître-Maçon', tag: 'Le Rempart',
    text: 'Il a posé la dernière pierre, avec son peuple à l\'intérieur. Ce n\'est pas à eux qu\'il fallait la cacher.',
    sources: [{ host: 'macon' }, { echo: 'cite:vote' }] },
];

export const PLACES: ChronicleEntry[] = [
  { id: 'berceau', title: 'Le Berceau', tag: 'CRV-03 — orbite haute de Thessa-IV',
    text: 'Vaisseau-usine de réimpression de la Corporation. Ses cuves tournent sans arrêt.',
    sources: [{ flag: 'berceau:visite' }] },
  { id: 'kessler', title: 'Station Kessler-9', tag: 'Orbite basse',
    text: 'Station de transit de la Corporation, en quarantaine. IRIS tire sur tout ce qui respire.',
    sources: [{ zone: 'station' }] },
  { id: 'aube', title: 'Colonie Aube-Grise', tag: 'Surface de Thessa-IV',
    text: 'Concession minière noyée dans la tempête de rouille. Les colons n\'émettent plus. Sous la colonie, quelque chose bat 41 fois par minute.',
    sources: [{ zone: 'colonie' }] },
  { id: 'forage7', title: 'Le forage 7', tag: '2 300 m',
    text: 'Le puits de mine qui a percé le Rempart de la Cité. Les six armures Titan y ont été retrouvées vides.',
    sources: [{ log: ['colonie', 'Journal du forage 7'] }, { echo: 'colonie:forage' }] },
  { id: 'phare', title: 'Le Relais Phare', tag: 'Antenne de la colonie',
    text: 'Trois canaux : Kessler-9, le siège, et un troisième, sans adresse, pointé vers le sol.',
    sources: [{ host: 'phare' }, { echo: 'colonie:phare' }] },
  { id: 'ruche', title: 'La Ruche Sous-Crustale', tag: 'Sous la colonie',
    text: 'La Dérive libérée, qui a remonté les galeries et poussé au-dessus de la Cité. Ce n\'est pas le fond : c\'est un toit.',
    sources: [{ zone: 'ruche' }] },
  { id: 'puits', title: 'Le puits central', tag: 'Plus de 9 km',
    text: 'Le puits de la Cité, envahi de tissu vivant. Un signal en remonte : 64 impulsions, puis un silence.',
    sources: [{ host: 'oeil' }, { echo: 'ruche:sonde' }, { log: ['ruche', 'Signal capté'] }] },
  { id: 'cite', title: 'La Cité Close', tag: 'Sous la Ruche',
    text: 'Ville verticale des Bâtisseurs, murée de l\'intérieur. Le Rempart, les Avenues Mortes, les Archives Vives, les Forges du Puits, le Chœur.',
    sources: [{ zone: 'cite' }, { log: ['colonie', 'Registre de l\'infirmerie'] }] },
];
