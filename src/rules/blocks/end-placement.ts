import type { EventCommand } from 'rpgrt'
import { COMMAND_SIGNATURES } from '../../data/command-signatures/index.js'
import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommandList } from '../commands/walk.js'
import { scanBlocks } from './scan.js'

const END_CODE = 10

function commandLabel(code: number): string {
  const name = COMMAND_SIGNATURES.get(code)?.name
  return name === undefined || name === '' ? `${code}` : `${code} ${name}`
}

// The editor writes End (10) as the last command of every block body: each
// option branch, each conditional branch, the loop body, and the bodies of the
// battle-result, shop and inn blocks (tkool-event-editor
// src/lib/eventCommands.ts:688, 701, 839). All 101,230 bodies of the corpus
// follow that shape, and no End sits outside a body. EasyRPG has no case for
// code 10 in its dispatch and falls through to the unknown-command path
// (src/game_interpreter.cpp:673-790), so a misplaced End changes nothing there;
// what it does under RPG_RT is not measured, which keeps this a warning.
export const endPlacement: Rule = {
  id: 'blocks/end-placement',
  defaultSeverity: 'warning',
  check: (project) => {
    const findings: Finding[] = []
    forEachCommandList(project, ({ commands, locate }) => {
      const { bodies } = scanBlocks(commands)

      const levelOf = (openerIndex: number): number => (commands[openerIndex]?.indent ?? 0) + 1

      // Every End has to be the last command of the body it belongs to.
      commands.forEach((command, index) => {
        if (command.code !== END_CODE) return
        const owners = bodies.filter(
          (body) => body.start <= index && index < body.end && levelOf(body.openerIndex) === command.indent,
        )
        if (owners.length === 0) {
          findings.push({
            message: `${describeLocation(locate(index))}: End (10) at indent ${command.indent} is not the last command of any block body; the editor writes End only to close a branch, conditional, loop or shop body, at the body's own indent`,
            location: locate(index),
          })
          return
        }
        for (const body of owners) {
          if (index === body.end - 1) continue
          findings.push({
            message: `${describeLocation(locate(index))}: End (10) at indent ${command.indent} sits before the end of the ${body.family.name} body opened at command #${body.openerIndex}; the editor writes exactly one End as the body's last command`,
            location: locate(index),
          })
        }
      })

      // Every body has to end with End at its own indent.
      for (const body of bodies) {
        const level = levelOf(body.openerIndex)
        const last = commands[body.end - 1]
        if (last !== undefined && last.code === END_CODE && last.indent === level) continue
        const shown =
          last === undefined ? 'nothing' : `${commandLabel(last.code)} at indent ${last.indent}`
        findings.push({
          message: `${describeLocation(locate(body.openerIndex))}: the ${body.family.name} body opened here does not end with End (10) at indent ${level}; it ends with ${shown}. The editor closes every branch body with End, and third-party writers that omit it leave the block shape ambiguous`,
          location: locate(body.openerIndex),
        })
      }
    })
    return findings
  },
}
