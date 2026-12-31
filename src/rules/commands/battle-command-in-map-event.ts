import { COMMAND_SIGNATURES } from '../../data/command-signatures/index.js'
import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommand } from './walk.js'

// Battle-only codes: Game_Interpreter_Battle dispatches them, the base
// Game_Interpreter used by map events and common events has no case for them.
const MAP_EVENT_CODES = new Set([1005, 1006, 1007, 13110, 13120, 13130, 13150, 13260, 13310])

// In a common event, 1005 CallCommonEvent and 1007 EnableCombo are legitimate:
// a common event can be called from a battle, where the battle interpreter runs
// it. The numeric battle-state commands below cannot work without a battle, so
// they are reported in common events too.
const COMMON_EVENT_CODES = new Set([1006, 13110, 13120, 13130, 13150, 13260, 13310])

export const battleCommandInMapEvent: Rule = {
  id: 'commands/battle-command-in-map-event',
  defaultSeverity: 'hint',
  check: (project) => {
    const findings: Finding[] = []
    forEachCommand(project, ({ command, location }) => {
      const inCommonEvent = location.commonEventId !== undefined
      const codes = inCommonEvent ? COMMON_EVENT_CODES : MAP_EVENT_CODES
      if (!codes.has(command.code)) return
      const name = COMMAND_SIGNATURES.get(command.code)?.name ?? ''
      const context = inCommonEvent ? 'a common event' : 'a map event'
      findings.push({
        message: `${describeLocation(location)}: command ${command.code} ${name} is a battle event command; outside a battle event the runtime has no handler for it and skips it`,
        location,
      })
    })
    return findings
  },
}
