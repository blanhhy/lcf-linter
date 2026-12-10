import type { Diagnostic } from '../diagnostics/diagnostic.js'
import type { Project } from '../model/project.js'
import type { RuntimeId } from '../runtimes/index.js'
import { createSuppression } from '../analysis/diagnostic-suppression.js'
import { getReachability } from '../analysis/reachability.js'
import { ASSET_RULES } from './registry/assets.js'
import { BLOCK_RULES } from './registry/blocks.js'
import { COMMAND_RULES } from './registry/commands.js'
import { DATABASE_RULES } from './registry/database.js'
import { INTERPRETER_RULES } from './registry/interpreter.js'
import { MAP_RULES } from './registry/map.js'
import { REACHABILITY_RULES } from './registry/reachability.js'
import { STRUCTURE_RULES } from './registry/structure.js'
import { appliesTo, toDiagnostics, type Rule } from './types.js'

export const RULES: readonly Rule[] = [
  ...STRUCTURE_RULES,
  ...ASSET_RULES,
  ...DATABASE_RULES,
  ...MAP_RULES,
  ...INTERPRETER_RULES,
  ...COMMAND_RULES,
  ...BLOCK_RULES,
  ...REACHABILITY_RULES,
]

export function runRules(project: Project, runtime: RuntimeId): Diagnostic[] {
  const reachability = getReachability(project)
  const suppression = createSuppression(project)
  const context = { runtime }
  return RULES.filter((rule) => appliesTo(rule, runtime)).flatMap((rule) =>
    toDiagnostics(rule, rule.check(project, context), runtime)
      .filter((diagnostic) => !suppression(diagnostic))
      .map((diagnostic) => capInDeadContent(diagnostic, reachability)),
  )
}

/**
 * An error is only an error when the interpreter can actually raise one. Content
 * that never runs cannot raise anything, so errors there are capped at warning.
 * The finding itself is not annotated: the dead content is reported on its own
 * by the reachability rules and may be disabled, in which case the cap still holds.
 */
function capInDeadContent(
  diagnostic: Diagnostic,
  reachability: ReturnType<typeof getReachability>,
): Diagnostic {
  if (diagnostic.severity !== 'error' || diagnostic.location === undefined) return diagnostic
  if (reachability.scope(diagnostic.location) !== false) return diagnostic
  return { ...diagnostic, severity: 'warning' }
}

