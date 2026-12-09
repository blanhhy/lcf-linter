import { CommonEventTrigger } from 'rpgrt'
import type { Database, EventCommand } from 'rpgrt'
import { DATABASE_REFS, recordsOf, type DbSource } from '../data/database-refs.js'
import { commandReferences } from '../data/database-command-refs.js'
import { forEachCommandList } from '../rules/commands/walk.js'
import type { Project } from '../model/project.js'

// Database properties that carry independently addressable records. Kept in
// database order so reports are stable.
export const DB_TABLES = [
  'actors',
  'classes',
  'skills',
  'items',
  'enemies',
  'troops',
  'animations',
  'states',
  'attributes',
  'battleranimations',
  'terrains',
  'chipsets',
  'commonevents',
  'battlecommands',
] as const

export type DbTable = (typeof DB_TABLES)[number]

export interface DatabaseUsage {
  /** Records reached from a root, plus every record of a table with a dynamic reference. */
  used: Map<DbTable, Set<number>>
  /** Tables read through a variable somewhere; their unused records are not claimed. */
  uncertain: Set<DbTable>
  /** Existing records with a positive id that nothing reaches. */
  unused: Map<DbTable, Set<number>>
}

interface Ref {
  table: DbTable
  id: number
}

const TABLE_SET: ReadonlySet<string> = new Set(DB_TABLES)

export function isDbTable(value: string): value is DbTable {
  return TABLE_SET.has(value)
}

function emptyTableMap(): Map<DbTable, Set<number>> {
  return new Map(DB_TABLES.map((table) => [table, new Set<number>()]))
}

/** Existing record ids, in table order. battlecommands is an object, not an array. */
function idsIn(database: Database, table: DbTable): number[] {
  if (table === 'battlecommands') {
    return (database.battlecommands?.commands ?? []).map((record) => record.id)
  }
  const value: unknown = (database as unknown as Record<string, unknown>)[table]
  if (!Array.isArray(value)) return []
  const ids: number[] = []
  for (const record of value) {
    if (typeof record !== 'object' || record === null) continue
    const id = (record as { id?: unknown }).id
    if (typeof id === 'number') ids.push(id)
  }
  return ids
}

function edgeKey(table: DbTable, id: number): string {
  return `${table}#${String(id)}`
}

const positive = (id: number | undefined): id is number =>
  id !== undefined && Number.isInteger(id) && id > 0

/** True when the record can only be reached through a variable id. */
export function isRecordUnused(usage: DatabaseUsage, table: string, id: number | undefined): boolean {
  if (id === undefined || !positive(id) || !isDbTable(table)) return false
  return usage.unused.get(table)?.has(id) ?? false
}

/**
 * Static reachability for database records.
 *
 * Roots: the starting party, the system battle-test setup, maps/chipsets,
 * random-encounter troops, every literal database id in an event command, and
 * the global/system rows of DATABASE_REFS. Edges are the reference fields in
 * src/data/database-refs.ts plus a few fields that table omits because they are
 * not "dangling id" diagnostics (battle command lists, battler animations,
 * battler-animation pose animations).
 *
 * Variable indirection is treated conservatively: if any command reads a table
 * through a variable, every record of that table is considered used.
 */
export function analyzeUsage(project: Project): DatabaseUsage {
  const database = project.database
  const used = emptyTableMap()
  const uncertain = new Set<DbTable>()
  const unused = emptyTableMap()
  const edges = new Map<string, Ref[]>()

  if (database === undefined) return { used, uncertain, unused }

  const addEdge = (source: DbTable, sourceId: number, refs: readonly Ref[]): void => {
    if (!positive(sourceId) || refs.length === 0) return
    const key = edgeKey(source, sourceId)
    const existing = edges.get(key)
    if (existing === undefined) edges.set(key, [...refs])
    else existing.push(...refs)
  }

  const addRoot = (table: DbTable, id: number | undefined, queue: Ref[]): void => {
    if (!positive(id)) return
    const set = used.get(table)
    if (set === undefined || set.has(id)) return
    set.add(id)
    queue.push({ table, id })
  }

  // Roots are collected before the closure walk; edges are built first so the
  // walk can use one queue.
  const edgesFromRecord = (
    source: DbTable,
    record: Record<string, unknown>,
    fields: readonly { target: DbTable; read: (record: Record<string, unknown>, database: Database) => readonly { id: number }[] }[],
  ): void => {
    const sourceId = typeof record.id === 'number' ? record.id : undefined
    const refs: Ref[] = []
    for (const field of fields) {
      for (const value of field.read(record, database)) {
        if (positive(value.id)) refs.push({ table: field.target, id: value.id })
      }
    }
    if (sourceId === undefined) return
    addEdge(source, sourceId, refs)
  }

  // 1. Reference edges from the shared database-refs table. Rows without an id
  // (system, battlecommands) are global and therefore roots, not edges.
  const rootRefs: Ref[] = []
  for (const field of DATABASE_REFS) {
    const target = field.target
    if (!isDbTable(target)) continue
    const source = field.source
    if (source === 'system' || !isDbTable(source)) {
      for (const record of recordsOf(database, source)) {
        for (const value of field.read(record, database)) {
          if (positive(value.id)) rootRefs.push({ table: target, id: value.id })
        }
      }
      continue
    }
    for (const record of recordsOf(database, source)) {
      edgesFromRecord(source, record, [
        { target, read: (row, db) => field.read(row, db) },
      ])
    }
  }

  // 2. Edges that database-refs.ts does not carry because they never produce a
  // "missing id" diagnostic of their own.
  for (const actor of database.actors) {
    addEdge(
      'actors',
      actor.id,
      (actor.battleCommands ?? []).filter(positive).map((id) => ({ table: 'battlecommands', id })),
    )
  }
  for (const actorClass of database.classes) {
    const refs: Ref[] = []
    if (positive(actorClass.battlerAnimation)) {
      refs.push({ table: 'battleranimations', id: actorClass.battlerAnimation })
    }
    for (const id of actorClass.battleCommands ?? []) {
      if (positive(id)) refs.push({ table: 'battlecommands', id })
    }
    addEdge('classes', actorClass.id, refs)
  }
  for (const skill of database.skills) {
    const refs: Ref[] = []
    if (positive(skill.battlerAnimation)) refs.push({ table: 'battleranimations', id: skill.battlerAnimation })
    for (const data of skill.battlerAnimationData ?? []) {
      if (positive(data.battleAnimationId)) refs.push({ table: 'animations', id: data.battleAnimationId })
      if (positive(data.rangedAnimationId)) refs.push({ table: 'animations', id: data.rangedAnimationId })
    }
    addEdge('skills', skill.id, refs)
  }
  for (const item of database.items) {
    const refs: Ref[] = []
    for (const data of item.animationData ?? []) {
      if (positive(data.battleAnimationId)) refs.push({ table: 'animations', id: data.battleAnimationId })
      if (positive(data.rangedAnimationId)) refs.push({ table: 'animations', id: data.rangedAnimationId })
    }
    addEdge('items', item.id, refs)
  }
  for (const state of database.states) {
    if (positive(state.battlerAnimationId)) {
      addEdge('states', state.id, [{ table: 'battleranimations', id: state.battlerAnimationId }])
    }
  }
  for (const animation of database.battleranimations) {
    const refs: Ref[] = []
    for (const pose of animation.poses ?? []) {
      if (positive(pose.battleAnimationId)) refs.push({ table: 'animations', id: pose.battleAnimationId })
    }
    addEdge('battleranimations', animation.id, refs)
  }

  // 3. Roots outside event commands.
  const queue: Ref[] = []
  for (const ref of rootRefs) addRoot(ref.table, ref.id, queue)

  for (const id of database.system.party ?? []) addRoot('actors', id, queue)
  if (positive(database.system.selectedHero)) addRoot('actors', database.system.selectedHero, queue)
  for (const battler of database.system.battletestData ?? []) {
    addRoot('actors', battler.actorId, queue)
    for (const id of [battler.weaponId, battler.shieldId, battler.armorId, battler.helmetId, battler.accessoryId]) {
      addRoot('items', id, queue)
    }
  }

  for (const map of project.maps) addRoot('chipsets', map.unit.chipsetId, queue)
  for (const mapInfo of project.treeMap?.maps ?? []) {
    for (const encounter of mapInfo.encounters ?? []) addRoot('troops', encounter.troopId, queue)
  }
  // Autorun/parallel common events are game content even when no CallEvent
  // points at them; they run when their switch is on. Trigger 5 is "call only"
  // (rpgrt CommonEventTrigger: 3 automatic, 4 parallel, 5 call, 6/7 Maniac).
  const selfStartingTriggers: ReadonlySet<number> = new Set([
    CommonEventTrigger.automatic,
    CommonEventTrigger.parallel,
    CommonEventTrigger.maniacBattleStart,
    CommonEventTrigger.maniacBattleParallel,
  ])
  for (const commonEvent of database.commonevents) {
    if (selfStartingTriggers.has(commonEvent.trigger)) addRoot('commonevents', commonEvent.id, queue)
  }

  // Same command lists as walk.ts, plus troop battle pages: their 13130/13260
  // commands read state/animation ids (db-id-missing.ts:104-119).
  const visitCommands = (commands: readonly EventCommand[], inBattle: boolean): void => {
    for (const command of commands) {
      const references = commandReferences(command, inBattle)
      for (const ref of references.refs) addRoot(ref.table, ref.id, queue)
      for (const table of references.dynamic) uncertain.add(table)
    }
  }
  forEachCommandList(project, (list) => {
    visitCommands(list.commands, false)
  })
  for (const troop of database.troops) {
    for (const page of troop.pages) visitCommands(page.eventCommands, true)
  }

  // A table read through a variable cannot be judged record by record. Treat
  // every record of that table as a root so its own references still propagate.
  for (const table of uncertain) {
    for (const id of idsIn(database, table)) addRoot(table, id, queue)
  }

  // 4. Transitive closure over the reference edges.
  let cursor = 0
  while (cursor < queue.length) {
    const current = queue[cursor]
    cursor += 1
    if (current === undefined) continue
    for (const next of edges.get(edgeKey(current.table, current.id)) ?? []) {
      addRoot(next.table, next.id, queue)
    }
  }

  for (const table of DB_TABLES) {
    if (uncertain.has(table)) continue
    const usedSet = used.get(table)
    const unusedSet = unused.get(table)
    if (usedSet === undefined || unusedSet === undefined) continue
    for (const id of idsIn(database, table)) {
      if (positive(id) && !usedSet.has(id)) unusedSet.add(id)
    }
  }

  return { used, uncertain, unused }
}

export function usedRecords(project: Project): Map<DbTable, Set<number>> {
  return getUsage(project).used
}

const cache = new WeakMap<Project, DatabaseUsage>()

export function getUsage(project: Project): DatabaseUsage {
  const cached = cache.get(project)
  if (cached !== undefined) return cached
  const usage = analyzeUsage(project)
  cache.set(project, usage)
  return usage
}
