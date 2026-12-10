import type { Finding, Rule } from '../types.js'
import { describeLocation } from '../commands/walk.js'

const ERASE_EVENT_CODE = 12320
const END_EVENT_PROCESSING = 12310
/**
 * Commands that belong to the page structure rather than to its work: the end
 * marker the editor writes for every block body, the branch markers and the
 * closers of every block family, and comments.
 */
const STRUCTURE = new Set([
  10,
  12410,
  22410,
  20140,
  20141,
  20710,
  20711,
  20712,
  20713,
  20720,
  20721,
  20722,
  20730,
  20731,
  20732,
  22010,
  22011,
  22210,
  23310,
  23311,
])

const COMMENT_CODES = new Set([12410, 22410])

/** EventPageTrigger.parallel. */
const PARALLEL_TRIGGER = 4

type Tail = 'pageEnd' | 'explicitEnd' | 'blockEnd' | 'continues'

function tailAfter(commands: readonly { code: number; indent: number }[], after: number): Tail {
  const indent = commands[after]?.indent ?? 0
  let sawStructure = false
  for (const command of commands.slice(after + 1)) {
    if (COMMENT_CODES.has(command.code)) continue
    if (STRUCTURE.has(command.code)) {
      sawStructure = true
      continue
    }
    if (command.code === END_EVENT_PROCESSING) {
      return sawStructure && indent > 0 ? 'blockEnd' : 'explicitEnd'
    }
    return 'continues'
  }
  return sawStructure && indent > 0 ? 'blockEnd' : 'pageEnd'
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
            const tail = tailAfter(page.eventCommands, commandIndex)
            if (tail === 'pageEnd' || tail === 'explicitEnd') return
            const location = {
              file: map.fileName,
              mapId: map.mapId,
              eventId: event.id,
              pageId: page.id,
              commandIndex,
            }
            const where = describeLocation(location)
            if (tail === 'blockEnd') {
              findings.push({
                message: `${where} ends its block in a page that runs in parallel; Erase Event stops such a page, so write End Event Processing after it to show that this is intended`,
                location,
                severity: 'hint',
              })
              return
            }
            findings.push({
              message: `${where} is in a page that runs in parallel; Erase Event ends that page rather than only removing the event, so any command after it is skipped`,
              location,
            })
          })
        }
      }
    }
    return findings
  },
}
