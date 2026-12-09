import type { Engine } from '../model/project.js'
import type { RuntimeId } from '../runtimes/index.js'
import type { Diagnostic, Severity } from './diagnostic.js'

export type ReportFormat = 'text' | 'json'

export interface Report {
  directory: string
  engine: Engine
  runtime: RuntimeId
  encoding: string
  diagnostics: Diagnostic[]
}

const SEVERITIES: Severity[] = ['error', 'warning', 'hint', 'info']

export function countBySeverity(diagnostics: Diagnostic[]): Record<Severity, number> {
  const counts: Record<Severity, number> = { error: 0, warning: 0, hint: 0, info: 0 }
  for (const diagnostic of diagnostics) counts[diagnostic.severity]++
  return counts
}

export function formatReport(report: Report, format: ReportFormat): string {
  if (format === 'json') {
    return `${JSON.stringify(
      {
        directory: report.directory,
        engine: report.engine,
        runtime: report.runtime,
        encoding: report.encoding,
        counts: countBySeverity(report.diagnostics),
        diagnostics: report.diagnostics,
      },
      null,
      2,
    )}\n`
  }
  const counts = countBySeverity(report.diagnostics)
  const lines = [`${report.directory} (engine ${report.engine}, runtime ${report.runtime}, encoding ${report.encoding})`]
  for (const diagnostic of report.diagnostics) {
    const location = diagnostic.location === undefined ? '' : ` ${diagnostic.location.file}:`
    lines.push(
      `${diagnostic.severity} ${diagnostic.ruleId}${location} ${diagnostic.message}`,
    )
  }
  lines.push(SEVERITIES.map((severity) => `${counts[severity]} ${severity}`).join(', '))
  return `${lines.join('\n')}\n`
}
