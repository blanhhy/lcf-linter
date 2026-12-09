import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommandList } from '../commands/walk.js'
import { scanBlocks } from './scan.js'

export const indentMismatch: Rule = {
  id: 'blocks/indent-mismatch',
  defaultSeverity: 'hint',
  check: (project) => {
    const findings: Finding[] = []
    forEachCommandList(project, ({ commands, locate }) => {
      for (const issue of scanBlocks(commands).indent) {
        const location = locate(issue.index)
        findings.push({
          message: `${describeLocation(location)}: indent ${issue.actual} does not match block depth ${issue.expected} (editor convention)`,
          location,
        })
      }
    })
    return findings
  },
}
