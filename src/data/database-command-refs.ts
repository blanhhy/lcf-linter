import type { EventCommand } from 'rpgrt'

// This mapping deliberately duplicates the code -> parameter table in
// src/rules/commands/db-id-missing.ts:183-247 (`commandSlots`). That helper is
// private to the rule and validates ids against the database; this one is the
// usage-analysis view (it also reports variable indirection as "dynamic" and
// knows about troop/common-event roots). Keep the two in sync when a command
// gains a new database parameter.
export type CommandRefTable =
  | 'actors'
  | 'items'
  | 'skills'
  | 'states'
  | 'classes'
  | 'chipsets'
  | 'animations'
  | 'battlecommands'
  | 'troops'
  | 'commonevents'

export interface CommandRef {
  table: CommandRefTable
  id: number
  /** Parameter index/indices the id came from, e.g. "parameters[1]". */
  parameter: string
}

export interface CommandReferences {
  /** Literal database ids the command reads. */
  refs: CommandRef[]
  /** Tables whose record cannot be resolved statically (variable indirection). */
  dynamic: CommandRefTable[]
}

// Same set and actor-mode convention as db-id-missing.ts: first two parameters
// are (mode, id), mode 1 = literal actor, mode 2 = actor id stored in a variable.
// EasyRPG GetActors: src/game_interpreter.cpp:1574-1603.
const ACTOR_COMMANDS = new Set([10410, 10420, 10430, 10440, 10450, 10460, 10470, 10480, 10490, 1008, 1009])
const LITERAL_ACTOR_MODE = 1
const VARIABLE_ACTOR_MODE = 2

const CHANGE_CLASS = 1008
const CHANGE_BATTLE_COMMANDS = 1009
const CHANGE_HERO_NAME = 10610
const CHANGE_HERO_TITLE = 10620
const CHANGE_SPRITE_ASSOCIATION = 10630
const CHANGE_ACTOR_FACE = 10640
const CHANGE_ITEMS = 10320
const CHANGE_PARTY_MEMBERS = 10330
const CHANGE_SKILLS = 10440
const CHANGE_EQUIPMENT = 10450
const CHANGE_CONDITION = 10480
const START_BATTLE = 10710
const OPEN_SHOP = 10720
const SHOW_BATTLE_ANIMATION = 11210
const CALL_EVENT = 12330
const CHANGE_MAP_TILESET = 11710
const SHOW_BATTLE_ANIMATION_B = 13260
const CHANGE_MONSTER_CONDITION = 13130

function positive(id: number | undefined): id is number {
  return id !== undefined && Number.isInteger(id) && id > 0
}

/**
 * Returns every database id a command reads as a literal, plus the tables it
 * reads through a variable (the ids are only known at runtime).
 */
export function commandReferences(command: EventCommand, inBattle: boolean): CommandReferences {
  const parameters = command.parameters
  const refs: CommandRef[] = []
  const dynamic: CommandRefTable[] = []
  const add = (table: CommandRefTable, id: number | undefined, parameter: string): void => {
    if (positive(id)) refs.push({ table, id, parameter })
  }
  const variable = (table: CommandRefTable): void => {
    if (!dynamic.includes(table)) dynamic.push(table)
  }

  if (inBattle) {
    // Troop pages only reach the battle interpreter.
    if (command.code === CHANGE_MONSTER_CONDITION) {
      // state id = parameters[2] (src/game_interpreter_battle.cpp:445-461).
      add('states', parameters[2], 'parameters[2]')
    } else if (command.code === SHOW_BATTLE_ANIMATION_B) {
      // animation id = parameters[0] (src/game_interpreter_battle.cpp:479-480).
      add('animations', parameters[0], 'parameters[0]')
    }
    return { refs, dynamic }
  }

  // Actor-target commands also appear in troop pages in broken projects; the
  // battle interpreter ignores them, so only the map interpreter is modelled
  // here (db-id-missing does the same).
  if (command.code === CHANGE_MONSTER_CONDITION) return { refs, dynamic }

  const actorCommand = ACTOR_COMMANDS.has(command.code)
  if (actorCommand) {
    const mode = parameters[0]
    if (mode === VARIABLE_ACTOR_MODE) variable('actors')
    else if (mode === LITERAL_ACTOR_MODE) add('actors', parameters[1], 'parameters[1]')
  }

  switch (command.code) {
    case CHANGE_CLASS:
      // Class id = parameters[2], 0 means "no class" (src/game_interpreter.cpp:4147-4168).
      add('classes', parameters[2], 'parameters[2]')
      break
    case CHANGE_BATTLE_COMMANDS:
      // add = parameters[3] != 0, command id = parameters[2]
      // (src/game_interpreter.cpp:4192-4201).
      if (parameters[3] !== 0) add('battlecommands', parameters[2], 'parameters[2]')
      break
    case CHANGE_ITEMS:
      // parameters[1] == 0 means the literal item id in parameters[2]
      // (src/game_interpreter.cpp:1694-1702).
      if (parameters[1] === 0) add('items', parameters[2], 'parameters[2]')
      else variable('items')
      break
    case CHANGE_SKILLS:
      // parameters[3] == 0 means the literal skill id in parameters[4]
      // (src/game_interpreter.cpp:1844-1846).
      if (parameters[3] === 0) add('skills', parameters[4], 'parameters[4]')
      else variable('skills')
      break
    case CHANGE_EQUIPMENT:
      // parameters[2] == 0 means a specific item, parameters[3] == 0 means its
      // id is literal parameters[4] (src/game_interpreter.cpp:1864-1868).
      if (parameters[2] === 0) {
        if (parameters[3] === 0) add('items', parameters[4], 'parameters[4]')
        else variable('items')
      }
      break
    case CHANGE_CONDITION:
      // state id = parameters[3] (src/game_interpreter.cpp:1969-1970).
      add('states', parameters[3], 'parameters[3]')
      break
    case CHANGE_PARTY_MEMBERS:
      // parameters[0] == 0 adds, otherwise removes; parameters[1] != 0 means the
      // actor id comes from a variable (src/game_interpreter.cpp:1709-1727).
      // Only "add" is a usage root: a removed actor must already have been used.
      if (parameters[1] !== 0) variable('actors')
      else if (parameters[0] === 0) add('actors', parameters[2], 'parameters[2]')
      break
    case CHANGE_HERO_NAME:
    case CHANGE_HERO_TITLE:
      // actor id = parameters[0]; parameters[1] bit 0 selects variable mode
      // (src/game_interpreter.cpp:2193-2216).
      if (((parameters[1] ?? 0) & 1) === 0) add('actors', parameters[0], 'parameters[0]')
      else variable('actors')
      break
    case CHANGE_SPRITE_ASSOCIATION:
      // actor id = parameters[0]; parameters[3] bit 0 selects variable mode
      // (src/game_interpreter.cpp:2219-2234).
      if (((parameters[3] ?? 0) & 1) === 0) add('actors', parameters[0], 'parameters[0]')
      else variable('actors')
      break
    case CHANGE_ACTOR_FACE:
      // actor id = parameters[0]; parameters[2] bit 0 selects variable mode
      // (src/game_interpreter.cpp:2237-2248).
      if (((parameters[2] ?? 0) & 1) === 0) add('actors', parameters[0], 'parameters[0]')
      else variable('actors')
      break
    case START_BATTLE:
      // parameters[0] == 0 means the literal troop id in parameters[1]
      // (src/game_interpreter_map.cpp:287-303).
      if (parameters[0] === 0) add('troops', parameters[1], 'parameters[1]')
      else variable('troops')
      break
    case OPEN_SHOP:
      // item ids are the variable-length tail starting at parameters[4]
      // (src/game_interpreter_map.cpp:390-424).
      for (let index = 4; index < parameters.length; index += 1) {
        add('items', parameters[index], `parameters[${String(index)}]`)
      }
      break
    case CHANGE_MAP_TILESET:
      // chipset id = parameters[0]; Maniac reads the type bitfield from
      // parameters[1], low nibble 0 = literal
      // (src/game_interpreter_shared.cpp:136-151, src/game_interpreter.cpp:3454-3461).
      if (((parameters[1] ?? 0) & 0xf) === 0) add('chipsets', parameters[0], 'parameters[0]')
      else variable('chipsets')
      break
    case SHOW_BATTLE_ANIMATION:
      // animation id = parameters[0] (src/game_interpreter_map.cpp:706-726).
      add('animations', parameters[0], 'parameters[0]')
      break
    case CALL_EVENT:
      // parameters[0]: 0 = common event id in parameters[1]; 3/4 = Maniac
      // variable indirection; 1/2 = map events, not database records
      // (src/game_interpreter.cpp:4081-4115).
      if (parameters[0] === 0) add('commonevents', parameters[1], 'parameters[1]')
      else if (parameters[0] === 3 || parameters[0] === 4) variable('commonevents')
      break
    default:
      break
  }

  return { refs, dynamic }
}
