import { COMMAND_SIGNATURES } from '../../data/command-signatures/index.js'
import type { Finding, Rule } from '../types.js'
import type { CommandSite } from './walk.js'
import { describeLocation, forEachBattleCommand, forEachCommand } from './walk.js'

/**
 * A value outside an enum domain means the interpreter falls through its switch
 * and does something other than any option the editor offers - usually nothing at
 * all. The reference here is the interpreter under test, not the editor: EasyRPG
 * returns early for an unknown CallEvent type (game_interpreter.cpp:4095-4097,
 * 4112-4113), and its OperateValue treats any operation other than 1 as a gain.
 */
function describeDomain(domain: readonly number[]): string {
  if (domain.length <= 8) return domain.join(', ')
  const min = Math.min(...domain)
  const max = Math.max(...domain)
  return domain.length === max - min + 1 ? `${min}..${max}` : `${min}..${max} with gaps`
}

export const paramEnumRange: Rule = {
  id: 'commands/param-enum-range',
  defaultSeverity: 'warning',
  check: (project, context) => {
    const findings: Finding[] = []
    const visit = ({ command, location }: CommandSite) => {
      const signature = COMMAND_SIGNATURES.get(command.code)
      if (signature === undefined) return
      for (let index = 0; index < signature.params.length; index++) {
        const param = signature.params[index]
        if (param === undefined || param.type !== 'enum') continue
        const domain = param.domains?.[context.runtime]
        if (domain === undefined) continue
        if (param.active !== undefined && !param.active(command.parameters)) continue
        const value = command.parameters[index]
        if (value === undefined || domain.includes(value)) continue
        findings.push({
          message: `${describeLocation(location)}: command ${command.code} ${signature.name} parameter ${index} (${param.name}) is ${value}; the ${context.runtime} interpreter only handles ${describeDomain(domain)} and does nothing else`,
          location,
        })
      }
    }
    forEachCommand(project, visit)
    forEachBattleCommand(project, visit)
    return findings
  },
}
