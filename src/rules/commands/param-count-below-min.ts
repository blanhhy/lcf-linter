import { COMMAND_PARAMS } from '../../data/command-params.js'
import type { EventCommand } from 'rpgrt'
import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommand } from './walk.js'

// Commands whose stored parameter count legitimately falls short of the count the
// interpreter reads, because trailing slots are only written in some modes.
// 10220 ControlVars: operand types 0 constant / 1 variable / 2 indirect / 7 other read
// only parameters[5]; the rest read parameters[6] (EasyRPG game_interpreter.cpp:1124-1215).
// Shipped projects store 6 parameters for the former (137 across 116 projects).
const MODE_DEPENDENT_MINIMUM: ReadonlyMap<number, (command: EventCommand) => number> = new Map([
  [10220, (command) => ([0, 1, 2, 7].includes(command.parameters[4] ?? 0) ? 6 : 7)],
])

export const paramCountBelowMin: Rule = {
  id: 'commands/param-count-below-min',
  defaultSeverity: 'warning',
  check: (project) => {
    const findings: Finding[] = []
    forEachCommand(project, ({ command, location }) => {
      const spec = COMMAND_PARAMS.get(command.code)
      if (spec === undefined) return
      const minimum = MODE_DEPENDENT_MINIMUM.get(command.code)?.(command) ?? spec.paramCount
      const count = command.parameters.length
      if (count >= minimum) return
      findings.push({
        message: `${describeLocation(location)}: command ${command.code} ${spec.name} has ${count} parameters, the interpreter reads ${minimum} (missing parameters are read as 0)`,
        location,
      })
    })
    return findings
  },
}
