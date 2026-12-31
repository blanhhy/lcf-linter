import type { EventCommand } from 'rpgrt'
import { COMMAND_SIGNATURES } from '../../data/command-signatures/index.js'
import type { RuntimeId } from '../../runtimes/index.js'
import type { Finding, Rule, RuleContext } from '../types.js'
import { describeLocation, forEachCommandList } from './walk.js'

const CONDITIONAL_BRANCH_CODE = 12010
/** Highest arm of the vanilla switch (RPG_RT 2k3, EasyRPG without the patch). */
const MAX_CONDITION_TYPE = 12
/** Highest arm Maniacs adds: 12 other, 13 switch via variable, 14 variable indirect, 15 string compare, 16 expression. */
const MAX_MANIACS_CONDITION_TYPE = 16

function commandLabel(code: number): string {
  const name = COMMAND_SIGNATURES.get(code)?.name
  return name === undefined || name === '' ? `${code}` : `${code} ${name}`
}

// Every branch below is read straight out of EasyRPG's
// Game_Interpreter::CommandConditionalBranch (src/game_interpreter.cpp:3566-3830).
// Where the switch has no default arm the result simply stays false, so the
// branch is silently never taken. That is tolerance, not a crash: hint.
interface ConditionProblem {
  severity: Finding['severity']
  detail: string
}

function judgeManiacs(parameters: readonly number[]): ConditionProblem | undefined {
  const type = parameters[0] ?? 0
  const first = parameters[1] ?? 0
  const fourth = parameters[4] ?? 0

  if (type > MAX_MANIACS_CONDITION_TYPE) {
    return {
      severity: 'hint',
      detail: `has condition type ${type}, which no arm of Maniacs handles (its switch ends at type ${MAX_MANIACS_CONDITION_TYPE}), so the branch never runs`,
    }
  }
  switch (type) {
    case 12:
      // Maniacs "other": 0 just loaded, 1 joypad present, 2 window active,
      // 3 file output available (src/game_interpreter.cpp:3763-3793).
      if (first > 3) {
        return {
          severity: 'hint',
          detail: `uses Maniacs condition 12 with sub-type ${first}, but only 0-3 are defined, so the condition is always false`,
        }
      }
      return undefined
    case 14:
      // Variable indirect: the same CheckOperator as type 1.
      if (fourth > 5) {
        return {
          severity: 'hint',
          detail: `compares an indirectly addressed variable with operator ${fourth}, which CheckOperator does not define (0-5 only), so the result is always false`,
        }
      }
      return undefined
    default:
      // 13 switch through variable, 15 string comparison, 16 expression: the
      // forms have no value domain the target file can violate.
      return judgeCommon(type, parameters, true)
  }
}

function judgeCommon(
  type: number,
  parameters: readonly number[],
  is2k3: boolean,
): ConditionProblem | undefined {
  const first = parameters[1] ?? 0
  const second = parameters[2] ?? 0
  const fourth = parameters[4] ?? 0

  switch (type) {
    case 1:
      // Variable: CheckOperator with an operator outside 0-5 returns false
      // (src/game_interpreter_shared.h:184-205).
      if (fourth > 5) {
        return {
          severity: 'hint',
          detail: `compares variable #${first} with operator ${fourth}, which CheckOperator does not define (0-5 only), so the result is always false`,
        }
      }
      return undefined
    case 2:
    case 10:
      if (second > 1) {
        return {
          severity: 'hint',
          detail:
            type === 10
              ? `checks timer 2 with comparison ${second}, but the interpreter only handles 0 (>=) and 1 (<=), so the condition is always false`
              : `checks timer 1 with comparison ${second}, but the interpreter only handles 0 (>=) and 1 (<=), so the condition is always false`,
        }
      }
      if (type === 10 && !is2k3) {
        return {
          severity: 'hint',
          detail: 'uses the timer 2 condition, which only exists in 2003 (Player::IsRPG2k3Commands), so on 2000 the condition is always false',
        }
      }
      return undefined
    case 5:
      if (second > 6) {
        return {
          severity: 'hint',
          detail: `checks hero #${first} with condition ${second}, but the interpreter only handles 0-6, so the branch never runs`,
        }
      }
      return undefined
    case 6:
      if (second > 3) {
        return {
          severity: 'hint',
          detail: `compares the facing of character #${first} with direction ${second}, but facing is only 0-3 (up/down/left/right), so the condition is always false`,
        }
      }
      return undefined
    case 7:
      if (first > 2) {
        return {
          severity: 'warning',
          detail: `checks vehicle ${first}, but only 0-2 exist (boat/ship/airship); an unknown vehicle is treated as absent, so the condition takes the true branch regardless of the game state`,
        }
      }
      return undefined
    case 11:
      if (first > 3) {
        return {
          severity: 'hint',
          detail: `uses 2003 v1.11 condition ${first}, but the interpreter only handles 0-3, so the condition is always false`,
        }
      }
      if (!is2k3) {
        return {
          severity: 'hint',
          detail: 'uses a 2003 v1.11 condition (only Player::IsRPG2k3ECommands handles it), so on 2000 the condition is always false',
        }
      }
      return undefined
    default:
      return undefined
  }
}

function judge(
  runtime: RuntimeId,
  parameters: readonly number[],
): ConditionProblem | undefined {
  const type = parameters[0] ?? 0
  const is2k3 = runtime !== 'rpg_rt_2k'
  if (runtime === 'maniacs') {
    if (type >= MAX_CONDITION_TYPE) return judgeManiacs(parameters)
    return judgeCommon(type, parameters, true)
  }
  if (type >= MAX_CONDITION_TYPE) {
    return {
      severity: 'hint',
      detail: `has condition type ${type}, which no arm of the interpreter handles (the switch ends at type ${MAX_CONDITION_TYPE - 1} without Maniacs), so the branch never runs`,
    }
  }
  return judgeCommon(type, parameters, is2k3)
}

// Only 2003 has types 10+, but the parameters of every type are shared.
function branchLabel(command: EventCommand): string {
  return commandLabel(command.code)
}

export const conditionalBranchInvalid: Rule = {
  id: 'commands/conditional-branch-invalid',
  defaultSeverity: 'hint',
  check: (project, context: RuleContext) => {
    const runtime = context.runtime
    const findings: Finding[] = []
    forEachCommandList(project, ({ commands, locate }) => {
      commands.forEach((command, index) => {
        if (command.code !== CONDITIONAL_BRANCH_CODE) return
        const problem = judge(runtime, command.parameters)
        if (problem === undefined) return
        const location = locate(index)
        findings.push({
          message: `${describeLocation(location)}: command ${branchLabel(command)} ${problem.detail}`,
          location,
          severity: problem.severity,
        })
      })
    })
    return findings
  },
}

