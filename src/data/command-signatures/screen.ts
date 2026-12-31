import type { CommandSignature } from './types.js'
import { everywhere, everywhereRange } from './types.js'

const TRANSITIONS = Array.from({ length: 22 }, (_, index) => index - 1)

/**
 * Screen commands of the map interpreter, from the 2003 manual pages named in
 * the command list (testbed/out/manual2003/eventcommandlist.htm:132-144) and
 * EasyRPG's map interpreter. Values the editor bounds but the interpreter merely
 * clamps are `range` slots; closed sets the interpreter switches on are `enum`.
 */
export const SCREEN_SIGNATURES: readonly CommandSignature[] = [
  {
    code: 11010,
    name: 'EraseScreen',
    minParams: 1,
    params: [
      {
        name: 'transition',
        type: 'enum',
        domains: everywhere(TRANSITIONS),
      },
    ],
  },
  {
    code: 11020,
    name: 'ShowScreen',
    minParams: 1,
    params: [
      {
        name: 'transition',
        type: 'enum',
        domains: everywhere(TRANSITIONS),
      },
    ],
  },
  {
    code: 11030,
    name: 'TintScreen',
    minParams: 6,
    params: [
      {
        name: 'red',
        type: 'range',
        ranges: everywhereRange(0, 200),
      },
      {
        name: 'green',
        type: 'range',
        ranges: everywhereRange(0, 200),
      },
      {
        name: 'blue',
        type: 'range',
        ranges: everywhereRange(0, 200),
      },
      {
        name: 'saturation',
        type: 'range',
        ranges: everywhereRange(0, 200),
      },
      {
        name: 'duration',
        type: 'int',
      },
      { name: 'wait', type: 'bool',  },
    ],
  },
  {
    code: 11040,
    name: 'FlashScreen',
    minParams: 6,
    params: [
      {
        name: 'red',
        type: 'range',
        ranges: everywhereRange(0, 31),
      },
      {
        name: 'green',
        type: 'range',
        ranges: everywhereRange(0, 31),
      },
      {
        name: 'blue',
        type: 'range',
        ranges: everywhereRange(0, 31),
      },
      {
        name: 'value',
        type: 'range',
        ranges: everywhereRange(0, 31),
      },
      {
        name: 'duration',
        type: 'range',
        ranges: everywhereRange(0, 1000),
      },
      { name: 'wait', type: 'bool',  },
      {
        name: 'flashType',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1, 2], easyrpg: [0, 1, 2], maniacs: [0, 1, 2] },
      },
    ],
  },
  {
    code: 11050,
    name: 'ShakeScreen',
    minParams: 4,
    params: [
      {
        name: 'strength',
        type: 'range',
        ranges: everywhereRange(1, 9),
      },
      {
        name: 'speed',
        type: 'range',
        ranges: everywhereRange(1, 9),
      },
      {
        name: 'duration',
        type: 'range',
        ranges: everywhereRange(0, 1000),
      },
      { name: 'wait', type: 'bool',  },
      {
        name: 'shakeType',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1, 2], easyrpg: [0, 1, 2], maniacs: [0, 1, 2] },
      },
    ],
  },
  {
    code: 11060,
    name: 'PanScreen',
    minParams: 5,
    params: [
      {
        name: 'mode',
        type: 'enum',
        domains: {
          rpg_rt_2k: [0, 1, 2, 3],
          rpg_rt_2k3: [0, 1, 2, 3],
          easyrpg: [0, 1, 2, 3],
          maniacs: [0, 1, 2, 3, 4, 5, 6, 7],
        },
      },
      {
        name: 'direction',
        type: 'enum',
        domains: everywhere([0, 1, 2, 3]),
        active: (parameters) => parameters[0] === 2,
      },
      {
        name: 'distance',
        type: 'int',
        active: (parameters) => parameters[0] === 2,
      },
      {
        name: 'speed',
        type: 'range',
        ranges: everywhereRange(1, 6),
        active: (parameters) => parameters[0] === 2 || parameters[0] === 3,
      },
      {
        name: 'wait',
        type: 'bool',
        active: (parameters) => parameters[0] === 2 || parameters[0] === 3,
      },
    ],
  },
  {
    code: 11070,
    name: 'WeatherEffects',
    minParams: 2,
    params: [
      {
        name: 'type',
        type: 'enum',
        domains: {
          rpg_rt_2k: [0, 1, 2],
          rpg_rt_2k3: [0, 1, 2, 3, 4],
          easyrpg: [0, 1, 2, 3, 4],
          maniacs: [0, 1, 2, 3, 4],
        },
      },
      {
        name: 'strength',
        type: 'enum',
        domains: everywhere([0, 1, 2]),
        active: (parameters) => parameters[0] !== 0,
      },
    ],
  },
  {
    code: 11130,
    name: 'ErasePicture',
    minParams: 1,
    params: [
      {
        name: 'pictureId',
        type: 'ref',
      },
      {
        name: 'idType',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1, 2], easyrpg: [0, 1, 2], maniacs: [0, 1, 2, 3, 4, 5] },
      },
      {
        name: 'pictureIdMax',
        type: 'ref',
        active: (parameters) => parameters[1] === 2 || parameters[1] === 3,
      },
    ],
  },
  {
    code: 11210,
    name: 'ShowBattleAnimation',
    minParams: 4,
    params: [
      {
        name: 'animationId',
        type: 'ref',
      },
      {
        name: 'targetEventId',
        type: 'ref',
      },
      { name: 'wait', type: 'bool',  },
      { name: 'global', type: 'bool',  },
    ],
  },
]
