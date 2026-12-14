import { buildEnemyModel } from '../enemyModels';
import { zoneById } from '../../data/zones';
import type { EnemyKind } from '../../world/levelgen';

/**
 * Banc de capture des modèles de la Cité (outil de développement, non importé par le jeu).
 * Reproduit l'animation de enemies.ts : jambes et bras en rotation x, spinners en z.
 */
export function previewCite(kind: EnemyKind, elite = false, bossModel?: string, opts: { walk?: number; windup?: boolean; charge?: number } = {}) {
  const m = buildEnemyModel(kind, zoneById('cite'), elite, bossModel);
  const speed = opts.walk ?? 2;
  const glow = m.glowMat.color.clone();
  return {
    root: m.root,
    update(t: number, dt: number) {
      const walk = t * (4 + speed * 2);
      m.legs.forEach((l, k) => {
        if (kind === 'flyer') l.rotation.x = Math.PI + Math.sin(t * 4 + k) * 0.3;
        else l.rotation.x = Math.sin(walk + (k % 2) * Math.PI) * Math.min(0.7, speed * 0.15);
      });
      for (const s of m.spinners) s.rotation.z += dt * (kind === 'boss' ? 1.5 : 4);
      m.arms.forEach(a => (a.rotation.x = -(opts.windup ? 1 : 0) * 0.8 + Math.sin(t * 2) * 0.05));
      m.glowMat.color.copy(glow).multiplyScalar(0.55 + 0.45 * (opts.charge ?? 0.3));
    },
  };
}
