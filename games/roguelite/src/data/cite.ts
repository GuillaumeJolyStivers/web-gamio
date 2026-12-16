// La Cité Close : quartiers traversés en descendant (un par palier de 5 étages, puis
// le cycle reprend). Chaque quartier impose ses thèmes de salle et sa palette.

export interface Quartier {
  id: string;
  name: string;
  desc: string;
  themes: string[]; // identifiants de ROOM_THEMES.cite
  palette: { neon: string; neon2: string; lamp: string; fog: string; ambient: string };
}

export const QUARTIERS: Quartier[] = [
  {
    id: 'rempart', name: 'Le Rempart',
    desc: 'La brèche du forage 7, tapissée d\'un film vivant : foreuses, câbles et lampes de mineurs devant une maçonnerie vieille de siècles.',
    themes: ['breche', 'chantier', 'rempart'],
    palette: { neon: '#ffcf8a', neon2: '#8fc6ff', lamp: '#ffe2b8', fog: '#0a0907', ambient: '#2a2418' },
  },
  {
    id: 'avenues', name: 'Les Avenues Mortes',
    desc: 'Le quartier d\'habitation : réverbères allumés pour personne, logis figés en pleine journée.',
    themes: ['avenue', 'place', 'logis'],
    palette: { neon: '#8fc6ff', neon2: '#f0d9a0', lamp: '#dfe8ff', fog: '#070a12', ambient: '#1c2638' },
  },
  {
    id: 'archives', name: 'Les Archives Vives',
    desc: 'Les Cortex y rangent les mémoires volées dans des casiers de tissu et de cristal.',
    themes: ['rayonnages', 'lecture', 'cristallerie'],
    palette: { neon: '#bfe0ff', neon2: '#8fc6ff', lamp: '#cfe4ff', fog: '#060a14', ambient: '#1a2440' },
  },
  {
    id: 'forges', name: 'Les Forges du Puits',
    desc: 'Les machines des Bâtisseurs, réparées par les Cortex. Les cuves où naissent les Simulacres.',
    themes: ['forge', 'cuves', 'atelier'],
    palette: { neon: '#f0d9a0', neon2: '#ff9a4a', lamp: '#ffd8a8', fog: '#0c0806', ambient: '#2c2016' },
  },
  {
    id: 'choeur', name: 'Le Chœur',
    desc: 'Le sanctuaire autour du puits central. D\'en bas monte un signal régulier, en 64 impulsions.',
    themes: ['nef', 'margelle', 'reliquaire'],
    palette: { neon: '#dfe8ff', neon2: '#b8a0ff', lamp: '#e4ecff', fog: '#05060e', ambient: '#1e2038' },
  },
];

/** Quartier traversé à un étage donné (1–5 Rempart, 6–10 Avenues, …, puis cycle). */
export const quartierFor = (floor: number): Quartier => QUARTIERS[Math.floor(Math.max(0, floor - 1) / 5) % QUARTIERS.length];
