import type { Database } from 'rpgrt'
import { runtimeOfEngine } from '../../runtimes/index.js'
import type { RuntimeId } from '../../runtimes/index.js'
import type { Finding, Rule } from '../types.js'

const ACTION_KIND_SKILL = 1
const SCOPE_ALLY = 3
const SCOPE_PARTY = 4

function isReviveSkill(database: Database, skillId: number, runtime: RuntimeId): boolean {
  const skill = database.skills.find((candidate) => candidate.id === skillId)
  if (skill === undefined) return false
  if (skill.scope !== SCOPE_ALLY && skill.scope !== SCOPE_PARTY) return false
  if (skill.stateEffects[0] !== true) return false
  // RPG_RT 2000 ignores the reverse flag when curing death; 2003 requires it.
  return runtime === 'rpg_rt_2k' || skill.reverseStateEffect
}

export const enemyReviveHidden: Rule = {
  id: 'database/enemy-revive-hidden',
  defaultSeverity: 'hint',
  check: (project, context) => {
    const runtime = context.runtime
    const database = project.database
    if (database === undefined) return []
    const findings: Finding[] = []
    for (const troop of database.troops) {
      for (const [index, member] of troop.members.entries()) {
        if (!member.invisible) continue
        const enemy = database.enemies.find((candidate) => candidate.id === member.enemyId)
        if (enemy === undefined) continue
        for (const action of enemy.actions) {
          if (action.kind !== ACTION_KIND_SKILL) continue
          if (!isReviveSkill(database, action.skillId, runtime)) continue
          const skill = database.skills.find((candidate) => candidate.id === action.skillId)
          findings.push({
            message: `Troop #${troop.id} members[${index}] (enemy #${enemy.id} "${enemy.name}") is invisible but its action list revives with skill #${action.skillId} "${skill?.name ?? ''}"; the AI may revive a hidden enemy (undefined behavior)`,
            location: { file: 'RPG_RT.ldb' },
          })
        }
      }
    }
    return findings
  },
}

