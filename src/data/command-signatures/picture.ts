import type { CommandSignature } from './types.js'
import { everywhere, everywhereRange } from './types.js'

/**
 * Picture commands. ErasePicture is already recorded with the screen commands.
 */
export const PICTURE_SIGNATURES: readonly CommandSignature[] = [
  {
    code: 11110,
    name: 'ShowPicture',
    minParams: 14,
    params: [
      {
        name: 'pictureId',
        type: 'range',
        ranges: everywhereRange(1, 1000),
        active: (parameters) => parameters.length < 18 || (parameters[17] & 1) === 0,
      },
      {
        name: 'positionMode',
        type: 'enum',
        domains: { rpg_rt_2k: [0, 1], rpg_rt_2k3: [0, 1], easyrpg: [0, 1] },
      },
      {
        name: 'x',
        type: 'int',
      },
      {
        name: 'y',
        type: 'int',
      },
      { name: 'fixedToMap', type: 'bool',  },
      {
        name: 'magnifyWidth',
        type: 'range',
        ranges: everywhereRange(0, 2000),
        active: (parameters) => parameters.length <= 16 || (parameters[20] ?? 0) === 0,
      },
      {
        name: 'topTransparency',
        type: 'range',
        ranges: everywhereRange(0, 100),
        active: (parameters) => parameters.length <= 16 || (parameters[21] ?? 0) === 0,
      },
      { name: 'useTransparentColor', type: 'bool',  },
      { name: 'red', type: 'int',  },
      { name: 'green', type: 'int',  },
      { name: 'blue', type: 'int',  },
      { name: 'saturation', type: 'int',  },
      {
        name: 'effectMode',
        type: 'enum',
        domains: { rpg_rt_2k: [0, 1, 2], rpg_rt_2k3: [0, 1, 2], easyrpg: [0, 1, 2], maniacs: [0, 1, 2, 3] },
      },
      {
        name: 'effectPower',
        type: 'int',
        active: (parameters) => parameters[12] !== 0,
      },
      {
        name: 'bottomTransparency',
        type: 'range',
        ranges: { rpg_rt_2k3: { min: 0, max: 100 }, easyrpg: { min: 0, max: 100 } },
        active: (parameters) => parameters.length > 14,
      },
      {
        name: 'effectDivisor',
        type: 'int',
        // Only read on the fixed-angle effect (EasyRPG game_interpreter.cpp:2935-2941).
        active: (parameters) => parameters.length > 16 && parameters[12] === 3,
      },
      {
        name: 'effectBitfield',
        type: 'bitfield',
        active: (parameters) => parameters.length > 16,
      },
      {
        name: 'pictureIdMode',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1], easyrpg: [0, 1] },
        active: (parameters) => parameters.length > 16,
      },
      {
        name: 'nameCharsToReplace',
        type: 'int',
        active: (parameters) => parameters.length > 16,
      },
      {
        name: 'nameReplaceVarId',
        type: 'ref',
        active: (parameters) => parameters.length > 16,
      },
      {
        name: 'scaleBitfield',
        type: 'bitfield',
        active: (parameters) => parameters.length > 16,
      },
      {
        name: 'topTransparencyMode',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1], easyrpg: [0, 1] },
        active: (parameters) => parameters.length > 16,
      },
      {
        name: 'spritesheetCols',
        type: 'int',
        active: (parameters) => parameters.length > 29,
      },
      {
        name: 'spritesheetRows',
        type: 'int',
        active: (parameters) => parameters.length > 29 && parameters[22] > 0,
      },
      {
        name: 'spritesheetMode',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1, 2], easyrpg: [0, 1, 2], maniacs: [0, 1, 2] },
        active: (parameters) => parameters.length > 29 && parameters[22] > 0,
      },
      {
        name: 'spritesheetFrameOrSpeed',
        type: 'int',
        active: (parameters) => parameters.length > 29 && parameters[22] > 0,
      },
      {
        name: 'spritesheetOnce',
        type: 'bool',
        active: (parameters) => parameters.length > 29 && parameters[22] > 0 && parameters[24] === 2,
      },
      {
        name: 'mapLayer',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], easyrpg: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], maniacs: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
        active: (parameters) => parameters.length > 29,
      },
      {
        name: 'battleLayer',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1, 2, 3, 4, 5], easyrpg: [0, 1, 2, 3, 4, 5], maniacs: [0, 1, 2, 3, 4, 5] },
        active: (parameters) => parameters.length > 29,
      },
      {
        name: 'flags',
        type: 'bitfield',
        active: (parameters) => parameters.length > 29,
      },
    ],
  },
  {
    code: 11120,
    name: 'MovePicture',
    minParams: 16,
    params: [
      {
        name: 'pictureId',
        type: 'range',
        ranges: everywhereRange(1, 1000),
        active: (parameters) => parameters.length < 18 || (parameters[17] & 1) === 0,
      },
      {
        name: 'positionMode',
        type: 'enum',
        domains: { rpg_rt_2k: [0, 1], rpg_rt_2k3: [0, 1], easyrpg: [0, 1] },
      },
      { name: 'x', type: 'int',  },
      { name: 'y', type: 'int',  },
      {
        name: 'effectBitfield',
        type: 'bitfield',
      },
      {
        name: 'magnifyWidth',
        type: 'range',
        ranges: everywhereRange(0, 2000),
        active: (parameters) => parameters.length <= 20 || (parameters[20] ?? 0) === 0,
      },
      {
        name: 'topTransparency',
        type: 'range',
        ranges: everywhereRange(0, 100),
        active: (parameters) => parameters.length <= 21 || (parameters[21] ?? 0) === 0,
      },
      {
        name: 'effectDivisor',
        type: 'int',
        active: (parameters) => parameters[12] === 3,
      },
      { name: 'red', type: 'int',  },
      { name: 'green', type: 'int',  },
      { name: 'blue', type: 'int',  },
      { name: 'saturation', type: 'int',  },
      {
        name: 'effectMode',
        type: 'enum',
        domains: { rpg_rt_2k: [0, 1, 2], rpg_rt_2k3: [0, 1, 2], easyrpg: [0, 1, 2], maniacs: [0, 1, 2, 3] },
      },
      {
        name: 'effectPower',
        type: 'int',
        active: (parameters) => parameters[12] !== 0,
      },
      {
        name: 'duration',
        type: 'range',
        ranges: everywhereRange(0, 1000),
      },
      {
        name: 'options',
        type: 'bitfield',
      },
      {
        name: 'bottomTransparency',
        type: 'range',
        ranges: { rpg_rt_2k3: { min: 0, max: 100 }, easyrpg: { min: 0, max: 100 } },
        active: (parameters) => parameters.length > 16,
      },
      {
        name: 'pictureIdMode',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1], easyrpg: [0, 1] },
        active: (parameters) => parameters.length > 17,
      },
      {
        name: 'nameCharsToReplace',
        type: 'int',
        active: (parameters) => parameters.length > 17,
      },
      {
        name: 'nameReplaceValue',
        type: 'int',
        active: (parameters) => parameters.length > 17,
      },
      {
        name: 'scaleBitfield',
        type: 'bitfield',
        active: (parameters) => parameters.length > 20,
      },
      {
        name: 'topTransparencyMode',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1], easyrpg: [0, 1] },
        active: (parameters) => parameters.length > 21,
      },
    ],
  },
]
