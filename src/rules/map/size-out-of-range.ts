import type { Finding, Rule } from '../types.js'

export const MIN_MAP_WIDTH = 20
export const MIN_MAP_HEIGHT = 15
export const MAX_MAP_SIZE = 500

export const sizeOutOfRange: Rule = {
  id: 'map/size-out-of-range',
  defaultSeverity: 'hint',
  check: (project) => {
    const findings: Finding[] = []
    for (const map of project.maps) {
      const { width, height } = map.unit
      const problems: string[] = []
      if (width < MIN_MAP_WIDTH || width > MAX_MAP_SIZE) problems.push(`width ${width} outside ${MIN_MAP_WIDTH}..${MAX_MAP_SIZE}`)
      if (height < MIN_MAP_HEIGHT || height > MAX_MAP_SIZE) problems.push(`height ${height} outside ${MIN_MAP_HEIGHT}..${MAX_MAP_SIZE}`)
      if (problems.length === 0) continue
      findings.push({
        message: `map #${map.mapId} ${problems.join('; ')} (editor limit)`,
        location: { file: map.fileName },
      })
    }
    return findings
  },
}
