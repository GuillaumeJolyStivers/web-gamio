// Matières de Noé : le matériau du héros (hero-matiere.ts) plus un second greffon qui
// tisse le pied-de-poule du pantalon dans le shader (aucune texture, net de près,
// fondu en bleu-gris de loin). Et la palette du personnage.

import type { Scene } from '@babylonjs/core/scene';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { MaterialPluginBase } from '@babylonjs/core/Materials/materialPluginBase';
import { materiauHeros } from './hero-matiere';

export const PEAU = '#cd9068';
export const POIL = '#1d171f';

/** Couleurs que le Vestiaire pourra changer. */
export interface NoeLook {
  veste: string;
  manchettes: string;
  col: string;
  pantalon: string;
  harnais: string;
  semelle: string;
  coiffure: 'chignon' | 'queue';
  /** Couleur du calot, ou '' sans calot. */
  calot: string;
  /** Couleur du rouleau à couteaux en bandoulière, ou ''. */
  rouleau: string;
  /** Couleur du tablier ciré, ou ''. */
  tablier: string;
  /** Bretelles en cordage plutôt qu'en cuir. */
  cordage: boolean;
  /** Manches en nacre (la virole garde la couleur de la famille). */
  nacre: boolean;
  /** Lames damassées. */
  damas: boolean;
}

export const NOE_LOOK: NoeLook = {
  veste: '#2f5fc4',
  manchettes: '#f2c12e',
  col: '#f1e6cf',
  pantalon: '#e9edf2',
  harnais: '#c97a2b',
  semelle: '#f2b41e',
  coiffure: 'chignon',
  calot: '',
  rouleau: '',
  tablier: '',
  cordage: false,
  nacre: false,
  damas: false,
};

/** Manches des couteaux : la couleur dit la famille. */
export const MANCHES = {
  eminceur: '#d9402c',
  petit: '#f2c12e',
  filet: '#35b7cf',
  pain: '#c4843c',
  desosseur: '#63ad39',
  outil: '#2e2a30',
};

/** Côté d'un motif du pied-de-poule (unités du monde). */
const MAILLE = 0.064;

class GreffonTissu extends MaterialPluginBase {
  constructor(material: StandardMaterial) {
    super(material, 'TissuNoe', 210);
    this._enable(true);
  }

  override getClassName(): string {
    return 'GreffonTissu';
  }

  override getAttributes(attributes: string[]): void {
    attributes.push('motif');
  }

  override getCustomCode(shaderType: string): { [point: string]: string } | null {
    if (shaderType === 'vertex') {
      return {
        CUSTOM_VERTEX_DEFINITIONS: 'attribute vec3 motif;\nvarying vec3 vMotif;',
        CUSTOM_VERTEX_MAIN_END: 'vMotif = motif;',
      };
    }
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `
varying vec3 vMotif;
// Sergé 2/2 sur une chaîne et une trame 4 fils bleus, 4 fils blancs : le pied-de-poule.
float piedDePoule(vec2 p) {
  vec2 c = floor(fract(p) * 8.0);
  float serge = step(mod(c.x + c.y, 4.0), 1.5);
  return mix(step(c.y, 3.5), step(c.x, 3.5), serge);
}
`,
      CUSTOM_FRAGMENT_BEFORE_LIGHTS: `
if (vMotif.z > 0.5) {
  vec2 p = vMotif.xy / ${MAILLE.toFixed(4)};
  vec2 d = fwidth(p) * 0.33;
  float fonce = 0.0;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) fonce += piedDePoule(p + d * vec2(float(i), float(j)));
  fonce /= 9.0;
  float loin = smoothstep(0.10, 0.28, max(d.x, d.y));
  fonce = mix(fonce, 0.55, loin);
  baseColor.rgb *= mix(vec3(1.0), vec3(0.17, 0.22, 0.40), fonce);
}
`,
    };
  }
}

export function materiauNoe(scene: Scene): StandardMaterial {
  const m = materiauHeros(scene, 'noeMat');
  new GreffonTissu(m);
  return m;
}
