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
  ],
  colonie: [
    { title: 'Carnet de la colonie', text: 'La récolte de cette année est étrange. Les plants poussent vers le sol, pas vers le soleil.' },
    { title: 'Radio — fréquence d\'urgence', text: '…les combinaisons marchent toutes seules la nuit. Mon frère est dans l\'une d\'elles. Il m\'a appelée par mon nom…' },
    { title: 'Contrat de pillage', text: 'Prime doublée pour quiconque ramène un échantillon de la Moissonneuse. Aucun survivant de la première équipe.' },
    { title: 'Relevé sismique', text: 'Battements réguliers sous la colonie. 41 par minute. Ça ressemble à un cœur.' },
    { title: 'Dessin d\'enfant', text: 'Un dessin au crayon : la colonie, et sous elle, une grande dame qui dort avec des milliers d\'yeux.' },
  ],
  ruche: [
    { title: 'Glyphes traduits', text: '« Nous n\'avons pas poussé ici. On nous a faits. Nous avons oublié par qui. »' },
    { title: 'Dernier enregistrement', text: 'Les parois réagissent à la lumière de nos lampes. Elles s\'ouvrent… comme si elles voulaient qu\'on avance.' },
    { title: 'Analyse génétique', text: 'L\'ADN des larves contient des fragments humains. Des fragments de colons. Et des fragments d\'opérateurs.' },
    { title: 'Pensée captée', text: 'La Matrone ne se défend pas. Elle vous attend. Chaque réimpression la rend plus curieuse.' },
    { title: 'Fichier corrompu', text: 'Origine de la Dérive : synthétique (probabilité 0,97). Fabricant : inconnu. Objectif : inconnu. Note corporative : poursuivre la collecte d\'échantillons, quel qu\'en soit le coût.' },
  ],
  cite: [
    { title: 'Carnet de mineur — forage 7', text: 'On a percé un mur. Pas de la roche : un mur. Avec des joints. Le contremaître a dit de ne rien noter. Je note quand même.' },
    { title: 'Relevé de Pell — glyphes de façade', text: 'Les marches font soixante centimètres. Les portes, quatre mètres. Ceux qui vivaient ici nous auraient pris pour des enfants.' },
    { title: 'Enregistrement — Avenues Mortes', text: 'Les réverbères sont allumés. Il y a des Simulacres assis sur les bancs, tournés vers le puits. Ils ne bougent pas tant qu\'on ne fait pas de bruit.' },
    { title: 'Note de la Corporation', text: 'Priorité de mission : un Cortex vivant. Les opérateurs sont remplaçables. Un Cortex intact ne l\'est pas.' },
    { title: 'Fragment traduit — Chœur', text: '« Le puits parle à qui l\'écoute. Nous avons écouté trop longtemps. »' },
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
