import type { EventCommand, EventPageCondition } from 'rpgrt'
import type { Location } from '../diagnostics/diagnostic.js'
import type { Project } from '../model/project.js'

// Only event-level reachability is modelled: whole maps, event pages that can never
// activate, and common events nothing calls. Command-level reachability is not
// attempted, because options, labels and loops make it undecidable in practice.
const CONTROL_SWITCHES = 10210
const CONTROL_VARS = 10220
const TELEPORT = 10810
const RECALL = 10830
const CALL_EVENT = 12330
const CALL_COMMON_EVENT = 1005
const CALL_EVENT_COMMON_EVENT = 0
const SWITCH_ON = 0
const SWITCH_OFF = 1
const SWITCH_FLIP = 2

// The editor writes trigger 5 for "none", which only a Call Event can start.
// R48 models the same three values: `(e rpg_cev_trigger 5 startOnCall
// 3 startOnCondition 4 startOnConditionParallel)` in
// `assets/R2K/SchemaLDB.scm:692`.
const TRIGGER_CALL = 5

export type Reachability = true | false | undefined

export interface DeadMap {
  fileName: string
  mapId: number
  reason: string
}

export interface DeadPage {
  location: Location
  reason: string
}

export interface DeadCommonEvent {
  id: number
  name: string
  reason: string
}

export interface ReachabilityReport {
  scope: (location: Location) => Reachability
  deadMaps: readonly DeadMap[]
  deadPages: readonly DeadPage[]
  deadCommonEvents: readonly DeadCommonEvent[]
}

interface SwitchWrites {
  on: Set<number>
  off: Set<number>
  flip: Set<number>
  /** Any write at all (ON, OFF or toggle) for the switch. */
  any: Set<number>
  /** A write whose target ids cannot be resolved (indirect addressing, unknown mode). */
  unresolved: boolean
}

/** The switch part of an event page or battle event page condition. */
interface SwitchCondition {
  flags: { switchA: boolean; switchB: boolean }
  switchAId?: number
  switchBId?: number
}

function requiredSwitchIds(condition: SwitchCondition): number[] {
  const required: number[] = []
  if (condition.flags?.switchA && (condition.switchAId ?? 0) > 0) required.push(condition.switchAId as number)
  if (condition.flags?.switchB && (condition.switchBId ?? 0) > 0) required.push(condition.switchBId as number)
  return required
}

function walkCommandLists(
  project: Project,
  visit: (location: Location, commands: readonly EventCommand[]) => void,
): void {
  for (const map of project.maps) {
    for (const event of map.unit.events) {
      for (const page of event.pages) {
        visit(
          { file: map.fileName, mapId: map.mapId, eventId: event.id, pageId: page.id },
          page.eventCommands,
        )
      }
    }
  }
  for (const troop of project.database?.troops ?? []) {
    for (const page of troop.pages) {
      visit({ file: 'RPG_RT.ldb', commandIndex: undefined }, page.eventCommands)
    }
  }
  for (const commonEvent of project.database?.commonevents ?? []) {
    visit({ file: 'RPG_RT.ldb', commonEventId: commonEvent.id }, commonEvent.eventCommands)
  }
}

function collectSwitchWrites(project: Project): SwitchWrites {
  const writes: SwitchWrites = { on: new Set(), off: new Set(), flip: new Set(), any: new Set(), unresolved: false }

  const record = (command: EventCommand): void => {
    const addressing = command.parameters[0]
    if (addressing !== 0 && addressing !== 1) {
      // 2/3 = indirect (variable id) addressing; Maniac only, targets unknown statically.
      writes.unresolved = true
      return
    }
    const from = command.parameters[1]
    if (from === undefined) return
    // Single addressing reads parameters[1] only and ignores parameters[2], which
    // usually keeps a stale value from a previous range selection (6699 such
    // commands in the corpus). EasyRPG game_interpreter_shared.cpp:39-47.
    const end = addressing === 0 ? from : command.parameters[2] ?? from
    const mode = command.parameters[3]
    if (mode !== SWITCH_ON && mode !== SWITCH_OFF && mode !== SWITCH_FLIP) {
      writes.unresolved = true
      return
    }
    for (let id = Math.min(from, end); id <= Math.max(from, end); id += 1) {
      if (id <= 0) continue
      writes.any.add(id)
      if (mode === SWITCH_ON) writes.on.add(id)
      else if (mode === SWITCH_OFF) writes.off.add(id)
      else writes.flip.add(id)
    }
  }

  walkCommandLists(project, (_location, commands) => {
    for (const command of commands) {
      if (command.code === CONTROL_SWITCHES) record(command)
    }
  })
  seedDatabaseSwitchWrites(project, writes)

  return writes
}

/**
 * Using an item or a skill whose type is "switch operation" opens the switch it
 * names, and an enemy action can open or close switches when it finishes. Neither
 * is a command, so the command walk cannot see them; seeding them keeps a switch
 * that only such a record opens from looking permanently OFF.
 * liblcf/src/generated/lcf/rpg/item.h:47,122, skill.h:41,93, enemyaction.h:89-92.
 */
function seedDatabaseSwitchWrites(project: Project, writes: SwitchWrites): void {
  const open = (id: number): void => {
    if (id <= 0) return
    writes.any.add(id)
    writes.on.add(id)
  }
  const close = (id: number): void => {
    if (id <= 0) return
    writes.any.add(id)
    writes.off.add(id)
  }
  const database = project.database
  if (database === undefined) return
  // Item.Type_switch / Skill.Type_switch.
  const ITEM_TYPE_SWITCH = 10
  const SKILL_TYPE_SWITCH = 3
  for (const item of database.items ?? []) if (item.type === ITEM_TYPE_SWITCH) open(item.switchId)
  for (const skill of database.skills ?? []) if (skill.type === SKILL_TYPE_SWITCH) open(skill.switchId)
  for (const enemy of database.enemies ?? []) {
    for (const action of enemy.actions ?? []) {
      if (action.switchOn) open(action.switchOnId)
      if (action.switchOff) close(action.switchOffId)
    }
  }
}

function canBecomeOn(writes: SwitchWrites, id: number): boolean {
  if (writes.unresolved) return true
  return writes.on.has(id) || writes.flip.has(id)
}

function pageDeadReason(condition: SwitchCondition, writes: SwitchWrites): string | undefined {
  for (const id of requiredSwitchIds(condition)) {
    if (canBecomeOn(writes, id)) continue
    if (!writes.any.has(id)) {
      return `switch #${id} is required to be ON but no command writes it`
    }
    return `switch #${id} is required to be ON but only OFF writes exist and no command toggles it`
  }
  return undefined
}

function collectSwitchWritesForMapGraph(project: Project): {
  constantWrites: Map<number, Set<number>>
  unknownWrites: Set<number>
} {
  const constantWrites = new Map<number, Set<number>>()
  const unknownWrites = new Set<number>()
  walkCommandLists(project, (_location, commands) => {
    for (const command of commands) {
      if (command.code !== CONTROL_VARS) continue
      const operator = command.parameters[3]
      const operandKind = command.parameters[4]
      const from = command.parameters[1]
      const to = command.parameters[0] === 1 ? command.parameters[2] : from
      if (from === undefined) continue
      const ids: number[] = []
      for (let id = Math.min(from, to ?? from); id <= Math.max(from, to ?? from); id += 1) ids.push(id)
      if (operator === 0 && operandKind === 0) {
        const value = command.parameters[5] ?? 0
        for (const id of ids) {
          const set = constantWrites.get(id) ?? new Set<number>()
          set.add(value)
          constantWrites.set(id, set)
        }
      } else {
        for (const id of ids) unknownWrites.add(id)
      }
    }
  })
  return { constantWrites, unknownWrites }
}

export function analyzeReachability(project: Project): ReachabilityReport {
  const deadMaps: DeadMap[] = []
  let deadPages: DeadPage[] = []
  let deadCommonEvents: DeadCommonEvent[] = []
  let deadPageKeys = new Set<string>()
  let deadTroopPageKeys = new Set<string>()
  let deadCommonEventIds = new Set<number>()
  const mapScope = new Map<number, Reachability>()

  const { constantWrites, unknownWrites } = collectSwitchWritesForMapGraph(project)

  // Map graph from constant Teleport (10810 p[0]) and RecallToLocation (10830 p[0] = map-id variable).
  // A teleport inside a common event can run from any map, so its targets are edges from every map.
  const teleportEdges = new Map<number, Set<number>>()
  const commonTargets = new Set<number>()
  let dynamicTeleport = false
  const addEdge = (from: number | undefined, to: number): void => {
    if (to <= 0) return
    if (from === undefined) {
      commonTargets.add(to)
      return
    }
    const set = teleportEdges.get(from) ?? new Set<number>()
    set.add(to)
    teleportEdges.set(from, set)
  }
  walkCommandLists(project, (location, commands) => {
    for (const command of commands) {
      if (command.code === TELEPORT) {
        const to = command.parameters[0]
        if (to !== undefined) addEdge(location.mapId, to)
        continue
      }
      if (command.code !== RECALL) continue
      const variableId = command.parameters[0]
      const targets = variableId === undefined ? undefined : constantWrites.get(variableId)
      if (variableId === undefined || unknownWrites.has(variableId) || targets === undefined) {
        dynamicTeleport = true
        continue
      }
      for (const to of targets) addEdge(location.mapId, to)
    }
  })

  const startMap = project.treeMap?.start.partyMapId ?? 0
  const reached = new Set<number>()
  const queue: number[] = []
  if (startMap > 0) {
    reached.add(startMap)
    queue.push(startMap)
  }
  while (queue.length > 0) {
    const mapId = queue.pop() as number
    for (const next of [teleportEdges.get(mapId) ?? [], commonTargets]) {
      for (const target of next) {
        if (reached.has(target)) continue
        reached.add(target)
        queue.push(target)
      }
    }
  }

  for (const map of project.maps) {
    if (startMap <= 0 || dynamicTeleport) {
      mapScope.set(map.mapId, undefined)
      continue
    }
    if (reached.has(map.mapId)) {
      mapScope.set(map.mapId, true)
      continue
    }
    mapScope.set(map.mapId, false)
    deadMaps.push({
      fileName: map.fileName,
      mapId: map.mapId,
      reason: `not the start map (#${startMap}) and no Teleport (10810) targets it`,
    })
  }

  const switchWrites = collectSwitchWrites(project)
  const maps = project.maps
  const troops = project.database?.troops ?? []
  const commonEvents = project.database?.commonevents ?? []

  const resolveVariable = (variableId: number | undefined): number | undefined => {
    if (variableId === undefined) return undefined
    if (unknownWrites.has(variableId)) return undefined
    const values = constantWrites.get(variableId)
    if (values === undefined || values.size !== 1) return undefined
    return [...values][0]
  }

  // Reachability is decided in stages, because each stage has different evidence:
  //   1. a direct Call Event starts any event page as it is, without evaluating
  //      the page conditions, so a reachable call proves the page reachable;
  //   2. a map event page or battle event page that no call reaches is reachable
  //      only if its own activation condition can hold;
  //   3. a common event that no call reaches is dead when its trigger is the call
  //      mode (5); otherwise its switch condition decides.
  // Calls inside dead content do not count, so the sets settle in a fixpoint.
  for (let round = 0; round < 32; round++) {
    const calledPages = new Set<string>()
    const calledEventPages = new Set<string>()
    const calledCommonEvents = new Set<number>()
    // A Call Event whose event id or page number sits in a variable has no
    // readable target. Inside a map page the call can only address that map;
    // inside a common event or a battle event page the current map is unknown,
    // so any page could be reached.
    const dynamicCallMaps = new Set<number>()
    let dynamicCallAnywhere = false

    const scan = (commands: readonly EventCommand[], mapId: number | undefined): void => {
      for (const command of commands) {
        if (command.code === CALL_COMMON_EVENT) {
          const id = command.parameters[0]
          if (id !== undefined) calledCommonEvents.add(id)
          continue
        }
        if (command.code !== CALL_EVENT) continue
        const type = command.parameters[0]
        if (type === CALL_EVENT_COMMON_EVENT) {
          const id = command.parameters[1]
          if (id !== undefined) calledCommonEvents.add(id)
          continue
        }
        if (type !== 1 && type !== 2) continue
        const eventId = type === 1 ? command.parameters[1] : resolveVariable(command.parameters[1])
        const pageNumber = type === 1 ? command.parameters[2] : resolveVariable(command.parameters[2])
        if (eventId === undefined || pageNumber === undefined) {
          if (mapId === undefined) dynamicCallAnywhere = true
          else dynamicCallMaps.add(mapId)
          continue
        }
        if (eventId <= 0 || pageNumber <= 0) continue
        if (mapId === undefined) calledEventPages.add(`${eventId}|${pageNumber}`)
        else calledPages.add(`${mapId}|${eventId}|${pageNumber}`)
      }
    }

    for (const map of maps) {
      if (mapScope.get(map.mapId) === false) continue
      for (const event of map.unit.events) {
        for (const page of event.pages) {
          if (deadPageKeys.has(pageKey(map.mapId, event.id, page.id))) continue
          scan(page.eventCommands, map.mapId)
        }
      }
    }
    for (const troop of troops) {
      troop.pages.forEach((page, index) => {
        if (deadTroopPageKeys.has(troopPageKey(troop.id, index + 1))) return
        scan(page.eventCommands, undefined)
      })
    }
    for (const commonEvent of commonEvents) {
      if (deadCommonEventIds.has(commonEvent.id)) continue
      scan(commonEvent.eventCommands, undefined)
    }

    const nextDeadPageKeys = new Set<string>()
    const nextDeadPages: DeadPage[] = []

    // Stage 2 for map event pages.
    for (const map of maps) {
      if (mapScope.get(map.mapId) === false) continue
      for (const event of map.unit.events) {
        event.pages.forEach((page, index) => {
          // An empty page is a free slot, not content that was lost.
          if (page.eventCommands.length === 0) return
          // Stage 1: a reachable call proves the page reachable, and a call whose
          // target sits in a variable proves nothing, so it must not be reported.
          if (dynamicCallAnywhere || dynamicCallMaps.has(map.mapId)) return
          if (calledPages.has(`${map.mapId}|${event.id}|${index + 1}`)) return
          if (calledEventPages.has(`${event.id}|${index + 1}`)) return
          // Stage 2: the page runs only when its own condition can hold.
          const reason = pageDeadReason(page.condition, switchWrites)
          if (reason === undefined) return
          nextDeadPageKeys.add(pageKey(map.mapId, event.id, page.id))
          nextDeadPages.push({
            location: { file: map.fileName, mapId: map.mapId, eventId: event.id, pageId: page.id },
            reason,
          })
        })
      }
    }

    // Stage 2 for battle event pages. No command calls one, so only the
    // condition matters; conditions other than switches cannot be decided.
    const nextDeadTroopPageKeys = new Set<string>()
    for (const troop of troops) {
      troop.pages.forEach((page, index) => {
        if (page.eventCommands.length === 0) return
        if (page.condition === undefined) return
        const reason = pageDeadReason(page.condition, switchWrites)
        if (reason === undefined) return
        nextDeadTroopPageKeys.add(troopPageKey(troop.id, index + 1))
        nextDeadPages.push({
          location: { file: 'RPG_RT.ldb', troopId: troop.id, troopPageId: index + 1 },
          reason,
        })
      })
    }

    // Stage 3 for common events.
    const nextDeadCommonEventIds = new Set<number>()
    const nextDeadCommonEvents: DeadCommonEvent[] = []
    for (const commonEvent of commonEvents) {
      // Stage 1: a Call Event reaches a common event whatever its trigger says.
      if (calledCommonEvents.has(commonEvent.id)) continue
      // Common events live in slots: the editor hands out a fixed number and
      // authors leave the unused ones empty. An empty slot is not content.
      if (commonEvent.eventCommands.length === 0) continue
      let reason: string | undefined
      if (commonEvent.trigger === TRIGGER_CALL) {
        reason = 'its trigger is the call mode (5), which only runs when a Call Event reaches it, and none does'
      } else if (
        commonEvent.switchFlag &&
        commonEvent.switchId > 0 &&
        !canBecomeOn(switchWrites, commonEvent.switchId)
      ) {
        reason = `no Call Event reaches it, and its trigger switch #${commonEvent.switchId} never turns on`
      }
      if (reason === undefined) continue
      nextDeadCommonEventIds.add(commonEvent.id)
      nextDeadCommonEvents.push({ id: commonEvent.id, name: commonEvent.name, reason })
    }

    const samePages =
      nextDeadPageKeys.size === deadPageKeys.size &&
      [...nextDeadPageKeys].every((key) => deadPageKeys.has(key)) &&
      nextDeadTroopPageKeys.size === deadTroopPageKeys.size &&
      [...nextDeadTroopPageKeys].every((key) => deadTroopPageKeys.has(key))
    const sameCommonEvents =
      nextDeadCommonEventIds.size === deadCommonEventIds.size &&
      [...nextDeadCommonEventIds].every((id) => deadCommonEventIds.has(id))
    deadPageKeys = nextDeadPageKeys
    deadTroopPageKeys = nextDeadTroopPageKeys
    deadCommonEventIds = nextDeadCommonEventIds
    deadPages = nextDeadPages
    deadCommonEvents = nextDeadCommonEvents
    if (samePages && sameCommonEvents) break
  }

  return {
    scope: (location) => {
      if (location.mapId !== undefined) {
        const scope = mapScope.get(location.mapId)
        if (scope === false) return false
        if (scope === undefined) return undefined
      }
      if (
        location.mapId !== undefined &&
        location.eventId !== undefined &&
        location.pageId !== undefined &&
        deadPageKeys.has(pageKey(location.mapId, location.eventId, location.pageId))
      ) {
        return false
      }
      if (location.commonEventId !== undefined && deadCommonEventIds.has(location.commonEventId)) return false
      if (
        location.troopId !== undefined &&
        location.troopPageId !== undefined &&
        deadTroopPageKeys.has(troopPageKey(location.troopId, location.troopPageId))
      ) {
        return false
      }
      return true
    },
    deadMaps,
    deadPages,
    deadCommonEvents,
  }
}

function pageKey(mapId: number, eventId: number, pageId: number): string {
  return `${mapId}|${eventId}|${pageId}`
}

function troopPageKey(troopId: number, pageNumber: number): string {
  return `${troopId}|${pageNumber}`
}

const cache = new WeakMap<Project, ReachabilityReport>()

export function getReachability(project: Project): ReachabilityReport {
  const cached = cache.get(project)
  if (cached !== undefined) return cached
  const report = analyzeReachability(project)
  cache.set(project, report)
  return report
}




