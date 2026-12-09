// Thèmes de salle : chaque zone propose plusieurs ambiances qui changent l'agencement
// des obstacles, les modèles de piliers et de caisses, les accessoires muraux, le sol,
// la teinte des murs et la couleur de l'éclairage. Casse la répétition entre salles.

export type Layout = 'columns' | 'rows' | 'grid' | 'ring' | 'clusters' | 'sparse' | 'perimeter';
export type PillarModel = 'column' | 'rack' | 'tank' | 'crystal' | 'obelisk' | 'stack' | 'trunk' | 'silo';
export type CrateModel = 'crate' | 'planter' | 'egg' | 'desk' | 'container' | 'barrels' | 'bonepile';
export type PropModel = 'bunk' | 'locker' | 'screens' | 'pipes' | 'plants' | 'bones' | 'shards' | 'cables' | 'glyphs';
export type FloorKind = 'none' | 'grate' | 'hazard' | 'tiles' | 'carpet' | 'moss' | 'acid' | 'sand' | 'plates';
export type CenterKind = 'none' | 'core' | 'holo' | 'pit' | 'beacon';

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

export const ROOM_THEMES: Record<'station' | 'colonie' | 'ruche', RoomTheme[]> = {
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
};

export function themeById(style: keyof typeof ROOM_THEMES, id: string | undefined): RoomTheme | null {
  if (!id) return null;
  return ROOM_THEMES[style].find(t => t.id === id) ?? null;
}
