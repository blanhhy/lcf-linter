import type { EventCommand } from 'rpgrt'
import { BASE_COMMANDS } from '../../data/commands.js'
import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommandList } from '../commands/walk.js'
import { scanBlocks } from '../blocks/scan.js'

const IF_OPENER = 12010
const ELSE = 22010
const END = 22011
const HAS_ELSE_SLOT = 5

const ELSE_SHAPED = new Set([IF_OPENER, 13310])

// What the editor writes for a conditional:
//   12010 (indent d) parameters[0..5], parameters[5] tells whether an else exists
//     body at d + 1, last command End (10) at d + 1
//   22010 (indent d) the else, at most one
//     body at d + 1, last command End (10) at d + 1
//   22011 (indent d)
// The interpreter never reads parameters[5]: it evaluates the condition and, when
// false, calls SkipToNextConditional({22010, 22011}, com.indent), which skips every
// command whose indent is greater than the conditional's and stops at the first else
// or end whose indent is <= it (EasyRPG src/game_interpreter.cpp:589-608,
// :3829-3847). An else written deeper therefore stays inside the true branch and
// runs unconditionally, while a second else is never reached.
export const conditionalBranchStructure: Rule = {
  id: 'commands/conditional-branch-structure',
  defaultSeverity: 'warning',
  check: (project) => {
    const findings: Finding[] = []
    forEachCommandList(project, ({ commands, locate }) => {
      const { blocks } = scanBlocks(commands)
      for (const block of blocks) {
        if (!ELSE_SHAPED.has(block.family.opener)) continue
        const opener = commands[block.openerIndex]
        if (opener === undefined) continue
        const indent = opener.indent

        block.separators.forEach((index, position) => {
          const separator = commands[index]
          if (separator === undefined) return
          if (separator.indent !== indent) {
            findings.push({
              message: `${describeLocation(locate(index))}: this else sits at indent ${separator.indent}, but the conditional at command #${block.openerIndex} sits at indent ${indent}; the interpreter looks for the else by scanning forward for the first ${ELSE} whose indent is at most ${indent}, so the else lands inside the true branch and its body runs unconditionally`,
              location: locate(index),
            })
          }
          if (position > 0) {
            findings.push({
              message: `${describeLocation(locate(index))}: this is else #${position + 1} of the conditional at command #${block.openerIndex}; a 2k/2k3 conditional has at most one else and the interpreter stops at the first one it reaches, so this branch never runs`,
              location: locate(index),
            })
          }
        })

        if (block.closerIndex !== undefined) {
          const closer = commands[block.closerIndex]
          if (closer !== undefined && closer.indent !== indent) {
            findings.push({
              message: `${describeLocation(locate(block.closerIndex))}: the conditional end sits at indent ${closer.indent}, but the conditional at command #${block.openerIndex} sits at indent ${indent}; the editor closes a conditional at the opener's indent, and an end at another depth no longer delimits the branch for the interpreter`,
              location: locate(block.closerIndex),
            })
          }
        }

        if (block.family.opener === IF_OPENER) {
          const hasElse = opener.parameters[HAS_ELSE_SLOT] ?? 0
          const writesElse = block.separators.length > 0
          if (hasElse !== 0 && !writesElse) {
            findings.push({
              message: `${describeLocation(locate(block.openerIndex))}: this conditional carries parameters[${HAS_ELSE_SLOT}] = ${hasElse}, which tells the editor an else exists, but no ${ELSE} follows before ${END}; the editor keeps the flag and the else in sync, so the command was rewritten by hand`,
              location: locate(block.openerIndex),
            })
          }
          if (hasElse === 0 && writesElse) {
            findings.push({
              message: `${describeLocation(locate(block.openerIndex))}: this conditional writes an else at command #${block.separators[0]}, but parameters[${HAS_ELSE_SLOT}] is 0, which tells the editor there is none; the editor keeps the flag and the else in sync, so the command was rewritten by hand`,
              location: locate(block.openerIndex),
            })
          }
        }
      }
    })
    return findings
  },
}
