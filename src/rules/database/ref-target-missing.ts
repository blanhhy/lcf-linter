import { getUsage, isRecordUnused } from '../../analysis/usage.js'
import type { Severity } from '../../diagnostics/diagnostic.js'
import { DATABASE_REFS, idsOf, recordsOf } from '../../data/database-refs.js'
import type { Finding, Rule } from '../types.js'

const MAX_LISTED_IDS = 8

function formatIds(ids: number[]): string {
  const listed = ids.slice(0, MAX_LISTED_IDS).map((id) => `#${String(id)}`)
  if (ids.length > MAX_LISTED_IDS) listed.push(`and ${String(ids.length - MAX_LISTED_IDS)} more`)
  return listed.join(', ')
}

export const refTargetMissing: Rule = {
  id: 'database/ref-target-missing',
  defaultSeverity: 'warning',
  check: (project) => {
    const database = project.database
    if (database === undefined) return []
    const usage = getUsage(project)
    const findings: Finding[] = []
    for (const field of DATABASE_REFS) {
      if (field.reportMissing === false) continue
      const targets = idsOf(database, field.target)
      for (const record of recordsOf(database, field.source)) {
        const label = 'id' in record ? `${field.source} #${String(record.id)}` : field.source
        const missing = field.read(record, database).filter((ref) => !targets.has(ref.id))
        if (missing.length === 0) continue
        // A referenced record the engine reads lazily is a bug risk, not a proven crash:
        // shipped games carry dangling initial equipment and learned skills.
        // If the source record is itself unreachable, nothing ever reads this
        // reference, so downgrade it to informational.
        const recordId = typeof record.id === 'number' ? record.id : undefined
        const unused = isRecordUnused(usage, field.source, recordId)
        const severity: Severity = unused ? 'info' : field.dereferenced ? 'warning' : 'hint'
        const note = `${unused ? ' [unused record]' : ''}${field.note === undefined ? '' : `; ${field.note}`}`
        if (field.aggregate === true) {
          const ids = [...new Set(missing.map((ref) => ref.id))].sort((left, right) => left - right)
          const path = missing[0]!.path.replace(/\[.*$/, '')
          findings.push({
            severity,
            message: `${label}: ${path} refers to ${field.target} ${formatIds(ids)}, which do not exist${note}`,
            location: { file: 'RPG_RT.ldb' },
          })
          continue
        }
        for (const ref of missing) {
          findings.push({
            severity,
            message: `${label}: ${ref.path} refers to ${field.target} #${ref.id}, which does not exist${note}`,
            location: { file: 'RPG_RT.ldb' },
          })
        }
      }
    }
    return findings
  },
}

