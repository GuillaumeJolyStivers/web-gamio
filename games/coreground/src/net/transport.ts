// Point d'entrée du futur multijoueur. Chaque joueur envoie ses entrées par tick ;
// la simulation locale les rejoue. Pour la version 1 (solo), LocalTransport
// ne fait rien : il n'y a pas de joueur distant.
//
// Plan pour le pair-à-pair WebRTC : DataChannel non fiable, entrées quantifiées
// (4 octets par tick), prédiction locale + retour arrière (rollback) à partir de
// Simulation.snapshot()/restore() quand une entrée distante arrive en retard.

import type { InputFrame } from '../sim/types';

export interface RemoteInput {
  playerId: number;
  tick: number;
  input: InputFrame;
}

export interface Transport {
  /** Envoie l'entrée du joueur local pour un tick. */
  sendInput(tick: number, input: InputFrame): void;
  /** Récupère les entrées distantes reçues depuis le dernier appel. */
  drainRemoteInputs(): RemoteInput[];
}

export class LocalTransport implements Transport {
  sendInput(_tick: number, _input: InputFrame): void {}
  drainRemoteInputs(): RemoteInput[] {
    return [];
  }
}
