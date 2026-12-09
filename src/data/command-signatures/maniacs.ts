import type { CommandSignature } from './types.js'

/**
 * Maniacs Patch v241028 commands 3001-3033. The slot names and order come from
 * `testbed/refs/maniacs/Common/command_list.txt` (and the per-slot table in the
 * 241028 distribution); the semantics come from the EasyRPG Player Maniacs
 * handlers, which are the only interpreter in the tree that implements them.
 *
 * The changelog for this exact release is `testbed/refs/maniacs/update.txt`.
 * Slots added after 241028 are deliberately not modelled; 3007's optional
 * 23rd/24th parameter (read by EasyRPG at game_interpreter.cpp:4679-4685,
 * 4761-4767) is an example and is called out on the command instead.
 */

/** Nibble `index` of the packed mode/bitfield parameter 0. */
function nibble(parameters: readonly number[], index: number): number {
  return ((parameters[0] ?? 0) >> (index * 4)) & 0xf
}

/**
 * How many argument slots the current ControlStrings operation reads. The
 * operation is byte 0 and the sub-operation byte 1 of parameter 3
 * (game_interpreter.cpp:5464-5466); the switch below is
 * game_interpreter.cpp:5497-5717.
 */
function controlStringsArguments(parameters: readonly number[]): number {
  const flags = parameters[3] ?? 0
  const operation = flags & 0xff
  const subOperation = (flags >> 8) & 0xff
  if (operation === 0 || operation === 1) {
    switch (subOperation) {
      case 3: // database names: id, entity, dynamic
      case 6: // concatenate: three operands
      case 7: // insert: base, index, text
      case 8: // replace: base, search, replacement
      case 9: // substring: base, index, size
      case 10: // join: delimiter, id, size
      case 13: // remove: base, index, size
      case 14: // replace all: base, search, replacement (the "first" flag is in byte 2)
        return 3
      default: // string/number/switch/database description/file
        return 2
    }
  }
  switch (operation) {
    case 2: // to number
    case 3: // length
    case 8: // pop line
      return 1
    case 4: // find
    case 5: // split
    case 9: // regex find
      return 3
    case 7: // write file: name, encoding
      return 2
    case 10: // regex match: text, variable, begin, string id
      return 4
    default:
      return 0
  }
}

export const MANIACS_SIGNATURES: readonly CommandSignature[] = [
  {
    code: 3001,
    name: 'GetSaveInfo',
    params: [
      {
        name: 'slotMode',
        type: 'enum',
        domains: { maniacs: [0, 1] },
      },
      {
        name: 'slot',
        type: 'int',
      },
      {
        name: 'dateVar',
        type: 'int',
      },
      {
        name: 'timeVar',
        type: 'int',
      },
      {
        name: 'levelVar',
        type: 'int',
      },
      {
        name: 'hpVar',
        type: 'int',
      },
      {
        name: 'reserved',
        type: 'int',
      },
      {
        name: 'pictureMode',
        type: 'enum',
        domains: { maniacs: [0, 1] },
      },
      {
        name: 'facePic1',
        type: 'int',
      },
      {
        name: 'facePic2',
        type: 'int',
      },
      {
        name: 'facePic3',
        type: 'int',
      },
      {
        name: 'facePic4',
        type: 'int',
      },
    ],
  },
  {
    code: 3002,
    name: 'Save',
    params: [
      {
        name: 'slotMode',
        type: 'enum',
        domains: { maniacs: [0, 1] },
      },
      {
        name: 'slot',
        type: 'int',
      },
      {
        name: 'receiveMode',
        type: 'enum',
        domains: { maniacs: [0, 1] },
      },
      {
        name: 'resultVar',
        type: 'int',
        active: (parameters) => parameters[2] !== 0,
      },
    ],
  },
  {
    code: 3003,
    name: 'Load',
    params: [
      {
        name: 'slotMode',
        type: 'enum',
        domains: { maniacs: [0, 1] },
      },
      {
        name: 'slot',
        type: 'int',
      },
      {
        name: 'checkMode',
        type: 'enum',
        domains: { maniacs: [0, 1] },
      },
    ],
  },
  {
    code: 3004,
    name: 'EndLoadProcess',
    params: [],
  },
  {
    code: 3005,
    name: 'GetMousePosition',
    params: [
      {
        name: 'xVar',
        type: 'int',
      },
      {
        name: 'yVar',
        type: 'int',
      },
    ],
  },
  {
    code: 3006,
    name: 'SetMousePosition',
    params: [
      { name: 'coordMode', type: 'enum', domains: { maniacs: [0, 1] },  },
      { name: 'x', type: 'int',  },
      { name: 'y', type: 'int',  },
    ],
  },
  {
    code: 3007,
    name: 'ShowStringPicture',
    params: [
      {
        name: 'modeBitfield',
        type: 'bitfield',
      },
      {
        name: 'pictureId',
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
        name: 'zoom',
        type: 'int',
      },
      {
        name: 'topTransparency',
        type: 'int',
      },
      { name: 'red', type: 'int',  },
      { name: 'green', type: 'int',  },
      { name: 'blue', type: 'int',  },
      { name: 'saturation', type: 'int',  },
      {
        name: 'effectMode',
        type: 'enum',
        domains: { maniacs: [0, 1, 2, 3] },
      },
      {
        name: 'effectPower',
        type: 'int',
      },
      {
        name: 'flagsBlend',
        type: 'bitfield',
      },
      {
        name: 'flagsWindow',
        type: 'bitfield',
      },
      {
        name: 'flagsText',
        type: 'bitfield',
      },
      { name: 'mapLayer', type: 'int',  },
      { name: 'battleLayer', type: 'int',  },
      {
        name: 'flagsMisc',
        type: 'int',
      },
      {
        name: 'width',
        type: 'int',
      },
      {
        name: 'height',
        type: 'int',
      },
      {
        name: 'fontSize',
        type: 'range',
        ranges: { maniacs: { min: 1, max: 255 } },
        active: (parameters) => nibble(parameters, 5) === 0,
      },
      {
        name: 'angle2',
        type: 'int',
      },
    ],
  },
  {
    code: 3008,
    name: 'GetPictureInfo',
    params: [
      {
        name: 'pictureMode',
        type: 'bitfield',
      },
      {
        name: 'stage',
        type: 'enum',
        domains: { maniacs: [0, 1, 2, 3] },
      },
      {
        name: 'valueType',
        type: 'enum',
        domains: { maniacs: [0, 1, 2] },
        active: (parameters) => parameters[1] !== 3,
      },
      {
        name: 'pictureId',
        type: 'int',
      },
      {
        name: 'out1',
        type: 'int',
        active: (parameters) => parameters[1] !== 3,
      },
      {
        name: 'out2',
        type: 'int',
        active: (parameters) => parameters[1] !== 3,
      },
      {
        name: 'out3',
        type: 'int',
        active: (parameters) => parameters[1] !== 3,
      },
      {
        name: 'out4',
        type: 'int',
        active: (parameters) => parameters[1] !== 3,
      },
      {
        name: 'pixelOut',
        type: 'int',
        active: (parameters) => parameters[1] === 3,
      },
    ],
  },
  {
    code: 3009,
    name: 'ControlBattle',
    params: [
      {
        name: 'hookType',
        type: 'enum',
        domains: { maniacs: [0, 1, 2, 3, 4] },
      },
      {
        name: 'ceMode',
        type: 'enum',
        domains: { maniacs: [0, 1, 2] },
      },
      {
        name: 'ceId',
        type: 'ref',
      },
      {
        name: 'varStart',
        type: 'int',
      },
    ],
  },
  {
    code: 3010,
    name: 'ControlAtbGauge',
    params: [
      {
        name: 'targetType',
        type: 'enum',
        domains: { maniacs: [0, 1, 2, 3, 4] },
      },
      {
        name: 'targetMode',
        type: 'enum',
        domains: { maniacs: [0, 1, 2] },
        active: (parameters) => parameters[0] !== 2 && parameters[0] !== 4,
      },
      {
        name: 'target',
        type: 'int',
        active: (parameters) => parameters[0] !== 2 && parameters[0] !== 4,
      },
      {
        name: 'operation',
        type: 'enum',
        domains: { maniacs: [0, 1, 2] },
      },
      {
        name: 'valueType',
        type: 'enum',
        domains: { maniacs: [0, 1] },
      },
      {
        name: 'valueMode',
        type: 'enum',
        domains: { maniacs: [0, 1, 2] },
      },
      {
        name: 'value',
        type: 'int',
        active: (parameters) => parameters[5] === 0,
      },
    ],
  },
  {
    code: 3011,
    name: 'ChangeBattleCommandEx',
    params: [
      {
        name: 'disableRow',
        type: 'bool',
      },
      {
        name: 'partyFlags',
        type: 'bitfield',
      },
    ],
  },
  {
    code: 3012,
    name: 'GetBattleInfo',
    params: [
      {
        name: 'targetType',
        type: 'enum',
        domains: { maniacs: [0, 1, 2, 3, 4] },
      },
      {
        name: 'infoType',
        type: 'enum',
        domains: { maniacs: [0, 1, 2, 3] },
      },
      {
        name: 'targetMode',
        type: 'enum',
        domains: { maniacs: [0, 1, 2] },
        active: (parameters) => parameters[0] !== 2 && parameters[0] !== 4,
      },
      {
        name: 'target',
        type: 'int',
        active: (parameters) => parameters[0] !== 2 && parameters[0] !== 4,
      },
      {
        name: 'outStart',
        type: 'int',
      },
    ],
  },
  {
    code: 3013,
    name: 'ControlVarArray',
    params: [
      {
        name: 'operation',
        type: 'enum',
        domains: {
          maniacs: [
            0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22,
          ],
        },
      },
      {
        name: 'modeBitfield',
        type: 'bitfield',
      },
      {
        name: 'targetA',
        type: 'int',
      },
      {
        name: 'length',
        type: 'int',
      },
      {
        name: 'targetB',
        type: 'int',
      },
    ],
  },
  {
    code: 3014,
    name: 'KeyInputProcEx',
    params: [
      {
        name: 'operation',
        type: 'enum',
        domains: { maniacs: [0, 1, 2, 3, 4, 5] },
      },
      {
        name: 'varStart',
        type: 'int',
      },
      {
        name: 'codeMode',
        type: 'enum',
        domains: { maniacs: [0, 1, 2] },
        active: (parameters) => parameters[0] === 2,
      },
      {
        name: 'code',
        type: 'int',
        active: (parameters) => parameters[0] === 2 && parameters[2] === 0,
      },
    ],
  },
  {
    code: 3015,
    name: 'RewriteMap',
    params: [
      {
        name: 'modeBitfield',
        type: 'bitfield',
      },
      {
        name: 'tileMode',
        type: 'enum',
        domains: { maniacs: [0, 1] },
      },
      {
        name: 'layer',
        type: 'enum',
        domains: { maniacs: [0, 1] },
      },
      { name: 'tileId', type: 'int',  },
      { name: 'left', type: 'int',  },
      { name: 'top', type: 'int',  },
      { name: 'width', type: 'int',  },
      { name: 'height', type: 'int',  },
      {
        name: 'autoTile',
        type: 'enum',
        domains: { maniacs: [0, 1] },
      },
    ],
  },
  {
    code: 3016,
    name: 'ControlGlobalSave',
    params: [
      {
        name: 'operation',
        type: 'enum',
        domains: { maniacs: [0, 1, 2, 3, 4, 5] },
      },
      {
        name: 'modeBitfield',
        type: 'bitfield',
        active: (parameters) => parameters[0] === 4 || parameters[0] === 5,
      },
      {
        name: 'dataType',
        type: 'enum',
        domains: { maniacs: [0, 1] },
        active: (parameters) => parameters[0] === 4 || parameters[0] === 5,
      },
      {
        name: 'ownStart',
        type: 'int',
        active: (parameters) => parameters[0] === 4 || parameters[0] === 5,
      },
      {
        name: 'sharedStart',
        type: 'int',
        active: (parameters) => parameters[0] === 4 || parameters[0] === 5,
      },
      {
        name: 'size',
        type: 'int',
        active: (parameters) => parameters[0] === 4 || parameters[0] === 5,
      },
    ],
  },
  {
    code: 3017,
    name: 'ChangePictureId',
    params: [
      {
        name: 'operation',
        type: 'enum',
        domains: { maniacs: [0, 1, 2] },
      },
      {
        name: 'modeBitfield',
        type: 'bitfield',
      },
      {
        name: 'target1',
        type: 'int',
      },
      {
        name: 'size',
        type: 'int',
      },
      {
        name: 'target2',
        type: 'int',
      },
      {
        name: 'ignoreRange',
        type: 'enum',
        domains: { maniacs: [0, 1] },
        active: (parameters) => parameters.length > 5,
      },
    ],
  },
  {
    code: 3018,
    name: 'SetGameOption',
    params: [
      {
        name: 'valueMode',
        type: 'enum',
        domains: { maniacs: [0, 1, 2] },
      },
      {
        name: 'optionType',
        type: 'enum',
        domains: { maniacs: [0, 1, 2, 3, 4, 5, 6, 7] },
      },
      {
        name: 'value',
        type: 'int',
        active: (parameters) => parameters[1] !== 6,
      },
      {
        name: 'fatalFlags',
        type: 'bitfield',
        active: (parameters) => parameters[1] === 1 || parameters[1] === 7,
      },
    ],
  },
  {
    code: 3019,
    name: 'CallCommand',
    params: [
      {
        name: 'modeBitfield',
        type: 'bitfield',
      },
      {
        name: 'code',
        type: 'int',
      },
      {
        name: 'argStart',
        type: 'int',
      },
      {
        name: 'argCount',
        type: 'int',
      },
      {
        name: 'stringId',
        type: 'int',
      },
    ],
  },
  {
    code: 3020,
    name: 'ControlStrings',
    params: [
      {
        name: 'modeBitfield',
        type: 'bitfield',
      },
      {
        name: 'strId0',
        type: 'int',
      },
      {
        name: 'strId1',
        type: 'int',
      },
      {
        name: 'flags',
        type: 'bitfield',
      },
      {
        name: 'arg1',
        type: 'int',
        active: (parameters) => controlStringsArguments(parameters) >= 1,
      },
      {
        name: 'arg2',
        type: 'int',
        active: (parameters) => controlStringsArguments(parameters) >= 2,
      },
      {
        name: 'arg3',
        type: 'int',
        active: (parameters) => controlStringsArguments(parameters) >= 3,
      },
      {
        name: 'arg4',
        type: 'int',
        active: (parameters) => controlStringsArguments(parameters) >= 4,
      },
    ],
  },
  {
    code: 3021,
    name: 'GetGameInfo',
    params: [
      {
        name: 'modeBitfield',
        type: 'bitfield',
      },
      {
        name: 'infoType',
        type: 'enum',
        domains: { maniacs: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
      },
      {
        name: 'arg1',
        type: 'int',
      },
      {
        name: 'arg2',
        type: 'int',
        active: (parameters) =>
          [1, 3, 6, 7, 10].includes(parameters[1] ?? -1),
      },
      {
        name: 'arg3',
        type: 'int',
        active: (parameters) =>
          [1, 3, 4, 6, 7].includes(parameters[1] ?? -1),
      },
      {
        name: 'arg4',
        type: 'int',
        active: (parameters) =>
          [1, 3, 6, 7].includes(parameters[1] ?? -1),
      },
      {
        name: 'arg5',
        type: 'int',
        active: (parameters) =>
          [1, 3, 6, 7].includes(parameters[1] ?? -1),
      },
      {
        name: 'arg6',
        type: 'int',
        active: (parameters) =>
          [1, 3].includes(parameters[1] ?? -1),
      },
    ],
  },
  {
    code: 3025,
    name: 'EditPicture',
    params: [
      {
        name: 'modeBitfield',
        type: 'bitfield',
      },
      {
        name: 'pictureId',
        type: 'int',
      },
      { name: 'x', type: 'int',  },
      { name: 'y', type: 'int',  },
      {
        name: 'width',
        type: 'int',
        active: (parameters) => nibble(parameters, 3) !== 0,
      },
      {
        name: 'height',
        type: 'int',
        active: (parameters) => nibble(parameters, 4) !== 0,
      },
      {
        name: 'varStart',
        type: 'int',
        active: (parameters) => nibble(parameters, 5) !== 0,
      },
      {
        name: 'flags',
        type: 'bitfield',
      },
    ],
  },
  {
    code: 3026,
    name: 'WritePicture',
    params: [
      {
        name: 'modeBitfield',
        type: 'bitfield',
      },
      {
        name: 'target',
        type: 'enum',
        domains: { maniacs: [0, 1] },
      },
      {
        name: 'pictureId',
        type: 'int',
      },
      {
        name: 'nameId',
        type: 'int',
      },
      {
        name: 'flags',
        type: 'bitfield',
      },
    ],
  },
  {
    code: 3027,
    name: 'AddMoveRoute',
    params: [
      { name: 'target', type: 'int',  },
      { name: 'actionType', type: 'int',  },
      { name: 'args', type: 'int',  },
    ],
  },
  {
    code: 3028,
    name: 'EditTile',
    params: [
      { name: 'modeBitfield', type: 'bitfield',  },
      { name: 'pictureId', type: 'int',  },
      { name: 'x', type: 'int',  },
      { name: 'y', type: 'int',  },
      { name: 'width', type: 'int',  },
      { name: 'height', type: 'int',  },
      { name: 'tileId', type: 'int',  },
      { name: 'layer', type: 'int',  },
      { name: 'rangeMode', type: 'int',  },
      { name: 'autoTile', type: 'int',  },
      { name: 'tilesetId', type: 'int',  },
      { name: 'pattern', type: 'int',  },
    ],
  },
  {
    code: 3029,
    name: 'ControlMessage',
    params: [
      { name: 'hookType', type: 'int',  },
      { name: 'ceMode', type: 'int',  },
      { name: 'ceId', type: 'ref',  },
      { name: 'sysVarMode', type: 'int',  },
      { name: 'sysVarId', type: 'int',  },
      { name: 'sysStrId', type: 'int',  },
      { name: 'userVarMode', type: 'int',  },
      { name: 'userVarId', type: 'int',  },
      { name: 'userStrId', type: 'int',  },
    ],
  },
  {
    code: 3030,
    name: 'Script',
    params: [
      { name: 'sourceMode', type: 'int',  },
      { name: 'sourceId', type: 'int',  },
      { name: 'reserved1', type: 'int',  },
      { name: 'reserved2', type: 'int',  },
      { name: 'outCount', type: 'int',  },
      { name: 'out1Type', type: 'int',  },
      { name: 'out1Id', type: 'int',  },
    ],
  },
  {
    code: 3031,
    name: 'ScriptContinuation',
    params: [],
  },
  {
    code: 3032,
    name: 'ZoomScreen',
    params: [
      { name: 'modeBitfield', type: 'bitfield',  },
      { name: 'centerX', type: 'int',  },
      { name: 'centerY', type: 'int',  },
      { name: 'scale', type: 'int',  },
      { name: 'frame', type: 'int',  },
      { name: 'layer', type: 'int',  },
      { name: 'wait', type: 'int',  },
    ],
  },
  {
    code: 3033,
    name: 'Console',
    params: [
      { name: 'stringMode', type: 'bitfield',  },
      { name: 'operation', type: 'int',  },
      { name: 'flags', type: 'bitfield',  },
      { name: 'target', type: 'int',  },
      { name: 'extra', type: 'int',  },
    ],
  },
]
