import { type CharSpec, CLASS_SPECS } from '../gfx/characters';

/** Personnage qui parle : nom affiché, apparence (sprite + portrait), voix synthétisée. */
export interface Speaker {
  name: string;
  spec: CharSpec;
  /** Hauteur de base des « bips » de voix, en Hz. */
  voice: number;
}

export const HERO_NAME = 'Bram';

export const SPEAKERS: Record<string, Speaker> = {
  hero: { name: HERO_NAME, spec: CLASS_SPECS.veilleur, voice: 170 },
  sarn: { name: 'Sarn', spec: CLASS_SPECS.lamevent, voice: 210 },
  ilore: { name: 'Ilore', spec: CLASS_SPECS.tisseuse, voice: 330 },
  vesperin: { name: 'Vesperin', spec: CLASS_SPECS.chantebrume, voice: 150 },
  faline: {
    name: 'Mère Faline',
    voice: 300,
    spec: { skin: '#e2ab86', hair: '#cfd0da', hairStyle: 'long', top: '#8a6a9c', bottom: '#5a4a6a', boots: '#4a3a3a', accent: '#d8a63a', robe: true, seed: 21 },
  },
  pipo: {
    name: 'Pipo',
    voice: 420,
    spec: { skin: '#f0c49c', hair: '#e8c050', hairStyle: 'short', top: '#d86a3a', bottom: '#4b5a8a', boots: '#5a3a2a', accent: '#8a5a34', seed: 22 },
  },
  brunelle: {
    name: 'Grand-mère Brunelle',
    voice: 280,
    spec: { skin: '#d9a07c', hair: '#ecebf2', hairStyle: 'short', top: '#6a8a5c', bottom: '#4a5a40', boots: '#4a3626', accent: '#c9a24a', robe: true, seed: 23 },
  },
  odon: {
    name: 'Odon le scribe',
    voice: 130,
    spec: { skin: '#c98f6c', hair: '#3a2a20', hairStyle: 'short', top: '#4a5a7a', bottom: '#3a3a50', boots: '#2e2638', accent: '#c9a24a', robe: true, seed: 24 },
  },
  tobiel: {
    name: 'Maître Tobiel',
    voice: 160,
    spec: { skin: '#e8b48c', hair: '#8a5a34', hairStyle: 'short', top: '#a8473f', bottom: '#4b3a2e', boots: '#3a2a22', accent: '#d8a63a', seed: 26 },
  },
  orrin: {
    name: 'Orrin',
    voice: 190,
    spec: { skin: '#e0a882', hair: '#7a5a30', hairStyle: 'hood', top: '#8a6a3c', bottom: '#4b3a2e', boots: '#3a2a22', accent: '#c9a24a', cape: '#6a4a2a', seed: 25 },
  },
  gus: {
    name: 'Gus le pêcheur',
    voice: 140,
    spec: { skin: '#c98f6c', hair: '#5a5a5a', hairStyle: 'hood', top: '#4a6a5a', bottom: '#3a4a3a', boots: '#2e3a2e', accent: '#c9a24a', cape: '#5a6a4a', seed: 31 },
  },
  nella: {
    name: 'Nella',
    voice: 360,
    spec: { skin: '#e8b48c', hair: '#3a2a1a', hairStyle: 'ponytail', top: '#8aa05a', bottom: '#5a4a3a', boots: '#4a3a2a', accent: '#d8c070', scarf: '#c05a5a', seed: 32 },
  },
  margolle: {
    name: 'Margolle l’aubergiste',
    voice: 240,
    spec: { skin: '#e0a882', hair: '#a84a2a', hairStyle: 'long', top: '#7a4a3a', bottom: '#4a3a2e', boots: '#3a2a22', accent: '#e8d8a0', robe: true, broad: true, seed: 33 },
  },
  salome: {
    name: 'Salomé',
    voice: 310,
    spec: { skin: '#f0c49c', hair: '#e8e0c8', hairStyle: 'ponytail', top: '#3f6b8c', bottom: '#4a4a5a', boots: '#3a3a3a', accent: '#d8a63a', seed: 34 },
  },
  ancien: {
    name: 'Le vieux Tamar',
    voice: 120,
    spec: { skin: '#b88060', hair: '#e8e8ee', hairStyle: 'short', top: '#5a5a7a', bottom: '#3a3a4a', boots: '#2e2e38', accent: '#a8a8b8', robe: true, seed: 35 },
  },
  maelle: {
    name: 'Maëlle, gardienne du phare',
    voice: 290,
    spec: { skin: '#d9a07c', hair: '#2a2a3a', hairStyle: 'long', top: '#a85a3f', bottom: '#3a3a4a', boots: '#2e2626', accent: '#ffd27a', cape: '#3a4a6a', seed: 36 },
  },
  passeur: {
    name: 'Le passeur',
    voice: 110,
    spec: { skin: '#c49070', hair: '#4a4a4a', hairStyle: 'hood', top: '#3a4a5a', bottom: '#2e3a4a', boots: '#2a2a2a', accent: '#8a8a9a', cape: '#2a3a4a', broad: true, seed: 37 },
  },
  mousse: {
    name: 'Le petit mousse',
    voice: 440,
    spec: { skin: '#f0c49c', hair: '#c49a4a', hairStyle: 'short', top: '#e8e8f0', bottom: '#3f6b8c', boots: '#4a3a2a', accent: '#c05a5a', scarf: '#3f6b8c', seed: 38 },
  },
};
