import { COMMAND_SIGNATURES } from '../../data/command-signatures/index.js'
import type { RuntimeId } from '../../runtimes/index.js'
import type { Finding, Rule } from '../types.js'
import type { CommandSite } from './walk.js'
import { describeLocation, forEachBattleCommand, forEachCommand } from './walk.js'

interface IntRange {
  readonly min: number
  readonly max: number
}

/**
 * What a command parameter slot can carry as an integer. These are the limits the
 * interpreters clamp values to: EasyRPG keeps 2k at ±999999 and 2k3 at ±9999999
 * (E:\.REFERENCE\EasyRPG-Player\src\game_variables.h:38-41 `min_2k`/`max_2k`/
 * `min_2k3`/`max_2k3`), and the 2000 manual documents the same range for constants
 * (`testbed/out/manual/utf8/ecmd01/07.htm:12`: -999999..+999999; gold amounts
 * 0..999999 in `03.htm:16`). Maniacs works on int32 (`testbed/refs/maniacs/vexpr.txt:28`).
 * EasyRPG is given the wider of its two limits because a rule cannot see which
 * engine the file holds.
 */
export const INT_RANGES: Record<RuntimeId, IntRange> = {
  rpg_rt_2k: { min: -999999, max: 999999 },
  rpg_rt_2k3: { min: -9999999, max: 9999999 },
  easyrpg: { min: -9999999, max: 9999999 },
  maniacs: { min: -2147483648, max: 2147483647 },
}

const NUMERIC_TYPES = new Set(['int', 'range', 'ref', 'enum'])

export const paramIntRange: Rule = {
  id: 'commands/param-int-range',
  defaultSeverity: 'warning',
  check: (project, context) => {
    const range = INT_RANGES[context.runtime]
    const findings: Finding[] = []
    const visit = ({ command, location }: CommandSite) => {
      const signature = COMMAND_SIGNATURES.get(command.code)
      if (signature === undefined) return
      for (let index = 0; index < signature.params.length; index++) {
        const param = signature.params[index]
        if (param === undefined || !NUMERIC_TYPES.has(param.type)) continue
        if (param.active !== undefined && !param.active(command.parameters)) continue
        const value = command.parameters[index]
        if (value === undefined) continue
        if (value >= range.min && value <= range.max) continue
        findings.push({
          message: `${describeLocation(location)}: command ${command.code} ${signature.name} parameter ${index} (${param.name}) is ${value}, outside the ${context.runtime} integer range ${range.min}..${range.max}; the runtime truncates it`,
          location,
        })
      }
    }
    forEachCommand(project, visit)
    forEachBattleCommand(project, visit)
    return findings
  },
}
