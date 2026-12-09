import { statSync } from 'node:fs'
import { mergeConfig, readConfig, type LintConfig } from './config.js'
import type { Diagnostic } from './diagnostics/diagnostic.js'
import type { Engine } from './model/project.js'
import { loadProject } from './project/load.js'
import { runtimeOfEngine, type RuntimeId } from './runtimes/index.js'
import { runRules } from './rules/index.js'

export interface LintOptions {
  /**
   * Encoding used to decode the game's text. Required: the package does not
   * detect encodings, so the caller decides (e.g. from RPG_RT.ini's [EasyRPG]
   * Encoding, a save's recorded code page, or its own detection).
   */
  encoding: string
  /** Interpreter to judge against; defaults to the RPG_RT build matching the engine. */
  runtime?: RuntimeId
  /** Forces the engine used to parse the files instead of detecting it. */
  engine?: Engine
  /** Extra rule configuration, merged over `.lcflint.json` (option values win). */
  config?: LintConfig
  /** Skips `.lcflint.json`; `config` still applies. */
  ignoreConfigFile?: boolean
}

export interface LintResult {
  diagnostics: Diagnostic[]
  engine: Engine
  runtime: RuntimeId
  encoding: string
  /** The configuration the run used, after merging the file and the options. */
  config: LintConfig
}

export function lintProject(directory: string, options: LintOptions): LintResult {
  if (!statSync(directory).isDirectory()) throw new Error(`not a directory: ${directory}`)
  const config = mergeConfig(
    options.ignoreConfigFile === true ? {} : readConfig(directory),
    options.config ?? {},
  )
  const project = loadProject(directory, {
    encoding: options.encoding,
    ...(options.engine === undefined ? {} : { engine: options.engine }),
  })
  const runtime = options.runtime ?? runtimeOfEngine(project.engine)
  return {
    diagnostics: applyConfig(runRules(project, runtime), config),
    engine: project.engine,
    runtime,
    encoding: project.encoding,
    config,
  }
}

function applyConfig(diagnostics: readonly Diagnostic[], config: LintConfig): Diagnostic[] {
  const disabled = new Set(config.disable ?? [])
  const severity = config.severity ?? {}
  const result: Diagnostic[] = []
  for (const diagnostic of diagnostics) {
    if (disabled.has(diagnostic.ruleId)) continue
    const override = severity[diagnostic.ruleId]
    result.push(override === undefined ? diagnostic : { ...diagnostic, severity: override })
  }
  return result
}
