import type { CommandSignature } from './types.js'
import { everywhere, everywhereRange } from './types.js'

/**
 * Battle-event commands. EasyRPG dispatches these through
 * Game_Interpreter_Battle, and the interpreter gates the 2k3-only ones with
 * `Player::IsRPG2k3Commands()` (game_interpreter_battle.cpp:268-270, 286-288,
 * 344-346): on a 2k game those commands are skipped whole, so their mode slots
 * have no rpg_rt_2k domain. The manual titles are the editor's ("Change Enemy
 * HP", "Change Battleback", "Abort Battle"); EasyRPG names the handlers
 * ChangeMonsterHP / ChangeBattleBG / TerminateBattle.
 */
export const BATTLE_SIGNATURES: readonly CommandSignature[] = [
  {
    code: 1005,
    name: 'CallCommonEvent',
    minParams: 1,
    params: [
      {
        name: 'commonEventId',
        type: 'ref',
      },
    ],
  },
  {
    code: 1006,
    name: 'ForceFlee',
    minParams: 3,
    params: [
      {
        name: 'mode',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1, 2], easyrpg: [0, 1, 2], maniacs: [0, 1, 2] },
      },
      {
        name: 'enemyIndex',
        type: 'ref',
        active: (parameters) => parameters[0] === 2,
      },
      {
        name: 'ignoreSurrounded',
        type: 'bool',
      },
    ],
  },
  {
    code: 1007,
    name: 'EnableCombo',
    minParams: 3,
    // The 2003 manual extraction has no page for this command ("Enable Combo",
    // "Setup Battle Combo" and "Combo" all match nothing) and R48 itself marks it
    // "(2k3?)" (CommandsGI_B.scm:25); R48's slot list is the primary source.
    params: [
      {
        name: 'actorId',
        type: 'ref',
      },
      {
        name: 'commandId',
        type: 'ref',
      },
      {
        name: 'uses',
        type: 'int',
      },
    ],
  },
  {
    code: 13110,
    name: 'ChangeMonsterHP',
    minParams: 5,
    // The 2000 page (testbed/out/manual/utf8/becmd/13.htm:22) offers only
    // constant (0~9999) or variable, so the percentage mode is a 2k3 addition;
    // EasyRPG still evaluates it on 2k.
    params: [
      {
        name: 'enemyIndex',
        type: 'ref',
      },
      {
        name: 'remove',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'valueMode',
        type: 'enum',
        domains: { rpg_rt_2k: [0, 1], rpg_rt_2k3: [0, 1, 2], easyrpg: [0, 1, 2], maniacs: [0, 1, 2] },
      },
      {
        name: 'value',
        type: 'int',
      },
      {
        name: 'lethal',
        type: 'bool',
      },
    ],
  },
  {
    code: 13120,
    name: 'ChangeMonsterMP',
    minParams: 4,
    // The 2000 page (testbed/out/manual/utf8/becmd/14.htm:16-20) has the same
    // two operands.
    params: [
      {
        name: 'enemyIndex',
        type: 'ref',
      },
      {
        name: 'remove',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'valueMode',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'value',
        type: 'int',
      },
    ],
  },
  {
    code: 13130,
    name: 'ChangeMonsterCondition',
    minParams: 3,
    // The 2000 manual calls the same command an enemy status change
    // (testbed/out/manual/utf8/becmd/15.htm:16-20) and its operand is
    // add/remove there as well.
    params: [
      {
        name: 'enemyIndex',
        type: 'ref',
      },
      {
        name: 'remove',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'stateId',
        type: 'ref',
      },
    ],
  },
  {
    code: 13150,
    name: 'ShowHiddenMonster',
    minParams: 1,
    // The 2003 manual extraction has no page for this command ("Show Hidden
    // Monster"/"Unhide"/"hidden" match nothing outside tilesetproperties.htm);
    // the 2000 manual calls it enemy appearance (becmd/16.htm:12).
    params: [
      {
        name: 'enemyIndex',
        type: 'ref',
      },
    ],
  },
  {
    code: 13210,
    name: 'ChangeBattleBG',
    minParams: 0,
    params: [
      {
        name: 'background',
        type: 'string',
      },
    ],
  },
  {
    code: 13410,
    name: 'TerminateBattle',
    minParams: 0,
    params: [
      {
        name: 'unusedString',
        type: 'string',
      },
    ],
  },
  {
    code: 10710,
    name: 'EnemyEncounter',
    minParams: 6,
    params: [
      {
        name: 'troopMode',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'troopId',
        type: 'ref',
      },
      {
        name: 'battleType',
        type: 'enum',
        domains: everywhere([0, 1, 2]),
      },
      {
        name: 'escapeMode',
        type: 'enum',
        domains: everywhere([0, 1, 2]),
      },
      {
        name: 'defeatMode',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'firstStrike',
        type: 'bool',
      },
      {
        name: 'battleMode',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1, 2, 3, 4], easyrpg: [0, 1, 2, 3, 4], maniacs: [0, 1, 2, 3, 4] },
        active: (parameters) => parameters.length > 6,
      },
      {
        name: 'formation',
        type: 'int',
        active: (parameters) => parameters[2] === 1,
      },
      {
        name: 'terrainId',
        type: 'ref',
        active: (parameters) => parameters[2] === 2,
      },
    ],
  },
  {
    code: 10720,
    name: 'OpenShop',
    minParams: 4,
    params: [
      {
        name: 'buySellType',
        type: 'enum',
        domains: everywhere([0, 1, 2]),
      },
      {
        name: 'shopType',
        type: 'enum',
        domains: everywhere([0, 1, 2]),
      },
      {
        name: 'hasInnerCode',
        type: 'bool',
      },
      {
        name: 'reserved',
        type: 'int',
      },
    ],
  },
  {
    code: 10730,
    name: 'ShowInn',
    minParams: 3,
    params: [
      {
        name: 'messageMode',
        type: 'bool',
      },
      {
        name: 'price',
        type: 'range',
        ranges: everywhereRange(0, 999999),
      },
      {
        name: 'hasInnerCode',
        type: 'bool',
      },
    ],
  },
  {
    code: 10740,
    name: 'EnterHeroName',
    minParams: 3,
    params: [
      {
        name: 'actorId',
        type: 'ref',
      },
      {
        name: 'charset',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'showDefaultName',
        type: 'bool',
      },
    ],
  },
  {
    code: 13260,
    name: 'ShowBattleAnimation_B',
    minParams: 3,
    params: [
      {
        name: 'animationId',
        type: 'ref',
      },
      {
        name: 'target',
        type: 'int',
      },
      {
        name: 'wait',
        type: 'bool',
      },
      {
        name: 'targetPlayerParty',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1], easyrpg: [0, 1], maniacs: [0, 1] },
        active: (parameters) => parameters.length > 3,
      },
    ],
  },
  {
    code: 13310,
    name: 'ConditionalBranch_B',
    minParams: 5,
    params: [
      {
        name: 'condition',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1, 2, 3, 4, 5], easyrpg: [0, 1, 2, 3, 4, 5], maniacs: [0, 1, 2, 3, 4, 5] },
      },
      {
        name: 'conditionTarget',
        type: 'int',
        active: (parameters) => parameters[0] !== undefined && parameters[0] >= 0 && parameters[0] <= 5,
      },
      {
        name: 'comparisonMode',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1], easyrpg: [0, 1], maniacs: [0, 1] },
        active: (parameters) => parameters[0] === 0 || parameters[0] === 1,
      },
      {
        name: 'comparisonValue',
        type: 'int',
        active: (parameters) => parameters[0] === 1,
      },
      {
        name: 'operator',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1, 2, 3, 4, 5], easyrpg: [0, 1, 2, 3, 4, 5], maniacs: [0, 1, 2, 3, 4, 5] },
        active: (parameters) => parameters[0] === 1,
      },
    ],
  },
  // The 2k3 class system has no 2000 counterpart: [Change Class] is a 2k3-only
  // command and EasyRPG returns before reading any parameter on a 2k game
  // (game_interpreter.cpp:4148-4150). The editor page offers a target, a class,
  // a level reset and two independent effect choices
  // (testbed/out/manual2003/changeactorclass.htm:97-102).
  {
    code: 1008,
    name: 'ChangeClass',
    minParams: 7,
    params: [
      {
        name: 'targetMode',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1, 2], easyrpg: [0, 1, 2], maniacs: [0, 1, 2] },
      },
      {
        name: 'actorId',
        type: 'ref',
        active: (parameters) => parameters[0] !== 0,
      },
      {
        name: 'classId',
        type: 'ref',
      },
      {
        name: 'level1',
        type: 'bool',
      },
      {
        name: 'skillMode',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1, 2], easyrpg: [0, 1, 2], maniacs: [0, 1, 2] },
      },
      {
        name: 'paramMode',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1, 2, 3], easyrpg: [0, 1, 2, 3], maniacs: [0, 1, 2, 3] },
      },
      {
        name: 'showMessage',
        type: 'bool',
      },
    ],
  },
  // changebattlecommands.htm:97: the [Command] dropdown includes "All", which
  // only [Remove] may use. R48 stores the same four slots
  // (CommandsGI_0.scm:699-709). EasyRPG skips the command on a 2k game.
  {
    code: 1009,
    name: 'ChangeBattleCommands',
    minParams: 4,
    params: [
      {
        name: 'targetMode',
        type: 'enum',
        domains: { rpg_rt_2k3: [0, 1, 2], easyrpg: [0, 1, 2], maniacs: [0, 1, 2] },
      },
      {
        name: 'actorId',
        type: 'ref',
        active: (parameters) => parameters[0] !== 0,
      },
      {
        name: 'commandId',
        type: 'ref',
      },
      {
        name: 'add',
        type: 'bool',
      },
    ],
  },
  // Neither manual extraction has a page for this command, so R48's 2k command
  // list and its damage description are the primary source
  // (CommandsGI_0.scm:289-303). EasyRPG reads all eight slots with no engine
  // gate (game_interpreter.cpp:664-665, 2003-2028).
  {
    code: 10500,
    name: 'SimulatedAttack',
    minParams: 8,
    params: [
      {
        name: 'targetMode',
        type: 'enum',
        domains: everywhere([0, 1, 2]),
      },
      {
        name: 'actorId',
        type: 'ref',
        active: (parameters) => parameters[0] !== 0,
      },
      {
        name: 'atk',
        type: 'int',
      },
      {
        name: 'defMod',
        type: 'int',
      },
      {
        name: 'spiMod',
        type: 'int',
      },
      {
        name: 'variance',
        type: 'int',
      },
      {
        name: 'storeToVariable',
        type: 'bool',
      },
      {
        name: 'variableId',
        type: 'ref',
        active: (parameters) => parameters[6] !== 0,
      },
    ],
  },
  // Branch-head annotations the editor inserts for the [Battle Processing]
  // handlers. They carry no parameter: R48 declares only the string slot and
  // layout directives (CommandsGI_M.scm:26-32), and EasyRPG dispatches them with
  // a minimum size of 0 while CommandOptionGeneric reads only com.indent
  // (game_interpreter_map.cpp:197, 374-376; game_interpreter.cpp:913-923).
  // The battle conditional branch's else and closing markers. 13310 opens the
  // block, 23310 starts the "conditions do not apply" half, 23311 closes it
  // (battleeventsa.htm:127; R48 CommandsGI_B.scm:88-107). EasyRPG gives both a
  // minimum size of 0 and never reads a parameter
  // (game_interpreter_battle.cpp:249-252, 635-641).
  {
    code: 23310,
    name: 'ElseBranch_B',
    minParams: 0,
    params: [],
  },
  {
    code: 23311,
    name: 'EndBranch_B',
    minParams: 0,
    params: [],
  },
]
