import type { EventCommand, Troop } from 'rpgrt'
import { COMMAND_SIGNATURES } from '../../data/command-signatures/index.js'
import type { Finding, Rule } from '../types.js'

// Troop battle-event commands that address a troop member by its 0-based slot
// (index into the current Troop.members). Because a troop page always runs with
// that troop active, the member count is static for every run of the page.
// 13260 parameters[1] < 0 means "all targets", and parameters[3] (2k3) selects
// an actor battler instead of a troop slot, so neither is a literal slot.
function slotParameter(command: EventCommand): number | undefined {
  const parameters = command.parameters
  switch (command.code) {
    case 13110: // ChangeMonsterHP
    case 13120: // ChangeMonsterMP
    case 13130: // ChangeMonsterCondition
    case 13150: // ShowHiddenMonster
      return parameters[0]
    case 13260: // ShowBattleAnimation_B
      if ((parameters[1] ?? 0) < 0) return undefined
      if ((parameters[3] ?? 0) !== 0) return undefined
      return parameters[1]
    case 13310: // ConditionalBranch_B, branch kind 3 = enemy slot
      if (parameters[0] !== 3) return undefined
      return parameters[1]
    case 1006: // ForceFlee, mode 2 = target a specific slot
      if (parameters[0] !== 2) return undefined
      return parameters[1]
    default:
      return undefined
  }
}

export const battleSlotOutOfRange: Rule = {
  id: 'commands/battle-slot-out-of-range',
  defaultSeverity: 'warning',
  check: (project) => {
    const database = project.database
    if (database === undefined) return []
    const findings: Finding[] = []
    for (const troop of database.troops) {
      for (const page of troop.pages) {
        page.eventCommands.forEach((command, commandIndex) => {
          const slot = slotParameter(command)
          if (slot === undefined || slot < troop.members.length) return
          findings.push({
            message: troopSlotMessage(troop, page.id, commandIndex, command, slot),
            // Location has no troop field; the troop/page/command are in the message.
            location: { file: 'RPG_RT.ldb' },
          })
        })
      }
    }
    return findings
  },
}

function troopSlotMessage(troop: Troop, pageId: number, commandIndex: number, command: EventCommand, slot: number): string {
  const name = COMMAND_SIGNATURES.get(command.code)?.name ?? ''
  const members = troop.members.length
  return `Troop #${troop.id} page #${pageId} command #${commandIndex}: command ${command.code} ${name} targets enemy slot #${slot}, but the troop has only ${members} member${members === 1 ? '' : 's'}; the command addresses an enemy that does not exist`
}
