import type { Database, EventCommand } from 'rpgrt'
import { COMMAND_SIGNATURES } from '../../data/command-signatures/index.js'
import type { Location } from '../../diagnostics/diagnostic.js'
import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommandList, type CommandList } from './walk.js'

// Commands whose two leading parameters are (actor mode, actor id). EasyRPG
// resolves those through Game_Interpreter::GetActors: mode 0 = whole party,
// mode 1 = the literal actor in parameters[1], mode 2 = the actor id stored in
// the variable in parameters[1]. Maniac patch modes exist beyond 2 and are not
// literal, so they are skipped.
const ACTOR_COMMANDS = new Set([10410, 10420, 10430, 10440, 10450, 10460, 10470, 10480, 10490, 1008, 1009])
const LITERAL_ACTOR_MODE = 1

// The 2k3-only commands. RPG Maker 2000 has no database classes and no
// battle command list, so these codes never appear in a 2k project.
const CHANGE_CLASS = 1008
const CHANGE_BATTLE_COMMANDS = 1009
const CHANGE_ITEMS = 10320
const OPEN_SHOP = 10720
const CHANGE_MAP_TILESET = 11710
const SHOW_BATTLE_ANIMATION = 11210
const SHOW_BATTLE_ANIMATION_B = 13260
const CHANGE_MONSTER_CONDITION = 13130

const SOURCE = {
  actor: 'the runtime reports an invalid actor and the command does nothing',
  skill: 'the runtime skips the skill, and does the same when removing it',
  equipment: 'the runtime skips the command',
  state: 'the runtime skips the state change',
  class: 'the runtime skips the class change',
  battleCommand: 'the runtime skips the addition',
  item: 'the runtime ignores the item',
  shopItem: 'the runtime drops the item from the shop',
  chipset: 'the runtime keeps the previous chipset',
  animation: 'the runtime skips the animation',
  battleAnimation: 'the runtime skips the animation',
} as const

type TableKey = 'actors' | 'items' | 'skills' | 'states' | 'classes' | 'chipsets' | 'animations' | 'battlecommands'

const TABLE_LABELS: Record<TableKey, string> = {
  actors: 'Actor',
  items: 'Item',
  skills: 'Skill',
  states: 'State',
  classes: 'Class',
  chipsets: 'Chipset',
  animations: 'Animation',
  battlecommands: 'Battle Command',
}

interface Slot {
  table: TableKey
  id: number
  /** Parameter index/indices the id came from, e.g. "parameters[1]". */
  parameter: string
  source: string
}

interface DatabaseIndex {
  actors: Set<number>
  items: Set<number>
  skills: Set<number>
  states: Set<number>
  classes: Set<number>
  chipsets: Set<number>
  animations: Set<number>
  battlecommands: Set<number>
}

/** A command list plus how to name its first command in the message. */
interface ListContext {
  list: CommandList
  /** Prefix that includes the troop/page, because Location has no troop field. */
  prefix?: (commandIndex: number) => string
  inBattle: boolean
}

export const dbIdMissing: Rule = {
  id: 'commands/db-id-missing',
  defaultSeverity: 'hint',
  check: (project) => {
    const database = project.database
    if (database === undefined) return []
    const index = buildIndex(database)
    const findings: Finding[] = []
    forEachCommandList(project, (list) => {
      collectList({ list, inBattle: false }, index, findings)
    })
    for (const troop of database.troops) {
      for (const page of troop.pages) {
        collectList(
          {
            list: {
              commands: page.eventCommands,
              locate: () => ({ file: 'RPG_RT.ldb' }),
            },
            prefix: (commandIndex) => `Troop #${troop.id} page #${page.id} command #${commandIndex}`,
            inBattle: true,
          },
          index,
          findings,
        )
      }
    }
    return findings
  },
}

function buildIndex(database: Database): DatabaseIndex {
  return {
    actors: new Set(database.actors.map((record) => record.id)),
    items: new Set(database.items.map((record) => record.id)),
    skills: new Set(database.skills.map((record) => record.id)),
    states: new Set(database.states.map((record) => record.id)),
    classes: new Set(database.classes.map((record) => record.id)),
    chipsets: new Set(database.chipsets.map((record) => record.id)),
    animations: new Set(database.animations.map((record) => record.id)),
    battlecommands: new Set((database.battlecommands?.commands ?? []).map((record) => record.id)),
  }
}

function collectList(context: ListContext, index: DatabaseIndex, findings: Finding[]): void {
  // Keep one finding per (command, table, id) inside a single command list. A
  // list that runs the same broken command twice should not print twice; the
  // count keeps that information.
  const groups = new Map<
    string,
    { commandCode: number; slot: Slot; location: Location; count: number; commandIndex: number }
  >()

  context.list.commands.forEach((command, commandIndex) => {
    for (const slot of commandSlots(command, context.inBattle)) {
      if (!Number.isInteger(slot.id) || slot.id <= 0) continue
      if (index[slot.table].has(slot.id)) continue
      const key = `${command.code}|${slot.table}|${slot.id}`
      const existing = groups.get(key)
      if (existing !== undefined) {
        existing.count += 1
        continue
      }
      groups.set(key, {
        commandCode: command.code,
        slot,
        location: context.list.locate(commandIndex),
        count: 1,
        commandIndex,
      })
    }
  })

  for (const group of groups.values()) {
    const name = COMMAND_SIGNATURES.get(group.commandCode)?.name ?? ''
    const where = context.prefix === undefined ? describeLocation(group.location) : context.prefix(group.commandIndex)
    const times = group.count > 1 ? `${group.count} occurrences, first at ` : ''
    findings.push({
      message: `${where}: ${times}command ${group.commandCode} ${name} (${group.slot.parameter}) references ${TABLE_LABELS[group.slot.table]} #${group.slot.id}, which does not exist in the ${TABLE_LABELS[group.slot.table].toLowerCase()} table; ${group.slot.source}`,
      ...(context.prefix === undefined ? { location: group.location } : { location: { file: 'RPG_RT.ldb' } }),
    })
  }
}

/**
 * Returns every database id that the command reads as a literal. Variable
 * indirection and non-literal modes return no slot: those ids cannot be known
 * without running the game.
 */
function commandSlots(command: EventCommand, inBattle: boolean): Slot[] {
  const parameters = command.parameters
  const slots: Slot[] = []
  const add = (table: TableKey, id: number | undefined, parameter: string, source: string): void => {
    if (id !== undefined) slots.push({ table, id, parameter, source })
  }

  if (inBattle) {
    // Battle event pages only reach the battle interpreter, so only battle
    // commands are meaningful here. 13130 is also caught by the map-event
    // rules when it appears outside a troop page.
    if (command.code === CHANGE_MONSTER_CONDITION) {
      // remove = parameters[1] > 0, state id = parameters[2]
      // (src/game_interpreter_battle.cpp:445-461).
      add('states', parameters[2], 'parameters[2]', SOURCE.state)
    } else if (command.code === SHOW_BATTLE_ANIMATION_B) {
      // animation id = parameters[0] (src/game_interpreter_battle.cpp:479-480).
      add('animations', parameters[0], 'parameters[0]', SOURCE.battleAnimation)
    }
    return slots
  }

  if (command.code === CHANGE_MONSTER_CONDITION) return slots

  const actorCommand = ACTOR_COMMANDS.has(command.code)
  if (actorCommand && parameters[0] === LITERAL_ACTOR_MODE) {
    // Mode 1 is "Hero" = the literal actor id in parameters[1]; mode 0 is the
    // whole party and mode 2 reads a variable (src/game_interpreter.cpp:1574-1603).
    add('actors', parameters[1], 'parameters[1]', SOURCE.actor)
  }

  switch (command.code) {
    case 10440: // ChangeSkills: remove = parameters[2] != 0; skill id = literal parameters[4] when parameters[3] == 0 (src/game_interpreter.cpp:1844-1846)
      if (parameters[3] === 0) add('skills', parameters[4], 'parameters[4]', SOURCE.skill)
      break
    case 10450: // ChangeEquipment: parameters[2] == 0 means a specific item, parameters[3] == 0 means its id is literal parameters[4] (src/game_interpreter.cpp:1864-1868)
      if (parameters[2] === 0 && parameters[3] === 0) add('items', parameters[4], 'parameters[4]', SOURCE.equipment)
      break
    case 10480: // ChangeCondition: state id = parameters[3] (src/game_interpreter.cpp:1969-1970)
      add('states', parameters[3], 'parameters[3]', SOURCE.state)
      break
    case CHANGE_CLASS: // 2k3 only; class id = parameters[2], 0 means "no class" (src/game_interpreter.cpp:4147-4168)
      add('classes', parameters[2], 'parameters[2]', SOURCE.class)
      break
    case CHANGE_BATTLE_COMMANDS: // 2k3 only; add = parameters[3] != 0, command id = parameters[2] (src/game_interpreter.cpp:4192-4201)
      if (parameters[3] !== 0) add('battlecommands', parameters[2], 'parameters[2]', SOURCE.battleCommand)
      break
    case CHANGE_ITEMS: // parameters[1] == 0 means the literal item id in parameters[2] (src/game_interpreter.cpp:1694-1702)
      if (parameters[1] === 0) add('items', parameters[2], 'parameters[2]', SOURCE.item)
      break
    case OPEN_SHOP: // item ids are the variable-length tail starting at parameters[4] (src/game_interpreter_map.cpp:421-424)
      for (let i = 4; i < parameters.length; i += 1) add('items', parameters[i], `parameters[${i}]`, SOURCE.shopItem)
      break
    case CHANGE_MAP_TILESET: // chipset id = parameters[0]; Maniac reads the type bitfield from parameters[1], low nibble 0 = literal (src/game_interpreter_shared.cpp:136-151, src/game_interpreter.cpp:3454-3461)
      if (((parameters[1] ?? 0) & 0xf) === 0) add('chipsets', parameters[0], 'parameters[0]', SOURCE.chipset)
      break
    case SHOW_BATTLE_ANIMATION: // animation id = parameters[0] (src/game_interpreter_map.cpp:706-726)
      add('animations', parameters[0], 'parameters[0]', SOURCE.animation)
      break
    default:
      break
  }

  return slots
}

// Referenced by the lead when wiring the registry; the string above is the
// message suffix convention, this keeps the rule self-documenting.
