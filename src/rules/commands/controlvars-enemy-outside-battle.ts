import type { EventCommand } from 'rpgrt'
import type { Project } from '../../model/project.js'
import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommand } from './walk.js'

const CONTROL_VARS_CODE = 10220
// parameters[4] is the operand; 8 = Enemies. parameters[5] is the 0-based enemy
// slot, parameters[6] the stat (HP, MP, ...).
const ENEMY_OPERAND = 8
const CALL_COMMON_EVENT_CODE = 1005
const CALL_EVENT_CODE = 12330
const CALL_EVENT_COMMON_EVENT = 0
const TRIGGER_AUTOMATIC = 3
const TRIGGER_PARALLEL = 4

function calledCommonEventId(command: EventCommand): number | undefined {
  if (command.code === CALL_COMMON_EVENT_CODE) return command.parameters[0]
  if (command.code === CALL_EVENT_CODE && command.parameters[0] === CALL_EVENT_COMMON_EVENT) {
    return command.parameters[1]
  }
  return undefined
}

// A common event runs outside battle when a map event can reach it (directly or
// through other common events), or when it is an automatic/parallel common event.
// Common events reachable only from troop pages run with a battle, where the
// enemy operand is legal.
function commonEventsRunningOutsideBattle(project: Project): ReadonlySet<number> {
  const commonEvents = project.database?.commonevents ?? []
  const callees = new Map<number, number[]>()
  for (const commonEvent of commonEvents) {
    const ids: number[] = []
    for (const command of commonEvent.eventCommands) {
      const id = calledCommonEventId(command)
      if (id !== undefined) ids.push(id)
    }
    callees.set(commonEvent.id, ids)
  }

  const reachable = new Set<number>()
  const queue: number[] = []
  const seed = (id: number | undefined): void => {
    if (id === undefined || reachable.has(id)) return
    reachable.add(id)
    queue.push(id)
  }

  for (const commonEvent of commonEvents) {
    if (commonEvent.trigger === TRIGGER_AUTOMATIC || commonEvent.trigger === TRIGGER_PARALLEL) {
      seed(commonEvent.id)
    }
  }
  for (const map of project.maps) {
    for (const event of map.unit.events) {
      for (const page of event.pages) {
        for (const command of page.eventCommands) seed(calledCommonEventId(command))
      }
    }
  }

  while (queue.length > 0) {
    const id = queue.pop()
    if (id === undefined) break
    for (const callee of callees.get(id) ?? []) seed(callee)
  }
  return reachable
}

export const controlVarsEnemyOutsideBattle: Rule = {
  id: 'commands/controlvars-enemy-outside-battle',
  defaultSeverity: 'warning',
  check: (project) => {
    const outsideBattle = commonEventsRunningOutsideBattle(project)
    const findings: Finding[] = []
    forEachCommand(project, ({ command, location }) => {
      if (command.code !== CONTROL_VARS_CODE) return
      if (command.parameters[4] !== ENEMY_OPERAND) return
      if (location.commonEventId !== undefined && !outsideBattle.has(location.commonEventId)) return
      const context =
        location.commonEventId === undefined ? 'a map event' : 'a common event that can run outside battle'
      const slot = command.parameters[5] ?? 0
      findings.push({
        message: `${describeLocation(location)}: command 10220 ControlVars uses operand 8 (Enemies, Battle Events Only) in ${context}, where no enemy party exists; the read yields 0`,
        location,
      })
    })
    return findings
  },
}
