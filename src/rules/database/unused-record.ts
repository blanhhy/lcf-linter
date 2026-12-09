import type { Database } from 'rpgrt'
import { DB_TABLES, getUsage, type DbTable } from '../../analysis/usage.js'
import type { Finding, Rule } from '../types.js'

const MAX_LISTED = 10

function recordNames(database: Database, table: DbTable): Map<number, string> {
  const names = new Map<number, string>()
  if (table === 'battlecommands') {
    for (const command of database.battlecommands?.commands ?? []) names.set(command.id, command.name)
    return names
  }
  const value: unknown = (database as unknown as Record<string, unknown>)[table]
  if (!Array.isArray(value)) return names
  for (const record of value) {
    if (typeof record !== 'object' || record === null) continue
    const { id, name } = record as { id?: unknown; name?: unknown }
    if (typeof id === 'number' && typeof name === 'string') names.set(id, name)
  }
  return names
}

function formatRecord(id: number, names: Map<number, string>): string {
  const name = names.get(id)
  return name === undefined || name === '' ? `#${String(id)}` : `#${String(id)} (${name})`
}

export const unusedRecord: Rule = {
  id: 'database/unused-record',
  defaultSeverity: 'info',
  check: (project) => {
    const database = project.database
    if (database === undefined) return []
    const usage = getUsage(project)
    const findings: Finding[] = []

    for (const table of DB_TABLES) {
      const ids = [...(usage.unused.get(table) ?? [])].sort((left, right) => left - right)
      if (ids.length === 0) continue
      // One finding per table (up to MAX_LISTED ids) keeps a large corpus from
      // emitting thousands of info lines for empty editor slots.
      const names = recordNames(database, table)
      const listed = ids.slice(0, MAX_LISTED).map((id) => formatRecord(id, names)).join(', ')
      const rest = ids.length - MAX_LISTED
      const suffix = rest > 0 ? ` and ${String(rest)} more` : ''
      const noun = ids.length === 1 ? 'record' : 'records'
      findings.push({
        message: `${table}: ${String(ids.length)} unused ${noun} (${listed}${suffix}); not referenced by the starting party, any database reference or any event command; this is informational only`,
        location: { file: 'RPG_RT.ldb' },
      })
    }

    return findings
  },
}
