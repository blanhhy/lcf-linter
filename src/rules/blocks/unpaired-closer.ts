import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommandList } from '../commands/walk.js'
import { scanBlocks } from './scan.js'

export const unpairedCloser: Rule = {
  id: 'blocks/unpaired-closer',
  // EasyRPG treats a stray ShowChoiceEnd (20141) and EndBranch (22011) as
  // no-ops (game_interpreter.cpp:3849-3851, 1061-1063) and an EndLoop (22210)
  // without a matching Loop simply falls through (:3963-4037), so only the
  // original interpreter has to be assumed to choke on one.
  defaultSeverity: 'error',
  severityByRuntime: { easyrpg: 'warning' },
  check: (project) => {
    const findings: Finding[] = []
    forEachCommandList(project, ({ commands, locate }) => {
      for (const issue of scanBlocks(commands).unpaired) {
        const location = locate(issue.index)
        findings.push({ message: `${describeLocation(location)}: ${issue.message}`, location })
      }
    })
    return findings
  },
}
