import { getUsage, isRecordUnused } from '../../analysis/usage.js'
import { DATABASE_FIELDS, type DatabaseFieldRow } from '../../data/database-fields.js'
import type { Finding, Rule } from '../types.js'

interface Target {
  record: Record<string, unknown>
  suffix: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function nestedTargets(record: Record<string, unknown>, path: readonly string[]): Target[] {
  let current: Target[] = [{ record, suffix: '' }]
  for (const key of path) {
    const next: Target[] = []
    for (const parent of current) {
      const value = parent.record[key]
      if (!Array.isArray(value)) continue
      for (const [index, entry] of value.entries()) {
        if (!isRecord(entry)) continue
        next.push({ record: entry, suffix: `${parent.suffix}${key}[${index}].` })
      }
    }
    current = next
  }
  return current
}

function isLegal(row: DatabaseFieldRow, value: number): boolean {
  // 0 is the "unset" value written for optional fields; the editor may not
  // offer it but RPG_RT and EasyRPG treat the record as a placeholder.
  if (value === 0) return true
  if (row.kind === 'range') {
    return value >= (row.min ?? Number.NEGATIVE_INFINITY) && value <= (row.max ?? Number.POSITIVE_INFINITY)
  }
  return (row.values ?? []).includes(value)
}

function formatValues(values: readonly number[]): string {
  const sorted = [...values].sort((a, b) => a - b)
  const contiguous = sorted.every((value, index) => index === 0 || value === sorted[index - 1]! + 1)
  if (contiguous && sorted.length > 2) return `${sorted[0]}..${sorted[sorted.length - 1]}`
  return sorted.join(', ')
}

function describe(row: DatabaseFieldRow, value: number): string {
  if (row.kind === 'range') {
    return `outside the editor range ${row.min}..${row.max} for ${row.entity}.${row.field}`
  }
  return `not one of the editor-defined values ${formatValues(row.values ?? [])} for ${row.entity}.${row.field}`
}

export const fieldOutOfRange: Rule = {
  id: 'database/field-out-of-range',
  defaultSeverity: 'hint',
  check: (project) => {
    const database = project.database
    if (database === undefined) return []

    const findings: Finding[] = []
    const seen = new Set<string>()
    const usage = getUsage(project)
    const collections = database as unknown as Record<string, unknown>

    for (const row of DATABASE_FIELDS) {
      const table = collections[row.structure]
      if (table === undefined || table === null) continue

      const records = Array.isArray(table) ? table : [table]
      for (const [index, record] of records.entries()) {
        if (!isRecord(record)) continue
        const ownerId = typeof record.id === 'number' ? record.id : undefined
        const label = ownerId === undefined ? row.structure : `${row.structure} #${ownerId}`

        for (const target of nestedTargets(record, row.path)) {
          const raw = target.record[row.field]
          if (typeof raw !== 'number' || !Number.isFinite(raw)) continue
          if (isLegal(row, raw)) continue

          const key = `${row.structure}|${row.path.join('.')}|${row.field}|${ownerId ?? index}`
          if (seen.has(key)) continue
          seen.add(key)

          const suffix = target.suffix === '' ? `: ${row.field}` : `: ${target.suffix}${row.field}`
          const unused = isRecordUnused(usage, row.structure, ownerId)
          findings.push({
            ...(unused ? { severity: 'info' as const } : {}),
            message: `${label}${suffix} is ${raw}, ${describe(row, raw)}${unused ? ' [unused record]' : ''}`,
            location: { file: 'RPG_RT.ldb' },
          })
        }
      }
    }

    return findings
  },
}

