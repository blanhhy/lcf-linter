import type { Finding, Rule } from '../types.js'

export const MAX_EVENT_PAGES = 100

export const eventPageLimit: Rule = {
  id: 'map/event-page-limit',
  defaultSeverity: 'warning',
  check: (project) => {
    const findings: Finding[] = []
    for (const map of project.maps) {
      for (const event of map.unit.events) {
        if (event.pages.length <= MAX_EVENT_PAGES) continue
        findings.push({
          message: `map #${map.mapId} event #${event.id} has ${event.pages.length} pages, the limit is ${MAX_EVENT_PAGES} (editor limit)`,
          location: { file: map.fileName },
        })
      }
    }
    return findings
  },
}
