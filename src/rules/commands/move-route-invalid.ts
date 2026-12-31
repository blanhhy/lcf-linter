import type { EventCommand } from 'rpgrt'
import { COMMAND_SIGNATURES } from '../../data/command-signatures/index.js'
import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommand } from './walk.js'

const MOVE_EVENT = 11330

// MoveEvent is [event id, frequency, flags, skippable, ...route]. EasyRPG
// decodes every element from parameters[4] to the end of the array as a packed
// move route; there is no end marker (src/game_interpreter.cpp:3215-3243).
const ROUTE_START = 4

// lcf::rpg::MoveCommand::Code stops at decrease_transp = 41
// (liblcf src/generated/lcf/rpg/movecommand.h:30-73). Nothing in EasyRPG
// handles a code above that: ProcessMoveCommand's switch falls through to
// `default: break` (src/game_character.cpp:448-449).
const MIN_MOVE_CODE = 0
const MAX_MOVE_CODE = 41

// Only these four codes carry parameters; every other code consumes exactly
// one element (src/game_interpreter_shared.cpp:209-231).
const SWITCH_ON = 32
const SWITCH_OFF = 33
const CHANGE_GRAPHIC = 34
const PLAY_SOUND_EFFECT = 35

const UNKNOWN_NOTE = 'the runtime accepts the code and ignores it'
const TRUNCATED_NOTE =
  'the runtime does not bounds-check the route position and reads past the end of the parameters'

interface Cursor {
  index: number
}

interface Truncation {
  code: number
  offset: number
  field: string
}

interface DecodedRoute {
  /** Unknown move code -> how often it appears and where it first appears. */
  unknown: Map<number, { count: number; firstOffset: number }>
  truncation?: Truncation
}

function commandLabel(code: number): string {
  const name = COMMAND_SIGNATURES.get(code)?.name
  return name === undefined || name === '' ? `${code}` : `${code} ${name}`
}

/**
 * Reads one LCF integer: 7-bit big-endian with the high bit as a continuation
 * marker, matching Game_Interpreter_Shared::DecodeInt
 * (src/game_interpreter_shared.cpp:183-195). Returns undefined when the array
 * ends in the middle of a value.
 */
function readInt(parameters: readonly number[], cursor: Cursor): number | undefined {
  let value = 0
  for (;;) {
    if (cursor.index >= parameters.length) return undefined
    const byte = parameters[cursor.index++]!
    value = (value << 7) | (byte & 0x7f)
    if ((byte & 0x80) === 0) return value
  }
}

/**
 * Walks the packed route exactly like DecodeMove + ProcessMoveCommand: a code
 * element, then the parameters that code reads. A malformed tail stops the
 * walk because there is no way to resynchronise.
 */
function decodeRoute(parameters: readonly number[]): DecodedRoute {
  const unknown: DecodedRoute['unknown'] = new Map()
  const cursor: Cursor = { index: ROUTE_START }
  const fail = (code: number, offset: number, field: string): DecodedRoute => ({
    unknown,
    truncation: { code, offset, field },
  })

  while (cursor.index < parameters.length) {
    const offset = cursor.index
    const code = parameters[cursor.index++]!

    if (code < MIN_MOVE_CODE || code > MAX_MOVE_CODE) {
      const seen = unknown.get(code)
      if (seen === undefined) unknown.set(code, { count: 1, firstOffset: offset })
      else seen.count += 1
      continue
    }

    if (code === SWITCH_ON || code === SWITCH_OFF) {
      if (readInt(parameters, cursor) === undefined) return fail(code, offset, 'switch id')
      continue
    }

    if (code === CHANGE_GRAPHIC) {
      const length = readInt(parameters, cursor)
      if (length === undefined) return fail(code, offset, 'graphic-name length')
      if (cursor.index + length > parameters.length) return fail(code, offset, 'graphic name')
      cursor.index += length
      if (readInt(parameters, cursor) === undefined) return fail(code, offset, 'graphic index')
      continue
    }

    if (code === PLAY_SOUND_EFFECT) {
      const length = readInt(parameters, cursor)
      if (length === undefined) return fail(code, offset, 'sound-name length')
      if (cursor.index + length > parameters.length) return fail(code, offset, 'sound name')
      cursor.index += length
      for (const field of ['volume', 'tempo', 'balance'] as const) {
        if (readInt(parameters, cursor) === undefined) return fail(code, offset, field)
      }
      continue
    }
  }

  return { unknown }
}

export const moveRouteInvalid: Rule = {
  id: 'commands/move-route-invalid',
  // Unknown codes are silently ignored, so hint is the honest severity; a
  // truncated tail is out-of-bounds access rather than a clean skip.
  defaultSeverity: 'warning',
  check: (project) => {
    const findings: Finding[] = []

    forEachCommand(project, ({ command, location }) => {
      if (command.code !== MOVE_EVENT) return
      const { unknown, truncation } = decodeRoute(command.parameters)
      const where = describeLocation(location)
      const label = commandLabel(MOVE_EVENT)

      for (const [code, seen] of unknown) {
        const times = seen.count > 1 ? ` (appears ${seen.count} times)` : ''
        findings.push({
          severity: 'hint',
          location,
          message: `${where}: command ${label} (parameters[${seen.firstOffset}]) uses move command code ${code}${times}, which is not a move command; ${UNKNOWN_NOTE}`,
        })
      }

      if (truncation !== undefined) {
        findings.push({
          severity: 'warning',
          location,
          message: `${where}: command ${label} (parameters[${truncation.offset}]) has a truncated move route: the parameter array ends before the ${truncation.field} of move command code ${truncation.code}; ${TRUNCATED_NOTE}`,
        })
      }
    })

    return findings
  },
}

