import type { CommandSignature } from './types.js'
import { everywhere } from './types.js'

const DIRECTIONS_2K3 = {
  rpg_rt_2k3: [0, 1, 2, 3, 4],
  easyrpg: [0, 1, 2, 3, 4],
  maniacs: [0, 1, 2, 3, 4],
} as const

export const MOVEMENT_SIGNATURES: readonly CommandSignature[] = [
  {
    code: 10810,
    name: 'Teleport',
    minParams: 3,
    params: [
      {
        name: 'mapId',
        type: 'int',
      },
      {
        name: 'x',
        type: 'int',
      },
      {
        name: 'y',
        type: 'int',
      },
      {
        name: 'direction',
        type: 'enum',
        domains: DIRECTIONS_2K3,
      },
    ],
  },
  {
    code: 10820,
    name: 'MemorizeLocation',
    minParams: 3,
    params: [
      {
        name: 'mapVariable',
        type: 'ref',
      },
      {
        name: 'xVariable',
        type: 'ref',
      },
      {
        name: 'yVariable',
        type: 'ref',
      },
    ],
  },
  {
    code: 10830,
    name: 'RecallToLocation',
    minParams: 3,
    params: [
      {
        name: 'mapVariable',
        type: 'ref',
      },
      {
        name: 'xVariable',
        type: 'ref',
      },
      {
        name: 'yVariable',
        type: 'ref',
      },
    ],
  },
  {
    code: 10840,
    name: 'EnterExitVehicle',
    minParams: 0,
    params: [],
  },
  {
    code: 10850,
    name: 'SetVehicleLocation',
    minParams: 5,
    params: [
      {
        name: 'vehicle',
        type: 'enum',
        domains: everywhere([-1, 0, 1, 2]),
      },
      {
        name: 'valueMode',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'mapId',
        type: 'int',
      },
      {
        name: 'x',
        type: 'int',
      },
      {
        name: 'y',
        type: 'int',
      },
    ],
  },
  {
    code: 10860,
    name: 'ChangeEventLocation',
    minParams: 4,
    params: [
      {
        name: 'eventId',
        type: 'ref',
      },
      {
        name: 'valueMode',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'x',
        type: 'int',
      },
      {
        name: 'y',
        type: 'int',
      },
      {
        name: 'direction',
        type: 'enum',
        domains: DIRECTIONS_2K3,
        active: (parameters) => parameters[1] === 0,
      },
    ],
  },
  {
    code: 10870,
    name: 'TradeEventLocations',
    minParams: 2,
    params: [
      {
        name: 'eventA',
        type: 'ref',
      },
      {
        name: 'eventB',
        type: 'ref',
      },
      {
        name: 'modes',
        type: 'bitfield',
        active: (parameters) => parameters[2] !== undefined,
      },
    ],
  },
  {
    code: 10910,
    name: 'StoreTerrainID',
    minParams: 4,
    params: [
      {
        name: 'valueMode',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'x',
        type: 'int',
      },
      {
        name: 'y',
        type: 'int',
      },
      {
        name: 'variableId',
        type: 'ref',
      },
    ],
  },
  {
    code: 10920,
    name: 'StoreEventID',
    minParams: 4,
    params: [
      {
        name: 'valueMode',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'x',
        type: 'int',
      },
      {
        name: 'y',
        type: 'int',
      },
      {
        name: 'variableId',
        type: 'ref',
      },
    ],
  },
]
