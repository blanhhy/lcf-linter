import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-branch-dup-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

const RULE_ID = 'commands/branch-duplicate'

function command(code: number, indent = 0, parameters: number[] = []): EventCommand {
  return { code, indent, string: '', parameters }
}

function lint(commands: readonly EventCommand[]) {
  const directory = makeProjectDir()
  writeSyntheticProject(directory, '2k3', undefined, (map) => {
    const [page] = map.events[0]?.pages ?? []
    if (page === undefined) return
    page.eventCommands = [...commands]
  })
  return lintProject(directory, { encoding: 'cp932' }).diagnostics.filter(
    (diagnostic) => diagnostic.ruleId === RULE_ID,
  )
}

describe(RULE_ID, () => {
  it('accepts one branch of each kind', () => {
    assert.deepEqual(
      lint([
        command(10710, 0, [0, 1, 0]),
        command(20710, 0),
        command(10, 1),
        command(20711, 0),
        command(10, 1),
        command(20712, 0),
        command(10, 1),
        command(20713, 0),
      ]),
      [],
    )
  })

  it('warns about a second victory branch', () => {
    const diagnostics = lint([
      command(10710, 0, [0, 1, 0]),
      command(20710, 0),
      command(10, 1),
      command(20710, 0),
      command(10, 1),
      command(20713, 0),
    ])
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'warning')
    assert.equal(diagnostics[0]?.location?.commandIndex, 3)
    assert.match(diagnostics[0]?.message ?? '', /second battle-result branch 20710/)
    assert.match(diagnostics[0]?.message ?? '', /never runs/)
  })

  it('warns about a second transaction branch of a shop', () => {
    const diagnostics = lint([
      command(10720, 0, [0, 0, 1, 0]),
      command(20720, 0),
      command(10, 1),
      command(20720, 0),
      command(10, 1),
      command(20722, 0),
    ])
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /second shop branch 20720/)
  })

  it('leaves distinct branches of a shop alone', () => {
    assert.deepEqual(
      lint([
        command(10720, 0, [0, 0, 1, 0]),
        command(20720, 0),
        command(10, 1),
        command(20721, 0),
        command(10, 1),
        command(20722, 0),
      ]),
      [],
    )
  })
})
