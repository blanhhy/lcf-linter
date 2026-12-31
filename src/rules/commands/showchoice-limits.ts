import type { EventCommand } from 'rpgrt'
import { COMMAND_SIGNATURES } from '../../data/command-signatures/index.js'
import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommandList } from './walk.js'

const SHOW_CHOICE_CODE = 10140
const SHOW_CHOICE_OPTION_CODE = 20140
const SHOW_CHOICE_END_CODE = 20141
const EDITOR_OPTION_LIMIT = 4
const EDITOR_TEXT_LIMIT = 16

function commandLabel(code: number): string {
  const name = COMMAND_SIGNATURES.get(code)?.name
  return name === undefined || name === '' ? `${code}` : `${code} ${name}`
}

interface OptionBranch {
  commandIndex: number
  branch: number
  text: string
}

// The editor writes the option branches at the choice's own indent
// (E:\tkool-event-editor\src\lib\eventCommands.ts:676-695), and the interpreter
// collects the 20140 lines whose indent equals the depth it read from the first
// command after 10140 (src/game_interpreter.cpp:891-909). Hand-built fixtures
// sometimes indent them one level deeper, so that shape is accepted as a fallback.
function optionBranches(commands: readonly EventCommand[], choiceIndex: number): OptionBranch[] {
  const choice = commands[choiceIndex]
  if (choice === undefined) return []

  const found: OptionBranch[] = []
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
    if (command.code === SHOW_CHOICE_END_CODE) break
    if (command.indent < choice.indent) break
    if (command.code !== SHOW_CHOICE_OPTION_CODE) continue
    const branch = command.parameters[0]
    if (branch === undefined) continue
    found.push({ commandIndex: index, branch, text: command.string ?? '' })
  }

  const atChoiceIndent = found.filter(
    (branch) => commands[branch.commandIndex]?.indent === choice.indent,
  )
  const branches = atChoiceIndent.length > 0 ? atChoiceIndent : found
  if (branches.length === 0) return []

  const cancelType = choice.parameters[0] ?? 0
  if (cancelType > 0) {
    // EasyRPG maps a cancel to choice_result = parameters[0] - 1
    // (src/window_message.cpp:837-839). The editor stores the cancel branch as an
    // extra 20140 after the option branches; when the value points back into the
    // options, cancelling simply behaves like that option and no branch is removed.
    const cancelIndex = cancelType - 1
    const textOptions = choice.string === '' ? undefined : choice.string.split('/').length
    const optionSlots = textOptions ?? EDITOR_OPTION_LIMIT
    if (cancelIndex >= optionSlots) {
      const cancelBranch = branches.findIndex((branch) => branch.branch === cancelIndex)
      if (cancelBranch >= 0) branches.splice(cancelBranch, 1)
    }
  }
  return branches
}

// "All entries with a smaller entry number than the last filled entry will be
// considered options" (manual2003/showchoices.htm:98): leading gaps are options
// but empty entries after the last filled one are ignored by the editor.
function optionCount(branches: readonly OptionBranch[]): number {
  let lastFilled = -1
  for (const branch of branches) {
    if (branch.text !== '') lastFilled = Math.max(lastFilled, branch.branch)
  }
  return lastFilled + 1
}

// The editor counts one character per glyph, whether half-width or full-width
// (manual2003/showchoices.htm: "within a length of 16 characters"). Control
// codes are marked up in the same field but are not display glyphs, so they do
// not consume the limit.
function glyphCount(text: string): number {
  let count = 0
  let index = 0
  while (index < text.length) {
    const codePoint = text.codePointAt(index)
    if (codePoint === undefined) break
    const char = String.fromCodePoint(codePoint)

    if (char === '\\') {
      const command = text[index + 1]
      if (command === undefined) {
        count += 1
        index += 1
        continue
      }
      if (command === '\\') {
        count += 1
        index += 2
        continue
      }
      index += 2
      if (text[index] === '[') {
        const close = text.indexOf(']', index)
        if (close !== -1) index = close + 1
      }
      continue
    }

    count += 1
    index += char.length
  }
  return count
}

export const showChoiceLimits: Rule = {
  id: 'commands/showchoice-limits',
  defaultSeverity: 'hint',
  check: (project) => {
    const findings: Finding[] = []
    forEachCommandList(project, ({ commands, locate }) => {
      commands.forEach((command, index) => {
        if (command.code !== SHOW_CHOICE_CODE) return
        const branches = optionBranches(commands, index)
        const count = optionCount(branches)

        if (count > EDITOR_OPTION_LIMIT) {
          findings.push({
            message: `${describeLocation(locate(index))}: command ${commandLabel(command.code)} has ${count} options, over the editor limit of 4; the editor only offers four option slots, and options past the fourth cannot be selected`,
            location: locate(index),
          })
        }

        for (const branch of branches) {
          const glyphs = glyphCount(branch.text)
          if (glyphs <= EDITOR_TEXT_LIMIT) continue
          findings.push({
            message: `${describeLocation(locate(branch.commandIndex))}: command ${commandLabel(SHOW_CHOICE_OPTION_CODE)} option ${branch.branch + 1} has ${glyphs} glyphs, over the editor limit of 16 characters; the editor input stops at 16, so a longer value can only come from another tool or a hand edit`,
            location: locate(branch.commandIndex),
          })
        }
      })
    })
    return findings
  },
}
