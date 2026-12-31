import type { CommandSignature } from './types.js'
import { everywhere } from './types.js'

/**
 * Message-window commands.
 *
 * The text of 10110/12410/22410 lives in `com.string`, not in `parameters`.
 * It is listed as a `string` slot here so the signature is not empty; the
 * enum/int rules only look at numeric slots.
 */
export const MESSAGE_SIGNATURES: readonly CommandSignature[] = [
  // 2k and 2k3 both give 10110 zero numeric slots: CommandsGI_B.scm has no
  // ShowMessage override, and EasyRPG reads only com.string (game_interpreter.cpp:937-953).
  {
    code: 10110,
    name: 'ShowMessage',
    minParams: 0,
    params: [
      {
        name: 'text',
        type: 'string',
      },
    ],
  },
  // 2k and 2k3 use the same four numeric slots. CommandsGI_B.scm has no
  // MessageOptions override, and the only EasyRPG mention of the Maniacs
  // font/box options is the unimplemented TODO at game_interpreter.cpp:997.
  // No extra slots are encoded because neither source shows their layout.
  {
    code: 10120,
    name: 'MessageOptions',
    minParams: 4,
    params: [
      {
        name: 'transparent',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'position',
        type: 'enum',
        domains: everywhere([0, 1, 2]),
      },
      {
        name: 'positionFixed',
        type: 'bool',
      },
      {
        name: 'continueEvents',
        type: 'bool',
      },
    ],
  },
  // 2k and 2k3 have three numeric slots. Maniacs appends mode/name slots 3/4
  // for indirect face names (game_interpreter.cpp:1008-1009); those are not
  // ordinary numeric fields and are not encoded here.
  {
    code: 10130,
    name: 'ChangeFaceGraphic',
    minParams: 3,
    params: [
      {
        name: 'faceIndex',
        type: 'int',
      },
      {
        name: 'rightSide',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'flipped',
        type: 'bool',
      },
    ],
  },
  {
    code: 10140,
    name: 'ShowChoice',
    minParams: 1,
    params: [
      {
        name: 'cancelType',
        type: 'enum',
        domains: everywhere([0, 1, 2, 3, 4, 5]),
      },
    ],
  },
  {
    code: 10150,
    name: 'InputNumber',
    minParams: 2,
    params: [
      {
        name: 'digits',
        type: 'enum',
        domains: { rpg_rt_2k3: [1, 2, 3, 4, 5, 6] },
      },
      {
        name: 'variableId',
        type: 'ref',
      },
    ],
  },
  {
    code: 12410,
    name: 'Comment',
    minParams: 0,
    params: [
      {
        name: 'text',
        type: 'string',
      },
    ],
  },
  {
    code: 22410,
    name: 'Comment_2',
    minParams: 0,
    params: [
      {
        name: 'text',
        type: 'string',
      },
    ],
  },
]
