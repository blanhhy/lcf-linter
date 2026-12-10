import type { Database } from 'rpgrt'
import type { RuntimeId } from '../runtimes/index.js'

/**
 * The largest record id the editor itself lets you create. RPG Maker 2000
 * documents 1..5000 for every database category (manual, database/01.htm),
 * RPG Maker 2003 documents 9999 (databasesettings.htm). Both runtimes load
 * larger lists happily - D:\Games\附魔农场 (2k) stores 6600 switches - so this
 * is an editor convention, not a runtime limit.
 */
export function editorRecordLimit(runtime: RuntimeId): number {
  return runtime === 'rpg_rt_2k' ? 5000 : 9999
}

/** Kept for the reference tables: the widest documented editor limit. */
export const MAX_RECORD_ID = 9999

export type DbSource =
  | 'actors'
  | 'classes'
  | 'skills'
  | 'items'
  | 'enemies'
  | 'troops'
  | 'terrains'
  | 'attributes'
  | 'states'
  | 'animations'
  | 'battleranimations'
  | 'chipsets'
  | 'commonevents'
  | 'switches'
  | 'variables'
  | 'system'
  | 'battlecommands'

export type DbTarget =
  | 'actors'
  | 'classes'
  | 'skills'
  | 'items'
  | 'enemies'
  | 'terrains'
  | 'attributes'
  | 'states'
  | 'animations'
  | 'battleranimations'
  | 'switches'
  | 'variables'
  | 'commonevents'

export const ID_COLLECTIONS = [
  'actors',
  'classes',
  'skills',
  'items',
  'enemies',
  'troops',
  'terrains',
  'attributes',
  'states',
  'animations',
  'battleranimations',
  'chipsets',
  'commonevents',
  'switches',
  'variables',
] as const satisfies readonly DbSource[]

export interface RefValue {
  path: string
  id: number
}

export interface RefField {
  source: DbSource
  target: DbTarget
  dereferenced: boolean
  /** Report one finding per record instead of one per dangling id (for long indexed lists). */
  aggregate?: boolean
  /** Appended to every finding of this field, for states the editor itself produces. */
  note?: string
  /**
   * False when the editor keeps the stale id after the target record is deleted and
   * the runtime copes with it (the field shows "None"). Such a value is a normal
   * editor state, so it is not diagnosed; the field stays in the table for usage
   * analysis.
   */
  reportMissing?: boolean
  read: (record: Record<string, any>, database: Database) => RefValue[]
}


const one = (path: string, id: number): RefValue[] => (id === 0 ? [] : [{ path, id }])
const many = (path: string, ids: readonly number[]): RefValue[] =>
  ids.flatMap((id, index) => one(`${path}[${index}]`, id))
const flags = (path: string, on: readonly boolean[]): RefValue[] =>
  on.flatMap((set, index) => (set ? [{ path: `${path}[${index}]`, id: index + 1 }] : []))
// Stale flags for records that no longer exist are common (deleting an actor leaves
// actorSet[i] set for the old id). RPG_RT never dereferences them, so they are not
// reported: real projects produce thousands of them.
const flagsExisting = (path: string, on: readonly boolean[], existing: number): RefValue[] =>
  on.flatMap((set, index) => (set && index < existing ? [{ path: `${path}[${index}]`, id: index + 1 }] : []))
const when = (condition: boolean, path: string, id: number): RefValue[] =>
  condition ? one(path, id) : []
const learned = (skills: readonly Record<string, any>[]): RefValue[] =>
  skills.flatMap((learning, index) => one(`skills[${index}].skillId`, learning.skillId))
const EQUIPMENT_SLOTS = ['weaponId', 'shieldId', 'armorId', 'helmetId', 'accessoryId'] as const

function troopCondition(key: string, flag: string, target: DbTarget): RefField {
  return {
    source: 'troops',
    target,
    dereferenced: false,
    read: (troop) =>
      (troop.pages as Record<string, any>[]).flatMap((page, index) =>
        when(page.condition.flags[flag] === true, `pages[${index}].condition.${key}`, page.condition[key]),
      ),
  }
}

export const DATABASE_REFS: readonly RefField[] = [
  {
    source: 'actors',
    target: 'classes',
    dereferenced: false,
    // A deleted class leaves the actor's class id behind; the editor shows "(None)"
    // and the runtime falls back to the default class, so this is a normal state.
    reportMissing: false,
    read: (actor) => one('classId', actor.classId),
  },
  {
    source: 'actors',
    target: 'items',
    // Deleting an item leaves the stale id here; the editor shows "None" and the
    // runtime copes, so this is a normal editor state and is not diagnosed.
    dereferenced: false,
    reportMissing: false,
    read: (actor) => EQUIPMENT_SLOTS.flatMap((slot) => one(`initialEquipment.${slot}`, actor.initialEquipment[slot])),
  },
  {
    source: 'actors',
    target: 'skills',
    // Same lazy cleanup as initial equipment: deleting a skill leaves the learned
    // entry, which the editor displays as an empty name and the runtime ignores.
    dereferenced: false,
    reportMissing: false,
    read: (actor) => learned(actor.skills),
  },
  {
    source: 'actors',
    target: 'animations',
    dereferenced: false,
    read: (actor) => one('unarmedAnimation', actor.unarmedAnimation),
  },
  {
    source: 'actors',
    target: 'battleranimations',
    dereferenced: false,
    // The 2k3 default id survives an emptied battler-animation table; the runtime
    // falls back to the default pose.
    reportMissing: false,
    read: (actor) => one('battlerAnimation', actor.battlerAnimation),
  },
  {
    source: 'classes',
    target: 'skills',
    dereferenced: false,
    // Learned-skill list on a class, same lazy cleanup as the actor list.
    reportMissing: false,
    read: (klass) => learned(klass.skills),
  },
  {
    source: 'skills',
    target: 'switches',
    dereferenced: false,
    read: (skill) => when(skill.type === 3, 'switchId', skill.switchId),
  },
  {
    source: 'skills',
    target: 'animations',
    dereferenced: false,
    read: (skill) => one('animationId', skill.animationId),
  },
  {
    source: 'skills',
    target: 'states',
    dereferenced: false,
    read: (skill) => flags('stateEffects', skill.stateEffects),
  },
  {
    source: 'skills',
    target: 'attributes',
    dereferenced: false,
    read: (skill) => flags('attributeEffects', skill.attributeEffects),
  },
  {
    source: 'items',
    target: 'animations',
    dereferenced: false,
    // Deleting an animation leaves the item's animation id; the editor shows the
    // empty entry and the runtime draws nothing.
    reportMissing: false,
    read: (item) => one('animationId', item.animationId),
  },
  {
    source: 'items',
    target: 'skills',
    dereferenced: false,
    // A deleted skill leaves the item's skill id behind; the editor shows the first
    // skill instead, which is the same lazy fallback as the other dialogs.
    reportMissing: false,
    read: (item) => when(item.type === 7 || item.type === 9, 'skillId', item.skillId),
  },
  {
    source: 'items',
    target: 'switches',
    dereferenced: false,
    read: (item) => when(item.type === 10, 'switchId', item.switchId),
  },
  {
    source: 'items',
    target: 'actors',
    dereferenced: false,
    read: (item, database) => flagsExisting('actorSet', item.actorSet, database.actors.length),
  },
  {
    source: 'items',
    target: 'classes',
    dereferenced: false,
    read: (item, database) => flagsExisting('classSet', item.classSet, database.classes.length),
  },
  {
    source: 'items',
    target: 'states',
    dereferenced: false,
    read: (item) => flags('stateSet', item.stateSet),
  },
  {
    source: 'items',
    target: 'attributes',
    dereferenced: false,
    read: (item) => flags('attributeSet', item.attributeSet),
  },
  {
    source: 'enemies',
    target: 'items',
    dereferenced: true,
    read: (enemy) => one('dropId', enemy.dropId),
  },
  {
    source: 'enemies',
    target: 'skills',
    dereferenced: true,
    read: (enemy) =>
      (enemy.actions as Record<string, any>[]).flatMap((action, index) =>
        when(action.kind === 1, `actions[${index}].skillId`, action.skillId),
      ),
  },
  {
    source: 'enemies',
    target: 'enemies',
    dereferenced: true,
    read: (enemy) =>
      (enemy.actions as Record<string, any>[]).flatMap((action, index) =>
        when(action.kind === 2, `actions[${index}].enemyId`, action.enemyId),
      ),
  },
  {
    source: 'enemies',
    target: 'switches',
    dereferenced: false,
    read: (enemy) =>
      (enemy.actions as Record<string, any>[]).flatMap((action, index) =>
        when(action.conditionType === 1, `actions[${index}].switchId`, action.switchId),
      ),
  },
  {
    source: 'enemies',
    target: 'switches',
    dereferenced: false,
    read: (enemy) =>
      (enemy.actions as Record<string, any>[]).flatMap((action, index) =>
        when(action.switchOn === true, `actions[${index}].switchOnId`, action.switchOnId),
      ),
  },
  {
    source: 'enemies',
    target: 'switches',
    dereferenced: false,
    read: (enemy) =>
      (enemy.actions as Record<string, any>[]).flatMap((action, index) =>
        when(action.switchOff === true, `actions[${index}].switchOffId`, action.switchOffId),
      ),
  },
  {
    source: 'troops',
    target: 'enemies',
    dereferenced: true,
    read: (troop) =>
      (troop.members as Record<string, any>[]).flatMap((member, index) =>
        one(`members[${index}].enemyId`, member.enemyId),
      ),
  },
  {
    source: 'troops',
    target: 'terrains',
    dereferenced: false,
    read: (troop) => flags('terrainSet', troop.terrainSet),
  },
  troopCondition('switchAId', 'switchA', 'switches'),
  troopCondition('switchBId', 'switchB', 'switches'),
  troopCondition('variableId', 'variable', 'variables'),
  troopCondition('enemyId', 'enemyHp', 'enemies'),
  troopCondition('actorId', 'actorHp', 'actors'),
  troopCondition('turnEnemyId', 'turnEnemy', 'enemies'),
  troopCondition('turnActorId', 'turnActor', 'actors'),
  troopCondition('commandActorId', 'commandActor', 'actors'),
  {
    source: 'chipsets',
    target: 'terrains',
    dereferenced: false,
    aggregate: true,
    read: (chipset) => many('terrainData', chipset.terrainData),
  },
  {
    source: 'commonevents',
    target: 'switches',
    dereferenced: false,
    read: (event) => when(event.switchFlag === true, 'switchId', event.switchId),
  },
  {
    source: 'battlecommands',
    target: 'commonevents',
    dereferenced: true,
    read: (commands) => when(commands.deathHandler === true, 'deathEvent', commands.deathEvent),
  },
  {
    source: 'system',
    target: 'actors',
    dereferenced: true,
    read: (system) => many('party', system.party),
  },
  {
    source: 'system',
    target: 'terrains',
    dereferenced: false,
    read: (system) => one('battletestTerrain', system.battletestTerrain),
  },
]

export function recordsOf(database: Database, source: DbSource): Record<string, any>[] {
  const value: unknown = database[source]
  if (Array.isArray(value)) return value as Record<string, any>[]
  // A table the file does not carry at all decodes as undefined.
  return value === null || typeof value !== 'object' ? [] : [value as Record<string, any>]
}

export function idsOf(database: Database, target: DbTarget): Set<number> {
  const value: unknown = database[target]
  if (!Array.isArray(value)) return new Set()
  return new Set((value as readonly { id: number }[]).map((record) => record.id))
}
