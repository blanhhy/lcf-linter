import type { Finding, Rule } from '../types.js'
import { forEachMessageBlock } from './message-text.js'
import { describeLocation } from './walk.js'

const LINES_PER_WINDOW = 4

export const messageTooManyLines: Rule = {
  id: 'commands/message-too-many-lines',
  defaultSeverity: 'warning',
  check(project): Finding[] {
    const findings: Finding[] = []
    forEachMessageBlock(project, (block) => {
      if (block.lines.length <= LINES_PER_WINDOW) return
      findings.push({
        message: `${describeLocation(block.locate(block.startIndex))}: ShowMessage has ${block.lines.length} text lines, but a message window displays at most ${LINES_PER_WINDOW} lines of text`,
        location: block.locate(block.startIndex),
      })
    })
    return findings
  },
}
