import type { EventCommand } from 'rpgrt'
import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommandList } from '../commands/walk.js'

const MESSAGE_CODE = 10110
const MESSAGE_CONTINUATION_CODE = 20110
const COMMENT_CODE = 12410
const COMMENT_CONTINUATION_CODE = 22410

// A 20110 only reaches the screen when it directly follows 10110 or another
// 20110: CommandShowMessage consumes the whole run itself, by index, ignoring
// its indent (src/game_interpreter.cpp:924-953). A 20110 anywhere else is
// dispatched on its own and has no arm in the interpreter, so its text is
// dropped (the dispatch switch has no ShowMessage_2 case: :590-700).
//
// 22410 is the same shape for comments. EasyRPG treats both comment codes as a
// no-op (src/game_interpreter.cpp:676-678), so a stray continuation only
// matters for the editor's display and for the text a translator sees.
function isContinuation(command: EventCommand): boolean {
  return command.code === MESSAGE_CONTINUATION_CODE || command.code === COMMENT_CONTINUATION_CODE
}

function headCode(code: number): number {
  return code === MESSAGE_CONTINUATION_CODE ? MESSAGE_CODE : COMMENT_CODE
}

export const orphanContinuation: Rule = {
  id: 'blocks/orphan-continuation',
  defaultSeverity: 'hint',
  check: (project) => {
    const findings: Finding[] = []
    forEachCommandList(project, ({ commands, locate }) => {
      commands.forEach((command, index) => {
        if (!isContinuation(command)) return
        const previous = commands[index - 1]
        const continues = previous !== undefined && previous.code === command.code
        const starts = previous !== undefined && previous.code === headCode(command.code)
        if (continues || starts) return

        const location = locate(index)
        const text = command.string.trim()
        if (command.code === MESSAGE_CONTINUATION_CODE) {
          findings.push({
            severity: 'hint',
            message: `${describeLocation(location)}: message continuation 20110 ("${text}") does not follow 10110 or another 20110; the runtime only reads continuation lines that belong to the message opened by 10110, so this line is never shown`,
            location,
          })
          return
        }
        findings.push({
          severity: 'hint',
          message: `${describeLocation(location)}: comment continuation 22410 does not follow 12410 or another 22410; the editor shows it as a detached comment run, and the runtime ignores comments`,
          location,
        })
      })
    })
    return findings
  },
}
