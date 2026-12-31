import type { EventCommand, Troop } from 'rpgrt'
import { COMMAND_SIGNATURES } from '../../data/command-signatures/index.js'
import type { Finding, Rule } from '../types.js'

const SHOW_HIDDEN_MONSTER_CODE = 13150

export const enemyEncounterTargetNotHidden: Rule = {
  id: 'commands/enemy-encounter-target-not-hidden',
  defaultSeverity: 'hint',
  check: (project) => {
    const database = project.database
    if (database === undefined) return []
    const findings: Finding[] = []
    for (const troop of database.troops) {
      for (const page of troop.pages) {
        page.eventCommands.forEach((command, commandIndex) => {
          if (command.code !== SHOW_HIDDEN_MONSTER_CODE) return
          const slot = command.parameters[0]
          if (slot === undefined || slot < 0) return
          const member = troop.members[slot]
          // A slot out of range is reported by commands/battle-slot-out-of-range.
          if (member === undefined || member.invisible) return
          findings.push({
            message: troopMemberMessage(troop, page.id, commandIndex, command, slot),
            location: { file: 'RPG_RT.ldb' },
          })
        })
      }
    }
    return findings
  },
}

function troopMemberMessage(
  troop: Troop,
  pageId: number,
  commandIndex: number,
  command: EventCommand,
  slot: number,
): string {
  const name = COMMAND_SIGNATURES.get(command.code)?.name ?? ''
  return `Troop #${troop.id} page #${pageId} command #${commandIndex}: command ${command.code} ${name} targets enemy slot #${slot}, but that troop member is not set to appear midway, so the command has no effect`
}
