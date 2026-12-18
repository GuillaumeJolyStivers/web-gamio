// Thèmes de salle : chaque zone propose plusieurs ambiances qui changent l'agencement
// des obstacles, les modèles de piliers et de caisses, les accessoires muraux, le sol,
// la teinte des murs et la couleur de l'éclairage. Casse la répétition entre salles.

export type Layout = 'columns' | 'rows' | 'grid' | 'ring' | 'clusters' | 'sparse' | 'perimeter' | 'terraces';
export type PillarModel = 'column' | 'rack' | 'tank' | 'crystal' | 'obelisk' | 'stack' | 'trunk' | 'silo' | 'colonnade' | 'lamppost' | 'shelves' | 'statue';
export type CrateModel = 'crate' | 'planter' | 'egg' | 'desk' | 'container' | 'barrels' | 'bonepile' | 'blocks' | 'drillrig' | 'altar' | 'terrace';
export type PropModel = 'bunk' | 'locker' | 'screens' | 'pipes' | 'plants' | 'bones' | 'shards' | 'cables' | 'glyphs' | 'niches' | 'frieze' | 'minerlamps';
export type FloorKind = 'none' | 'grate' | 'hazard' | 'tiles' | 'carpet' | 'moss' | 'acid' | 'sand' | 'plates' | 'paving';
export type CenterKind = 'none' | 'core' | 'holo' | 'pit' | 'beacon' | 'well';

export interface RoomTheme {
  id: string;
  name: string;
  layout: Layout;
  pillar: PillarModel;
  crate: CrateModel;
  props: PropModel[];
  floor: FloorKind;
  center: CenterKind;
  light: string; // couleur des lampes de la salle
  tint: string; // teinte multiplicative des murs voisins
  accent: string; // éléments lumineux des accessoires
  weight: number;
  /** Lieu du massacre : sang et cadavres en abondance (cantines, salles de contrôle). */
  gore?: boolean;
}

export const ROOM_THEMES: Record<'station' | 'colonie' | 'ruche' | 'cite' | 'puits', RoomTheme[]> = {
  station: [
    { id: 'baie', name: 'Baie de maintenance', layout: 'clusters', pillar: 'stack', crate: 'crate', props: ['locker', 'cables'], floor: 'hazard', center: 'none', light: '#dfe9ff', tint: '#ffffff', accent: '#ffb020', weight: 3 },
    { id: 'serveurs', name: 'Salle des serveurs', layout: 'rows', pillar: 'rack', crate: 'desk', props: ['screens', 'cables'], floor: 'grate', center: 'holo', light: '#4fd1ff', tint: '#a9c8ff', accent: '#25d8ff', weight: 3 },
    { id: 'reacteur', name: 'Cœur du réacteur', layout: 'ring', pillar: 'tank', crate: 'barrels', props: ['pipes'], floor: 'plates', center: 'core', light: '#ff9a3c', tint: '#ffc9a0', accent: '#ff7a1a', weight: 2 },
    { id: 'hydro', name: 'Hydroponie', layout: 'grid', pillar: 'column', crate: 'planter', props: ['plants', 'pipes'], floor: 'tiles', center: 'none', light: '#a6ffb0', tint: '#c4f0cf', accent: '#39ff9f', weight: 2 },
    { id: 'quartiers', name: 'Quartiers d\'équipage', layout: 'sparse', pillar: 'column', crate: 'desk', props: ['bunk', 'locker'], floor: 'carpet', center: 'none', light: '#ffd39a', tint: '#ffe2c4', accent: '#ff2e88', weight: 2 },
    { id: 'cantine', name: 'Réfectoire', layout: 'grid', pillar: 'column', crate: 'desk', props: ['locker', 'screens'], floor: 'tiles', center: 'none', light: '#ffe6c0', tint: '#f0e2d0', accent: '#ff5a3c', weight: 2, gore: true },
    { id: 'controle', name: 'Salle de contrôle', layout: 'perimeter', pillar: 'rack', crate: 'desk', props: ['screens', 'cables'], floor: 'grate', center: 'holo', light: '#9fd8ff', tint: '#c0d6ff', accent: '#ff3355', weight: 2, gore: true },
    { id: 'labo', name: 'Laboratoire', layout: 'perimeter', pillar: 'tank', crate: 'desk', props: ['screens'], floor: 'tiles', center: 'holo', light: '#c9a0ff', tint: '#dccbff', accent: '#b44dff', weight: 2 },
  ],
  colonie: [
    { id: 'depot', name: 'Dépôt de fret', layout: 'clusters', pillar: 'stack', crate: 'container', props: ['cables'], floor: 'hazard', center: 'none', light: '#ffc27a', tint: '#ffffff', accent: '#ffae35', weight: 3 },
    { id: 'serre', name: 'Serre effondrée', layout: 'grid', pillar: 'trunk', crate: 'planter', props: ['plants'], floor: 'moss', center: 'none', light: '#d8ff8a', tint: '#d6e6b0', accent: '#9dff5a', weight: 2 },
    { id: 'raffinerie', name: 'Raffinerie', layout: 'perimeter', pillar: 'silo', crate: 'barrels', props: ['pipes'], floor: 'plates', center: 'beacon', light: '#ff7a4a', tint: '#ffb08a', accent: '#ff3b2e', weight: 2 },
    { id: 'mess', name: 'Cantine de la colonie', layout: 'grid', pillar: 'column', crate: 'desk', props: ['locker', 'screens'], floor: 'carpet', center: 'none', light: '#ffd08a', tint: '#ffe0c0', accent: '#ff7b2e', weight: 2, gore: true },
    { id: 'habitat', name: 'Module d\'habitation', layout: 'sparse', pillar: 'column', crate: 'desk', props: ['bunk', 'locker'], floor: 'carpet', center: 'none', light: '#ffe0b0', tint: '#ffe8d0', accent: '#ffd400', weight: 2 },
    { id: 'garage', name: 'Garage des foreuses', layout: 'columns', pillar: 'stack', crate: 'crate', props: ['cables', 'locker'], floor: 'sand', center: 'none', light: '#f2f2ff', tint: '#e6e0d8', accent: '#ffae35', weight: 2 },
    { id: 'radio', name: 'Station radio', layout: 'ring', pillar: 'rack', crate: 'desk', props: ['screens'], floor: 'grate', center: 'holo', light: '#7ad8ff', tint: '#c8d8e8', accent: '#25d8ff', weight: 2 },
  ],
  ruche: [
    { id: 'couvoir', name: 'Couvoir', layout: 'clusters', pillar: 'trunk', crate: 'egg', props: ['shards'], floor: 'moss', center: 'none', light: '#ff7ad8', tint: '#e6b8d8', accent: '#ff4fd8', weight: 3 },
    { id: 'cristaux', name: 'Nid de cristal', layout: 'columns', pillar: 'crystal', crate: 'bonepile', props: ['shards'], floor: 'none', center: 'none', light: '#7ae8ff', tint: '#a8d8ff', accent: '#4fd1ff', weight: 3 },
    { id: 'fosse', name: 'Fosse acide', layout: 'perimeter', pillar: 'trunk', crate: 'egg', props: ['plants'], floor: 'acid', center: 'pit', light: '#b8ff4a', tint: '#c8f0a0', accent: '#9dff2a', weight: 2 },
    { id: 'ossuaire', name: 'Ossuaire', layout: 'sparse', pillar: 'obelisk', crate: 'bonepile', props: ['bones'], floor: 'none', center: 'none', light: '#ffe8c8', tint: '#e8dccb', accent: '#ffd400', weight: 2 },
    { id: 'temple', name: 'Ruines anciennes', layout: 'ring', pillar: 'obelisk', crate: 'crate', props: ['glyphs'], floor: 'plates', center: 'beacon', light: '#b48cff', tint: '#c8b8ff', accent: '#b44dff', weight: 2 },
    { id: 'racines', name: 'Réseau racinaire', layout: 'rows', pillar: 'trunk', crate: 'egg', props: ['plants', 'shards'], floor: 'moss', center: 'none', light: '#7dffc4', tint: '#b8e8cc', accent: '#39ff9f', weight: 2 },
  ],
  // Cité Close : thèmes regroupés par quartier (voir data/cite.ts), proportions bâtisseuses
  cite: [
    // Le Rempart (1–5) : la brèche et le chantier du forage 7 dans la maçonnerie vieille de siècles
    { id: 'breche', name: 'La brèche', layout: 'clusters', pillar: 'colonnade', crate: 'drillrig', props: ['minerlamps', 'cables'], floor: 'sand', center: 'none', light: '#ffd9a0', tint: '#f0e4cc', accent: '#ffae35', weight: 3 },
    { id: 'chantier', name: 'Chantier abandonné', layout: 'rows', pillar: 'stack', crate: 'blocks', props: ['minerlamps'], floor: 'paving', center: 'none', light: '#ffe8c0', tint: '#e8dcc8', accent: '#ffcf5a', weight: 2, gore: true },
    { id: 'rempart', name: 'Chemin de ronde', layout: 'terraces', pillar: 'colonnade', crate: 'terrace', props: ['frieze'], floor: 'paving', center: 'none', light: '#dfe8ff', tint: '#ffffff', accent: '#8fc6ff', weight: 2 },
    // Les Avenues Mortes (6–10) : habitations figées, réverbères allumés
    { id: 'avenue', name: 'Avenue des réverbères', layout: 'columns', pillar: 'lamppost', crate: 'altar', props: ['frieze'], floor: 'paving', center: 'none', light: '#dfe8ff', tint: '#ffffff', accent: '#dfe8ff', weight: 3 },
    { id: 'place', name: 'Grande place', layout: 'ring', pillar: 'statue', crate: 'blocks', props: ['frieze'], floor: 'paving', center: 'well', light: '#e8f0ff', tint: '#f4f0e6', accent: '#8fc6ff', weight: 2 },
    { id: 'logis', name: 'Logis figés', layout: 'terraces', pillar: 'colonnade', crate: 'terrace', props: ['niches', 'frieze'], floor: 'paving', center: 'none', light: '#f0d9a0', tint: '#f0e6d0', accent: '#f0d9a0', weight: 2 },
    // Les Archives Vives (11–15) : casiers de tissu et de cristal, mémoires volées
    { id: 'rayonnages', name: 'Rayonnages de mémoires', layout: 'rows', pillar: 'shelves', crate: 'altar', props: ['niches'], floor: 'paving', center: 'none', light: '#b8dcff', tint: '#dce8ff', accent: '#8fc6ff', weight: 3 },
    { id: 'lecture', name: 'Salle de lecture', layout: 'grid', pillar: 'shelves', crate: 'altar', props: ['glyphs', 'niches'], floor: 'carpet', center: 'holo', light: '#cfe4ff', tint: '#e4ecff', accent: '#dfe8ff', weight: 2 },
    { id: 'cristallerie', name: 'Cristallerie', layout: 'columns', pillar: 'crystal', crate: 'bonepile', props: ['shards'], floor: 'none', center: 'none', light: '#eaf4ff', tint: '#d8e8ff', accent: '#eaf4ff', weight: 2 },
    // Les Forges du Puits (16–20) : machines réparées par les Cortex, cuves à Simulacres
    { id: 'forge', name: 'Forge bâtisseuse', layout: 'perimeter', pillar: 'silo', crate: 'blocks', props: ['pipes', 'cables'], floor: 'plates', center: 'core', light: '#ffc890', tint: '#f0d8c0', accent: '#f0d9a0', weight: 3 },
    { id: 'cuves', name: 'Cuves à Simulacres', layout: 'grid', pillar: 'tank', crate: 'egg', props: ['cables'], floor: 'grate', center: 'none', light: '#cfe8ff', tint: '#dce4f0', accent: '#8fc6ff', weight: 2, gore: true },
    { id: 'atelier', name: 'Atelier des maçons', layout: 'terraces', pillar: 'statue', crate: 'terrace', props: ['frieze', 'pipes'], floor: 'paving', center: 'none', light: '#ffe0b0', tint: '#f0e4cc', accent: '#ffae35', weight: 2 },
    // Le Chœur (21–25) : sanctuaire autour du puits central
    { id: 'nef', name: 'Nef du Chœur', layout: 'terraces', pillar: 'colonnade', crate: 'terrace', props: ['glyphs', 'frieze'], floor: 'carpet', center: 'none', light: '#dfe8ff', tint: '#e8ecff', accent: '#8fc6ff', weight: 3 },
    { id: 'margelle', name: 'Margelle du puits', layout: 'ring', pillar: 'obelisk', crate: 'altar', props: ['glyphs'], floor: 'paving', center: 'well', light: '#bcd8ff', tint: '#dce6ff', accent: '#dfe8ff', weight: 2 },
    { id: 'reliquaire', name: 'Reliquaire', layout: 'sparse', pillar: 'statue', crate: 'bonepile', props: ['niches', 'shards'], floor: 'paving', center: 'beacon', light: '#f0d9a0', tint: '#f0e8d8', accent: '#f0d9a0', weight: 2 },
  ],
  // v3.0 — Le Puits : galeries de tissu et de cristal noir, et fragments de mémoire matérialisés
  // (une coursive de Kessler-9, une rue d'Aube-Grise, une cuve du Berceau…), figés dans la roche
  puits: [
    { id: 'nervure', name: 'Galerie nervurée', layout: 'clusters', pillar: 'trunk', crate: 'bonepile', props: ['cables'], floor: 'moss', center: 'none', light: '#c8b4ff', tint: '#d8c8ff', accent: '#b8a0ff', weight: 3 },
    { id: 'cristal', name: 'Cristallerie noire', layout: 'columns', pillar: 'crystal', crate: 'egg', props: ['shards'], floor: 'none', center: 'none', light: '#e8dcff', tint: '#c8c0e0', accent: '#b8a0ff', weight: 2 },
    { id: 'faisceau', name: 'Faisceau de câbles', layout: 'rows', pillar: 'trunk', crate: 'altar', props: ['cables', 'pipes'], floor: 'none', center: 'none', light: '#ffb8dc', tint: '#e8c8dc', accent: '#ffa8d0', weight: 2 },
    { id: 'margelle', name: 'Margelle intérieure', layout: 'ring', pillar: 'obelisk', crate: 'altar', props: ['glyphs'], floor: 'paving', center: 'well', light: '#d0c0ff', tint: '#dcd4f0', accent: '#b8a0ff', weight: 2 },
    { id: 'lu-coursive', name: 'Coursive de Kessler-9 (lue)', layout: 'perimeter', pillar: 'rack', crate: 'crate', props: ['screens', 'cables'], floor: 'grate', center: 'holo', light: '#c0d0ff', tint: '#c8d0f0', accent: '#25d8ff', weight: 2 },
    { id: 'lu-rue', name: 'Rue d\'Aube-Grise (lue)', layout: 'sparse', pillar: 'silo', crate: 'barrels', props: ['minerlamps'], floor: 'sand', center: 'none', light: '#ffc8a0', tint: '#e8d0c8', accent: '#ffae35', weight: 2, gore: true },
    { id: 'lu-ruche', name: 'Galerie de la Ruche (lue)', layout: 'clusters', pillar: 'trunk', crate: 'egg', props: ['plants', 'bones'], floor: 'acid', center: 'pit', light: '#a8ffd8', tint: '#c0e0d8', accent: '#39ff9f', weight: 1 },
    { id: 'lu-cuve', name: 'Cuves du Berceau (lues)', layout: 'grid', pillar: 'tank', crate: 'desk', props: ['screens'], floor: 'tiles', center: 'none', light: '#dcd0ff', tint: '#e0d8f0', accent: '#b8a0ff', weight: 2, gore: true },
  ],
};

export function themeById(style: keyof typeof ROOM_THEMES, id: string | undefined): RoomTheme | null {
  if (!id) return null;
  return ROOM_THEMES[style].find(t => t.id === id) ?? null;
}
