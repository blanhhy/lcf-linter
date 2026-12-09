import type { Finding, Rule } from '../types.js'

export const hpZeroMonster: Rule = {
  id: 'database/hp-zero-monster',
  defaultSeverity: 'warning',
  check: (project) => {
    const database = project.database
    if (database === undefined) return []
    const findings: Finding[] = []
    for (const enemy of database.enemies) {
      if (enemy.maxHp > 0) continue
      findings.push({
        message: `Enemies #${enemy.id} "${enemy.name}": maxHp is ${enemy.maxHp}; the editor requires at least 1, and a zero-HP enemy starts battle already dead`,
        location: { file: 'RPG_RT.ldb' },
      })
    }
    return findings
  },
}
