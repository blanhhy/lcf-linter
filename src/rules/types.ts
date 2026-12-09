import type { Diagnostic, Location, Severity } from '../diagnostics/diagnostic.js'
import type { Project } from '../model/project.js'
import type { RuntimeId } from '../runtimes/index.js'

export interface Finding {
  message: string
  location?: Location
  severity?: Severity
}

/** What the rule is being judged against. */
export interface RuleContext {
  runtime: RuntimeId
}

export interface Rule {
  id: string
  /** Severity under RPG_RT, the strictest interpreter. */
  defaultSeverity: Severity
  /** Runtime-specific severity, when an interpreter tolerates the construct. */
  severityByRuntime?: Partial<Record<RuntimeId, Severity>>
  /** Runtimes the rule runs under; omitted means all of them. */
  runtimes?: readonly RuntimeId[]
  /**
   * The runtime under which the project is judged. The engine never reaches a
   * check: it only decides the LCF layout while loading.
   */
  check: (project: Project, context: RuleContext) => Finding[]
}

export function appliesTo(rule: Rule, runtime: RuntimeId): boolean {
  if (rule.runtimes !== undefined && !rule.runtimes.includes(runtime)) return false
  return true
}

export function resolveSeverity(rule: Rule, runtime: RuntimeId): Severity {
  return rule.severityByRuntime?.[runtime] ?? rule.defaultSeverity
}

export function toDiagnostics(rule: Rule, findings: Finding[], runtime: RuntimeId): Diagnostic[] {
  const severity = resolveSeverity(rule, runtime)
  return findings.map((finding) => ({
    ruleId: rule.id,
    severity: finding.severity ?? severity,
    message: finding.message,
    ...(finding.location === undefined ? {} : { location: finding.location }),
  }))
}
