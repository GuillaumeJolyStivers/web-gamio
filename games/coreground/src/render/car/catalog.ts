// Apparence de chaque voiture du catalogue (sim/cars.ts).

import { BASTION_DESIGN, COUPE_DESIGN, LUMEN_DESIGN, PULSE_DESIGN, type CarDesign } from './design';

export const CAR_DESIGNS: Record<string, CarDesign> = {
  sora: COUPE_DESIGN,
  bastion: BASTION_DESIGN,
  pulse: PULSE_DESIGN,
  lumen: LUMEN_DESIGN,
};

export function designById(id: string): CarDesign {
  return CAR_DESIGNS[id] ?? COUPE_DESIGN;
}
