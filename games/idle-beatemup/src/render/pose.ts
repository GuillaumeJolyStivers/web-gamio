// Outils d'animation procédurale : poses (dictionnaires de nombres), images-clés
// avec courbes d'accélération, et IK à deux os pour les bras.

import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';

export type Pose<K extends string> = Record<K, number>;

export type Ease = 'lin' | 'in' | 'out' | 'io' | 'hold';

export interface Key<K extends string> {
  t: number; // instant normalisé 0..1
  p: Partial<Pose<K>>;
  ease?: Ease; // courbe pour arriver à cette clé
}

export function ease(e: Ease, x: number): number {
  switch (e) {
    case 'in':
      return x * x * x;
    case 'out':
      return 1 - (1 - x) ** 3;
    case 'io':
      return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
    case 'hold':
      return 0;
    default:
      return x;
  }
}

export function lerpPose<K extends string>(a: Pose<K>, b: Pose<K>, t: number, out: Pose<K>): Pose<K> {
  for (const k in a) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}

/** Résout les clés partielles sur une pose de base, une seule fois. */
export function resolveKeys<K extends string>(base: Pose<K>, keys: Key<K>[]): { t: number; p: Pose<K>; ease: Ease }[] {
  return keys.map((k) => ({ t: k.t, p: { ...base, ...k.p } as Pose<K>, ease: k.ease ?? 'io' }));
}

export function sampleKeys<K extends string>(keys: { t: number; p: Pose<K>; ease: Ease }[], t: number, out: Pose<K>): Pose<K> {
  if (t <= keys[0].t) return Object.assign(out, keys[0].p);
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i];
    if (t <= b.t) {
      const a = keys[i - 1];
      const x = (t - a.t) / (b.t - a.t || 1);
      return lerpPose(a.p, b.p, ease(b.ease, x), out);
    }
  }
  return Object.assign(out, keys[keys.length - 1].p);
}

const tmpA = new Vector3();
const tmpB = new Vector3();

/**
 * IK à deux os dans l'espace du parent de l'épaule. L'os pointe vers -Y local,
 * le coude plie autour de Z local. `pole` indique où doit sortir le coude.
 * Écrit le quaternion de l'épaule et l'angle du coude.
 */
export function solveTwoBone(
  shoulder: TransformNode,
  elbow: TransformNode,
  target: Vector3,
  pole: Vector3,
  l1: number,
  l2: number,
  outQ: Quaternion,
): number {
  const s = shoulder.position;
  const toT = target.subtract(s);
  let d = toT.length();
  const dir = d > 1e-5 ? toT.scale(1 / d) : new Vector3(0, -1, 0);
  d = Math.min(Math.max(d, Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-3);
  const a = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  let n = Vector3.Cross(dir, pole);
  if (n.lengthSquared() < 1e-8) n = Vector3.Cross(dir, new Vector3(0, 0, 1));
  n.normalize();
  // Os du bras : `dir` tourné de `a` vers le pôle autour de n.
  const qa = Quaternion.RotationAxis(n, a);
  const u = dir.applyRotationQuaternion(qa);
  const elbowPos = s.add(u.scale(l1));
  const f = target.subtract(elbowPos).normalize();
  // Repère de l'épaule : -Y → u, Z → n.
  const y = u.scale(-1);
  const x = Vector3.Cross(y, n).normalize();
  Quaternion.RotationQuaternionFromAxisToRef(x, y, n, outQ);
  shoulder.rotationQuaternion = outQ;
  // Avant-bras dans le repère de l'épaule.
  const inv = Quaternion.Inverse(outQ);
  tmpA.copyFrom(f);
  tmpA.applyRotationQuaternionToRef(inv, tmpB);
  const beta = Math.atan2(tmpB.x, -tmpB.y);
  elbow.rotation.z = beta;
  return beta;
}
