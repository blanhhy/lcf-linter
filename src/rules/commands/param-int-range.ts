import { COMMAND_PARAM_TYPES } from '../../data/command-param-types.js'
import { COMMAND_PARAMS } from '../../data/command-params.js'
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

/**
 * Slots that only carry a value in some variants of a command. The editor leaves
 * them uninitialized otherwise, so the stored number is whatever was on the stack:
 * in 383139 picture commands of 116 projects, the performance field is large only
 * when the effect mode is 0 (38804 of 382456), never when an effect is selected
 * (0 of 683). R48 marks the same slot as `_ int` for effect mode 0
 * (E:\.REFERENCE\R48-Editor\app\src\main\resources\assets\R2K\SchemaScriptingMonolith2.scm:87
 * `(+ DA{ ]13 ]14 effectPower int \0 ]14 _ int })`).
 */
const INACTIVE_SLOTS: ReadonlyMap<number, (parameters: readonly number[]) => readonly number[]> = new Map([
  [11110, (parameters) => (parameters[12] === 0 ? [13] : []).concat(parameters[12] === 3 ? [] : [15])],
  [11120, (parameters) => (parameters[12] === 0 ? [13] : []).concat(parameters[12] === 3 ? [] : [7])],
])

/**
 * Parameter counts the 2k/2k3 interpreter reads, when smaller than the superset
 * described by the skill data. Slots past it belong to the 2k3 1.12 or Maniacs
 * extension and are only written when the game uses that extension; otherwise
 * they hold whatever the editor left there (values like 4459594). The counts are
 * the ones the interpreter itself pads to
 * (E:\.REFERENCE\EasyRPG-Player\src\game_interpreter.cpp:726
 * `CmdSetup<&Game_Interpreter::CommandMovePicture, 16>`, `:3025` the 1.12 form
 * reads 22).
 */
const BASE_ARITY: ReadonlyMap<number, number> = new Map([
  [11110, 14],
  [11120, 16],
])

export const paramIntRange: Rule = {
  id: 'commands/param-int-range',
  defaultSeverity: 'warning',
  check: (project, context) => {
    const range = INT_RANGES[context.runtime]
    const findings: Finding[] = []
    const visit = ({ command, location }: CommandSite) => {
      const slots = COMMAND_PARAM_TYPES.get(command.code)
      if (slots === undefined) return
      const name = COMMAND_PARAMS.get(command.code)?.name ?? ''
      const inactive = INACTIVE_SLOTS.get(command.code)?.(command.parameters) ?? []
      const signature = COMMAND_SIGNATURES.get(command.code)
      const limit = Math.min(slots.length, BASE_ARITY.get(command.code) ?? slots.length)
      for (let index = 0; index < limit; index++) {
        if (slots[index]?.type !== 'int') continue
        if (inactive.includes(index)) continue
        if (signature?.params[index]?.active?.(command.parameters) === false) continue
        const value = command.parameters[index]
        if (value === undefined) continue
        if (value >= range.min && value <= range.max) continue
        findings.push({
          message: `${describeLocation(location)}: command ${command.code} ${name} parameter ${index} (${slots[index]?.name ?? ''}) is ${value}, outside the ${context.runtime} integer range ${range.min}..${range.max}; the runtime truncates it`,
          location,
        })
      }
    }
    forEachCommand(project, visit)
    forEachBattleCommand(project, visit)
    return findings
  },
}
