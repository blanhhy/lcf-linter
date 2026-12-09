import type { Finding, Rule } from '../types.js'
import { forEachMessageBlock, measureLine } from './message-text.js'
import { describeLocation } from './walk.js'

const UNITS_WITHOUT_FACE = 50
const UNITS_WITH_FACE = 38

export const messageLineTooLong: Rule = {
  id: 'commands/message-line-too-long',
  defaultSeverity: 'warning',
  check(project): Finding[] {
    const findings: Finding[] = []
    forEachMessageBlock(project, (block) => {
      const limit = block.face ? UNITS_WITH_FACE : UNITS_WITHOUT_FACE
      block.lines.forEach((line, index) => {
        const { units, unknown } = measureLine(line.text)
        // \v[n] and \n[n] expand to text whose width is only known at run time. The
        // literal characters around them are not the rendered width, so a line that
        // contains either is not measured here (the editor-limit rule covers input caps).
        if (unknown || units <= limit) return
        const face = block.face ? 'with' : 'without'
        findings.push({
          message: `${describeLocation(block.locate(line.commandIndex))}: message line ${index + 1} is ${units} half-width units long, over the ${limit}-unit limit ${face} a face graphic (extra characters are ignored)`,
          location: block.locate(line.commandIndex),
        })
      })
    })
    return findings
  },
}
