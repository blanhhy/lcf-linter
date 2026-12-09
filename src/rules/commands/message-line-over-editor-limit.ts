import type { Finding, Rule } from '../types.js'
import { forEachMessageBlock, typedWidth } from './message-text.js'
import { describeLocation } from './walk.js'

// The tkool editor's text input box accepts at most 64 half-width units on one
// line of the Show Text dialog. This is an editor input limit, not an RPG_RT
// display limit (docs/AGENTS/PLAN.md:73), so it is a hint and it also applies to lines
// whose rendered width depends on \v[n] or \n[n].
const EDITOR_LINE_LIMIT = 64

export const messageLineOverEditorLimit: Rule = {
  id: 'commands/message-line-over-editor-limit',
  defaultSeverity: 'hint',
  check(project): Finding[] {
    const findings: Finding[] = []
    forEachMessageBlock(project, (block) => {
      block.lines.forEach((line, index) => {
        const width = typedWidth(line.text)
        if (width <= EDITOR_LINE_LIMIT) return
        findings.push({
          message: `${describeLocation(block.locate(line.commandIndex))}: message line ${index + 1} is ${width} half-width units as typed, over the editor's ${EDITOR_LINE_LIMIT}-unit input limit for one line (control sequences count as typed, so this can only come from another tool or hand editing)`,
          location: block.locate(line.commandIndex),
        })
      })
    })
    return findings
  },
}

