import type { CommandSignature } from './types.js'

/**
 * Branching and loop control: the conditional branch itself and the commands
 * that delimit or close blocks. The block *structure* (indentation and the
 * else slot) is checked by `src/rules/commands/conditional-branch-structure.ts`
 * and `src/rules/blocks/mismatched-closer.ts`; this file only describes the
 * parameters each interpreter reads.
 */
export const CONTROL_SIGNATURES: readonly CommandSignature[] = [
  {
    code: 0,
    name: 'InsertPoint',
    minParams: 0,
    params: [],
  },
  {
    code: 10,
    name: 'End',
    minParams: 0,
    params: [],
  },
  {
    code: 12330,
    name: 'CallEvent',
    minParams: 3,
    params: [
      {
        name: 'callType',
        type: 'enum',
        domains: {
          rpg_rt_2k: [0, 1, 2],
          rpg_rt_2k3: [0, 1, 2],
          easyrpg: [0, 1, 2, 3, 4],
          maniacs: [0, 1, 2, 3, 4],
        },
      },
      {
        name: 'eventId',
        type: 'ref',
      },
      {
        name: 'eventPage',
        type: 'ref',
        active: (parameters) => parameters[0] === 1 || parameters[0] === 2,
      },
    ],
  },
  {
    code: 12010,
    name: 'ConditionalBranch',
    minParams: 6,
    params: [
      {
        name: 'conditionType',
        type: 'enum',
        domains: {
          rpg_rt_2k: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
          rpg_rt_2k3: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
          easyrpg: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
          maniacs: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
        },
      },
      {
        name: 'conditionArgument',
        type: 'int',
        active: (parameters) => parameters[0] !== 16,
      },
      {
        name: 'comparison',
        type: 'int',
        active: (parameters) => parameters[0] !== 16 && parameters[0] !== 8 && parameters[0] !== 9,
      },
      {
        name: 'operand',
        type: 'int',
      },
      {
        name: 'operator',
        type: 'int',
      },
      {
        name: 'hasElseBranch',
        type: 'bool',
      },
    ],
  },
  {
    code: 12110,
    name: 'Label',
    params: [
      {
        name: 'labelId',
        type: 'int',
      },
    ],
  },
  {
    code: 12220,
    name: 'BreakLoop',
    minParams: 0,
    params: [],
  },
  {
    code: 12420,
    name: 'GameOver',
    minParams: 0,
    params: [],
  },
  {
    code: 12510,
    name: 'ReturnToTitleScreen',
    minParams: 0,
    params: [],
  },
  {
    code: 20110,
    name: 'ShowMessage_2',
    params: [],
  },
  {
    code: 22010,
    name: 'ElseBranch',
    minParams: 0,
    params: [],
  },
  {
    code: 22011,
    name: 'EndBranch',
    minParams: 0,
    params: [],
  },
]
