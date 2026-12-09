import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Severity } from './diagnostics/diagnostic.js'
import { RULES } from './rules/index.js'

/** File name read from the project directory unless the caller passes a config. */
export const CONFIG_FILE = '.lcflint.json'

export interface LintConfig {
  /** Rule ids that are not run at all. */
  disable?: readonly string[]
  /** Severity overrides, e.g. `{ "reachability/dead-page": "off" }` is expressed with `disable`. */
  severity?: Readonly<Record<string, Severity>>
}

const KNOWN_RULES = new Set(RULES.map((rule) => rule.id))
const SEVERITIES: readonly Severity[] = ['error', 'warning', 'hint', 'info']

function invalid(detail: string): Error {
  return new Error(`invalid ${CONFIG_FILE}: ${detail}`)
}

/**
 * Reads `.lcflint.json` from a project directory. A missing file is an empty
 * config; an unreadable one is an error, because silently ignoring a typo would
 * make the tool look like it accepted a rule it skipped.
 */
export function readConfig(directory: string): LintConfig {
  let text: string
  try {
    text = readFileSync(join(directory, CONFIG_FILE), 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return {}
    throw error
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(text) as unknown
  } catch (error) {
    throw invalid(error instanceof Error ? error.message : String(error))
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw invalid('the top level must be an object')
  }

  const record = parsed as Record<string, unknown>
  for (const key of Object.keys(record)) {
    if (key !== 'disable' && key !== 'severity') throw invalid(`unknown key "${key}"`)
  }

  const disable = record.disable
  if (disable !== undefined) {
    if (!Array.isArray(disable) || disable.some((id) => typeof id !== 'string')) {
      throw invalid('"disable" must be an array of rule ids')
    }
    for (const id of disable) {
      if (!KNOWN_RULES.has(id as string)) throw invalid(`unknown rule id "${String(id)}" in "disable"`)
    }
  }

  const severity = record.severity
  if (severity !== undefined) {
    if (typeof severity !== 'object' || severity === null || Array.isArray(severity)) {
      throw invalid('"severity" must be an object mapping rule ids to severities')
    }
    for (const [id, level] of Object.entries(severity as Record<string, unknown>)) {
      if (!KNOWN_RULES.has(id)) throw invalid(`unknown rule id "${id}" in "severity"`)
      if (!SEVERITIES.includes(level as Severity)) {
        throw invalid(`"severity.${id}" must be one of ${SEVERITIES.join(', ')}`)
      }
    }
  }

  return {
    ...(disable === undefined ? {} : { disable: disable as readonly string[] }),
    ...(severity === undefined ? {} : { severity: severity as Readonly<Record<string, Severity>> }),
  }
}

/** Merges a config with programmatic options; option values win. */
export function mergeConfig(config: LintConfig, overrides: LintConfig): LintConfig {
  const disable = [...(config.disable ?? []), ...(overrides.disable ?? [])]
  return {
    ...(disable.length === 0 ? {} : { disable }),
    ...(config.severity === undefined && overrides.severity === undefined
      ? {}
      : { severity: { ...config.severity, ...overrides.severity } }),
  }
}
