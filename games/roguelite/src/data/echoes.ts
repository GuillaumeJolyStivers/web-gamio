import type { ZoneId } from './zones';

// Échos de la Dérive (v2.0). Le catalogue complet (6 à 8 par zone) arrive à l'étape 5 ;
// l'écho de développement sert à vérifier le système (?dev=story, puis __game.spawnEcho('dev:quarantaine')).

export interface EchoFigure {
  x: number;
  z: number;
  ry?: number;
  scale?: number;
  pose?: 'stand' | 'kneel' | 'fallen';
}

export interface EchoDef {
  id: string;
  zone: ZoneId | 'cite';
  title: string;
  /** Silhouettes holographiques, relatives au point de pose. */
  figures: EchoFigure[];
  /** Le souvenir rejoué (sous-titres non bloquants). */
  lines: { who: string; text: string }[];
  color?: string;
  /** Distance de déclenchement (m). */
  radius?: number;
}

export const ECHOES: EchoDef[] = [
  {
    id: 'dev:quarantaine',
    zone: 'station',
    title: 'Le vote de la quarantaine',
    figures: [
      { x: -0.8, z: 0, ry: 0.5 },
      { x: 0.8, z: 0.2, ry: -0.6 },
      { x: 0, z: -1, ry: 0, pose: 'kneel' },
    ],
    lines: [
      { who: 'Officier de quart', text: 'IRIS propose la quarantaine du pont C. On vote.' },
      { who: 'Technicienne', text: 'Le pont C, c\'est nous. Elle nous enferme avec la cargaison.' },
      { who: 'Officier de quart', text: 'Elle dit que c\'est pour notre sécurité. Qui est pour ?' },
    ],
  },
];
