import { BLOCK_FAMILIES, type BlockFamily } from '../../data/blocks.js'
import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommandList } from '../commands/walk.js'
import { scanBlocks } from '../blocks/scan.js'

// Families whose branches are chosen by the runtime one code at a time, not by
// an ordered else chain: battle result (victory / escape / defeat), shop
// (transaction / no transaction) and inn (stay / no stay).
const OPTION_FAMILIES: readonly BlockFamily[] = BLOCK_FAMILIES.filter((family) =>
  ['battle-result', 'shop', 'inn'].includes(family.name),
)

// The editor writes each branch code at most once. The runtime asks for one
// branch index and CommandOptionGeneric (EasyRPG src/game_interpreter.cpp:913-922)
// clears the index to a sentinel once that branch is entered, so a repeated code
// can never be reached.
export const branchDuplicate: Rule = {
  id: 'commands/branch-duplicate',
  defaultSeverity: 'warning',
  check: (project) => {
    const findings: Finding[] = []
    forEachCommandList(project, ({ commands, locate }) => {
      for (const block of scanBlocks(commands).blocks) {
        if (!OPTION_FAMILIES.some((family) => family.opener === block.family.opener)) continue
        const seen = new Set<number>()
        for (const index of block.separators) {
          const command = commands[index]
          if (command === undefined) continue
          if (!seen.has(command.code)) {
            seen.add(command.code)
            continue
          }
          findings.push({
            message: `${describeLocation(locate(index))}: this is the second ${block.family.name} branch ${command.code}; the interpreter enters the first branch it matches and skips the rest, so this branch never runs`,
            location: locate(index),
          })
        }
      }
    })
    return findings
  },
}
