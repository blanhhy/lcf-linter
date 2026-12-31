import type { CommandSignature } from './types.js'
import { everywhere } from './types.js'

/**
 * Sound, movie, key-input, map-graphics and system-screen commands. The
 * editor titles are the manual's ("Play BGM", "Change Parallax Setup", "Add/
 * Remove Teleport Target", ...); EasyRPG names the handlers PlayBGM /
 * ChangePBG / TeleportTargets / ChangeMainMenuAccess.
 *
 * Commands that carry a music, sound, movie or parallax name keep it in
 * `com.string`, not in `com.parameters` (R48's `(p _ string)` slot is the
 * string), so the name is described in a comment rather than as a param.
 * The `params` arrays therefore start at com.parameters[0].
 */
export const SYSTEM_SIGNATURES: readonly CommandSignature[] = [
  // Name in com.string; Maniacs stores a value-mode nibble in parameter 4
  // (ValueOrVariableBitfield(com, 4, ...), game_interpreter.cpp:2079-2084).
  // R48 CommandsGI_0.scm:310-317.
  {
    code: 11510,
    name: 'PlayBGM',
    minParams: 4,
    params: [
      {
        name: 'fadein',
        type: 'int',
      },
      {
        name: 'volume',
        type: 'int',
      },
      {
        name: 'tempo',
        type: 'int',
      },
      {
        name: 'balance',
        type: 'int',
      },
    ],
  },
  {
    code: 11520,
    name: 'FadeOutBGM',
    minParams: 1,
    params: [
      {
        name: 'fadeout',
        type: 'int',
      },
    ],
  },
  // MemorizeBGM copies the current music to stored_music and PlayMemorizedBGM
  // plays it back; neither has parameters (game_system.h:642-648; R48
  // CommandsGI_0.scm:518-524).
  {
    code: 11530,
    name: 'MemorizeBGM',
    minParams: 0,
    params: [],
  },
  {
    code: 11540,
    name: 'PlayMemorizedBGM',
    minParams: 0,
    params: [],
  },
  // Name in com.string; Maniacs stores a value-mode nibble in parameter 3
  // (ValueOrVariableBitfield(com, 3, ...), game_interpreter.cpp:2099-2104).
  {
    code: 11550,
    name: 'PlaySound',
    minParams: 3,
    params: [
      {
        name: 'volume',
        type: 'int',
      },
      {
        name: 'tempo',
        type: 'int',
      },
      {
        name: 'balance',
        type: 'int',
      },
    ],
  },
  // Name in com.string (R48 CommandsGI_M.scm:234-240).
  {
    code: 11560,
    name: 'PlayMovie',
    minParams: 5,
    params: [
      {
        name: 'mode',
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
        name: 'width',
        type: 'int',
      },
      {
        name: 'height',
        type: 'int',
      },
    ],
  },
  {
    code: 11610,
    name: 'KeyInputProc',
    minParams: 5,
    params: [
      {
        name: 'variableId',
        type: 'ref',
      },
      {
        name: 'wait',
        type: 'bool',
      },
      {
        name: 'oldDirectionMask',
        type: 'bool',
      },
      {
        name: 'decisionKey',
        type: 'bool',
      },
      {
        name: 'cancelKey',
        type: 'bool',
      },
      {
        name: 'shiftKey',
        type: 'bool',
      },
      {
        name: 'downKey',
        type: 'bool',
      },
      {
        name: 'leftKey',
        type: 'bool',
      },
      {
        name: 'rightKey',
        type: 'bool',
      },
      {
        name: 'upKey',
        type: 'bool',
      },
    ],
  },
  // Maniacs uses parameter 1 as a value-mode nibble
  // (ValueOrVariableBitfield(com, 1, 0, 0), game_interpreter.cpp:3455).
  {
    code: 11710,
    name: 'ChangeMapTileset',
    minParams: 1,
    params: [
      {
        name: 'chipsetId',
        type: 'int',
      },
    ],
  },
  // Name in com.string. Maniacs uses parameter 6 as a value-mode nibble and
  // reads the speeds through it (game_interpreter.cpp:3479-3484).
  {
    code: 11720,
    name: 'ChangePBG',
    minParams: 6,
    params: [
      {
        name: 'scrollHorz',
        type: 'bool',
      },
      {
        name: 'scrollVert',
        type: 'bool',
      },
      {
        name: 'autoHorz',
        type: 'bool',
      },
      {
        name: 'autoHorzSpeed',
        type: 'int',
      },
      {
        name: 'autoVert',
        type: 'bool',
      },
      {
        name: 'autoVertSpeed',
        type: 'int',
      },
    ],
  },
  {
    code: 11740,
    name: 'ChangeEncounterSteps',
    minParams: 1,
    params: [
      {
        name: 'steps',
        type: 'int',
      },
    ],
  },
  // Tile ids are relative to the tile plane: 5000 for the lower layer,
  // 10000 for the upper layer, and EasyRPG does not range-check them
  // (R48 CommandsGI_0.scm:555-561; game_interpreter.cpp:3504-3518).
  {
    code: 11750,
    name: 'TileSubstitution',
    minParams: 3,
    params: [
      {
        name: 'upperLayer',
        type: 'bool',
      },
      {
        name: 'oldTileId',
        type: 'int',
      },
      {
        name: 'newTileId',
        type: 'int',
      },
    ],
  },
  // Name in com.string. Removing uses only mapId; adding uses every slot, and
  // the switch id is uninitialized when no switch is required
  // (R48 SchemaScriptingMonolith.scm:518-530).
  {
    code: 11810,
    name: 'TeleportTargets',
    minParams: 6,
    params: [
      {
        name: 'remove',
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
        active: (parameters) => parameters[0] === 0,
      },
      {
        name: 'y',
        type: 'int',
        active: (parameters) => parameters[0] === 0,
      },
      {
        name: 'switchOn',
        type: 'bool',
        active: (parameters) => parameters[0] === 0,
      },
      {
        name: 'switchId',
        type: 'ref',
        active: (parameters) => parameters[0] === 0 && (parameters[4] ?? 0) !== 0,
      },
    ],
  },
  {
    code: 11820,
    name: 'ChangeTeleportAccess',
    minParams: 1,
    params: [
      {
        name: 'allowed',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
    ],
  },
  // Switch id is uninitialized when useSwitch is 0
  // (R48 CommandsGI_0.scm:575-584).
  {
    code: 11830,
    name: 'EscapeTarget',
    minParams: 5,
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
        name: 'switchOn',
        type: 'bool',
      },
      {
        name: 'switchId',
        type: 'ref',
        active: (parameters) => (parameters[3] ?? 0) !== 0,
      },
    ],
  },
  {
    code: 11840,
    name: 'ChangeEscapeAccess',
    minParams: 1,
    params: [
      {
        name: 'allowed',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
    ],
  },
  /*
   * OpenSaveMenu has no parameters in the base editor (opensavemenu.htm:90-95;
   * R48 CommandsGI_M.scm:246-248). EasyRPG's Maniacs build overloads
   * parameter 0 with a system-function selector: 1 load, 2 main menu, 3
   * fullscreen, 4 video options, 5 debug, 6 license, 7 reset, and 200-209 for
   * the main-menu subscreens, which then use parameters 1-4 as an actor
   * reference (game_interpreter_map.cpp:789-833). The selector is not offered
   * by the manual or by R48, so it gets no domain; the slots are documented
   * with active gates so a non-Maniacs command is not range-checked as if the
   * values were populated.
   */
  {
    code: 11910,
    name: 'OpenSaveMenu',
    minParams: 0,
    params: [
      {
        name: 'systemFunction',
        type: 'int',
      },
      {
        name: 'valueMode',
        type: 'int',
        active: (parameters) => {
          const fn = parameters[0]
          return fn !== undefined && fn >= 200 && fn <= 209
        },
      },
      {
        name: 'value',
        type: 'int',
        active: (parameters) => {
          const fn = parameters[0]
          return fn !== undefined && fn >= 200 && fn <= 209
        },
      },
      {
        name: 'isDbActor',
        type: 'int',
        active: (parameters) => {
          const fn = parameters[0]
          return fn !== undefined && fn >= 200 && fn <= 209
        },
      },
      {
        name: 'actorIndex',
        type: 'int',
        active: (parameters) => {
          const fn = parameters[0]
          return fn !== undefined && fn >= 200 && fn <= 209
        },
      },
    ],
  },
  {
    code: 11930,
    name: 'ChangeSaveAccess',
    minParams: 1,
    params: [
      {
        name: 'allowed',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
    ],
  },
  {
    code: 11950,
    name: 'OpenMainMenu',
    minParams: 0,
    params: [],
  },
  {
    code: 11960,
    name: 'ChangeMainMenuAccess',
    minParams: 1,
    params: [
      {
        name: 'allowed',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
    ],
  },
  // The five commands the English 2k3 release added. R48 marks them
  // "(2K3-E Only)" (CommandsGI_0.scm:711-717 for 5002/5004,
  // CommandsGI_M.scm:254-264 for 5001/5003/5005), and EasyRPG gates every
  // handler with Player::IsRPG2k3ECommands(), so a 2k or Japanese 2k3 game
  // skips them whole. All five are parameterless: the manual says "There are
  // no settings" on each page and the handlers take no parameter.
  {
    code: 5001,
    name: 'OpenLoadMenu',
    minParams: 0,
    params: [],
  },
  {
    code: 5002,
    name: 'ExitGame',
    minParams: 0,
    params: [],
  },
  {
    code: 5003,
    name: 'ToggleAtbMode',
    minParams: 0,
    params: [],
  },
  {
    code: 5004,
    name: 'ToggleFullscreen',
    minParams: 0,
    params: [],
  },
  {
    code: 5005,
    name: 'OpenVideoOptions',
    minParams: 0,
    params: [],
  },
]
