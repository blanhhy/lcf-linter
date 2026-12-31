import type { EventCommand } from 'rpgrt'
import { COMMAND_SIGNATURES } from '../../data/command-signatures/index.js'
import type { Location } from '../../diagnostics/diagnostic.js'
import { runtimeOfEngine } from '../../runtimes/index.js'
import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommand } from './walk.js'

// EasyRPG game_character.h:897-903 reserves 10001-10005 for the player,
// vehicles and "this event"; they are character ids, not map-event ids.
const SPECIAL_CHARACTER_MIN = 10001
const SPECIAL_CHARACTER_MAX = 10005
const FACING_CONDITION = 6
const CALL_EVENT_MAP_EVENT = 1
const CALL_EVENT_CODE = 12330

function isMapEventId(id: number): boolean {
  return id > 0 && (id < SPECIAL_CHARACTER_MIN || id > SPECIAL_CHARACTER_MAX)
}

interface EventTargetSlot {
  eventId: number
  slot: string
}

function commandLabel(code: number): string {
  const name = COMMAND_SIGNATURES.get(code)?.name
  return name === undefined || name === '' ? `${code}` : `${code} ${name}`
}

// Literal map-event id slots. CallEvent (12330 type 1) is handled separately
// because it also carries a page number.
function eventTargetSlots(command: EventCommand): EventTargetSlot[] {
  const parameters = command.parameters
  switch (command.code) {
    case 10860: {
      const eventId = parameters[0]
      return eventId === undefined ? [] : [{ eventId, slot: 'parameters[0]' }]
    }
    case 10870: {
      const slots: EventTargetSlot[] = []
      if (parameters[0] !== undefined) slots.push({ eventId: parameters[0], slot: 'parameters[0]' })
      if (parameters[1] !== undefined) slots.push({ eventId: parameters[1], slot: 'parameters[1]' })
      return slots
    }
    case 11210: {
      const eventId = parameters[1]
      return eventId === undefined ? [] : [{ eventId, slot: 'parameters[1]' }]
    }
    case 11320: {
      const eventId = parameters[0]
      return eventId === undefined ? [] : [{ eventId, slot: 'parameters[0]' }]
    }
    case 11330: {
      // parameters[2] bits 8-11 select the event-id mode; only literal (0) is checkable.
      const eventIdMode = ((parameters[2] ?? 0) >> 8) & 0xf
      const eventId = parameters[0]
      return eventIdMode !== 0 || eventId === undefined ? [] : [{ eventId, slot: 'parameters[0]' }]
    }
    case 12010: {
      if (parameters[0] !== FACING_CONDITION) return []
      const eventId = parameters[1]
      return eventId === undefined ? [] : [{ eventId, slot: 'parameters[1]' }]
    }
    default:
      return []
  }
}

/**
 * The same missing target is usually referenced from a copied block, so one
 * message per map, command and target id is enough; the count says how often.
 */
interface Occurrence {
  code: number
  target: string
  slot: string
  first: Location
  count: number
  page?: number
  note: string
}

const SKIP_NOTE = 'the runtime skips the command'
const CALL_EVENT_CRASH_NOTE = 'the runtime crashes when the call is made'

function occurrenceKey(mapId: number, code: number, target: string, page?: number): string {
  return `${mapId}|${code}|${target}|${page ?? ''}`
}

export const eventTargetMissing: Rule = {
  id: 'commands/event-target-missing',
  defaultSeverity: 'warning',
  check: (project, context) => {
    const runtime = context.runtime
    const pageIdsByMap = new Map<number, Map<number, Set<number>>>()
    for (const map of project.maps) {
      const events = new Map<number, Set<number>>()
      for (const event of map.unit.events) {
        events.set(event.id, new Set(event.pages.map((page) => page.id)))
      }
      pageIdsByMap.set(map.mapId, events)
    }

    const occurrences = new Map<string, Occurrence>()
    const record = (mapId: number, location: Location, entry: Omit<Occurrence, 'first' | 'count'>): void => {
      const key = occurrenceKey(mapId, entry.code, entry.target, entry.page)
      const existing = occurrences.get(key)
      if (existing === undefined) {
        occurrences.set(key, { ...entry, first: location, count: 1 })
      } else {
        existing.count += 1
      }
    }

    forEachCommand(project, ({ command, location }) => {
      // This rule resolves ids against the map currently running, so common events are out of scope.
      if (location.mapId === undefined) return
      const events = pageIdsByMap.get(location.mapId)
      if (events === undefined) return

      const parameters = command.parameters

      if (command.code === CALL_EVENT_CODE) {
        if (parameters[0] !== CALL_EVENT_MAP_EVENT) return
        const eventId = parameters[1]
        if (eventId === undefined || !isMapEventId(eventId)) return
        const pages = events.get(eventId)
        if (pages === undefined) {
          record(location.mapId, location, {
            code: command.code,
            target: `event#${eventId}`,
            slot: 'parameters[1]',
            note: runtime === 'rpg_rt_2k3' ? CALL_EVENT_CRASH_NOTE : SKIP_NOTE,
          })
          return
        }
        const pageId = parameters[2] ?? 0
        if (!pages.has(pageId)) {
          record(location.mapId, location, {
            code: command.code,
            target: `event#${eventId}`,
            slot: 'parameters[2]',
            page: pageId,
            note: SKIP_NOTE,
          })
        }
        return
      }

      for (const target of eventTargetSlots(command)) {
        if (!isMapEventId(target.eventId)) continue
        if (events.has(target.eventId)) continue
        record(location.mapId, location, {
          code: command.code,
          target: `event#${target.eventId}`,
          slot: target.slot,
          note: SKIP_NOTE,
        })
      }
    })

    const findings: Finding[] = []
    for (const occurrence of occurrences.values()) {
      const where = describeLocation(occurrence.first)
      const times = occurrence.count > 1 ? `${occurrence.count} occurrences, first at ` : ''
      const eventId = occurrence.target.slice('event#'.length)
      const detail =
        occurrence.page === undefined
          ? `targets event #${eventId}, which does not exist on this map`
          : `targets page #${occurrence.page} of event #${eventId}, which does not exist on that event`
      findings.push({
        message: `${where}: ${times}command ${commandLabel(occurrence.code)} (${occurrence.slot}) ${detail} (${occurrence.note})`,
        location: occurrence.first,
      })
    }
    return findings
  },
}
