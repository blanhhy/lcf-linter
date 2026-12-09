import type { Finding, Rule } from '../types.js'

const MIN_TERRAIN_DAMAGE = -10
const MAX_TERRAIN_DAMAGE = 10

export const terrainDamageOutOfRange: Rule = {
  id: 'database/terrain-damage-out-of-range',
  defaultSeverity: 'hint',
  check: (project) => {
    const database = project.database
    if (database === undefined) return []
    const findings: Finding[] = []
    for (const terrain of database.terrains) {
      if (terrain.damage >= MIN_TERRAIN_DAMAGE && terrain.damage <= MAX_TERRAIN_DAMAGE) continue
      findings.push({
        message: `Terrain #${terrain.id} "${terrain.name}": damage is ${terrain.damage}, outside the editor range ${MIN_TERRAIN_DAMAGE}..${MAX_TERRAIN_DAMAGE}; the runtime applies it without clamping (undefined behavior)`,
        location: { file: 'RPG_RT.ldb' },
      })
    }
    return findings
  },
}
