import type { Diagnostic, Location } from '../diagnostics/diagnostic.js'
import type { Project } from '../model/project.js'
import { forEachBattleCommandList, forEachCommandList } from '../rules/commands/walk.js'
import type { EventCommand } from 'rpgrt'

const COMMENT_CODES = new Set([12410, 22410])

export type DirectiveCommand = 'enable' | 'disable' | 'disable-next-line'

export interface Directive {
  readonly command: DirectiveCommand
  /** `undefined` means every diagnostic. */
  readonly patterns?: readonly string[]
}

interface Op {
  readonly enabled: boolean
  readonly patterns?: readonly RegExp[]
}

interface Entry {
  readonly index: number
  readonly nextOnly: boolean
  readonly op: Op
}

/** True when the diagnostic is switched off by an `@diag` comment. */
export type Suppression = (diagnostic: Diagnostic) => boolean

const DIRECTIVE = /^@diag[ \t]+(disable-next-line|disable|enable)(?:[ \t]*:[ \t]*(.*))?$/i

/**
 * Reads an `@diag` line. The whole comment text must be the directive, because
 * a comment is one line of the page and everything on it is meant as a command.
 */
export function parseDirective(text: string): Directive | undefined {
  const match = DIRECTIVE.exec(text.trim())
  if (match === null) return undefined
  const command = match[1] as DirectiveCommand
  const raw = match[2]
  const patterns = raw === undefined ? [] : raw.split(',').map((pattern) => pattern.trim()).filter((pattern) => pattern !== '')
  return patterns.length === 0 ? { command } : { command, patterns }
}

const globCache = new Map<string, RegExp>()

function glob(pattern: string): RegExp {
  const cached = globCache.get(pattern)
  if (cached !== undefined) return cached
  const source = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')
  const expression = new RegExp(`^${source}$`)
  globCache.set(pattern, expression)
  return expression
}

function scopeOf(location: Location): string | undefined {
  if (location.commandIndex === undefined) return undefined
  if (location.commonEventId !== undefined) return `ldb:common:${location.commonEventId}`
  if (location.troopId !== undefined) return `ldb:troop:${location.troopId}:${location.troopPageId ?? 0}`
  if (location.mapId !== undefined && location.eventId !== undefined) {
    return `${location.file}:${location.mapId}:${location.eventId}:${location.pageId ?? 0}`
  }
  return undefined
}

function opOf(directive: Directive): Op {
  if (directive.patterns === undefined) return { enabled: directive.command === 'enable' }
  return {
    enabled: directive.command === 'enable',
    patterns: directive.patterns.map(glob),
  }
}

function applies(op: Op, ruleId: string): boolean {
  if (op.patterns === undefined) return true
  return op.patterns.some((pattern) => pattern.test(ruleId))
}

export function createSuppression(project: Project): Suppression {
  const entries = new Map<string, Entry[]>()

  const collect = (commands: readonly EventCommand[], scope: string): void => {
    const list: Entry[] = []
    commands.forEach((command, index) => {
      if (!COMMENT_CODES.has(command.code)) return
      const directive = parseDirective(command.string)
      if (directive === undefined) return
      list.push({ index, nextOnly: directive.command === 'disable-next-line', op: opOf(directive) })
    })
    if (list.length > 0) entries.set(scope, list)
  }

  forEachCommandList(project, (list) => {
    const location = list.locate(0)
    const scope = scopeOf(location)
    if (scope !== undefined) collect(list.commands, scope)
  })
  forEachBattleCommandList(project, (list) => {
    const location = list.locate(0)
    const scope = scopeOf(location)
    if (scope !== undefined) collect(list.commands, scope)
  })

  if (entries.size === 0) return () => false

  return (diagnostic) => {
    const location = diagnostic.location
    if (location?.commandIndex === undefined) return false
    const scope = scopeOf(location)
    if (scope === undefined) return false
    const list = entries.get(scope)
    if (list === undefined) return false
    for (let index = list.length - 1; index >= 0; index--) {
      const entry = list[index] as Entry
      const reached = entry.nextOnly ? entry.index + 1 === location.commandIndex : entry.index < location.commandIndex
      if (!reached) continue
      if (!applies(entry.op, diagnostic.ruleId)) continue
      return !entry.op.enabled
    }
    return false
  }
}
