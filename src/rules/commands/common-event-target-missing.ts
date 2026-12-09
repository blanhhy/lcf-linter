import type { EventCommand, Troop } from 'rpgrt'
import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommand } from './walk.js'

const CALL_EVENT_CODE = 12330
const CALL_EVENT_COMMON_EVENT = 0
const CALL_COMMON_EVENT_CODE = 1005

function isMissing(commonEventIds: ReadonlySet<number>, id: number | undefined): id is number {
  return id !== undefined && !commonEventIds.has(id)
}

function checkTroopPages(
  troops: readonly Troop[],
  commonEventIds: ReadonlySet<number>,
  findings: Finding[],
): void {
  for (const troop of troops) {
    for (const page of troop.pages) {
      page.eventCommands.forEach((command: EventCommand, commandIndex) => {
        if (command.code !== CALL_COMMON_EVENT_CODE) return
        const id = command.parameters[0]
        if (!isMissing(commonEventIds, id)) return
        findings.push({
          message: `Troop #${troop.id} page #${page.id} command #${commandIndex}: command 1005 CallCommonEvent targets common event #${id}, which does not exist; the battle event is interrupted`,
          location: { file: 'RPG_RT.ldb' },
        })
      })
    }
  }
}

export const commonEventTargetMissing: Rule = {
  id: 'commands/common-event-target-missing',
  defaultSeverity: 'warning',
  check: (project) => {
    const database = project.database
    if (database === undefined) return []
    const commonEventIds = new Set(database.commonevents.map((commonEvent) => commonEvent.id))
    const findings: Finding[] = []

    forEachCommand(project, ({ command, location }) => {
      if (command.code !== CALL_EVENT_CODE) return
      if (command.parameters[0] !== CALL_EVENT_COMMON_EVENT) return
      const id = command.parameters[1]
      if (!isMissing(commonEventIds, id)) return
      findings.push({
        message: `${describeLocation(location)}: command 12330 CallEvent targets common event #${id}, which does not exist; the runtime skips the call`,
        location,
      })
    })

    // 1005 is dispatched only by the battle interpreter; the runtime decides
    // whether it does anything, the check only asks whether the target exists.
    checkTroopPages(database.troops, commonEventIds, findings)

    return findings
  },
}
