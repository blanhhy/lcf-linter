import type { Finding, Rule } from '../types.js'

/** EventPage::Trigger: 0 action, 1 touched, 2 collision, 3 autorun, 4 parallel. */
const MIN_TRIGGER = 0
const MAX_TRIGGER = 4

export const eventPageTrigger: Rule = {
  id: 'map/event-page-trigger',
  defaultSeverity: 'hint',
  check: (project) => {
    const findings: Finding[] = []
    for (const map of project.maps) {
      for (const event of map.unit.events) {
        for (const page of event.pages) {
          // An empty page is a free slot, not content that was lost.
          if (page.eventCommands.length === 0) continue
          if (page.trigger >= MIN_TRIGGER && page.trigger <= MAX_TRIGGER) continue
          findings.push({
            message: `map #${map.mapId} event #${event.id} page #${page.id}: the trigger is ${page.trigger}, but a map event page runs on 0 (action key), 1 (touched by the player), 2 (touches the player), 3 (autorun) or 4 (parallel) and the runtime never runs any other value`,
            location: { file: map.fileName, mapId: map.mapId, eventId: event.id, pageId: page.id },
          })
        }
      }
    }
    return findings
  },
}
