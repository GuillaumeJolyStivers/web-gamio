import type { MapDef } from '../map';

const INDOOR = { indoor: true, ambient: { color: '#120a1c', dark: 0.5 }, fog: 0, clouds: 0, music: 'interieur' } as const;

/** Chez Grand-mère Brunelle (maison au toit rouge). */
export const MAISON_BRUNELLE: MapDef = {
  ...INDOOR,
  id: 'maison_brunelle',
  name: 'Chez Grand-mère Brunelle',
  seed: 501,
  rows: [
    'XXXXXXXXXXX',
    'XXXXXXXXXXX',
    'XS,,,h,,,BX',
    'X,,,,,,,,,X',
    'X,,uuuuu,,X',
    'X,cuutuuc,X',
    'X,,uuuuu1,X',
    'Xp,,,@,,,oX',
    'XXXXX_XXXXX',
  ],
  npcs: { '1': { speaker: 'brunelle', dialogue: 'brunelle', facing: 'left' } },
  doorExit: { to: 'vieillemeche', spawn: 'door:A' },
};

/** Chez Odon le scribe (maison au toit bleu) : une bibliothèque qui déborde. */
export const MAISON_ODON: MapDef = {
  ...INDOOR,
  id: 'maison_odon',
  name: 'Chez Odon le scribe',
  seed: 502,
  rows: [
    'XXXXXXXXXXXX',
    'XXXXXXXXXXXX',
    'XS,S,S,,S,SX',
    'X,,,,,,,,,,X',
    'X,,uuuuuu,,X',
    'X,,uuctu1,,X',
    'X,,uuuuuu,xX',
    'Xp,,,,,@,,oX',
    'XXXXXXX_XXXX',
  ],
  npcs: { '1': { speaker: 'odon', dialogue: 'odon', facing: 'left' } },
  doorExit: { to: 'vieillemeche', spawn: 'door:B' },
};

/** Échoppe de la Mèche (maison au toit vert) : la boutique de Maître Tobiel. */
export const ECHOPPE: MapDef = {
  ...INDOOR,
  id: 'echoppe',
  name: 'Échoppe de la Mèche',
  seed: 503,
  rows: [
    'XXXXXXXXXXX',
    'XXXXXXXXXXX',
    'XSoSx,,SxSX',
    'X,,,,1,,,,X',
    'X,,,,t,,,,X',
    'Xo,,,,,,,pX',
    'X,,uuuuu,,X',
    'Xx,uu@uu,oX',
    'XXXXX_XXXXX',
  ],
  npcs: { '1': { speaker: 'tobiel', dialogue: 'tobiel', facing: 'down' } },
  doorExit: { to: 'vieillemeche', spawn: 'door:C' },
};
