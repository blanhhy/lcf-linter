import type { CommandSignature } from './types.js'
import { everywhere } from './types.js'

/** Single / batch / indirect, shared by Control Switches and Control Variables. */
const TARGET_TYPES = everywhere([0, 1, 2])

/** Turn ON / turn OFF / toggle. */
const SWITCH_CHANGES = everywhere([0, 1, 2])

/**
 * Control Variables addressing. 2k and 2k3 only offer single, batch and
 * indirect; Maniacs adds indirect batches and expression strings
 * (game_interpreter_shared.cpp:39-85).
 */
const VARIABLE_TARGET_TYPES = {
  rpg_rt_2k: [0, 1, 2],
  rpg_rt_2k3: [0, 1, 2],
  easyrpg: [0, 1, 2],
  maniacs: [0, 1, 2, 3, 4],
} as const

/**
 * Operand kinds. The 2000 manual lists eight (0..7, no Enemies), while R48's
 * 2k base and EasyRPG also accept 8, so the 2k domain is left open.
 */
const VARIABLE_OPERANDS = {
  rpg_rt_2k3: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  easyrpg: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  maniacs: [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25,
  ],
} as const

/** Timer operations offered by the 2003 editor (controltimer.htm:99-114). */
const TIMER_OPERATIONS = everywhere([0, 1, 2])

/** Timer 1 or Timer 2 (controltimer.htm:96); 2k has a single unnamed timer. */
const TIMER_IDS = {
  rpg_rt_2k3: [0, 1],
  easyrpg: [0, 1],
  maniacs: [0, 1],
} as const

/** Choice 1..4, or the cancel branch (showchoices.htm:104-119). */
const CHOICE_INDICES = everywhere([0, 1, 2, 3, 4])

export const FLOW_SIGNATURES: readonly CommandSignature[] = [
  {
    code: 10210,
    name: 'ControlSwitches',
    minParams: 4,
    params: [
      {
        name: 'addressing',
        type: 'enum',
        domains: TARGET_TYPES,
      },
      {
        name: 'startId',
        type: 'ref',
      },
      {
        name: 'endId',
        type: 'ref',
        active: (parameters) => parameters[0] === 1,
      },
      {
        name: 'value',
        type: 'enum',
        domains: SWITCH_CHANGES,
      },
    ],
  },
  {
    code: 10220,
    name: 'ControlVars',
    minParams: 7,
    params: [
      {
        name: 'addressing',
        type: 'enum',
        domains: VARIABLE_TARGET_TYPES,
      },
      {
        name: 'startId',
        type: 'ref',
      },
      {
        name: 'endId',
        type: 'ref',
        active: (parameters) => parameters[0] === 1 || parameters[0] === 3,
      },
      {
        name: 'operation',
        type: 'enum',
        domains: {
          rpg_rt_2k: [0, 1, 2, 3, 4, 5],
          rpg_rt_2k3: [0, 1, 2, 3, 4, 5],
          easyrpg: [0, 1, 2, 3, 4, 5],
          maniacs: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
        },
      },
      {
        name: 'operandType',
        type: 'enum',
        domains: VARIABLE_OPERANDS,
      },
      {
        name: 'operandValue',
        type: 'int',
      },
      {
        name: 'operandArg2',
        type: 'int',
        active: (parameters) =>
          [3, 4, 5, 6, 8, 9, 10].includes(parameters[4] ?? -1),
      },
      {
        name: 'operandModifier',
        type: 'bitfield',
      },
    ],
  },
  {
    code: 10230,
    name: 'TimerOperation',
    minParams: 5,
    params: [
      {
        name: 'operation',
        type: 'enum',
        domains: TIMER_OPERATIONS,
      },
      {
        name: 'valueMode',
        type: 'enum',
        domains: everywhere([0, 1]),
        active: (parameters) => parameters[0] === 0,
      },
      {
        name: 'seconds',
        type: 'int',
        active: (parameters) => parameters[0] === 0,
      },
      {
        name: 'visible',
        type: 'bool',
        active: (parameters) => parameters[0] === 1,
      },
      {
        name: 'battle',
        type: 'bool',
        active: (parameters) => parameters[0] === 1,
      },
      {
        name: 'timerId',
        type: 'enum',
        domains: TIMER_IDS,
      },
    ],
  },
  {
    code: 12120,
    name: 'JumpToLabel',
    minParams: 1,
    params: [
      {
        name: 'labelId',
        type: 'ref',
      },
    ],
  },
  {
    code: 12210,
    name: 'Loop',
    minParams: 0,
    params: [
      {
        name: 'type',
        type: 'enum',
        domains: { maniacs: [0, 1, 2, 3, 4, 5] },
      },
      {
        name: 'flags',
        type: 'bitfield',
        active: (parameters) => (parameters[0] ?? 0) !== 0,
              },
      {
        name: 'begin',
        type: 'int',
        active: (parameters) => (parameters[0] ?? 0) !== 0,
      },
      {
        name: 'end',
        type: 'int',
        active: (parameters) =>
          [2, 3, 4, 5].includes(parameters[0] ?? 0),
      },
      {
        name: 'loopCountVar',
        type: 'ref',
        active: (parameters) => (parameters[0] ?? 0) !== 0,
      },
    ],
  },
  {
    code: 12310,
    name: 'EndEventProcessing',
    minParams: 0,
    // "Settings: There are no settings." R48 CommandsGI_0.scm:334-336 and
    // game_interpreter.cpp:2108 read no parameters.
    params: [],
  },
  {
    code: 12320,
    name: 'EraseEvent',
    minParams: 0,
    // No settings for 2k/2k3 (R48 CommandsGI_0.scm:658-661). Maniacs appends
    // three slots, but only when the optional parameters are present and the
    // patch is active (game_interpreter.cpp:4043-4050), so they are not part of
    // the editor shape.
    params: [],
  },
  {
    code: 20710,
    name: 'VictoryHandler',
    minParams: 0,
    // Branch markers of [Battle Processing]: the editor writes them into the
    // handler sub-list, EasyRPG dispatches them as zero-parameter commands
    // (game_interpreter_map.cpp:196-219, 374-386).
    params: [],
  },
  {
    code: 20711,
    name: 'EscapeHandler',
    minParams: 0,
    params: [],
  },
  {
    code: 20712,
    name: 'DefeatHandler',
    minParams: 0,
    params: [],
  },
  {
    code: 20713,
    name: 'EndBattle',
    minParams: 0,
    // Closing marker of the handler branch; no settings.
    params: [],
  },
  {
    code: 20720,
    name: 'Transaction',
    minParams: 0,
    // "If [Player bought or sold] is enabled under [Option], branches will be
    // created for event handling after a sale or lack thereof."
    params: [],
  },
  {
    code: 20721,
    name: 'NoTransaction',
    minParams: 0,
    params: [],
  },
  {
    code: 20722,
    name: 'EndShop',
    minParams: 0,
    // Closing marker of the shop handler branch; no settings.
    params: [],
  },
  {
    code: 20730,
    name: 'Stay',
    minParams: 0,
    // Stay / did not stay branches of [Inn Processing]. The English page does not
    // describe the branches; they mirror Shop Processing (shopprocessing.htm:104)
    // and EasyRPG treats them the same way (game_interpreter_map.cpp:557-565).
    params: [],
  },
  {
    code: 20731,
    name: 'NoStay',
    minParams: 0,
    params: [],
  },
  {
    code: 20732,
    name: 'EndInn',
    minParams: 0,
    params: [],
  },
  {
    code: 20140,
    name: 'ShowChoiceOption',
    minParams: 1,
    params: [
      {
        name: 'optionIndex',
        type: 'enum',
        domains: CHOICE_INDICES,
      },
    ],
  },
  {
    code: 20141,
    name: 'ShowChoiceEnd',
    minParams: 0,
    // Marks the end of the branch block and carries no parameters
    // (R48 CommandsGI_0.scm:80; game_interpreter.cpp:1061-1062 consumes it
    // without reading any).
    params: [],
  },
  {
    code: 11410,
    name: 'Wait',
    minParams: 1,
    params: [
      {
        name: 'time',
        type: 'int',
      },
      {
        name: 'mode',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1], easyrpg: [0, 1] },
      },
      {
        name: 'maniacMode',
        type: 'int',
        active: (parameters) => (parameters[1] ?? 0) !== 1,
      },
    ],
  },
  {
    code: 22210,
    name: 'EndLoop',
    minParams: 0,
    params: [
      {
        name: 'type',
        type: 'enum',
        domains: { maniacs: [1, 2, 3, 4, 5] },
      },
      {
        name: 'flags',
        type: 'bitfield',
        active: (parameters) => (parameters[0] ?? 0) !== 0,
      },
      {
        name: 'currentValue',
        type: 'int',
        active: (parameters) => (parameters[0] ?? 0) !== 0,
      },
      {
        name: 'endValue',
        type: 'int',
        active: (parameters) => (parameters[0] ?? 0) !== 0,
      },
      {
        name: 'loopCountVariable',
        type: 'ref',
        active: (parameters) => (parameters[3] ?? 0) > 0,
      },
    ],
  },
]
