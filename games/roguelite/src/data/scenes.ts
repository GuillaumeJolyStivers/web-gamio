import type { SceneDef, Step, Vec3 } from '../game/cinematic';
import { STORY_SCENES } from '../game/storyScenes';

// Registre des scènes (v2.0). Les vraies scènes du Berceau arrivent à l'étape 6 ; la scène de
// développement sert à vérifier le moteur (?dev=story, puis __game.playScene('dev:demo')).

export const SCENES: SceneDef[] = [
  {
    id: 'dev:demo',
    title: 'Démonstration du moteur',
    steps: g => {
      const p = g.p.pos;
      const at = (dx: number, dy: number, dz: number): Vec3 => [p.x + dx, p.y + dy, p.z + dz];
      const steps: Step[] = [
        { t: 'bars', on: true },
        { t: 'fade', to: 1, dur: 0.01 },
        { t: 'cam', to: { pos: at(6, 4, 6), look: at(0, 1.2, 0), fov: 55 }, dur: 0.01 },
        { t: 'fade', to: 0, dur: 1 },
        {
          t: 'par',
          steps: [
            { t: 'cam', to: { pos: at(-5, 2.2, 5), look: at(0, 1.4, 0), fov: 50 }, dur: 6, ease: 'lin' },
            { t: 'say', who: 'varn', text: 'Vos constantes sont dans la norme, Réplique. Celles des précédentes l\'étaient aussi.' },
          ],
        },
        { t: 'say', who: 'pell', text: 'Elle veut dire : bienvenue à bord. Enfin, à peu près.' },
        { t: 'sfx', id: 'servo', vol: 0.6 },
        { t: 'say', who: 'varn', text: 'Votre consigne vous sera transmise en salle tactique. Ne posez pas de questions inutiles.' },
        { t: 'fade', to: 1, dur: 0.8 },
        { t: 'fade', to: 0, dur: 0.6 },
        { t: 'bars', on: false },
      ];
      return steps;
    },
  },
];

SCENES.push(...STORY_SCENES);

export const sceneById = (id: string) => SCENES.find(s => s.id === id);
