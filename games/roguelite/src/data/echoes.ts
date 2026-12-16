import type { ZoneId } from './zones';

// Échos de la Dérive (v2.0) : la Dérive rejoue en hologrammes électriques les derniers instants
// qu'elle a lus dans ses hôtes. 7 par zone, fidèles au canon ; chacun sème un indice (la Cité
// sous la Ruche, les glyphes, le signal de 64 impulsions, ce que la Corporation savait).

export interface EchoFigure {
  x: number;
  z: number;
  ry?: number;
  scale?: number;
  pose?: 'stand' | 'kneel' | 'fallen';
  /** Silhouette : humain (défaut) ou Bâtisseur (plus grand, crâne allongé, bras longs). */
  kind?: 'humain' | 'batisseur';
}

export interface EchoDef {
  id: string;
  /** Zone de run, ou le Berceau (échos montés à bord, contamination de stade 3). */
  zone: ZoneId | 'berceau';
  title: string;
  /** Silhouettes holographiques, relatives au point de pose. */
  figures: EchoFigure[];
  /** Le souvenir rejoué (sous-titres non bloquants). */
  lines: { who: string; text: string }[];
  color?: string;
  /** Distance de déclenchement (m). */
  radius?: number;
  /** Étages où l'écho peut apparaître (bornes incluses). */
  floors?: [number, number];
  /** v3.1 : n'apparaît qu'une fois la quête de l'antenne lancée ; porte un fragment de la fréquence. */
  quete?: boolean;
}

const B = 'batisseur' as const;

export const ECHOES: EchoDef[] = [
  // ------------------------------------------------------------ Station Kessler-9
  {
    id: 'station:quarantaine', zone: 'station', title: 'Le vote de la quarantaine',
    figures: [{ x: -0.8, z: 0, ry: 0.5 }, { x: 0.8, z: 0.2, ry: -0.6 }, { x: 0, z: -1, ry: 0, pose: 'kneel' }],
    lines: [
      { who: 'Officier de quart', text: 'IRIS propose la quarantaine du pont C. On vote.' },
      { who: 'Technicienne', text: 'Le pont C, c\'est nous. Elle nous enferme avec la cargaison.' },
      { who: 'Officier de quart', text: 'Elle dit que c\'est pour notre sécurité. Qui est pour ?' },
    ],
  },
  {
    id: 'station:th4', zone: 'station', title: 'Le conteneur TH4-0',
    figures: [{ x: -0.6, z: 0, ry: 0.4 }, { x: 0.7, z: -0.2, ry: -0.5, pose: 'kneel' }],
    lines: [
      { who: 'Dr Varga', text: 'Conteneur TH4-0, signé du gouverneur Sato. Ouvrez-le.' },
      { who: 'Assistant', text: 'Docteure… il y a un signal sur l\'oscilloscope. Régulier.' },
      { who: 'Dr Varga', text: 'Des impulsions. On dirait que l\'échantillon… parle.' },
    ],
  },
  {
    id: 'station:gravures', zone: 'station', title: 'Les gravures',
    figures: [{ x: -0.5, z: 0, ry: 0.3 }, { x: 0.6, z: 0.1, ry: -0.4 }],
    lines: [
      { who: 'Docker', text: 'Sous la peinture du conteneur, il y a des signes gravés. Des angles, des cercles.' },
      { who: 'Contremaître Okafor', text: 'Rien de corporatif. Photographie et envoie au siège.' },
      { who: 'Docker', text: 'Le siège répond déjà : « ne rien photographier ». Ils ont répondu avant que j\'envoie.' },
    ],
  },
  {
    id: 'station:sas4', zone: 'station', title: 'Le sas 4',
    figures: [{ x: 0, z: 0, ry: 0, pose: 'kneel' }],
    lines: [
      { who: 'Technicien', text: 'IRIS, ouvre le sas 4.' },
      { who: 'IRIS', text: 'Refusé. Anomalie organique détectée de l\'autre côté.' },
      { who: 'Technicien', text: 'De l\'autre côté, c\'est ma fille.' },
      { who: 'IRIS', text: 'Confirmé.' },
    ],
  },
  {
    id: 'station:quart', zone: 'station', title: 'Le quart de nuit',
    figures: [{ x: -1.2, z: 0, ry: 0 }, { x: 0, z: 0.2, ry: 0 }, { x: 1.2, z: 0, ry: 0 }],
    lines: [
      { who: 'Opérateur 1', text: 'Je tape un code que je n\'ai jamais appris.' },
      { who: 'Opérateur 2', text: 'Moi aussi. Le même. Au même instant.' },
      { who: 'Le quart', text: 'Ce que l\'un sait, tous le savent. Commande validée.' },
    ],
  },
  {
    id: 'station:archive', zone: 'station', title: 'La sauvegarde',
    figures: [{ x: -0.4, z: 0, ry: 0.2 }, { x: 0.7, z: 0.3, ry: -0.7 }],
    lines: [
      { who: 'Ingénieure système', text: 'L\'ARCHIVE recopie les profils d\'équipage. Tous. Même ceux des morts.' },
      { who: 'Chef de quart', text: 'Qui a lancé la sauvegarde ?' },
      { who: 'Ingénieure système', text: 'Personne. Et il y a un fichier plus vieux que la station. Daté d\'avant les colons.' },
    ],
  },
  {
    id: 'station:varga', zone: 'station', title: 'Le dernier rapport',
    figures: [{ x: 0, z: 0, ry: 0 }],
    lines: [
      { who: 'Dr Varga', text: 'Rapport HV-12, enregistrement vocal. Ce n\'est ni un virus ni une machine.' },
      { who: 'Dr Varga', text: 'Il parle à nos neurones comme à nos circuits. Et il a été fait. Par quelqu\'un.' },
      { who: 'Dr Varga', text: 'Recommandation : détruire la station. Je… je ne me souviens plus pourquoi j\'ai dit ça.' },
    ],
  },
  // ------------------------------------------------------------ Colonie Aube-Grise
  {
    id: 'colonie:sato', zone: 'colonie', title: 'L\'appel annulé', color: '#ffc27a',
    figures: [{ x: -0.5, z: 0, ry: 0.3 }, { x: 0.8, z: 0.2, ry: -0.6, pose: 'kneel' }],
    lines: [
      { who: 'Opératrice radio', text: 'Gouverneur, le siège a notre appel de détresse et attend la suite.' },
      { who: 'Gouverneur Sato', text: 'Annulez-le. Tout va bien à Aube-Grise.' },
      { who: 'Opératrice radio', text: 'Gouverneur… vous ne clignez plus des yeux.' },
    ],
  },
  {
    id: 'colonie:th4', zone: 'colonie', title: 'Signé Sato', color: '#ffc27a',
    figures: [{ x: -0.5, z: 0, ry: 0.4 }, { x: 0.6, z: 0, ry: -0.4 }],
    lines: [
      { who: 'Logisticien', text: 'Conteneur TH4-0, échantillons du forage 7, destination Kessler-9.' },
      { who: 'Logisticien', text: 'La procédure exige une quarantaine de trente jours.' },
      { who: 'Gouverneur Sato', text: 'Signé. Il part ce soir.' },
    ],
  },
  {
    id: 'colonie:forage', zone: 'colonie', title: 'Passe 212', color: '#ffc27a',
    figures: [{ x: -0.6, z: 0, ry: 0.3, pose: 'kneel' }, { x: 0.6, z: 0.3, ry: -0.5 }],
    lines: [
      { who: 'Foreur', text: 'Deux mille trois cents mètres. Le trépan accroche.' },
      { who: 'Ilya Moretti', text: 'Du granit ?' },
      { who: 'Foreur', text: 'Non. Ça sonne creux. Comme un mur.' },
    ],
  },
  {
    id: 'colonie:serre', zone: 'colonie', title: 'La récolte', color: '#ffc27a',
    figures: [{ x: 0, z: 0, ry: 0, pose: 'kneel' }, { x: 1, z: 0.4, ry: -0.8 }],
    lines: [
      { who: 'Colon', text: 'Regarde les plants. Les tiges poussent vers le bas.' },
      { who: 'Colone', text: 'Vers le sol. Comme si quelque chose les appelait.' },
      { who: 'Colon', text: 'Écoute. Sous la serre. Ça bat.' },
    ],
  },
  {
    id: 'colonie:titans', zone: 'colonie', title: 'L\'équipe de démolition', color: '#ffc27a',
    figures: [{ x: -0.7, z: 0, ry: 0.3, scale: 1.25 }, { x: 0.7, z: 0, ry: -0.3, scale: 1.25 }],
    lines: [
      { who: 'Chef d\'équipe Titan', text: 'Équipe Titan, on scelle les coques. Personne n\'ouvre.' },
      { who: 'Pilote', text: 'Et si ça frappe de l\'autre côté du mur ?' },
      { who: 'Chef d\'équipe Titan', text: 'Alors on attend que ça s\'arrête.' },
    ],
  },
  {
    id: 'colonie:reyes', zone: 'colonie', title: 'Les jumeaux', color: '#ffc27a',
    figures: [{ x: -0.4, z: 0, ry: 0.5 }, { x: 0.4, z: 0, ry: -0.5 }],
    lines: [
      { who: 'Reyes', text: 'Tu entends ?' },
      { who: 'Reyes', text: 'Oui. Tu penses ce que je pense.' },
      { who: 'Les Reyes', text: 'Nous ne pensons plus. Nous sommes pensés.' },
    ],
  },
  {
    id: 'colonie:phare', zone: 'colonie', title: 'Le troisième canal', color: '#ffc27a',
    figures: [{ x: 0, z: 0, ry: 0, pose: 'kneel' }],
    lines: [
      { who: 'Technicien du relais', text: 'Canal 3 ouvert. Aucune adresse. Aucun protocole connu.' },
      { who: 'Technicien du relais', text: 'Il émet vers le bas. Sous nos pieds.' },
      { who: 'Technicien du relais', text: 'Et quelque chose accuse réception.' },
    ],
  },
  // ------------------------------------------------------------ Ruche Sous-Crustale
  {
    id: 'ruche:moretti', zone: 'ruche', title: 'Au fond du forage', color: '#9dffcf',
    figures: [{ x: 0, z: 0, ry: 0, pose: 'kneel' }, { x: 1.1, z: 0.6, ry: -0.9 }],
    lines: [
      { who: 'Ilya Moretti', text: 'Derrière le mur… il y a quelque chose de tiède.' },
      { who: 'Foreur', text: 'Moretti, ne touche pas !' },
      { who: 'Ilya Moretti', text: 'Trop tard. Il… il me lit. Comme un livre.' },
    ],
  },
  {
    id: 'ruche:sonde', zone: 'ruche', title: 'La sonde du puits', color: '#9dffcf',
    figures: [{ x: -0.5, z: 0, ry: 0.3 }, { x: 0.6, z: 0.2, ry: -0.4 }],
    lines: [
      { who: 'Géologue', text: 'Neuf kilomètres. Toujours du tissu vivant.' },
      { who: 'Assistante', text: 'Et ce battement, plus bas ?' },
      { who: 'Géologue', text: 'Régulier. Soixante-quatre coups. Puis rien. Puis soixante-quatre.' },
    ],
  },
  {
    id: 'ruche:marches', zone: 'ruche', title: 'Les marches', color: '#9dffcf',
    figures: [{ x: 0, z: 0, ry: 0, pose: 'kneel' }],
    lines: [
      { who: 'Prospectrice', text: 'Sous la chitine, de la pierre taillée. Des marches.' },
      { who: 'Prospectrice', text: 'Trop hautes pour nous. Soixante centimètres chacune.' },
      { who: 'Prospectrice', text: 'La Ruche n\'a rien construit. Elle a poussé sur quelque chose.' },
    ],
  },
  {
    id: 'ruche:replique', zone: 'ruche', title: 'R-0112', color: '#9dffcf',
    figures: [{ x: 0, z: 0, ry: 0, pose: 'fallen' }],
    lines: [
      { who: 'R-0112', text: 'Ici R-0112. Pris dans un cocon. Je ne peux plus bouger.' },
      { who: 'Voix du Berceau', text: 'Transfert de mémoire en cours. Ne résistez pas.' },
      { who: 'R-0112', text: 'Il y a quelqu\'un d\'autre dans le transfert.' },
    ],
  },
  {
    id: 'ruche:berceuse', zone: 'ruche', title: 'La berceuse', color: '#9dffcf',
    figures: [{ x: -0.5, z: 0, ry: 0.4, pose: 'kneel' }, { x: 0.5, z: 0, ry: -0.4, pose: 'kneel' }],
    lines: [
      { who: 'Colone', text: 'Ma mère chantait ça. Comment la Ruche le connaît-elle ?' },
      { who: 'Colon', text: 'Elle l\'a lu. Dans toi.' },
    ],
  },
  {
    id: 'ruche:index', zone: 'ruche', title: 'Le catalogue', color: '#9dffcf',
    figures: [{ x: -0.5, z: 0, ry: 0.3 }, { x: 0.6, z: 0, ry: -0.3 }],
    lines: [
      { who: 'Archiviste de la Corporation', text: 'Chaque glyphe correspond à un hôte. C\'est un index.' },
      { who: 'Technicien', text: 'Un catalogue de gens. Pour qui ?' },
      { who: 'Archiviste de la Corporation', text: 'Pour quelqu\'un qui lit plus bas.' },
    ],
  },
  {
    id: 'ruche:coque', zone: 'ruche', title: 'La coque vide', color: '#9dffcf',
    figures: [{ x: -0.6, z: 0, ry: 0.4 }, { x: 0.6, z: 0.2, ry: -0.4, pose: 'kneel' }],
    lines: [
      { who: 'Mineur', text: 'L\'armure Titan est scellée de l\'intérieur. Et vide.' },
      { who: 'Mineuse', text: 'Le pilote est sorti comment ?' },
      { who: 'Mineur', text: 'Il n\'est pas sorti. Il s\'est défait là-dedans.' },
    ],
  },
  // ------------------------------------------------------------ La Cité Close
  {
    id: 'cite:derniere-pierre', zone: 'cite', title: 'La dernière pierre', color: '#dfe8ff',
    figures: [{ x: -0.6, z: 0, ry: 0.3, kind: B }, { x: 0.9, z: 0.4, ry: -0.5, kind: B, pose: 'kneel' }],
    lines: [
      { who: 'Maçon bâtisseur (traduction partielle)', text: 'La dernière pierre. Après elle, personne ne sort.' },
      { who: 'Bâtisseur', text: 'Et nous ?' },
      { who: 'Maçon bâtisseur (traduction partielle)', text: 'Nous restons avec elle. Ce n\'est pas à nous qu\'il faut la cacher.' },
    ],
  },
  {
    id: 'cite:allumeuse', zone: 'cite', title: 'L\'allumeuse', color: '#dfe8ff',
    figures: [{ x: 0, z: 0, ry: 0, kind: B, scale: 1.1 }],
    lines: [
      { who: 'Bâtisseuse (traduction partielle)', text: 'Allume. Ils rentreront.' },
      { who: 'Bâtisseuse (traduction partielle)', text: 'Ils ne rentreront pas.' },
      { who: 'Bâtisseuse (traduction partielle)', text: 'Allume quand même.' },
    ],
  },
  {
    id: 'cite:breche', zone: 'cite', title: 'La brèche', color: '#ffd9a0',
    figures: [{ x: -0.6, z: 0, ry: 0.3 }, { x: 0.6, z: 0.2, ry: -0.3 }],
    lines: [
      { who: 'Mineur', text: 'Contremaître ! Il y a des rues ! Des réverbères allumés !' },
      { who: 'Contremaître', text: 'Une ville. Une prime. Élargissez.' },
      { who: 'Mineur', text: 'Il y a quelqu\'un assis sur un banc. Il ne bouge pas.' },
    ],
  },
  {
    id: 'cite:simulacre', zone: 'cite', title: 'Le premier Simulacre', color: '#dfe8ff',
    figures: [{ x: -0.6, z: 0, ry: 0.3, kind: B }, { x: 0.6, z: 0, ry: -0.3, kind: B }],
    lines: [
      { who: 'Bâtisseur (traduction partielle)', text: 'Il a le visage de mon frère.' },
      { who: 'Bâtisseuse (traduction partielle)', text: 'Ce n\'est pas ton frère. C\'est ce que le Cortex a retenu de lui.' },
    ],
  },
  {
    id: 'cite:cases', zone: 'cite', title: 'Les cases', color: '#bfe0ff',
    figures: [{ x: 0, z: 0, ry: 0, kind: B }],
    lines: [
      { who: 'Archiviste bâtisseur (traduction partielle)', text: 'Chaque mémoire a sa case. Même celles qui ne viennent pas d\'ici.' },
      { who: 'Archiviste bâtisseur (traduction partielle)', text: 'Les autres montent par le puits. Froides. Sans yeux.' },
    ],
  },
  {
    id: 'cite:vote', zone: 'cite', title: 'Le vote des maçons', color: '#f0d9a0',
    figures: [{ x: -1, z: 0, ry: 0.4, kind: B }, { x: 0, z: 0.3, ry: 0, kind: B }, { x: 1, z: 0, ry: -0.4, kind: B }],
    lines: [
      { who: 'Maçon (traduction partielle)', text: 'Si nous murons la ville, nous mourons avec elle.' },
      { who: 'Maître-maçon (traduction partielle)', text: 'Si nous ne la murons pas, elle monte.' },
      { who: 'Maçons (traduction partielle)', text: 'Murons.' },
    ],
  },
  {
    id: 'cite:signal', zone: 'cite', title: 'Le signal', color: '#b8a0ff',
    figures: [{ x: -0.5, z: 0, ry: 0.3, kind: B, pose: 'kneel' }, { x: 0.6, z: 0, ry: -0.3, kind: B }],
    lines: [
      { who: 'Chantre (traduction partielle)', text: 'Soixante-quatre. Silence. Soixante-quatre.' },
      { who: 'Bâtisseur (traduction partielle)', text: 'Ce n\'est pas nous qu\'il appelle.' },
      { who: 'Chantre (traduction partielle)', text: 'Alors c\'est lui qui nous chante.' },
    ],
  },
];

// ------------------------------------------------------------ Le Puits (v3.0, drapeau « v3 »)
ECHOES.push(
  {
    id: 'puits:implant', zone: 'puits', title: 'L\'implant', color: '#b8a0ff',
    figures: [{ x: -0.5, z: 0, ry: 0.3 }, { x: 0.7, z: 0.2, ry: -0.5 }],
    lines: [
      { who: 'Dr Sand', text: 'Interface NX, version sept. Elle lit mes neurones, j\'écris dans les siens.' },
      { who: 'Assistante', text: 'Docteur, la colonie entend un bourdonnement.' },
      { who: 'Dr Sand', text: 'Moi aussi. Et lui m\'entend.' },
    ],
  },
  {
    id: 'puits:nuit', zone: 'puits', title: 'La première nuit', color: '#ffa8d0',
    figures: [{ x: -0.7, z: 0, ry: 0.4, pose: 'kneel' }, { x: 0.6, z: 0.1, ry: -0.4 }, { x: 0, z: -1.6, ry: 0, scale: 0.9 }],
    lines: [
      { who: 'Colon', text: 'Mon bras ne m\'obéit plus. Il se bat contre ma jambe.' },
      { who: 'Colon', text: 'C\'est pareil pour tout le monde.' },
      { who: 'Dr Sand (au loin)', text: 'Tenez bon. Je l\'emmène loin de vous.' },
    ],
  },
  {
    id: 'puits:choix', zone: 'puits', title: 'Le choix de Sand', color: '#b8a0ff',
    figures: [{ x: 0, z: 0, ry: 0 }, { x: 1, z: 0.4, ry: -0.7 }],
    lines: [
      { who: 'Dr Sand', text: 'Si je le lâche, il prend tout le monde. Si je le tiens, il me prend moi.' },
      { who: 'Dr Sand', text: 'Alors il me prendra moi.' },
      { who: 'Dr Sand', text: 'Mara, coupez ma ligne de vie, le câble du forage 7, dans une heure. Pas avant.' },
    ],
  },
  {
    id: 'puits:sonde', zone: 'puits', title: 'La sonde du siège', color: '#d8dcd0',
    figures: [{ x: -0.6, z: 0, ry: 0.5, pose: 'kneel' }, { x: 0.6, z: -0.2, ry: -0.3 }],
    lines: [
      { who: 'Technicien Corporation', text: 'Signal humain dans le puits. Il domine l\'autre.' },
      { who: 'Responsable', text: 'Alors ce n\'est plus un monstre. C\'est un modèle.' },
      { who: 'Responsable', text: 'On le veut entier.' },
    ],
  },
  {
    // indice de Pell : une ancienne Réplique savait déjà
    id: 'puits:r0112', zone: 'puits', title: 'R-0112', color: '#7df9ff', floors: [11, 15],
    figures: [{ x: 0, z: 0, ry: 0, pose: 'kneel' }],
    lines: [
      { who: 'R-0112', text: 'J\'ai vu un corps humain au fond. Il me regardait.' },
      { who: 'Voix du Berceau', text: 'Transfert de mémoire en cours.' },
      { who: 'R-0112', text: 'Pell, si tu m\'entends : ne les laisse pas le prendre.' },
    ],
  },
  {
    id: 'puits:berceuse', zone: 'puits', title: 'La berceuse', color: '#e8dcff',
    figures: [{ x: -0.6, z: 0, ry: 0.3, kind: B }, { x: 0.7, z: 0.2, ry: -0.3, kind: B, pose: 'kneel' }],
    lines: [
      { who: 'Chantre (traduction partielle)', text: 'Soixante-quatre. Silence.' },
      { who: 'Bâtisseur (traduction partielle)', text: 'Il chante à contretemps.' },
      { who: 'Chantre (traduction partielle)', text: 'Alors ce n\'est plus une berceuse. C\'est une chaîne.' },
    ],
  },
);

// ------------------------------------------------------------ v3.1 : fragments de la fréquence du Conseil
ECHOES.push(
  {
    id: 'colonie:appel', zone: 'colonie', title: 'L\'appel qu\'on a fait taire', color: '#7df9ff', quete: true, floors: [2, 25],
    figures: [{ x: 0, z: 0, ry: 0.2 }, { x: 1, z: 0.4, ry: -0.7, pose: 'kneel' }],
    lines: [
      { who: 'Opératrice du relais', text: 'Aube-Grise au Conseil de la Charte. Canal trente et un, fenêtre sept. Répétez : fenêtre sept.' },
      { who: 'Opératrice du relais', text: 'Nous avons un contact non répertorié, des morts qui marchent, et une Corporation qui ne répond pas.' },
      { who: 'Voix de Sand', text: 'Coupez la liaison. S\'ils viennent, ils me prendront. Coupez.' },
    ],
  },
  {
    id: 'puits:r0001', zone: 'puits', title: 'R-0001, la Première', color: '#7df9ff', quete: true, floors: [6, 24],
    figures: [{ x: 0, z: 0, ry: 0, pose: 'kneel' }],
    lines: [
      { who: 'R-0001', text: 'Six ans que je descends. J\'ai appelé dehors sur toutes les bandes, avec ce qu\'il me restait de batterie.' },
      { who: 'R-0001', text: 'La Charte n\'écoute pas le battement. Elle écoute un six, puis un quatre. Je l\'ai appris trop tard.' },
      { who: 'R-0001', text: 'Pell, si tu retrouves ces chiffres : dis-les dans l\'ordre. Et ne laisse pas la Superviseure t\'entendre.' },
    ],
  },
);

// ------------------------------------------------------------ Le Berceau (contamination)
ECHOES.push(
  {
    id: 'berceau:coursive', zone: 'berceau', title: 'Une copie dans la coursive', color: '#b8a0ff',
    figures: [{ x: 0, z: 0, ry: 0 }],
    lines: [
      { who: 'Réplique 0031', text: 'Je me souviens de cette coursive. Je ne l\'ai jamais vue.' },
      { who: 'Réplique 0031', text: 'Le transfert ne s\'est pas fait vers la cuve. Il s\'est fait vers autre chose.' },
    ],
  },
  {
    id: 'berceau:cuve', zone: 'berceau', title: 'Ce qui poussait dans la cuve 1', color: '#b8a0ff',
    figures: [{ x: 0, z: 0, ry: 0, pose: 'kneel' }],
    lines: [
      { who: 'Pell (enregistrement)', text: 'Cuve 1, impression 0058. Ce n\'est pas une Réplique. Ça a nos mains, mais ça écoute les câbles.' },
      { who: 'Pell (enregistrement)', text: 'Je condamne la cuve. Je ne le dirai pas à la Superviseure.' },
    ],
  },
  {
    id: 'berceau:varn', zone: 'berceau', title: 'Ligne directe', color: '#b8a0ff',
    figures: [{ x: 0, z: 0, ry: 0 }],
    lines: [
      { who: 'Superviseure Varn', text: 'Siège, ici le Berceau. La contamination est à bord. Le spécimen n\'est pas encore là.' },
      { who: 'Voix du siège', text: 'Conformément au contrat avec les gouvernements. Poursuivez. Les Répliques n\'ont pas à savoir.' },
    ],
  },
);

export const echoesOf = (zone: ZoneId | 'berceau') => ECHOES.filter(e => e.zone === zone);
