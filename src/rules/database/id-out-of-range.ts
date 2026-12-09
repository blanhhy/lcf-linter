import { editorRecordLimit, ID_COLLECTIONS } from '../../data/database-refs.js'
import type { Finding, Rule } from '../types.js'

// The editor caps how many records a category can hold (2k: 5000, 2k3: 9999,
// both manuals). The runtimes do not enforce it, so a longer list runs fine.
// The editor's input cannot submit a value above the cap either, so there is no
// accident to prevent: a longer list is only a fact about the file, hence info.
export const idOutOfRange: Rule = {
  id: 'database/id-out-of-range',
  defaultSeverity: 'info',
  check: (project, context) => {
    const database = project.database
    if (database === undefined) return []
    const limit = editorRecordLimit(context.runtime)
    const findings: Finding[] = []
    for (const collection of ID_COLLECTIONS) {
      const records = database[collection] as readonly { id: number }[]
      const over = records.filter((record) => record.id > limit)
      if (over.length === 0) continue
      const ids = over.map((record) => record.id)
      findings.push({
        message: `${collection}: ${String(over.length)} record(s) above the editor limit of ${String(limit)} (ids ${String(Math.min(...ids))}..${String(Math.max(...ids))}); the runtime loads them, and the editor cannot submit a value above ${String(limit)}, so the list stays usable as it is`,
        location: { file: 'RPG_RT.ldb' },
      })
    }
    return findings
  },
}
