import type { RuntimeId } from '../../runtimes/index.js'
import type { CommandSignature } from './types.js'

/**
 * Testbed entry points and the editor of the 2k3 manual for ChangeGold: operation
 * is Increase Money / Decrease Money, operand switches between a constant amount
 * (1..999999) and a variable.
 */
export const DATABASE_SIGNATURES: readonly CommandSignature[] = [
  {
    code: 10310,
    name: 'ChangeGold',
    minParams: 3,
    params: [
      {
        name: 'operation',
        type: 'enum',
        domains: { rpg_rt_2k: [0, 1], rpg_rt_2k3: [0, 1], easyrpg: [0, 1], maniacs: [0, 1] },
      },
      {
        name: 'operandType',
        type: 'enum',
        domains: { rpg_rt_2k: [0, 1], rpg_rt_2k3: [0, 1], easyrpg: [0, 1], maniacs: [0, 1] },
      },
      { name: 'operand', type: 'int',  },
    ],
  },
]

void (null as unknown as RuntimeId)
