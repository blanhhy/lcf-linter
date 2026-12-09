import type { Finding, Rule } from '../types.js'

export const treeSelfParent: Rule = {
  id: 'map/tree-self-parent',
  defaultSeverity: 'warning',
  check: (project) => {
    const findings: Finding[] = []
    for (const info of project.treeMap?.maps ?? []) {
      if (info.parentMap === 0 || info.parentMap !== info.id) continue
      findings.push({
        message: `map #${info.id} has its parent set to itself`,
        location: { file: 'RPG_RT.lmt' },
      })
    }
    return findings
  },
}
