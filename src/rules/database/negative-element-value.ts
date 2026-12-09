import type { Finding, Rule } from '../types.js'

const RATE_FIELDS = ['aRate', 'bRate', 'cRate', 'dRate', 'eRate'] as const

export const negativeElementValue: Rule = {
  id: 'database/negative-element-value',
  defaultSeverity: 'hint',
  runtimes: ['rpg_rt_2k'],
  check: (project) => {
    const database = project.database
    if (database === undefined) return []
    const findings: Finding[] = []
    for (const attribute of database.attributes) {
      for (const field of RATE_FIELDS) {
        const value = attribute[field]
        if (value >= 0) continue
        findings.push({
          message: `Attribute #${attribute.id} "${attribute.name}": ${field} is ${value}; the editor documents a negative multiplier as absorb, but RPG_RT 2000 drops the sign and the attack deals 100% damage (undefined behavior)`,
          location: { file: 'RPG_RT.ldb' },
        })
      }
    }
    return findings
  },
}
