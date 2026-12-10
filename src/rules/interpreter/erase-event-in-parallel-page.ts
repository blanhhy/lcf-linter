import type { Finding, Rule } from '../types.js'
import { describeLocation } from '../commands/walk.js'

const ERASE_EVENT_CODE = 12320
/** Comments and blank lines are the only things allowed between the erase and the page end. */
const FILLER = new Set([10, 12410, 22410])
const END_EVENT_PROCESSING = 12310

/** EventPageTrigger.parallel. */
const PARALLEL_TRIGGER = 4

function continuesAfter(commands: readonly { code: number }[], after: number): boolean {
  for (const command of commands.slice(after + 1)) {
    if (FILLER.has(command.code)) continue
    return command.code !== END_EVENT_PROCESSING
  }
  return false
}

/**
 * A parallel page runs on its own interpreter (Game_Event::interpreter, created
 * with main_flag = false), not on the map's foreground interpreter. EraseEvent
 * therefore ends that page instead of erasing the event as the page continues.
 */
export const eraseEventInParallelPage: Rule = {
  id: 'interpreter/erase-event-in-parallel-page',
  defaultSeverity: 'hint',
  severityByRuntime: { easyrpg: 'warning' },
  check: (project) => {
    const findings: Finding[] = []
    for (const map of project.maps) {
      for (const event of map.unit.events) {
        for (const page of event.pages) {
          if (page.trigger !== PARALLEL_TRIGGER) continue
          page.eventCommands.forEach((command, commandIndex) => {
            if (command.code !== ERASE_EVENT_CODE) return
            if (!continuesAfter(page.eventCommands, commandIndex)) return
            const location = {
              file: map.fileName,
              mapId: map.mapId,
              eventId: event.id,
              pageId: page.id,
              commandIndex,
            }
            findings.push({
              message: `${describeLocation(location)} is in a page that runs in parallel; Erase Event ends that page rather than only removing the event, so any command after it is skipped`,
              location,
            })
          })
        }
      }
    }
    return findings
  },
}

