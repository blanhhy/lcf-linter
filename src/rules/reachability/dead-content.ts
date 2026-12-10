import type { Finding, Rule } from '../types.js'
import { getReachability } from '../../analysis/reachability.js'
import { describeLocation } from '../commands/walk.js'

// Dead content is information, not a defect: nothing in it can raise a runtime
// error, and it is not an editor rule violation either. The value is telling the
// author that some picture/event/switch work is simply never seen. Diagnostics
// raised inside dead content are separately capped at warning by runRules.
export const deadMap: Rule = {
  id: 'reachability/dead-map',
  defaultSeverity: 'info',
  check: (project) => {
    const findings: Finding[] = []
    for (const map of getReachability(project).deadMaps) {
      const name = project.treeMap?.maps.find((entry) => entry.id === map.mapId)?.name ?? ''
      findings.push({
        message: `map ${map.fileName} (#${map.mapId}${name === '' ? '' : ` "${name}"`}) is never entered: ${map.reason}`,
        location: { file: map.fileName, mapId: map.mapId },
      })
    }
    return findings
  },
}

export const deadPage: Rule = {
  id: 'reachability/dead-page',
  defaultSeverity: 'info',
  check: (project) => {
    const findings: Finding[] = []
    for (const page of getReachability(project).deadPages) {
      findings.push({
        message: `${describeLocation(page.location)}: this page can never become active: ${page.reason}`,
        location: page.location,
      })
    }
    return findings
  },
}

export const deadCommonEvent: Rule = {
  id: 'reachability/dead-common-event',
  defaultSeverity: 'info',
  check: (project) => {
    const findings: Finding[] = []
    for (const dead of getReachability(project).deadCommonEvents) {
      findings.push({
        message: `common event #${dead.id} "${dead.name}" never runs: ${dead.reason}`,
        location: { file: 'RPG_RT.ldb', commonEventId: dead.id },
      })
    }
    return findings
  },
}

