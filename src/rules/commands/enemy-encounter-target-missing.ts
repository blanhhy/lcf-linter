import { COMMAND_SIGNATURES } from '../../data/command-signatures/index.js'
import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommand } from './walk.js'

const ENEMY_ENCOUNTER_CODE = 10710
const CONSTANT_TROOP_MODE = 0

export const enemyEncounterTargetMissing: Rule = {
  id: 'commands/enemy-encounter-target-missing',
  defaultSeverity: 'warning',
  check: (project) => {
    const database = project.database
    if (database === undefined) return []
    const troopIds = new Set(database.troops.map((troop) => troop.id))
    const findings: Finding[] = []
    // 10710 is the map/common-event battle command; the battle-event "Enemy
    // Encounter" is 13150 and lives in troop pages, so those are not checked here.
    forEachCommand(project, ({ command, location }) => {
      if (command.code !== ENEMY_ENCOUNTER_CODE) return
      if (command.parameters[0] !== CONSTANT_TROOP_MODE) return
      const troopId = command.parameters[1]
      if (troopId === undefined || troopIds.has(troopId)) return
      const name = COMMAND_SIGNATURES.get(command.code)?.name ?? ''
      findings.push({
        message: `${describeLocation(location)}: command ${command.code} ${name} starts a battle with troop #${troopId}, which does not exist; the battle is skipped and the victory branch runs`,
        location,
      })
    })
    return findings
  },
}
