import type { Rule } from '../types.js'

export const startLocationUnset: Rule = {
  id: 'map/start-location-unset',
  defaultSeverity: 'warning',
  check: (project) => {
    const treeMap = project.treeMap
    if (treeMap === undefined || treeMap.start.partyMapId > 0) return []
    return [
      {
        message: `start.partyMapId is ${String(treeMap.start.partyMapId)}; the game has no start location set`,
        location: { file: 'RPG_RT.lmt' },
      },
    ]
  },
}
