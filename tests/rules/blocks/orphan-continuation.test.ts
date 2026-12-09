import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand, MapUnit } from 'rpgrt'
import { loadProject } from '../../../src/project/load.js'
import { orphanContinuation } from '../../../src/rules/blocks/orphan-continuation.js'
import { toDiagnostics } from '../../../src/rules/types.js'
import { runtimeOfEngine } from '../../../src/runtimes/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'blocks/orphan-continuation'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-orphan-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, string = '', indent = 0): EventCommand {
  return { code, indent, string, parameters: [] }
}

function setCommands(map: MapUnit, commands: EventCommand[]): void {
  const page = map.events[0]?.pages[0]
  if (page !== undefined) page.eventCommands = commands
}

function ruleDiagnostics(directory: string) {
  const project = loadProject(directory, { encoding: 'cp932' })
  return toDiagnostics(orphanContinuation, orphanContinuation.check(project, { runtime: runtimeOfEngine(project.engine) }), runtimeOfEngine(project.engine)).filter(
    (diagnostic) => diagnostic.ruleId === RULE_ID,
  )
}

describe(RULE_ID, () => {
  it('accepts a message run and a comment run', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, [
        command(12410, 'note'),
        command(22410, 'more note'),
        command(10110, 'line 1'),
        command(20110, 'line 2'),
        command(20110, 'line 3'),
      ])
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('flags a message continuation with no message before it', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, [command(10110, 'line 1'), command(10120, ''), command(20110, 'dangling')])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /never shown/)
  })

  it('flags a comment continuation with no comment before it', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, [command(10110, 'line'), command(22410, 'detached')])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /detached comment run/)
  })

  it('accepts a continuation run at another indent, because the interpreter ignores indent here', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, [command(10110, 'line 1', 0), command(20110, 'line 2', 1), command(20110, 'line 3', 2)])
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })
})
