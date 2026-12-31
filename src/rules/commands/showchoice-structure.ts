import type { EventCommand } from 'rpgrt'
import { COMMAND_SIGNATURES } from '../../data/command-signatures/index.js'
import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommandList } from './walk.js'

const SHOW_CHOICE_CODE = 10140
const SHOW_CHOICE_OPTION_CODE = 20140
const SHOW_CHOICE_END_CODE = 20141
const VISIBLE_OPTION_LIMIT = 4
const CANCEL_BRANCH = 4

function commandLabel(code: number): string {
  const name = COMMAND_SIGNATURES.get(code)?.name
  return name === undefined || name === '' ? `${code}` : `${code} ${name}`
}

interface Branch {
  index: number
  indent: number
  branch: number
}

// The editor writes a choice as
//   10140 (indent d)  string "option1/option2"
//   20140 (indent d)  parameters[0] 0 / 1 ...
//       body at indent d + 1
//   20140 (indent d)  parameters[0] 4, only when cancel type is 5
//   20141 (indent d)
// EasyRPG reads the branch indent from the command after 10140
// (src/game_interpreter.cpp:891) and later looks the chosen branch up by the
// 10140's own indent (SetupChoices receives com.indent at :1046 and stores the
// result under it at :1023-1024, CommandShowChoiceOption reads it back through
// CommandOptionGeneric at :1056-1058). RPG_RT resizes the same subcommand array
// with uninitialized values when an entry is first written at a deeper indent
// (comment at src/game_interpreter.cpp:356-359), so a branch stored at the wrong
// depth is either never selected or selected from garbage.
function inspectChoice(
  commands: readonly EventCommand[],
  choiceIndex: number,
): { branches: Branch[]; endIndex: number } | undefined {
  const choice = commands[choiceIndex]
  if (choice === undefined) return undefined
  const base = choice.indent

  const branches: Branch[] = []
  let endIndex = -1
  let nesting = 0
  for (let index = choiceIndex + 1; index < commands.length; index += 1) {
    const command = commands[index]
    if (command === undefined) continue
    if (command.code === SHOW_CHOICE_CODE) {
      nesting += 1
      continue
    }
    if (nesting > 0) {
      if (command.code === SHOW_CHOICE_END_CODE) nesting -= 1
      continue
    }
    if (command.code === SHOW_CHOICE_END_CODE) {
      endIndex = index
      break
    }
    if (command.indent < base) break
    if (command.code !== SHOW_CHOICE_OPTION_CODE) continue
    branches.push({ index, indent: command.indent, branch: command.parameters[0] ?? -1 })
  }

  if (endIndex < 0) return undefined
  return { branches, endIndex }
}

export const showChoiceStructure: Rule = {
  id: 'commands/showchoice-structure',
  defaultSeverity: 'warning',
  check: (project) => {
    const findings: Finding[] = []
    forEachCommandList(project, ({ commands, locate }) => {
      commands.forEach((command, choiceIndex) => {
        if (command.code !== SHOW_CHOICE_CODE) return
        const shape = inspectChoice(commands, choiceIndex)
        if (shape === undefined) return

        const base = command.indent
        const proper = shape.branches.filter((branch) => branch.indent === base)
        const misplaced = shape.branches.filter((branch) => branch.indent !== base)

        for (const branch of misplaced) {
          findings.push({
            message: `${describeLocation(locate(branch.index))}: command ${commandLabel(SHOW_CHOICE_OPTION_CODE)} sits at indent ${branch.indent}, but its choice at command #${choiceIndex} sits at indent ${base}; the editor puts option branches at the choice's own indent and the interpreter looks the selected branch up by that indent, so this branch can never be selected`,
            location: locate(branch.index),
          })
        }

        const next = commands[choiceIndex + 1]
        if (next === undefined || next.code !== SHOW_CHOICE_OPTION_CODE || next.indent !== base) {
          findings.push({
            message: `${describeLocation(locate(choiceIndex))}: the command after ${commandLabel(SHOW_CHOICE_CODE)} is ${next === undefined ? 'nothing' : `${commandLabel(next.code)} at indent ${next.indent}`}, not an option branch at indent ${base}; the interpreter reads the branch depth from that first command, so the option list is collected from the wrong depth`,
            location: locate(choiceIndex),
          })
        }

        const seen = new Set<number>()
        for (const branch of proper) {
          if (seen.has(branch.branch)) {
            findings.push({
              message: `${describeLocation(locate(branch.index))}: command ${commandLabel(SHOW_CHOICE_OPTION_CODE)} repeats branch ${branch.branch}; the interpreter clears the choice result once a branch matches, so the first one wins and this one never runs`,
              location: locate(branch.index),
            })
          }
          seen.add(branch.branch)
        }

        const optionIndices = proper
          .filter((branch) => branch.branch >= 0 && branch.branch < VISIBLE_OPTION_LIMIT)
          .map((branch) => branch.branch)
        const lastOption = optionIndices.length === 0 ? -1 : Math.max(...optionIndices)
        for (let option = 0; option <= lastOption; option += 1) {
          if (optionIndices.includes(option)) continue
          findings.push({
            message: `${describeLocation(locate(choiceIndex))}: the choice has an option branch up to ${lastOption + 1} but no branch for option ${option + 1}; selecting it leaves the choice with no matching branch, so nothing runs`,
            location: locate(choiceIndex),
          })
        }

        const cancelType = command.parameters[0] ?? 0
        const hasCancelBranch = proper.some((branch) => branch.branch === CANCEL_BRANCH)
        if (cancelType === CANCEL_BRANCH + 1 && !hasCancelBranch) {
          findings.push({
            message: `${describeLocation(locate(choiceIndex))}: cancel type ${cancelType} sends a cancel to branch ${CANCEL_BRANCH + 1}, but no ${commandLabel(SHOW_CHOICE_OPTION_CODE)} with parameters[0] ${CANCEL_BRANCH} follows, so cancelling runs nothing`,
            location: locate(choiceIndex),
          })
        }
        if (cancelType !== CANCEL_BRANCH + 1 && hasCancelBranch) {
          const branch = proper.find((item) => item.branch === CANCEL_BRANCH)
          if (branch !== undefined) {
            findings.push({
              message: `${describeLocation(locate(branch.index))}: command ${commandLabel(SHOW_CHOICE_OPTION_CODE)} uses branch ${CANCEL_BRANCH + 1}, which is the cancel branch the editor only writes for cancel type ${CANCEL_BRANCH + 1}; with cancel type ${cancelType} no selection produces that index, so the branch is dead`,
              location: locate(branch.index),
            })
          }
        }
      })
    })
    return findings
  },
}
