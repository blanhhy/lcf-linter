import type { EventCommand } from 'rpgrt'
import { BLOCK_ROLES, type BlockFamily } from '../../data/blocks.js'
import type { Location, Severity } from '../../diagnostics/diagnostic.js'
import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommandList } from '../commands/walk.js'

interface OpenBlock {
  family: BlockFamily
  code: number
  index: number
  indent: number
  active: boolean
}

const MARKER = ' (editor convention)'

/**
 * Pairs each separator and closer with the innermost still-open block, the way
 * the interpreter nests them, and reports the pairs that disagree in kind or
 * indent. Indent is not decoration here: EasyRPG pairs branches by the stored
 * indent (game_interpreter.cpp:591-608 SkipToNextConditional skips everything
 * deeper than the opener), while EndLoop searches backwards for a Loop at its
 * own indent and aborts the interpreter frame when it meets a shallower
 * command (game_interpreter.cpp:3963-4040). The tkool editor instead pairs
 * closers purely by indent (E:\tkool-event-editor\src\lib\eventCommands.ts
 * findCommandClusters:455-514, findBlockCloser:536-543), so a crossed pair can
 * look fine in the editor while the runtime disagrees.
 *
 * Missing partners (a closer with no opener at all, an opener never closed)
 * are left to blocks/unpaired-closer; this rule only speaks about pairs that
 * exist. Battle troops are not walked (forEachCommandList covers map pages and
 * common events only), so every 23310/23311 seen here is already misplaced.
 */
export const mismatchedCloser: Rule = {
  id: 'blocks/mismatched-closer',
  defaultSeverity: 'hint',
  check: (project) => {
    const findings: Finding[] = []
    forEachCommandList(project, ({ commands, locate }) => {
      findings.push(...checkCommands(commands, locate))
    })
    return findings
  },
}

function checkCommands(
  commands: readonly EventCommand[],
  locate: (commandIndex: number) => Location,
): Finding[] {
  const findings: Finding[] = []
  const stack: OpenBlock[] = []

  commands.forEach((command, index) => {
    const role = BLOCK_ROLES.get(command.code)
    if (role === undefined) return
    const { family, kind } = role

    if (kind === 'opener') {
      stack.push({ family, code: command.code, index, indent: command.indent, active: !family.lenient })
      return
    }

    // Same leniency as scan.ts: a shop/inn/battle-result opener that never got
    // its first branch is dropped so the outer block can still pair.
    for (;;) {
      const top = stack.at(-1)
      if (top === undefined || top.active || top.family === family) break
      stack.pop()
    }

    const top = stack.at(-1)
    if (top === undefined) return // no opener at all: blocks/unpaired-closer owns it

    const location = locate(index)
    if (top.family !== family) {
      const severity: Severity = kind === 'closer' ? 'warning' : 'hint'
      findings.push({
        message: `${describeLocation(location)}: ${kind} ${command.code} (${family.name} block) does not match the innermost open block: ${top.family.name} opener ${top.code} at command #${top.index}${severity === 'hint' ? MARKER : ''}`,
        location,
        ...(severity === 'hint' ? {} : { severity }),
      })
      return
    }

    if (command.indent !== top.indent) {
      // EndLoop is the one closer that misbehaves in the interpreter when the
      // level is off: the backwards search at game_interpreter.cpp:4022-4028
      // hits a command shallower than its indent and returns false, aborting
      // the whole event frame (:524-526). Everything else only confuses the
      // editor's indent pairing, so it stays a hint.
      const aborts = kind === 'closer' && command.code === 22210
      findings.push({
        message: `${describeLocation(location)}: ${kind} ${command.code} (${family.name} block) is at indent ${command.indent}, but the block it pairs with (opener ${top.code} at command #${top.index}) is at indent ${top.indent}; the ${kind} lies ${command.indent < top.indent ? 'outside' : 'inside'} its own block${aborts ? '' : MARKER}`,
        location,
        ...(aborts ? { severity: 'warning' } : {}),
      })
    }

    if (kind === 'separator') top.active = true
    else stack.pop()
  })

  return findings
}
