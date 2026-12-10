import type { Finding, Rule } from '../types.js'

/** Common event triggers: 3 automatic, 4 parallel, 5 called by Call Event. */
const MIN_TRIGGER = 3
const MAX_TRIGGER = 5
const AUTOMATIC = 3
const PARALLEL = 4

export const commonEventTrigger: Rule = {
  id: 'database/common-event-trigger',
  defaultSeverity: 'hint',
  check: (project) => {
    const findings: Finding[] = []
    for (const event of project.database?.commonevents ?? []) {
      // An empty common event is a free slot in the list.
      if (event.eventCommands.length === 0) continue
      const location = { file: 'RPG_RT.ldb', commonEventId: event.id }
      if (event.trigger < MIN_TRIGGER || event.trigger > MAX_TRIGGER) {
        findings.push({
          message: `common event #${event.id}: the trigger is ${event.trigger}, but a common event runs on 3 (automatic), 4 (parallel) or 5 (called by a Call Event) and the runtime never runs any other value`,
          location,
        })
      }
      if (event.trigger !== AUTOMATIC && event.trigger !== PARALLEL) continue
      if (event.switchFlag && event.switchId <= 0) {
        findings.push({
          message: `common event #${event.id}: the switch condition is on but no switch is selected, and switch 0 is never on, so the event never runs`,
          location,
        })
      }
    }
    return findings
  },
}
