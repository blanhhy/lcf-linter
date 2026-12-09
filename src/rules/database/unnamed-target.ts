import type { EventCommand } from 'rpgrt'
import type { Location } from '../../diagnostics/diagnostic.js'
import { describeLocation, forEachBattleCommand, forEachCommand } from '../commands/walk.js'
import type { Finding, Rule } from '../types.js'

// Reading a switch, variable or common event by constant id is how events address
// them, but an unnamed record looks exactly like an unused one in the editor, so
// a reference to it is worth a reminder.
//
// Target layouts (EasyRPG, src/game_interpreter_shared.cpp:1-30
// DecodeTargetEvaluationMode, src/game_interpreter.cpp:298-312 and 440-470):
//   10210 ControlSwitches and 10220 ControlVars share parameters[0..2]:
//     0 = single (id in parameters[1]), 1 = range (parameters[1]..parameters[2]).
//   12010 ConditionalBranch: parameters[0] 0 = switch, 1 = variable, id in
//     parameters[1].
//   12330 CallEvent: parameters[0] 0 = common event id in parameters[1].
const CONTROL_SWITCHES = 10210
const CONTROL_VARS = 10220
const CONDITIONAL_BRANCH = 12010
const CALL_EVENT = 12330
const TARGET_SINGLE = 0
const TARGET_RANGE = 1
const BRANCH_SWITCH = 0
const BRANCH_VARIABLE = 1
const CALL_COMMON_EVENT = 0
const MAX_RANGE = 5000

type Kind = 'switch' | 'variable' | 'common event'

function rangeIds(first: number, second: number): number[] {
  const start = Math.max(first, 1)
  const end = Math.min(second, start + MAX_RANGE - 1)
  const ids: number[] = []
  for (let id = start; id <= end; id++) ids.push(id)
  return ids
}

function commandTargets(command: EventCommand): Array<{ kind: Kind; ids: number[] }> {
  const [mode = -1, first = 0, second = 0] = command.parameters
  if (command.code === CONTROL_SWITCHES || command.code === CONTROL_VARS) {
    const kind: Kind = command.code === CONTROL_SWITCHES ? 'switch' : 'variable'
    if (mode === TARGET_SINGLE) return [{ kind, ids: rangeIds(first, first) }]
    if (mode === TARGET_RANGE) return [{ kind, ids: rangeIds(first, second) }]
    return []
  }
  if (command.code === CONDITIONAL_BRANCH) {
    if (mode === BRANCH_SWITCH) return [{ kind: 'switch', ids: rangeIds(first, first) }]
    if (mode === BRANCH_VARIABLE) return [{ kind: 'variable', ids: rangeIds(first, first) }]
    return []
  }
  if (command.code === CALL_EVENT && mode === CALL_COMMON_EVENT) {
    return [{ kind: 'common event', ids: rangeIds(first, first) }]
  }
  return []
}

export const unnamedTarget: Rule = {
  id: 'database/unnamed-target',
  defaultSeverity: 'hint',
  check: (project) => {
    const database = project.database
    if (database === undefined) return []
    const names: Record<Kind, ReadonlyMap<number, string>> = {
      switch: new Map(database.switches.map((record) => [record.id, record.name])),
      variable: new Map(database.variables.map((record) => [record.id, record.name])),
      'common event': new Map(database.commonevents.map((record) => [record.id, record.name])),
    }
    const findings: Finding[] = []

    const report = (kind: Kind, ids: readonly number[], where: string, location: Location): void => {
      const unnamed = ids.filter((id) => names[kind].get(id)?.trim() === '')
      if (unnamed.length === 0) return
      const first = unnamed[0] ?? 0
      const last = unnamed[unnamed.length - 1] ?? 0
      const list =
        unnamed.length === 1
          ? `#${String(first)}`
          : `#${String(first)}..#${String(last)} (${String(unnamed.length)} records)`
      findings.push({
        message: `${where} reads ${kind} ${list}, which ${unnamed.length === 1 ? 'has' : 'have'} no name; the editor cannot tell ${unnamed.length === 1 ? 'it' : 'them'} apart from unused records`,
        location,
      })
    }

    const visit = (command: EventCommand, location: Location): void => {
      for (const { kind, ids } of commandTargets(command)) {
        report(kind, ids, `${describeLocation(location)}: command ${String(command.code)}`, location)
      }
    }
    forEachCommand(project, (site) => {
      visit(site.command, site.location)
    })
    forEachBattleCommand(project, (site) => {
      visit(site.command, site.location)
    })

    for (const map of project.maps) {
      for (const event of map.unit.events) {
        for (const page of event.pages) {
          const condition = page.condition
          const where = `event #${String(event.id)} page #${String(page.id)} condition`
          if (condition.flags.switchA) report('switch', [condition.switchAId], `${where} (switch A)`, { file: map.fileName })
          if (condition.flags.switchB) report('switch', [condition.switchBId], `${where} (switch B)`, { file: map.fileName })
          if (condition.flags.variable) report('variable', [condition.variableId], where, { file: map.fileName })
        }
      }
    }

    for (const troop of database.troops) {
      for (const [index, page] of troop.pages.entries()) {
        const condition = page.condition
        const where = `troop #${String(troop.id)} page #${String(index + 1)} condition`
        if (condition.flags.switchA) report('switch', [condition.switchAId], `${where} (switch A)`, { file: 'RPG_RT.ldb' })
        if (condition.flags.switchB) report('switch', [condition.switchBId], `${where} (switch B)`, { file: 'RPG_RT.ldb' })
        if (condition.flags.variable) report('variable', [condition.variableId], where, { file: 'RPG_RT.ldb' })
      }
    }
    for (const commonEvent of database.commonevents) {
      if (!commonEvent.switchFlag) continue
      report('switch', [commonEvent.switchId], `common event #${String(commonEvent.id)} trigger`, {
        file: 'RPG_RT.ldb',
        commonEventId: commonEvent.id,
      })
    }

    return findings
  },
}
