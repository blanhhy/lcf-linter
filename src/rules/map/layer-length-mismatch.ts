import type { Finding, Rule } from '../types.js'

const LAYERS = ['lowerLayer', 'upperLayer'] as const

export const layerLengthMismatch: Rule = {
  id: 'map/layer-length-mismatch',
  defaultSeverity: 'error',
  check: (project) => {
    const findings: Finding[] = []
    for (const map of project.maps) {
      const { width, height } = map.unit
      const expected = width * height
      for (const layer of LAYERS) {
        const actual = map.unit[layer].length
        if (actual === expected) continue
        findings.push({
          message: `map #${map.mapId} ${layer} has ${actual} tiles, expected width x height = ${expected}`,
          location: { file: map.fileName },
        })
      }
    }
    return findings
  },
}
