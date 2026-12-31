import type { CommandSignature } from './types.js'
import { everywhere, everywhereRange } from './types.js'

/**
 * Party and system commands: items, party members, levels, skills, equipment
 * and the system screens' graphics and sounds.
 */
const TARGET_PARAMS = [
  {
    name: 'targetMode',
    type: 'enum',
    domains: everywhere([0, 1, 2]),
  },
  {
    name: 'actorId',
    type: 'ref',
    active: (parameters: readonly number[]) => parameters[0] !== 0,
  },
] as const

function engineRanges(min2k: number, max2k: number, min2k3: number, max2k3: number) {
  return {
    rpg_rt_2k: { min: min2k, max: max2k },
    rpg_rt_2k3: { min: min2k3, max: max2k3 },
    easyrpg: { min: min2k3, max: max2k3 },
    maniacs: { min: min2k3, max: max2k3 },
  }
}

export const PARTY_SIGNATURES: readonly CommandSignature[] = [
  {
    code: 10320,
    name: 'ChangeItems',
    minParams: 5,
    params: [
      {
        name: 'operation',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'itemMode',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'itemId',
        type: 'ref',
      },
      {
        name: 'amountMode',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'amount',
        type: 'range',
        ranges: engineRanges(0, 99, 1, 9999),
        active: (parameters) => parameters[3] === 0,
      },
    ],
  },
  {
    code: 10330,
    name: 'ChangePartyMembers',
    minParams: 3,
    params: [
      {
        name: 'operation',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'actorMode',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'actorId',
        type: 'ref',
      },
    ],
  },
  {
    code: 10420,
    name: 'ChangeLevel',
    minParams: 6,
    params: [
      ...TARGET_PARAMS,
      {
        name: 'operation',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'amountMode',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'amount',
        type: 'range',
        ranges: engineRanges(0, 49, 1, 98),
        active: (parameters) => parameters[3] === 0,
      },
      {
        name: 'showLevelUpMessage',
        type: 'bool',
      },
    ],
  },
  {
    code: 10430,
    name: 'ChangeParameters',
    minParams: 6,
    params: [
      ...TARGET_PARAMS,
      {
        name: 'operation',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'stat',
        type: 'enum',
        domains: everywhere([0, 1, 2, 3, 4, 5]),
      },
      {
        name: 'amountMode',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'amount',
        type: 'range',
        ranges: engineRanges(0, 999, 1, 98),
        active: (parameters) => parameters[4] === 0,
      },
    ],
  },
  {
    code: 10440,
    name: 'ChangeSkills',
    minParams: 5,
    params: [
      ...TARGET_PARAMS,
      {
        name: 'remove',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'skillMode',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'skillId',
        type: 'ref',
      },
    ],
  },
  {
    code: 10450,
    name: 'ChangeEquipment',
    minParams: 5,
    params: [
      ...TARGET_PARAMS,
      {
        name: 'operation',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'itemModeOrSlot',
        type: 'int',
      },
      {
        name: 'itemId',
        type: 'ref',
        active: (parameters) => parameters[2] === 0,
      },
    ],
  },
  {
    code: 10470,
    name: 'ChangeSP',
    minParams: 5,
    params: [
      ...TARGET_PARAMS,
      {
        name: 'operation',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'amountMode',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'amount',
        type: 'range',
        ranges: engineRanges(0, 999, 1, 9999),
        active: (parameters) => parameters[3] === 0,
      },
    ],
  },
  {
    code: 10490,
    name: 'FullHeal',
    minParams: 2,
    params: [...TARGET_PARAMS],
  },
  {
    code: 10650,
    name: 'ChangeVehicleGraphic',
    minParams: 2,
    params: [
      {
        name: 'vehicle',
        type: 'enum',
        domains: everywhere([0, 1, 2]),
      },
      {
        name: 'characterIndex',
        type: 'int',
      },
    ],
  },
  {
    code: 10660,
    name: 'ChangeSystemBGM',
    minParams: 5,
    params: [
      {
        name: 'bgmType',
        type: 'enum',
        domains: everywhere([0, 1, 2, 3, 4, 5, 6]),
      },
      {
        name: 'fadeTime',
        type: 'int',
      },
      {
        name: 'volume',
        type: 'range',
        ranges: everywhereRange(0, 100),
      },
      {
        name: 'tempo',
        type: 'range',
        ranges: everywhereRange(50, 150),
      },
      {
        name: 'balance',
        type: 'int',
      },
    ],
  },
  {
    code: 10670,
    name: 'ChangeSystemSFX',
    minParams: 4,
    params: [
      {
        name: 'sfxType',
        type: 'enum',
        domains: everywhere([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]),
      },
      {
        name: 'volume',
        type: 'range',
        ranges: everywhereRange(0, 100),
      },
      {
        name: 'tempo',
        type: 'range',
        ranges: everywhereRange(50, 150),
      },
      {
        name: 'balance',
        type: 'int',
      },
    ],
  },
  {
    code: 10680,
    name: 'ChangeSystemGraphics',
    minParams: 2,
    params: [
      {
        name: 'wallpaper',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'font',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
    ],
  },
  {
    code: 10690,
    name: 'ChangeScreenTransitions',
    minParams: 2,
    params: [
      {
        name: 'situation',
        type: 'enum',
        domains: everywhere([0, 1, 2, 3, 4, 5]),
      },
      {
        name: 'transition',
        type: 'enum',
        domains: everywhere([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]),
      },
    ],
  },
]
