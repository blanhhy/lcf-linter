import { COMMAND_SIGNATURES } from '../../data/command-signatures/index.js'
import type { Finding, Rule } from '../types.js'
import type { CommandSite } from './walk.js'
import { describeLocation, forEachBattleCommand, forEachCommand } from './walk.js'

/**
 * The editor's own bounds for a numeric field: the slider or spin box stops at
 * these values, so a file outside them was not written by the editor. This is a
 * convention, not an interpreter failure - EasyRPG clamps a tint component to
 * 0..200 (`E:\.REFERENCE\EasyRPG-Player\src\tone.h:87-91`) and reads a flash level
 * as a colour component - so the report stays a hint.
 */
export const paramEditorRange: Rule = {
  id: 'commands/param-editor-range',
  defaultSeverity: 'hint',
  check: (project, context) => {
    const findings: Finding[] = []
    const visit = ({ command, location }: CommandSite) => {
      const signature = COMMAND_SIGNATURES.get(command.code)
      if (signature === undefined) return
      for (let index = 0; index < signature.params.length; index++) {
        const param = signature.params[index]
        if (param === undefined || param.type !== 'range') continue
        const bounds = param.ranges?.[context.runtime]
        if (bounds === undefined) continue
        if (param.active !== undefined && !param.active(command.parameters)) continue
        const value = command.parameters[index]
        if (value === undefined || (value >= bounds.min && value <= bounds.max)) continue
        findings.push({
          message: `${describeLocation(location)}: command ${command.code} ${signature.name} parameter ${index} (${param.name}) is ${value}, outside the editor range ${bounds.min}..${bounds.max}`,
          location,
        })
      }
    }
    forEachCommand(project, visit)
    forEachBattleCommand(project, visit)
    return findings
  },
}
