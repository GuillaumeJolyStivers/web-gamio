import type { Stats } from '../core/stats';
import type { ZoneId } from './zones';

// Contenu de la run sans fin : événements d'étage, pactes d'autel, journaux de terminal.

// ---------- Événements d'étage (à partir de l'étage 6)
export type ModifierId = 'blackout' | 'lowgrav' | 'toxic' | 'horde' | 'elites' | 'overcharge';

export interface ModifierDef {
  id: ModifierId;
  name: string;
  desc: string;
  color: string;
  xpBonus: number; // fraction d'XP en plus pour l'étage
}

export const MODIFIERS: ModifierDef[] = [
  { id: 'blackout', name: 'Coupure de courant', desc: 'Les lampes faiblissent, la lampe torche est renforcée.', color: '#7d8ca6', xpBonus: 0.15 },
  { id: 'lowgrav', name: 'Gravité faible', desc: 'Sauts très hauts, projectiles ennemis ralentis.', color: '#9be7ff', xpBonus: 0.1 },
  { id: 'toxic', name: 'Gaz toxique', desc: 'Les couloirs sont saturés de gaz : 3 PV/s hors des salles.', color: '#9dff3a', xpBonus: 0.2 },
  { id: 'horde', name: 'Horde', desc: '+50 % d\'ennemis, surtout des assaillants.', color: '#ff7b2e', xpBonus: 0.25 },
  { id: 'elites', name: 'Garde d\'élite', desc: 'Deux fois plus d\'élites, qui lâchent plus de noyaux.', color: '#ffd400', xpBonus: 0.25 },
  { id: 'overcharge', name: 'Surcharge', desc: 'Ennemis +25 % de vitesse, vos dégâts +20 %.', color: '#ff2e88', xpBonus: 0.15 },
];

export const modifierById = (id: string) => MODIFIERS.find(m => m.id === id);

// ---------- Pactes de l'autel maudit (malus + bonus, jusqu'à la fin de la run)
export interface PactDef {
  id: string;
  name: string;
  curse: string;
  boon: string;
  apply: (s: Stats) => void;
}

export const PACTS: PactDef[] = [
  { id: 'sang', name: 'Pacte de sang', curse: '-25 % PV max', boon: '+35 % dégâts',
    apply: s => { s.maxHp *= 0.75; s.damage *= 1.35; } },
  { id: 'verre', name: 'Canon de verre', curse: 'Armure et bouclier à zéro', boon: '+25 % critique, +50 % dégâts critiques',
    apply: s => { s.armor = 0; s.shieldMax = 0; s.critChance += 0.25; s.critMult += 0.5; } },
  { id: 'lenteur', name: 'Chaînes', curse: '-20 % vitesse', boon: '+40 % armure',
    apply: s => { s.moveSpeed *= 0.8; s.armor += 0.4; } },
  { id: 'faim', name: 'Faim', curse: 'Plus de régénération', boon: '+6 % vol de vie',
    apply: s => { s.regen = 0; s.lifesteal += 0.06; } },
  { id: 'avidite', name: 'Avidité', curse: '-30 % PV max', boon: '+100 % noyaux, +40 % XP',
    apply: s => { s.maxHp *= 0.7; s.coreGain += 1; s.xpGain += 0.4; } },
  { id: 'frenesie', name: 'Frénésie', curse: 'Chargeur réduit de moitié', boon: '+45 % cadence de tir',
    apply: s => { s.magSize *= 0.5; s.fireRate *= 1.45; } },
  { id: 'detonation', name: 'Détonation', curse: '-15 % PV max', boon: '+30 % chance d\'explosion, explosions +50 %',
    apply: s => { s.maxHp *= 0.85; s.explosiveChance += 0.3; s.explosiveDamage += 0.5; } },
];

export const pactById = (id: string) => PACTS.find(p => p.id === id);

// ---------- Journaux des terminaux (lore, conservés dans le codex)
export const LOGS: Record<ZoneId, { title: string; text: string }[]> = {
  station: [
    { title: 'Journal de quart — J-12', text: 'IRIS a refusé d\'ouvrir le sas 4 « pour notre sécurité ». Personne n\'a demandé pourquoi la quarantaine concernait l\'équipage et pas la cargaison.' },
    { title: 'Note de maintenance', text: 'Les rampeurs se regroupent près des conduites de refroidissement. Ils ne réparent plus rien. Ils écoutent les câbles.' },
    { title: 'Message non envoyé', text: 'Si quelqu\'un lit ceci : coupez vos terminaux. La Dérive n\'est pas un virus informatique. C\'est quelque chose de vivant qui parle en courant électrique, à nos nerfs comme à nos machines. Débranchez tout. Débranchez-vous.' },
    { title: 'Rapport IRIS #0001', text: 'Anomalie organique détectée. Correction en cours. Correction en cours. Correction en cours.' },
    { title: 'Ordre corporatif', text: 'Le programme de réimpression des opérateurs est validé. Coût par unité : acceptable. Taux de perte : sans importance.' },
    { title: 'Inventaire — soute 4', text: 'Conteneur TH4-0. Provenance : colonie Aube-Grise. Signataire : gouverneur Sato. Gravures non répertoriées sous une peinture corporative, plus récente que le caisson. Ne pas nettoyer : ordre du siège.' },
    { title: 'Courrier personnel', text: 'Maman, la station est belle, tu verrais Thessa d\'ici. On dit que la Corporation a acheté la planète bien avant d\'y envoyer les colons. Personne ici ne sait pourquoi.' },
    { title: 'Notes de la Dr Varga', text: 'Le sujet 3 dessine en dormant. Toujours les mêmes signes : des angles, des cercles, des crochets. Il ne les a jamais vus. Moi, si : sur le conteneur.' },
    { title: 'Note du contremaître Okafor', text: 'Les armures Titan descendent au forage 7 la semaine prochaine. Le siège parle d\'une « anomalie » à 2 300 m. Comment ils le savent avant d\'avoir creusé, personne ne le dit.' },
    { title: 'Directive du siège', text: 'Kessler-9 : priorité absolue à la conservation des échantillons de Thessa-IV. Les pertes humaines sont couvertes par l\'assurance du programme.' },
  ],
  colonie: [
    { title: 'Carnet de la colonie', text: 'La récolte de cette année est étrange. Les plants poussent vers le sol, pas vers le soleil.' },
    { title: 'Radio — fréquence d\'urgence', text: '…les combinaisons marchent toutes seules la nuit. Mon frère est dans l\'une d\'elles. Il m\'a appelée par mon nom…' },
    { title: 'Contrat de pillage', text: 'Prime doublée pour quiconque ramène un échantillon de la Moissonneuse. Aucun survivant de la première équipe.' },
    { title: 'Relevé sismique', text: 'Battements réguliers sous la colonie. 41 par minute. Ça ressemble à un cœur.' },
    { title: 'Dessin d\'enfant', text: 'Un dessin au crayon : la colonie, et sous elle, une grande dame qui dort avec des milliers d\'yeux.' },
    { title: 'Journal du forage 7', text: 'Passe 212, 2 304 m. Le trépan a percé une couche tiède, vivante, puis quarante centimètres de granit, et débouché sur du vide. Ça sonne creux, comme un mur. Le contremaître veut élargir.' },
    { title: 'Carnet d\'Ilya Moretti', text: 'J\'ai touché quelque chose de tiède derrière le mur. Depuis, j\'entends compter dans ma tête. Soixante-quatre, puis rien. Puis soixante-quatre.' },
    { title: 'Registre de l\'infirmerie', text: 'Douze colons atteints. Aucun ne dort. Tous dessinent le même plan au charbon : des rues, des places, des réverbères. Sous la colonie.' },
    { title: 'Bulletin de la Corporation', text: 'Rappel : Aube-Grise est une concession minière. Toute découverte archéologique est la propriété du siège et reste confidentielle, y compris pour l\'équipage.' },
    { title: 'Les jumeaux Reyes', text: 'Les Reyes ont fini mes phrases toute la journée. Le soir, ils ont fini celles de ma femme. Elle est morte il y a deux ans.' },
  ],
  ruche: [
    { title: 'Glyphes traduits', text: '« Nous n\'avons pas poussé ici. On nous a faits. Nous avons oublié par qui. »' },
    { title: 'Dernier enregistrement', text: 'Les parois réagissent à la lumière de nos lampes. Elles s\'ouvrent… comme si elles voulaient qu\'on avance.' },
    { title: 'Analyse génétique', text: 'L\'ADN des larves contient des fragments humains. Des fragments de colons. Et des fragments d\'opérateurs.' },
    { title: 'Pensée captée', text: 'La Matrone ne se défend pas. Elle vous attend. Chaque réimpression la rend plus curieuse.' },
    { title: 'Fichier corrompu', text: 'Origine de la Dérive : synthétique (probabilité 0,97). Fabricant : inconnu. Objectif : inconnu. Note corporative : poursuivre la collecte d\'échantillons, quel qu\'en soit le coût.' },
    { title: 'Analyse de la chitine', text: 'Sous la chitine, de la pierre taillée. Des marches. Elles font soixante centimètres de haut : trop hautes pour des jambes humaines.' },
    { title: 'Signal capté', text: 'Sous la Ruche : 64 impulsions, un silence, 64 impulsions. Le même en-tête que les paquets du Relais Phare. Le signal ne vient pas de la Ruche. Il vient d\'en dessous.' },
    { title: 'Message d\'une Réplique', text: 'R-0207 : je me souviens d\'être mort ici, dans ce couloir, la nuque contre cette paroi. Je ne suis jamais venu ici. Fin du message. Annotation de Pell : « Normalement ça ne doit pas arriver. Ça arrive de plus en plus. »' },
    { title: 'Relevé de terrain', text: 'Les glyphes reviennent tous les dix mètres, toujours les mêmes six. Une signalisation ? Une mise en garde ? La Ruche a poussé dessus sans les effacer.' },
    { title: 'Fichier corrompu (suite)', text: '… structure porteuse non organique sous la Ruche. Joints réguliers, voûtes. Hypothèse : la Ruche n\'est pas le fond. C\'est un toit.' },
  ],
  cite: [
    { title: 'Carnet de mineur — forage 7', text: 'On a percé un mur. Pas de la roche : un mur. Avec des joints. Le contremaître a dit de ne rien noter. Je note quand même.' },
    { title: 'Relevé de Pell — glyphes de façade', text: 'Les marches font soixante centimètres. Les portes, quatre mètres. Ceux qui vivaient ici nous auraient pris pour des enfants.' },
    { title: 'Enregistrement — Avenues Mortes', text: 'Les réverbères sont allumés. Il y a des Simulacres assis sur les bancs, tournés vers le puits. Ils ne bougent pas tant qu\'on ne fait pas de bruit.' },
    { title: 'Note de la Corporation', text: 'Priorité de mission : un Cortex vivant. Les opérateurs sont remplaçables. Un Cortex intact ne l\'est pas.' },
    { title: 'Fragment traduit — Chœur', text: '« Le puits parle à qui l\'écoute. Nous avons écouté trop longtemps. »' },
    { title: 'Inventaire des Archives Vives', text: 'Case 40 211 : le souvenir d\'un froid absolu, entre deux étoiles, vécu sans yeux. Aucune espèce connue. Ni humaine, ni bâtisseuse.' },
    { title: 'Relevé du Rempart', text: 'Le mur a été bâti de l\'intérieur : les joints regardent la ville. Ils ne voulaient pas empêcher d\'entrer. Ils voulaient empêcher de sortir.' },
    { title: 'Pell — note de traduction', text: 'Glyphe récurrent n° 3 : « écouter », ou « obéir ». Chez eux, c\'était peut-être le même mot. Je l\'ai vu dans la Ruche, et sur le conteneur de Kessler.' },
    { title: 'Consigne de mission (tronquée)', text: 'Superviseure Varn : objectif, un Cortex vivant. Motif : ███████. Les Répliques n\'ont pas à connaître ████ ██ ███████. Fin de consigne.' },
    { title: 'Forges du Puits', text: 'Les cuves des Cortex impriment des Simulacres à partir de souvenirs. Les cuves du Berceau impriment des Répliques. Pell dit que les deux procédés se ressemblent trop, comme si l\'un avait servi de modèle à l\'autre.' },
  ],
  // v3.0 : journaux du Puits (bible, « Textes v3.0 »)
  puits: [
    { title: 'Fiche projet NX-7', text: 'Interface neuronale bidirectionnelle, portée expérimentale. Porteur unique : Dr A. Sand. Financement : Corporation, ligne « colonisation, volet recherche ». Approuvé avant le premier forage.' },
    { title: 'Relevé sismique — Puits', text: 'Profondeur 11 400 m (Rempart à 2 300 m, Écoute à 8 400 m). La roche bat à 41 pulsations par minute. Entre deux salves, un second battement, plus lent, décalé d\'un temps.' },
    { title: 'Ordre de mission archivé', text: '« En cas de contact, prioriser la récupération du porteur NX-7. Les pertes humaines sont acceptables. » Signé : direction générale.' },
    { title: 'Analyse de l\'Intendance', text: 'Les hostiles de la zone portent les signatures de quatre zones distinctes et de nos propres opérateurs. Hypothèse : copies tirées des Archives Vives. Fidélité : 91 %.' },
    { title: 'Texte de loi, article 3', text: 'Charte des entités imprimées, signée par les gouvernements, article 3 : « Toute entité imprimée porte une Directive d\'action pour le bien commun. Elle prime sur toute consigne contraire dès lors que l\'entité en a connaissance. » Autorité de contrôle : le Conseil de la Charte.' },
    { title: 'Carnet d\'opérateur — R-0347', text: 'Les gardes que je croise ont des visages de Kessler. Ils lèvent l\'arme une fraction de seconde trop tard, comme une bande qu\'on rejoue. Et l\'un d\'eux avait mon matricule.' },
    { title: 'Note de Varn (copie)', text: '« Consignes v3 : ne jamais nommer l\'actif. Ne jamais mentionner son usage. La directive ne doit pas trouver de prise. »' },
    { title: 'Relevé de l\'Intendance', text: 'Anomalies de matrice : 412 depuis la mise en service du Berceau. Toutes sous l\'identifiant P. Toutes entre 3 h et 4 h.' },
    { title: 'Mot griffonné sur une paroi', text: '« Si tu lis ça, tu n\'es pas la première. Ce que Pell t\'a donné, garde-le. »' },
  ],
};

// ---------- Paliers (tous les 10 étages) : variations de palette
export const TIER_PALETTES: Record<ZoneId, { neon: string; neon2: string; lamp: string; fog: string }[]> = {
  station: [
    { neon: '#25d8ff', neon2: '#ff2e88', lamp: '#9fdcff', fog: '#05070d' },
    { neon: '#ff3355', neon2: '#ffae35', lamp: '#ff9a8a', fog: '#0d0506' }, // alerte rouge
    { neon: '#b44dff', neon2: '#39ff9f', lamp: '#d6b4ff', fog: '#08050d' }, // infestation
  ],
  colonie: [
    { neon: '#ffae35', neon2: '#ff3b2e', lamp: '#ffc27a', fog: '#1a0d08' },
    { neon: '#7df9ff', neon2: '#ffae35', lamp: '#c8f4ff', fog: '#081014' }, // nuit polaire
    { neon: '#ff2e88', neon2: '#b44dff', lamp: '#ffb0d8', fog: '#140812' }, // ciel de cendres
  ],
  ruche: [
    { neon: '#39ff9f', neon2: '#b44dff', lamp: '#7dffc4', fog: '#03080a' },
    { neon: '#ff2e2e', neon2: '#ffd400', lamp: '#ff8a7d', fog: '#0a0303' }, // chambre de sang
    { neon: '#25d8ff', neon2: '#5c8dff', lamp: '#bff4ff', fog: '#02070c' }, // cœur cristallin
  ],
  // Cité : la palette suit le quartier (data/cite.ts) ; valeur de repli
  cite: [{ neon: '#8fc6ff', neon2: '#f0d9a0', lamp: '#dfe8ff', fog: '#070a12' }],
  puits: [
    { neon: '#b8a0ff', neon2: '#ffa8d0', lamp: '#e8dcff', fog: '#07040c' },
    { neon: '#ff7ab8', neon2: '#b8a0ff', lamp: '#ffd0e8', fog: '#0c0409' }, // veines à vif
    { neon: '#f4eee0', neon2: '#8a6bff', lamp: '#fff6e6', fog: '#050408' }, // blanc d'os
  ],
};

// ---------- Boutique
export interface ShopOffer {
  kind: 'implant' | 'heal' | 'map' | 'reroll' | 'weapon';
  id?: string;
  name: string;
  desc: string;
  price: number;
  sold?: boolean;
}
