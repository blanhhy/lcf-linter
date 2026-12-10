import type { EventCommand } from 'rpgrt'
import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommand } from '../commands/walk.js'

const THIS_EVENT_ID = 10005
const FACING_TYPE = 6

// Parameter slots that take a character/event id, confirmed against
// references/events.md (10005=本事件), the 2k3 manual wording "This Event refers to
// the last map event on the call stack", and EasyRPG GetCharacter() call sites.
function thisEventSlot(command: EventCommand): string | undefined {
  const parameters = command.parameters
  switch (command.code) {
    case 10860:
      return parameters[0] === THIS_EVENT_ID ? 'eventId (ChangeEventLocation)' : undefined
    case 11210:
      return parameters[1] === THIS_EVENT_ID ? 'targetEventId (ShowBattleAnimation)' : undefined
    case 11320:
      return parameters[0] === THIS_EVENT_ID ? 'eventId (FlashSprite)' : undefined
    case 11330: {
      // Literal id only: parameters[2] bits 8-11 select a variable mode (ValueOrVariableBitfield).
      const eventIdMode = ((parameters[2] ?? 0) >> 8) & 0xf
      return parameters[0] === THIS_EVENT_ID && eventIdMode === 0 ? 'eventId (MoveEvent)' : undefined
    }
    case 12010:
      return parameters[0] === FACING_TYPE && parameters[1] === THIS_EVENT_ID
        ? 'character (ConditionalBranch facing)'
        : undefined
    case 12330:
      // CallEvent: parameters[0] selects the target kind (1 = map event).
      return parameters[0] === 1 && parameters[1] === THIS_EVENT_ID
        ? 'eventId (CallEvent)'
        : undefined
    case 10220: {
      // parameters[4] is the operand selector; 6 = "Characters" (this event is among them).
      return parameters[4] === 6 && parameters[5] === THIS_EVENT_ID
        ? 'characterId (ControlVariables)'
        : undefined
    }
    case 10870: {
      // p0/p1 are literals only when their variable-mode nibble (p2) is 0.
      const modes = parameters[2] ?? 0
      if ((modes & 0xf) === 0 && parameters[0] === THIS_EVENT_ID) {
        return 'eventIdA (TradeEventLocations)'
      }
      if (((modes >> 4) & 0xf) === 0 && parameters[1] === THIS_EVENT_ID) {
        return 'eventIdB (TradeEventLocations)'
      }
      return undefined
    }
    default:
      return undefined
  }
}

const ERASE_EVENT_CODE = 12320

export const thisEventInCommonEvent: Rule = {
  id: 'interpreter/this-event-in-common-event',
  defaultSeverity: 'warning',
  check: (project) => {
    const findings: Finding[] = []
    forEachCommand(project, ({ command, location }) => {
      if (location.commonEventId === undefined) return
      if (command.code === ERASE_EVENT_CODE) {
        findings.push({
          message: `${describeLocation(location)} has command 12320 EraseEvent, which implicitly targets ThisEvent; a common event has no map parent, so the erase does nothing`,
          location,
        })
        return
      }
      const slot = thisEventSlot(command)
      if (slot === undefined) return
      findings.push({
        message: `${describeLocation(location)} has command ${command.code} with ThisEvent (10005) in ${slot}, but a common event has no map parent, so the command is skipped`,
        location,
      })
    })
    return findings
  },
}

