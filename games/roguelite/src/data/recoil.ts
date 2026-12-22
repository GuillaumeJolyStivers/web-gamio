// Recul des armes (v3.3). Principe : l'arme part vers l'arrière, dans l'axe du canon, puis revient ; le canon ne
// se cabre presque plus. Le calibre se ressent par quatre choses : la course de l'arme, la lenteur de son retour
// (une arme lourde met du temps à revenir en ligne), l'épaule qui encaisse (la vue recule de quelques
// centimètres) et la secousse. Les distances sont en mètres, dans la vue du joueur, pour un seul tir.
import type { WeaponDef } from './classes';

export interface RecoilFeel {
  /** Course de l'arme vers l'arrière au plus fort du coup (m). */
  push: number;
  /** Raideur du retour (rad/s) : 50 = sec et bref, 10 = lourd et lent. */
  snap: number;
  /** Amortissement (1 = aucun rebond). */
  damp: number;
  /** Relevé du canon (rad) : très faible, il donne seulement du poids. */
  rise: number;
  /** Épaule : recul de la vue (m) et raideur de son retour. */
  body: number;
  bodySnap: number;
  /** Secousse de la caméra (0–1) et vibration de la manette (force, ms). */
  shake: number;
  rumble: [number, number];
}

const f = (push: number, snap: number, damp: number, rise: number, body: number, bodySnap: number, shake: number, rumble: [number, number]): RecoilFeel =>
  ({ push, snap, damp, rise, body, bodySnap, shake, rumble });

/** Du plus léger au plus lourd. */
export const RECOIL = {
  // énergie : presque pas de masse projetée
  plasma: f(0.004, 26, 0.9, 0, 0, 20, 0.015, [0.05, 40]),
  arc: f(0.014, 40, 0.6, 0.002, 0.001, 24, 0.03, [0.08, 40]),
  // petits calibres : coups secs, l'arme vibre dans l'axe
  smgLeger: f(0.028, 52, 0.75, 0.004, 0.0015, 26, 0.02, [0.08, 35]),
  minigun: f(0.032, 46, 0.7, 0.003, 0.003, 18, 0.05, [0.16, 50]),
  smgLourd: f(0.05, 40, 0.72, 0.008, 0.003, 24, 0.035, [0.14, 45]),
  // calibres moyens : on sent chaque coup dans l'épaule
  fusil: f(0.056, 33, 0.72, 0.01, 0.008, 22, 0.07, [0.18, 50]),
  flechette: f(0.08, 22, 0.75, 0.014, 0.014, 17, 0.14, [0.32, 80]),
  // gros calibres : un coup, une bourrade, un long retour en ligne
  rail: f(0.13, 12, 0.85, 0.02, 0.045, 10, 0.32, [0.6, 160]),
  pompe: f(0.12, 15, 0.8, 0.034, 0.045, 12, 0.32, [0.6, 140]),
  pompeLourd: f(0.145, 13, 0.8, 0.04, 0.058, 11, 0.38, [0.75, 170]),
  lanceur: f(0.135, 9.5, 0.9, 0.03, 0.065, 8.5, 0.4, [0.8, 200]),
} satisfies Record<string, RecoilFeel>;
export type RecoilId = keyof typeof RECOIL;

const BY_KIND: Partial<Record<WeaponDef['kind'], RecoilId>> = {
  rifle: 'fusil', smg: 'smgLeger', shotgun: 'pompe', rail: 'rail', arc: 'arc', plasma: 'plasma', minigun: 'minigun', launcher: 'lanceur',
};
export const recoilOf = (w: WeaponDef): RecoilFeel => RECOIL[w.feel ?? BY_KIND[w.kind] ?? 'fusil'];

/** Impulsion de vitesse qui donne exactement `peak` au premier sommet d'un ressort amorti (raideur w, amortissement z < 1). */
export function springKick(peak: number, w: number, z: number): number {
  const s = Math.sqrt(1 - z * z);
  return peak * w * Math.exp((z / s) * Math.acos(z));
}
/** Un pas exact par petits sous-pas : stable quelle que soit la cadence d'image. */
export function springStep(s: { x: number; v: number }, w: number, z: number, dt: number) {
  for (let h = Math.min(dt, 0.1); h > 1e-6; ) {
    const st = Math.min(h, 0.004);
    s.v += (-w * w * s.x - 2 * z * w * s.v) * st;
    s.x += s.v * st;
    h -= st;
  }
}
