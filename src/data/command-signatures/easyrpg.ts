import type { CommandSignature } from './types.js'

/**
 * EasyRPG Player extension commands (codes 2002..2058). They live outside the
 * vanilla 2k/2k3 command set, so the interpreter in
 * `E:\.REFERENCE\EasyRPG-Player` is the source of truth. The dispatcher entries
 * are in `game_interpreter_map.cpp:246-251` and `game_interpreter.cpp:829-836`;
 * the handler ranges cited below prove which `parameters[i]` are read.
 *
 * Four of these commands (2050, 2052, 2058) are reserved by liblcf and listed by
 * the editor command catalog, but have no `Command...` method in the Player
 * source at all. Their entries document the editor slots and say so; they are
 * not evidence of interpreter behaviour.
 */
export const EASYRPG_SIGNATURES: readonly CommandSignature[] = [
  {
    code: 2002,
    name: 'EasyRpg_TriggerEventAt',
    minParams: 4,
    params: [
      {
        name: 'xMode',
        type: 'int',
      },
      {
        name: 'x',
        type: 'int',
      },
      {
        name: 'yMode',
        type: 'int',
      },
      {
        name: 'y',
        type: 'int',
      },
      {
        name: 'flags',
        type: 'bitfield',
        active: (parameters) => parameters.length > 4,
      },
    ],
  },
  {
    code: 2003,
    name: 'EasyRpg_Pathfinder',
    minParams: 13,
    params: [
      {
        name: 'eventMode',
        type: 'int',
      },
      {
        name: 'eventId',
        type: 'ref',
      },
      {
        name: 'destXMode',
        type: 'int',
      },
      { name: 'destX', type: 'int',  },
      {
        name: 'destYMode',
        type: 'int',
      },
      { name: 'destY', type: 'int',  },
      {
        name: 'searchMaxMode',
        type: 'int',
      },
      { name: 'searchMax', type: 'int',  },
      {
        name: 'stepsMaxMode',
        type: 'int',
      },
      { name: 'stepsMax', type: 'int',  },
      {
        name: 'flags',
        type: 'bitfield',
      },
      {
        name: 'listMode',
        type: 'int',
      },
      {
        name: 'listCount',
        type: 'int',
      },
    ],
  },
  {
    code: 2050,
    name: 'EasyRpg_CallMovementAction',
    params: [
      { name: 'eventId', type: 'ref',  },
      { name: 'actionId', type: 'int',  },
      { name: 'wait', type: 'bool',  },
    ],
  },
  {
    code: 2051,
    name: 'EasyRpg_WaitForSingleMovement',
    minParams: 6,
    params: [
      {
        name: 'eventMode',
        type: 'int',
      },
      {
        name: 'eventId',
        type: 'ref',
      },
      {
        name: 'failMode',
        type: 'int',
      },
      {
        name: 'failureLimit',
        type: 'int',
      },
      {
        name: 'outMode',
        type: 'int',
      },
      {
        name: 'outputVariable',
        type: 'ref',
      },
    ],
  },
  {
    code: 2052,
    name: 'EasyRpg_AnimateVariable',
    params: [
      { name: 'variableId', type: 'ref',  },
      { name: 'operation', type: 'int',  },
      { name: 'valueMode', type: 'int',  },
      { name: 'value', type: 'int',  },
    ],
  },
  {
    code: 2053,
    name: 'EasyRpg_SetInterpreterFlag',
    minParams: 2,
    params: [
      {
        name: 'valueMode',
        type: 'int',
      },
      {
        name: 'value',
        type: 'int',
      },
      {
        name: 'flagId',
        type: 'int',
        active: (parameters) => parameters.length > 2,
      },
    ],
  },
  {
    code: 2055,
    name: 'EasyRpg_ProcessJson',
    minParams: 8,
    params: [
      {
        name: 'operationMode',
        type: 'int',
      },
      {
        name: 'operation',
        type: 'enum',
        domains: { easyrpg: [0, 1, 2, 3, 4, 5, 6, 7, 8] },
        active: (parameters) => parameters[0] === 0,
      },
      {
        name: 'sourceType',
        type: 'int',
      },
      {
        name: 'sourceValue',
        type: 'int',
      },
      {
        name: 'targetTypeMode',
        type: 'int',
      },
      {
        name: 'targetType',
        type: 'enum',
        domains: { easyrpg: [0, 1, 2] },
        active: (parameters) => parameters[4] === 0,
      },
      {
        name: 'targetIdMode',
        type: 'int',
      },
      {
        name: 'targetId',
        type: 'ref',
      },
      {
        name: 'pathMode',
        type: 'enum',
        domains: { easyrpg: [0, 1, 2] },
      },
      {
        name: 'pathValue',
        type: 'int',
      },
      {
        name: 'flags',
        type: 'bitfield',
      },
    ],
  },
  {
    code: 2056,
    name: 'EasyRpg_CloneMapEvent',
    minParams: 10,
    params: [
      {
        name: 'srcMapMode',
        type: 'int',
      },
      {
        name: 'srcMap',
        type: 'int',
      },
      {
        name: 'srcEventMode',
        type: 'int',
      },
      {
        name: 'srcEvent',
        type: 'ref',
      },
      {
        name: 'xMode',
        type: 'int',
      },
      { name: 'x', type: 'int',  },
      {
        name: 'yMode',
        type: 'int',
      },
      { name: 'y', type: 'int',  },
      {
        name: 'idMode',
        type: 'int',
      },
      {
        name: 'targetEvent',
        type: 'ref',
      },
    ],
  },
  {
    code: 2057,
    name: 'EasyRpg_DestroyMapEvent',
    minParams: 2,
    params: [
      {
        name: 'idMode',
        type: 'int',
      },
      {
        name: 'eventId',
        type: 'ref',
      },
    ],
  },
  {
    code: 2058,
    name: 'EasyRpg_StringPictureMenu',
    params: [],
  },
]
